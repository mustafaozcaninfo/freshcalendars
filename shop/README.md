# Fresh Calendars Shop (shop.freshcalendars.com)

The affiliate shop for planners, journals, calendars and journaling supplies. It runs on FreshStore (the "crystal" template), not on our own code, and is managed only through the FreshStore Site API. This folder keeps the tools, the live design, the rating method and the runbook. Live store data (products, prices, pages) lives in FreshStore, not here.

A session that works on the shop reads this file first.

## Setup (once per machine)

1. **API key.** Ask the owner for the FreshStore API key and save it in `.cache/shop/token` (gitignored), or export it as `FRESHSTORE_TOKEN`. **Never commit it; this repository is public.** Keys are made in the FreshStore admin (Settings > API Keys).
2. **API guide and reference.** Start with `shop/API.md`: our working guide (keys, guardrails, recipes, webhooks, growth tools, every endpoint, gotchas). The platform's full reference stays out of git: save https://guides.freshstore.com/article/729-freshstore-api as `.cache/shop/api-freshstore.md` and https://www.freshstore.com/developers/openapi as `.cache/shop/openapi-freshstore.yaml`. `python3 shop/tools/api_probe.py` shows, read only, which newer endpoints are open on our store.
3. **Tools.** `pnpm install` once (Playwright for `ui_shot.mjs` comes with `packages/generator`). The Python tools need only Python 3.
4. **Claude cloud sessions:**
   - Set `FRESHSTORE_TOKEN` as an environment variable in the cloud environment's settings; a cloud session cannot see a local `.cache/shop/token`.
   - Give the environment network access to `shop.freshcalendars.com` (API and site) and `suggestqueries.google.com` (for `suggest.py`); WebSearch already works for agents.
   - Attach `api-freshstore.md` to the first message, or paste the section you need.
   - For `ui_shot.mjs`, run `npx playwright install --with-deps chromium` once after `pnpm install`.
5. **Check the connection:**
   ```bash
   python3 -c "import sys; sys.path.insert(0,'shop/tools'); from fs import call; print(call('GET','store/info'))"
   ```

Every tool writes its output, backups and audits to `.cache/shop/` (gitignored).

## Rules

