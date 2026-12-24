// freshcalendars.com on Cloudflare Workers. Pages, feeds and sitemaps are static assets (dist/cf/public,
// built by cloudflare/assemble.mjs) and never reach this code. The Worker only runs for:
//   - /news/downloads/*  printables, read from R2 with the story canonical as a Link header, and kept
//                        in the edge cache under their content hash (a new file, a new entry);
//   - /assets/*          calendar PDFs, read from R2 with their page as the Link canonical; every
//                        other calendar file goes to the CDN host as before (301);
//   - /api/contact       the contact form (Turnstile, then email to the owner and a copy in R2);
//   - /api/pv            the first-party page-view beacon (Workers Analytics Engine, see pageView);
//   - /api/shop-hook     signed events from the shop: dead offers, retired products (shop-hook.js);
//   - anything no file answers: old calendar URLs (301) or the site's 404 page.
// Its cron trigger starts the timed GitHub Actions jobs (cron.js).
// Everything else that used to need PHP or nginx (/news/ 301s, image moves) is in _redirects.
import { legacyRedirect, noPageRedirect } from "./legacy-redirects.js";
import { scheduled } from "./cron.js";
import { shopHook } from "./shop-hook.js";
import { CDN, PACKS, packFile } from "./products.js";
import PDF_CANONICAL from "../dist/cf/pdf-canonical.json";
import DOWNLOAD_VERSIONS from "../dist/cf/download-versions.json";
import NEWS_REDIRECTS from "../dist/cf/news-redirects.json";
import CALENDAR_PAGES from "../dist/cf/calendar-canonical.json";

const HTML_CACHE = "public, max-age=300, stale-while-revalidate=3600";
const NEWS_CACHE = "public, max-age=300, stale-while-revalidate=600";
const DOWNLOAD_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
/** How long the edge keeps a printable: the key holds its content hash, so a changed file never hits an old entry. */
const EDGE_TTL = "public, max-age=2592000";
const SUBJECTS = ["general", "download", "licensing", "other"];

export default {
  scheduled,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    // Only one shop path is routed here (wrangler.jsonc): the IndexNow key file. Anything else on
    // that host would be a routing mistake, so it gets a plain 404 and never the calendar site.
    if (url.hostname === SHOP_HOST) return shopKeyFile(path);
    try {
      if (path === "/api/contact" || path === "/api/contact.php") return await contact(request, env, ctx);
      if (path === "/api/pv") return await pageView(request, env);
      if (path === "/api/order") return await order(request, env);
      if (path === "/api/shop-hook") return await shopHook(request, env);
      if (path.startsWith("/news/downloads/")) return await download(request, env, path, ctx);
      if (path.startsWith("/assets/")) {
        return /\.pdf$/i.test(path) ? await download(request, env, path, ctx) : Response.redirect(`${CDN_ORIGIN}${path}${url.search}`, 301);
      }
      const target = legacyRedirect(path, url.search) ?? noPageRedirect(path, url.search) ?? (await newsRedirect(request, env, path));
      if (target) return Response.redirect(target, 301);
      return await notFound(request, env, path);
    } catch (err) {
      console.error(path, err && err.stack ? err.stack : err);
      return new Response("Server error", { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  },
};

/** The site's own 404 page (the /news/ one under /news/), sent with status 404 as nginx did. */
async function notFound(request, env, path) {
  const news = path === "/news" || path.startsWith("/news/");
  const page = await env.ASSETS.fetch(new URL(news ? "/news/404.html" : "/404.html", request.url));
  const headers = new Headers({ "Content-Type": "text/html; charset=utf-8" });
  // nginx refused dotfiles (/.env, /.git/) before its cache headers applied.
  if (!/\/\./.test(path)) headers.set("Cache-Control", news ? NEWS_CACHE : HTML_CACHE);
  return new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers });
}

const MONTH_NAMES = "january|february|march|april|may|june|july|august|september|october|november|december";
const STUDIO_MONTH = new RegExp(`^/assets/(?:studio/([0-9]{4})/(${MONTH_NAMES})|([0-9]{4})/monthly/(${MONTH_NAMES}))/`);
const YEAR_SHEET = /^\/assets\/(?:studio\/yearly\/([0-9]{4})|([0-9]{4})\/yearly)\//;
const SITE = "https://freshcalendars.com";
const CDN_ORIGIN = "https://cdn.freshcalendars.com";
const SHOP_HOST = "shop.freshcalendars.com";
/** IndexNow key of the shop (public by design: search engines read it at /<key>.txt on the shop host). */
const SHOP_INDEXNOW_KEY = "4e1d37032570e565a8243bd68fabd106";

