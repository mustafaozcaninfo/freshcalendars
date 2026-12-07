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
