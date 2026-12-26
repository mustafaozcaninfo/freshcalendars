#!/usr/bin/env bash
# Publishes freshcalendars.com to Cloudflare. Runs in GitHub Actions only (the token lives there);
# writers never run it. The site has two halves built by different jobs:
#   /news/           dist/news + dist/news-data, built by CI on every green push to main and by
#                    the scheduled-story job (.github/workflows/ci.yml, scheduled.yml);
#   calendar pages   dist/site, built by the daily, monthly and yearly jobs (calendar.yml).
# A deploy always ships both: a half this run did not build comes from the last deploy, kept in
# the private R2 bucket freshcalendars-state. Binary files go to the public bucket freshcalendars
# (cdn.freshcalendars.com) before the pages that link them.
#
#   cloudflare/deploy.sh images     upload new /news/ images (CI, right after the checks pass)
#   cloudflare/deploy.sh deploy     the publish (NEWS_SHA set when dist/news is fresh from that
#                                   commit, CALENDAR_FRESH=1 when dist/site is fresh)
#   cloudflare/deploy.sh pull-calendar-state | push-calendar-state | pull-calendar-assets
#
# Env: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
#      CF_ZONE_ID (cdn purge), ANINDA_INDEX_KEY (optional), DRY_RUN=1 (everything but writes).
set -euo pipefail
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_ACCOUNT_ID:?}" "${R2_ACCESS_KEY_ID:?}" "${R2_SECRET_ACCESS_KEY:?}"
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export RCLONE_CONFIG_R2_ENDPOINT="https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com"
CDN_BUCKET=r2:freshcalendars
STATE=r2:freshcalendars-state
CDN_ORIGIN="${CDN_ORIGIN:-https://cdn.freshcalendars.com}"
RCLONE=(rclone --transfers 32 --checkers 32 --fast-list --stats-one-line --stats 30s)
[[ "${DRY_RUN:-0}" == "1" ]] && RCLONE+=(--dry-run)
log() { echo "[deploy] $*"; }
summary() { [[ -n "${GITHUB_STEP_SUMMARY:-}" ]] && echo "$*" >>"$GITHUB_STEP_SUMMARY"; log "$*"; }

# News images are named by a hash of their content: upload only names R2 does not have yet.
# The names already uploaded are kept in the state bucket (news/astro-files.txt), so a story push
# uploads its few new files without listing the 80,000 objects in the bucket (that took 2 minutes).
upload_images() {
  [[ -d dist/news/_astro ]] || return 0
  local list known new
  list="$(mktemp)"; known="$(mktemp)"; new="$(mktemp)"
  (cd dist/news/_astro && find . -type f | sed 's#^\./##' | LC_ALL=C sort) >"$list"
  rclone cat "$STATE/news/astro-files.txt" 2>/dev/null | LC_ALL=C sort -u >"$known" || true
  if [[ -s "$known" ]]; then
    LC_ALL=C comm -23 "$list" "$known" >"$new"
    log "news images: $(wc -l <"$new" | tr -d ' ') new of $(wc -l <"$list" | tr -d ' ')"
    [[ -s "$new" ]] && "${RCLONE[@]}" copy dist/news/_astro "$CDN_BUCKET/news/_astro" --files-from-raw "$new" --no-traverse \
      --header-upload "Cache-Control: public, max-age=31536000, immutable"
  else
    log "news images: no record of uploaded names, comparing with the bucket"
    "${RCLONE[@]}" copy dist/news/_astro "$CDN_BUCKET/news/_astro" --ignore-existing \
      --header-upload "Cache-Control: public, max-age=31536000, immutable"
  fi
  # Recorded only after the upload succeeded (errexit), so a listed name is always in R2.
  if [[ "${DRY_RUN:-0}" != "1" ]]; then
    LC_ALL=C sort -u "$known" "$list" >"$new"
    rclone copyto "$new" "$STATE/news/astro-files.txt"
  fi
  rm -f "$list" "$known" "$new"
}

