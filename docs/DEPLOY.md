# Deploy — Fresh Calendars on Cloudflare

freshcalendars.com is one Cloudflare Worker with static assets plus one R2 bucket. GitHub Actions
builds, checks and publishes; nobody deploys from a laptop and no server is involved.

| Piece | Where |
|---|---|
| Pages, feeds, sitemaps, `/news/` (HTML, XML, JSON, ICS, fonts, icons) | Worker `freshcalendars`, static assets from `dist/cf/public` (`cloudflare/assemble.mjs`) |
| Calendar PNG/PDF/WebP (`/assets/`), Open Graph images (`/og/`), `/news/` images (`/news/_astro/`), `/news/` printables (`/news/downloads/`) | R2 bucket `freshcalendars`, public on `cdn.freshcalendars.com` |
| Build state (last deployed builds, sitemap lastmod dates, studio manifest, image cache, AnindaIndex record, contact messages) | R2 bucket `freshcalendars-state` (private) |
| Old calendar URLs (the former `.htaccess`), 404 pages, printables with their `Link: rel=canonical`, the contact form | `cloudflare/worker.js` (runs only for those paths) |
| `/news/` 301s (`apps/news/redirects.map`), `/assets/*` and `/news/_astro/*` 301 to the CDN, cache headers | `_redirects` and `_headers`, written by `assemble.mjs` |
| `www` → apex 301 | zone dynamic redirect rule |

Config: [`wrangler.jsonc`](../wrangler.jsonc). Workers Free plan: static asset requests are free and
unlimited; the Worker itself runs only for printables, 404s, old URLs and the form (100,000 a day free).
The deploy holds about 1,400 files (limit 20,000) because images and printables live in R2.

## How a change goes live

| Trigger | Workflow | What it does |
|---|---|---|
| Push to `main` (or a run started by hand on `main`; a run started on another branch only checks) | `ci.yml` | tests, puzzle check, `/news/` build with `NEWS_ASSETS_PREFIX=https://cdn.freshcalendars.com/news`, `news:verify`, `news:seo-audit`; when all are green: new images to R2, then `deploy.yml` |
| When a story's `publishedAt` comes (Worker cron, every 5 min; GitHub hourly as a backup) | `scheduled.yml` | a story whose `publishedAt` passed since the last build: rebuild the deployed commit and deploy, so it goes live about 5-10 min after its time |
| 05:25 UTC daily, 06:30 UTC on the 1st (Feb–Dec), Sep 1 08:45, Jan 1 06:30 (Worker cron) | `calendar.yml` | `refresh-meta`, `refresh-evergreen`, `gen --year next`, `rollover`; changed printables to R2 (and purged on the CDN), then `deploy.yml` and a smoke test |
| Mondays 07:15 UTC (Worker cron) | `calendar.yml` (health) | live smoke test, `/news/` sitemaps, daily job freshness |
| After every CI run and every 30 min | `desk-watchdog.yml` | merges green desk pull requests a writer session left behind (then starts CI on `main`, which publishes), resolves queue-file conflicts, cleans claim branches, updates the "Desk watchdog" issue (`docs/DESK.md`) |
| any of the above | `deploy.yml` | one at a time (`concurrency: production`): printables synced to R2, `assemble.mjs`, `wrangler deploy`, IndexNow and AnindaIndex for new or updated stories |

A deploy ships both halves of the site; the half its caller did not build comes from the last deploy
(`freshcalendars-state`). A `/news/` build of an older commit than the deployed one never replaces it.
A red run never deploys. Failed scheduled runs email the owner (GitHub notifications).

The times come from the Worker's cron trigger (`cloudflare/cron.js`, one `*/5 * * * *` trigger), not
from GitHub's schedule, which starts runs late and skips most of them. It calls GitHub's
workflow_dispatch API and marks a job done in `freshcalendars-state/cron/` only once GitHub accepts,
so a failed call is retried on the next tick (calendar jobs for up to 3 hours, a due story every 30
minutes). The next story time is written to `news/next-due` by every `/news/` deploy.

Run a job by hand: Actions → Calendar site → Run workflow (pick the job), or `gh workflow run calendar.yml -f job=refresh-meta`.

## Secrets and variables (GitHub → Settings → Secrets and variables → Actions)

