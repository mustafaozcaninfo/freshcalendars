# Routine log

Newest at the bottom. Each scheduled routine adds a few lines here (shop/ROUTINES.md, rule 6).

## 2026-12-07 routine 5: weekly review

- First review, the baseline. Gate green, one of four falling; `"pace": "full"` set in `data/cells.json`. Report: `reports/weekly.md`.
- Readings, Nov. 30 to Dec. 6 against Nov. 23 to 29: base clicks 914 against 694; new products with a click, advent left out, 14.3% against 11.0% (with advent 19.7% against 30.0%, the owner decides which counts); assistant visits 2,505 against 2,495, click-through 38.1% against 40.2%; Bing index 916 against 569.
- `reports/history.csv` and `data/state/` did not exist (no morning check has completed), so clicks, visits and categories were read from the shop API, read only, about 450 calls. Nothing was written to the shop; `state.py push` had nothing to push.
- No cell is live, so no cells were added or dropped and the queue order is unchanged.
- Routine 2, first thing: all 232 digital wall calendars already sit in the size categories opened Dec. 1 (10, 15, 21, 24 to 27, 32 inch). Cells 1 to 3 name existing categories and cell 4 (`large-digital-calendars-24-to-32-inch`) would duplicate two of them; check before `mkcat`. 15 inch holds 100 products and needs a split.
- Next review: judge the Dec. 1 size categories (seven days old by then) and any cell live by Dec. 7.
