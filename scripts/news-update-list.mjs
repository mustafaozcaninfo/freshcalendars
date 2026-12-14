#!/usr/bin/env node
/**
 * The update desk's self-found list: published stories worth an update, most-read first.
 * A story is listed only when it draws traffic (owner decision 2026-12-14: no updates of pages
 * nobody reads) AND something on it may be stale:
 *   - it says a fact is "not yet announced" and one of its dates is within 10 days, or
 *   - one of its dates is in the next 30 days and `updatedAt` is older than 14 days.
 * "Draws traffic", from the generated desk files (last 14 days): 10+ readers on the first-party
 * beacon (docs/desk/traffic.json), or 2+ Google clicks, or 300+ Google impressions
 * (docs/desk/search-console-pages.json). A story published in the last 7 days has no numbers yet
 * and passes. Puzzle pages are W4's and are never listed.
 *
 * Usage: node scripts/news-update-list.mjs [--all] [--json] [slug...]
 *   --all   also print the stale stories that are skipped for lack of traffic
 *   slug    say whether these stories pass the traffic bar, and why
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARTICLES = path.join(ROOT, "apps/news/src/content/articles");
export const BAR = { readers: 10, clicks: 2, impressions: 300, newDays: 7 };
const DAY = 86400000;

const readJson = (rel) => {
  const f = path.join(ROOT, rel);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
};
const slugOf = (key) => key.replace(/\/+$/, "").split("/").pop();

/** Readers and Google numbers per slug, from the files the traffic and search routines write. */
export function loadTraffic() {
  const readers = new Map();
  for (const p of readJson("docs/desk/traffic.json")?.beacon?.pages ?? []) {
    if (p.k?.startsWith("/news/")) readers.set(slugOf(p.k), p.n ?? 0);
  }
  const google = readJson("docs/desk/search-console-pages.json")?.pages ?? {};
  return { readers, google };
}

/** Why a story passes the bar, or "" when it does not. */
export function drawsTraffic(slug, publishedAt, traffic, now = Date.now()) {
  const r = traffic.readers.get(slug) ?? 0;
  const g = traffic.google[slug]?.web14 ?? {};
  if (r >= BAR.readers) return `${r} readers`;
  if ((g.clicks ?? 0) >= BAR.clicks) return `${g.clicks} Google clicks`;
  if ((g.impressions ?? 0) >= BAR.impressions) return `${g.impressions} Google impressions`;
  if (publishedAt && now - Date.parse(publishedAt) < BAR.newDays * DAY) return "published in the last 7 days";
  return "";
}

function stories() {
  const out = [];
  for (const y of readdirSync(ARTICLES)) {
    for (const m of readdirSync(path.join(ARTICLES, y))) {
      for (const f of readdirSync(path.join(ARTICLES, y, m))) {
        if (!f.endsWith(".md")) continue;
        const text = readFileSync(path.join(ARTICLES, y, m, f), "utf8");
        const head = text.split("\n---", 1)[0];
        if (/^draft:\s*true/m.test(head) || /^authors:\s*\[news-desk\]/m.test(head)) continue;
        const field = (k) => new RegExp(`^${k}:\\s*"?([^"\\n]+)"?`, "m").exec(head)?.[1] ?? "";
        const publishedAt = field("publishedAt");
        if (!publishedAt || Date.parse(publishedAt) > Date.now()) continue;
        out.push({ slug: f.slice(0, -3), text, head, publishedAt, updatedAt: field("updatedAt") || publishedAt });
      }
    }
  }
  return out;
}

/** Dates a story is about: its key-dates file and the date on its hero card. */
function datesOf(s) {
  const dates = [];
  const k = readJson(`apps/news/key-dates/${s.slug}.json`);
  for (const row of Array.isArray(k) ? k : []) if (/^\d{4}-\d\d-\d\d$/.test(row.date ?? "")) dates.push(row.date);
  const card = /^ {2}date:\s*"(\d{4}-\d\d-\d\d)"/m.exec(s.head)?.[1];
  if (card) dates.push(card);
  return dates.map((d) => Date.parse(`${d}T12:00:00Z`));
}

const UNANNOUNCED = /not yet (been )?(announced|posted|published)|not announced|has not (announced|posted)/i;

function main() {
  const args = process.argv.slice(2);
  const all = args.includes("--all"), json = args.includes("--json");
  const asked = args.filter((a) => !a.startsWith("--"));
  const traffic = loadTraffic();
  const now = Date.now();
  if (asked.length) {
    const bySlug = new Map(stories().map((s) => [s.slug, s]));
    for (const slug of asked) {
      const s = bySlug.get(slug);
      const why = s ? drawsTraffic(slug, s.publishedAt, traffic, now) : "";
      console.log(`${slug}: ${!s ? "no such published story" : why ? `update (${why})` : "skip (below the traffic bar)"}`);
    }
    return;
  }
  const listed = [], skipped = [];
  for (const s of stories()) {
    const ahead = datesOf(s).filter((d) => d >= now - DAY && d <= now + 30 * DAY);
    if (!ahead.length) continue;
    const next = Math.min(...ahead);
    const age = Math.floor((now - Date.parse(s.updatedAt)) / DAY);
    const reason = UNANNOUNCED.test(s.text) && next <= now + 10 * DAY ? "says not yet announced" : age > 14 ? `updated ${age} days ago` : "";
    if (!reason) continue;
    const why = drawsTraffic(s.slug, s.publishedAt, traffic, now);
    const row = { slug: s.slug, date: new Date(next).toISOString().slice(0, 10), reason, traffic: why, readers: traffic.readers.get(s.slug) ?? 0, impressions: traffic.google[s.slug]?.web14?.impressions ?? 0 };
    (why ? listed : skipped).push(row);
  }
  const rank = (a, b) => b.readers - a.readers || b.impressions - a.impressions || a.date.localeCompare(b.date);
  listed.sort(rank); skipped.sort(rank);
  if (json) { console.log(JSON.stringify({ bar: BAR, listed, skipped: all ? skipped : skipped.length }, null, 1)); return; }
  console.log(`Update candidates that draw traffic: ${listed.length} (skipped for lack of traffic: ${skipped.length})`);
  for (const r of listed) console.log(`  ${r.date}  ${r.slug}  [${r.traffic}; ${r.reason}]`);
  if (all) { console.log("\nSkipped (below the traffic bar):"); for (const r of skipped) console.log(`  ${r.date}  ${r.slug}  [${r.reason}]`); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
