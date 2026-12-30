import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
const ROOT = "/home/user/freshcalendars";
const { unsupportedNames } = await import(ROOT + "/scripts/lib/print-record.mjs").catch(() => ({}));
const { UNIQUE_SINCE, storyHeroes, heroProblems } = await import(ROOT + "/scripts/lib/hero-hash.mjs");
const all = JSON.parse(readFileSync("/tmp/claude-0/s/551385033944/scratchpad/d6/keep.json", "utf8"));
for (const x of all) {
  const raw = readFileSync(path.join(ROOT, x.path), "utf8"), m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw);
  const fm = parseYaml(m[1]); const { assets, downloads, ...rest } = fm;
  if (unsupportedNames && assets?.printable?.data) { const n = unsupportedNames(assets.printable.data, `${m[2]}\n${JSON.stringify(rest)}`, assets.printable.kit); if (n.length) console.log("NAMES", x.slug, JSON.stringify(n)); }
}
const hs = storyHeroes(path.join(ROOT, "apps/news/src/content/articles")); const mine = new Set(all.map((x) => x.slug));
for (const s of hs.filter((s) => mine.has(s.slug))) for (const p of await heroProblems(s.slug, hs)) console.log("HERO", s.slug, p);
console.log("quick done");
