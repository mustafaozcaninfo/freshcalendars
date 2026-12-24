# FreshStore Site API: our working guide

Our own guide to the FreshStore Site API for shop.freshcalendars.com, arranged around the jobs in `README.md` and `HANDOFF.md`. It is built from the platform's public reference (https://guides.freshstore.com/article/729-freshstore-api, version of Dec. 8, 2026, checked by the platform against its routes on Dec. 3) plus what we learned on the live store.

- **Full reference, out of git:** `.cache/shop/api-freshstore.md` (the guide as text, 260 KB) and `.cache/shop/openapi-freshstore.yaml` (OpenAPI 3.1, from https://www.freshstore.com/developers/openapi). Fetch both again when the changelog moves; read the section you need before a call this guide does not cover.
- **When the two disagree,** trust the live store, then fix this file.
- **What is open on our store today:** `python3 shop/tools/api_probe.py` (read only, about 30 calls) prints the status of every newer endpoint. Run it after the platform's changelog moves and paste the dated result into section 9.

Contents: 1. Basics · 2. Keys · 3. Our guardrails · 4. Recipes · 5. Webhooks · 6. Growth tools · 7. Endpoint reference · 8. Gotchas · 9. What is open on our store · 10. What the API cannot do

## 1. Basics

| Item | Value |
|---|---|
| Base URL | `https://shop.freshcalendars.com/api/` (`fs.BASE`) |
| Auth | `Authorization: Bearer <key>`; the key comes from `FRESHSTORE_TOKEN` or `.cache/shop/token` |
| User-Agent | Requests that carry a key are not filtered; we still send `FreshCalendarsScript/1.0` |
| Rate limit | 60 a minute per key, per site. Headers `X-RateLimit-Limit` and `X-RateLimit-Remaining`; over the limit you get 429 (`fs.call` waits 20 s and retries) |
| Body | JSON in, JSON out. Booleans may be `true`/`false` or `"1"`/`"0"` |
| Wrapper | Most answers are `{"data": ...}`. Exceptions: `store/instant-store-readiness` and `store/product-twins` (no wrapper), settings writes (`{"message": ...}`), `DELETE` (204, empty, except tags and populators) |
| Dates | Stored in UTC. Since Dec. 3, 2026 a date sent with an offset is converted (`2026-12-10T09:00:00-05:00` is stored as 14:00 UTC); a date with no offset is read as UTC |

```python
import sys; sys.path.insert(0, 'shop/tools')
from fs import call, backup, WORK
status, body = call('GET', 'products/213?include=offers,categories,brand')
```

A worktree has no `.cache/`: export the key from the main checkout for the command, never copy it.

```bash
export FRESHSTORE_TOKEN="$(tr -d '[:space:]' < /path/to/FreshCalendars/.cache/shop/token)"
```

**Pagination.** Lists take `page` and `per_page` (default 15, max 100) and return `data`, `links` and `meta` (`meta.total`, `meta.last_page`). Exceptions: `GET redirects` (default 50, only `meta.total`, `per_page`, `current_page`), `GET internal-links` and `GET products/review-drafts` (default 25). `fetchall.py` pages through every enabled product.

**Errors**

| Code | Meaning | What we do |
|---|---|---|
| 401 | The key's user has no API access | Ask the owner |
| 402 `not_enough_chips` | AI endpoint, not enough AI chips | Stop. Never retry |
| 403 `{"error":"Forbidden"}` | Missing, bad or expired key (a bad key is 403, not 401), or a platform-only route | Check the token file first: a wrong paste gives exactly this on every path |
| 403 `{"message":"This token does not have ..."}` | The key lacks the ability | Ask the owner for the ability; do not work around it |
| 403 `{"message": "... <date>"}` | A feature still in its Early Access window (webhooks, tags, page import) | Wait for the date in the message |
| 403 HTML page | CDN blocked a User-Agent (site pages, not `/api`) | Use a browser UA (`ui_shot.mjs`, `crawl.py`) |
| 404 `{"error":"Not Found"}` | Unknown route or id | |
| 409 | Site upgrading, an unpublished Live Site Editor draft (`editor_draft`), new design off, or a state conflict (`no_run`, `no_draft`, `already_rated`, `switched_off`, `daily_limit_reached`) | Read the body. For "upgrading" wait a minute and retry once; for a draft, ask the owner |
| 422 | Validation or a business rule; `errors` names the field | Read `message`, fix, resend |
| 429 | Rate limit | Wait for the minute to roll over |
| 502 | A merchant search failed (`products/search-merchants`) | Retry later |
| 503 | Site installing (`Retry-After: 30`) or an AI call failed | Retry later |

**Queued calls answer 202.** `products/import-links`, `products/bulk` (live), `redirects/bulk` over 50 rows, `store/retire-catalogue` (live), `tags/run-rules`, `populators/{id}/run`, `feeds/{id}/import`, `products/{id}/find-offers`, `offers/force-update`, `store/rebuild-sitemap`, `webhooks/{id}/test`. Only redirects, retire and CSV import have a result endpoint; for the others read the records back.

## 2. Keys

Keys are made in the admin (Settings > API Keys), one site at a time, and shown once. The API cannot create them and GitHub cannot give a secret back, so a lost key means a new key.

| Kind | What it reaches |
|---|---|
| **Full Access (`*`)**, ours | Everything in this guide except the Fresh Connect only routes. The only kind that may call `users/login-link`. `header_scripts` and `footer_scripts` change only with a key the site owner made |
| Broad Read / Write | GET needs Read, the rest need Write; with no `resource:verb` box ticked it covers every resource |
| Scoped (`products:read` ...) | The first path segment must match a ticked resource (table below). The admin offers no `store:write`, so a scoped key cannot call `POST store/...` (clear cache included) |
| "AI assistant" presets | A scoped set that expires after 90 days and leaves out `settings`, so no redirects |
| **Fresh Connect key** (the platform's connector for AI assistants, set up at my.freshstore.com) | A fixed list of routes, every write logged in a change set with undo (`X-Write-Log-Id`, `mcp/changes/{id}/undo`), plus `PATCH bulk/text`, `POST {type}/{id}/restore`, `GET mcp/audit` and `GET mcp/activity`. Never reaches scripts, HTML hooks, credentials, webhooks, users or visitor rows. A new article is always a draft |

| Path | Resource |
|---|---|
| `products`, `tags`, `tag-groups`, `feeds` | products |
| `offers` | offers |
| `categories`, `populators`, `keep-fresh` | categories |
| `brands` | brands |
| `articles`, `article-factory`, `internal-links`, `images` | articles |
| `article-categories` | article-categories |
| `pages`, `zones` | pages |
| `settings`, `launch-plan`, `redirects` | settings |
| `store`, `tools`, `recommendations`, `keywords` | store |
| `webhooks` | webhooks, plus the read ability of each event's resource |
| `analytics` | analytics |
| `data` | data |
| `users` | users |

Our scripts assume the Full Access key. The undo that the Fresh Connect key gives is the one thing ours lacks: with our key **the backup is the undo**, so `fs.backup()` before every write stays the rule.

## 3. Our guardrails, mapped to the API

These come from `README.md`, `PLAYBOOK.md` and owner decisions. The API allows all of these calls; we do not make them without the owner's yes.

| Never call or change | Why |
|---|---|
| `offers` group: `walmart_*`, `etsy_*`, `aliexpress_*` `_enabled`; any disabled merchant's offers; `amazon_{cc}_tag`, `ebay_tracking_id` | Owner decisions: Amazon US only, tags are the owner's |
| `product` group: `auto_review_*`, `show_reviews`; product `review_score`, `review_quantity`; `schema.generated_stars_in_google` | The platform's stars stay as they are |
| `author_rating`, `author_verdict`, `author_pros`, `author_cons`, `POST products/{id}/review-draft/publish`, `POST products/draft-author-ratings` | Ratings go live only with Jessica Hartwell's approval, through `batches/rev2/publish.py` (`ratings/METHODS.md`). AI drafts are not our method |
| `POST store/clean`, `brands/clean`, `store/retire-catalogue` with `dry_run: false`, any `DELETE` on products, categories, brands, articles, tags | Irreversible or broad. Use disable + 301; ask first |
| `POST products/bulk` without a `dry_run: true` first | Up to 5,000 products in one call and no result endpoint |
| Anything that spends AI chips: `generate_ai_content`, `generate_images`, `categories/fill`, `categories/generate-list`, `articles/generate-topics`, `articles/review`, `article-factory` (POST, PATCH, resume), `keywords/ideas`, `populators` create or run with `ai_relevance_check`, `feeds` with `generate_content`, `search-merchants?ai_keyword=1`, `store/regenerate-stock-texts`, `store/generate-logo`, `store/pick-logo-icon`, `store/design/palette` without `roles` | We write our own text (Automatic AI Content is off since Nov. 23). An AI article costs about 100,000 chips, an AI image 20,000 |
| `PATCH settings/product` keys `auto_generate_content_with_ai`, `auto_generate_product_titles_with_ai`, `keep_fresh`, `dead_product_state` | Admin decisions of Nov. 23; changing them changes what the platform does on its own |
| `POST store/template`, `store/styles/{style}/apply`, `store/styles/revert`, `PATCH store/design`, `PUT store/identity`, `PUT store/hero`, `store/footer-credit` | The look is owned in `design/`; the theme stays "crystal". Menu and design options: read freely, write only as a planned design change |
| `users/*`, especially `GET users/login-link` (a magic sign-in link) | Treat as a password |
| `POST webhooks` to a URL the owner has not named | A webhook sends site events to a third party for as long as it lives |
| `feeds` create, update, delete | Adding an affiliate network is an owner decision |
| Store `*_api_key`, `*_secret`, `*_token` settings | Credentials; never read into logs or files in git |

Before every write: `backup(name, current_object)`; after: read back, `POST store/clear-cache` **once per batch** (each clear makes the next visitor of every page wait), wait 2 to 4 minutes, check the live page with `?v=<random>`.

## 4. Recipes

### Health check (read only)

```python
call('GET', 'store/info')          # name, url, version, live, enabled_countries
call('GET', 'store/stats')         # products, categories, articles, brands, offers, offers_expired,
                                   # offers_out_of_stock, products_without_offers (sorted by value)
call('GET', 'store/warnings')      # the admin Site Health list
call('GET', 'tools/offer-health')  # what store/clean would remove; read it, never run clean
call('GET', 'tools/review-facts')  # 30-day visits and engaged visits by source, 90-day clicks by product,
                                   # product and category counts, menu categories with no products,
                                   # stray text in the header scripts box, and ai_chips (balance, allowance, used)
call('GET', 'store/product-twins') # the same product shown twice in one category (max 40 groups, no data wrapper)
call('GET', 'keep-fresh?days=7')   # what the platform added and took down by itself
```

`tools/review-facts` is the one call that shows the **AI chip balance**. `GET store/status` needs no key and returns `{"up": true}`.

### Find products, then import (no chips)

```python
call('GET', 'products/search-merchants?q=2027+wall+calendar&merchant=amazon&country=us&min_price=8')
```

Product Finder's search, read only. Each row has `merchant_offer_id` (the ASIN), `title`, `price`, `image_url`, `url`, sometimes `rating_value` and `rating_count`, and `in_site` (true when we already have that offer). `page` 1 to 20. A 202 `{"state": "pending"}` means ask again in a few seconds. Never send `ai_keyword=1` (chips). Listing text from it follows the Amazon rule: 24 hours, only in `.cache/`. Our picks still come from the Creators API by sales rank (`AMAZON-CREATORS-API.md`); this call is the quick check of what a search returns and what we already hold.

Import: `POST products/import-links` `{"links": ["B0...", ...], "categories": [cat_id], "locale": "us"}`, 1 to 100 links. Answer 202 with one row per link: `importing`, `duplicate` (with the existing `product_id`) or `failed` (with `reason`). Some ASINs fail without showing as failed: count the new products afterwards. With Automatic AI Content off the platform writes no text; `product_apply.py` publishes ours.

**Building a product ourselves (tested Nov. 9, 2026, product 325):**
1. `POST products` with our own `title`, `summary`, `meta_description` and `enabled: false`.
2. `POST offers` `{"merchant": "amazon", "merchant_offer_id": "<ASIN>", "url_detail": "https://www.amazon.com/dp/<ASIN>", "title": ..., "locale": "us"}`.
3. **In the same script, right away:** `POST offers/{id}/products` `{"product_ids": [pid]}`. An unlinked offer disappears within about a second.
4. `POST products/{id}/categories` `{"category_ids": [...]}` (it **replaces** the list; `[]` removes all; `PATCH products` refuses `category_ids`).
5. Within about 5 seconds the platform fills price, stock, features and images from Amazon. Read back, then `PATCH products/{id}` `{"enabled": true}`.

### Disable and redirect (out-of-stock policy)

```python
call('PATCH', f'products/{pid}', {'enabled': False})
call('POST', 'redirects/bulk', {'redirects': [
    {'from': '/products/old-slug', 'to': '/categories/planners'},
]})
```

- `from` and `to` take a full URL, a path or a slug, up to 255 characters. A second redirect from the same `from` replaces the first. `switch_off_source: true` on a row also disables the old page.
- Up to 500 rows a call. 50 rows or fewer: 200 with per-row `results`. More: 202 with an `id`; read `GET redirects/bulk/{id}` until `status` is `done` (kept a week). The CDN is purged once for the batch.
- List: `GET redirects?per_page=100&hide_automatic=1`. `status` is `active`, `waiting` (old page still live) or `broken`.
- Many at once: `POST products/bulk` `{"action": "disable", "product_ids": [...], "dry_run": true}`, read `matched` and `product_ids`, then send it without `dry_run`. It does not add redirects: send `redirects/bulk` as well. After hiding anything, run `relink.py --apply` and check the homepage rows' `custom_ids`.

### Bulk changes (`POST products/bulk`)

Pick with `product_ids` (max 5,000), `category_ids` and/or `no_live_offer_in_market: true`; filters combine. Actions: `disable`, `enable`, `delete-offers-out-of-stock` (only where the product keeps a live offer), `hide-from-search-engines` (noindex and out of the sitemap), `show-to-search-engines`, `search-engines-store-setting`. Dry run answers 200 with the ids; a live call answers 202 and runs in chunks of 100. `truncated: true` means call again for the rest.

Use for the pruning review of Dec. 20 (PLAYBOOK 8): `hide-from-search-engines` on pages with no traffic is one call, and `search-engines-store-setting` takes it back.

### Publish ratings (after approval only)

- `PATCH products/{id}` with `author_rating` (1 to 5, steps of 0.1), `author_verdict` (600 characters max), `author_pros` and `author_cons` (up to 8 items of 160). Our limits in `METHODS.md` are stricter.
- `GET products?sort_by=author_rating&sort_dir=desc` lists rated products first; `own_touch=with` lists products with our verdict, pros, cons or photo.
- `GET products/review-drafts` lists the platform's own AI drafts. We do not publish them; if the list is not empty, someone switched Automatic AI Reviews back on.

### Seasonal page from Sections (pattern `/veterans-day-gifts`)

1. `POST pages` `{"title", "slug", "meta_title", "meta_description", "enabled": true, "in_footer_menu": false}`. The `content` field is not drawn on our own pages.
2. `GET pages/{id}/sections` returns `sections` and `blocks` (each block's settings schema). Check `editable: true` and `editor_draft: false`.
3. `PATCH pages/{id}/sections` `{"operations": [...]}`, 1 to 50 operations, all or nothing, published at once. `"draft": true` saves them as a Live Site Editor draft instead (the owner publishes it in the editor; while a draft is open, live writes of that page answer 409).
   - `{"op": "add", "block": "heading", "settings": {...}, "position": 1}`; also `update` (id, settings), `enable`, `disable`, `move` (id, position from 1), `remove`.
   - `products` block: `"mode": "custom"`, `custom_ids: [...]` and `quantity` equal to `len(custom_ids)`.
   - link value: `{"link": "https://...", "link_text": "", "new_tab": false, "no_follow": false}`; `internal:page:categories`, `internal:article:{slug}` work.
   - image value: `{"src": "https://...", "alt": "", "title": ""}`. Repeater (FAQ, cards): send the whole list.
4. Clear the cache and check at 360 and 1440 px.

Homepage Featured Products: `POST store/featured-products` `{"product_ids": [...]}` sets exactly those (1 to 12), or `dry_run: true` to see the platform's own pick.

Zones (every category, brand or article page): `GET`/`PATCH zones/{page_type}/{zone}/sections`, `page_type` `category`, `brand` or `article`, zone `above_core`, `below_core` or `sidebar` (the sidebar is not drawn by our template).

### Design push (after editing `design/`)

```python
css = open('shop/design/custom.css').read()
call('PATCH', 'store/texts', {'texts': {'CUSTOM_CSS': css}})        # cut at 50,000 characters without an error
call('PATCH', 'settings/store', {'header_scripts': open('shop/design/header-scripts.html').read(),
                                 'footer_scripts': open('shop/design/footer-scripts.html').read()})
call('POST', 'store/clear-cache')
```

- **`CUSTOM_CSS` is full** (49,473 of 50,000). New rules go in a `<style>` in `design/header-scripts.html` (in the page head, so no layout jump) or inside an `HTML_HOOK_*` text. Done so on Dec. 11, 2026.
- Before pushing, compare the live value with `git show HEAD:<file>`: if they differ, someone changed the store by hand and a push would erase it.
- `GET store/texts?keys=CUSTOM_CSS,HEADER_BAR_TEXT` reads texts; `customised` tells our text from the default. Up to 200 keys a write; an unknown key refuses the whole call. Per the reference `null` restores the default and `""` shows nothing; `README.md` records that `""` restored the default on our store, so read back after any blanking attempt.
- `GET store/design/options` lists every Design Options switch (site-wide and product page) with `value`, `default` and `choices`; `PATCH store/design/options` `{"options": {KEY: value}}` writes them. Read it before reaching for CSS: a switch may already do the job.
- `GET store/menu` shows the five custom header links and the footer pages; `PUT store/menu` writes them (`{"links": {"HEADER_NAVIGATION_CUSTOM_LINK_1": {"url": "/guides", "label": "Guides"}}}`). The fixed tabs (Categories, Brands, Guides) are not in it.
- `GET store/images` says which site pictures are our own; `POST store/images` sets one from a URL (`collection` `logo`, `icon`, `social`, `hero`, `about`, `person`).

### Listing pages and other settings

`GET`/`PATCH settings/listing`: `category_per_page`, `brand_per_page`, `tag_per_page`, `products_per_page` (12, 24, 36, 48 or 60) and `article_per_page` (0 = all, or 12 to 60). This was admin-only on Nov. 23, when we set categories to 60. `GET settings` (flat) does not return this group.

Groups: `store`, `offers`, `product`, `listing`, `traffic`, `article`, `social`, `template`, `xml-sitemap`, `schema`, `person`, `search`, `tags`, `translation`, `feed`. Keys ending in `_password`, `_secret`, `_key`, `_keystring`, `_key_base64`, `_token` or `_cert_id` are never returned. A write answers `{"message": "Settings saved successfully."}`; a key that cannot be saved gives 422 with `failed`, and the other keys in the same call are still saved.

### Articles

- `POST articles`: `title`, `slug`, `content` (HTML), `meta_title`, `meta_description`, `author`, `enabled`, `published_at` (a future date schedules it: saved disabled, live on that date through the full save path, so it reaches the sitemap, the CDN purge and IndexNow), `product_category_id`, `article_categories` (ids, replaces the set on update).
- We write our own HTML: never send `generate_ai_content: true` (it also clears the body on update).
- Articles and products return `url`, the live page, in list and single reads.
- Images in `content` are copied to the site's CDN in the background (up to 30, JPEG, PNG, WebP or GIF, 10 MB, no redirects; Amazon images stay linked). The hero comes only from `POST articles/{id}/images` `{"collection": "hero", "url": ...}`; `POST articles/{id}/fill-empty-images` copies it into empty listing and social slots.
- `GET images/stock?query=...&orientation=horizontal&quantity=6` searches Pexels, Unsplash and Pixabay with no chips; results carry `attribution`.
- `GET internal-links?status=pending` lists the links the platform suggests between articles, categories and products, and (page 1, `orphans=true`) the live articles nothing links to. See section 6.

### Analytics (read only)

| Need | Call |
|---|---|
| Visits over time | `GET analytics/visits/summary?period=day&length=30` |
| Top pages | `GET analytics/pages` (not paginated) |
| Sources | `GET analytics/sources`, `analytics/sources/summary?source=google` |
| Affiliate clicks over time | `GET analytics/clicks/summary`, `analytics/clicks/by-merchant?merchant=amazon` |
| Most clicked products | `GET analytics/clicks/top-products?days=30&limit=50` |
| One product | `GET products/{id}/analytics` |
| Raw clicks | `GET analytics/clicks?affiliate=true&from=...&to=...` |
| Raw actions | `GET analytics/actions?action_type=affiliate_click` (also `page_view`, `search`) |
| Engaged visits by source, clicked products with stock state | `GET tools/review-facts` |

`revenue` and `value` are the product price at click time, not commission. Data can lag about 10 minutes. `period` is `day` (max 366), `week` (260) or `month` (120). `ai_traffic.py` and `chatgpt_landings.py` already wrap the ones we read daily.

### Search engines

- `GET store/indexnow?recent=20` shows whether automatic IndexNow works; `POST store/indexnow` queues the main pages and a random handful now (daily limit 200; 409 `daily_limit_reached`). Our own `post.py` pings named URLs with our key and stays the tool for a batch.
- `GET settings/traffic`: `robots_txt_content`, verification codes, `indexnow_submit_*`, `ai_treasure_map_include_*` (what `llms.txt` lists).
- `POST store/rebuild-sitemap` (202). `GET settings/xml-sitemap`.
- Never turn on "Curated products only" (README).

## 5. Webhooks

A webhook is the site calling us the moment something happens, in place of us polling. Opened to Accelerator members on Dec. 3, 2026; the owner's Early Access list (read Dec. 11) says **everyone from Dec. 17, 2026**. Until a site is inside the window every `/webhooks` call answers 403 with the date. Also in the admin: Settings > Webhooks.

| Event | Sent when | `data` |
|---|---|---|
| `product.created` | A product is created by any route (API, link import, populator, Keep Fresh, feed) | `id`, `title`, `slug`, `url`, `admin_url`, `enabled`, `image_url`, `brand`, `created_at` |
| `product.published` | A product is first shown on the site. Once per product | the same |
| `product.retired` | The platform's lifecycle retires a product: every offer dead (`dead`), the backlog rule (`backlog`) or it left its feed (`feed`). Retire Catalog does not send it | the same plus `reason`, `retired_at` |
| `offer.dead` | An offer is confirmed dead (not found three times over 5 days) | `id`, `merchant`, `title`, `merchant_offer_id`, `product_ids`, `confirmed_at` |
| `article.published` | An article goes live, now or by its schedule. Once per article | `id`, `title`, `slug`, `url`, `admin_url`, `excerpt`, `image_url`, `published_at`, `article_categories` |
| `webhook.test` | We ask for a test | `message`, `webhook_id` |

No event carries visitor, user or contact form data. There is no event for a price change, a click or a visit.

**Calls**

```python
call('GET',  'webhooks')                                   # list
call('POST', 'webhooks', {'target_url': 'https://...', 'events': ['offer.dead', 'product.retired']})
#   201 with "secret": "whsec_..." shown ONLY in this answer: store it where the receiver reads it, never in git
call('POST', 'webhooks/12/test')                           # one webhook.test delivery (202)
call('GET',  'webhooks/12/deliveries')                     # last 50, kept 30 days: status, attempts, response_code, error
call('GET',  'webhooks/samples/offer.dead')                # up to 3 real envelopes; ids start "sample-"
call('DELETE', 'webhooks/12')                              # 204; its delivery log goes with it
```

`format: "basecamp"` posts each event as one line in a Basecamp chat; the default `json` is the signed envelope. A webhook made through the API belongs to the key that made it and switches off when that key is revoked.

**Ours (Dec. 24, 2026).** One webhook, `offer.dead` and `product.retired`, to `https://freshcalendars.com/api/shop-hook`. The Worker (`cloudflare/shop-hook.js`) checks the signature and keeps each event in the private state bucket under `shop-hooks/`; the daily Search Console workflow turns them into `docs/desk/shop-dead-offers.md`, the guides that still show a dead product, which Routine 1 repairs first. The signing secret is the GitHub Actions secret `SHOP_WEBHOOK_SECRET`, uploaded to the Worker by `cloudflare/deploy.sh`. It was made in the admin, so it does not depend on any API key. To replace the secret: make a new webhook, set the GitHub secret, let a deploy run, send a test, then delete the old one.

**Delivery.** The site POSTs this body with headers `X-FreshStore-Event`, `X-FreshStore-Delivery`, `X-FreshStore-Signature` and `User-Agent: FreshStore-Webhooks/1.0`:

```json
{ "id": "6f1c0e5e-...", "event": "offer.dead", "created_at": "2026-12-03T14:05:09+00:00",
  "site": { "id": 8433245, "domain": "shop.freshcalendars.com" },
  "data": { "id": 55, "merchant": "amazon", "merchant_offer_id": "B0...", "product_ids": [31] } }
```

- `id` is the same on every retry: use it to ignore repeats.
- Answer any 2xx within 10 seconds. Anything else is retried after 1 min, 5 min, 30 min, 2 h and 6 h (6 attempts). `410 Gone` deletes an API-made webhook at once. Five failed deliveries in a row switch the webhook off (turn it back on in the admin).
- Limits: 20 webhooks a site, 600 deliveries an hour (the rest are counted in `dropped_count`), body 64 KB, URL must be https on a public address, redirects are not followed.

**Check the signature** (header `t=<unix seconds>,v1=<hex>`): HMAC SHA-256 of `<t>.<raw body>` with the secret, compared in constant time; refuse a `t` more than 5 minutes old.

```python
import hmac, hashlib, time
def verified(header: str, raw_body: bytes, secret: str) -> bool:
    parts = dict(p.split('=', 1) for p in header.split(','))
    t, v1 = parts.get('t', ''), parts.get('v1', '')
    if not t.isdigit() or abs(time.time() - int(t)) > 300: return False
    want = hmac.new(secret.encode(), t.encode() + b'.' + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(want, v1)
```

**What we would use them for**

| Event | Job it replaces |
|---|---|
| `offer.dead`, `product.retired` | The daily `stock_pass.py` finds dead products a day late. On the event: 301 the product to its category, repair the guides and homepage rows that list it, run `relink.py` |
| `product.published` | Ping IndexNow with our key and queue the sibling links, in place of doing both at the end of a batch |
| `article.published` | A scheduled guide goes live while nobody is working: ping IndexNow and check the page |

**Where the receiver lives.** A webhook needs a public https endpoint. Ours would be a route on the Cloudflare Worker (`cloudflare/`), which only the owner deploys, with the `whsec_` secret as a Worker secret. Until that exists there is a way with no receiver: `GET webhooks/samples/{event}` returns the latest real records in the delivery shape, and the reference names polling as a use, so a scheduled GitHub Action with the `FRESHSTORE_TOKEN` secret can read it and act. Zapier, n8n or a Basecamp chat work with no code of ours, but send our events to a third party: owner decision.

## 6. Growth tools (opened to every key on Dec. 5, 2026)

| Tool | Calls | For us |
|---|---|---|
| **Internal Links** | `GET internal-links?status=pending&orphans=true`; `POST internal-links/{id}/approve`, `/reject`, `/remove` (a taken-down product), `/undo` | **Use.** No chips. The orphan list (live articles nothing links to) and the "replace or remove" rows for retired products are checks we now do by hand. Approve only after reading `anchor` and `context` |
| **Find offers** | `POST products/{id}/find-offers` (202) | No chips; looks for the same product at other merchants by UPC, EAN, MPN. Little use while we are Amazon only |
| **Force update offers** | `POST offers/force-update` (202, `queued` count) | **Use.** Re-reads price and stock of every out-of-stock offer now; run it before `stock_pass.py` hides products on their second dead day |
| **IndexNow now** | `POST store/indexnow` | Occasional; `post.py` is more exact |
| **Keep Fresh report** | `GET keep-fresh?days=7` | Read weekly: what the platform added or took down by itself. The switches are `product.keep_fresh` and `product.dead_product_state` |
| **Product Tags** | `GET tags`, `GET tag-groups`; `POST`/`PATCH`/`DELETE tags`, `tag-groups`; `POST products/{id}/tags`; `POST tags/run-rules` | Filters on category pages and a page per tag (tag pages are noindex by default). `match_words` tags products by title words with no AI. A candidate for the 21 categories over 60 products (PLAYBOOK 3.1): "Weekly", "A5", "Hardcover" as filters in place of a split. Early Access gate: 403 with a date until open |
| **Auto Populators** | `GET populators`; `POST populators` (`category_id`, `search_term`, `merchant`, `search_options`, `quantity_per_day`, `max_quantity`, `ai_relevance_check`, `tag_ids`); `POST populators/{id}/run`, `/reset`; `DELETE` | Not our method: products are picked by sales rank and written by us. With `ai_relevance_check: false` and AI product settings off a run spends no chips, but it publishes what the admin's "Publish New Products Immediately" says |
| **Article Factory** | `GET article-factory` (state, chip balance, forecast with `?days=&total=`); `POST`, `PATCH`, `/stop`, `/resume` | Not our method (about 100,000 chips an article, AI text). The GET is a second place to read `balance` |
| **Keyword ideas** | `POST keywords/ideas` | Chips, and the traffic figures are AI estimates. We use Search Console and the ChatGPT prompt panel |
| **Review Writer** | `POST articles/review` | Chips, AI review. Never |
| **Your Reviews** | `GET products/review-drafts`, `POST .../review-draft/publish`, `/discard` | Read only for us (section 3) |
| **Site Audit, Recent Activity** | `GET mcp/audit`, `GET mcp/activity` | Fresh Connect key only (403 for ours). Their parts are reachable one by one: `store/product-twins`, `tools/offer-health`, `store/warnings`, `tools/review-facts` |

## 7. Endpoint reference

Paths are relative to `/api/`. **Bold** = spends AI chips or is in section 3; read that section first.

### Store, design, tools

| Method | Path | Use |
|---|---|---|
| GET | `store/status`, `geo`, `contact/challenge` | Public, no key |
| GET | `store/info`, `store/stats` (`data/stats`), `store/warnings`, `store/locales`, `store/instant-store-readiness`, `store/messages/summary` | Site facts and counts; `stats?images=1` adds image backlogs |
| GET / POST | `store/indexnow` | Status (`?recent=`) / submit now |
| POST | `store/clear-cache` | Clears caches and queues a CDN purge (`edge: false` skips the CDN) |
| POST | `store/rebuild-sitemap` | 202 |
| GET / PATCH | `store/texts` | Template texts, `CUSTOM_CSS`, `HTML_HOOK_*` |
| GET / PATCH | `store/design/options` | Design Options switches |
| GET / PUT | `store/menu` | Custom header links, footer pages |
| GET / POST | `store/images` | Which pictures are ours / set one from a URL |
| POST | `store/featured-products` | `product_ids`, or `quantity` 4-12 with `dry_run` |
| GET | `store/product-twins`, `tools/offer-health`, `tools/review-facts`, `recommendations`, `launch-plan`, `data/openai-tokens` | Checks and facts |
| GET | `store/design`, `store/styles`, `store/template` | Read the look |
| **PATCH/POST/PUT** | **`store/design`, `store/design/palette`, `store/styles/{style}/apply`, `store/styles/revert`, `store/template`, `store/identity`, `store/hero`, `store/footer-credit`, `store/regenerate-stock-texts`, `store/pick-logo-icon`, `store/generate-logo`** | Changes the look |
| **POST** | **`store/clean`, `store/retire-catalogue`** (`GET store/retire-catalogue/{id}` for the result) | Deletes or retires |
| **POST** | **`keywords/ideas`** | Chips |

### Products, tags, offers, feeds

Product fields: `id`, `slug`, `url` (R), `title`, `subtitle`, `link_title`, `content`, `content_bottom` (HTML), `highlights` (list), `summary`, `meta_title`, `meta_keywords`, `meta_description`, `review_quantity`, `review_score`, `author_rating`, `author_verdict`, `author_pros`, `author_cons`, `author_reviewed_at` (R), `enabled`, `in_sitemap`, `brand_id`, `analytics_visits` (R), `upc`, `ean`, `isbn`, `mpn`, `main_image_url` (R), `tags` (R), `created_at`, `updated_at`; with `?include=brand,offers,categories`.

| Method | Path | Notes |
|---|---|---|
| GET | `products` | Filters `search`, `enabled`, `brand_id`, `category_id`, `tag_id`, `own_touch=with|without`; `sort_by` one of `id`, `title`, `slug`, `enabled`, `brand_id`, `analytics_visits`, `review_score`, `review_quantity`, `author_rating`, `created_at`, `updated_at`; `sort_dir` |
| POST | `products` | `title` required. No offer, no price, no image |
| GET/PATCH/DELETE | `products/{id}` | PATCH sends only changed fields. **A content PATCH wipes the sibling block: run `relink.py --apply` after every batch** |
| GET | `products/{id}/offers`, `/analytics` | |
| GET/POST | `products/{id}/categories` | POST replaces the list |
| GET/POST | `products/{id}/tags` | By id or name; replaces |
| POST | `products/{id}/images` | `{"collection": "gallery", "url": ..., "replace": false}`; an Amazon-hosted URL is never copied |
| POST | `products/{id}/find-offers` | 202 |
| GET | `products/search-merchants` | Read-only merchant search |
| POST | `products/import-links` | 1 to 100 links or ASINs |
| POST/GET | `products/import-csv`, `products/import-csv/{id}` | `file` or `csv_url` (5 MB, 1,000 rows); `title` is the only required column |
| POST | `products/bulk` | Section 4; dry run first |
| GET | `products/review-drafts` | |
| **POST** | **`products/draft-author-ratings`, `products/{id}/review-draft/publish`, `/discard`** | Ratings policy |
| GET | `tags`, `tag-groups` | Not paginated |
| POST/PATCH/DELETE | `tags`, `tags/{id}`, `tag-groups`, `tag-groups/{id}`; POST `tags/run-rules` | Section 6 |
| GET | `offers/merchants`, `offers`, `offers/{id}` | Filters `search`, `merchant`, `enabled`, `product_id` |
| POST | `offers` | `merchant`, `title`, `url_detail`, `merchant_offer_id` required; an existing merchant offer is returned (restored) |
| PATCH/DELETE | `offers/{id}` | DELETE removes it from every product |
| POST | `offers/{id}/products` | Adds links, never removes |
| POST | `offers/force-update` | 202 |
| GET | `feeds`, `feeds/{id}` | Awin, Impact, CJ, Rakuten, Tradedoubler, AvantLink, CSV |
| **POST/PATCH/DELETE** | **`feeds`, `feeds/{id}`, `/preview`, `/import`** | Owner decision |

Offer fields: `id`, `uuid`, `merchant`, `merchant_offer_id` (the ASIN), `title`, `summary`, `features` (list), `currency`, `price`, `price_full`, `price_hidden`, `price_source`, `price_checked_at`, `min_price`, `max_price`, `condition`, `stock_available`, `enabled`, `locale`, `images`, `url_detail`. "Below its usual price" only when `price < price_full`; never show a price when `price_hidden` is true.

### Categories, populators, brands

| Method | Path | Notes |
|---|---|---|
| GET | `categories/tree`, `categories`, `categories/{id}`, `categories/{id}/products` | `search`, `enabled`, `parent_id` |
| POST/PATCH/DELETE | `categories`, `categories/{id}` | Fields `title`, `subtitle`, `link_title`, `content_top`, `content_bottom`, `meta_*`, `enabled`, `sort_order`, `parent_id`. No `generate_ai_content`, no `generate_images` |
| POST | `categories/{id}/images` | `collection` `listing` or `banner`, `url`, `replace` |
| **POST** | **`categories/fill`, `categories/generate-list`** | Chips |
| GET | `populators`, `populators/{id}`, `keep-fresh` | `managed: true` marks Keep Fresh populators |
| PATCH/POST | `populators/{id}`, `populators/bulk` | Switch on or off, edit |
| **POST/DELETE** | **`populators`, `populators/{id}/run`, `/reset`, `populators/{id}`** | Section 6 |
| GET | `brands`, `brands/{id}`, `brands/{id}/products` | Return `logo` and `enabled_products_count` |
| POST/PATCH/DELETE | `brands`, `brands/{id}` | Products join a brand through `brand_id` |
| POST | `brands/{id}/logo` | From a URL |
| **POST** | **`brands/clean`** | Chips, broad |

### Articles, pages, zones

| Method | Path | Notes |
|---|---|---|
| GET | `articles`, `articles/{id}` | `search`, `enabled`, `generated`, `article_category_id`; newest first |
| POST/PATCH/DELETE | `articles`, `articles/{id}` | Section 4 |
| POST | `articles/{id}/images`, `articles/{id}/fill-empty-images` | `collection` `hero`, `listing`, `social` |
| GET | `images/stock` | Free stock search |
| GET | `internal-links` | Section 6 |
| POST | `internal-links/{id}/approve`, `/reject`, `/remove`, `/undo` | |
| GET | `article-factory` | State, chip balance, forecast |
| **POST/PATCH** | **`article-factory`, `/stop`, `/resume`, `articles/generate-topics`, `articles/review`** | Chips |
| GET/POST/PATCH/DELETE | `article-categories`, `article-categories/{id}` | |
| GET/POST/PATCH/DELETE | `pages`, `pages/{id}` | `key` is set only on system pages; send `in_footer_menu: false` for seasonal pages |
| GET/PATCH | `pages/{id}/sections`, `zones/{page_type}/{zone}/sections` | Section 4 |

### Redirects, webhooks, settings, analytics, users

| Method | Path | Notes |
|---|---|---|
| GET | `redirects`, `redirects/bulk/{id}` | |
| POST/DELETE | `redirects`, `redirects/bulk`, `redirects/{id}` | |
| GET | `webhooks`, `webhooks/{id}`, `webhooks/{id}/deliveries`, `webhooks/samples/{event}` | Section 5 |
| POST/DELETE | `webhooks`, `webhooks/{id}`, `webhooks/{id}/test` | |
| GET/PATCH | `settings`, `settings/{group}` | Section 4 |
| GET/POST/DELETE | `launch-plan`, `launch-plan/{key}`; POST `recompute` | Launch checklist |
| GET | `analytics/visits/summary`, `visits`, `visitors`, `visitors/{id}`, `pages`, `countries`, `devices`, `sources`, `sources/summary`, `clicks/summary`, `clicks/by-merchant`, `clicks/top-products`, `clicks`, `checkouts/summary`, `checkouts`, `actions` | Read only |
| **GET/POST/PATCH/DELETE** | **`users`, `users/{id}`, `users/login-link`** | Not our job |
| Fresh Connect only | `mcp/changes/{id}`, `mcp/changes/{id}/undo`, `{type}/{id}/restore`, `bulk/text`, `mcp/audit`, `mcp/activity` | 403 for our key |

## 8. Gotchas

From the reference:
- A bad key is 403 `{"error":"Forbidden"}` on every path, not 401.
- `PATCH products/{id}` never sets categories; `POST products/{id}/categories` replaces the whole list.
- `POST offers/{id}/products` only adds; to unlink, delete the offer. An unlinked offer is removed within about a second.
- Image endpoints take a URL only (no upload), JPEG, PNG, WebP or GIF, 10 MB, no redirects. An Amazon-hosted picture is never copied.
- `CUSTOM_CSS` is cut at 50,000 characters with no error.
- `store/clear-cache` also purges the CDN; each call makes every page slow once.
- `products/bulk`, `tags/run-rules`, `find-offers` and `force-update` have no result endpoint.
- Tag, rating and feed fields can answer 409 while the site upgrades.
- Booleans in a query string are `1` or `0`; `true`/`false` as text answers 422 (seen on `internal-links?orphans=false`).
- `store/stats` keys come back sorted by value, not by name.
- Chips: about 1,800 a product text, about 100,000 an AI article (400,000 more with web research), 20,000 an AI image (80,000 at `image_quality: high`), about 1,200 an AI rating draft. $0.55 per 1M chips. The balance is shared by all the owner's sites.

From our store (`README.md`):
- A title change changes the slug (automatic 301 for products, articles, brands). A disabled product is a 404 until we add the 301.
- A content PATCH on a product wipes its sibling block.
- Our own pages draw only Sections; `content` and the `content-band` block did not render.
- In a `products` section, `quantity` must equal the number of `custom_ids`, or the platform fills the gap.
- The theme's `!important` rules need `body.cr-prism ...` plus `!important` to override.
- The CDN purge takes 2 to 4 minutes; add `?v=<random>` to bypass it when checking. Site pages answer 403 to `curl/` and headless user agents.
- Category pagination is script-driven: `?page=2` returns page one to a crawler.
- Hidden product: also check guides and the homepage rows' `custom_ids`.

## 9. What is open on our store

Run `python3 shop/tools/api_probe.py` and paste the result here with the date.

**Dec. 11, 2026** (Full Access key, 31 reads):

| Result | Paths |
|---|---|
| 200 | `store/info`, `store/stats`, `store/warnings`, `tools/offer-health`, `tools/review-facts`, `store/product-twins`, `keep-fresh`, `store/indexnow`, `store/design/options`, `store/styles`, `store/menu`, `store/images`, `settings/listing`, `settings/tags`, `settings/search`, `settings/person`, `settings/schema`, `tags`, `tag-groups`, `populators`, `feeds`, `article-factory`, `internal-links`, `products/review-drafts`, `products/search-merchants`, `data/openai-tokens` |
| 403 with a date | `webhooks`, `webhooks/samples/{event}`: "Accelerator members have this first. Everyone from 17 December 2026." Run the probe again on Dec. 17 |
| 403 `Forbidden` | `mcp/audit`, `mcp/activity` (Fresh Connect key only, as documented) |

What the reads showed that day:
- **Product Tags are open** on our store: 28 tags in 8 groups already exist.
- **Internal Links:** 17 suggestions pending, 192 applied, 29 stale, and **52 live articles that no other article links to**.
- **Review drafts:** 105 platform AI drafts wait in Your Reviews (type `author-rating-auto`, the first from Nov. 9). Nothing public shows them; we do not publish them (section 3).
- **Product twins:** the check returned its cap of 40 groups, so there may be more.
- **Offer health:** 924 out-of-stock offers, 24 products without offers, 902 empty brands, 47 empty categories; no site warnings.
- **AI chips:** balance 8,778,793, monthly allowance 4,500,000, 2,525,924 used in 90 days. Article Factory is available and off; Keep Fresh is available and off; no feeds.
- **Stats:** 8,321 products (7,109 live, 6,994 live and in stock, 1,043 with our own review), 284 categories, 274 articles. Visits, 30 days: 15,214, of which 5,933 engaged. Affiliate clicks, 90 days: 4,431 from 3,331 visitors.
- `store/images` also returns a `footer_box` slot. `settings/tags` has `tag_rules_enabled`, `ai_tag_new_products`, `tag_page_min_products`; `settings/person` has `author_line`.
- A boolean in a query string must be `1` or `0`: `internal-links?orphans=false` answers 422.

**Fresh Connect, Dec. 11, 2026.** The owner added the connector "Fresh Connect by FreshStore" (`https://my.freshstore.com/mcp`, OAuth, no key) to their Claude account; a session started after that has its tools. It sees one site, id 8433245. It gives what our key cannot: `site_audit`, `recent_activity`, `search_performance` (Google and Bing), `undo_change`, `restore_content`, `bulk_update_text`, `chip_balance`. It cannot touch header or footer scripts, HTML hooks, webhooks or API keys, so the design push still runs with the key. The guardrails of section 3 apply to its tools the same way; deletes, affiliate tags, custom CSS, styles and Article Factory ask the owner first. First reads:
- **Audit:** 924 out-of-stock offers, 150 of them switched on and on live products, and 115 live products with no offer in stock; one menu category with no products (335, "Home and Office Devices Compared"); no missing meta, no warnings. The Image Checker has never run (it starts only from the admin page). "Thin pages" lists our 43 own pages at 0 words: they are built from Sections, which the count does not read, so it is not a fault. Four design images have no alt text (default social image, default listing image, the two site icons). The twins check is skipped above 3,000 live products: use `store/product-twins`.
- **Activity:** shows who changed what (`you` through the API, `FreshStore` for background work) and the owner's notifications, which carry the platform's estimated commission per batch of clicks.
- **Google, Nov. 10 to Dec. 8:** 1,371 clicks, 153,537 impressions, click rate 0.89%, average position 15.6. Top pages by clicks: the Erin Condren, Happy Planner, Passion Planner and Hobonichi alternatives guides, the Bosch advent calendar product and the fishing advent calendars guide.

**Fresh Connect, second pass (Dec. 11, 2026): what each tool is worth to us.**

| Tool | Use |
|---|---|
| `search_indexing` (Google, Bing) | **Daily.** Per-page index status from Search Console, with counts and a 30-day trend, which no key route gives. Dec. 10: 6,872 pages known, 4,187 indexed (965 on Nov. 22), 2,685 excluded, 0 errors. The excluded pages listed are mostly advent products with "Discovered - currently not indexed" or "URL is unknown to Google". `filter: canonical` reported 7 rows whose Google canonical equals the page itself, so none is a real mismatch |
| `search_performance` | **Weekly.** Queries and pages by clicks; Bing gives totals only (16 clicks, 291 impressions) |
| `list_internal_links`, `internal_links` | **After every article batch.** The orphan count is the check; approve a suggestion only when its anchor names the target's subject. Its orphan list repeats rows and stops at 50, so count with `tools/article_links.py` |
| `site_audit`, `recent_activity` | Weekly; the activity notifications carry the platform's estimated commission |
| `get_site_health`, `search_engine_status`, `feature_access`, `chip_balance` | On demand. Health: all five checks pass. Feature dates: Never Add Dec. 15, Webhooks Dec. 17, Notion Dec. 18 |
| `update_content`, `bulk_update_text`, `undo_change`, `restore_content` | For small text and SEO edits that should be undoable. Whole article bodies stay with the key and `fs.backup`: passing 20 KB of HTML through a tool call per article is slow, and each site has a daily limit on Fresh Connect changes |
| `write_article`, `article_factory`, `keyword_ideas`, `fill_categories`, `draft_author_ratings`, `rewrite_stock_texts`, `create_sites` | Never: chips or AI text (section 3) |
| `set_affiliate_tags`, `set_custom_css`, `apply_style`, `switch_template`, `set_site_live`, `clean_site`, `retire_catalogue`, `delete_content` | Never without the owner's yes in that conversation |

## 10. What the API cannot do (admin only)

- Create API keys, or one key for several sites.
- Upload a file (every image is set from a URL) or set a video in a section.
- Edit a page in a Country path's language.
- Change "Publish New Products Immediately" and "Curated products only" (not among the documented settings).
- Give our Full Access key the undo, restore, bulk text, audit and activity routes: those answer the Fresh Connect key only.
- Tell us about a price change, a click or a visit by webhook: read `offers` and `analytics`.