function shopKeyFile(path) {
  if (path !== `/${SHOP_INDEXNOW_KEY}.txt`) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(SHOP_INDEXNOW_KEY, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

/**
 * The page a PDF belongs to. News printables come from the build's map; an ink-saver or A4 copy the
 * map does not list takes the page of the sheet it is a copy of. Calendar sheets name the page of
 * their month or year: the canonical that page itself declares (calendar-canonical.json, read from
 * the built pages), so a PDF never points at a page that points somewhere else.
 */
export function pdfCanonical(path) {
  if (path.startsWith("/news/")) return PDF_CANONICAL[path] ?? PDF_CANONICAL[path.replace(/(?:-ink|-a4)+\.pdf$/, ".pdf")] ?? null;
  const month = STUDIO_MONTH.exec(path);
  if (month) {
    const year = month[1] ?? month[3], name = month[2] ?? month[4];
    return CALENDAR_PAGES[`${name}-${year}`] ?? `${SITE}/${name}-calendars.html`;
  }
  const year = YEAR_SHEET.exec(path);
  if (year) return CALENDAR_PAGES[year[1] ?? year[2]] ?? `${SITE}/printable-calendars.html`;
  if (path.startsWith("/assets/blank/yearly/")) return `${SITE}/printable-blank-yearly-calendar.html`;
  if (path.startsWith("/assets/blank/")) return `${SITE}/blank-calendars.html`;
  if (path.startsWith("/assets/weekly/")) return `${SITE}/printable-weekly-calendar.html`;
  if (path.startsWith("/assets/school/")) return `${SITE}/printable-school-calendar.html`;
  return null;
}

/**
 * Two wrong addresses that have a right one under /news/: a story linked without its /news/ prefix,
 * and the calendar file of a story that has no key dates any more or was renamed (its page is the
 * answer, and a renamed story's page redirects on from there).
 */
async function newsRedirect(request, env, path) {
  const slug = (/^\/news\/([a-z0-9-]+)\/dates\.ics$/.exec(path) ?? /^\/([a-z0-9]+(?:-[a-z0-9]+){2,})\/?$/.exec(path))?.[1];
  if (!slug) return null;
  // The asset router answers 200 for a live story and 301 for a renamed one; anything else is a real 404.
  const page = await env.ASSETS.fetch(new Request(new URL(`/news/${slug}/`, request.url), { redirect: "manual" }));
  return page.status < 400 ? `${SITE}/news/${slug}/` : null;
}

/** Response headers for a printable: type and validators from R2, our cache policy, the story canonical. */
function downloadHeaders(object, path) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Last-Modified", object.uploaded.toUTCString());
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", DOWNLOAD_CACHE);
  headers.set("CDN-Cache-Control", "public, max-age=2592000");
  const canonical = pdfCanonical(path);
  if (canonical) headers.set("Link", `<${canonical}>; rel="canonical"`);
  return headers;
}

/** 304 when the client already holds this version (If-None-Match), else null. */
function notModified(request, headers) {
  const inm = request.headers.get("If-None-Match");
  if (!inm || !headers.get("ETag")) return null;
  const tags = inm.split(",").map((t) => t.trim().replace(/^W\//, ""));
  return tags.includes("*") || tags.includes(headers.get("ETag")) ? new Response(null, { status: 304, headers }) : null;
}

/**
 * Printables live in R2 under the same path; PDFs name their story as canonical (pdf-meta.mjs).
 * Whole-file GETs are answered from the edge cache, keyed by the file's content hash
 * (download-versions.json, written by the news build), so after the first reader in a region
 * the file no longer goes back to R2. Range and HEAD requests, and files the build did not
 * hash, read R2 directly as before.
 */
async function download(request, env, path, ctx) {
  const moved = NEWS_REDIRECTS[path];
  if (moved) return Response.redirect(new URL(moved, request.url).href, 301);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  let key;
  try {
    key = decodeURIComponent(path.slice(1));
  } catch {
    return notFound(request, env, path);
  }

  const version = DOWNLOAD_VERSIONS[path];
  if (version && request.method === "GET" && !request.headers.has("Range") && typeof caches !== "undefined") {
    const cacheKey = new Request(new URL(`${path}?v=${version}`, request.url).href);
    const hit = await caches.default.match(cacheKey);
    if (hit) {
      const headers = new Headers(hit.headers);
      headers.set("Cache-Control", DOWNLOAD_CACHE);
      headers.set("X-Edge-Cache", "HIT");
      return notModified(request, headers) ?? new Response(hit.body, { headers });
    }
    const object = await env.CDN.get(key);
    if (!object) return notFound(request, env, path);
    const headers = downloadHeaders(object, path);
    headers.set("Content-Length", String(object.size));
    const stored = new Headers(headers);
    stored.set("Cache-Control", EDGE_TTL);
    const [forCache, forClient] = object.body.tee();
    ctx?.waitUntil(caches.default.put(cacheKey, new Response(forCache, { headers: stored })));
    headers.set("X-Edge-Cache", "MISS");
    return notModified(request, headers) ?? new Response(forClient, { headers });
  }

  const object = request.method === "HEAD"
    ? await env.CDN.head(key)
    : await env.CDN.get(key, { onlyIf: request.headers, range: request.headers });
  if (!object) return notFound(request, env, path);

  const headers = downloadHeaders(object, path);
  if (request.method === "HEAD") {
    headers.set("Content-Length", String(object.size));
    return new Response(null, { headers });
  }
  // onlyIf failed: the client's copy is current.
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  if (object.range && request.headers.has("Range")) {
    const { offset = 0, length = object.size - offset } = object.range;
    headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set("Content-Length", String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(object.size));
  return new Response(object.body, { headers });
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/**
 * The contact form (generator sitePages.ts, /page/contact/). Same checks and answers as the old
 * api/contact.php; Turnstile replaces nothing the PHP had, it is the spam gate the database rate
 * limit used to be. Each message is kept in the private state bucket first, so a mail failure
 * never loses one, then mailed to the verified owner address through Email Routing.
 */
async function contact(request, env, ctx) {
  if (request.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "Please fill in the form." }, 400);
  }
  const field = (name) => String(form.get(name) ?? "").trim();
  if (field("website")) return json({ ok: true }); // honeypot

  const name = field("name");
  const email = field("email");
  let subject = field("subject") || "general";
  const message = field("message");
  if (!name || [...name].length > 120) return json({ ok: false, error: "Please enter a valid name." }, 422);
  if (!email || [...email].length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Please enter a valid email." }, 422);
  }
  if (!SUBJECTS.includes(subject)) subject = "general";
  if (!message || [...message].length > 5000) {
    return json({ ok: false, error: "Please enter a message (max 5000 characters)." }, 422);
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "";
  const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET ?? "", response: field("cf-turnstile-response"), remoteip: ip }),
  }).then((r) => r.json()).catch(() => ({ success: false }));
  if (!verify.success) {
    return json({ ok: false, error: "Please complete the verification and try again." }, 403);
  }

  const now = new Date();
  const id = `${now.toISOString().replace(/[:.]/g, "-")}-${crypto.randomUUID().slice(0, 8)}`;
  const record = { name, email, subject, message, ip, userAgent: (request.headers.get("User-Agent") ?? "").slice(0, 255), createdAt: now.toISOString() };
  await env.STATE.put(`contact/${now.toISOString().slice(0, 7)}/${id}.json`, JSON.stringify(record, null, 2), {
    httpMetadata: { contentType: "application/json" },
  });
  ctx.waitUntil(mailOwner(env, record).catch((err) => console.error("contact mail", err)));
  return json({ ok: true });
}

