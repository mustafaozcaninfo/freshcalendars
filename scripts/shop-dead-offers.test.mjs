import assert from "node:assert/strict";
import { test } from "node:test";
import { deadInGuides } from "./shop-dead-offers.mjs";

test("lists a dead product once with its live guides, and drops one no guide shows", () => {
  const dead = (created_at, product_ids) => ({ event: "offer.dead", created_at, data: { title: "T", merchant_offer_id: "B0", product_ids } });
  const registry = [{ slug: "a", products: [1, 2] }, { slug: "b", products: [1] }, { slug: "off", enabled: false, products: [1] }];
  const rows = deadInGuides([dead("2026-12-22T00:00:00Z", [1, 9]), dead("2026-12-24T00:00:00Z", [1]), { event: "product.retired", created_at: "2026-12-23T00:00:00Z", data: { id: 2, title: "R" } }], registry);
  assert.deepEqual(rows.map((r) => [r.product, r.since, r.guides]), [[1, "2026-12-24", ["a", "b"]], [2, "2026-12-23", ["a"]]]);
});
