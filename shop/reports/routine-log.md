# Routine log

Newest at the bottom. Each scheduled routine adds a few lines here (shop/ROUTINES.md, rule 6).

## 2026-12-07 routine 5: weekly review

- First review, the baseline. Gate green, one of four falling; `"pace": "full"` set in `data/cells.json`. Report: `reports/weekly.md`.
- Readings, Nov. 30 to Dec. 6 against Nov. 23 to 29: base clicks 914 against 694; new products with a click, advent left out, 14.3% against 11.0% (with advent 19.7% against 30.0%, the owner decides which counts); assistant visits 2,505 against 2,495, click-through 38.1% against 40.2%; Bing index 916 against 569.
- `reports/history.csv` and `data/state/` did not exist (no morning check has completed), so clicks, visits and categories were read from the shop API, read only, about 450 calls. Nothing was written to the shop; `state.py push` had nothing to push.
- No cell is live, so no cells were added or dropped and the queue order is unchanged.
- Routine 2, first thing: all 232 digital wall calendars already sit in the size categories opened Dec. 1 (10, 15, 21, 24 to 27, 32 inch). Cells 1 to 3 name existing categories and cell 4 (`large-digital-calendars-24-to-32-inch`) would duplicate two of them; check before `mkcat`. 15 inch holds 100 products and needs a split.
- Next review: judge the Dec. 1 size categories (seven days old by then) and any cell live by Dec. 7.

## 2026-12-07 routine 1 (morning check; first run, started by hand 20:57 UTC)

- **Not done: the stock pass, and so steps 2 to 5.** `shop/data/state/` was empty (the previous machine's state was never pushed), so `stock_pass.py` had to read all 6,431 live products one call at a time to build `asin-map.json`. Measured here: 28 calls a minute single-threaded, about 40 with two threads (the weekly review was reading the same API in the same hour, which is part of why); the full map is over two hours and the tool keeps nothing if it stops.
- Done: shop API 200 (6,431 live products), Creators API answers (10 of 10 ASINs returned). Map seeded for 1,636 of 6,431 products and pushed to `shop/data/state/asin-map.json`. New tool `shop/tools/seed_map.py` (reads only, resumable, two threads under 60 calls a minute).
- Nothing was hidden, reopened, written or published in the shop. No strikes recorded (a first run could only give first strikes anyway). 0 guides repaired, 0 products hidden, 0 reopened.
- Skipped on purpose: `growth_report.py` (it joins clicks to categories through the map; with a quarter of it, most clicks would read as "unknown" and `history.csv` would be wrong) and the Monday steps (`article_prices.py`, `category_guides.py`): no time left in the 100-minute slot.
- **Next run first:** `python3 shop/tools/seed_map.py 75`, then `state.py push` and commit. 4,795 products are left, about two runs. Run `stock_pass.py --apply` only once `seed_map.py` prints `left 0`; before that it would spend the whole slot reading products and save nothing.
- For the owner: if the previous machine still has `.cache/shop/audit/asin-map.json`, `stock-strikes.json` and `stock-hidden.json`, running `python3 shop/tools/state.py push` there and committing `shop/data/state/` ends the seeding at once and keeps the strike and hidden-product history (without `stock-hidden.json` the BACK list stays empty). The Monday price check of the guide tables is owed this week.

## 2026-12-07 setup session (22:55 UTC), read this before the next run

- `shop/data/state/asin-map.json` is now complete: 6,431 of 6,431 live products (22 without an Amazon offer). `seed_map.py` has nothing left to do; the morning check can run `stock_pass.py --apply` and `growth_report.py` from its first scheduled run.
- `stock-strikes.json` and `stock-hidden.json` from before Dec. 7 are lost (the earlier machine is gone); strikes start from zero and the BACK list starts empty.
- `cells.json` corrected after the weekly review's finding: the digital size categories already exist (ids 239 to 243). The 15 inch cell and the 24 to 32 inch cell are dropped; 32, 21 and 10 inch are top-up cells with a `cid`, no `new` and no `from` (so `mkcat` and `move` skip them; `move` would replace a product's categories).
- Owed: the Monday price check of the guide tables (`article_prices.py`), skipped on Dec. 7.