async function mailOwner(env, r) {
  if (!env.CONTACT_MAIL || !env.CONTACT_TO) return;
  const subject = `[FreshCalendars] Contact: ${r.subject}`;
  const text = `Fresh Calendars contact form\n\nName: ${r.name}\nEmail: ${r.email}\nSubject: ${r.subject}\nIP: ${r.ip}\n\n${r.message}\n`;
  await env.CONTACT_MAIL.send({
    from: { email: env.CONTACT_FROM, name: "Fresh Calendars" },
    to: env.CONTACT_TO,
    replyTo: r.email,
    subject,
    text,
  });
}

/**
 * The page a buyer lands on after paying for a printable pack (docs/PACKS.md). The Stripe Payment
 * Link sends them to /api/order?session_id={CHECKOUT_SESSION_ID}; we ask Stripe whether that
 * session is paid and which pack it bought (the link's metadata `pack`), then show the download.
 * The same address works again later, so the receipt email's link is the buyer's copy.
 * Never cached and never indexed. Without STRIPE_SECRET nothing is for sale and this is a 404.
 */
const ORDER_PAGE = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} | Fresh Calendars</title><style>body{margin:0;font:17px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#16202b;background:#f6f8fa}main{max-width:620px;margin:8vh auto;padding:28px 24px;background:#fff;border:1px solid #d9dee5;border-radius:14px}h1{margin:0 0 10px;font-size:26px;line-height:1.25}a.b{display:inline-block;margin:10px 0 14px;padding:13px 22px;border-radius:10px;background:#0f766e;color:#fff;font-weight:700;text-decoration:none}p{margin:0 0 12px}small{color:#55606e}@media(prefers-color-scheme:dark){body{background:#0f1720;color:#e7edf3}main{background:#17212c;border-color:#2b3947}small{color:#a9b4c0}}</style></head><body><main><h1>${title}</h1>${body}<p><small><a href="${SITE}/">Fresh Calendars</a></small></p></main></body></html>`;
const orderResponse = (status, title, body) => new Response(ORDER_PAGE(title, body), { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } });
const ORDER_HELP = `<p>Write to <a href="mailto:info@freshcalendars.com">info@freshcalendars.com</a> from the email address on your receipt and we will send the files or refund the payment.</p>`;

