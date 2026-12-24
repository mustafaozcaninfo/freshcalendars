import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { shopHook } from "./shop-hook.js";

const SECRET = "test-secret";
const send = async ({ body = { id: "a1-b2", event: "offer.dead", created_at: "2026-12-24T05:00:00+00:00", data: { id: 5, product_ids: [31] } }, age = 0, secret = SECRET, tamper = "", method = "POST", configured = true } = {}) => {
  const puts = [];
  const env = { STATE: { put: async (k, v) => { puts.push([k, JSON.parse(v)]); } }, ...(configured ? { SHOP_WEBHOOK_SECRET: SECRET } : {}) };
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  const t = Math.floor(Date.now() / 1000) - age;
  const v1 = createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  const res = await shopHook(new Request("https://freshcalendars.com/api/shop-hook", {
    method, headers: { "X-FreshStore-Signature": `t=${t},v1=${v1}` }, ...(method === "POST" ? { body: raw + tamper } : {}),
  }), env);
  return { status: res.status, puts };
};

test("a signed dead offer is kept under its delivery id", async () => {
  const { status, puts } = await send();
  assert.equal(status, 204);
  assert.equal(puts[0][0], "shop-hooks/events/a1-b2.json");
  assert.deepEqual(puts[0][1].data.product_ids, [31]);
});

test("a wrong secret, a changed body or an old signature is refused and nothing is written", async () => {
  for (const bad of [{ secret: "other" }, { tamper: " " }, { age: 400 }]) {
    const { status, puts } = await send(bad);
    assert.equal(status, 401);
    assert.equal(puts.length, 0);
  }
});

test("other events, bad ids, GET and a missing secret write nothing", async () => {
  for (const [opts, want] of [
    [{ body: { id: "x", event: "product.created", data: {} } }, 204],
    [{ body: { id: "../contact/x", event: "offer.dead", data: {} } }, 400],
    [{ body: "not json" }, 400], [{ method: "GET" }, 405], [{ configured: false }, 503],
  ]) {
    const { status, puts } = await send(opts);
    assert.equal(status, want);
    assert.equal(puts.length, 0);
  }
});
