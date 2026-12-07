# Shop weekly review, Dec. 7, 2026

Week read: Nov. 30 to Dec. 6 (seven full days) against Nov. 23 to 29. This is the first review, run on the day the routines were set up, so it is the baseline the next ones are measured against.

**Gate: green. Pace: full** (40 to 70 new products a day). One of four readings fell.

## The four readings

| Reading | This week | Week before | Result |
|---|---:|---:|---|
| Base clicks (everything except advent) | 914 | 694 | green, up 32% |
| Products added 7 to 14 days ago with at least one click, advent left out | 14.3% (232 of 1,628) | 11.0% (66 of 601) | green |
| Assistant visits, and share that clicked a retailer | 2,505 and 38.1% | 2,495 and 40.2% | red: visits flat, click-through down 2.1 points |
| Pages in Bing's index | 916 (Dec. 6) | 569 (Nov. 29) | green, up 61% |

How to read them:

- **Base clicks.** 85 of this week's base clicks and 314 of last week's were on products that have since been hidden, and their family is no longer known; some of those were advent calendars. Counting only clicks on products still live, the base is 829 against 380. It rose either way. Inside the week it slid from 158 on Nov. 30 to 101 on Dec. 6, so next Monday's reading starts from a lower daily level.
- **New products with a click.** With advent included the share fell, 19.7% (488 of 2,473) against 30.0% (434 of 1,448). The earlier group was 58% advent calendars added at the season's peak, and ROUTINES.md says a season is judged on its own season, so I called this reading on the base. **If you want advent counted, this reading is red, two of four fall, and the pace should be half.** That call is yours; see the last section.
- **Assistants.** 38.1% is the low edge of the 38 to 43% band PLAYBOOK 8 calls normal. Search engines sent 682 visits (564 the week before) and 21% of them clicked a retailer.
- **Bing.** Clicks from Bing itself stay near zero (10 in the week); the count matters because ChatGPT search draws on it.

## Clicks by family, Nov. 30 to Dec. 6

| Family | Live products | Clicks | Per 100 products | Week before |
|---|---:|---:|---:|---:|
| Digital calendars | 232 | 174 | 75 | 68 clicks |
| Advent | 1,764 | 802 | 45 | 985 |
| Planners | 896 | 351 | 39 | 125 |
| Calendars | 554 | 81 | 15 | 46 |
| Clocks and timers | 620 | 74 | 12 | 33 |
| Gifts and Christmas | 641 | 72 | 11 | 42 |
| Journals and supplies | 1,724 | 77 | 4 | 66 |

Planner clicks almost tripled in a week; that is the New Year season starting. Advent is past its peak (209 clicks on Nov. 29, 64 on Dec. 6).

## Cells: best and worst

No cell from the queue has gone live yet, so there is nothing 7 days old to judge and no cells were added or dropped. Two things stand in for it this week.

The screen-size categories under Digital Wall Calendars were opened by hand on Dec. 1 (six days ago). Clicks per product in the week, against 0.75 for the parent:

| Category | Products | Clicks | Per product |
|---|---:|---:|---:|
| 15 inch | 100 | 94 | 0.94 |
| 21 inch | 49 | 46 | 0.94 |
| 32 inch | 17 | 10 | 0.59 |
| 10 inch | 35 | 16 | 0.46 |
| 24 to 27 inch | 31 | 8 | 0.26 |

Best three: 15 inch, 21 inch, 32 inch. Worst three: 24 to 27 inch (about a third of the parent), 10 inch, 32 inch. These are an early look, one day short of the rule's seven, so they changed nothing in the queue.

The parents the planner cells will split, clicks per product: daily planners 0.59 (87 products), hourly 0.58 (153), weekly 0.54 (143), monthly 0.41 (109).

Thirty categories of 15 or more products (892 products, mostly gift kinds, supplies and three themed wall-calendar kinds) had no click in the week. Routine 2 adds nothing to them.

## What the routines do this week

- Pace stays full: two cells a day. `cells.json` now carries `"pace": "full"`.
- The queue order is unchanged. New Year planners are in season and nine of the thirteen open cells are already 2027 planner cells; the four ahead of them are digital calendars, the family with the most clicks per product.
- Next Monday the first real cell readings are due, and the Dec. 1 size categories will have their seven days.

## Open points for the routines

- **The first four cells may already exist.** All 232 digital wall calendars already sit in a size category (10, 15, 21, 24 to 27, 32 inch), opened Dec. 1. The cells `15-inch`, `21-inch` and `10-inch` name those same categories, so Routine 2 will find little to move. The fourth cell, `large-digital-calendars-24-to-32-inch`, would open a new category beside the existing 24 to 27 inch (31 products) and 32 inch (17). I left the queue alone; Routine 2 should check this before creating anything.
- **15 inch holds 100 products**, over the 60 a crawler sees. It needs its own split (for example by subscription terms).
- **No click history is saved yet.** `shop/reports/history.csv` and `shop/data/state/` do not exist because the morning check has not completed a run; the routine log was empty. This review read clicks, visits and categories directly from the shop API (read only) and saved nothing to the state folder.
- Search Console has no weekly shop total in `docs/desk/search-console.json`, only top pages, so Google is not part of the gate.

## Only the owner can decide

1. **Advent in reading 2.** Counted with advent the gate is red and the pace halves. I kept full pace; say so if you want half.
2. **Score approvals.** 282 drafted scores of 4.0 or more (`shop/batches/rev2/scored.json`) wait for Jessica Hartwell's approval.
3. **Associates order report.** Without it nobody knows earnings per click, so the families are ranked on clicks alone.
4. **The 24 to 32 inch cell**: merge the two existing large-screen categories into it, or drop the cell.

Method: clicks from the shop's click log joined to each live product's category; visits from the shop's visit log with the owner's own direct visits left out, as `tools/growth_report.py` does; Bing from `docs/desk/bing-shop.md`. The platform still changes a day's count for two or three days.
