# Shop production line: what we add and how each page is built

The rules every product batch, category and guide follows from Dec. 6, 2026. `README.md` is the log of what was done and measured; this file is the decision that came out of it. Each rule names its evidence and how sure it is:

- **measured**: read from our own logs (Cloudflare AI Crawl Control, Clarity, the shop's analytics).
- **correlation**: seen in our data, cause not shown. Kept as a rule because it costs little.
- **in test**: a treated and a control group exist; the readout date is given. Do not widen it before that date.
- **setting**: a threshold we chose. Change it when a readout says so.

Change a rule here first, then the briefs and tools that carry it (last section).

## 1. How the channel works

1. ChatGPT is the main source: 350 to 400 visits a day, and 38 to 43% of them click through to the retailer (measured).
2. OpenAI's crawler does not read the sitemap or `llms.txt`. It reads category pages (about 560 requests a day) and follows the links on them (measured). A page it cannot reach from a category page, a sibling block or a guide does not exist for it.
3. A category page shows 60 products and its HTML has no link to page two (measured). Product 61 and later are reachable only through sibling blocks and guides.
4. ChatGPT sends people to product pages, almost never to the homepage (5 of about 3,400 sessions, measured).
5. Amazon's review count and star rating make no difference to whether a product page is visited (correlation, 4,692 products).
6. What does go with a visit (correlation): a published Fresh Calendars Score (31 to 34% visited against 8 to 14%), a place in a guide (about double), five or more listing bullets (about triple), a price of $60 or more (21% against 11% under $15). The Score is the largest of these and is detailed in rule 4.7.
7. Guides (correlation, 193 guides): with a picker table 55% visited against 18%; four or more question headings 56% against 15%; 1,600 words or more 44% against 3% under 1,100. On Google the most clicked guides are the "alternatives" pages.
8. Visitors scroll about 17% of a page (measured). What is not at the top is not read by people; the crawler reads all of it.

## 2. What we research and add

**The subject.** A product belongs when it ties to a date, a time or planning: calendars, planners, clocks, timers, journals, countdowns, planning boards, dated gifts. An adjacent area is opened as a test (section 7), never as a bulk load. Not added: wearables and anything sold on a health promise, general electronics, furniture, and the reject list of the product brief (adult, alcohol, tobacco, CBD, weapons, supplements).

**The filter, in this order** (Creators API, `tools/amazon_creators.py`):

1. Sold on Amazon US today with a price, stock `IN_STOCK` or `IN_STOCK_SCARCE`, and a real picture (not the blank image `/I/01RmK+J4pJL`).
2. Five or more listing bullets. Three or four only for a brand a shopper searches by name (rule 1.6).
3. The listing title carries a measured fact: a size, a count, a year or a range. A page that cannot put a number in its title cannot answer a detailed question.
4. Price (setting, from 1.6): at least 40% of a batch at $60 or more; nothing under $15 unless a guide needs it as its low-price pick.
5. Not a near-copy of a product already in the shop (same maker and design, other color or pack size): one version per design.
6. Dated products: the coming year or later. Seasonal products: live at least 14 days before the last day Amazon delivers for the occasion, or not this year.

**Batch size and pace** (setting): 300 to 400 products a week while the two-week gate (section 8) stays green. Halve it when the gate turns red.

**A brand is the first word of the listing title**, never a substring match.

## 3. Categories

1. **No category passes 60 live products** (1.3). Before a batch would push one past 60, split it by a fact shoppers filter on (size, format, year, price band, recipient) and move products so each part holds 15 to 60. On Dec. 5, 21 categories were over 60, with 904 products past page one: split these first.
   **How to split (measured Dec. 7, 2026):** by the fact a shopper puts in the question, because an assistant matches the question's words to the page title: screen size, slot length, page size, layout, date range, "no subscription". Each part is a *cell* in `data/cells.json`; routine 2 of `ROUTINES.md` opens two a day, moving the matching products out of the parent and adding new ones.
2. **A new category opens with 15 or more products**, a title in the searcher's words, and the full top block of rule 3.3 on day one.
3. **The top of every category page** (in test on 20 pages since Dec. 5; readouts Dec. 12 and 19; new categories get it from the start because it costs one writer pass):
   - an answer paragraph of 60 to 100 words: what to check when choosing here and which kind suits whom, naming two or three products with the listed fact that decides each;
   - a picker table of five or six rows, "If you want / Pick / Why, from the listing", each row a different product and a different need;
   - three reader questions below the grid, each with the subject in it, answered from the listings read.
   Markers `<!--fc-cattop-->` in `content_top` and `<!--fc-catq-->` in `content_bottom`. Brief: `briefs/category-page.md`.
4. **The default listing order stays "newest"** so a new product is on page one where the crawler reads (measured: 57 of 57 new weekly planners visible after the change, 0 of 57 before).
5. Picker rows name only products in stock that day. The daily stock pass lists a sold-out row for repair like a guide pick.

## 4. Product pages

Built by `tools/product_apply.py` from a writer's draft; brief `briefs/product-page.md`. The model:

1. **Title:** 35 to 70 characters, the kind first, then a measured fact whenever the listing title has a number. **Summary:** its first sentence repeats a number of the title (the page format rule, enforced by the tool).
2. **Five highlights**, a **spec table** of five to nine rows whose last row names what the listing does not state, **three sections** (who it suits, who should skip it, one question).
3. **Two more reader questions** (`questions` in the draft; in test on 252 pages since Dec. 5 against the odd-id half of batches 3 to 5). New products are written with them: five answers per page instead of three.
4. **Every number on the page appears in the listing.** No price, no computed or converted figure, no "tested", no outcome claim, no condition names.
5. **Sibling block:** eight links to the next products of the same category and one to the category (`tools/relink.py`). Run it after every batch and every wave of hides; it writes only pages whose block changed.
6. **In a guide within the week** (1.6): each category a batch touches gets a new guide or an update of its guide that shows the strongest new products.
7. **Our review (the Fresh Calendars Score) is the strongest lever on a product page, so the queue is part of every batch** (correlation, read Dec. 6, 2026 over 14 days of ChatGPT landings):
   - 279 scored products: 32% visited, 0.73 sessions each. The 1,474 unscored products of the same launch days: 12% and 0.23. About three times, and it holds inside each band: five or more bullets 0.75 against 0.24; $30 or more 1.21 against 0.25; under $30 0.70 against 0.22.
   - **It is not "always".** 190 of the 279 scored pages had no ChatGPT session in those 14 days. By category the scored group was ahead in 13 of 21 and behind in 7: it wins in weekly, hourly, monthly and daily planners, wall and desk calendars and journals; it does nothing in supplies nobody asks an assistant about (pens, washi tape, stickers, decorative paper), and it was behind in dated and undated planners.
   - **The height of the score does not matter:** 4.4 (1.46 sessions) did better than 5.0 (0.54) and 4.7 (0.51). What counts is that the page carries a review with a method behind it. So a score is never raised, and a product is not held back for scoring 4.0.
   - **Not proof yet:** the scored products were the first ones picked, not a random half. The next products scored are a random half of the eligible ones in a batch, the other half the control, read after 14 days.
   - **Rule:** after each batch, every product in a planner, calendar, journal or clock category with a complete listing goes through the rating method (`ratings/METHODS.md`). Supplies are not queued. A score is published only with Jessica Hartwell's approval and only at 4.0 or more; it is never raised by hand.
8. **Not a rule yet:** a "this product and its three closest" comparison table. Pilot it on half of one batch, only where three or more cells are filled, and read it for two weeks before adding it here.

## 5. Guides

The `shop-article` skill has the full method and the checker. What the data added, for every new guide:

1. The answer in the first paragraph after the disclosure, then a **picker table** before anything else.
2. **Four or more question headings** in the words a shopper types.
3. **1,100 words at least**, whatever the type's lower limit says; aim for 1,600 where the products give that much to compare (1.7).
4. **Types to favor:** alternatives to a named brand (the Google winners) and price bands, as long as five or more qualifying products exist.
5. A pick is in stock on the day of publishing. A sold-out pick is replaced the same week (`.cache/shop/prune/art4/` is the working pattern); a guide that falls under five products is restocked or merged.
6. Upgrading the older guides waits for the Dec. 12 and 19 readouts of the upgrade test (31 treated, 42 control).

## 6. Keeping it true

- **Daily stock pass** (`tools/stock_pass.py --apply`): hides a product on its second dead day with a 301 to its category, never one a live guide shows; lists guide and picker picks for repair.
- **After hides:** `tools/relink.py --apply`, then one cache clear.
- **Weekly:** `tools/article_prices.py` for stale price tables.
- One cache clear per batch, never per change. Only the main session calls the shop API.

## 7. Opening an adjacent area

One test per area: about 100 products that pass section 2, one or two categories with the top block, two guides. After 14 days compare ChatGPT sessions per product and the click-through rate with the core categories of the same age. At half the core rate or better the area grows by the normal weekly pace; below that it gets no more products and its pages stay as they are.

Seasonal areas (gifts, countdowns for other holidays) are judged on their own season, and are not counted as steady income.

## 8. The gate, every two weeks

Read from Clarity, the shop's analytics and Bing or Google:

- share of products added in the last 14 days with at least one ChatGPT session, against the batch before;
- ChatGPT sessions outside seasonal pages, per day;
- retailer click-through of AI visits (38 to 43% is the base);
- share of last month's new pages indexed (60% is the floor, from the `shop-article` skill).

Green: keep or raise the pace. Two of four falling: halve the pace and spend the time on categories over 60, guide repairs and the Score queue.

## 9. Never

No hidden text or pages that show crawlers something visitors do not see. No asking ChatGPT about our own pages. No fake discounts, invented reviews or popularity claims. No "tested" or "hands-on". No health, faith, money or productivity outcomes; no condition names in titles or headings. Amazon US only; the disabled merchants, the platform's review stars and "Curated products only" stay as the owner set them. No working around a bot block.

## Where each rule is carried

| Rule | Carried by |
|---|---|
| Product filter (2) | the batch's `pull.py` and `build.py` in `.cache/shop/<batch>/`; copy the last batch's and keep the filters |
| Product page (4.1 to 4.4) | `briefs/product-page.md` (working copy the writers read: `.cache/shop/PRODUCT-AGENT.md`; edit one, copy to the other), checked by `tools/product_apply.py` |
| Category top (3.3) | `briefs/category-page.md` |
| Sibling block (4.5) | `tools/relink.py` |
| Guides (5) | `.claude/skills/shop-article/SKILL.md`, `tools/article_check.py` |
| Stock (6) | `tools/stock_pass.py` |
| Daily production (2, 3, 4.5, 5, 6, 8) | `ROUTINES.md` (five scheduled routines), `tools/batch.py`, `tools/cat_top.py`, `tools/growth_report.py`, `tools/prune.py`, `tools/state.py`, the cell queue `data/cells.json` |
