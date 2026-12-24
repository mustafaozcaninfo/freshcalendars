# Writing a guide for the depot

The guide is stored, not published. It must still be true on the day it goes live, days or weeks later. Read `.claude/skills/shop-article/SKILL.md` (sections 1, 3, 4, 5) first; its rules are binding, and what follows adds to it or wins over it.

**Input:** `.cache/shop/depot/facts/<slug>.json` (the topic, the angle, the products with their listing text, computed helpers, allowed links) and, for an alternatives guide, `.cache/shop/depot/facts/<slug>.brand.json` (what the brand's own pages state, each with its URL). Nothing else is a source. Never use outside knowledge about a product or a brand.

**Output:** `shop/depot/guides/<slug>.json`:

```json
{"slug": "...", "title": "40-70 characters, the first three words of primary_query first, then one fact only this page has",
 "subtitle": "30-92 characters, what the page compares, no prices", "meta_description": "120-155 characters",
 "type": "best|price|alternatives", "primary_query": "...", "cluster": "...", "lane": "...", "band": [0, 30],
 "products": [1, 2], "content": "<p>...</p>", "author": "Jessica Hartwell", "article_category": "planner-buying-guides",
 "product_category_id": 262, "related": ["live-guide-slug"], "image_query": "two or three words for a stock photo", "keywords": ["..."]}
```

Copy `slug`, `type`, `primary_query`, `cluster`, `lane`, `band` (price guides only), `article_category` and `product_category_id` from the facts file.

## Order of the page

1. The disclosure: `<p>Fresh Calendars Shop earns a commission when you buy through retailer links on this page, at no extra cost to you.</p>`
2. The answer, 50 to 90 words: two or three picks by name, each with the listed fact that decides it.
3. The picker table: "If you want | Pick | Why, from the listing". Six to eight rows, each a different need and a different product, the product name linked to its page (`/products/<slug>` from the facts file).
4. "How we chose" under a heading of its own wording: listings read, criteria in order, what was left out and why.
5. The comparison table: every product a row, linked; the columns are the facts a buyer filters on for this query. 4 to 6 columns.
6. One section per pick or per decision. Each pick gets its listed limit ("the listing does not state paper weight") and its `[product id="N"]`, once.
7. Four or more question headings in the words people type, each answered in 40 to 90 words from the listings. For an alternatives guide one of them says when the original is still the better buy.
8. The line on how the page was made: maker listings, collected by the Fresh Calendars team with AI help, checked before publishing; we do not test by hand.

1,200 to 2,100 words. 8 to 12 products (alternatives: 7 to 10, never more than 10).

## Prices do not go stale

- Never type a dollar amount. `{{price:ID}}` prints the price of the day, `{{each:ID:N}}` the price divided by N (N is a count the listing states: months, sheets, inches), `{{checked}}` the date. The first two are allowed only inside a table, and that table needs the words "Prices checked {{checked}}" in its caption.
- A table ordered by price uses `<tbody data-sort="price">`; it is sorted on the day.
- Prose never says which product is cheapest, dearest, on sale or better value: that can change before the page is live. "Under $30" may be written in a price guide, because the band is checked on the day.
- Do not write today's date, "this week", "now in stock" or "new".

## Facts

- Every number comes from the listing of the product it is attached to, or is computed and shown. When a listing contradicts itself (two sizes), say so.
- "The listing does not state" is a fact. Never say a product lacks something because the listing is silent.
- Claims (waterproof, no bleed, no subscription) are attributed: "the listing states".
- A published Fresh Calendars Score (field `score`) may be quoted exactly as "4.6 out of 5" with a link to `/how-we-rate-products`. No other rating exists.
- About a brand: only what `<slug>.brand.json` holds, in neutral words. Never claim a product is a copy, a dupe or made by the brand; the word "dupe" may appear once, as the word people search.
- No health, sleep, stress, focus, productivity, faith or money outcomes, no condition names, no delivery promises, no "tested", "tried" or "hands-on", no "readers love". No em dashes, no exclamation marks, none of the banned words in `shop/tools/article_check.py`, no "not X but Y".

## Links

Two or more freshcalendars.com pages from `links.freshcalendars` in the facts file, one or two shop categories from `links.categories`, one to three live guides from `links.guides`. Relative links for the shop (`/categories/...`, `/articles/...`, `/products/...`). No retailer links.

## Check

`python3 shop/tools/depot.py check <slug>` until it prints PASS. Fix the text, never the tool. A warning about even sentence lengths means the text reads like a machine wrote it: vary it. Write headings that name this page's subject; the check fails a heading any other guide uses.

Do not call the shop API, Amazon or the web. Do not touch git. Do not edit any file except your own guides.
