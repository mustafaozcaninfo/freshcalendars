// POST /api/shop-hook: the shop (FreshStore) tells us when an offer is confirmed dead or a product is
// retired (shop/API.md section 5). Only a delivery signed with our secret is kept, one small file per
// event in the private state bucket; scripts/shop-dead-offers.mjs turns them into the list of guides
// to repair (docs/desk/shop-dead-offers.md). Without SHOP_WEBHOOK_SECRET it answers 503, so the shop
// tries again later instead of losing the event.
const KEEP = new Set(["offer.dead", "product.retired", "webhook.test"]);
const MAX_BODY = 65536;
const MAX_AGE = 300;

const reply = (status) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function shopHook(request, env, now = Date.now()) {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  if (!env.SHOP_WEBHOOK_SECRET) return reply(503);
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY) return reply(413);
  const raw = await request.arrayBuffer();
  if (raw.byteLength > MAX_BODY) return reply(413);
  if (!(await signed(request.headers.get("X-FreshStore-Signature") ?? "", raw, env.SHOP_WEBHOOK_SECRET, now))) return reply(401);

  let hook;
  try { hook = JSON.parse(new TextDecoder().decode(raw)); } catch { return reply(400); }
  if (!KEEP.has(hook?.event)) return reply(204);
  if (!/^[\w-]{1,80}$/.test(hook.id ?? "")) return reply(400);
  // The id is the same on every retry, so a repeat overwrites its own file.
  const key = hook.event === "webhook.test" ? "shop-hooks/test.json" : `shop-hooks/events/${hook.id}.json`;
  await env.STATE.put(key, JSON.stringify({ id: hook.id, event: hook.event, created_at: hook.created_at, data: hook.data }), {
    httpMetadata: { contentType: "application/json" },
  });
  return reply(204);
}

/** Header "t=<unix seconds>,v1=<hex>": HMAC SHA-256 of "<t>.<raw body>", at most five minutes old. */
async function signed(header, raw, secret, now) {
  const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/i.exec(header.replace(/\s/g, ""));
  if (!m || Math.abs(now / 1000 - Number(m[1])) > MAX_AGE) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const head = enc.encode(`${m[1]}.`);
  const message = new Uint8Array(head.length + raw.byteLength);
  message.set(head);
  message.set(new Uint8Array(raw), head.length);
  // crypto.subtle.verify compares in constant time.
  return crypto.subtle.verify("HMAC", key, Uint8Array.from(m[2].match(/../g), (h) => parseInt(h, 16)), message);
}
