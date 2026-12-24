// The guides that still show a product Amazon no longer sells: docs/desk/shop-dead-offers.{json,md}.
// Input: the shop's webhook events (cloudflare/shop-hook.js, copied from the state bucket by
// .github/workflows/search-console.yml) and shop/articles/registry.json. No network.
//   node scripts/shop-dead-offers.mjs <folder of event files>
// A product leaves the list by itself once its guides' registry entries no longer name it. Dead
// products in no guide need nothing here: shop/tools/stock_pass.py hides those every day.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Rows for guides to repair, newest first, one per product. */
export function deadInGuides(events, registry) {
  const rows = new Map();
  for (const e of [...events].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))) {
    const d = e.data ?? {};
    const ids = e.event === "offer.dead" ? d.product_ids ?? [] : e.event === "product.retired" ? [d.id] : [];
    for (const id of ids) {
      const guides = registry.filter((a) => a.enabled !== false && (a.products ?? []).includes(id)).map((a) => a.slug);
      if (guides.length) rows.set(id, { product: id, title: d.title ?? "", asin: d.merchant_offer_id ?? rows.get(id)?.asin ?? "", since: String(e.created_at).slice(0, 10), guides });
    }
  }
  return [...rows.values()].sort((a, b) => b.since.localeCompare(a.since) || a.product - b.product);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  const events = dir && existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8"))) : [];
  const rows = deadInGuides(events, JSON.parse(readFileSync(path.join(ROOT, "shop/articles/registry.json"), "utf8")));
  const cell = (s) => String(s).replace(/[|\r\n<>[\]`]/g, " ").trim().slice(0, 90);
  writeFileSync(path.join(ROOT, "docs/desk/shop-dead-offers.json"), `${JSON.stringify(rows, null, 1)}\n`);
  writeFileSync(path.join(ROOT, "docs/desk/shop-dead-offers.md"), `# Guides that show a dead product

Written daily by \`scripts/shop-dead-offers.mjs\` from the shop's webhook. The shop calls an offer dead after three misses over five days. Check the product with the Creators API, then swap it in each guide (\`shop-article\` skill, section 8) and update the registry; the row then goes away.

${rows.length ? `| Product | Dead since | Amazon id | Guides |\n|---|---|---|---|\n${rows.map((r) => `| ${r.product} ${cell(r.title)} | ${r.since} | ${cell(r.asin)} | ${r.guides.join(", ")} |`).join("\n")}` : "Nothing to repair."}
`);
  console.log(`${events.length} events, ${rows.length} dead products still in guides`);
}