# Changed objects on cdn.freshcalendars.com, purged 30 URLs per call (calendar files keep their URL).
purge_cdn() { # <file with one path per line, relative to the bucket>
  [[ -s "$1" && -n "${CF_ZONE_ID:-}" && "${DRY_RUN:-0}" != "1" ]] || return 0
  local n=0
  while mapfile -t -n 30 batch && ((${#batch[@]})); do
    jq -nc --arg o "$CDN_ORIGIN" '{files: [$ARGS.positional[] | "\($o)/\(.)"]}' --args "${batch[@]}" |
      curl -fsS -X POST "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_ID/purge_cache" \
        -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" --data @- >/dev/null
    n=$((n + ${#batch[@]}))
  done <"$1"
  log "purged $n cdn URL(s)"
}

# Calendar PNG/PDF/WebP and Open Graph images: copy what changed (never delete: old URLs keep
# working, as on the VPS) and purge those URLs. They keep their URL when they change, so browsers
# revalidate daily instead of holding a corrected file for a week (no immutable).
sync_calendar_assets() {
  local changes; changes="$(mktemp)"
  for d in assets og; do
    [[ -d "dist/$d" ]] || continue
    "${RCLONE[@]}" copy "dist/$d" "$CDN_BUCKET/$d" --checksum --exclude '.*' \
      --header-upload "Cache-Control: public, max-age=86400, stale-while-revalidate=604800" --combined - |
      awk -v d="$d" '$1 == "*" { print d "/" $2 }' >>"$changes"
  done
  log "calendar files changed: $(wc -l <"$changes")"
  purge_cdn "$changes"
}

pull_calendar_assets() {
  mkdir -p dist/assets dist/og
  "${RCLONE[@]}" copy "$CDN_BUCKET/assets" dist/assets --checksum
  "${RCLONE[@]}" copy "$CDN_BUCKET/og" dist/og --checksum
}

# Build state the generator keeps between runs (sitemap lastmod dates, which studio files are current).
pull_calendar_state() {
  mkdir -p dist/assets/studio dist/news-data
  rclone copyto "$STATE/calendar/sitemap-lastmod.json" dist/sitemap-lastmod.json 2>/dev/null || true
  rclone copyto "$STATE/calendar/studio-build.json" dist/assets/studio/.build.json 2>/dev/null || true
  # The calendar pages' news boxes read the last deployed /news/ data.
  rclone copy "$STATE/news/news-data" dist/news-data 2>/dev/null || true
}
push_calendar_state() {
  [[ "${DRY_RUN:-0}" == "1" ]] && return 0
  rclone copyto dist/sitemap-lastmod.json "$STATE/calendar/sitemap-lastmod.json"
  [[ -f dist/assets/studio/.build.json ]] && rclone copyto dist/assets/studio/.build.json "$STATE/calendar/studio-build.json"
  return 0
}

state_get() { rclone cat "$STATE/$1" 2>/dev/null || true; }
state_put() { [[ "${DRY_RUN:-0}" == "1" ]] || printf '%s\n' "$2" | rclone rcat "$STATE/$1"; }

pull_half() { # <news|calendar> <tar target dir>
  local tmp; tmp="$(mktemp)"
  rclone copyto "$STATE/$1/build.tar.gz" "$tmp"
  tar -xzf "$tmp" -C "$2"
  rm -f "$tmp"
}
push_half() { # <news|calendar> <tar args...>
  local name="$1"; shift
  [[ "${DRY_RUN:-0}" == "1" ]] && return 0
  # R2 refuses rclone's streamed multipart upload: write the file, then copy it.
  local tmp; tmp="$(mktemp)"
  tar -czf "$tmp" "$@"
  rclone copyto "$tmp" "$STATE/$name/build.tar.gz"
  rm -f "$tmp"
}

deploy() {
  local start; start=$(date +%s)
  local news_fresh=0 deployed_news; deployed_news="$(state_get news/sha)"
  # A check build that renders scheduled stories (NEWS_INCLUDE_FUTURE) would publish them early.
  [[ -f dist/news-data/includes-future ]] && { echo "deploy: this /news/ build includes scheduled stories (NEWS_INCLUDE_FUTURE); refusing to publish it" >&2; exit 1; }
  [[ -f dist/news-data/images-skipped ]] && { echo "deploy: this /news/ build has placeholder images (NEWS_SKIP_IMAGES); refusing to publish it" >&2; exit 1; }
  if [[ -n "${NEWS_SHA:-}" && -f dist/news/index.html ]]; then
    news_fresh=1
    # Deploys queue one at a time; a build of an older commit than the live one never replaces it.
    if [[ -n "$deployed_news" && "$deployed_news" != "$NEWS_SHA" ]] && git merge-base --is-ancestor "$NEWS_SHA" "$deployed_news" 2>/dev/null; then
      log "news build ${NEWS_SHA:0:7} is older than the deployed ${deployed_news:0:7}; keeping the deployed /news/"
      news_fresh=0
    fi
  fi
  mkdir -p dist/state-prev
  rm -rf dist/state-prev/* && pull_half news dist/state-prev || log "no deployed /news/ in state yet"
  if [[ "$news_fresh" == 0 ]]; then
    rm -rf dist/news dist/news-data
    pull_half news dist
    log "/news/ from the last deploy (${deployed_news:0:7})"
  fi
  if [[ "${CALENDAR_FRESH:-0}" != "1" ]]; then
    rm -rf dist/site
    pull_half calendar dist
    log "calendar pages from the last deploy ($(state_get calendar/sha | cut -c1-7))"
  fi

  # Files first, so no page ever links one that is not there yet.
  if [[ "$news_fresh" == 1 ]]; then
    upload_images
    # Printables keep their URL: sync (changed ones replaced, removed ones deleted, as rsync --delete did).
    "${RCLONE[@]}" sync dist/news/downloads "$CDN_BUCKET/news/downloads" --checksum
  fi
  # cdn.freshcalendars.com serves the same printables without their canonical: keep crawlers on
  # freshcalendars.com/news/downloads/ (the Worker adds Link rel=canonical there). Images stay open.
  if [[ "${DRY_RUN:-0}" != "1" ]]; then
    printf 'User-agent: *\nDisallow: /news/downloads/\nDisallow: /assets/*.pdf$\nAllow: /\n' |
      "${RCLONE[@]}" rcat "$CDN_BUCKET/robots.txt" --header-upload "Content-Type: text/plain; charset=utf-8" --header-upload "Cache-Control: public, max-age=3600"
    # The edge kept the old robots.txt for days (no Cache-Control): drop it so the rule applies now.
    local robots; robots="$(mktemp)"; echo robots.txt >"$robots"; purge_cdn "$robots"
  fi
  node cloudflare/assemble.mjs
  if [[ "${DRY_RUN:-0}" == "1" ]]; then
    pnpm exec wrangler deploy --dry-run --outdir dist/cf/worker
  else
    # The shop webhook's signing secret comes from GitHub Actions; the Worker's other secrets stay as they are.
    local -a secret_args=()
    if [[ -n "${SHOP_WEBHOOK_SECRET:-}" ]]; then
      local secrets; secrets="$(mktemp)"
      node -e 'process.stdout.write(JSON.stringify({ SHOP_WEBHOOK_SECRET: process.env.SHOP_WEBHOOK_SECRET }))' >"$secrets"
      secret_args=(--secrets-file "$secrets")
    fi
    pnpm exec wrangler deploy ${secret_args[@]+"${secret_args[@]}"} --message "news ${NEWS_SHA:-$deployed_news} calendar ${CALENDAR_SHA:-state}"
    if [[ -n "${secrets:-}" ]]; then rm -f "$secrets"; fi
  fi

  # Record what is live. The tar leaves out what R2 already holds.
  if [[ "$news_fresh" == 1 ]]; then
    push_half news --exclude 'news/_astro' --exclude 'news/downloads' -C dist news news-data
    state_put news/sha "$NEWS_SHA"
    state_put news/built-at "${NEWS_BUILT_AT:-$start}"
    # The next future story of the deployed commit; the Worker's cron starts scheduled.yml at that time.
    local arts; arts="$(mktemp -d)"
    git archive "$NEWS_SHA" apps/news/src/content/articles | tar -x -C "$arts"
    state_put news/next-due "$(ARTICLES_DIR="$arts/apps/news/src/content/articles" node cloudflare/due-stories.mjs --next)"
    rm -rf "$arts"
    rclone copy dist/news-data "$STATE/news/news-data" 2>/dev/null || true
    if [[ "${DRY_RUN:-0}" != "1" ]]; then
      ANINDA_INDEX_STATE="$PWD/dist/index-submit/state.json" ; export ANINDA_INDEX_STATE
      rclone copy "$STATE/index-submit" dist/index-submit 2>/dev/null || true
      node cloudflare/index-ping.mjs dist/state-prev/news dist/news || true
      rclone copy dist/index-submit "$STATE/index-submit" || true
    fi
  fi
  if [[ "${CALENDAR_FRESH:-0}" == "1" ]]; then
    push_half calendar --exclude 'site/assets' -C dist site
    state_put calendar/sha "${CALENDAR_SHA:-unknown}"
    state_put calendar/built-at "$start"
  fi
  summary "Deployed: /news/ ${NEWS_SHA:-$deployed_news} ($([[ $news_fresh == 1 ]] && echo new || echo unchanged)), calendar $([[ "${CALENDAR_FRESH:-0}" == 1 ]] && echo "rebuilt" || echo unchanged), $(( $(date +%s) - start ))s"
}

# Astro's image cache (apps/news/node_modules/.astro/assets): a cold cache re-encodes every hero
# variant (~30 min), so it is kept in R2, in three places under the state bucket:
#   astro-cache/            every entry as its own object (the complete copy)
#   astro-cache-pack/<id>/  the same entries as PARTS tar files; astro-cache-pack/current names the id
#   astro-cache-new/        one small list per run: the entries that run added since the pack
# A run restores the pack (a few large downloads), then fetches only the entries the lists name
# and it lacks, so it never lists the 120,000 objects of astro-cache/. A publishing run that finds
# PACK_EVERY or more entries outside the pack writes a new pack and deletes the lists it covers.
# The GitHub cache did this until Nov. 30, 2026: past about 120,000 files actions/cache could no
# longer save ("Maximum call stack size exceeded", a warning only), so every run encoded the
# images added since, 15,000 of them and 13 minutes by Dec. 13; and it stops at 10 GB a repository.
IMAGE_CACHE=apps/news/node_modules/.astro/assets
PACK="$STATE/astro-cache-pack"
NEWLOG="$STATE/astro-cache-new"
PARTS=8
PACK_EVERY="${PACK_EVERY:-3000}"
# What restore learned, for push and pack later in the same job.
DELTA="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/image-cache-delta"

pull_image_cache() { mkdir -p "$IMAGE_CACHE"; "${RCLONE[@]}" copy "$STATE/astro-cache" "$IMAGE_CACHE" --ignore-existing || true; }

# Prints "pack=<id>" to GITHUB_OUTPUT when the pack was restored whole; without it the caller
# falls back to the GitHub cache and pull-image-cache. Never fails the job.
restore_image_cache() {
  rm -rf "$DELTA"; mkdir -p "$IMAGE_CACHE" "$DELTA/logs"
  local id; id="$(state_get astro-cache-pack/current)"
  if [[ -z "$id" ]]; then log "image cache: no pack in R2"; return 0; fi
  local pids=() p ok=1 i
  for ((i = 0; i < PARTS; i++)); do
    ( set -o pipefail; rclone cat "$PACK/$id/part-$i.tar" | tar -xf - -C "$IMAGE_CACHE" ) & pids+=($!)
  done
  for p in "${pids[@]}"; do wait "$p" || ok=0; done
  if [[ $ok != 1 ]]; then log "image cache: pack $id did not restore whole"; return 0; fi
  # Entries added since the pack: the runs' lists say which, so only those are fetched.
  "${RCLONE[@]}" copy "$NEWLOG" "$DELTA/logs" >/dev/null 2>&1 || true
  (cd "$DELTA/logs" && find . -type f | sed 's#^\./##' | sort) >"$DELTA/seen"
  (cd "$DELTA/logs" && find . -type f -exec cat {} +) | sort -u >"$DELTA/names"
  local f; while IFS= read -r f; do [[ -e "$IMAGE_CACHE/$f" ]] || printf '%s\n' "$f"; done <"$DELTA/names" >"$DELTA/missing"
  [[ -s "$DELTA/missing" ]] && { "${RCLONE[@]}" copy "$STATE/astro-cache" "$IMAGE_CACHE" --files-from-raw "$DELTA/missing" --no-traverse || true; }
  echo "$id" >"$DELTA/restored"
  log "image cache: pack $id, $(find "$IMAGE_CACHE" -type f | wc -l | tr -d ' ') entries, $(wc -l <"$DELTA/names" | tr -d ' ') added since the pack ($(wc -l <"$DELTA/missing" | tr -d ' ') fetched), ${SECONDS}s"
  [[ -n "${GITHUB_OUTPUT:-}" ]] && echo "pack=$id" >>"$GITHUB_OUTPUT"
  return 0
}

# IMAGE_CACHE_SINCE=<file>: only cache entries newer than it (written by this build), without
# listing the remote copy; their names also go to astro-cache-new/ for the next runs' restore.
push_image_cache() {
  if [[ -n "${IMAGE_CACHE_SINCE:-}" && -f "$IMAGE_CACHE_SINCE" ]]; then
    local new; new="$(mktemp)"
    (cd "$IMAGE_CACHE" && find . -type f -newer "$IMAGE_CACHE_SINCE" | sed 's#^\./##') >"$new"
    log "image cache: $(wc -l <"$new" | tr -d ' ') new entries"
    if [[ -s "$new" ]] && "${RCLONE[@]}" copy "$IMAGE_CACHE" "$STATE/astro-cache" --files-from-raw "$new" --no-traverse; then
      local name; name="$(date -u +%Y%m%dT%H%M%SZ)-${GITHUB_RUN_ID:-local}-${GITHUB_JOB:-job}.txt"
      rclone copyto "$new" "$NEWLOG/$name" || true
      mkdir -p "$DELTA"; cat "$new" >>"$DELTA/names"; echo "$name" >>"$DELTA/seen"
    fi
    rm -f "$new"
  else
    "${RCLONE[@]}" copy "$IMAGE_CACHE" "$STATE/astro-cache" --ignore-existing || true
  fi
}

# Writes a new pack from this job's cache directory when there is none, or when PACK_EVERY entries
# have gathered outside the one this job restored. Never fails the job: a pack that did not upload
# whole is removed and the old one stays current.
pack_image_cache() {
  [[ "${DRY_RUN:-0}" == "1" ]] && return 0
  local cur restored="" outside=0
  cur="$(state_get astro-cache-pack/current)"
  [[ -f "$DELTA/restored" ]] && restored="$(<"$DELTA/restored")"
  [[ -f "$DELTA/names" ]] && outside="$(sort -u "$DELTA/names" | wc -l | tr -d ' ')"
  if [[ -n "$cur" ]]; then
    # Another run's pack, or one this job could not restore: this directory may lack entries.
    if [[ "$cur" != "$restored" ]]; then log "image cache: pack $cur is not the one restored here; not packing"; return 0; fi
    if (( outside < PACK_EVERY )); then log "image cache: $outside entries outside the pack (packs at $PACK_EVERY)"; return 0; fi
  fi
  local id work pids=() p ok=1 i
  id="$(date -u +%Y%m%dT%H%M%SZ)-${GITHUB_RUN_ID:-local}"
  work="$(mktemp -d)"
  (cd "$IMAGE_CACHE" && find . -type f | sed 's#^\./##') >"$work/all"
  for ((i = 0; i < PARTS; i++)); do
    awk -v n="$PARTS" -v i="$i" 'NR % n == i' "$work/all" >"$work/list-$i"
    ( set -o pipefail; tar -cf - -C "$IMAGE_CACHE" -T "$work/list-$i" | rclone rcat "$PACK/$id/part-$i.tar" ) & pids+=($!)
  done
  for p in "${pids[@]}"; do wait "$p" || ok=0; done
  if [[ $ok != 1 ]]; then
    log "image cache: new pack did not upload whole; keeping ${cur:-none}"
    rclone purge "$PACK/$id" >/dev/null 2>&1 || true
    rm -rf "$work"; return 0
  fi
  # The pack before the last stays one more round for runs still downloading it.
  local old; old="$(state_get astro-cache-pack/previous)"
  [[ -n "$cur" ]] && state_put astro-cache-pack/previous "$cur"
  state_put astro-cache-pack/current "$id"
  # Lists this job read (and its own) are inside the new pack; a list written since is kept.
  [[ -s "$DELTA/seen" ]] && { rclone delete "$NEWLOG" --files-from-raw "$DELTA/seen" >/dev/null 2>&1 || true; }
  [[ -n "$old" && "$old" != "$cur" ]] && { rclone purge "$PACK/$old" >/dev/null 2>&1 || true; }
  summary "Image cache: new pack $id ($(wc -l <"$work/all" | tr -d ' ') entries, ${SECONDS}s)"
  rm -rf "$work"
  return 0
}

case "${1:-}" in
  images) upload_images ;;
  state-get) state_get "$2" ;;
  pull-image-cache) pull_image_cache ;;
  restore-image-cache) restore_image_cache ;;
  push-image-cache) push_image_cache ;;
  pack-image-cache) pack_image_cache ;;
  deploy) deploy ;;
  sync-calendar-assets) sync_calendar_assets ;;
  pull-calendar-assets) pull_calendar_assets ;;
  pull-calendar-state) pull_calendar_state ;;
  push-calendar-state) push_calendar_state ;;
  *) echo "usage: $0 images|pull-image-cache|restore-image-cache|push-image-cache|pack-image-cache|deploy|sync-calendar-assets|pull-calendar-assets|pull-calendar-state|push-calendar-state" >&2; exit 2 ;;
esac