export async function order(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
  const id = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!env.STRIPE_SECRET || !/^cs_(?:test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return orderResponse(404, "Order not found", ORDER_HELP);
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET}` } });
  if (res.status === 404) return orderResponse(404, "Order not found", ORDER_HELP);
  if (!res.ok) return orderResponse(502, "We could not check your order just now", `<p>Your payment is safe. Reload this page in a minute.</p>${ORDER_HELP}`);
  const session = await res.json();
  const pack = PACKS.find((p) => p.id === (session.metadata && session.metadata.pack));
  if (!pack) return orderResponse(404, "Order not found", ORDER_HELP);
  if (session.payment_status !== "paid") return orderResponse(402, "Payment not finished", `<p>Stripe has not confirmed this payment yet. If you paid, reload this page in a minute.</p>${ORDER_HELP}`);
  return orderResponse(200, "Thank you. Your pack is ready.", `<p><strong>${pack.name}</strong></p><a class="b" href="${CDN}${packFile(pack)}" download>Download the ZIP file</a><p>The ZIP holds four PDF files (US Letter and A4, Sunday and Monday start) and a short note on printing. Keep this page's address: it opens the download again.</p><p>Stripe has emailed your receipt. Refunds within ${pack.refundDays} days: write to <a href="mailto:info@freshcalendars.com">info@freshcalendars.com</a>.</p>`);
}

const PV_BOTS = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|curl|wget|python|axios|node-fetch|go-http/i;
const PV_MOBILE = /Mobi|Android|iPhone|iPod/i;
const PV_TABLET = /iPad|Tablet/i;

/**
 * First-party page-view beacon. News and calendar pages send one small POST when the reader leaves or hides the
 * tab (sendBeacon on pagehide or visibilitychange), so ad blockers, late gtag.js and readers who
 * leave in two seconds are all counted, and bots that run no JavaScript are not. Stored in the
 * Workers Analytics Engine dataset fc_pageviews (binding PV, three months, read by
 * scripts/news-traffic.mjs): blob1 path, blob2 referrer host, blob3 country, blob4 device,
 * blob5 the element of the slowest interaction, blob6 the script host that ran longest in its frame;
 * blob7 the site: empty for /news/ (as in every row written before Nov. 20, 2026), "cal" for a calendar page;
 * double3 that interaction's Interaction to Next Paint (INP) in ms, double4 its input delay;
 * double1 seconds on page (capped at 30 minutes, so a tab left open does not skew averages), double2 deepest scroll in percent. No cookie, no IP, no user id.
 * Always answers 204 so a refused or broken beacon never shows an error to the reader.
 */
export async function pageView(request, env) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST" || !env.PV) return done;
  const site = request.headers.get("Sec-Fetch-Site");
  const origin = request.headers.get("Origin");
  if (site ? site !== "same-origin" : origin && origin !== new URL(request.url).origin) return done;
  const ua = request.headers.get("User-Agent") || "";
  if (!ua || PV_BOTS.test(ua)) return done;
  const raw = await request.text();
  if (raw.length > 1024) return done;
  let d;
  try { d = JSON.parse(raw); } catch { return done; }
  const p = typeof d.p === "string" ? d.p : "";
  if (!/^\/[\w\-./%]{0,200}$/.test(p)) return done;
  const ref = typeof d.r === "string" && /^[a-z0-9.-]{1,100}$/i.test(d.r) ? d.r.toLowerCase() : "";
  const num = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);
  const device = PV_TABLET.test(ua) ? "tablet" : PV_MOBILE.test(ua) ? "mobile" : "desktop";
  const tag = (v, re) => (typeof v === "string" && re.test(v) ? v : "");
  try {
    env.PV.writeDataPoint({
      indexes: [p.slice(0, 96)],
      blobs: [p, ref, (request.cf && request.cf.country) || "", device, tag(d.it, /^[a-z0-9#._-]{1,60}$/i), tag(d.is, /^[a-z0-9.-]{1,80}$/i), p.startsWith("/news/") ? "" : "cal"],
      doubles: [num(d.t, 1800), num(d.s, 100), num(d.i, 10000), num(d.id, 10000)],
    });
  } catch (err) {
    // Over the free daily allowance or a dataset error: drop the view, never the page.
    console.error("pv", err && err.message ? err.message : err);
  }
  return done;
}