| Name | What |
|---|---|
| `CLOUDFLARE_API_TOKEN` | scoped token `freshcalendars-ci`: Workers Scripts edit, Account Settings read, R2 metadata read, R2 object read/write on the two `freshcalendars` buckets only, and on the freshcalendars.com zone Workers Routes edit, Cache Purge, Zone read |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | the same token as S3 credentials (token id; SHA-256 of the token) for rclone |
| `CLOUDFLARE_ACCOUNT_ID`, `CF_ZONE_ID` | ids |
| `CF_ANALYTICS_TOKEN` | scoped token `freshcalendars-analytics-read`: Analytics read on the freshcalendars.com zone only. CI ranks the last 24 hours of story views with it before each news build (`pnpm news:trending`, the "Trending now" box); without it the box is left out and nothing else changes |
| `ANINDA_INDEX_KEY` | AnindaIndex API key (sending was paused Dec. 22, 2026 to Jan. 1, 2027; `ANINDA_INDEX_PAUSED: "1"` in the `deploy.yml` env pauses it again, and stories queue meanwhile) |
| variable `CF_LIVE` | `1` once freshcalendars.com is served by the Worker (turns on IndexNow and AnindaIndex) |
| variable `SITE_BASE` | host the smoke tests check (`https://freshcalendars.com`) |

Worker secrets (`wrangler secret put`): `TURNSTILE_SECRET` (widget `freshcalendars-contact`),
`CONTACT_TO` (the owner address, verified in Email Routing) and `GH_DISPATCH_TOKEN` (fine-grained
GitHub token `freshcalendars-cron`: Actions read and write on this repository only, for the cron). Contact mail is sent from
`contact@notify.freshcalendars.com` (Email Routing on the `notify` subdomain only; the Zoho MX
and SPF records of the apex are untouched). Every message is also stored in
`freshcalendars-state/contact/YYYY-MM/`.

## Cloudflare settings (Free plan, zone freshcalendars.com)

Checked and set on 2026-10-31. Change them in the dashboard only on purpose, and update this table.

| Area | Setting |
|---|---|
| SSL/TLS | Full (strict), Always Use HTTPS, HSTS 6 months with subdomains (no preload), TLS 1.2 minimum, TLS 1.3 with 0-RTT, HTTP/3, ECH |
| DNS | DNSSEC on (DS record at Cloudflare Registrar); apex and `www` A records still point at the VPS for the rollback window, but the Worker route serves the apex and `www` 301s in a zone rule first |
| Mail | apex MX, SPF and DKIM are Zoho's, never edit them; Email Routing records only on `notify` (the zone-level Email Routing page says "misconfigured" because the apex MX is Zoho's, which is expected) |
| Security | Cloudflare Free Managed Ruleset deployed, security level medium, browser integrity check on, Bot Fight Mode off and AI crawlers allowed (both on purpose: they would challenge feed readers and AI search), one rate limit rule: 3 contact-form posts per 10 s per IP |
| Cache | tiered cache (smart topology) on; cache rule: `cdn.freshcalendars.com` 31 days at the edge. The two apex cache rules only matter if the route is removed (rollback); Worker static assets have their own cache and every deploy replaces them |
| Speed | Brotli on; Rocket Loader, minify, email obfuscation, Speed Brain, Polish off (Workers assets are already minified, and Polish is a paid feature) |
| Workers | one cron trigger `*/5 * * * *` (the account has 4 of the 5 the Free plan allows), route `freshcalendars.com/*` plus one file on the shop host (`shop.freshcalendars.com/<IndexNow key>.txt`, answered by `shopKeyFile` in the Worker), no `workers.dev` or preview URLs, logs on at 10% sampling; Turnstile widget `freshcalendars-contact` allows `freshcalendars.com` and `localhost` |
| R2 | `freshcalendars` public only through `cdn.freshcalendars.com` (TLS 1.2+), `r2.dev` off on both buckets, no CORS needed (pages load no fonts or data from the CDN) |

## Local checks

```bash
pnpm news:build && pnpm news:verify && pnpm news:seo-audit   # what CI runs
node scripts/cf-parity.mjs --b <other host>   # parity of two hosts (workers.dev is off since 2026-10-31)
```

`pnpm cf:assemble` builds `dist/cf/public` from a local `dist/site` and `dist/news` (useful to count
files or inspect `_redirects`/`_headers`); it never deploys.

## Rollback

- A bad deploy: re-run the last good `deploy.yml` run, or `git revert` the commit (CI deploys the revert).
  `wrangler rollback` (with the token) restores the previous Worker version in seconds.
- Back to the VPS (until the VPS copy is removed, see below): delete the Worker route
  `freshcalendars.com/*` (Workers & Pages → freshcalendars → Settings → Domains & Routes) and point
  `cdn` back to `freshcalendars.nyc3.cdn.digitaloceanspaces.com` (CNAME, proxied) after removing the
  R2 custom domain. The VPS then serves its last published copy; to publish there again, revert the
  migration merge on `main` and uncomment the freshcalendars lines in the VPS crontab.

## VPS copy

The freshcalendars crontab lines on root@2.25.147.42 are commented out, not deleted, and
`public_html`, the app directory and the MySQL tables stay for the rollback window. Remove them
after the date in the migration notes (`docs/INFRA-STATUS.md`).