## 2026-12-08 routine 1 (morning check, 03:17 UTC, first full run)

- Base clicks 882 in the last 7 full days against 805 before (+9%); assistant visits 2,293 against 2,651 (-14%): neither alarm line is crossed. `reports/daily.md` and `history.csv` written for the first time.
- Stock pass: 6,409 products checked, 293 dead today, 0 hidden (strikes started from zero, so 251 are first strikes and are hidden tomorrow if still dead), 42 sold-out picks in 45 live guides, BACK list empty. No relink (nothing was hidden).
- Guides repaired, 6 (the day's limit), one pick swapped in each, prices and "prices checked" set to Dec. 8, all pass `article_check.py --live`, published with their heroes kept: `27-inch-digital-calendars` (9657 out, 9665 in), `32-inch-digital-calendars` (9998, 10354), `hatch-restore-alternatives` (5260, 10223), `panda-planner-alternatives` (2203, 2205), `clever-fox-planner-alternatives` (3234, 3268), `large-grid-wall-calendars` (954, 9247). Live check of two at 390 px: 200, one H1, no overflow. One cache clear.
- Left for tomorrow, non-advent first: `best-sunrise-alarm-clocks` and `kids-alarm-clocks` (5260), `leather-journals-for-women` (1080), `christmas-gifts-by-recipient` (11195), `christmas-gifts-for-planner-lovers` (194), then the boxed Christmas card guides (3356, 3380). After those, 23 advent guides with 30 sold-out picks; their season has ended, so they come last.
- Open point: eight guides with a sold-out pick are type `legacy` in the registry (`best-daily-planners` with 194 and 441, `erin-condren-planner-alternatives`, `hobonichi-alternatives`, `daily-vs-weekly-planner`, `academic-planner-vs-calendar-year-planner`, `day-designer-academic-planner-review`, `how-to-time-block-in-a-planner`, all 194; `best-lined-journals`, 1080). The checker has no rules for `legacy`, so a swap there means giving the guide a type and most likely a rewrite; not done by this routine without a decision. Product 194 (a Day Designer daily planner) is in eight guides: if it is back in stock tomorrow most of this list clears itself.
- Not checked: picker rows on category pages (PLAYBOOK 3.5); `stock_pass.py` lists guide picks only. Still owed from Monday: `article_prices.py` and `category_guides.py`.
- Next run first: the stock pass will hide up to 251 second-strike products, so the relink step will run; then the guides above.

## 2026-12-08 setup session (05:10 UTC): Christmas push and early clean, on the owner's order

- Christmas push to Dec. 25 is in `ROUTINES.md`: four cells and four guides a day, ten guide repairs. Two digital calendar cells added at the top of the queue (15 inch with no subscription, as the split of the 100-product 15 inch category; 24 to 27 inch top-up).
- Early clean started with `shop/tools/prune_now.py --apply`: 612 live products hidden with a 301 to their category. Rule: 14 days old or more, no visit, no click ever, not in a guide, in journaling supplies, bullet journals, guided journals, holiday cards, patriotic or advent. The record is `shop/data/state/pruned.json` (kept apart from `stock-hidden.json` so the BACK list does not fill with them).
- **Next morning check first:** run the relink step even if the stock pass hides nothing; the sibling blocks still link the 612 hidden pages.
- Routine 4 on Dec. 13: several journaling categories are now small; merge those under 10 live products as the routine says.

## 2026-12-08 routine 2 (products, Christmas push: four cells)

- Four cells live: `15-inch-digital-calendars-no-subscription` (new, id 259, enabled: 40 moved in, 8 new, 48 live), `27-inch-digital-calendars` (9 new, 40 live), `32-inch-digital-calendars` (6 new, 23 live), `21-inch-digital-calendars` (8 new, 57 live). The old 15 inch category (id 240) fell from 100 to 60 live.
- Counts: 40 moved, 39 picked (2 dropped by hand: a portable TV and a photo frame), 35 imported (2 picks did not import), 31 written and live, 4 rejected by the writers as color copies of a product in the same batch (they stay hidden; ASINs in `data/state/rejected.json`). Batch records: `batches/log/2026-12-08.json` and `2026-12-08b.json`. No scores published, nothing deleted.
- Category tops written for the four cells and for the parent `digital-wall-calendars`. Live check of each category and two products per cell at 390 and 1440 px: 200, one H1, no overflow. IndexNow sent (35 URLs).
- Yield is far under the push target of 80 to 140: the Creators API returned 49 to 84 listings per cell and 39 to 55 of them were already in the shop. The digital size categories are close to what Amazon offers; the next cells in the queue (appointment books, hourly, daily and weekly planners) are new ground and should yield more.
- Open point, moved products: `batch.py move` replaces a product's categories, so the 40 moved pages are in the new cell only and no longer in the parent listing `digital-wall-calendars` (192 live, was 232). Left as the tool does it; the owner or the weekly review decides whether cells should also stay in the parent.
- Open point, state: `state.py push` copies `.cache/shop/audit/asin-map.json` over the map `batch.py move` and `post` write straight into `shop/data/state/`, which undid the move's categories once (restored from `moved.json`). Until the tool is fixed, run `state.py pull` right before `state.py push` after any batch step.
- Open point, the map: products of the size categories opened Dec. 1 carry `cat: digital-wall-calendars` in `asin-map.json`, so `cat_top.py facts` saw only today's products for 27, 32 and 21 inch (9, 6 and 8 listings) and their sibling blocks still name the parent. Open point, listings: 11386 (DAKboard) says 22 inch in the title and 24 in. in its details; 11375 (BSIMB) says no subscription fees and names paid features; both pages state the conflict.
- Relink, both runs finished: 1,268 pages rewritten after cells 1 and 2 (mostly the links to the 612 pages hidden by the early clean) and 771 after cells 3 and 4, every write 200, cache cleared. The morning check's relink should now find little to do.
- Next run first: `appointment-books-15-minute-slots` and `half-hour-hourly-planners` (both split `hourly-planners`, 153 live), then `one-page-per-day-planners` and `letter-size-weekly-planners`. 10 cells are open, so no refill was due.

## 2026-12-08 setup session (06:15 UTC): early clean finished

- 612 products hidden, 612 redirects, record in `shop/data/state/pruned.json`. One cache clear.
- `state.py push` fixed: for a product both copies hold, the git copy of `asin-map.json` now wins on push (`batch.py move` and `post` write it directly), so the pull-before-push workaround from the products run is no longer needed.

## 2026-12-08 routine 3 (guides, Christmas push: four guides)

- Four guides published, all pass `article_check.py` with live stock, each with a picker table first, four or more question headings and a price table dated Dec. 8: `15-inch-digital-calendars-no-subscription` (best, 10 products, id 256, for the new cell), `skylight-calendar-max-alternatives` (alternatives, 9 products of 24 to 27 inches, id 257), `digital-calendar-gifts-for-grandparents` (gift, 11 products whose listings name grandparents or seniors, id 258), `planner-gifts-under-25` (price, 11 dated 2027 planners, id 259). 1,630 to 1,910 words each.
- Linked in: `category_guides.py` rewrote six category bottoms; one sentence with a link added to `15-inch-digital-calendars`, `skylight-calendar-alternatives`, `digital-calendars-without-subscription` and `christmas-gifts-for-planner-lovers` (backups in `.cache/shop/backup/`). `--sync` done, `--orphans` lists none of the four. Live check of all four at 360 and 1440 px: 200, one H1, no overflow. One cache clear.
- Open point, the second cell slot: only one of the four cells of Dec. 8 had no guide (27, 32 and 21 inch have theirs since Nov. 28). The slot went to the Skylight Calendar Max alternatives page for the 27 inch cell (standing decision 2: digital calendars grow through guides). Say so if the slot should stay empty instead.
- Open point, the original in the alternatives page is described from its retailer listing only; Skylight's plan price and start date were not confirmed from the maker's page and are left out. Dragon Touch 5428 says 15 inch in its title and 15.6 in a bullet; the page states the conflict.
- Catalog read for this run: 672 products (digital calendars and 2027 planners), not the whole shop; `.cache/shop/audit/products-now.json` is that subset.
- Next run first: guides for the cells Routine 2 opens on Dec. 9 (`appointment-books-15-minute-slots`, `half-hour-hourly-planners`, `one-page-per-day-planners`, `letter-size-weekly-planners`), then two Christmas guides not yet written: digital calendars as a gift for a family with children, 2027 planner gifts by layout.

## 2026-12-08 setup session (19:30 UTC): test wave 1, on the owner's order

- Twelve test cells added to `cells.json` after the four planner cells (`"test": "wave-1"`): large print planners, large print wall calendars, family organizer calendars, character wall calendars, trivia and word-a-day calendars, yearly wall planners, Easter countdown, Valentine's countdown, Ramadan countdown (top-up, id 234), digital photo frames, kids' OK-to-wake clocks, event countdown clocks. Rules: `ROUTINES.md`, Tests.
- The products routine is started by hand several times tonight (four cells a run, one run at a time) so the wave is live before the morning check of Dec. 9.
- Character wall calendars and trivia calendars carry `must: 2027` only: read the pick list and drop what is not licensed or not a page-a-day. Photo frames: drop anything that is a digital calendar. OK-to-wake clocks: no sleep outcomes in the text.

## 2026-12-08 routine 3 (guides, second firing at 19:45 UTC: nothing published)

- This was a second start of the guides routine on the same day. The 09:11 run already published the day's four guides (Christmas push count), so no new guide was written: the file sets the count per day and does not decide a second run, and the smaller action was taken. Say so in `ROUTINES.md` if a hand-started run should add guides beyond the day's four.
- No cell was waiting either: the products routine was mid-run on the shop API (categories 260 `appointment-books-15-minute-slots` and 261 `half-hour-hourly-planners` created at 19:42 UTC, still hidden with 0 products). Their guides belong to the next run. Step 3 (upgrading old guides) stays closed until the Dec. 12 and 19 readouts.
- Checked instead: `article_check.py --sync` (258 guides, registry unchanged) and `--orphans`: none of today's four is listed (`15-inch-digital-calendars-no-subscription`, `skylight-calendar-max-alternatives`, `digital-calendar-gifts-for-grandparents`, `planner-gifts-under-25`); all four read enabled from the API. A plain page fetch from this session got 403 from the shop's bot protection, so no second live check was made.
- Open point: `--orphans` lists older price and alternatives guides that no other guide links to, among them `leuchtturm1917-alternatives`, `time-timer-alternatives`, `sunrise-alarm-clocks-under-50` and `wall-clocks-under-25`. These are the types that earn landings (standing decision 5); one link each from a guide of the same family would fix it. Not done here: it is not a step of this routine.
- Open point: the 09:11 run published one `gift` guide (`digital-calendar-gifts-for-grandparents`) before standing decision 5 was written at 19:42 UTC. It stays as it is; the "two Christmas guides not yet written" in that run's log (gift for a family with children, planner gifts by layout) are gift guides and are dropped under the new rule.
- Cost to note: `--sync` reads every guide once (about 260 API requests); it ran while the products routine was working. Nothing failed here, but a hand-started guides run next to a products run shares the 60 a minute.
- Next run first: guides for the planner cells that are live and not a test (`appointment-books-15-minute-slots`, `half-hour-hourly-planners`, then `one-page-per-day-planners`, `letter-size-weekly-planners`), then two of type `price` or `alternatives`: uncovered bands in the registry are 2027 weekly, monthly and hourly planners by price and digital calendars under $200; planner brands without an alternatives page need a product page with clicks in `reports/daily.md`.
