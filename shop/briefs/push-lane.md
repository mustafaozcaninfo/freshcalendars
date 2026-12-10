# Push night (Dec. 10 to 11, 2026): one lane of a parallel run

The owner's order of Dec. 10: a large Christmas and New Year load of products, many sessions at once, nothing left unpublished. The managing session split the work into lanes. You run one lane and nothing else. Read `shop/ROUTINES.md` ("The main rule", "Rules for every routine" and the routine your lane names) first; this page changes only what it says here.

## For every lane

- Start as in "Rules for every routine" 1 (`main`, `state.py pull`, `export FRESHSTORE_TOKEN=dummy`).
- **Eight sessions share the shop API tonight (60 requests a minute in all).** Only your main session calls it, one call at a time, through the tools (they wait on 429). Never run two API jobs at once, never loop a read you do not need. `relink.py` is not run by any lane: the managing session runs it once at the end.
- **Commit and push only with** `python3 shop/tools/push_main.py "<message>"` (it joins state files that two lanes changed). Push after every batch, never at the end only. Do not edit `shop/data/cells.json`, `shop/ROUTINES.md` or `shop/reports/routine-log.md`: your log is `shop/reports/push/<lane>.md` (what went live with counts, what was dropped and why, what is left), your queue is `shop/data/push/<lane>.json`.
- Every content rule stands (rule 5 of "Rules for every routine", the briefs, PLAYBOOK 9). No listing text, price list or key in git. Nothing that was ever live is deleted.
- **Stop starting new work at 02:30 UTC** (the morning check needs the API at 03:17). Finish and publish what is in hand, log the rest, push. Until then do not stop while your lane has work: when a batch is live, start the next one at once.
- Writers and reviewers are Sonnet agents (`model: sonnet`) that read and write files; start all of a batch's agents in one message so they run in parallel.

## Product lanes (P1 to P4)

Routine 2 of `ROUTINES.md`, with these changes:

1. The cells are in `shop/data/push/<lane>.json`, in order. Work in batches of up to four cells (folder `.cache/shop/batches/2026-12-10-<lane>-<n>/`); set each cell's `status`, `cid`, `live` and `products` in the lane file.
2. The cell objects carry `pages`, `per_brand` and `min_price`; copy them into `plan.json`. These are themed 2027 calendars at $10 to $25: the owner accepted that price for this load, so PLAYBOOK 2.4's $15 floor and $60 share do not apply tonight. One version per design still applies: at the hand read of the picks drop color or size copies, 2026-only calendars, anything whose year is not 2027 (16-month calendars that start in 2026 and cover 2027 stay), crude humor, and listings sold on a faith, health or wellness promise.
3. A cell with fewer than 15 picks at the pick is dropped before any writer (status `dropped: <reason>`); do not spend more than two extra queries on it. Once writers have started, every page that passes is published: in the cell's category when 15 or more pass, else in its `fallback`.
4. After the writers, **review agents** (the owner asked for them): one Sonnet reviewer per two output files, told to read each draft against its listing in the input file, correct any number, size, month range or claim the listing does not state, remove outcome claims, delivery promises and prices outside dated tables, check that the title names the theme and the measured facts, rerun `batch.py precheck`, and reply with what it changed. Then your own sample read (step 6) and the apply.
5. Category tops (step 8) for every new category. Skip step 9 (relink). Live check (step 10): one category and one product per cell at 390 px.
6. A top-up cell (it has a `cid`) stops when its category holds 60 live.
7. When your lane's cells are all live or dropped before 02:30 UTC, add cells of the same shape that passed tonight (a theme or format plus a 2027 calendar or planner, not already a category: check `GET categories`) after a supply look (`amazon_creators.search`, 6 pages: 30 or more listings not in the shop), and go on.

## Guide lanes and the score lane

Their task is in the message that started the session.
