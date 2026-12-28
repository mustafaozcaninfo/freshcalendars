#!/usr/bin/env node
/**
 * Price check reader (docs/DESK.md "Price check: the Food & Menus model").
 * Opens a chain's own online menu with one restaurant selected, the way a visitor's browser does,
 * and saves every dish with its listed price. Works on the menu pages of Olive Garden, LongHorn
 * Steakhouse and other sites built the same way (one page, a heading per menu section,
 * `?setRestaurant=<id>`; the id is the last part of the restaurant's /locations/ URL).
 *
 *   node scripts/news-price-read.mjs https://www.olivegarden.com 1451 out.json [menu/classic-entrees]
 *
 * Prices are never taken from a summary tool or a third-party site: a research agent's summary of
 * these pages named the wrong restaurant and a wrong price on Dec. 28, 2026. If the page answers
 * with a challenge or an error, stop and tick the item blocked; do not work around it.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base, id, out, path = "menu"] = process.argv.slice(2);
if (!base || !id || !out) { console.error("usage: news-price-read.mjs <site> <restaurant id> <out.json> [menu path]"); process.exit(1); }
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ locale: 'en-US', viewport: { width: 1280, height: 2400 } })).newPage();
  const url = `${base}/${path}?setRestaurant=${id}`; const res = { url, id, readAt: new Date().toISOString(), restaurant: null, phone: null, items: [] };
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(7000);
  const n = await p.evaluate(() => document.querySelectorAll('h1').length);
  for (let i = 0; i < n; i++) { await p.evaluate(i => document.querySelectorAll('h1')[i]?.scrollIntoView(), i); await p.waitForTimeout(1800); }
  await p.evaluate(() => scrollTo(0, 0)); for (let i = 0; i < 70; i++) { await p.mouse.wheel(0, 900); await p.waitForTimeout(350); }
  const { t, heads } = await p.evaluate(() => ({ t: document.body.innerText, heads: [...document.querySelectorAll('h1')].map(h => h.innerText.trim()) }));
  await b.close(); const H = new Set(heads.map(h => h.toLowerCase())); const L = t.split('\n').map(s => s.trim()).filter(Boolean);
  const li = L.indexOf('CHANGE LOCATION'); if (li > 1) { res.restaurant = L[li - 2]; res.phone = L[li - 1]; }
  let sec = '', started = false; const seen = new Set();
  for (let i = 1; i < L.length; i++) { const s = L[i];
    if (H.has(s.toLowerCase()) && L.slice(i + 1, i + 8).some(x => /^(Starting at )?\$\d/.test(x))) { sec = heads.find(h => h.toLowerCase() === s.toLowerCase()); started = true; continue; }
    const m = s.match(/^(Starting at )?\$(\d+\.\d\d)\s*\|?\s*(.*)$/);
    if (m && started && !/^\$|^ADD$|^NEW!$|^Starting/.test(L[i - 1])) { const k = sec + '|' + L[i - 1]; if (!seen.has(k)) { seen.add(k); res.items.push({ section: sec, name: L[i - 1], price: +m[2], from: !!m[1], cal: m[3] || '' }); } } }
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); const by = {}; res.items.forEach(i => by[i.section] = (by[i.section] || 0) + 1);
  console.log(out, '|', res.restaurant, res.phone, '|', res.items.length, '|', JSON.stringify(by)); })();