- **Rate limit:** 60 API requests a minute per key, shared by every caller. Run one API script at a time and keep about 1 second between calls. Agents never call the API; they research and draft into files, and the main session writes.
- **Back up before you change anything** (`fs.backup(name, obj)`). Change, then read back, then check the live page.
- **Do not touch, by the owner's decision:**
  - the disabled merchants (Walmart, Etsy, AliExpress offers)
  - the review stars and review counts the platform generates
  - the Amazon tags (the US tag is set; other countries are the owner's to add)
- **Facts only from the listing or the maker.** Never guess a size, paper weight, count or date.
- **Never invent a person.** Product ratings carry Jessica Hartwell's name and go live only after she approves them (see Ratings). Articles carry her byline too (owner decision, Nov. 11, 2026); her page is `/jessica-hartwell`.
- **No fake deals or urgency.** Say "below its usual price" only when the offer's `price` is lower than `price_full`.
- **No unlicensed trademark merchandise** (for example military emblem notebooks).
- **Never submit a form on the live site** (newsletter, contact) while testing.
- **Commit only code, design and method files.** Never commit backups, tokens or the API reference.

## How the platform behaves (learned the hard way)

**Caching and access**
- **CDN:** after any change call `POST store/clear-cache`; the edge purge takes 2 to 4 minutes. To bypass the cache when checking, add `?v=<random>` to the URL.
- **User agents:** the CDN returns 403 to `curl/`, `python-requests` and headless Playwright user agents on site pages. Send a browser user agent (`ui_shot.mjs` and `crawl.py` do). API calls are exempt.

**Slugs and redirects**
- Changing a product's **title** also changes its **slug**. Products, articles and brands get an automatic 301 from the old slug.
- **Disabled products return 404, so add the redirect yourself.** Policy:
  - an out-of-stock or unpriced product: disable it, then 301 it to its category (`POST redirects/bulk`)
  - a disabled brand with live products: 301 it to `/brands`

**Pages and design**
- **Own pages draw only Sections.** A page made with `POST pages` shows nothing from its `content` field. Add `heading` (tag h1) and `content` blocks with `PATCH pages/{id}/sections`. The `content-band` block did not render.
- **Related products box under guides (Dec. 31, 2026):** `settings/article` has `related_products_skip_embedded` true and `related_products_random` false. With skip off the box repeated 8 products the guide already embeds; with it on the box shows up to 4 others from the guide's `product_category_id`. No enabled product left in that category means no box, so give a new guide a category that is live and holds more products than the guide embeds. Undo: set both back (backup `settings-article-before-box-2026-12-31.json` in the main checkout).
- In a `products` section, `quantity` must equal the number of `custom_ids`, or the platform fills the gap with unrelated products. Heading size `large` is huge on phones; use `medium`.
- **CSS specificity:** the theme sets many `!important` rules under `.cr-prism`. Override with `body.cr-prism ...` plus `!important`. The theme's second gradient color comes from `--cr-p2`, which we set to dark green.
- **Template texts:** `PATCH store/texts`. Setting a text to `""` restores the default, so it cannot be used to blank a text.
- **Scripts:** `settings/store` holds `header_scripts` and `footer_scripts`. Nav search and footer newsletter placeholders, the contact field label and the mobile filter toggle are added by `design/footer-scripts.html`.
- **Prime trial line (the owner's order, Dec. 24, 2026).** The last block of `design/footer-scripts.html` (`fc-prime`) draws a small card (our own delivery van, an outlined button; a plain text line for the first hour) under the Amazon offer on product pages, linking to `amazon.com/prime` with our tag (an Associates bounty). It does not say the item ships with Prime, and it names the paid renewal. Its clicks are the event `prime_click` in Analytics and Clarity, apart from `affiliate_click`. Read it on Jan. 7, 2027: `prime_click` count, the bounty rows of the Associates report (the owner reads that) and the product click rate against the two weeks before; no sign-ups, or a lower product click rate, and it comes out. Backup of the scripts before it: `.cache/shop/backup/footer-scripts-2026-12-24-before-prime.html`.
- **The key in the main checkout's `.cache/shop/token` is Full Access since Dec. 24, 2026** (admin name "Claude Full 2026-12-24", expires Dec. 24, 2027; the owner's order). It reads everything tried and `POST store/clear-cache` answers 200, which the Dec. 22 key refused. The admin list showed another key, "Api", in use on Dec. 24 and expiring in about a month: whatever uses it (probably the cloud routines' `FRESHSTORE_TOKEN`) needs a new key before then.
- **Amazon price information shows everywhere since Dec. 24, 2026** (Settings > Products > Show Amazon price information, a platform option of Dec. 15): the time of the last check and the "Price information" link stand by the price on cards, in guides and in tables, not only on product pages. "Hide stale prices" stays off on purpose: in a sample of 718 Amazon prices that day, 92% had been checked more than 24 hours before (median 7.6 days), so it would blank most of the shop.

**Importing products**
- `POST products/import-links` (ASINs, up to 100, with `categories`) runs in the background, and the platform writes the title and copy with AI.
- Some ASINs fail **silently**: no product appears. Retry once, then drop them.
- After an import, read every new product's offers: `stock_available: 0` with no price means the product goes straight to the out-of-stock policy.

**Other**
- Robots.txt gets the platform's own `User-agent: *` block and Sitemap line appended. Tag pages are noindex automatically.
- Visitors outside the enabled countries (USA, CAN, GBR, DEU) may see GBP from client-side geo detection. US visitors get USD, and the CDN does not cache by country.

## State on Nov. 9, 2026

**Catalog and content**

| Item | Count |
|---|---|
| Live products | about 240, all with Amazon US offers |
| Enabled categories | 30 (top level: Planners, Bullet Journals, Journaling Supplies, Calendars, Guided Journals, Patriotic and Military) |
| Articles | 5 (`types-of-journals` and `planner-accessories-guide` are scheduled for Nov. 12 and Nov. 15) |
| Ratings live | 76 (score 4.0 or more only; see `ratings/`) |
| Redirects | about 400 |

**Pages:**
- `/how-we-rate-products`: the public rating method
- `/veterans-day-gifts`: the seasonal page, built from sections

**Design (system v2, Nov. 11, 2026):**
- `design/custom.css` is the whole live CSS: functional fixes first, then the design system block ("Fresh Calendars Shop design system").
- **Tokens:** the system sets `--fc-*` tokens (ink, text, muted, accent, link, page, surface, line, radius, shadow) on `body.cr-prism` and redefines the theme's `--cr-*` tokens from them. Change a color or radius in the tokens, not in single rules.
- **Look:** neutral surfaces and hairlines instead of green gradients and glows; radius scale 8, 12, 16 and 20 px; one solid green primary button; quiet text links for "see all" and "View product"; Sora 600 for headings, Manrope for body.
- **Header:** on desktop the "freshcalendars.com" link sits inside the navy bar and the nav row is sticky; on phones the announcement line is hidden.
- **Dark mode:** the script in `design/hook-top.html` (template text `HTML_HOOK_TOP`) adds `cr-prism--dark` to `<body>`. It follows the visitor's system setting until they press the theme button in the net bar (`.fc-theme`); the choice is kept in `localStorage` under `fc-theme` (`light` or `dark`). Section 12 of the CSS holds the dark tokens. Product photos keep a white plate. Check both modes after any color change (`colorScheme: 'dark'` in Playwright).
- **Modern web guidance pass (Nov. 12, 2026):** the `modern-web-guidance` skill (GoogleChrome) is installed in `.claude/skills/`; its `legacy-scan` found no legacy patterns in `shop/design`, `site-chrome`, the generator, `/news/` or the Worker (35 rules, about a fifth of its catalogue). From its guides the shop gained: speculation rules that prefetch same-origin links on hover (`design/header-scripts.html`; not `/out/`, `/cart`, `/livewire`, query URLs or nofollow links), cross-document view transitions and `text-wrap` (section 18 of `custom.css`), a scroll-driven fade on wide tables with the section 17 background shadow as the fallback, and a theme switch that follows the guide: nothing is stored while the reader follows the system, a click stores the opposite, clicking back clears it, the `color-scheme` meta follows the choice and other tabs stay in step. Browser support policy for shop code: Baseline Widely available needs no fallback; anything newer must degrade to the current behaviour with no added library.
- **Quality pass (Nov. 12, 2026):** section 17 of `design/custom.css` fixes the dark sticky product bar on phones, raises disclosure text to 13 px, turns the category link lists (`.fc-spec-links`, `.fc-guide-links`) into a card grid and adds a scroll shadow to wide tables on phones. The footer script gives the contact fields an `aria-label` from their placeholder. Measured the same day on ten page types (phone throttled to slow 4G with 4x CPU, and desktop): largest contentful paint 0.8 to 2.8 s, layout shift 0 to 0.03. The heaviest page is the product page (about 1.5 MB) because the template loads eight eBay images below the fold without lazy loading; that cannot be changed from CSS or a script.
- **Homepage (Nov. 11, 2026):** hero photo and six category tile photos are listed in `design/images.md`. Sections in order: highlight boxes, hero (medium height), 2027 planners (8), Shop by Type, picks, gift ideas (4), price drops (4), top scores (4), shop by tag, guides (3), printable calendars box. The text block "A Printed Calendar and a Planner Work Well Together" is switched off, not deleted. On phones the CSS shows four cards per product row and the lead pick plus three.
- **Homepage, advent season (Nov. 19, 2026):** the H1 and subtitle of the homepage are the title and subtitle of page 7; the hero photo is a Pexels picture of a wooden advent calendar (photo 195030). Four sections sit above the planner rows: "Trending Advent Calendars" (section 192), "Advent Calendars by Kind" (193, eight subcategories), "Advent Calendars From Brands You Know" (194) and "Wooden Advent Calendars to Refill Every Year" (195). The first highlight box and the guides row point at advent pages too. **The trending row is the advent products with the most retailer clicks in the last 7 days** (`GET analytics/clicks/top-products?days=7&limit=30`, keep the advent ones, in order): refresh its `custom_ids` weekly until Dec. 1, and keep `quantity` equal to the number of ids. Advent products held 8 of the 30 most clicked products that week and the top two places; by page views the planner pages still led. After Dec. 1 move the four sections below the planner rows or hide them, and put the old title back ("Planners and Journals for Your Printable Calendars").
- **Product page columns:** the footer script makes the shorter of the two columns sticky on desktop, so neither side leaves a blank column.
- **Breadcrumb:** one line with chevron separators on desktop; on phones only the parent level, as a back link. The footer script marks the last crumb `aria-current="page"`.
- **Analytics (Nov. 13, 2026):** the header script loads Google Analytics 4 (`G-VT08H0GXHZ`) and Microsoft Clarity (`z9rxjv1l0s`), the same property and project as /news/, after window load. In GA4 filter by hostname `shop.freshcalendars.com`. A click on a retailer button (`[data-fs-out]`) sends the event `affiliate_click` with `link_url`, `merchant` and `page_path`; register `merchant` and `link_url` as custom dimensions in GA4 to report on them. Cloudflare Web Analytics is not installed: the shop is served by FreshStore, not through our Cloudflare zone, so it needs a site token the owner creates in the Cloudflare dashboard (Analytics > Web Analytics > Add a site). As on /news/, no consent signal is sent.
- **US offers for every visitor (Nov. 19, 2026):** `enabled_countries` is `["USA"]` (was USA, CAN, GBR, DEU; backup in `.cache/shop/backup/settings-store-2026-11-19-countries.json`). Every product has only an Amazon US offer, so a visitor placed in Canada, the UK or Germany saw an "estimated" price in their currency and a "Find at Amazon" button that opened a search for our short title on amazon.ca, .de or .co.uk: no product, and no tag of ours (CA and DE had none, the UK used the platform's). In the click log (`GET analytics/clicks`) that was 17 of 80 retailer clicks from Nov. 9 to 19. Now everyone gets the real price and the amazon.com product link, and the country picker is gone from the header. Put a country back only when it has its own Associates tag and real offers. The same log shows US links carried the platform's default tag until the owner set `freshcalendar-20` on Nov. 18.
- **Category pages on phones (Nov. 19, 2026):** section 19 of `design/custom.css` tightens the space above the product grid (the first card starts at about 620 px on a 390 x 844 screen, was 737) and shows the page numbers on their own row; the template printed only "Next" below 640 px.
- **Reading problems from data:** Clarity counts (`docs/desk/clarity.json`) say which pages have dead clicks or quick returns, not where; `GET analytics/clicks`, `analytics/clicks/summary?days=7` and `analytics/clicks/top-products?days=7` show where a retailer click really ended up (`final_url`). Read `final_url` for search pages and missing tags after any offer or country change.
- **Clarity read of Nov. 24, 2026 (product pages).** Three days of shop traffic in Clarity (1,077 sessions, 829 from ChatGPT, 82% of those on phones): on phones 42% of product views end in the first tenth of the page and 15% reach a quarter; the main picture was the most tapped element (107 of 944 taps) and did nothing; 38 live products had no price at the retailer and still got visits. Three changes, all in section 21 of `design/custom.css` and two scripts at the end of `design/footer-scripts.html`: (1) the main picture presses the page's own retailer link and carries a "See it at Amazon" label (`fc-plate-go`); (2) on screens under 1024 px the one-line description follows the title, above the price and the button; (3) a product whose price line shows no dollar amount gets a box under its retailer button with three priced items from its own "You might also like" row (`fc-instock`). The retailer row renders as a placeholder first, so the price line, which is in the first HTML, decides whether the box shows. To read Clarity for the shop only, add `URL=2%3B2%3Bshop.freshcalendars.com` to a dashboard or heatmap URL (`utm_source%3Dchatgpt.com` for ChatGPT visits); Clarity's "Outbound click" does not count our retailer links, the platform's click count does. Compare the share of visits that click a retailer (32% before) at the Nov. 28 checkpoint.
- **Clarity read of Dec. 29, 2026 (seven days, 2,346 sessions; no JavaScript errors, dead clicks in 3.5% of sessions).** On phones 47% of product views ended in the first tenth of the page, about where the picture began (1,098 px on a 812 px screen; the Prime card of Dec. 24 had pushed it 200 px down), while the small pictures took 42% of all taps on phones and 63% of clicks on desktop. Changed the same day, order and style only, no text, title or URL: under 1024 px a product page now reads title, pictures, retailer button, one-line description, ratings, Prime card (before: description, price, ratings, button, Prime card, pictures), so the picture (292 px) and the button are both on the first screen; the second price line and the "Where to buy" heading are hidden there (the button carries the price, its box the check time); the "See it at Amazon" label sits under the picture on every screen size and is tappable itself; in the dark theme the Amazon wordmark next to the ratings gets a white plate (it was black on black). The rules are in the `<style>` of `HTML_HOOK_AFTER_HEADER`, because the custom CSS field is full, and they replace the phone order of the Nov. 24 note above; the Prime card is now a sibling of `.fs-pp-offers`. To undo: the backup `product-phone-order-2026-12-29-before.json` in `.cache/shop/backup/`. Read again on Jan. 5: `affiliate_click` sessions (459 of 2,346, 20%, before) and the share of phone product views that pass 10% (53% before). Found and left for after the Jan. 3 reading: guides show their first price button about a quarter down the page, where 17% of phone views arrive; categories open on "Newest"; the "Trending this week" card is mostly closed on phones.
- **Theme upgrade, phase 1 (Dec. 31, 2026).** Clarity, Dec. 24 to 31 (2,613 sessions): scroll depth 17.7%, `affiliate_click` in 20.6% of sessions, and on phones 25% of category views and 15% of guide views reached a quarter of the page. The first product on /categories/planners started at 2,183 px on a phone and 1,809 px on a desktop. Now 744 and 790:
  - Category pages: the kinds stay in one swipe row on phones and two rows on wide screens, with "Show all N types"; the intro is two lines with "Read more"; the side picture is off; wide screens show the first filter group, the rest under "Filters". Every link is still in the HTML.
  - Cards: two-line titles, a full-width price button in one line on phones. The price date and "Price information" stay.
  - Guide list on phones: small picture beside the text. Home: the three boxes are a swipe row, and headings after the first row lost the theme's stray mark (their ids end in `-2`, so match with `[id^=...]`).
  - The suggestion card is off on phones: its close button was the most tapped thing on category pages (20 of 176 taps) and guides (11 of 136).
  - The styles are in the `<style>` of `HTML_HOOK_AFTER_HEADER` (the custom CSS field is full), the script is the last block of `footer-scripts.html`. Space for "Read more" and "Filters" is reserved in CSS; without it the page shifted by up to 0.09.
  - Fixed the same day: the "Read more" button was first named `fc-more`, the class of the "More <category>" block that `more_links.py` stores in product pages, so that block floated over the text on product pages. It is `fc-intro-more` now. Before adding a class, run `git grep` for it in `shop/`, tools included, and check product pages at full length: the overflow test does not see text on top of text. Also fixed at tablet widths: "Filters" over the last filter and "Next" over the last page number.
  - Sample check of 124 pages (every page type, 390/768/1440 px) the same day. Fixed: with the phone filters open, "Sort by" sat on the last filter row and the page scrolled sideways (test pages with filters open too); "View product" beside the price button on cards with a short price; `/categories/digital-calendars` (linked from the "Trending in the Shop" row under categories and brands) went to an iCloud guide and now redirects to `/categories/digital-wall-calendars`; an automatic link inside the shop name in the disclosure of 60 guides was removed (backup `articles-brand-link-before.json`).
  - Undo: `texts-theme-phase1-before` and `settings-store-theme-phase1-before` in `.cache/shop/backup/`. Read on Jan. 7: go back if `affiliate_click` falls more than two points below 20.6%.
  - Next, by the owner's plan: after the Jan. 5 reading remove dark mode (6 taps on its button in about 3,750 page views), one icon set, one size scale; after the Jan. 7 reading the guides (first button is at 6,523 px on phones).
- **Clarity tags and funnels (Jan. 1, 2027, from the Clarity docs: all 178 pages listed, about 25 that apply to us read).** `header-scripts.html` now sends custom tags (`clarity('set', key, value)`), which appear under Filters, Custom tags on the dashboard, heatmaps and recordings (30 minutes to 2 hours after the first hit): `shop_page` (home, products, categories, articles, search, other), `shop_price` (shown or none, product pages) and `shop_click_place` on a retailer click (product button, product picture, sticky bar, card, guide button, guide picture, table). Google Analytics gets the same place as `click_place`, and the main button now carries its merchant (it was empty, the name is only in the logo).
  - Three funnels in Clarity (Settings, Funnels), which also count past sessions. Seven days to Jan. 1, sessions that reached a retailer click: product page 30.7% (504 of 1,642, median 8 s), guide 12.4% (70 of 565, 42 s), category 11.0% (49 of 444, 1.1 min). A session can be in more than one funnel. Read these on Jan. 5 and Jan. 7 instead of the share over all sessions, which bots dilute.
  - Not used: Purchases and Checkout Abandonment (Shopify only), so conversion maps have no purchases to show; Bot Activity (needs a Cloudflare LogPush job, which can cost money; `tools/ai_traffic.py` already reads the crawlers); Brand Agents (Shopify and WooCommerce); the Identify API (no accounts here).
  - Undo: `header-scripts-clarity-tags-2027-01-01-before.json` in `.cache/shop/backup/`.
- **Files:** scripts in `design/header-scripts.html` and `design/footer-scripts.html`; customised template texts in `design/template-texts.json`.

**Open admin-only items** (no API exists for these):
1. A cookie consent banner, or cookieless Matomo, for UK and DE visitors.
2. Social profile handles (none are set).
3. Google Search Console and Bing verification codes.
4. Check the AI chip balance before any large import.
5. (Done Nov. 21, 2026) The eBay Auto Populators are off; see "Amazon only" below.

## Routines

### Add products for long-tail searches
1. **Collect queries.** `python3 shop/tools/suggest.py` collects Google autocomplete queries for the seed list into `.cache/shop/kw/suggest.json`. Keep queries with buying intent; earlier picks are in `data/longtail-targets.json` and `data/google-suggest-filtered.json`.
2. **Find products.** Give agents (Sonnet, `general-purpose`) a list of `[category_slug, keyword]` pairs plus an exclude list of ASINs already in the shop.
   - They find one amazon.com product per keyword with WebSearch, using `allowed_domains: ["amazon.com"]`; direct Amazon fetches return 503.
   - Never accept a guessed ASIN.
   - The web-search budget is about 200 a turn, shared by all agents, so split the list across agents.
3. **Review the list yourself.** Drop:
   - near-duplicates of products already in the shop (same brand and line)
   - past-year products
   - disabled brands
   - unlicensed trademark items
4. **Import** by category with `POST products/import-links`. Wait about 3 minutes, then read every new product: price, stock, title, category.
5. **Tidy up.**
   - Apply the out-of-stock policy.
   - Fix wrong facts in the AI titles (a title change also changes the slug, and the 301 is automatic).
   - 301 any new disabled brand to `/brands`.
6. **Brand pages:** if a product joins an enabled brand, update that brand page's product list so it stays true.

### Articles
- Rules, types and the pillar-page pattern are in the `shop-article` skill. `tools/article_check.py` enforces them and `tools/article_publish.py` publishes or updates.
- Run `python3 shop/tools/article_check.py --sync` before a batch: it pulls every live and scheduled article into the registry, which the overlap checks need.
- The model pillar page is `/articles/planner-gifts-for-moms` (Nov. 11, 2026). Inline `<svg>` in article content is kept by the platform.
- The editor page is `/jessica-hartwell` (page id 18); About and the method page link to it.
- **Every article needs a `subtitle`** (30 to 92 characters, no prices): the template prints it as the H2 under the hero and prints an empty heading without one. All 145 articles got one on Nov. 13, 2026 (140 had none); `article_publish.py` refuses a new draft without it and keeps the saved one on an update.
- **Price tables: `python3 shop/tools/article_prices.py`** (weekly, and `--due` after a `refresh_by` date). The registry stores the price each product had when the tables were checked (`prices`, written at publish); the tool reads live offers and lists `CHANGED` (stale table), `CHECK` (no price on record), `GONE` (no live offer) and `DUE`. It changes nothing: fix the draft, republish. After checking an older article by hand, `--record <slug>` saves today's prices.

### Spec pages and deal pages (`tools/spec_pages.py`, `data/spec-pages.json`)
- A spec page lists the products whose listings state a set of specs ("2027 Planners in A5", "Dotted Journals With 120 gsm Paper"). Definitions (the rule, the table columns, the parent categories) are in the tool; prose and page ids are in `data/spec-pages.json`. All of them are linked from `/planner-and-journal-finder` (in the footer menu).
- Rules that keep them useful: 8 or more live, priced, in-stock products; no page that shares more than 60% of its products with a larger one; every table value read from the listing; prose written per page from the page's data file (`.cache/shop/spec/<slug>.json`), with three questions a shopper would type.
- The two `black-friday-*-deals` pages list only offers priced 15% or more below the stored list price. Their prose uses `{count}`-style placeholders filled from the day's data.
- **Routine (daily until Dec. 1, 2026, then weekly):** delete `.cache/shop/audit/products-*.json`, run `fetchall.py` (about 25 minutes), then `python3 shop/tools/spec_pages.py refresh`. It rebuilds every table, product block and the finder page. A line starting `STALE PROSE` means a page's product count changed since its text was written: rewrite that page's prose.
- New page: add a definition, run `build`, write the prose into `data/spec-pages.json`, run `publish <slug>`.

### Brand pages
- A brand page is enabled when the brand has 3 or more live products and its own text. Its `content_bottom` holds a table of its products (size and paper weight from the listings).
- Assign `brand_id` when the retailer title starts with the brand name. When a brand gains or loses products, rewrite its text so the count stays true.
- Nov. 12, 2026: 181 products got a brand, 10 brands were added and 29 more brand pages were opened (56 enabled in all).

### Long-tail article queue (`tools/longtail_queue.py`)
- Matches the saved search suggestions (`data/google-suggest-filtered.json`) against live listings and writes `articles/longtail-queue.json`: queries of three or more words that 6 or more products answer and no article or spec page covers. Run it after `fetchall.py` and `article_check.py --sync`, and pick article topics from it.

### Article batches (Nov. 12, 2026)
- 24 long-tail articles from `articles/longtail-queue.json` are scheduled three a day from Nov. 27 to Dec. 4, 2026 (ids 112 to 135). Facts files and drafts were built in `.cache/shop/articles/` by the workflow in the `shop-article` skill.
- `tools/category_guides.py` links every live article from its product category. Run it weekly and after scheduled articles go live; it skips articles that are not live yet.
- The checker fails an H2 another article already uses, so give the "what we left out" section a heading that names the product kind.

### New family: Clocks and Digital Calendars (live Nov. 21, 2026)
- Why: the shop's clicks sit on low-priced items (advent calendars averaged about 16 dollars). Things that keep time and dates fit the brand, are compared by specs (screen size, apps, subscription, alarms), sell all year and cost more: of the 360 products, the median is about 28 dollars and 55 cost more than 100 (digital wall calendars run to 850).
- Category 128 `clocks-and-digital-calendars` with seven subcategories: digital wall calendars (61), day and date clocks (49), visual timers (68), sunrise alarm clocks (53), alarm clocks (55), wall clocks (34), perpetual calendars (40). A countdown-clock category found only two products and was removed.
- Found two ways: `categories/fill` with product-kind titles, and 333 ASINs of named brands from a Sonnet agent (Skylight, Cozyla, Dragon Touch, American Lifetime, Time Timer, Philips, Lumie, Hatch, La Crosse, Sharp). 540 imported, 363 in stock with a full listing, 360 passed.
- Batch note for writers: `.cache/shop/clocks/TASK.md`. No health outcomes: a day clock page says who the maker sells it to ("seniors and people with memory loss") and what it shows, never that it helps dementia; sunrise clocks carry no sleep or mood claims, visual timers no ADHD or focus claims. Subscription, app and Wi-Fi are stated as the listing states them.
- `product_apply.py` has a printable line for each of the seven slugs. A product whose category changes after `--apply` needs a second apply (remove it from `apply-log.json`): the page text links its category.
- Ten guides in the article category Clock and Digital Calendar Guides (id 4, `/article-category/clock-and-digital-calendar-guides`), live Nov. 21, 2026, ids 179 to 188: digital wall calendars by price per inch, digital calendars with no subscription, Skylight alternatives, day clocks, visual timers, pomodoro cube timers, sunrise alarm clocks, atomic wall clocks, wooden perpetual calendars, alarm clocks with a USB charger. Tools and facts builder in `.cache/shop/clockart/`. The writer brief now tells each writer to keep its own articles under 6% shared 8-word runs; the batch came in at 4% at most and none failed the overlap check. Refresh the price tables by Dec. 21.
- "Cube timer" also means speedcubing timers: the page is titled for pomodoro cube timers and says so in its first paragraph.
- Next for this family: list pages (`spec_pages.py`: screens by size, timers by range), brand pages for makers with three or more products, more guides once Search Console shows which queries land.

### Black Friday 2026 (set up Nov. 21)
- Deal pages, all built by `spec_pages.py` from the stored offer prices (15% or more below the list price the retailer shows, largest cut first): `/black-friday-advent-calendar-deals` (new, 185 products), `/black-friday-planner-deals` (187), `/black-friday-journal-deals` (231). Two price-band lists for advent calendars: `/advent-calendars-under-25` (422) and `/advent-calendars-25-to-50` (361). The deal pages link each other, and the advent hub links all three advent lists.
- **Daily until Dec. 1:** delete `.cache/shop/audit/products-*.json`, run `fetchall.py` (about 55 minutes for 3,100 products), then `python3 shop/tools/spec_pages.py refresh`. A product that returns to list price drops off its deal page. Do not clear the cache while `fetchall.py` runs.
- A cut above 80% is treated as a data fault and ignored (`off()` in `spec_pages.py`): the advent activity books showed 97% because the offer carried an e-book price beside a paperback list price. The band list starts at $4 for the same reason. A card and gift wrap deal page was dropped: 13 products, only two of them cards.
- Homepage during the week: the three highlight boxes point at the three deal pages, the first row is "Black Friday: Largest Advent Calendar Price Cuts" (section 215, `custom_ids` = the first eight `card_ids` of the advent deal page: update them after each refresh), the top bar carries the Black Friday line. Offer prices now refresh every 24 hours (`auto_refresh_offers_minutes` 1440, was 4320).
- **Refresh of Nov. 28, 2026** (catalog of 5,782 live products, about 2 hours 40 minutes to fetch): advent deals 569 products (185 when the page was made), planner deals 286, journal deals 304. Three pages had prose that named an old count and were republished (`magnetic-meal-planners` 34; the two advent price bands now 858 and 602). Homepage row 215 retitled "Cyber Monday: Largest Advent Calendar Price Cuts" with the eight largest cuts of today and "All 569 advent calendars below list". Update a homepage section with `PATCH pages/7/sections` `{"operations":[{"op":"update","id":215,"settings":{...}}]}`.
- **After Cyber Monday (Nov. 30):** retitle or retire the three deal pages (their URLs can serve next year), put the highlight boxes and the top bar back, remove section 215. On Dec. 1 the advent rows move below the planner rows.
- The homepage `<title>` is fixed: "Fresh Calendars Shop: Calendars, Planners and Gifts Compared". Seasons change the H1 (page 7 `title`), its subtitle and the meta description, never the title tag: the homepage is found for the brand, and the season's queries belong to the category and guide pages.

### Selling surfaces (Nov. 21, 2026)
- **Zones.** Category, brand and article pages take Sections above and below their content (`GET/PATCH zones/{category|brand|article}/{above_core|below_core}/sections`); the sidebar zone accepts blocks but this template does not draw it. Below the content now: "Trending in the Shop" (products block, mode `trending`, 4) and "Below Their List Price Today" (mode `special_offers`, 4) on categories and articles, "Trending Across the Shop" on brand pages. Both modes fill themselves; nothing to refresh.
- **Suggestion card** (`fc-promo`, script in `design/footer-scripts.html`, styles in section 20 of `design/custom.css`). It slides in at the bottom corner once per visit, after half a page and 20 seconds, or when a desktop reader moves to leave; closing it hides it for 7 days. On a product page (desktop only, phones have the sticky buy bar) it repeats the page's own retailer button with the list price when the offer shows one. On guides, categories and brand pages it lists products from the homepage row "Digital Calendars With No Subscription", fetched at that moment (three on desktop, two on phones). It sends `promo_card_view`, `promo_card_click` and `promo_card_close` to GA4.
- **Why a corner card and no full-screen pop-up:** 80% of visits are on phones and most arrive from ChatGPT or search on a product page; Google demotes pages that cover the content with an interstitial, and a reader who came for one product leaves when blocked. The card covers about a quarter of a phone screen and never the page it opened on.
- The card depends on two things in the page: `.fs-pp-offers a[data-fs-out]` (the offer button) and a homepage section whose `h2` contains "Digital Calendars With No Subscription" (row 222, since Dec. 29, 2026; before that "Trending Across the Shop"). Rename that homepage row and the list version stops showing (it fails silently). The same four products sit first below the content on articles (223), categories (224) and brand pages (225): change all four rows together. Picks need a published Score of 4.3 or more and "no subscription" in the listing; among those, the ones with the better Amazon Creator Connections rate go first. Never put paid-rate picks under a "Trending" or "Most clicked" heading: those stay click data.
- The top bar text (`HEADER_BAR_TEXT`) carries the season line. Since Nov. 28, 2026 it reads "Cyber Monday is Nov. 30: advent calendars, planners and journals priced 15% or more below list, in three tables." (the Black Friday line stayed up a day late). After Dec. 1 put back "Planners and journals to go with your free printable calendars".
- No countdown timers, stock warnings or invented discounts: the only price cut shown is the retailer's own list price next to its current price.

### Amazon only (owner decision, Nov. 21, 2026)
- The shop sells through Amazon US only. eBay is off: `ebay_enabled` and `ebay_search_button_enabled` false in `settings/offers`, `show_ebay_related_products` and `show_retailer_rating_ebay` false in `settings/product`, the three eBay Auto Populators (4, 5, 6) disabled, all 17 eBay offers disabled, and the six live products that only eBay sold (177, 178, 186, 187, 188, 190) hidden with a 301 to their category. No article used them. Do not turn eBay back on or import eBay products without the owner.
- The custom CSS and the click-tracking script still name eBay (rules for a block that no longer renders); they are harmless and can go at the next design pass.

### Where the visitors come from: ChatGPT (measured Nov. 20, 2026)
- From Nov. 16 the largest source of real visits is ChatGPT: 5, 28, 48, 87 and 107 visits a day, against 6 to 44 from search engines. 29% of those visits click a retailer button (search: 17%), 80% are on a phone, 64% from the US and 10% from Canada. They land on product pages first (47 of 81 landing URLs seen), then guides, categories and brand pages. "Direct" visits from Turkey and Qatar are our own checks.
- `python3 shop/tools/ai_traffic.py` prints the daily table. ChatGPT takes most cited pages from search results, so Bing indexing (IndexNow, above) is what feeds it: watch both.
- The calendar site sends readers over: six advent news stories carry a shop card (`shop: advent-calendars` or `shop: lego-advent` in the story's frontmatter, campaigns in `apps/news/src/lib/shop.ts`, off after Dec. 2), and the November and December 2026 month pages and the Thanksgiving page show the advent box (`packages/generator/src/shopLinks.ts`, key `monthly:<year>-<month>`). News cards are `rel="sponsored nofollow"`: they bring readers, not link weight.
- Open for the owner: the shop sells to the US only, so Canadian and British visitors get amazon.com links with the US tag. Turning on OneLink in Amazon Associates (and linking the Canada and UK accounts) is the fix; nothing in the shop needs to change.

### IndexNow with our own key (Nov. 19, 2026)
- The platform sends each new page to IndexNow, at most 200 a day by default (`indexnow_daily_limit`, now 1000). A day of product publishing used the 200 and the 30 advent guides were not sent.
- The shop now has its own key (`PATCH settings/traffic` `indexnow_api_key`; a copy is in `.cache/shop/indexnow-key`). The platform does not serve `/<key>.txt` for a key set through the API, so the calendar site's Worker serves that one file: route `shop.freshcalendars.com/<key>.txt` in `wrangler.jsonc`, `shopKeyFile` in `cloudflare/worker.js` (the shop host is proxied through the same Cloudflare zone). Never widen that route to `shop.freshcalendars.com/*`.
- **Order matters when the key changes: file first, key second.** The first key was saved on the platform a day before its file was live; Bing marked it invalid and kept answering 403 after the file appeared, and the platform's own submissions failed for a day (161 errors, Nov. 19 to 20). A second key fixed it: put the new key in the Worker (constant and route), push, wait until `/<key>.txt` answers on the shop host, then `PATCH settings/traffic`. `.cache/shop/advart/rotate.py` does the wait, the switch and the first submission. Bing took all 3,437 sitemap URLs on Nov. 20 and the platform's next automatic submission answered 200.
- A request for the key file with a query string does not match the route (it reaches the platform and gets 403); test the bare address.
- Bing Webmaster Tools: the shop is verified with the meta tag (`PATCH settings/traffic` `bing_verification_content`, set Nov. 20, 2026; the platform prints `<meta name="msvalidate.01">` in the head of every page). Keep the setting or the verification lapses.
- To send URLs yourself: POST `{host, key, keyLocation, urlList}` to `https://api.indexnow.org/indexnow` (up to 10,000 URLs). `.cache/shop/advart/indexnow_wait.py` waits for the key file and sends every sitemap URL, articles first. This reaches Bing, Yandex and the other IndexNow engines; Google has no such API and needs Search Console (owner task, not verified for the shop).

### Advent article batch (Nov. 19 to 21, 2026)
- 30 articles in the new article category Advent Calendar Guides (id 3, `/article-category/advent-calendar-guides`), ids 149 to 178: ten live on Nov. 19 (LEGO, beauty, squishy, kids, dog, cat, chocolate, tea, coffee, wooden), ten scheduled for Nov. 20 and ten for Nov. 21, 9:00 ET. Topics came from Google Trends for "advent calendar" (US, Oct. 19 to Nov. 19, 2026) matched against what the shop holds; rising brands the shop does not carry (NeeDoh, Skims, eos, Jellycat) got no page.
- Each page has a picker table, one master table of every product with today's price and cost per day, a section per product and reader questions from the research files. `.cache/shop/advart/` holds the product index, the topic picker and the facts builder: prices were refetched that morning and cost per day was computed in the facts file, and a script compared every dollar figure in every draft with its facts file before publishing.
- **Writers who write three sibling articles reuse sentences.** Nine drafts failed the 8-word-run check against a sibling published minutes earlier (9 to 13 percent). Check each draft against the other drafts of the batch before publishing, or tell the writer the limit applies between its own articles.
- `article_publish.py` skips the cache clear when `SHOP_NO_CACHE_CLEAR=1` (set it for a batch, clear once after). `category_guides.py` now reads every page of categories and lists a subcategory's guides on its parent too.
- **To do after Nov. 21:** run `python3 shop/tools/category_guides.py` so the 20 scheduled articles get their category links (it skips articles that are not live), and refresh the price tables by Nov. 27 (`refresh_by`).

### Holiday article batch (live Nov. 13, 2026)

- 11 articles for the holiday family, ids 136 to 146: `best-boxed-christmas-cards` (pillar, all 27 boxes), `how-many-christmas-cards-in-a-box`, `when-to-mail-christmas-cards`, `stationery-advent-calendars`, `advent-calendar-books`, `christmas-gift-tags`, `christmas-envelope-seals`, `greeting-card-organizers`, `boxed-thank-you-cards`, `christmas-scrapbook-paper`, `christmas-planner-books`. Refresh the price tables by Dec. 1.
- Facts files were built from each product's spec table (the rows `product_apply.py` already checked against the listing) plus the offer text, with unit costs computed in the file. Compute a cost per 100 from the price and the count, never from a rounded unit cost: rounding first put eight cells one to four cents off.
- Postal facts in `when-to-mail-christmas-cards` (send-by dates, stamp prices, the nonmachinable rule) were read on usps.com, about.usps.com and pe.usps.com on Nov. 13, 2026. USPS changes prices in January and July; recheck the postage table then, and replace the dates when USPS publishes the next season's release (late September).
- Writers invent reasons in "what we left out" ("we dropped packs sold without envelopes"). Give them the real count of the category and the real reason each product was skipped, or write that section yourself.
- A drawing made by an agent needs a render check: lay all the SVGs out on one page and test every `<text>` box against the viewBox and against the other labels.

### Advent calendars of every kind (live Nov. 17, 2026)
- 755 advent calendars went live in 20 subcategories of Advent Calendars (65): building block, toy, toy car, character and collectible, beauty and bath, chocolate and candy, tea and coffee, food, crystal and gemstone, jewelry, puzzle and game, craft and science, fidget toy, sock, tool and hobby, wooden, fabric and felt, fillable, paper, nativity. Six book calendars joined Advent Activity Books and Journals (66).
- **How they were found.** `POST categories/fill` searches Amazon with the category title, 50 a run. 31 hidden categories with a product kind in the title ("LEGO Advent Calendars", "Tea Advent Calendars") brought 1,331 products in about five minutes. A title that names an audience and no product ("Advent Calendars for Men", "Dog and Cat Advent Calendars") returns books and journals from the store's niche; rename it to the product ("Tool Advent Calendar") and fill again. 66 calendars from established brands were added by ASIN (Sonnet agent, WebSearch on amazon.com); about half were out of stock on Amazon and stay hidden.
- **Filter before the writers** (`.cache/shop/advent/filter.py`): the word advent or countdown in the retailer title before the first " | ", a price and stock, three or more bullets unless a known brand, no past year, no alcohol or adult items, no repeated ASIN or title. 853 of 1,331 went to 25 writer agents (36 products each, `PRODUCT-AGENT.md` plus a batch note with the list of category slugs and a `"move": "<slug>"` field for a real calendar in the wrong category). 761 passed, 120 were rejected (near-copies, listings dated 2025 or earlier, items with no countdown), 6 the editor pruned (Halloween countdowns, a witchcraft set, a survival kit with a knife).
- A category created with a slug that a hidden category already holds gets a random suffix. Rename and reuse the hidden category instead.
- `product_apply.py` keeps the retailer's long slug when it writes the title. Send `slug` (the title, slugified) in a second PATCH; the old address gets a 301.
- **Pet Advent Calendars (category 127, Nov. 18, 2026).** The fill found none, so a Sonnet agent searched amazon.com with exact product-name queries and returned 46 ASINs; 40 imported, 24 were in stock and 23 are live (dog and cat treats, toys, empty calendars to fill, one for hamsters and rabbits). The 16 out of stock stay hidden (Milk-Bone, Bocce's Bakery, DreamBone, SmartBones, Fancy Feast). Treat pages state flavor, count and weight only: no health or "safe for" claims.
- **Brand pages for the new makers (Nov. 18, 2026).** 38 brands with three or more live advent calendars were opened (Vermont Christmas Company 37, Get Trend 27, Funko 9, LEGO, Lindt, Hotel Chocolat, Tea Forte, Vahdam and 30 marketplace makers). `.cache/shop/advent/brands.py` builds each page from the product drafts: the count by category in the subtitle and first sentence, three product subtitles, and a table of every product with its openings and kind. "Generic", "Harry Potter" and "Barbie" are not makers and stay closed. Delete the brand's `/brands/<slug>` redirect when a page opens, and never rerun a redirect script from a saved product file: the saved `brand.enabled` is stale and the script redirected the 38 new pages again (removed the same hour).
- Not done: list pages (`spec_pages.py`) and an article per subcategory.

### Hidden products published (Nov. 19, 2026)
- 1,787 products were hidden. `.cache/shop/advent/hidden.py` refetched each one and sorted them by reason: 808 in stock with a full listing and no page text yet, 632 with a title and no bullets (mostly books), 219 with no stock or no offer, 68 dated for a past year, the rest pruned by the editor.
- The 808 went to 20 writer agents with a batch note (`.cache/shop/rest/TASK.md`): near-copies are kept and told apart in the title, a wrong or missing category is fixed with `"move"` from the list of live category slugs, and only adult, digital, past-year and off-shop items are rejected. 754 passed, 54 were rejected, 7 were pruned.
- **Do not clear the cache during a long batch.** `store/clear-cache` while the apply job ran left every page cold and the site answered 502 for a few minutes. `product_apply.py` no longer clears it; clear it once, after the batch, when the site is quiet. Its log is now saved every 20 products, so a dropped connection loses nothing.
- Still hidden on purpose: the title-only listings (a page built from a title alone is thin content), out-of-stock products, past-year products.

### Out-of-stock cleanup (Nov. 20, 2026)
- A read of every live product with its offers (3,119 products, about 55 minutes at one call a second) found 32 with nothing to buy: 28 with no price and no stock, 2 with no offer, 2 priced with no stock. Each was read again right before the change, backed up, disabled and 301ed to its first enabled category.
- A hidden product leaves traces in four places, and each has to be checked: articles that link it (none this time), custom product rows on pages (the home row "Advent Calendars From Brands You Know" lost one and got another so it still holds 8; `quantity` must equal the number of `custom_ids`), list pages (table row, card and count) and brand pages. A brand page states its count in `subtitle`, `content`, `content_bottom`, `meta_description` and `meta_title`; the title is the one that gets forgotten.
- Three brand pages dropped to two live products (Cloth & Paper, Indeme, LEGO), so they were disabled and `/brands/<slug>` 301ed to `/brands`.
- The list-page refresh that followed showed the daily routine had not run since Nov. 12: 32 of 38 list pages had a different product count than their prose. All 38 were rewritten from their data files the same day (one Sonnet agent per eight pages, a mechanical check of lengths, counts and banned patterns, then a read of the diff in the main session). Run the refresh on schedule so this stays a one-page job.
- Do not start a second API script or clear the cache while `fetchall.py` runs: the shop answered this machine with 429 on every page for about an hour afterwards.

### New product family: Holiday Cards and Gift Wrap (live Nov. 12, 2026)
- Categories 64 to 74. Live: advent calendars (65), advent activity books and journals (66), boxed Christmas cards (67), thank you cards (68), greeting card organizers (70), Christmas scrapbook paper and washi tape (71), gift tags and ribbon (72), Christmas planners and organizers (73), envelope seals and holiday stickers (74). Hidden until it has real cards: birthday and all-occasion cards (69).
- 189 of the 298 filled products are live. The rest stay hidden: 84 the writers rejected (off-category, thin listing, near-copy), 23 the editor pruned, 2 that failed the number check.
- **How a family is added:**
  1. `PATCH settings/product` `publish_new_products: false` (it is off now; leave it off).
  2. Create the categories hidden, then `POST categories/fill` with `generate_content: false` and `ai_relevance_check: false`. The fill searches inside the store's niche, so expect about half to be off-category; for cards, wrapping paper and other goods outside stationery, find products by ASIN and use `POST products/import-links`.
  3. Fetch each new product with its offers into `.cache/shop/<family>/products.json`, write one input file per category and give each to an agent with the product brief (`.cache/shop/PRODUCT-AGENT.md`): title, subtitle, summary, five highlights, a spec table and three sections, all from the listing, or a rejection with its reason.
  4. Read the kept titles per category yourself. Rename a category to what it really holds, move products, and list the ids to drop in `prune.json`.
  5. `python3 shop/tools/product_apply.py .cache/shop/<family>` checks every draft (lengths, banned words, every number in the listing); `--apply` writes the passing ones and shows them.
  6. Write category texts and set listing images, show the categories, redirect closed brand pages of live products to `/brands`, then add list pages (`spec_pages.py`) and run `link-categories`.
- Amazon US links carry the owner's tag `freshcalendar-20` (`amazon_us_tag` in `GET settings/offers`, checked on a live product page Nov. 20, 2026). Amazon tags of other countries are empty (UK links use the platform default).

### Ratings (Fresh Calendars Score)
1. The method and the writing rules are in `ratings/METHODS.md`. The public version is the `/how-we-rate-products` page; keep both in step.
2. Build the input: listing text per product from the offers' `title` and `features`.
3. Agents draft into `.cache/shop/reviews/drafts*.json`: each feature present must carry a verbatim quote from the listing. Agents never compute the score.
4. `python3 shop/tools/ratings_check.py` validates quotes, banned words and lengths. Then also check:
   - every number in the text appears in the listing
   - no con states as fact something the listing simply does not mention
5. `python3 shop/tools/ratings_score.py` computes the scores (method v2). Only scores of 4.0 or more are shown.
6. Write the approval file. Publish only after Jessica Hartwell approves, then verify the live pages: "Rated by Jessica Hartwell", the right `ratingValue`, and the "we did not test it by hand" note.

### Seasonal page (pattern: `/veterans-day-gifts`)
1. Pick 10 to 20 relevant, in-stock products, using a category if the theme lasts all year.
2. `POST pages` sets the title, meta and slug. `PATCH pages/{id}/sections` adds a heading (h1, medium), a content block, products sections (`custom_ids` and a matching `quantity`) and a closing content block linking freshcalendars.com.
3. Give the owner an embed box (`snippets/`) for the matching freshcalendars.com page.
4. Check at 360 and 1440 px: one H1, canonical, no overflow.

### Design changes
1. **Edit the files.** Change `design/custom.css` (or the scripts) in this repo first.
2. **Push them to the store.** Write the CSS with `PATCH store/texts` `{"texts":{"CUSTOM_CSS": ...}}` and the scripts with `PATCH settings/store`, then clear the cache.
3. **Check after the purge:**
   ```bash
   node shop/tools/ui_shot.mjs <url> 360 out.png
   ```
   The tool prints overflow, small tap targets, unnamed controls, low contrast, broken images and console errors.
4. **Look at the screenshot.** Full-page shots show lazy-loaded images as blank boxes; that is an artifact, not a bug.
5. **Commit** the design files so the repository matches the store.

### Articles
Use the `shop-article` skill (`.claude/skills/shop-article/SKILL.md`): which queries deserve a page, the article types and templates, the writing rules, the agent workflow, velocity and the stop rule. Every article passes `tools/article_check.py` before `tools/article_publish.py` puts it live.

### Site audit
`python3 shop/tools/crawl.py` crawls every page and writes `.cache/shop/audit/crawl.json`: status, titles, descriptions, canonicals, H1s, JSON-LD, internal and external links and images. It never requests retailer URLs. Share buttons and template strings in scripts show up as false positives.

### Template faults fixed on Nov. 13, 2026
- Empty H2 under article heroes: fixed at the source with subtitles (see Articles); the footer script also removes an empty `h1+h2`.
- Brand logos are printed with no `alt`, so the logo-only link to the brand page had no name: the footer script sets "<Brand> logo" from the file name. Article card pictures get the article title as `alt` (from the link's `aria-label`). Flag images keep `alt=""`: their button has an `aria-label`.
- The crawl's "undefined" on the Hug in a Box page (product 2011) was our own sentence, reworded.
- Not fixable from here: on any 404 page Livewire posts `pageLoaded` to `/livewire/update`, the platform answers 204 with no body and the script logs "Unexpected end of JSON input". Nothing visible breaks; report it to FreshStore support.
- Sitemap checked: the 11 holiday articles and `/categories/logbooks-and-record-books` are in it.

### Known-brand 2027 calendars (live Nov. 16, 2026)
- The 131 calendars in the shop were mostly marketplace brands. 22 calendars from established makers were found by ASIN (Sonnet agent, WebSearch on amazon.com only) and imported with `products/import-links`; 17 are live (ids 3606 to 3627): AT-A-GLANCE desk pad, 3-month wall and erasable year planner, House of Doolittle (three), Mead Cambridge (two), Brownline (two), Blue Sky, Lang, Graphique, Cavallini, Sierra Club, The Old Farmer's Almanac and Amy Knapp.
- Hidden: 3624 and 3618 (no offer on import day; show them when they are in stock), 3610 and 3611 (title-only listings), 3607 (its listing gives a start date of 12/31/2027, which would put a wrong date on the page).
- Publisher calendars sold as books (ISBN as the ASIN) often come with no bullets; expect to lose about one in three of them.
- Brand pages: AT-A-GLANCE (17 products), Blue Sky (12) and Mead (7) got the new rows and counts, and House of Doolittle (brand 477, three products) was written and opened. A brand page states its count in three places: `subtitle`, the first sentence of `content`, and the rows of `content_bottom`; change all three together. Closed brand pages of live products redirect to `/brands`.
- `product_apply.py` links a fitting printable for the three calendar categories.

### Month calendar article and the first AI hero (Nov. 16, 2026)
- `/articles/january-calendar` (id 147, type `dates`, slug without the year so the URL is reused each January): a Monday-start grid with ISO weeks, both federal holidays, day counts, the five-or-six-rows answer and six calendars that start in January 2027. It links the main site's `/january-2027-calendar/`; the same pattern fits the other months. `/articles/february-calendar` (id 148) followed the same day with two more pieces: a drawing of the month on both week layouts and a table that prices each calendar by the months it still has ahead on the 1st (a different product set from January; the checker fails two `dates` pages that share over 60% of their products). January also lists eight of the known-brand calendars in a linked table. A product added after the last `fetchall.py` run fails the checker as "not in the catalog": append it to `.cache/shop/audit/products-now.json` or rerun `fetchall.py`.
- Its hero is the first image made with AI chips: `PATCH articles/{id}` with `{"generate_images": ["hero"], "image_source": "ai", "image_quality": "standard"}` (about 20,000 chips, ready in under a minute). There is no prompt field; the platform writes it from the title. The calendar it drew had the right weekdays for every visible date, but that is luck: open every AI picture that shows dates or text and compare it with the real month before leaving it live, and set a stock photo if anything is wrong.

### Price refresh of Nov. 13, 2026
- `article_prices.py` on the 24 articles published Nov. 9 to 11 found real drift in 10: 23 price cells and the figures computed from them (Grabie fineliners $19.99 to $26.99, At-A-Glance $49.99 to $56.08), two products that were no longer below list price, and four products with no offer left (124, 306, 286, 909). The four were disabled and redirected to their category (redirects 866 to 869) and taken out of three articles.
- Titles that carried a count changed: `christmas-gifts-for-planner-lovers` is now 24 picks, `travel-journal-gifts-for-travelers` 8 picks, `planner-gifts-for-college-students` 9 picks. The slug was sent with each PATCH and did not change.
- **Open:** `planner-gifts-for-college-students` lost both dated academic planners and its "at or under 20 dollars" rule (Grabie is above it now). It is true as written but thin: add two in-stock dated academic planners and restore the angle.
- How it was done, for the next refresh: one file per article with the live body and every product's current price, a Sonnet agent per three to four articles that edits only prices, computed figures, counts and removed products and logs each change, then a word-level diff read in the main session before the PATCH. Things the diff caught: a dollar amount written into prose (amounts stay in tables), and "checked" dates moved on tables that hold dates, not prices.
- `CHECK` lines are often not drift: an article that prints only unit costs or no price for a linked product gets them until its prices are recorded (`--record`).

### Hidden categories (crawl of Nov. 13, 2026)

- `tools/crawl.py` found one real fault on 1,906 URLs: 50 product pages linked to six categories that were created hidden on Nov. 9 and never opened, so the links returned 404.
- Logbooks and Record Books (49) had 27 live products and is now open. The other five stay hidden and redirect to a live category: disc-bound planners (38) to planner inserts and refills; self-care journals (45) to fitness and wellness journals; goal and habit journals (46), dream and creative journals (48) and kids and teen journals (63) to guided journals.
- Before you open one of those five, delete its redirect (`GET redirects`, then `DELETE redirects/{id}`); otherwise the category page never shows.
- When product copy links to a category, check that the category is enabled.

## Files

**The rules of the production line are in `PLAYBOOK.md`** (what we add, the product and category page models, the two-week gate), with the writer briefs in `briefs/`. This README is the log behind them.

| Path | What |
|---|---|
| `tools/fs.py` | API client (`call`, `backup`, `WORK`) |
| `tools/fetchall.py` | every enabled product with offers, categories and brand |
| `tools/crawl.py` | full read-only site crawl |
| `tools/suggest.py` | Google autocomplete long-tail harvest |
| `tools/ratings_check.py`, `tools/ratings_score.py` | rating draft validation and method v2 scoring |
| `tools/ui_shot.mjs` | screenshot plus UI metrics for one page at one width |
| `tools/article_check.py`, `tools/article_publish.py` | article rule checker (also `--sync`, `--orphans`, `--live`) and publisher; see the `shop-article` skill |
| `articles/registry.json`, `articles/queue.json` | every shop article (type, query, cluster, products, H2s) and the article queue |
| `research/google-affiliate-2026.md` | Google's official rules for affiliate and review content, quoted with URLs (Nov. 9, 2026) |
| `design/` | live custom CSS (fixes plus the design system), the body-top hook, header and footer scripts, customised template texts, photo sources (`images.md`) |
| `ratings/` | method, the list of published ratings, the approved batch |
| `data/` | long-tail targets and filtered Google suggestions |
| `snippets/` | embed boxes for freshcalendars.com pages |
| `ROADMAP.md` | competitor analysis (GadgetSteal) and the plan |

## What the platform does on its own (checked Nov. 21, 2026)

- **Offer prices.** `settings/offers` has `auto_refresh_offers` on at 1,440 minutes, but the background job is paced: of 500 Amazon offers sampled, 36% had `price_checked_at` on the same day and 35% were last checked four days earlier. There is no endpoint that forces a price check. Product pages, product cards and `[product]` shortcodes show the stored price, so they follow this job.
- **Homepage rows.** The `products` block has four modes: `latest`, `trending`, `special_offers` and `custom`. `trending` (section 196) and `special_offers` (section 25) fill themselves, shop-wide; no mode filters by category, so an advent-only deals row stays `custom`.
- **Dates.** Only the `offer-box` block has `show_from` and `show_until`. Other sections, pages, the top bar text and the homepage order have no schedule.
- **Not automatic:** the computed tables in the deal pages (`spec_pages.py refresh`) and in articles (`article_prices.py`), and every seasonal change to the homepage. These need our own run.

## Night batch of Nov. 21, 2026 (from the day's reports)

What the reports showed: 173 ChatGPT visits that day (140 the day before), 83 retailer clicks, two thirds of the week's clicks on advent calendars, a median clicked price of 21 dollars. Search Console (Nov. 12 to 18) had product pages at positions 10 to 12 and the advent hub at position 30.

- **Three advent subcategories** opened under Advent Calendars (65): Stationery (137), Book Lover (138), Candle (139). 21 live products moved in from the general category (their page text links the category, so the link was rewritten with the move). `categories/fill` returned mostly books for "Stationery Advent Calendars"; a Sonnet agent found 89 ASINs on amazon.com instead, 54 imported. 74 new pages went live (`.cache/shop/adv2/`).
- **Fill of 12 categories that get clicks** (fillable, food, crystal, sock, tool and craft advent calendars, family and disc-bound planners, pocket calendars, digital wall calendars, day clocks, sunrise clocks): 292 new, 216 with a full listing, 188 passed, 185 live (`.cache/shop/night/`). Pruned by the editor: a witchcraft set and two Halloween sock calendars.
- **Homepage:** the advent row is now "Most Searched Advent Calendars This Week" (section 192, picked from Search Console and click data; refresh by hand), a row of digital calendars and clocks (216) and a second guides block (217). Category pages of the searched products carry a "Most searched here this week" line (`p.fc-most-searched` in `content_top`).
- **Advent hub:** a table of every kind with its count and lowest, typical and highest price (`div.fc-kind-table` at the top of `content_bottom`; built from the product index, dated; rebuild it when the deal tables are refreshed).
- **36 articles** (ids 189 to 224): ten month pages for March to December 2027 (`type: dates`, dates from `.cache/shop/months/facts.py`, each with seven products of a different kind), 14 clock and digital calendar guides, 8 advent guides, 4 planner and notebook guides, 2 reviews of products with a published score. Not written, because too few products fit: dream journals (4), projection alarm clocks (2), silent wall clocks (2), analog alarm clocks (one maker), Hatch alternatives (no Hatch product). Written but not published: advent calendars for couples (listings without a stated day count, one e-book price).
- **How the night batch was run.** Writers did research, facts and draft themselves from one product index (`.cache/shop/night/index.py` builds `index.json` from the audit file and the day's apply logs; brief `.cache/shop/night/WRITER.md`). The review step is `.cache/shop/night/verify.py`: every dollar figure in a draft is a catalog price or a computed value whose divisor is a number in the listing, the shortcodes equal the product list, no first-hand or health wording.
- **Lessons.** `article_check.py` reads `.cache/shop/audit/products-now.json`; products added the same day are missing from it and every draft that uses them fails ("not in the catalog"). Merge the day's `products.json` files into it, or run `fetchall.py`, before the writers start. Take only USD offers into an index (seven products have a EUR offer first). A full `article_prices.py` run takes over ten minutes and uses the whole rate limit: pass slugs.
- `best-calendar-year-planners` had five stale prices; the table was corrected in place and recorded (`article_prices.py --record`).
- Refresh the price tables of ids 189 to 224 by Dec. 21.
- **Clock brand pages (Nov. 21, 2026, night).** 34 makers with three or more live clocks, timers or digital calendars got a brand page (Skylight, Cozyla, Dragon Touch, Time Timer, La Crosse Technology, Sharp, Lumie, American Lifetime and 26 more): `.cache/shop/night/clockbrands.py`, the advent brand builder with a table of display size and power. Their `/brands/<slug>` redirects were deleted as each page opened.
- **Deal refresh of Nov. 22, 2026.** `fetchall.py` saved the whole catalog file after every product, so a run over 3,700 products slowed to hours; it now saves every 25 products and once at the end (about 70 minutes). After the refresh: `spec_pages.py refresh`, fix the prose of any page it reports as STALE PROSE (counts in `shop/data/spec-pages.json`), set homepage section 215 to the first eight `card_ids` of the advent deal page, rebuild the advent kind table, clear the cache once. Also check `GET store/warnings`: it names homepage products that were switched off, and the rows "Advent Calendars From Brands You Know" (194) and "2027 Planners" (22) lose out-of-stock picks during the season.
- **Menu and seasonal offer box (Nov. 22, 2026).** The header menu is the category tree in `sort_order`, and the footer lists the first six top-level categories; neither takes custom links (pages only have `in_footer_menu`). Advent Calendars (65) is now a top-level category with `sort_order` 0, so it leads the menu with its kinds under it, and Advent Activity Books and Journals (66) sits under it; Clocks and Digital Calendars (128) has `sort_order` 2 and enters the footer. Before that the season's main category sat two levels down under "Holiday Cards and Gift Wrap". After the season give 65 a later `sort_order` (for example 20); it can stay top-level.
- Two offer boxes on the homepage switch by date on their own: section 218 "Black Friday Advent Calendar Deals" has `show_until` 2026-11-30, section 7 "Free Printable Calendars" has `show_from` 2026-12-01. Remove 218 after it hides. The three Black Friday pages (62, 19, 21) are in the footer menu (`in_footer_menu`); turn that off after Nov. 30.
- The platform's own to-do list is `GET recommendations` and `GET store/warnings`. Internal link suggestions, the visitor search report and AI review drafts are admin-only. Never bulk-approve the AI review drafts: ratings follow `ratings/METHODS.md` and Jessica Hartwell's approval.
- **Is the shop in Bing's index? (Nov. 23, 2026).** Read `docs/desk/bing-shop.md`: the daily Search Console workflow (`scripts/news-bing.mjs`, `BING_API` secret) now also reads the shop's verified site and writes the pages in Bing's index, the crawl results, clicks, pages and queries. Do not check from outside with `site:` queries: Bing answers them with a challenge and DuckDuckGo blocks repeated queries, and neither gives a count. What can be checked without the report: every live product and article is in the sitemap, pages carry a self canonical and no noindex, OpenAI's and Bing's crawlers get 200, and `GET store/indexnow` shows the platform's daily submissions.
- **Bing holds a tenth of the shop (Nov. 24, 2026).** The first `docs/desk/bing-shop.md` showed 475 pages in Bing's index against 4,642 in the sitemap, with 58 to 130 pages crawled a day; ChatGPT had sent visitors to 457 distinct pages by then, so it uses nearly everything Bing holds and nothing else. IndexNow only announces a page. `scripts/shop-bing-submit.mjs` now runs in the daily Search Console workflow: it reads the sitemap, takes Bing's URL submission quota for the day (`GetUrlSubmissionQuota`) and submits pages not yet sent with `SubmitUrlbatch`, categories, tags and guides first, then products newest first; the record is `docs/desk/bing-shop-submitted.json` (day per path, a page comes round again after 45 days). Read "In index" in `bing-shop.md` each week. First real run, Nov. 25, 2026: the quota is 100 submissions a day and about 600 a month, so the API is a small lever beside Bing's own crawl (58 to 154 pages a day); `shop/data/bing-priority.txt` lists the paths to send first (new listing pages, tag pages, then the newest batch's products, dearest first). By Nov. 25 ChatGPT had sent visitors to 686 distinct pages while Bing reported 493 in its index, so the index count lags or is not ChatGPT's only source: treat it as a signal, not a ceiling.

### Admin settings changed on Nov. 23, 2026 (not in the API; set in the admin panel)
- **Listing pages** (Settings > Listing Pages): category, brand and tag pages 60 products (was 12), All Products 24, article lists 60 (was 24). Pagination is script-driven: `?page=2` returns page one, so a crawler only sees the first page of a category. At 12 a page, 88 of the 100 beauty advent calendars had no link from their category.
- **Products** (Settings > Products): Automatic AI Content, Automatic AI Product Titles, Automatic AI Reviews and Keep Fresh are off. The platform wrote AI text, a title and a review draft for every imported product (about 3,570 AI chips each) that our own writers then replaced; 2.1 of the month's 4.5 million chips went there. Publish New Products Immediately stays off.
- **Articles** (Settings > Articles): the table of contents is on; the automatic refresh of the modified date (every 90 days, without a content change) is off.
- **Design Options:** subcategories in the menu 30 (was 10, Advent Calendars has 26), categories in the footer 8 (was 6).
- **Never turn on "Curated products only"** (Traffic > Search Engines): it would noindex the 3,420 products without an owner verdict, and those pages bring the ChatGPT visits.
- Left as the owner decided: "Show site reviews" (the generated star scores, 4.1 to 4.99 with 7 to 232 reviews, shown on product pages; not sent to Google).
- Read-only finds: Analytics > Searches holds the site search terms (almost unused: "planner" 15 times); Analytics > Commissions only links to Amazon; the store niche text ("Planners and journaling") narrows what `categories/fill` returns.

## ChatGPT as the growth channel: baseline and checkpoints (started Nov. 23, 2026)

The owner's goal: understand what makes ChatGPT send visitors to a page well enough to repeat it on purpose, and grow the shop on it. This section is the log; add to it at each checkpoint instead of starting a new note. Measure with `python3 shop/tools/chatgpt_landings.py` (pages and families, from Clarity) and `python3 shop/tools/ai_traffic.py` (visits and retailer clicks by day).

**Baseline on Nov. 23, 2026**
- ChatGPT visits per day: 5 (Nov. 16), 140 (Nov. 20), 218 (Nov. 21), 328 (Nov. 22). Retailer clicks: 53, 105, 166 on Nov. 20 to 22; 32% of ChatGPT visits click. Search engines: about 40 visits a day.
- 1,036 landing sessions on 457 pages in 12 days: 75% product pages, the top page 30 sessions. No star page; hundreds of pages bring a few each.
- By family, sessions per product: advent calendars 0.54 (20% of 1,080 products visited), planners 0.15, calendars 0.09, journals and supplies 0.05, clocks and digital calendars 0.01 (two days old).
- A new product gets its first visit 2 to 6 days after it goes live.
- Among 909 advent products of the same age, the share with a visit: in a guide 34% against 16%; "2026" in the title 29% against 14%; 5 or more listing bullets 24% against 11%; 15% or more below list 28% against 20%; brand name in the title makes no difference (20% against 24%). Title words that do well name a use or a person (gifts, girls, beauty, fillable, jewelry, craft, journal); words of crowded kinds do badly (socks, building, princess, paper, tea). These are correlations from 12 days.
- From outside research (`.cache/shop/report/chatgpt-research.md`): ChatGPT search takes sources from third-party search providers, Bing confirmed; cited pages overlap little with Google's top ten; no evidence that llms.txt or hidden text helps; risks are checkout inside ChatGPT (Amazon is not a partner), ads and sudden changes in source selection.

**Changes made on Nov. 22 to 23, each a test of one idea**
1. Year added to 66 titles whose listing states it (idea: the year in the title doubles the visit rate).
2. A "Compared in" link to its guide on 1,037 product pages (idea: guide membership matters).
3. Category, brand and tag pages show 60 products instead of 12 (idea: more products linked from a crawlable page).
4. Eleven advent tag pages by days, audience and fill-your-own (idea: pages named with the use and audience words).
5. Three new families of the same shape as advent, 100 to 200 products each: Christmas gifts and kits, elf kits and Christmas Eve boxes, themed 2027 wall calendars (idea: the pattern is seasonal, giftable, little-covered products, and it transfers).

**Checkpoints**
- **Nov. 28:** five days after the changes. Compare sessions per product for the new families with advent's 0.54; check whether the 66 retitled products and the tag pages got visits; read `docs/desk/bing-shop.md` for the number of shop pages in Bing's index (pull request 887).
- **Dec. 5:** the floor after advent demand ends on Dec. 1. Which families hold the visits.
- **Dec. 20:** end of Christmas ordering. Decide which Christmas families to keep for next year and write the season notes.
- **Jan. 15, 2027:** calendars and planners after New Year. Decide the next families (Valentine's Day, Easter, back to school) from what transferred.
- At each checkpoint ask the owner for the Amazon Associates orders report: clicks are measured here, sales are not.

**Test families as published (Nov. 23, 2026).** Themed 2027 calendars: 190 products in six categories under Calendars (dog 144, cat 145, nature and national park 146, art 147, funny 148, car and truck 149). Christmas: 253 products, of them 84 in Stocking Stuffers (140), 72 in Christmas Craft Kits (141), 65 in Elf Kits (142), 17 in Christmas Eve Boxes (143) and 15 moved by the writers to craft advent calendars, stickers, journal gift sets and toy advent calendars; all four sit under Holiday Cards and Gift Wrap (64). Of 300 Christmas listings sent to writers, 44 were rejected (plain socks and other clothing, candy sold alone, a pocket knife, near-copies, one kit dated 2025) and four more were dropped in review (three elf doll outfits, one adult-humor gag gift). Category pages live at `/categories/<slug>` and products at `/products/<slug>`; the short paths only redirect, so links in category texts use the full path. The six hidden `test-*` categories (150 to 155) are leftovers of the niche test and stay hidden. Work files: `.cache/shop/xmas/`.

**Advent kinds people search for (Nov. 24 to 25, 2026).** Google's suggestions for "advent calendar" (alphabet expansion, 678 phrases) were reduced to about 110 kinds and counted against the live catalog; 50 kinds had fewer than ten products or none. Fifty hidden categories titled by kind were filled from Amazon (1,282 candidates), 766 passed the stock, bullet, countdown and duplicate filters, and 668 are live after the writers rejected 97 (near-copies, 2025 listings, sets with no numbered days, adult "couples" calendars, underwear) and one was pruned. Sixteen kinds had enough products to open under Advent Calendars (65): golf 156, squishy 157, Hanukkah 159, dinosaur 163, slime 164, horse 181, unicorn 182, vending machine 184, rubber duck 185, highland cow 188, nail polish 189, sewing and quilting 190, fishing 193, fitness 194, dice 196, Halloween 204. The other 236 products went to existing kinds (character 73, toy 33, building block 26). Kinds not opened because the fill returned too few or the wrong goods: licensed characters (Pokemon, Paw Patrol, Mario, Roblox, Bluey, Star Wars, Disney each under five), "Lindt" (one Lindt among 13 chocolate calendars), "small pet" (all dog and cat), "monster truck" (five among cars); their 34 hidden categories stay hidden. Amazon's category report for Nov. 17 to 23 backs the choice of toys: Toys and Games had the most orders per click. Work files: `.cache/shop/gap/` (`suggest.json`, `coverage.json`, `fetch.py`, `TASK.md`).

**Christmas gift kinds (Nov. 25 to 26, 2026).** Source for the kinds: Google's Holiday 100 for 2026 (its own example links are sentences of the form kind, recipient, one attribute, the shape of our product titles), the NRF holiday survey (toys 29% of shoppers, top toys LEGO, Hot Wheels, Barbie) and Adobe's expected sellers. A new top-level category Christmas Gifts (206) holds 18 kinds opened from 24 filled: wooden train sets 207, kids roller skates 208, piano mats 209, spelling and alphabet toys 210, Hot Wheels track sets 212, plush 214, Pokemon trading card tins 216, KPop Demon Hunters toys 217, Beyblade X 218, perfume gift sets 219, cologne gift sets 220, Pilates sets 223, pickleball sets 224, sound machines 225, Christmas mugs 226, throw blankets 227, gift sets for women 228, teacher gifts 230; the four earlier Christmas kinds (140 to 143) moved under it. 948 candidates, 759 after filters, 677 passed the writers, 584 live. Held on purpose and still hidden: LED face masks and facial massage tools (88 drafts; their listings are skin and health promises throughout, against the no-health-outcome rule), and kinds with too few products (LEGO 1, Barbie 0, gift sets for men 4). The platform's fill cannot find named brands; `shop/tools/amazon_creators.py` (Amazon Creators API, credentials in `.cache/shop/amazon-creators.txt`) is for that, and returned AssociateNotEligible on Nov. 26, the normal state for up to 48 hours after a credential is made. Still AssociateNotEligible on Nov. 27 at 09:29 UTC. Open since Nov. 27 at 20:54 UTC at the latest: a search returned listings with ASINs. Every operation, filter, field and license rule is in `shop/AMAZON-CREATORS-API.md`; the client `tools/amazon_creators.py` now covers search with filters, item lookup, variations, category nodes and refinements. Work files: `.cache/shop/gifts/`.

**Amazon Associates account (Nov. 26, 2026).** Approved on Nov. 26. Figures from the owner go in `.cache/shop/report/amazon-associates.md`, never here. Global earning is on for ten countries; the Canada tax form was incomplete. Creator Connections pays 10 to 20% on some advent calendars, but 740 of 741 such campaigns were fully claimed and each needs a content link uploaded, so it is left alone; look again weekly for open campaigns on products we list. About three quarters of ordered items are not the linked product, so the page's job is to move a shopper to Amazon.

**Amazon storefront, parked (Nov. 26, 2026).** The owner opened an Amazon Storefront, https://www.amazon.com/shop/freshcalendar (name, bio and logo set; a web address in the bio is refused). It is empty. Four idea lists are prepared with ASINs in `.cache/shop/report/storefront-lists.md` (24-day advent calendars for kids, fill-your-own advent calendars, stocking stuffers under $20, 2027 planners); the owner adds them by hand, since amazon.com shows a human check to automated use and we do not work past it. Also parked for the owner: Canada tax form, two tracking IDs (`fcshop-20`, `fcnews-20`), the decision on the 88 held LED mask and facial tool drafts, and a read of Amazon's rules on fixed price tables in guides and on the platform's review stars.

**OpenAI crawls the shop itself (read in Cloudflare AI Crawl Control, Nov. 26, 2026; zone freshcalendars.com, last 7 days).** OAI-SearchBot made 79.3k requests (49.5k on the shop host, up 122% on the week before, 99 failed); ChatGPT-User, the fetch made while a person is asking, made 7.5k (about 1,000 a day, 7 failed); GPTBot 7.5k with half failing; BingBot 63.8k. So ChatGPT does not wait for Bing's index: its own search crawler reads product pages, including ones published the day before, and the Bing index count is one signal among several. OAI-SearchBot requested no path containing `llms` in the week, so the platform's `/llms.txt` (categories, tags, the 500 most recently updated products, 101 guides, 62 pages) and `/llms-full.txt` are not what brings it; the homepage is its most crawled shop page (1,061 requests), which makes the homepage and the menu the discovery hubs. Most of its shop requests are `/cdn-cgi/speculation` and `/favicon.ico` (about 21k each), which look like page loads and source icons, not content reads. To read it again: Cloudflare dashboard, the zone, AI Crawl Control, Metrics, filter by crawler and path.

**Homepage as the discovery hub (Nov. 26, 2026).** Because OpenAI's search crawler reads the homepage about 150 times a day, three rows were added: section 219 "New This Week: Advent Calendars by Hobby" (eight products of the Nov. 25 batch that had ChatGPT visits, one per kind), 220 "New Kinds: Fishing, Golf, Slime and More" (categories 193, 156, 157, 163, 164, 196, 185, 188) and 221 "Christmas Gifts by Kind" (207, 208, 218, 216, 212, 220, 226, 140). After each new batch put its products in 219 and its kinds in 220. The homepage subtitle now reads "More than 1,600 advent calendars in 40 kinds".

**Same-day instrument and the freshness test (Nov. 26, 2026).** Cloudflare AI Crawl Control lists, per path, the requests of ChatGPT-User (the fetch made while a person asks) and OAI-SearchBot, so a change can be read the next day instead of after a week of Clarity. Baseline for product pages, 7 days to Nov. 26: ChatGPT-User 2,338 fetches over 1,561 products (1,167 of them fetched once): advent 1,312, planners 322, journals and notebooks 273, clocks 145, 2027 calendars 109, Christmas kits 67, the gift kinds published that day 22. Test: 300 advent products from before Nov. 22, split at random (`.cache/shop/report/freshness-test.json`, script `freshness_test.py` beside it). Treatment, applied Nov. 26 about 18:05 UTC: today's listing read again and, when unchanged since Nov. 22 (145 of 150), the spec table's source line now ends ", and checked again Nov. 26, 2026."; the save moved the sitemap date and sent IndexNow. Control: 150 untouched. Readout from Nov. 27: in Cloudflare filter ChatGPT-User and OAI-SearchBot on `/products/`, page through the table and count requests for the two slug lists. If the treated group is clearly ahead, build a regular re-check loop for the catalog; if not, drop the idea. The Black Friday price refresh was stopped that evening on the owner's word (the deal pages had 16 sessions in ten days); `products-now.json` was restored from the Nov. 22 snapshot, so run `fetchall.py` before anything that needs current prices.

**What AI assistants search for, and what ChatGPT opens (Nov. 26, 2026).** There is no query log for ChatGPT. Three proxies: (1) Clarity, AI Visibility, Citation: the "grounding queries" for which Microsoft Copilot and partners cited our pages, 1,336 queries and 356 cited pages in 7 days, all of them on the main site and none on the shop. The queries are short keyword strings of the shape thing, year, facet: "lego advent calendar 2026 price" (51 citations, 77% share for our news story titled with prices and what's inside), "advent calendar 2026 dates" (64), "cool advent calendars for kids" (8), "verizon black friday deals 2026". (2) Cloudflare, ChatGPT-User by path: of its top paths in 7 days, 3,567 requests went to /news/ stories (Black Friday deals and store hours lead), 1,027 to shop product pages, 302 to the shop homepage, and only 50 to shop categories and 46 to shop guides. ChatGPT reads product pages and news stories; it hardly opens our category and guide pages. (3) Clarity landings with `utm_source=chatgpt.com`. Reading: the product page is the unit that wins, its title and meta title should carry kind, year and the facet people ask about (price, days, what is inside, who it is for), and the news site is a second door ChatGPT already uses about 500 times a day.

**Search-title test and the news cards (Nov. 26, 2026).** Second test, read out the same way as the freshness test: 300 advent products whose listing states 2026, outside the freshness groups, split at random (`.cache/shop/report/title-test.json`, script `title_test.py` with `run` and `undo`). Treatment, applied about 19:40 UTC: `meta_title` in the shape assistants search for, "<name> 2026: Price, What's Inside" (150 products; the H1 and the text are unchanged, and the page shows both the price and the contents). Control: 150 untouched. On the news site the shop card (`apps/news/src/lib/shop.ts`, 26 stories) pointed at guides, quoted the old counts and ended on Dec. 2; it now points at category pages, quotes 1,600 calendars in 40 kinds, and each campaign can name the next one in `then`: advent cards hand over to `christmas-gifts` on Dec. 3 and that one to `planners-2027` after Dec. 24. The card's links are sponsored and nofollow by the site's rule, so it moves readers, not crawlers.

### Why ChatGPT links us: we stand in for Amazon (research of Nov. 27, 2026)

Working explanation, from OpenAI's own pages, press reports and one live question. Treat it as the model to test, not a settled fact.

- **Amazon shuts ChatGPT out.** Amazon's robots.txt has barred `ChatGPT-User` and `OAI-SearchBot` since November 2025 (Modern Retail, Digiday, eMarketer). ChatGPT cannot read an Amazon listing, its price or its stock.
- **ChatGPT builds shopping answers from pages it can read.** OpenAI's help page "Shopping with ChatGPT Search" says products come from "structured metadata from first-party and third-party providers (e.g., price, product description)", and merchants are ranked on availability, price, quality and whether they are the maker or primary seller.
- **Our product pages are readable merchant-shaped pages.** Each has Product JSON-LD (name, brand, mpn, AggregateOffer with price, USD, InStock) and `og:price`. For a product sold only on Amazon, ours is often the only page ChatGPT can read that carries the price.
- **Live check (Nov. 27, temporary chat):** "Where can I buy a fillable advent calendar with 24 empty boxes... US stores only" returned five buy links, all to shop.freshcalendars.com, each with a price and a "Shop ..." button. The same question without a country, asked from Qatar, returned Ubuy Qatar, a reseller of Amazon listings: the same stand-in role in another country.
- **What it predicts.** We win where the product is an Amazon-native brand no big retailer or maker site sells (KESOTE and the like). We lose where Target, Walmart, a Shopify store or the maker has a readable page or a feed: they are the "maker or primary seller". This is a sharper version of the pre-screen rule, and it is about who else sells the item, not about calendars.
- **Crawling.** `ChatGPT-User` fetches on a user's question and "is not used to determine whether content may appear in Search" (OpenAI bots page), so asking ChatGPT about our own pages does not index them and would spoil our fetch counts. `OAI-SearchBot` decides the index; OpenAI offers no sitemap submission, console or recrawl request. A log study of 9 sites (Arrivl, Aug. to Sept. 2026) found it returns to about 55% of pages at a median of 3 days and keeps a short list of pages it rechecks, mostly articles; a link from a page it already revisits is what puts a new page in front of it.
- **Product feed to ChatGPT (owner's decision, Dec. 24, 2026; before that we did not apply).** The shop is a verified business in ChatGPT Business Hub, and the platform's feed `https://shop.freshcalendars.com/feed/chatgpt-products.csv` was submitted there on Dec. 24 (US, USD, read daily; platform guide 825). It held 8,754 products, each with a brand, a picture and a price. Import results are in Business Hub > Products > Feeds (Upload history, Issues). To take products or categories out: Traffic > RSS Feeds in the shop admin. Read the effect on Jan. 7, 2027 with `ai_traffic.py`, against 799 AI visits in Dec. 17-23.
- **The risk.** Amazon said talks with third-party shopping tools continue. If Amazon opens to ChatGPT or gives it a feed, this advantage ends. Keep the Associates income from one channel in mind and keep building the search and article side.

- **Putting "Amazon" in our titles would not help (checked Nov. 27).** Asked "best fillable advent calendars on Amazon... links to buy" from a US temporary chat: all six links went to amazon.com search pages ("Buy on Amazon"), none to us. A shopper who names Amazon is sent to Amazon; we win the shopper who names no store. Our product pages already say Amazon about 12 times in the body ("$13.99 at Amazon", "See it at Amazon"); the title, meta description and JSON-LD do not, and stay that way.

- **Ten-question scan (Nov. 27, US temporary chats, "Where can I buy a ...? Show me a few to buy, with links", no store named).** One run each, so read it as a direction.

  | Question | Buy links went to |
  |---|---|
  | magnetic chore chart for kids (ours since this morning) | Target 2, Etsy 2, Melissa & Doug 1, **us 1** |
  | wooden countdown blocks (ours since this morning) | Etsy 4, eBay 1, **us 1** |
  | Ramadan countdown calendar for kids (ours since this morning) | Etsy 4, Michaels 1, a maker site 1 |
  | clear acrylic dry erase fridge calendar | Walmart 3, Wayfair 1 |
  | day clock for an elderly parent (general) | Walmart 4 |
  | day clock, 12 inch or larger, medication alarms, remote, under $80 | **us 2**, ibspot.com 1 (another Amazon reseller) |
  | undated daily planner with hourly blocks | Amazon search 4, Clever Fox 1 |
  | cable management box | Best Buy 2, a maker site 2 |
  | bamboo drawer organizer | Home Depot 4, a maker site 1 |
  | baby monthly milestone blocks | Etsy 3, Target 2 |

  What it shows: (1) a general question goes to Walmart, Target, Etsy, Home Depot or Best Buy, whose marketplaces carry the same Amazon-native brands on pages ChatGPT can read; "only on Amazon" is rarer than assumed. (2) The same kind asked with sizes, features and a price cap went to us: the big stores' pages do not answer the details and our spec tables do. This fits the Clarity data, 937 landing pages at about two sessions each: we win the long tail of detailed questions, not the head. (3) Two of the kinds opened this morning already earned a link within hours. (4) Kinds far from the shop (cables, kitchen, baby) gave us nothing to stand on; they stay closed.

Next moves this suggests: (1) pick new kinds by "Amazon-native brands, no big-retailer page", in any subject, and test one such kind far from calendars; (2) link every new product from an article or category the bot already revisits; (3) keep price and stock current, since ChatGPT prints our price; (4) write every product page so it answers a detailed question: sizes, counts, features and price in the title, the first lines and the spec table.

### Evergreen kinds test: does it work outside advent calendars? (started Nov. 27, 2026)

**What the reports said before choosing.** ChatGPT-User fetches of product pages in 24 hours to Nov. 27, about 08:00 UTC (Cloudflare, 371 requests), per live product: advent calendars 0.13 (1,712 products), daily planners 0.17, digital wall calendars 0.14, day clocks 0.12, boxed Christmas cards 0.26. The 18 Christmas gift kinds of Nov. 25 to 26 (584 products: train sets, roller skates, cologne sets, pickleball, throw blankets and the rest) got **zero** in their first one to two days, while the hobby advent kinds opened the same week were fetched within two days. Working reading: the reach is not "any Amazon product"; it follows what the shop is known for (calendars, countdowns, planning, time), and inside that it follows who else sells the kind.

**Pre-screen in ChatGPT (temporary chat, US, "search the web and include links", one answer each).** Who gets the printed links today:

| Question | Links today | Call |
|---|---|---|
| magnetic chore chart for three kids | amazon.com 3, one maker | open: Amazon-only makers |
| Ramadan countdown calendar for kids | four small sites, no retailer | open: no strong source |
| visual schedule or routine chart, age 4 | apps and advice pages, no product | open, but ChatGPT read it as advice |
| countdown blocks for a vacation or retirement | etsy.com 2, one maker (2) | hard: Etsy holds it |
| classroom calendar pocket chart | learningresources, lakeshorelearning, reallygoodstuff | hard: makers sell direct |
| family birthday board | etsy.com 5 | not opened |
| baby first-year calendar | babylist, etsy, one maker | not opened |

**Opened, about 09:25 UTC** (categories 232 to 236; fills by product-kind title, 372 fetched, 331 to six Sonnet writers, 250 passed, 248 live; work files `.cache/shop/evergreen/`, groups in `state.json`):

| Category | Live products | Prediction from the pre-screen |
|---|---|---|
| `/categories/chore-charts-for-kids` (232, under Calendars) | 25 | wins links |
| `/categories/kids-routine-and-reward-charts` (233, under Calendars) | 69 | wins if ChatGPT answers with products at all |
| `/categories/ramadan-countdown-calendars` (234, under Advent Calendars) | 35 | wins; demand should rise in January (reusable items only, no year in titles; calendars printed for 2026 were rejected) |
| `/categories/countdown-blocks` (235, under Calendars) | 73 | loses to Etsy |
| `/categories/classroom-calendar-pocket-charts` (236, under Calendars) | 46 | loses to makers |

Two kinds are in on purpose as predicted losses: if the pre-screen predicts the result, one question in ChatGPT can choose every future kind before any page is written. Controls already live: the 18 gift kinds (outside the shop's subject).

**Discovery split inside the same test.** Every product is linked from its category page; a random half per category (122 products) was also sent to IndexNow with the five category URLs, the other half (126) was not. None of the five kinds is on the homepage. If OAI-SearchBot reads the IndexNow half sooner, the ping is the path; if both halves are read alike, the internal link is.

**Readout, Nov. 29 and Dec. 4:** (1) Cloudflare, ChatGPT-User and OAI-SearchBot on the 248 slugs, per category and per discovery group; (2) the five pre-screen questions again, links to us counted; (3) Clarity sessions from ChatGPT per category. Pass mark, from the line below: a kind that reaches half of advent's fetches per product (about 0.07 a day) within a week. Decide: kinds that pass get more products and a guide; if the predicted winners pass and the predicted losers fail, make the pre-screen the first step of every new kind (add it to Routines).

**What would count as having solved it:** a new family reaches at least half of advent's sessions per product within a week of going live, twice in a row, outside the Christmas season. Until then the working answer is "seasonal gift kinds with full listings, indexed by Bing", not a rule.

**First read, Nov. 27 at 20:10 UTC (about 10.7 hours after the start; Cloudflare, last 24 hours).**

- OAI-SearchBot has read 98 of the 248 products (40%), one request each. These are 98 of its 341 product requests on the whole shop in the window.
- Discovery split: IndexNow group 47 of 122 (39%), link-only group 51 of 126 (40%). No difference so far: the bot finds new products through the category links alone, and IndexNow adds nothing for it.
- By kind (read / live): routine and reward charts 31/69, countdown blocks 34/73, Ramadan calendars 15/35, pocket charts 12/46, chore charts 6/25.
- ChatGPT-User has fetched 3 products once each, all countdown blocks (wooden "days until" blocks and two acrylic countdown signs). That is too few and too early to set against the 0.07 pass mark.
- ChatGPT printed a link to us for chore charts and for countdown blocks in the ten-question scan above, hours after the start.
- Whole shop, same window: ChatGPT-User made 454 product requests on 410 pages (371 on 346 pages in the read of this morning).
- Clarity, Nov. 27 read at about 20:25 UTC (dashboard, date Today, URL regex on the new kinds' slug words): 3 sessions touched the new pages, 2 on Mobile Safari and 1 on Chrome, one of them from Google and none marked as coming from ChatGPT. Pages seen: four of the five new category pages once each and one new product (the Pigpotparty acrylic chore chart). The Chrome session may be our own live check. So no ChatGPT visitor yet on day one. Hashes of the pages read are in `.cache/shop/evergreen/read-2026-11-27.json`.

**Traffic read, Nov. 27 at 22:10 UTC.** Clarity, Nov. 27 whole day: 550 shop sessions (517 users), 363 of them from ChatGPT (344 users), Google 83. Cloudflare, last 24 hours: ChatGPT-User made 485 requests on 429 product pages (454 on 410 two hours earlier); of the 248 evergreen products still the same 3, of the 123 API products none yet (two hours old). To filter by crawler in Cloudflare, pick it in the dropdown; a typed `crawler=` URL parameter is dropped on load and the table then counts every bot.

**Why the 2027 calendars get little from ChatGPT (checked Nov. 28, three US questions).** Landings over ten days: advent calendars 0.78 sessions a product, wall, desk and pocket calendars 0.16 (266 products, 42 sessions). "Where can I buy a 2027 wall calendar" went to Calendars.com 2, Walmart 1 and two publishers' own stores. The detailed version (large grid, 15 by 12 inches or more, spiral, hook, under $15) went to Blue Sky's own site 2, Walmart 1, Staples 1, none to us, so detail does not rescue this kind. A golden retriever wall calendar plus a 22 by 17 inch desk pad gave ten links: Calendars.com 2, us 2, Walmart, Office Depot, Target, QVC and two publishers one each. Reading: dated calendars are made by known publishers (Blue Sky, AT-A-GLANCE, Willow Creek, TF Publishing) who sell on their own readable sites and through Calendars.com, Walmart, Staples, Target and Office Depot, so the "maker or primary seller" exists and outranks a page that links to Amazon. Advent calendars from Amazon-native brands have no such seller. Calendars are also earlier in their season than advent in late November. Where we can still win: calendar kinds whose makers are Amazon-native (the two links we got), and the questions our free printables answer.

**Advent coverage check (Nov. 28, 2026; `.cache/shop/advgap/scan.py`).** For 80 kinds, one Creators API search each ("<kind> advent calendar", first page): of 674 in-stock results that are advent or countdown products, the shop already holds 558 (83%); 116 are missing, 41 of them with a live deal. The shop has 2,054 products in 40 enabled advent categories. Thin kinds, missing out of the first page: bath bomb 8 of 9, countdown train 7 of 10, yarn and crochet 6 of 9, guitar and music 6 of 10, essential and fragrance oil 5 of 5, perfume 5 of 9, puzzle 5 of 10, diamond painting 5 of 9, cat 4 of 7, nativity 4 of 10, fabric pocket 4 of 7. Full in 21 kinds (coffee, candle, socks, crystal, LEGO, Funko, Barbie, Bluey, Disney, Harry Potter, Star Wars, Minecraft, book, slime, fidget, dinosaur, unicorn, fishing, golf, stationery, women). The list of the 116 is `.cache/shop/advgap/missing.json`. **Filled the same day:** 113 sent to `products/import-links` (3 dated 2025 dropped first), 109 arrived, 104 had a full listing, 99 are live and 5 were rejected by the writers (three near-copies, one adult-themed box, one bourbon smoker kit). By category: beauty 26, toy 10, nativity 7, puzzle-and-game 7, tool-and-hobby 7, sewing-and-quilting 5, character 4, craft-and-science 4, fabric 4, pet 4, chocolate-and-candy 3, food 3, jewelry 3, toy-car 3, tea-and-coffee 2, building-block 2, wooden 2, fillable 1, horse 1, nail-polish 1. Folder `.cache/shop/adv3/`; all 99 URLs sent to IndexNow. Known-ASIN set comes from the cache files (8,225 of 8,852 products), so a few "missing" may be in the shop; the import reports duplicates.

### Pages with no traffic: merge, remove or noindex? (scan of Nov. 28, 2026)

Question from the owner: decide what to do with pages that get no visits, so the shop grows in search without dead weight. Data joined in `.cache/shop/prune/` (`rows.json`: id, slug, family, age in days, visits, retailer clicks).

- **The shop is three weeks old.** The oldest live product was created 21 days ago and 3,700 of 5,881 are 14 days old or younger. Share of advent products with a visit by age: 26% at 4 to 7 days, 58% at 8 to 14, 70% at 15 to 21. Most "no traffic" is "not found yet".
- **Google is not rejecting pages.** Search Console, Page indexing filtered by the shop sitemap: 2,110 indexed, 1,727 "Discovered, currently not indexed", 9 "Crawled, currently not indexed", 3 not found. The quality signal (crawled and refused) is 9 pages; the rest wait for a crawl. Google read 5,959 URLs from the sitemap on Nov. 27. Last 28 days for the shop: 554 clicks, 61.5K impressions, about 70 clicks a day at the end; at least 1,000 product pages had an impression (the table stops at 1,000).
- **Bing is the narrow door:** 528 pages in its index against 6,436 in the sitemap, 58 to 154 crawled a day.
- **Visits are concentrated:** the top 1,000 products hold 91% of the 3,440 product visits on record and 2,000 hold all of them. Retailer clicks: 1,567.
- **One weak group stands out:** 32 categories of supplies and niche planners (stickers, washi tape, stamps, highlighters, pens, pencils, stencils, sticky notes, notebooks, logbooks, guided, gratitude and prayer journals, teacher, academic, budget, business, meal and wedding planners, card organizers, gift tags; list in `.cache/shop/prune/weak-categories.json`). 1,086 products, 18% of the catalog, with 131 visits (4%) and 31 clicks (2%); at 15 to 21 days old 85% or more of each category has no visit. Google impressions on product pages by slug word: advent 25,602, calendars 2,472, planners 1,282, journals and notebooks 996, supplies 541, clocks and timers 533.
- **What the platform can do:** a hidden product answers 404 (there is no 410); `hide_from_search_engines` is a per-product noindex; `in_sitemap` takes a product out of the sitemap; `redirects` gives a 301. 146 live products have no stock. 385 live products created Nov. 9 to 11 are already out of the sitemap (cause not recorded; check before changing).

**Decision (owner agreed Nov. 28, 2026) and what was done the same day:** no mass removal and no mass noindex.

- **Products without stock.** `getItems` on the 146: 12 were back in stock and 8 had a date, kept. 126 were dead (no offer, or not returned). 126 were hidden with a 301 to their first category (85 at once, 41 after their articles were corrected) (`PATCH products/{id} {"enabled": false}`, then `POST redirects {"from": "/products/<slug>", "to": "/categories/<slug>"}`; the hidden URL answers 301, checked on eight). Check articles before hiding: a hidden product leaves an empty pick (list of the 41 that were in use: `.cache/shop/prune/oos-in-articles.json`). To restore one: enable it and `DELETE redirects/{id}`. Hidden ids: `.cache/shop/prune/hidden-ids.json`.
- **Articles cleaned the same day.** The 41 dead products sat in 41 guide articles (53 places). Eight Sonnet writers got each article's live body and a facts file with in-stock candidates of the same category (brief and checker: `.cache/shop/prune/art/TASK.md`, `check.py`; publisher: `apply.py`, which patches the content, the registry and the drafts). 45 places got a replacement written from the candidate's listing, with its row, computed figures, superlatives and drawings corrected; 8 had no fitting candidate and were removed, with the counts in the title and description corrected (academic planners 9, family planners 5, boxed cards 26, Funko 10, candles 8, cats 5). Then the 41 products were hidden with a 301 like the rest: 126 hidden in all. Lessons: the candidate list must be read for fit (a dog edition was offered for a cat article and taken out by hand); the article checker also reported products without a price in six other articles (5128, 4102, 4075, 4286, 4821, 4958), which is the next stock pass.
- **Second pass over every live article (same day).** All 1,150 products that live articles use were checked for a hidden product, a missing price or no stock, then against `getItems`: 25 suspects. Six were back on Amazon (in stock or with a date) but hidden in the shop with a redirect: reopened (306, 124, 909, 385, 1546, 5019; 306 sits in eight articles). Six were live and fine on Amazon. Thirteen were dead and sat in 13 articles, ten of them already hidden, so those articles had empty picks: replaced or removed the same way (`.cache/shop/prune/art2/`; removals changed the counts of academic planners 8, teacher planners 8, dotted journals under $15 8, journal gift sets 8, LEGO 2 sets and 6 alternatives). After this pass no live article uses a hidden product. **Before hiding any product, scan the live article bodies for its shortcode, not the registry.**
- **Homepage.** Two sold-out picks swapped for products in stock: row 192 (3322 for 4355) and row 194 (4984 for 3896).
- **The sitemap cannot be trimmed.** `in_sitemap` can be written but does not change the sitemap: the 385 products that carry `false` since Nov. 9 to 11 are all listed in it, and a product set to `false` was still listed after a cache clear (set back). The only switch that removes a page is `hide_from_search_engines`, which is the noindex we are not using yet.
- **Bing submissions follow the evidence instead.** `shop/data/bing-skip.txt` holds the 1,086 weak products and `scripts/shop-bing-submit.mjs` never sends them. `shop/data/bing-priority.txt` was rewritten: listing pages, the Nov. 28 clocks and timers, the rest of that family, planners and 2027 calendars, the Nov. 28 advent products, the other advent products; inside a group most retailer clicks first. Before this the next 100 submissions were the general gift products of Nov. 25 (roller skates, toy trains), which drew no ChatGPT visits.
- **No new products in the weak group.**
- **Rule from Dec. 20, 2026:** a product 30 days old or more with no visit, no retailer click and no Google impression gets `hide_from_search_engines`; one that stays that way for 60 more days is hidden with a 301 to its category. Merging applies only to true duplicates (same parent ASIN), with a 301. Rebuild `rows.json` from a fresh `fetchall.py`, `analytics/clicks` and the Search Console pages table before applying it.
- **After hiding products, run `more_links.py` again** (delete its log first): the sibling blocks still link the 126 hidden products, through the 301.

### Traffic read, Nov. 28 at 07:50 UTC

- Nov. 27 closed at 379 AI assistant visits, the highest day on record (327 on Nov. 22, 348 on Nov. 25); 171 of them clicked a retailer (45%, against 37% over all 2,636 visits on record). Search visits 98, also the highest day.
- Nov. 28 by 07:50 UTC: 137 AI visits, 61 clicks (45%). The US day has not started, so this is not comparable yet.
- By family (ChatGPT landing sessions on record): advent calendars 1,357 on 490 pages, planners 184, journals and supplies 108, clocks and digital calendars 68 on 37 pages, wall and desk calendars 42, themed 2027 calendars 4. Advent is 76% of sessions; it ends on Dec. 24.

### Sibling links on product pages (`tools/more_links.py`, started Nov. 28, 2026)

- The platform's "You might also like" row shows four products and has no setting for more: nothing in `settings/product`, `settings/store` or `store/texts`, and nothing in the admin panel (Settings > Products, Design > Global Options; the only related option is where the row's pictures link). A category page shows a crawler its first 60 products only, so a product past the 60th had almost no link pointing at it.
- `more_links.py` appends our own block to the product `content`: "More <category>" with links to the next eight products of the same category (a ring by id, so every product also receives eight links) and a link to the category. It is stored HTML between `<!--fc-more-->` markers, replaced on each run. Pilot: the 18 talking clocks, checked live. `all` mode needs a fresh `products-now.json`; run it again after products are added or hidden, or hidden products leave dead links.
- The categories list gives 100 a page at most, whatever `per_page` says: page until a short page (204 categories on Nov. 28).
- **Rolled out to every live product on Nov. 28, 2026:** `more_links.py all --apply` wrote the block to 5,881 products in 150 categories (5,881 answers of 200, about two hours at one write a second; the log in `.cache/shop/audit/more-links-log.json` lets a stopped run resume). Cache cleared after the run, not during it; six random live pages checked, each with eight links. Products added after this run have no block and are not linked from their siblings until the next run: delete the log file, refresh `products-now.json` with `fetchall.py`, then run `all --apply` again.
- **To read:** OAI-SearchBot fetches of products that sat past the 60th place of a large category (advent calendars, planners), before and after Nov. 28, in Cloudflare AI Crawl Control.

### First batch chosen with the Creators API: clocks, timers and digital calendars (live Nov. 28, 2026)

Why this kind: in the ten-question scan a general day clock question went to Walmart and the same question with a screen size, alarms, a remote and a price cap went to us. The API lets us pick products by those details and write the measured facts.

- **Found** with 17 `searchItems` queries (3 pages each, `minReviewsRating=4`), phrased as a shopper's detailed question ("digital calendar clock 12 inch remote control", "talking day clock for visually impaired", "large visual timer classroom magnetic"). 297 listings came back; 109 were already in the shop, 35 shared a parent ASIN with another result, 11 had no stock or price, 9 were dropped by hand (kitchen timers, a shower timer, two repeats). Scripts: `.cache/shop/api1/pull.py`, `groups.py`.
- **Imported** by ASIN with `POST products/import-links` (body `{"links": ["https://www.amazon.com/dp/<ASIN>", ...], "categories": [id]}`; the answer counts importing, duplicates and failed). 123 of 125 arrived; the import takes five to eight minutes for a hundred, so scan until the count stops rising twice.
- **Written** by six Sonnet writers from the listing plus one added line of Amazon product details (brand, model, measured dimensions, weight, color) so the spec table carries a Model and a Dimensions row. The checker reads `products.json`, not the `in*.json` files: the added line has to be appended to `offers[0].features` there or its numbers fail the check. Brief: `.cache/shop/api1/TASK.md` (title shape: kind, size in inches, the count that matters, one feature; no condition in titles or headings; no health outcome anywhere). 123 of 123 passed.
- **Live:** 35 visual timers, 31 digital wall calendars, 20 wall clocks, 18 talking clocks, 14 day clocks, 5 alarm clocks. New category Talking Clocks (237, under Clocks and Digital Calendars). All 123 product URLs and the six category URLs went to IndexNow. State: `.cache/shop/api1/state.json`.
- **Read on Dec. 1 and Dec. 5:** ChatGPT-User and OAI-SearchBot fetches on these 123 against the 248 of the evergreen test and against the older products of the same categories; then ask ChatGPT three detailed questions per kind (US, no store named) and count the links to us.

### Report scan and batch 3: what replaces advent (Nov. 28, 2026, evening)

**What the reports said.** ChatGPT sessions on Nov. 28: 342, of them 253 on advent pages; planners 23, clocks and digital calendars 27 (12 the day before). Advent ends in days and no other kind is near it. Outside advent the two kinds with proof are digital wall calendars (five days old: 56 visits, 45 retailer clicks, 80%, the highest rate in the shop; 47 ChatGPT sessions on 17 products) and hourly planners (1.61 visits a product, 64% of products visited, 43% clicked; four appointment books among the top non-advent landings). Search engines went from about 40 to 97 visits a day in a week. 2027 wall calendars, the general gift kinds and journals and supplies stay weak.

**Done the same evening** (work files `.cache/shop/b3/`: `pull.py`, `import.py`, `fetch.py`, `TASK.md`, `post.py`, `facts.py`, `relink.py`, `state.json`):
- 48 Creators API searches, 900 listings; 373 were already in the shop. 174 imported by ASIN, 171 arrived with stock and a price, 169 written by eight Sonnet writers and live (two rejected: a 2025 listing and a near-copy): 51 digital wall calendars (10 to 32 inch), 52 appointment books and hourly planners, 13 weekly and 6 family planners, 27 sets in the new category `/categories/12-day-advent-calendars` (238, under Advent Calendars), 10 day-countdown clocks in countdown blocks, 10 Ramadan calendars. The 67 older products with "12 days" in the title got 238 as a second category (`POST products/{id}/categories` replaces the list, so send the old ids plus the new one).
- Nine guides (articles 226 to 234): `21-inch-`, `27-inch-`, `32-inch-` and `10-inch-digital-calendars`, `digital-calendars-under-150`, `appointment-books-15-minute-slots`, `salon-appointment-books`, `retirement-countdown-clocks`, `ramadan-countdown-calendars`. Written from facts files with live prices; no web research step this time.
- Sibling links rewritten on the 995 pages whose neighbours changed (139 hidden, 169 added), so no block links a hidden product now. `relink.py` computes the ring before and after and writes only the difference; it is resumable.
- All new URLs sent to IndexNow and put after the listing pages in `data/bing-priority.txt`.

**Learned.**
- The import is slower than its answer suggests: 133 of 174 were visible after ten minutes and the rest about twenty minutes later. A second `import-links` call for the same ASINs answers "duplicate" with the `product_id`, which is the quick way to find late arrivals.
- The advent gap list of the morning was already closed: 96 of its 116 ASINs were in the shop by evening and 13 had sold out.
- Valentine's Day and Easter countdown searches return advent calendars in November (4 and 6 real products). Do not open those categories before the makers list them: look again in mid January (Valentine's) and February (Easter). Hanukkah was skipped as too close.
- The article checker reads `.cache/shop/audit/products-now.json`; after a product batch, add the new products to it (or run `fetchall.py`) before the writers check their drafts.
- Two guides by one writer over shared products failed the 8-word overlap check; give pages that share products to different writers.
- A size guide needs its facts filtered by the size in the listing, not our title: one 24 inch screen reached the 27 inch facts file and was taken out.

**Read on Dec. 2 and Dec. 5:** ChatGPT sessions and retailer clicks on the 169 products and nine guides, per kind, against the same kinds' older products; and whether clocks, digital calendars and planners together pass 100 ChatGPT sessions a day as advent falls.

**Traffic read, Nov. 28 at about 19:45 UTC.** Clarity, shop only, Today: 568 sessions, 360 of them on ChatGPT landing URLs (Nov. 27 whole day: 551 and 363). Referrers today: google.com 82 plus 6 from the Google app, bing.com 2, DuckDuckGo 2, Gemini 1 (Nov. 27: Google 83 plus 1, Bing 1). Search traffic is Google; Bing sends almost no visitors of its own and matters as ChatGPT's source. Cloudflare, last 24 hours, paths with `/products/`: ChatGPT-User 564 requests (371 on the morning of Nov. 27, 485 that evening), OAI-SearchBot 456, GPTBot 305, PerplexityBot 1,970; paths with `/articles/`: OAI-SearchBot 260, ChatGPT-User 13. Whole zone: OAI-SearchBot 16.8k requests in the day. Paths with `appointment-book`: OAI-SearchBot 19, GPTBot 33, ChatGPT-User 4; with `digital-cal`: OAI-SearchBot 40, GPTBot 37, ChatGPT-User 27 (both include older pages; batch 3 was two to three hours old).

### Honest audit: what is right and what is missing (Nov. 28, 2026, 20:30 UTC)

Checked live (robots, sitemap, nine page types, structured data), the settings endpoints, Bing's report and the main site's links.

**Right:** https and trailing-slash redirects, real 404s, canonicals that drop `utm_source`, search results noindex, sitemap index with lastmod, IndexNow on for every page type (limit 1,000), Search Console and Bing verified, `llms.txt` served, Product schema with price and stock (AggregateOffer), one H1 everywhere, dead products redirect to their category, generated stars kept out of Google's schema. Product pages: of 5,921 only 25 lack a spec table, none lacks a meta title or description.

**Missing or weak, by weight:**
1. **Index coverage is the ceiling.** Bing holds 539 pages of about 6,200 and adds some 15 a day (crawls 60 to 150 a day); Google holds about 2,100 with 1,700 waiting. The domain is three weeks old with almost no links in. The main site links the shop from the header and one category link on some pages; none of the 1,911 news stories links a shop guide or category.
2. **Clicks outside the US: corrected Nov. 30, 2026.** This item said they earn nothing; that was wrong. The owner has OneLink on (global earning for ten countries, noted Nov. 26), so amazon.com links with the US tag are meant to carry visitors to their own country's store. The empty country tags in the shop settings do not matter for that. What stays open: the Canada tax form was incomplete on Nov. 26, and we have not seen the earnings-by-country report, so whether Canadian and British orders are actually credited is unverified.
3. **The homepage is an advent page.** H1 "Advent Calendars for 2026 and Planners for 2027", description about 1,600 advent calendars, the first nine sections advent or Christmas, WebPage keywords from the launch week, 1.15 MB of HTML in 24 sections. The new 12 day category is not on it. The Dec. 1 switch is still parked.
4. **Category pages past the first 60 products.** `?page=2` is canonical to page one, there is no next link, and the ItemList schema is empty. Sibling links and the sitemap carry the rest. `product_listing_per_page` is 0 (default); untested.
5. **Stale labels:** `/articles` is titled "Planner Tips and Journaling Ideas for Beginners" and `/brands` "Planner and Journal Brands"; robots.txt carries the `User-agent: *` block twice.
6. **No social profile at all** (Pinterest, the natural one for planners and advent calendars, was never made); Organization schema has no `sameAs`. *Dec. 31, 2026: the owner opened https://www.facebook.com/freshcalendars; `settings/social` `facebook_page_handle` is `freshcalendars`, which puts the icon in the header and footer and the page in the Organization `sameAs`. The Page was set up the same day: category Shopping & retail and Office supplies, no price range, links to the shop, freshcalendars.com and Pinterest, a "Learn more" button to the shop (`utm_campaign=page_button`), four public albums (12 planner, 10 wall calendar and clock, 10 digital calendar, 13 free printable images; every caption carries its page link, the shop ones the commission note) and a pinned planner post. A link post showed no reliable preview image, so attach our own picture. The 16 holiday images are held back for spaced posts. Four Reels of our own (code-drawn, own synthesized sound): long weekends and planner picks live Dec. 31, planner sizes Jan. 2 and digital calendars Jan. 4 at 20:00 Istanbul (noon ET). The platform strips a closing slash from the social handles, so `footer-scripts.html` rewrites both links and `sameAs` to the final www address; the header icons show from 1160 px only (they overflowed at 1024). After "Post", Facebook opens an "Add WhatsApp button" window; nothing is published until "Not now" is clicked. Files: `.cache/shop/facebook/` in the main checkout. Read its traffic Jan. 30, 2027. Pinterest followed the same day: https://www.pinterest.com/freshcalendarscom/ (`pinterest_handle`). **Pinterest set up the same day:** the shop is claimed there (meta tag `p:domain_verify` in `design/header-scripts.html`; keep it), `/feed/articles-new.rss` auto-publishes each new guide to the board "New Planner and Calendar Guides", and 254 pins drawn from the guides' own tables (no prices, no scores, no retailer photos) go up by CSV. **Pinterest holds at most 100 scheduled pins and drops the rest without a word:** of 227 uploaded, 100 were kept (Jan. 1-7 and Jan. 22-29). *Jan. 1, 2027: the other 127 guide pins and 8 new ones (fridge, office, thank-you card, card organizer, bleed-through, New Year gift, journal type and beginner guides) were uploaded without a publish date, which goes live at once and does not count against the 100 (`now-1.csv`, `now-2.csv`). Every live guide now has a pin live or scheduled, except the Advent and Christmas ones and two whose products were out of stock (`vod-vs-mseeker-digital-calendar`, `best-fountain-pens-for-journaling`).* The 102 pins for the calendar site (free 2027 printables by month and design, yearly, blank and weekly pages, holiday dates) wait in `.cache/shop/pinterest/calendar/batch-1..4.csv`, now without guide pins: batch 1 (24, Jan. 8-13) once the Jan. 7 pins are out, batch 2 (24, Jan. 14-19) after Jan. 13, batch 3 (24, Jan. 20 to Feb. 2) after Jan. 19, batch 4 (30, Feb. 3-12) after Feb. 2. Count the scheduled pins before and after each upload (`/freshcalendarscom/scheduled-pins/`). freshcalendars.com is claimed too since Jan. 1, 2027; its tag is `PINTEREST_VERIFY` in `packages/generator/src/sitePages.ts` (keep it). Account settings, same day: business type "Publisher or media" (we sell nothing, and "Online merchant" kept asking for a catalog and a merchant review) and "Show similar products" off, so our pins do not show other shops' products. Left alone on purpose: catalog, merchant review, Pinterest tag and ads. Files and the generator are in the main checkout under `.cache/shop/pinterest/`. Do not upload a product catalog or connect the product feeds: Pinterest's merchant guidelines say merchants must not be affiliate marketers. Links carry `utm_source=pinterest`. The branch `pinterest-pins` only hosts the images during the import; delete it after the last pin is live. Advent and Christmas guides are left out; pin them in September. Two pins with the same image and link count as one on Pinterest: deleting one copy removes both. Pins from the RSS feed carry no `utm_source`, and the CSV has no field for the "AI modified" label. Post shop links there, not Amazon links, until the page is on the Associates site list.*
7. **1,287 products (22%) have no brand**, so no brand in their schema and no brand page.
8. **Stock drifts daily:** 29 enabled products had no price or stock in the morning file. The pass is manual.
9. **We steer by clicks, not sales.** One tracking ID, so the Associates report cannot say which kind sells.
10. **Article schema:** the author URL is the homepage, not `/jessica-hartwell`. Platform template; low weight.
11. **Weight and caching:** product HTML 461 KB, category about 1 MB, `Cache-Control: max-age=0`, first byte 0.6 to 1.2 s. Clarity scores it 90 of 100, so low priority.

**Fixed after the audit (Nov. 28, 2026, late evening).**
- Stale labels: pages 2 (`/articles`), 3 (`/brands`), 4 (`/categories`), 10, 12 and 14 have titles, subtitles and descriptions that name calendars, planners and clocks; pages 1 and 16 lost "Planners and Journals" from their meta titles. The second `User-agent: *` block in robots.txt is added by the platform after our text and cannot be removed from our side.
- `shop/tools/stock_pass.py` and a daily scheduled task on the owner's machine ("Mağaza: günlük stok taraması", 08:15 local, runs while the Claude app is open): every enabled ASIN through the Creators API, hide with a 301 on the second dead day in a row, never a product a live guide shows. First run, report only: 5,867 checked, 146 dead (2.5%; LEADTIME now counts as sold), 29 of them shown in live guides, most of them advent calendars selling out three days before Dec. 1. The non-advent guides to fix first: `best-stamps-for-planners` (502), `best-pocket-notebooks` (907), `best-teacher-planners`, `academic-year-weeks` and `christmas-gifts-for-teachers-stationery` (1102), `fitness-journals-for-women` (2568), `march-calendar` (2983), `alarm-clocks-under-20` (5236).
- Main site links: the audit's "no news story links the shop" was wrong. 27 stories carried a seasonal shop card (`shop:` in frontmatter, `apps/news/src/lib/shop.ts`), all ending Dec. 2; the cards are `rel="sponsored nofollow"`. PR mustafaozcaninfo/freshcalendars#1004 makes the card the default on time-change, calendar-guides, planning and school-calendars (295 stories in the build) with three year-round campaigns, and updates the calendar pages' shop boxes (`packages/generator/src/shopLinks.ts`: December to the 12 day sets, January to digital calendars, the clock-change page to atomic wall clocks). It waits for the owner's merge because the card was opt-in by decision.
- Homepage: `shop/tools/home_switch.py` holds the post-advent layout (H1 "2027 Planners, Digital Calendars and Clocks", planner and digital calendar rows above the advent rows, three new highlight boxes, a Pexels desk-calendar hero). A one-time scheduled task applies and checks it on Dec. 1 at 10:00 local. Sections move with `{"op": "move", "id": N, "position": K}`.
- Brands: 311 of the 1,287 brandless products were matched to a brand the shop already has (Clever Fox 42, Moleskine 21, Mr. Pen 21 and others) by the first words of the listing title and got `brand_id`. The platform creates a hidden brand for each new maker on import (2,307 brands), so no new brand pages were made for the rest.
- Not changed: `product_listing_per_page` (a category page is already about 1 MB at 60 products; the fix for page two is the platform's canonical, not a longer page).
- Found while doing this: spec page `/2027-appointment-books-15-minute` (18 books, Nov. 13) and the new guide `/articles/appointment-books-15-minute-slots` answer the same query. Check spec pages (`GET pages`) as well as the registry before a new guide; link the two and decide which one keeps the query at the Dec. 5 read.

**Guides repaired and blank pages hidden (Nov. 28, 2026, night).**
- 25 guides showed a product Amazon no longer sells (25 products, re-confirmed dead before the work). Five Sonnet writers repaired them from `.cache/shop/prune/art3/` (same brief and checker as the morning rounds; candidates were checked in stock through the Creators API when the files were built and again before publishing): 20 replacements, 8 removals where no in-stock product of the right kind existed. Counts and titles changed on seven: toddlers 7, LEGO "1 Set and 7 Block Alternatives", Disney 11, Funko Pop 8, diamond painting 8, cat 4, tool 6.
- **Blank-image pages.** A product whose offer the platform has dropped stays enabled: its page shows a placeholder image and it leaves the category listings and the product list of the API carries no sign of it. 11 such pages were live. Found by comparing enabled products with their offers (`.cache/shop/audit/unlisted.py`); a crawl of the listings does not show them, because the platform already leaves them out there.
- Hidden with a 301 to the category: the 25 repaired-out products, the 11 with no offer, and 23 that were sold out on Amazon and had an unusable offer in the shop; none was shown in a live guide. Recorded in `.cache/shop/audit/stock-hidden.json`.
- `stock_pass.py` now counts "no offer in the shop" as dead (so tomorrow's blank pages are caught by the daily run) and skips the 15 products sold only by another retailer (Walmart, AliExpress, Etsy, eBay offers from the launch week; they still show an image and a price and are the owner's call).

### Conversion and layout: what the numbers say (Nov. 28, 2026, night)

**Rates (3,980 visits, Nov. 19 to 28, our own visits left out).** Visitors from AI assistants click through to Amazon on 37.6% of visits (45% on Nov. 27, 40% on Nov. 28), search visitors on 20%, direct on 24.5%. Phones 35.6%, desktop 23.7%. 52% of AI visits see one page and leave without a click; a visit that goes on almost always ends at Amazon. Amazon then turned about 42% of clicks into ordered items (owner's reports). So the page does its job and the ceiling is visits, not layout.

**The product page on a phone:** title, subtitle, price, rating line and the Amazon button fit the first screen; the picture comes after them and a sticky bar with the price follows the reader down. This order is the template's. Desktop shows the picture beside the title and converts less, so there is no evidence that moving the picture up would help, and no way to split-test here: left alone.

**The header tabs are barely used.** In the whole period `/brands` had 11 visitors, `/articles` 15, `/categories` 19, `/special-offers` 6, out of about 5,500. Two thirds of visits land on a product page and do not browse.

**Changed:**
- The "Articles" tab reads "Guides" (`HEADER_NAVIGATION_ARTICLES_TITLE`). The tabs' targets are fixed by the template, so "Brands" stays.
- A row of six links under the header on every page except product pages (`HTML_HOOK_AFTER_HEADER`, class `fc-quick`): 2027 planners, digital calendars, clocks, advent calendars, below list price, guides. It gives every category, guide and page a link to the kinds that sell and to the deals page, and stays out of the way where the Amazon button is. Its CSS sits in a `<style>` inside the hook, because **the custom CSS field is cut at 50,000 characters** (ours is 49,473: a longer file is stored truncated and the last rules vanish without an error).
- `/special-offers` got an opening text that says what the crossed-out price is.
- After Dec. 1 change "Advent calendars" in the row to the next season's kind.
- **Dec. 15, 2026, by the click data.** Quick row now: 2027 planners, digital calendars, 2027 wall calendars (`/categories/wall-calendars`), one page per day (`/categories/one-page-per-day-planners`), appointment books (`/categories/appointment-books-15-minute-slots`), guides. Out: clocks (12 visitors in the pages report), Christmas gifts (9) and below list price (8), against planners 60 and digital calendars 43. Homepage: sections 193, 194, 195 (advent by kind, brands, wooden) and 6 (advent guides) switched off, not deleted; advent clicks fell from 222 a day (Nov. 29) to 31 (Dec. 13) and row 192 stays. Row 216 is "Most Clicked Digital Calendars, Week of Dec. 8" (eight live, in-stock screens by `analytics/clicks/top-products?days=7`; refresh by hand and redate the title), row 22 holds the eight most clicked 2027 planners. Backups `home-sections-2026-12-15-before-clicked-rows.json` and `hook-after-header-2026-12-15.html`. Section 196 keeps its title (the suggestion card reads it). **Open:** the new quick row is stored (`GET store/texts` returns it, `customised` true) but the live pages still drew the old six links 70 minutes and four `store/clear-cache` calls later, in curl with `?v=` and in a browser; page sections changed in the same hour showed at once. Read in Chrome the same day: a signed-in admin gets the new row, a visitor without the cookie gets the old one on every page, including pages rendered fresh; the admin field (Text > Custom HTML) holds the new text, the Live Site Editor says "Everything published", and the admin's own Clear Cache button changed nothing. So the platform served guests a stale copy of this text for about two hours; the same evening every page showed the new row. **Check a text change signed out (curl), never in the admin browser.** Row 192: the switched-off product 4812 was replaced by 9786 (the platform warned about it).
- **NGTeco 21.5 in (product 11391), checked Dec. 15:** the Creators API still answers OUT_OF_STOCK for B0H4G7FYY7 and AVAILABLE_DATE for the 15.6 in sibling B0H4FZK98S, so it stays hidden and its URL 301s to `/categories/21-inch-digital-calendars`. It had 23 clicks in its last seven days, the most of any product: check both ASINs at each products run and put it back the day one is in stock.

**Platform features looked at and left off:** the cart (`store_cart_enabled`; untested, and the shop says everywhere that it takes no orders), country paths (no tags outside the US yet), auto-refreshed article dates (would claim updates that did not happen), generated review stars in Google's schema (already off, correct).

**Blank picture from Amazon itself.** Three listings had as their only image Amazon's 60 x 40 blank GIF (`/I/01RmK+J4pJL`), which the Creators API also returns as the primary image. No real picture exists to fetch, so the three were hidden with a 301 (one after its guide, `dog-advent-calendars`, was repaired). `amazon_creators.flat()` now carries `image` and `stock_pass.py` counts that GIF as dead.

### Speed check (Nov. 29, 2026; no Lighthouse, measured with curl and the browser's own timings)

- **Server:** HTTP/2 with HTTP/3 offered, Brotli on HTML (a 460 KB product page travels as 60 KB, the 1.1 MB homepage as 97 KB). A page in the platform's cache answers in about 70 ms; the first request after a cache clear or for a page nobody asked for takes 0.3 to 1.4 s. Cloudflare does not cache the HTML (`cf-cache-status: DYNAMIC`, `max-age=0`); the cache is the platform's. So every `store/clear-cache` makes the next visitor of each page wait once: clear once per batch, not per change.
- **Static files:** CSS 38 KB and 5 KB, JS 53 KB and 56 KB, all Brotli, cached for a year, served from Cloudflare.
- **Fonts:** Sora and Manrope, four woff2 files of about 14 KB, preloaded, `font-display: swap`, cached for a year. Two leftovers of the template: `sora-regular.woff2` is preloaded and never used (headings use the bold only), and `rsms.me/inter/inter.css` is requested on every page although Inter is used nowhere. Neither can be removed through the API (they sit in the template's head).
- **Images:** lazy loading works (a category page has 73 images, 69 lazy; two are fetched at load). Listing cards come from the platform's CDN as WebP at 300 px (about 23 KB); the main product image comes from Amazon's CDN at 500 px (43 KB). Most `<img>` tags have no width and height, but the boxes hold their place: layout shift measured 0.017 on a product page and 0 on a category page.
- **Third parties:** Google Analytics and Clarity are added on idle by our header script, not during load; the platform adds its own analytics and Cloudflare Insights.
- **Real visitors (Clarity, Nov. 28):** performance score 90 of 100, largest contentful paint 1.3 s, from a small sample.
- Verdict: nothing to fix on our side. Not done: an edge cache rule for HTML at Cloudflare (pages carry Livewire state, so it could break search and filters).

**Two-day read, Nov. 30 at 12:45 UTC.** AI assistant visits 420 on Nov. 28 and 441 on Nov. 29 (the highest day so far), 185 by midday on Nov. 30; retailer clicks from them 168 and 189 (43% on Nov. 29). Search 96 and 100, direct 125 and 143. Clarity ChatGPT landing sessions 342, 417, 405. Advent still carries it (253, 296, 264 sessions) but the rest grew: planners 23, 37, 30; clocks and digital calendars 27, 18, 27; journals 7, 18, 24; wall and desk calendars 5, 16, 15. Bing: 569 pages in the index on Nov. 29 (539 on Nov. 27), crawl 92 and 102 a day. Batch 3 after two days: the 21 inch guide 9 visitors, the 15-minute appointment guide 4, one new digital calendar 13; everything else too young to read (first visits come on days 2 to 6). PR 1004 (shop cards on four news categories) was merged on Nov. 28. The daily stock pass ran on Nov. 29 (5,850 checked, 92 hidden on their second dead day, 154 hidden in all) and had not run by 15:45 local on Nov. 30. Read later the same day in Chrome. Clarity, shop only: Nov. 29 663 sessions, 426 of them on ChatGPT landing URLs; referrers google.com 73, bing.com 1, DuckDuckGo 1, Ecosia 1, Perplexity 1, Meta AI 3, Reddit 2; real-visitor performance 89 of 100 (LCP 2 s, INP 130 ms, CLS 0.01, 26 pageviews). Nov. 30 by about 13:00 UTC: 389 sessions, Google 52 plus 2, Bing 2, Perplexity 2. Cloudflare, 24 hours to Nov. 30 about 13:00 UTC: `/products/` ChatGPT-User 547 (564 on Nov. 28), ClaudeBot 2,000, PerplexityBot 1,640, Applebot 1,500, Epochal-Search 1,300, OAI-SearchBot below 547 (456 on Nov. 28); `/articles/` OAI-SearchBot 267; paths with `digital-cal` ChatGPT-User 40 (27 on Nov. 28) and OAI-SearchBot 33; with `appointment-book` ChatGPT-User 11 (4). Whole zone 47k requests, OAI-SearchBot 16k, BingBot 8.9k.

**FreshStore account dashboard, read Nov. 30, 2026** (`my.freshstore.com/stores/8433245`, owner's Chrome; tabs Overview, Stats, Search). Last 30 days: 5,780 visitors, 2,275 affiliate clicks, estimated earnings $567 (the platform's own estimate from clicked prices and default rates, not Amazon's figure). Sources, all time: ChatGPT 3,349, direct 1,478, Google 760, freshcalendars.com 35, DuckDuckGo 25, Perplexity 23, Bing 11, Instagram 4. Google: 2,985 of 6,370 pages indexed (2,110 on Nov. 28), 58,906 impressions, 549 clicks, average position 14.2; top pages are single products (Bosch tool advent calendar 21 clicks, air dry clay advent calendar 18) and the alternatives guides (Happy Planner, Erin Condren, Hobonichi). Bing: 95 impressions, 8 clicks. The one warning: four products picked for homepage rows had been hidden by the stock work; rows 219 and 192 got live replacements from the same categories. **When a product is hidden, check the homepage rows' `custom_ids` as well as the guides.** The "Boost" tab sells a paid site review; not needed.

### Batches 4 and 5 and the hidden-product cleanup (Nov. 30, 2026)

**Batch 4** (`.cache/shop/b4/`): 40 Creators API searches for the kinds that hold up outside advent, 782 listings, 264 chosen, 203 arrived in time and all 203 passed and went live: 40 digital-wall-calendars, 39 weekly-planners, 30 monthly-planners, 28 alarm-clocks, 16 hourly-planners, 15 sunrise-alarm-clocks, 15 visual-timers, 9 daily-planners, 9 wall-clocks, 2 day-clocks. The 61 that arrived late were picked up by batch 5.

**Why 9,300 products and 5,760 live.** Every import arrives hidden and only a written, checked page is published. On Nov. 30 the shop held 3,632 hidden products: 203 of batch 4, 312 hidden by the stock work, 481 rejected by writers, and 2,636 that no writer had seen (the platform's category fill brings 50 at a time and about half are off kind; the gift kinds of Nov. 25 were never finished because they drew no ChatGPT visits). Classification: `.cache/shop/hidden/classify.py`, result `all.json`.

**Batch 5** (`.cache/shop/b5/`): the 584 unseen products in planner, calendar, clock, timer, countdown and chart kinds were read and checked on Amazon the same day. 189 were in stock with a price, a real picture and three or more facts; 179 passed and went live (27 wall-clocks, 23 hourly-planners, 18 alarm-clocks, 18 countdown-blocks, 18 visual-timers, 16 day-clocks, 15 wall-calendars, 13 perpetual-calendars and others), 10 were rejected by the writers (watches, tote bags, apps). The rest failed: 182 not sold today, 173 thin listings, 20 old or 2026-only, 14 without an Amazon offer.

**Deleted with the owner's approval (asked and answered Nov. 30):** 2,928 hidden products: 1,004 unwritten advent products, 674 other kinds, 374 journals and supplies, 481 writer rejects, 395 candidates that failed the day's check. Not deleted: the 312 hidden for stock (their pages are written and can be reopened if Amazon sells them again). Script `.cache/shop/hidden/delete.py` (deletes only ids that are hidden at run time; `DELETE products/{id}` answers 204 and the product then answers 404); log `deleted.json`; the list the owner saw is `shop-delete-list-2026-11-30.txt` in the main checkout.

**Finished Dec. 1, 2026:** all 2,928 approved products are deleted (2,888 overnight, the last 40 in the morning); sibling links were rewritten on 1,753 pages (`.cache/shop/b5/relink.py`). The shop holds 6,142 live products and about 330 hidden: the 312 kept for stock, 10 writer rejects of batch 5 and 10 hidden since.

**Learned.** `product_apply.py` crashes on a product with no category: give it one in `cats.json` first (21 of batch 5 had none). Two API-heavy jobs at once share the 60 a minute limit and both crawl; run them one after another. `apply-log.json` is a list of objects, not ids.

### How OpenAI's crawler finds our pages, and the listing order (Dec. 1, 2026)

Read in Cloudflare AI Crawl Control, the owner's Chrome.
- **It does not use the sitemap or llms.txt.** In seven days the product sitemaps were fetched by BingBot 50 times, Googlebot 20, ClaudeBot 7 and by no OpenAI crawler; `/llms.txt` was fetched by no AI crawler at all.
- **It reads category pages, a lot:** OAI-SearchBot made 3,950 requests on `/categories/` in seven days (about 560 a day over some 150 categories), against a few hundred a day on product pages. The category page is its map.
- **It is not being turned away:** on `/products/` in 24 hours no OpenAI crawler got a 4xx or a 5xx; ChatGPT-User got 25 redirects (products hidden since ChatGPT last saw them). The 4xx there are Meta-ExternalAgent (1,420).
- **The homepage is not the door:** 5 of about 3,400 ChatGPT landing sessions were on `/`.
- **The gap this exposed.** A category page lists 60 products and its HTML carries no link to page two. With the default order ("Featured") most new products were not on page one: 0 of 57 new weekly planners, 7 of 98 new digital calendars, 2 of 32 monthly planners. The crawler could reach them only through the sibling blocks.
- **Changed:** `PATCH settings/product {"listing_default_sort": "newest"}`. The default order of every listing is now newest first; after the change page one showed 57 of 57 new weekly planners. Shoppers can still pick Featured, price or rating. To undo, set it back to `default`.
- **So for OpenAI:** links on pages it already reads are what count (category page one, sibling blocks, guides). IndexNow and the sitemap serve Bing and Google, not this crawler.
- **Not done, on purpose:** no page that shows crawlers something visitors do not see, no hidden text, no asking ChatGPT about our own pages.
- **Read on Dec. 3:** OAI-SearchBot and ChatGPT-User requests on batch 4 and 5 products against the Nov. 28 batch at the same age.

### After Cyber Monday: the season switch (Dec. 1, 2026)

**Where the shop stood on Nov. 30.** AI assistant visits 376 (438 on Nov. 29, the peak), 154 of them clicked a retailer; search 71; retailer clicks 271 (351). Clarity, shop only: 659 sessions, 405 on ChatGPT landing URLs, 1.93 pages a session, Google 81 referrals, Bing 5. ChatGPT landing sessions of Nov. 24 to 30 by family (`chatgpt_landings.py 7`): advent calendars 1,343 of 1,845 (73%, 0.76 a product), planners 172 (0.24), clocks and digital calendars 132 (0.23), wall and desk calendars 58 (0.16), Christmas gifts 38 (0.16), journals, supplies and cards 92 over 2,092 products (0.04), themed 2027 calendars 10 (0.05). Of the 30 most clicked products, advent held 94% of the clicks over seven days and 62% on the last day, when digital calendars took 26% and planners 11%. So the floor after advent is the Dec. 5 read, and the families to grow are digital calendars, 2027 planners and clocks.

**Changed on Dec. 1** (the one-time scheduled task had not applied the homepage by 11:00 local, so it was run by hand):
- `home_switch.py --apply`: H1 "2027 Planners, Digital Calendars and Clocks", new subtitle and description, desk-calendar hero, three new highlight boxes, planner, digital calendar, shop-by-type and guide rows above the advent rows. Backups `page-7-*` and `home-sections-*`.
- Homepage sections 215 (the Cyber Monday row) and 218 (the Black Friday text block) are switched off, not deleted. **To hide a section:** `{"op": "update", "id": N, "settings": <its current settings>, "enabled": false}`; `settings` is required on every update. Row 25 "Below Their List Price Today" now links `/special-offers`.
- Top bar back to "Planners and journals to go with your free printable calendars". **`PATCH store/texts` takes `{"texts": {KEY: value}}`**; a bare `{KEY: value}` answers 422.
- Quick row under the header: "Advent calendars" became "Christmas gifts" (`/categories/christmas-gifts`). After Dec. 24 change it again (wall calendars or the next season's kind).
- The three `black-friday-*-deals` pages (ids 62, 19, 21) are disabled with a 301 to `/special-offers`, which fills itself from today's offers; their tables were from Nov. 28. `spec_pages.py` holds them in `RETIRED`, so `refresh`, `publish all`, the finder page and the sibling links skip them. Next November: take a slug off `RETIRED`, delete its redirect (ids 6964 to 6966), publish.
- Not changed: the advent rows lower on the homepage ("New This Week: Advent Calendars by Hobby", "Most Searched Advent Calendars This Week") keep their titles until the Dec. 5 read; the finder page still lists the three deal pages until the next `spec_pages.py refresh` (the links redirect).
- The price and list refresh is weekly from now (`fetchall.py`, then `spec_pages.py refresh`).

**Cloudflare AI Search is off (owner, Dec. 1, 2026).** Search for Agents had been on for the zone since Nov. 28 and an instance for the shop since Nov. 30; billing started Dec. 1 (one full index of the news site was 14.48 million ingestion tokens against 5 million included). The shop's own `/.well-known/search` answered from the news index only, the shop instance failed half its pages on the browser rate limit, and no outside agent had called the endpoint (7 queries in 30 days). Both hosts answer 404 there now and pages carry no `agent:` tags. Do not turn it back on without the owner.

### Dec. 5 checkpoint: after advent (read Dec. 5, 2026, 08:10 UTC)

- **Visits held.** AI assistant visits: 385 (Dec. 1), 395, 355, 351 (Dec. 4), against 420 to 441 at the advent peak; retailer clicks from them 148, 160, 129, 124. Search 111, 121, 110, 94.
- **The mix moved.** ChatGPT landing sessions on advent pages fell from 296 (Nov. 29) to 144 (Dec. 4); everything else rose from 62 (Nov. 28) to about 169 (Dec. 4): guides, categories and pages 42, clocks and digital calendars 41, planners 36, journals 17, other products 16, calendars 10. The target for Dec. 5 was 100.
- **The new batches earn:** products of batches 3, 4 and 5 took 40 ChatGPT sessions on Dec. 4 (batch 4 alone 26, four days old), 42 on Dec. 3.
- **What correlates with a ChatGPT visit** (4,692 products aged six days or more): Amazon's review count and star rating make no difference (visited share 11 to 13% in every band outside advent). A published Fresh Calendars Score does: among launch-week products of the same age, 31 to 34% of scored products were visited against 8 to 14% of unscored ones, in a guide or not. Being in a guide doubles it, five or more listing bullets triples it, and price helps (products of $60 or more: 21% visited, 0.63 sessions each, against 11% and 0.17 under $15). Correlations, not proof: the scored products are the planners and calendars picked first.
- **Direct visits are not people on some days:** 1,003 on Dec. 1, 448 and 433 on Dec. 3 and 4, nearly all US desktop, one page, 6% clicking. An unnamed crawler; leave it out of any trend.
- **Housekeeping:** the homepage switched on Dec. 1 (H1 "2027 Planners, Digital Calendars and Clocks"). The daily stock pass ran on Dec. 1 (6,117 checked, 48 hidden, 43 guide picks sold out) and not on Dec. 2 to 5: the task only runs while the Claude app is open. Bing holds 639 pages (569 on Nov. 29). The shop has 6,379 live products.

### Guide upgrade test: answer first, picker table, five questions (started Dec. 5, 2026)

**Why.** Across the 193 live guides outside advent, the share with at least one ChatGPT landing session: with a picker table ("If you want / Pick / Why, from the listing") 55% against 18% without; four or more question headings 56% against 15% with none or one; 1,600 words or more 44% against 3% under 1,100; price-band guides 3 of 4; the 102 "legacy" guides of the first week 21%. 112 of the 193 had no session from any source. Google's most clicked guides are the "alternatives" pages (Erin Condren 19 clicks, Happy Planner 17, Hobonichi 14 in 30 days; the shop has few of that type). Visitors scroll about 17% of a page, so what is not at the top is not read.

**What was done.** 77 planner, calendar and clock guides had no picker table. They were split by a hash of the slug: 31 treated (four past-month pages left out), 42 control, listed with their baseline sessions in `shop/data/guide-upgrade-test.json`. Each treated guide got, and nothing else changed: an answer paragraph of 60 to 100 words after the disclosure, a picker table of four to seven rows right after it, and reader questions up to five `<h2>` headings ending in "?". Brief, checker and apply script: `.cache/shop/up1/` (`TASK.md`, `check.py`, `apply.py`). Eight Sonnet writers; all 31 passed and are live.

**Rules kept.** Facts only from the listings and the article; no picks of products that were sold out that day (26 of the 231 products in these guides were; they stay in the body until the replacement pass); no "tested" or "measured by us" wording. The outside advice to add experience signals such as "tested models" was not followed: we do not test, so the provenance line stays "read from maker listings, prices checked on a date".

**Read on Dec. 12 and Dec. 19:** ChatGPT sessions and all sessions per guide, treated against control, from the Clarity export; and Google clicks on both groups. If treated guides gain and controls do not, upgrade the controls and the remaining 69 guides without a picker.

### Alternatives and price-band guides (live Dec. 5, 2026, articles 235 to 252)

Why these two types: on Google the shop's most clicked guides are brand "alternatives" pages, and price-band guides had the highest share with a ChatGPT session (3 of 4). Every page of this batch opens with the answer paragraph and a picker table and carries five question headings (the pattern of the guide upgrade test above).

- **Ten alternatives:** `day-designer-`, `clever-fox-planner-`, `blue-sky-planner-`, `at-a-glance-planner-`, `panda-planner-`, `full-focus-planner-`, `leuchtturm1917-`, `hatch-restore-`, `cozyla-calendar-` and `hearth-display-alternatives`. The original's products are the reference rows; what the page says about the brand comes only from those listings.
- **Eight price bands:** `digital-calendars-under-100`, `day-clocks-under-30`, `visual-timers-under-15`, `wall-clocks-under-25`, `appointment-books-under-15`, `daily-planners-under-20`, `sunrise-alarm-clocks-under-30`, `family-planners-under-20`.
- Work files: `.cache/shop/g2/` (`facts.py`, `TASK.md`, `publish.sh`). Picks come from a catalog snapshot, spread over the price range, one per brand first, with a counter so that two guides do not share products (no pair shares over 40%). Six Sonnet writers, all 18 passed `article_check.py`, published with live stock checks, linked from their categories, sent to IndexNow.
- **A brand is not a substring.** Three facts files marked the wrong product as "the original" because the brand name appeared in the listing: a notepad that says "full focus", a leather cover that "fits Leuchtturm1917", and Blue Sky planners in a "Day Designer" pattern. Two were caught by the writers, one by reading the list. Mark an original only when the listing title starts with the brand, and read the list before the writers start.
- **Stock on Dec. 5:** the pass that had not run since Dec. 1 checked 6,323 products, hid 38, and found 67 sold-out picks in live guides, most of them in advent guides whose season has ended; the non-advent ones (pocket notebooks, tear-off desk calendars, planners under $15, day clocks and others, about 17 picks) come first in the next replacement round.
- **Read with the upgrade test on Dec. 12 and 19:** sessions and Google clicks per guide of this batch.

### Dec. 5 evening: category tops live, two jobs left half done (usage limit)

- **Live:** 20 category pages (planners, calendars, clocks) got an answer paragraph and a picker table at the start of `content_top` and three questions at the start of `content_bottom`, between `fc-cattop` and `fc-catq` markers (`.cache/shop/cat1/apply.py`, rerunnable). Superlatives were reworded: a pick is from 14 listings, not the whole category.
- **Both jobs finished later on Dec. 5** (new writers, the first set stopped at the usage limit):
  - **Guide repairs:** 58 guides rewritten around 65 sold-out picks (`.cache/shop/prune/art4/`, all pass `check.py`; the 69 replacements were re-read on Amazon before writing). Eight picks had no fitting in-stock product and were removed, with every count corrected: coffee advent 6 to 4, Funko Pop 8 to 6, Disney 11 to 10, Harry Potter 12 to 11, one each in 32-inch digital calendars and boxed Christmas cards. The coffee guide is now under the five-product floor of a best-of list: restock it or merge it into the food advent guide before next season.
  - **Dead products:** 63 hidden with a 301 to their category and recorded in `stock-hidden.json`; two were back in stock at hide time and stay live (3385, 5793). Sibling blocks still link the 63 through the 301 until the next `relink.py` run.
  - **Product questions:** two more reader questions (`<h3>` ending in "?", 35 to 95 words, numbers only from the listing) on 252 product pages of batches 3 to 5 (`.cache/shop/q1/apply.py`: body rebuilt from the old draft plus `questions`, the live sibling block and the original "read" date kept, `content` only, one write a page). One product (10294) was hidden by the stock pass and skipped. Treated ids are in `.cache/shop/q1/applied.json`; the other half of those batches (odd ids) is the control group. Read both on Dec. 12 and 19 with the guide upgrade test.
  - `product_apply.py` accepts up to two extra `questions` since the commit before this one.

### Prompt panel in ChatGPT itself (Nov. 26, 2026)

Six buying questions asked by hand in ChatGPT (five in temporary chat, US stated, "search the web and include links"), then the linked hosts counted. One answer per question, so this is a first read, not a rate.

| Question | Our links | Other hosts linked |
|---|---|---|
| fill-your-own advent calendar, 24 boxes | all (guide `/articles/fillable-advent-calendars` three times, two products) | none |
| fishing advent calendar for dad | 2 (a product published two days earlier, the category) | mysterytacklebox, walmart (2), scheels, postflybox |
| slime advent calendar, age 8, under $30 | 6 products | target (1) |
| 2027 A5 weekly planner, fountain pen paper, under $30 | 1 (`/articles/best-weekly-planners`) | paper-republic, gouletpens, filofax |
| stocking stuffers under $20 for teen boys | 0 | amazon (11), apple, kontrolfreek, nike, walmart, goodhousekeeping, today |
| large 2027 wall calendar, big boxes, family of five | 0 | amazon (3), moretimemoms, barnesandnoble, homeandkind |

What it shows: we are linked where the question names a narrow kind that we have a category and several product pages for, and a product two days old already appears. We are absent where the question is broad (ChatGPT links Amazon directly and big magazines) and where a maker's own site answers it. The search queries behind an answer are not visible in the page; a fan-out extension would be needed for that.

**Correction from the fan-out export of the wall calendar answer (owner's extension, same day).** The link count above only sees links printed in the answer. The export shows ChatGPT ran one web search, "best 2027 large wall calendars family of five big writing boxes 18x24 5 column family organizer review product", then one image search per product it chose ("Amy Knapp Big Grid Family Organizer 2027 wall calendar"). Of 23 cited pages, 5 were ours, at ranks 2, 3 and 4 (`/articles/best-wall-calendars`, `/articles/guasslee-wall-calendar-review`, `/articles/best-family-planners`) and 18 and 19 (the Amy Knapp product page, `/articles/how-to-organize-a-family-calendar`). Rank 1 was a page titled "Best Family Wall Calendars for 2027, by Family Type", and the chat took that title. So we were read and not linked: the printed links went to each maker's own site (More Time Moms, Home and Kind, Sourcebooks), Barnes & Noble and plain Amazon search URLs. No shopping search and no product carousel ran. Two readings to test, from one answer only: a page whose title matches the question's kind wins the top slot, and a product with a maker site gets the maker's link while a product sold only on Amazon (the slime calendars) gets ours.

### Guide test: does a guide named like the question win the answer? (started Nov. 26, 2026)

**Where ChatGPT lands, last 14 days** (`chatgpt_landings.py`): products 1,519 sessions on 660 of about 5,400 pages (0.28 a page), guides 206 on 52 of 223 (0.92 a page), categories 187 on 77 of about 200 (0.9 a page). Volume comes from product pages; a guide or category earns about three times a product page. Reading: the guide and the category catch the question ("best + kind + for whom"), the product page takes the click when ChatGPT then looks the product up by name.

**What the fan-out showed about the lost wall calendar question:** our family wall calendar guide was written but scheduled for Dec. 2, so it was not live; ChatGPT read three other guides of ours and linked the makers. 24 written guides were waiting on their schedule that day (`.cache/shop/report/articles-state.json`).

**Hypothesis.** For a kind with a category, a guide whose title is the question's own words and 5 or more product pages (Amazon-only makers first), ChatGPT uses the guide as the source and links our pages.

**Treated on Nov. 26, about 19:20 UTC:**

| Kind | What changed | Before (prompt panel) |
|---|---|---|
| Family wall calendars | new category `/categories/family-wall-calendars` (231), 7 new product pages (11 with four large-grid ones moved to wall calendars), guide `/articles/family-wall-calendars` rewritten as "Best Family Wall Calendars 2027: ..." and published instead of Dec. 2 | read at ranks 2 to 4, no link printed |
| Large wall calendars, big boxes | guide `/articles/large-grid-wall-calendars` retitled "Large Wall Calendars With Big Boxes 2027: 9 Picks by Open Size", prices rechecked, one out-of-stock pick removed, published instead of Dec. 1 | same question, no link printed |
| Fishing advent calendars | new guide `/articles/best-fishing-advent-calendars` (12 sets by cost per day), linked from the category | 2 of 6 linked hosts |

**Controls (no guide, same age):** slime, golf, squishy and dinosaur advent calendars (categories opened Nov. 24 to 25). Slime already won 6 of 7 links without a guide.

**Not done on purpose:** "stocking stuffers for teen boys under $20". The research found what buyers expect (power banks, jerky, puzzle cubes, lip balm) and our 68 stocking stuffers at $20 or less are party favors and kids' crafts, so there are not 6 products that fit. It needs products by ASIN first.

**Is it the homepage?** None of the three guides is linked from the homepage; they are reachable from their category text, related guides and the sitemap only. If ChatGPT cites them within the two to five days new product pages took, the homepage is not the path. The Cloudflare view that would show whether OAI-SearchBot reads the sitemap needs the owner signed in to Cloudflare in the browser pane (the session had expired on Nov. 26).

**Early read, Nov. 27, 2026, about 08:00 UTC (12 to 13 hours after publishing).** Read in the owner's Chrome, where Cloudflare and Clarity are signed in.

| Signal | Family wall | Large grid | Fishing advent | Slime (control) |
|---|---|---|---|---|
| Cloudflare, 24 h, paths with the kind's slug: OAI-SearchBot / ChatGPT-User | 4 / 1 (guide 3 requests, category 2, five new products) | 0 / 0 (PerplexityBot once) | 7 / 4 (guide 3) | 0 / 8 |
| ChatGPT answer, printed links to us | "large, big boxes, family of five": 1 of 4 (`/articles/guasslee-wall-calendar-review`; on Nov. 26 it was 0 and Amazon had 3); "family wall calendar, a column for each person": 0 of 5, all makers and retailers (tfpublishing, qvc, boxcleverpress, calendars.com, simonandschuster) | same answer | not asked again | not asked again |
| Clarity, visits from ChatGPT on the new guides | 0 | 0 | 0 | |

- **Discovery is not the homepage and not the sitemap.** OpenAI's search crawler read the new family guide, its category and five product pages within 13 hours with no homepage link, and in 24 hours OAI-SearchBot and ChatGPT-User requested no sitemap file (ClaudeBot 46, BingBot 22, Googlebot 9, GPTBot 5 did). The path left is the IndexNow ping and links from pages it already reads.
- **Being crawled is not being chosen yet.** The family guide was read by the crawler and still did not get a printed link in two answers; the one link we won went to an older single-product review. For branded family calendars ChatGPT keeps linking the maker or a big retailer. The large-grid guide has not been read by OpenAI at all.
- **Whole shop, Clarity:** 342 ChatGPT sessions on Nov. 26; guides in 24 h of Cloudflare: OAI-SearchBot 203 requests, ChatGPT-User 12.
- **Freshness test, first read** (ChatGPT-User on `/products/`, 24 h, 346 paths, 371 requests; the window holds about 10 hours from before the change): treated 26 of 145 pages, 27 requests; control 21 of 150, 22 requests. No clear gap.
- **Title test, first read** (same window, about 12 hours after the change): treated 11 of 150 pages, 13 requests; control 21 of 150, 24 requests. The new meta titles are not ahead; read again on Nov. 29 before deciding, and undo with `title_test.py undo` if the treated group is still behind.
- **How to read it again:** Cloudflare, AI Crawl Control, Metrics takes filters in the address (`?time-window=1440&path~contains=<text>`); the crawler is chosen in the dropdown. Clarity takes `?date=Yesterday&URL=2;6;<regex>`. The path list of this read is hashed in `.cache/shop/report/cf-chatgpt-user-products-2026-11-27.txt`.

**Readout (Nov. 29 and Dec. 2):** ask the same three questions again in ChatGPT with the owner's fan-out export: (1) is the treated guide in the citations and at what rank, (2) does a printed link go to our pages, (3) for controls, the same two numbers. Then `chatgpt_landings.py` sessions on the three guides and on the products they list, against the control kinds. Decide: if two of three treated kinds gain a cited guide and a printed link and controls do not move, write guides for the other new kinds in the order of their ChatGPT sessions and publish the 22 waiting guides sooner; if not, keep the schedule and put the effort into Amazon-only product kinds.

### Dec. 6: open jobs when the usage limit hit (resume from here)

**Superseded the same day by `HANDOFF.md`**: the working files of both jobs now live in `batches/rev2/` and `batches/b8/` (scripts, ids and our own text; listing text is rebuilt, never committed), and the six unfinished gift categories (253 to 258) are disabled until their products are published.

- **Done and live:** Brownline pad in the tear-off guide; sibling blocks rewritten on 1,676 pages (`tools/relink.py`, five live pages checked, no link to a hidden product); `PLAYBOOK.md` and `briefs/`.
- **Reviews (Fresh Calendars Score) for 1,444 unscored planners, calendars and journals:** `.cache/shop/rev2/` (`TASK.md`, `check.py`, `in00` to `in37`). Run `ls out*.json` to see which are written; start a Sonnet writer for each missing `outNN.json`, then `python3 .cache/shop/rev2/check.py` (writes `final.json` with scores), then the approval file. **Nothing is published until Jessica Hartwell approves**; 251 products come from categories new to the method (flag `new_cat`). Clocks and digital calendars need a new type in `ratings/METHODS.md` first.
- **Batch 8, Christmas gifts:** 169 products picked by sales rank (`.cache/shop/b8/pull.py`, `filter.py`), six categories created (ids 253 to 258 under 206), import started. Next: `fetch.py` (writes `products.json` and `inNN.json`), Sonnet writers with `b8/TASK.md` and `precheck.py`, `product_apply.py .cache/shop/b8 --apply`, `b8/post.py .cache/shop/b8`, category tops (`briefs/category-page.md`), `tools/relink.py --apply`, three gift guides. The new categories are enabled and still empty or unwritten: finish or disable them.

### Dec. 6: batch 8 live, Christmas gifts by recipient (handoff job A)

Run from a cloud session on the handoff files alone; `batches/b8/published.json` holds the id, slug and category of every page.

- **Products:** 169 picks, 166 still sold, 148 written and live, 18 rejected by the writers and left hidden (11 sold on a sleep, stress or wellness promise, three made for Mother's Day or a birthday, two for small children, a butane lighter, a 2024-dated item). 26 products moved to a better gift category (`"move"`); the move replaces the category, so each page has one.
- **Grandparents was under the floor** (13 live against 15, PLAYBOOK 3.2). Instead of a merge, seven more picks with the same filters (`batches/b8/topup.py`: handprint frame kit, grandparent mug pair, birthday reminder board, family name tree, table clock, photo album, rotating frame), all seven live. Large-piece puzzles were left out: every listing names dementia.
- **Live per category:** teens 33, coworkers 25, dad 25, mom 24, white elephant 23, grandparents 20, teacher gifts 5 new (29 in all). Categories 253 to 258 enabled.
- **Category tops** on all seven (answer, picker table of six, three questions). The scripts of Dec. 5 were not in the repository, so they were written again and are kept: `batches/b8/cat_facts.py`, `cat_check.py`, `cat_apply.py` (rerunnable, backs each category up).
- **Sibling blocks:** `relink.py --apply` rewrote 510 pages. A category opened by a batch has no block to read its heading from, so `relink.py` now takes `{slug: title}` from `.cache/shop/relink/labels.json` when it exists. On a new machine seed `.cache/shop/audit/asin-map.json` with the batch's products (id, ASIN, slug, category) before the run; `stock_pass.py` fills in the rest.
- **Guides:** articles 253 to 255, `christmas-gifts-under-25` (10 picks), `christmas-gifts-under-50` (10 picks, all $25 or more) and `christmas-gifts-by-recipient` (14 picks, two per group), each with a picker table, a dated price table and eight or more question headings; linked to each other and from their categories. Price tables are due Dec. 13 (`refresh_by`).
- **Checked live:** 7 categories, 14 products and 3 guides at 390 and 1440 px: status 200, one H1, no overflow, no console error.
- **Platform notes:** the shop API key is injected by the cloud session's proxy, so `FRESHSTORE_TOKEN` can hold any placeholder there. `article_check.py --sync` stopped at the rate limit after a busy minute and now waits and retries. A dollar amount in link text fails the guide checker like any price in prose.
- **Not done:** no Google research step for the three guides (written from the listings and the playbook pattern); the 18 rejected products are still hidden with no page text and can be deleted only with the owner's yes; teacher gifts got 5 of 11 picks, the others moved to mom, dad, teens and coworkers.
- **Read on Dec. 20 with the gate:** ChatGPT sessions per gift product against the core categories of the same age (PLAYBOOK 7, seasonal areas are judged on their own season).

### Dec. 7: where the clicks come from, and the routines that follow from it

Every recorded click (4,043) and visit (14,076) was pulled and split by product family (`tools/growth_report.py` now does it daily).

- **The fall is advent ending.** Clicks a day, Nov. 29 to Dec. 6: all 351 to 165; advent 236 to 64; everything else 115 to 101 (142 on Nov. 30, 118 to 131 on weekdays since). On Nov. 23 "everything else" was 20.
- **Clicks per 100 live products, Dec. 1 to 7:** digital calendars 69 (235 products, average clicked price $199), advent 41, planners 36, calendars 15, gifts and Christmas 14, clocks 13, journals and supplies 4. 867 products were clicked in the week; the ten most clicked hold 10% of the clicks.
- **Dead weight:** 4,978 of 6,431 live products have never had a retailer click; 15 categories of 15 or more (574 products) had none in 14 days: sticky notes, pilates sets, throw blankets, alphabet toys, washi tape, wooden trains, thank-you cards and others. The adjacent-area tests of Nov. 25 failed.
- **How ChatGPT picks (Clarity, three days of exports in git, 864 sessions):** 537 different landing pages, 1.6 sessions a page; 620 sessions on product pages, 114 on categories, 111 on guides, 1 on the homepage. Inside a family the page format made no difference (three or more questions: 9% against 9% in planners; 450 words or more: 12% against 8%); a title that carries the words of the question did ("no subscription" in a digital calendar title: 21% of 90 visited against 11% of 145). Three days and one family: a strong hint, not proof.
- **By source since Nov. 24:** assistants 4,880 visits, 40% clicked a retailer; search engines 1,264 and 21%. Bing held 916 of the shop's pages on Dec. 6.
- **What follows:** more products only in the families that are clicked, each in a category named for the fact shoppers ask about and no larger than 60, and none in the dead ones. `ROUTINES.md` turns that into five scheduled routines (morning check, products, guides, weekly pruning, weekly review). New tools: `batch.py` (any batch from a plan: create categories, split a parent, pick, fetch, post), `cat_top.py`, `growth_report.py`, `prune.py` (the Dec. 20 rule), `state.py` (ids, ASINs and counters carried in `data/state/` so a fresh machine does not read 6,400 products again). The first 13 cells are in `data/cells.json`.
- **Not known:** earnings per click (no Associates order report), January demand (no last year), and the platform still changes a day's click count for two or three days.

### Desktop product page: button above the fold, sticky buy bar, Clarity event (Dec. 11, 2026)

**Read (Clarity, shop only, Dec. 9 to 11):** 930 sessions (300 bot sessions left out), 1.64 pages a session, average scroll depth 16.9%, 23 s active time, quick backs 8.9%, dead clicks 4.8%, no rage clicks or script errors. Referrers: Google 123, ChatGPT 85, Bing 4, Perplexity 2. Phones about 60%. On phones about 20% of taps hit the price and Amazon buttons and half hit pictures (the main one opens Amazon since Nov. 24, the thumbnails change the picture). On desktop 6% of clicks hit the retailer button and 45% the pictures. A fifth of phone views and under a third of desktop views pass 20% of the page.

**Why desktop:** the retailer button sat at 795 px on a desktop product page, under the summary paragraph, so most laptop screens opened without it, and the theme's sticky buy bar is limited to phones. Desktop click-through was 23.7% against 35.6% on phones (Nov. 28).

**Changed (scripts only; the custom CSS field is full, so the styles sit in a `<style>` in `design/header-scripts.html`):**
- From 1024 px the right column is a flex column: title, subtitle, price and ratings, then the retailer row, then the summary. The "Where to buy" heading stays for screen readers. The button's top edge moved from 795 px to about 603 px.
- `fc-dock` (`design/footer-scripts.html`): from 768 px the theme's buy bar shows once the retailer row has left the top of the screen and hides at the footer. The theme's script keeps the bar's `hidden` attribute on wide screens, so our class `fc-dock-on` displays it. It depends on `[data-cr-dock]` and `.fs-pp-offers`.
- The suggestion card no longer shows on product pages when the bar exists (it repeated the same button and overlapped the bar under about 1,300 px). Guides, categories and brand pages keep it.
- A retailer click is also sent to Clarity as the custom event `affiliate_click`; Clarity's own "Outbound click" counted 10 sessions in three days because the buttons carry no `href`.

**Left alone:** category layout (the category tops test reads on Dec. 12 and 19), the sibling row's position, a "who it suits" summary beside the price (a writing job on every product).

**Readout:** no split test is possible here. Compare desktop click-through for Dec. 12 to 18 with 23.7%, and filter Clarity by the `affiliate_click` event. Backup of the scripts before the change: `.cache/shop/backup/settings-store-2026-12-11-before-dock.json`.

### Guides with no inbound links: 34 to 0 (Dec. 11, 2026)

The platform's Internal Links page counted 52 live guides that no other guide links to (its list repeats rows; our own count over the synced corpus was 34, plus 54 guides with a single inbound link).

- **`tools/article_links.py`** (new) gives every live guide at least two inbound links from related guides. Sources are hand-picked in `articles/also-links.json` where similarity alone chose badly, otherwise TF-IDF similarity plus shared products, with a floor of 0.15 and at most three added links a source. Each source gets one paragraph between `<!--fc-also-->` markers before its last H2, with one hand-written sentence per target ("For a clock that spells out the day, see day clocks under $30 by display and power."). No counts in the sentences, so a retitled guide does not make them wrong. The block is rebuilt on every run.
- **Written:** 120 links in 92 guides (92 answers of 200, read back; backups `article-<id>-before-also` in `.cache/shop/backup/`). Three platform suggestions approved through Fresh Connect (237, 236, 223; change ids 11672 to 11674); a fourth (225) no longer fitted. Thirteen suggestions left pending: their anchors name another subject than the target.
- **After:** the platform counts 0 orphans; `article_check.py --orphans` lists only the two unpublished guides. Two guides stay at one inbound link (cat and tea advent calendars: no second related guide above the floor).
- **Routine:** after each article batch, `article_check.py --sync`, write a sentence in `also-links.json` for each new guide the plan reports as skipped, then `article_links.py --apply` and one cache clear.
- **Read on Dec. 18:** indexed share of the 34 former orphans in `search_indexing`.

### ChatGPT after the advent season, and Bing's index (read of Dec. 13, 2026)

Checkpoint for "ChatGPT as the growth channel" above. Sources: `docs/desk/clarity.json` history (ChatGPT landing URLs), `docs/desk/bing-shop.md`, `ai_traffic.py`, six questions asked in ChatGPT.

- **Bing's index grew five times in nine days:** 639 pages on Dec. 3, 3,383 on Dec. 12; crawl went from 83 to 1,617 pages a day. Bing search itself stays small: 35 clicks and 797 impressions on Dec. 11, the highest day (0 to 4 clicks a day until Dec. 9); 51 visits from Bing in 30 days.
- **ChatGPT visits halved, and the whole fall is advent.** Landing sessions a day: 250 advent and 93 other in the week of Nov. 24 to 30; 54 advent and 152 other in the week of Dec. 7 to 13. The other families rose 64% and reached 600 distinct pages (398 before).
- **What carries the other families:** digital calendars and clocks 29 to 53 sessions a day (0 before Nov. 23), planners 27 to 50, 2027 calendars 17 to 36. The top four pages are digital calendar products of Amazon-native brands with the size and "no subscription" in the name (17 to 22 sessions a week each).
- **The index is no longer the limit.** The other families have stood at 150 to 175 sessions a day since Dec. 4 while Bing's index went from 639 to 3,383. A lag is possible: read again on Dec. 20.
- **Six questions (US, temporary chat, web search on, "Where can I buy ...? Show me a few to buy, with links", one run each):**

  | Question | Our links | Other hosts linked |
  |---|---|---|
  | 15 inch digital wall calendar, no subscription | 3 products | walmart (2) |
  | 2027 appointment book with 15-minute slots | 6 (4 products, the category, the guide) | none |
  | undated daily planner, one page per day, hourly lines | 3 products | walmart, janesagenda, shop.app |
  | funny 2027 page-a-day desk calendar for dad | 1 product | pageaday (4), calendars.com, willowcreekpress, shop.tiktok |
  | sunrise alarm clock under $40 | 0 | amazon (2), walmart (3) |
  | large 2027 wall calendar, big boxes, family of five | 0 | organizedmomcollective, homeandkind, booksamillion, swiftcalendars, calendars.com, tfpublishing |

- **Reading:** the stand-in model holds outside the season. We are linked where the question names a spec (size, slot length, layout) and the sellers are Amazon-native brands; we are absent where a publisher or maker has its own store (wall calendars, page-a-day) and where the kind is a mass product (alarm clocks). The family wall calendar guide, live since Dec. 2, did not change that answer.
- **Watch:** ChatGPT printed amazon.com links for a question that names no store (alarm clocks). On Nov. 27 that happened only when the shopper named Amazon. If it spreads to our kinds, the stand-in advantage shrinks.
- **What to build next:** kinds defined by a spec, sold by Amazon-native brands, each with a category, a guide titled in the question's words and five or more products. Measure with other-family sessions a day (152 now), not the total, until the next season.

### Do new pages reach ChatGPT? Cohorts by creation day (read of Dec. 14, 2026)

Products and guides created since Nov. 30 (`GET products`, `GET articles`), joined with the ChatGPT landing URLs in the daily Clarity exports of Nov. 30 to Dec. 14. Clarity lists the last 24 hours of each day and may cut the page list, so read the shares against each other, not as totals.

| Created | Live products | With a ChatGPT session | Sessions | Median days to the first |
|---|---:|---:|---:|---:|
| Nov. 30 | 254 | 78 (31%) | 221 | 5 |
| Dec. 1 | 290 | 81 (28%) | 132 | 7 |
| Dec. 5 | 143 | 11 (8%) | 28 | 6 |
| Dec. 8 | 126 | 27 (21%) | 65 | 3 |
| Dec. 9 | 213 | 21 (10%) | 35 | 3 |
| Dec. 10 | 956 | 16 (2%) | 26 | 3 |
| Dec. 11 | 553 | 6 (1%) | 6 | 3 |
| Dec. 12 | 135 | 5 (4%) | 8 | 2 |
| Dec. 13 and 14 | 409 | 0 | 0 | none yet |

- **Discovery got faster:** the first ChatGPT visit came after 5 to 7 days at the end of November and comes after 2 to 3 days now.
- **By kind, all products created since Nov. 30:** planners 109 of 558 (20%, 193 sessions), digital calendars and clocks 50 of 305 (16%, 185 sessions), calendars 53 of 1,427 (4%, 86 sessions), other 24 of 733 (3%, 41 sessions).
- **The Dec. 10 and 11 batch is low:** 1,183 of its 1,509 products are wall calendars (teams, animals, places), the kind where ChatGPT linked publishers' own stores in the Dec. 13 questions. Three to four days is early; read again on Dec. 18.
- **The Dec. 13 batch is outside the subject** (office chairs, standing desks, whiteboards, shredders): no ChatGPT visit yet, read on Dec. 18.
- **Top new products:** VOD 15.6 in digital calendar 40 sessions, Hoocen 15.6 in 27, Brave Elk one-page-per-day planner 15.
- **Guides:** 27 of the 79 published since Nov. 30 had a ChatGPT session and 43 had a session from any source. Best: `digital-calendars-under-100` 9, `digital-calendars-under-200` 6, `15-inch-digital-calendars-no-subscription` 5; `15-inch-digital-calendars-under-100` had 3 within a day of going live. Alternatives guides draw little from ChatGPT and more overall (`clever-fox-planner-alternatives` 3 and 14).
- **Day of Dec. 13** (`ai_traffic.py`): 254 assistant visits (104 clicked), 149 search visits, 192 retailer clicks, the highest day since Dec. 8.

### Back to the subject: waves 4 to 6 closed, last advent row off the homepage (Dec. 17, 2026)

The owner's order after the read of Dec. 17 (products created Dec. 9 to 16, `analytics/clicks` of Dec. 3 to 16, Clarity exports of Dec. 9 to 16).

- **Risers, clicks in Dec. 3 to 9 against Dec. 10 to 16:** NGTeco 21.5 in digital calendar 4 to 19, Hoocen 15.6 in 6 to 15, Bulldex 21.5 in 4 to 9, JSUSOU 32 in 0 to 7, two new daily planners 0 to 7 and 0 to 6. Total clicks 1,260 and 1,201, on 741 and 798 products.
- **New pages by kind:** planners 481 pages and 111 clicks, paper calendars 1,364 and 156, digital calendars and clocks 134 and 9, outside the subject 824 and 16 (office furniture and equipment 527 and 2).
- **Done:** 19 open wave 6 cells dropped in `data/cells.json`; `ROUTINES.md` has the order ("Back to the subject") and the candidates scan is limited to the subject; `reports/learned.md` has the numbers. The 29 live cells of waves 4 to 6 keep their pages until the verdict of Dec. 21.
- **Homepage:** section 192 ("Most Searched Advent Calendars This Week") switched off, not deleted; no advent row is left on. Backup `home-sections-2026-12-17-before-advent-row-off.json`. The Christmas gift rows (221, 24) stay until Dec. 25.

### Guide rule, nine guides retired, the query ladder pilot (Dec. 17, 2026)

- **Guides read as a whole:** numbers in `reports/learned.md` (2026-12-17). Three types are written (`alternatives`, `price`, `best`), alternatives first; comparison and review guides are no longer written (`ROUTINES.md`, Routine 3, point 6).
- **Retired with a 301, not deleted** (14 or more days old, no session in 14 daily Clarity exports): `daily-vs-weekly-planner` and `how-to-use-a-daily-planner` to `best-daily-planners`; `academic-planner-vs-calendar-year-planner` and `academic-year-weeks` to `best-academic-planners`; `day-designer-academic-planner-review` to `day-designer-alternatives`; `blue-sky-academic-planner-review` to `blue-sky-planner-alternatives`; `how-to-choose-a-planner` to `/categories/planners`; `planner-accessories-guide` to `/categories/planner-accessories`; `how-to-choose-a-wall-calendar` to `best-wall-calendars`. Before that, 106 links to them in 76 live articles were changed to the same targets. Backup `guides-retired-2026-12-17-before.json` (the nine bodies and the 76 old bodies). To bring one back: delete its redirect (`GET redirects`, `DELETE redirects/{id}`), then `enabled: true`.
- **Not touched:** the twelve month pages (`january-calendar` to `december-calendar`; three had visits, the rest are read by season) and the nine comparison and review guides under 14 days old.
- **The query ladder pilot:** `data/ladders.json` holds the four ladders and the Creators API counts, `data/guide-queue.json` has 17 rows with `"lane": "pilot"` at the front, `ROUTINES.md` has the method and the two reading dates (Dec. 24 and 31). `21-inch-digital-calendars-under-150` in the queue is marked thin: the cheapest in-stock 21.5 in screen costs $197.99.
- **Found and left to the morning stock pass:** 9 dead listings in the four categories (3 out of stock, 6 not returned by `getItems`).

## Homepage after Christmas (Dec. 24, 2026)

- Off: section 221 "Christmas Gifts by Kind" and 24 "Gift Ideas for Planner Lovers" (it led to the Christmas gift guide). The advent rows were already off.
- Row 216 is now "Most Clicked Digital Calendars in Stock, Dec. 10 to 23", from the click report; a sold-out product with 22 clicks was left out. Row 219 lost "New This Week" and shows the most clicked in-stock wall calendar of each theme. Row 22 is the most clicked 2027 planners in stock.
- The card "Top score for 2027" sat on a planner scored 4.7 while others score 5.0: the badge now states a fact of the listing. "Highest Fresh Calendars Scores" shows eight 5.0 products that are in stock; one shown before was sold out.
- "Shop by Type" holds six kinds of the subject. The settings as they were: `data/state/home-sections-2026-12-24.json`.

## Homepage and menu rebuilt around what sells (Dec. 27, 2026)

The owner's order: nothing about advent or gifts on the homepage, more of what sells, guides in view.

- **Order of the rows:** boxes, hero, most clicked digital calendars (216), digital calendars by screen size (193), digital calendar guides (217), most clicked 2027 planners (22), planner guides (6), most clicked 2027 calendars (219), types (5), calendar themes (220), "Trending Across the Shop" (196, now a custom row; the suggestion card needs this exact heading), scores (3), finder links (167, 26), "Free Printable Calendars" (4), "New in the Shop for 2027" (25). Off, not deleted: 23, 7, 215, 192, 221, 194, 195, 24, 218, 8.
- **Click rows** come from the click report of Dec. 13 to 26, in stock only, no product twice. When they are refreshed, change the dates in the headings too.
- **The offer box picks its own products** (block `offer-box`, section 7): the largest discounts in the shop, with no setting to choose them. On Dec. 27 it showed three advent books at $0.53, "97% off". Do not switch it on again; section 4 (text) and row 25 (chosen products) replace it.
- **Header menu:** advent calendars, Christmas gifts, notebooks and journals, journaling supplies, guided journals, patriotic, and holiday cards are out (`show_in_menu` false; the pages stay live). One custom link, "Digital Calendars"; five links wrapped over three lines at 1,211 px, so the screen sizes sit in the quick row.
- **Style of a custom header link:** the theme draws it as `a`, the menus as `button`, and the design only styled `button`. The rule that makes them equal is in the `<style>` of `HTML_HOOK_AFTER_HEADER`, because the custom CSS field is full. The same `<style>` hides the advent and journal columns that the theme puts into the Brands and Guides menus and the footer by itself. For the advent season, remove those selectors and set `show_in_menu` back.
- **Do not give category 129 a new parent:** `prune_now.py`, `tidy_hidden.py` and `catalog_fast.py` know a family by its root category (128).
- Backup of the state before: `.cache/shop/backup/home-and-menu-2026-12-27-before.json` in the main checkout (not in git).
- **Reading it:** this change falls inside the test of the two question types (readings Jan. 3 and 10), so a rise or fall on the whole site cannot be credited to either one alone.

## Cleanup: outside the subject and dead pages (Dec. 27, 2026, the owner's order)

8,995 to 7,309 live products. 1,686 hidden with a 301, nothing deleted; together they had 3.5% of all product visits and 0.7% of all retailer clicks.

- **Home and office devices, office furniture:** 699 products, all 26 live categories of the two families, plus `employee-time-clocks` and `wifi-weather-stations`. Eight stayed and moved: five photo frames with a calendar (`digital-photo-frames-with-calendar`), one frame with a click (`digital-photo-frames`), two glass calendar boards (`glass-dry-erase-calendars`).
- **Gifts outside the subject:** 472 products, 17 categories under Christmas gifts (toys, skates, pilates, blankets, mugs, perfume and so on).
- **Season over, no visit and no click:** 165 products (advent 20, the rest gifts and cards). Ramadan countdown calendars and New Year supplies were left out on purpose: their season is still ahead or running.
- **Inside the subject, 21 days or older, no visit and no click:** 350 products. Products in a guide, with our score or seen in search data were left alone.
- **41 of the hidden products had a click** (48 in all). The owner said yes to hiding them too.
- **Waiting:** 989 calendars, planners and clocks 14 to 20 days old with no visit. Read them on Jan. 10; most were added right before the fall of Dec. 17.
- **Text that named hidden products** was cut from 16 category pages and the Christmas gifts text was rewritten. Not a single guide or page linked a hidden product or category.
- **Undo:** each product is in `data/state/pruned.json` with the reason; `PATCH products/{id} {"enabled": true}`, then delete its redirect. The 45 categories are listed in `data/state/closed-categories-2026-12-27.json`. Full backup: `.cache/shop/backup/cleanup-2026-12-27-before/` in the main checkout.
- **Routine 4 of Dec. 27:** this run did the work of `prune_now.py --apply` for those families. Do not hide more in the subject before Jan. 10.
- **Why:** 600 and more pages outside the subject went in on Dec. 11 to 16 and every channel fell from midday on Dec. 17. That is a candidate cause, not a proven one. The readings of Jan. 3 and 10 also carry the guides and the new homepage, so no single change can take the credit.
- **Store niche text (Dec. 28, 2026, the owner's yes):** `PATCH settings/store` `{"niche"}` changed from "Calendars, planners, clocks, advent calendars and Christmas gifts" to "Calendars, planners and clocks". It is the first line of the public `llms.txt` ("a site in the … niche") and steers `categories/fill`: put the season back in before an advent fill. `llms.txt` followed about a minute after `store/clear-cache`.

## Campaign links and guide order (Jan. 1, 2027)

- **Campaign links.** The platform builds every Amazon link itself and ignores a changed offer URL, so a brand campaign's ID never reached Amazon. The last script in `design/footer-scripts.html` now sets the campaign link on the buttons of two products: 10353 (Linkdaze, until Feb. 10, 2027) and 1472 (VALOME undated planner, until Nov. 30, 2027). After the last day it does nothing. To add a product, add `id:[ASIN, campaign, last day]` to `C`, only for an ASIN the campaign itself lists. Checked in Chrome: these two buttons carry the campaign, every other button is unchanged. Side effect: the shop's own click report no longer counts these two products; the GA event `affiliate_click` should still fire (not separately checked).
- **Guide order.** Linkdaze replaced Bigasuo in 256 and YosaToo in 204, and moved up in 181, 292 and 339; Westsee and Okulaku moved up in 204, TOPELOTEK in 181. Facts come from the listings and no score changed. Price guides stay sorted by price.
- **New guides.** 348 `day-clocks-under-50-with-remote` and 349 `hourly-one-page-per-day-planners-under-25`, linked from 246, 182, 317, 313 and their categories.
- **Undo.** Backups in `.cache/shop/backup/`: `footer-before-campaign-links-2027-01-01.json`, `article-<id>-before-order-2027-01-01.json`, `article-<id>-before-link-2027-01-01.json`.

## 30-day growth plan (Jan. 1 to 31, 2027, the owner's yes of Jan. 1)

**Why.** Dec. 25 to Jan. 1: AI assistants brought 46% of the visits that clicked a retailer (38% of their visits click; search engines 19%, direct 9%). In seven Clarity days 71% of ChatGPT landings were product pages, 16% guides, 10% categories; a guide page still takes about 3.5 times the landings of a product page. Planner demand falls after January, digital calendars sell all year.

**Goal.** Digital calendar clicks from about 18 a day (Dec. 26 to 31) to 30 a day by Jan. 31. Read it weekly in `reports/history.csv`.

| When | What |
|---|---|
| Jan. 1 | Product page test (below); guide links on the 26 product pages of guides 348, 349, 204 and 256 |
| Jan. 5 and 7 | Phone product page and guide readings. No template or guide layout change before them |
| Jan. 10 | Import gate. Until then no new product |
| Jan. 15 | Read the product page test. Extend it only if it wins |
| From Jan. 15 | Undated planners; prepare the 2027-28 academic planners for spring |

**Product page test.** Ten digital calendar pages got one more answered question and a comparison table with two or three similar calendars, between `<!--fc-compare-->` markers. Ten pages of similar traffic stay as they are: **do not edit their text before Jan. 15.**
- Treated: 10352, 6075, 10059, 10350, 5115, 5104, 5100, 5097, 9678, 10353
- Control: 9981, 10087, 9661, 10363, 5077, 10351, 9959, 9688, 9989, 10334
- Read on Jan. 15: ChatGPT sessions and retailer clicks per group, Jan. 1 to 14 against the 14 days before. 10353 is read by sessions only, because its button goes straight to Amazon since Jan. 1 and the shop no longer counts its clicks. 10087 was out of stock on Jan. 1; leave it out if it still is. Visits per page are small, so only a clear gap counts. An earlier reading found that page format made no difference inside a family, so no gain is a likely result; then the other 170 or so short pages are left alone.
- Undo: `.cache/shop/backup/product-<id>-before-compare-2027-01-01.json`.

**Digital calendar guides, first step (Jan. 2, the owner's yes).** Search Console, three months without Christmas pages: "alternatives" guides are 4% of the pages and 18% of the clicks, but the wins are planner brands; the digital ones sat at positions 8 to 24. Our Skylight guides said the plan price was not in the listing, so the question people ask most had no answer.
- **Added, from the makers' own sites:** Skylight Plus at $79 a year, which services sync both ways (Google and iCloud only, by Skylight's help page), three-year totals of screen and plan, a table of what the paid plans charge, and the Echo Show 16. Guides 180, 181, 243, 244, 257, 275, 285, 344, 345. Titles and layout unchanged.
- **Prices:** the changed ones in guides 180, 181, 244, 257 and 285 were corrected to Jan. 2.
- **Links:** `<!--fc-brands-->` line on digital calendar product pages (none on the 20 test pages), and guide links on categories 129, 240, 241, 243, 294 and 414.
- **Not done:** guide 297 (Dragon Touch). Its maker's help pages refuse automated reading, so it got no new facts.
- **Baseline positions (Search Console, to Dec. 31):** Skylight alternatives 19.1, Hearth 23.3, Cozyla 10.6, no subscription 10.9, Skylight vs Dragon Touch 9.7. Read Jan. 11, 18 and 25; a guide that has not moved by Jan. 25 gets no more work.
- Undo: `.cache/shop/backup/article-<id>-before-plancost-2027-01-02.json`, `products-brand-links-before-2027-01-02.json`, `categories-guide-links-before-2027-01-02.json` (main checkout).
- When Skylight, Hearth or Cozyla change a plan price, these guides and 328 change together.
