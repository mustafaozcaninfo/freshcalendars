# Shop routines: what runs every day without anyone asking

Set up Dec. 7, 2026 by the owner's order: the shop grows by products, in the families that get clicked, and the work runs on a schedule. Five scheduled tasks start a fresh cloud session each; every session reads this file first and does exactly its routine. `PLAYBOOK.md` holds the rules, `README.md` the log, this file the daily procedure.

## The main rule (the owner's order of Dec. 9, 2026; every routine and every session follows it, and where another section disagrees this one wins)

**Measure, sort, act, write down what was learned. Use what the shop already has before adding anything.**

**1. One number.** Every family, category, cell and guide type is read by clicks per 100 pages in the last 7 full days (`reports/daily.md`); for guides and for ChatGPT, landings per page (Routine 5). Earnings follow clicks, so nothing else decides.

**2. Four states, one action each.** Routine 5 sets the state of every family and cell each Monday and writes the table in `weekly.md`.

| State | Reading | Action |
|---|---|---|
| Grow | 15 or more, steady or rising against the week before | split its categories over 60, top up, write `best`, `price` and `alternatives` guides, open sibling cells |
| Hold | 5 to 14 | no new products or guides; keep stock and prices right; one retest by a split if the shape fits |
| Harvest | 15 or more but falling two weeks running, or out of season (advent after Dec. 1) | add nothing, keep the pages live and in stock, hide sold-out ones, reopen four weeks before its season |
| Clean | under 5 | add nothing; hide pages with no visit at 14 days (`prune_now.py`), merge categories under 10 live |

**3. The order of work, cheapest first.** A routine takes the first step that has work and moves to the next only when it is empty:

1. Put back what is already written: hidden products that have their text and are in stock again, in a Grow family (no writing cost).
2. Split what is live: categories over 60 in a Grow family, by a fact in the listings (moves, no writing).
3. Clear what is imported and unwritten: a hidden product with no text and no visit, imported more than a day ago, is deleted (no URL of it was ever live). The next pick imports it again if it passes the filters, so nothing is lost and the pick stops counting it as "already in the shop".
4. Guides of the three types that earn, in Grow families.
5. New products, only in Grow families and in shapes that passed a test.
6. Tests: one small category per new shape, at most twelve open at a time (Tests, below).

**4. Scores and reviews.** A Fresh Calendars Score is published only on products in Grow families that have clicks, at 4.0 or more. The owner relayed a standing approval on Dec. 9, 2026: a score that passes the method and its checker (`ratings/METHODS.md`, `batches/rev2/check.py`) at 4.0 or more is published without asking again and listed in `ratings/approved-<date>.md`. A score is never raised by hand and a score under 4.0 is not shown. No invented reviews, no platform stars touched.

**5. Learning is written down.** Each Monday Routine 5 adds dated lines to `shop/reports/learned.md`: what the week proved, what it disproved, and the rule that changed. A rule in this file changes only with a line there that gives the numbers. A session that finds this file and `learned.md` disagreeing fixes this file.

**6. Channels.** ChatGPT and other assistants are the first channel and product pages are what they read; search engines are the second and are read weekly (Bing index, Search Console rows). When one channel falls 30% week on week, Routine 5 says so in the first line of `weekly.md` and no volume is added until the cause is named.

**7. The hidden shelf holds three kinds only**, each with a record in `shop/data/state/`: pages cleaned for no visits (`pruned.json`, 301 to the category), written pages that are sold out (`stock-hidden.json`, 301, reopened when back in stock in a family that is not Clean), and the writers' rejects of the last seven days. Anything else hidden is cleared every Sunday by Routine 4: `python3 shop/tools/hidden_read.py`, then `python3 shop/tools/tidy_hidden.py` (report) and `--apply`. Deleting is allowed for one case only: a product that was never written and never visited (the owner's order of Dec. 9, 2026). A page that was ever live is hidden with a 301, never deleted. Hidden categories with no products that no open cell names are deleted in the same pass (edit `EMPTY_CATS` in the tool).

## Why these routines (the evidence, read Dec. 7, 2026)

- The fall from 356 clicks a day (Nov. 29) to 169 (Dec. 6) was the advent season ending: advent 236 to 64, everything else 115 to 101. The base is flat, so the base is what the routines must raise.
- Clicks per 100 live products in a week: digital calendars 69, advent 41, planners 36, calendars 15, clocks 13, journals and supplies 4. Pilates sets, blankets, toy trains, washi tape, pens and sticky notes: zero.
- ChatGPT sent 864 sessions to 537 different pages in three days: it matches a detailed question to the one page whose title carries its words ("no subscription" in a digital calendar title: 21% visited against 11%). Questions and word count made no difference inside a family. So the lever is **coverage**: one page per answerable question, reachable from a category page of 60 products or fewer, in Bing's index.
- The best categories are far over 60 (digital wall calendars 232, hourly planners 153, weekly 143, monthly 109), so most of their products are invisible to the crawler (PLAYBOOK 1.3). Splitting them by the fact shoppers filter on is the first job.

## Rules for every routine

1. **Start:** `git fetch origin main && git checkout -B main origin/main` (a scheduled session can start on a detached HEAD or on a `claude/...` branch; the routine works on `main`), then `python3 shop/tools/state.py pull`. The shop API key is injected by the session's proxy: `export FRESHSTORE_TOKEN=dummy`. Check access with the one-liner in `HANDOFF.md` section 1. If the shop API or the Creators API does not answer, write that into `shop/reports/routine-log.md`, commit and stop; never work around it.
2. **Only the main session calls the shop API** (60 requests a minute, shared with the other routines; they are scheduled apart, so never run long past your slot: stop cleanly at 100 minutes and log what is left). Writers are Sonnet agents that read and write files.
3. **Nothing is deleted.** A product leaves the shelf by `enabled: false` with a 301 to its category. Merchants, tracking ids, platform settings, the platform's review stars and "Curated products only" are never touched. Amazon US only.
4. **Scores are never published by a routine** (Jessica Hartwell's approval, through the owner). A routine may draft them (`batches/rev2/`).
5. **Content rules** are the briefs' and PLAYBOOK section 9: every number from the listing, no prices outside dated tables, no health, sleep, stress, focus, faith or money outcomes, no condition names, no "tested", no delivery promises, no hidden text.
6. **End:** `python3 shop/tools/state.py push`; append three to eight lines to `shop/reports/routine-log.md` under a `## <date> <routine>` heading (what was done, counts, what failed, what the next run should do first); commit only `shop/` files (state, batch log, registry, reports, cells) with a message that starts `shop(routine):`; `git pull --rebase origin main` and `git push origin HEAD:main` (retry up to four times on a network error). If the push is refused with 403 "not in this session's authorized repository set", the scheduled task has lost its repository: write that in the final message; the owner selects the repository on the task again. Never force-push, never `wrangler`, never touch `apps/`, `packages/`, `docs/` or `.github/`. Listing text (titles, bullets, prices) stays in `.cache/`.
7. **When something looks wrong, do less.** A tool that exits with a fault ("more than 8% read as dead") is right: log it and stop that step.

## Routine 1: morning check (daily)

1. `python3 shop/tools/stock_pass.py --apply`. Then `rm -f .cache/shop/relink/live.json .cache/shop/relink/done.json && python3 shop/tools/relink.py --apply` only if it hid anything.
2. Guide picks it lists under ARTICLES: replace each sold-out pick in its guide with an in-stock product of the same category (the `shop-article` skill, section 8; the product's listing is read from the API by the main session and handed to one writer per three guides; `article_check.py`, then `article_publish.py` with `"image": "existing"`). A guide left with fewer than five products is merged into the nearest guide with a 301. At most six guides a day; the rest are listed in the log for tomorrow.
3. Products under BACK (hidden earlier, in stock again): reopen (`enabled: true`, delete the redirect) only if their category earned a click in the report's last 7 days.
4. `python3 shop/tools/growth_report.py` writes `shop/reports/daily.md` and `history.csv`. Read it: if base clicks fell more than 25% against the 7 days before, or assistant visits halved, say so in the first line of the log entry. The assistants alarm is read without advent (managing session, Dec. 10: the fall of 32% in the week to Dec. 9 was advent alone, 145 ChatGPT landings a day on Dec. 4 to 40 on Dec. 10, while everything else went from 168 to 176): split the ChatGPT landings of `docs/desk/clarity.json` by "advent" in the URL and raise the alarm only when the rest halves.
5. Mondays, and on any day while the log still says the price check is owed: `python3 shop/tools/article_prices.py`, refresh the tables it lists as CHANGED or DUE (at most eight guides), and `python3 shop/tools/category_guides.py`.

## Routine 2: products (daily, the main one)

The unit of work is a **cell**: one category named for the fact a shopper filters on (a screen size, a slot length, a page size, a date range), holding 15 to 60 products. The queue is `shop/data/cells.json`. Each run takes the first four cells with `status: open` (see "Pace" below: three runs a day).

1. Write `.cache/shop/batches/<date>/plan.json` from the two cells (copy the cell objects; the format is in `tools/batch.py`).
2. `python3 shop/tools/batch.py mkcat <folder>` creates the new categories hidden.
3. `python3 shop/tools/batch.py move <folder>` (dry run), read the list, then `--apply`: live products of the oversized parent whose title names the cell's fact move in.
4. `python3 shop/tools/batch.py pick <folder>`. Read the printed picks; delete from `groups.json` what is not this kind of product. A cell that ends with fewer than 15 products (moved plus picked) is not opened: move its products back by hand, mark it `dropped` with the reason, take the next cell. **This is the only point where a cell is dropped: before any writer has read a listing.** Once the writers have started, no approved page is thrown away (the owner's order of Dec. 10, 2026): if fewer than 15 pages pass, publish the passed pages in the cell's `fallback` category (an enabled category of the same kind; when the cell names none, the enabled category under the cell's `parent_id` that fits best, else the parent itself), with `batch.py cats` and `post` pointed at that category, delete the cell's own empty hidden category, and mark the cell `dropped: folded into <fallback>, N pages` (a test cell folded this way counts as failed for supply, not for clicks). The pages are in the shop before the run ends; drafts are never left only in `.cache`.
5. `python3 shop/tools/batch.py fetch <folder>`, then one Sonnet writer per `inNN.json`: "Read `<folder>/TASK.md` and follow it. Input `<folder>/inNN.json`, output `<folder>/outNN.json`."
6. Read a sample of every output against its input, and scan all outputs for outcome claims and delivery promises. Then `batch.py cats <folder>`, `python3 shop/tools/product_apply.py <folder>` and `--apply`, `batch.py post <folder>`.
7. Enable each new category that holds 15 or more live products (`PATCH categories/{id}` `{"enabled": true}`).
8. Category tops for the new cells and for the parent they were split from: `python3 shop/tools/cat_top.py facts <slugs>`, one writer (`briefs/category-page.md`, check with `cat_top.py check`), `cat_top.py apply <slugs> --apply`.
9. `rm -f .cache/shop/relink/live.json .cache/shop/relink/done.json && python3 shop/tools/relink.py --apply`.
10. Mark the cells `live` with the date and the product count in `cells.json`. Live check of one category and two products per cell at 390 and 1440 px (`tools/ui_shot.mjs`): status 200, one H1, no overflow.
11. **Keep the queue full.** When fewer than six cells are open, add six more at the end, in this order of preference: (a) a category over 60 in `reports/daily.md`, split by a fact that appears in many of its product titles; (b) a fact shoppers ask for in the family that has the most clicks per product; (c) a fact from `shop/data/google-suggest-filtered.json` or `longtail-targets.json` that no category covers. Families with under 5 clicks per 100 products get no cells. Dated products: the coming year or later.

Pace (the owner's order of Dec. 11, 2026: 300 new products a day). The task runs three times a day, at 05:07, 13:07 and 21:07 UTC, and each run publishes about 100 new products:

- A run takes four cells in queue order, two at a time (finish and publish two completely, steps 1 to 10, before starting the next two). When the four end under 100 live products and the run is under three hours old, it takes two more. A run starts no new cell once the day's count of products created and live (`GET products?sort=-id&enabled=1`, `created_at` of today, UTC) is 300 or more.
- Before a run starts it reads the last entry of the log: when the run before it is still at work (no end entry for it), it waits 20 minutes once, then takes cells from the end of the open queue so the two never hold the same cell.
- 300 is a target for pages that pass, never a reason to pass one: the filters of `batch.py pick`, the writers' rejections, the text rules and the floor of 15 a cell stay as they are. A day that ends under 300 says so in the log with the reason (cells dropped at the pick, supply, time).
- Cells are sized for it: `want` 40 to 60 and `pages` 5 or more where the supply scan shows it; a themed 2027 calendar cell keeps the $10 floor of `briefs/push-lane.md`.
- **The queue holds two days of work.** Step 11 reads: when fewer than 24 cells are open, add until 30 are, same order of preference. First in line are the layout cells the push night left open in `shop/data/push/P*.json` (hardcover planners, monthly top-ups): copy them into `cells.json`. The picture-theme and purpose cells left there (us-state, fantasy-and-dragon, butterfly-and-insect, floral planners, budget planners) are not queued: see "What ChatGPT lands on". About one cell in three is dropped at the pick, so a scan that shows fewer than 30 passes for a term is not queued.
- **A run never ends on an empty queue twice (fixed Dec. 13, 2026, after three runs in a row took no cell).** When step 11 finds no cell it may add under the rules above and fewer than 12 cells are open, the run writes a candidates file of 20 to 30 requirement cells (a product kind plus the fact a buyer types: a size, a capacity, a count, a connection; $40 and over, the kinds a home office, a household calendar wall or a clock wall holds; no picture themes, audiences or purposes, nothing sold on a health promise, no category the shop already has) and runs `python3 shop/tools/supply_scan.py <file>`. Every candidate at 24 passes or more goes into `cells.json` as a test cell of the newest wave (`want` 40, `per_brand` 3, `pages` 6, three queries, the scan's price floor), up to 30 open. No more than 60 test cells may be open or live and unread at once: over that, the run adds none and says so in its final message.
- Standing decision 1 holds (new cells only in a family at 15 clicks per 100 or more, tests apart). When that rule leaves the queue short, the day ends short; the weekly review, not the daily run, widens the families.
- The weekly review halves the pace (two runs, 05:07 and 21:07, by `update_trigger`) when it says red, and says so in `weekly.md`.
- **`"pace"` in `cells.json` is the switch every run reads first (added Dec. 14, 2026: the review session had no tool to change the schedule, so the 13:07 task still fires).** While it says `half`, the 13:07 run writes one log line ("pace half, no cells taken") and stops; the 05:07 and 21:07 runs work as written, the day's target is 200, and no run scans for new candidates: when the open cells are used up, the run logs that and stops (32 test cells were live and unread on Dec. 14). The review that reads green sets it back to `full`; the owner can do the same by hand at any time.

## Routine 3: guides (daily)

1. Two new guides a day with the `shop-article` skill, for the cells that went live in the last three days and have no guide: first an "alternatives to <named brand>" or a price band when five or more products qualify, otherwise a best-of for the cell's fact ("15 inch digital calendars with no subscription"). Facts files come from the batch folder when it still exists, otherwise the main session reads the products' offers from the API. Picker table first, four or more question headings, 1,100 words or more, price table dated today.
2. Link each new guide from its category (`category_guides.py`) and from one older guide of the same family; `article_check.py --sync`, then `--orphans` must not list it.
3. If no cell is waiting: upgrade the two oldest guides of the best family that lack a picker table (answer first, picker table, four question headings), but only after the Dec. 12 and 19 readouts allow it (PLAYBOOK 5.6).
4. Commit `shop/articles/registry.json`.

5. **The alternatives track (from Dec. 11, 2026; the owner's order of Dec. 10).** Evidence: in Search Console the four planner alternatives guides hold positions 5.6 to 8.4 on Google and bring 77 of the 463 clicks of the shop's 45 listed pages (Erin Condren 24 clicks of 757 impressions, Happy Planner 22 of 424, Hobonichi 16 of 1,289, Passion Planner 15 of 448); in ChatGPT `alternatives` reads 0.77 landings a page against 0.12 for a product page. It is the one guide type that works in both channels. So, inside the day's four guides and with no extra session:
   - **One refresh a day** of an existing alternatives guide until all are done, Hobonichi first (most impressions, lowest click rate, position 8.4), then Erin Condren, Passion Planner, Happy Planner, then the digital calendar ones (Skylight, Hearth, Cozyla): title and first paragraph for 2027 in the searcher's words (read the page's queries in `docs/desk/search-console.json` first), the answer and the picker table first, every pick in stock and dated 2027, price table dated today. A refresh takes the slot of a cell guide when no cell that is not a test is waiting, otherwise a free slot once test C1 has its ten.
   - **New alternatives guides** in the remaining slots, for planner and calendar brands that are not sold on Amazon or cost well above the shop's median: candidates Day Designer, Plum Paper, Papier, Golden Coil, Full Focus, Clever Fox. Write one only when `tools/suggest.py` (Google autocomplete) returns "<brand> alternatives" or "planners like <brand>", five or more live in-stock products qualify, and no guide covers the brand (`article_check.py --sync`, registry). Log the brands that failed the check so they are not tried twice.
   - Routine 5 reads the track every Monday in `weekly.md`: position, impressions and clicks of each alternatives guide against the week before. A refreshed guide that has not gained a position in three weeks is left alone.

## Routine 4: pruning and structure (weekly, Sunday)

1. `python3 shop/tools/prune.py` (report); from Dec. 20, 2026 `--apply`, then relink as in routine 1. It takes pages nobody reaches out of search after 30 days and off the shelf 60 days later, with a 301; it never touches a product a guide shows or one with a published score.
2. Categories that fell under 10 live products: merge into the nearest category of the same parent (move the products with `batch.py move`, disable the category, add a 301).
3. Categories with no click in 28 days and no assistant visit: no new products, no guide; list them in the log. Nothing else happens to them before the pruning rule reaches their products.
4. Rewrite `shop/data/bing-priority.txt`: category pages of the cells first, then products of the families with the most clicks per product, newest first (`scripts/shop-bing-submit.mjs` sends from it daily; the quota is about 100 a day).

## Routine 5: weekly review (Monday)

1. Read `shop/reports/history.csv`, `docs/desk/bing-shop.md` (pages in Bing's index, crawl) and the shop rows of `docs/desk/search-console.json`.
2. The gate (PLAYBOOK 8), four readings against the week before: base clicks; share of products added 7 to 14 days ago with at least one click; assistant visits and their click-through; pages in Bing's index. Two of four falling is red.
3. Per cell that is 7 days old or more: clicks per product against its parent category. A kind of cell that beats its parent gets six more cells like it at the top of the queue; a kind at under a third of its parent gets its open cells dropped.
4. Write `shop/reports/weekly.md`: the four readings, green or red, the three best and three worst cells, what the routines will do differently this week, and anything only the owner can decide (score approvals waiting, an Associates order report, a platform setting). Set `"pace"` in `cells.json` to `full` or `half`.
5. Seasons: four weeks before a dated season (New Year planners in December, academic planners from May, advent from September), put that season's cells at the top of the queue. A season's cells are judged on their own season.

## Standing decisions (Dec. 8, 2026; they outlive the Christmas push)

The shop earns visits x click rate x earnings per click. The last two barely move (commission is fixed, the click rate is already high), so every routine works on visits, and counts a page's worth as its family's clicks per 100 products in `reports/daily.md`.

1. **New product cells only in a family at 15 or more clicks per 100 products a week.** A family under 15 gets no new cells until a weekly review reads it at 15 or more.
2. **Digital calendars grow through guides, not products.** When a cell there yields under 10 new products, Routine 2 skips the family's remaining top-up cells; Routine 3 keeps writing its comparisons, alternatives and by-need guides.
3. **Planners are the volume family** until the end of January (the 2027 season), then academic planners from May.
4. **A page nobody reached goes.** Routine 4 runs `prune_now.py` (report, then `--apply`) every Sunday for the families under 15; from Dec. 20 the 30-day rule covers every family.
5. **Guides are measured like products, and only three types are written.** First reading (ChatGPT landings per page, four sampled days to Dec. 7): `best` 0.88, `price` 0.87, `alternatives` 0.77, against 0.12 for a product page; `gift` and `legacy` 0.25; `dates`, `howto` and `explainer` 0. So Routine 3 writes `best`, `price` and `alternatives` guides only, in families at 15 or more clicks per 100; no new gift, dates, how-to or explainer guides until a review reads them at 0.5 or more. Routine 5 repeats this reading every week in `weekly.md`.
6. **A split moves products out of the oversized category** (that is the point of PLAYBOOK 3.1: a crawler sees 60 products of a listing). `batch.py move` stays as it is.

## Tests (wave 1 opened Dec. 8, 2026)

What the data of Nov. 24 to Dec. 7 says ChatGPT reads and sells from this shop: 73% of its landings are product pages, 12% categories, 12% guides, so the product page is the unit. Per 100 products it lands most on a dated or countdown product named by a theme or a measured fact (beauty advent 53 sessions in four sampled days, digital calendars 51, themed advent 30 to 40, daily and hourly planners 31 to 33) and never on goods without one (pens, stickers, washi tape, cards, gifts by recipient: 0). The shape that sells is **a theme or a spec plus a dated, countdown or calendar product**.

A cell with `"test": "wave-N"` in `cells.json` tries that shape in a new place with one small category (25 to 30 products). Routine 2 treats it like any cell. Routine 3 writes no guide for a test cell until it passes.

Routine 5 judges a test cell on the first Monday it is seven days live, by clicks per 100 products in those seven days:

- **15 or more: pass.** Add six cells of the same shape at the top of the queue (by theme, size, year or recipient named in listings), write its guide, and mark the cell `"test": "passed"`.
- **5 to 14: one more week**, no new cells.
- **Under 5: fail.** Mark it `"test": "failed"`; `prune_now.py` hides its products with no visit at 14 days and Routine 4 merges the category into its parent.

Each review writes the test table in `weekly.md` (cell, products, clicks, per 100, verdict) and opens the next wave: six to twelve new test cells in shapes not tried, chosen from what passed. The target is 10,000 live products reached only through cells that passed or families at 15 or more; do not add volume to reach the number.

### Test wave 2 (opened Dec. 9, 2026) and the first content test

What wave 1 taught: five of twelve cells were dropped at the pick because the shop already held that shape inside a parent category. So a test cell is now chosen only after a supply scan (one Creators API search of two pages: 20 or more listings, under a quarter already in the shop, most with five bullets). Wave 2 passed that scan: moon phase calendars, gardening calendars, kids' magnetic calendars, birthday calendars, baby milestone cards and calendars, New Year's Eve 2027 party supplies (judged on Jan. 4, then hidden as out of season whatever it reads), 2027 Chinese calendars, e-ink calendars, sand timers, Bible verse daily calendars, astrology planners and datebooks. Routine 2 takes test cells before the planner and digital splits.

Content test C1 (Routine 3, from Dec. 10): the two free guide slots a day go for five days to two guide types the shop has too few of to read: `comparison` (one brand or model against another, both live and in stock: digital calendars first, then planner brands with clicks) and `review` (one product with clicks in `reports/daily.md`'s top categories, built from its listing and its Fresh Calendars Score; never a claim of testing). Ten guides in all. Routine 5 reads them on Dec. 21 by ChatGPT landings per guide against `best` (0.88 in four sampled days): 0.5 or more keeps the type, under 0.25 ends it.

### What ChatGPT lands on (read Dec. 11, 2026; this decides which cells are queued and how a title is built)

The data: 24 daily Clarity reads (Nov. 18 to Dec. 11), every live product five or more days old (5,762), the platform's click log (4,642 clicks) and the offers' prices. The unit is ChatGPT sessions per 100 product-days; "landed" is the share of products with one session or more. The scratch scripts are not in git; `chatgpt_landings.py` gives the same per-family numbers.

1. **ChatGPT sends people to products chosen by requirements, not by taste.** Sessions per 100 product-days: digital calendars 8.4, advent 8.3, planners 3.6, calendars 2.0, clocks 1.8, gifts 1.6, journals and supplies 1.5, everything else 0.5. Inside a family the split is the same: planner categories named for a layout, size or binding 4.5 (36% landed) against 2.1 for those named for a purpose or audience (teacher planners 0 sessions on 29 products, budget planners far under the family); calendars named for a format 2.3 (21% landed) against 1.1 for picture themes (7% landed; dog, nature and car calendars: 0 sessions on 95 products in three weeks). Advent categories name what is inside the box, which is a requirement too.
2. **The title must state the requirement in the buyer's words, and more than once.** Planners whose title carries three or more layout words (hourly, one page per day, weekly, A5, spiral, hardcover, tabs...) get 6.8 and 49% landed; with none or one, 1.7 and 20%. Journals and supplies: 4.8 against 0.5. Calendars and clocks: one such word doubles to triples the rate. Title words that beat their family's average by 1.5 times or more: flip, page, hourly, sunrise, per, fillable, lined, dry erase, dotted, binder, magnetic, spiral, A5, leather, tabs, 32GB, 21.5. Words under half: teacher, budget, parks, cars, mug, men, women, holiday, art, At-A-Glance, 2026-2027.
3. **The year first.** Planners whose title starts with 2027: 7.6 and 48% landed, against 2.7 and 27% for a brand first (calendars 3.1 against 1.6). A brand nobody searches for is spent words at the front. Digital calendars and clocks are the other way round (brand first 9.6 against 6.3): there the model name is how people ask.
4. **Dearer products are asked about more.** Under $10: 1.8; $10 to 25: 3.2 to 3.7; $25 to 80: 5.4; $80 and over: 6.3 (clicks per 100 products: 32, about 60, about 92, 95 to 125). The click rate per session is the same in every family (0.8 to 1.2 retailer clicks a session), so visits are the only lever and price sets what a visit is worth.
5. **What made no difference:** the review count, title length between 40 and 70 characters, the number of products in the category. Page text of 4,000 characters or more goes with about 1.7 times the rate of 3,000 to 4,000; cause not shown.
6. **A new page waits.** Median four to seven days from creation to the first ChatGPT session; in the strong families 25% to 40% of a day's products have landed after two to three weeks. Judge a cell at seven full days, never earlier.

What follows, from Dec. 11:

- **A cell is queued only when its fact is a requirement a buyer types** (layout, size, slot length, binding, date span, screen size, subscription terms, what a set holds, power, capacity), and the fact is in every product title of the cell. No new cells named for a picture theme, an audience or a purpose (the picture-theme calendars of Dec. 10 stay and are judged on Jan. 11 as written; none are added before).
- **Preference inside the queue:** products of $25 or more first; under $10 only to complete a cell.
- **Title rule for `briefs/product-page.md` writers** (this section wins where the brief differs): dated paper products start with the year, then the format, then the requirement words (two or more, three when the listing supports them), the brand last or left out when it is not a name people search; devices start with brand and model, then size and the terms ("no subscription").
- **Retitle test R1 (started by the managing session on Dec. 11, 2026, 60 titles written by hand from each product's own subtitle and highlights; no routine has anything to do until Dec. 22):** 120 live planners and journals at least 10 days old with no ChatGPT session and a brand-first title with fewer than two layout words; 60 retitled (every second one by id), 60 left. Only `title`, `link_title` and `meta_title` change, the slug stays. Ids in `shop/data/tests/r1.json`. Routine 5 reads both halves on Dec. 22: landed share and sessions per 100 product-days. A pass (the retitled half at 1.5 times or more) starts 150 retitles a day in planners, calendars and journals.

### The three channels read together (Dec. 10, 2026)

Read from `docs/desk/search-console.json`, `docs/desk/bing-shop.json` and seven days of ChatGPT landings (`ai_traffic.py`), joined by page:

- **The channels do not share pages.** Of Google's 36 strongest shop pages, 27 had no ChatGPT landing in seven days and the other nine had 26 sessions together; the 25 guides and categories ChatGPT lands on most are not among Google's 36. Google sends people to advent products and to guides for a named query (alternatives, heavy sleepers, page a day); ChatGPT sends them to products (1,323 of 1,777 sessions on 716 product pages) for a spec in the title: screen size, "no subscription", the year, the layout. So a product title carries the spec, and a guide carries the named query. One page is not asked to win both.
- **A Bing submission does not decide a ChatGPT landing.** 302 of the 941 pages ChatGPT landed on had been submitted to Bing (32%); 34% of all pages had. The landings follow the product, not the submission. Bing still matters for its own searchers and for assistants that read it: its query list shows assistant searches (long questions, some ending in `-site:reddit.com -site:quora.com`) for budget planners, teacher planners and digital calendars without a subscription, at positions 1 to 8.
- **Bing's order was a season behind.** `shop/data/bing-priority.txt` was rewritten on Dec. 10: no advent pages, 2027 calendars and planners first; 1,387 unsent advent products are in `bing-skip.txt` until Sept. 1, 2027. Routine 5 rewrites the file every Monday in the same order (new categories, alternatives guides, unsent pages with ChatGPT landings, other guides, the week's new products). Routine 2 does not touch it.
- **Google page two.** Guides and products at positions 9 to 14 with 500 impressions or more in 28 days get one fix each in Routine 3 (the title's first words match the top query; two links from stronger guides); after Dec. 24 only pages that are not advent count. On Dec. 10 the one that qualifies is `loud-alarm-clocks-for-heavy-sleepers` (2,620 impressions, position 10.3).

### Test wave 4 (opened Dec. 10, 2026): outside the calendar subject, the owner's order

The owner's order of Dec. 10: test whether the logic that sells here carries to products outside calendars, planners and clocks. What is carried over is the shape of the shop's best family, digital calendars (67 clicks per 100 pages): a device with a measured fact in the title plus the term a shopper asks an assistant about ("no subscription", "no WiFi", "no monthly fee"; a digital calendar title with "no subscription" was visited by 21% against 11%). Eight cells with `"test": "wave-4"`: employee time clocks with no monthly fee and digital day counters (both under clocks, id 128), and under the new top-level category `home-and-office-devices` (id 335, enabled, not in the menu): security cameras, video doorbells and GPS pet trackers with no subscription, baby monitors with no WiFi, E Ink writing tablets, label makers. A supply scan found 22 to 43 listings passing the filters for each.

- PLAYBOOK 2 ("The subject") is set aside for these eight cells only, and the cap of twelve open tests does not count them. Routine 2 takes them right after the salvage cells, two to four a run; no guide until a cell passes.
- Text rules on top of the briefs: the subscription, storage, network and range facts are quoted as "the listing states"; no promise of safety, security, sleep or finding a lost pet; a baby monitor page says nothing about health or sleep.
- Verdict by Routine 5 on the first Monday a cell is seven days live, by two numbers: clicks per 100 pages and ChatGPT landings per 100 pages in those seven days (`chatgpt_landings.py`). Pass at 15 clicks per 100 or more: six more cells of the same term ("no subscription" in other devices) and the group enters the menu. 5 to 14: one more week. Under 5: failed, cleaned by the 14-day rule, and the next wave tries another shape. The table goes into `weekly.md` and one line a cell into `learned.md`.

### Test wave 5 (opened Dec. 13, 2026): $80 and over, the owner's order

The read of Dec. 13 (products seven or more days old, Dec. 6 to 12): a title with "calendar" gets 21.5 retailer clicks per 100 pages against 11.8 without, and the gap is two groups: digital calendars (64.5 per 100, clicked at $177 on average) and advent (18.4, $28). Paper 2027 calendars get 13 per 100 at $15. One digital calendar page carries about 55 times the clicked value of a paper wall calendar page. So the next cells are dear products chosen by a stated requirement.

- 14 cells with `"test": "wave-5"` in `cells.json`, `min_price` 80, `per_brand` 3: under the new parent 365 `home-office-furniture-and-storage` (enabled, not in the menu) electric standing desks, desk converters, office chairs by weight capacity, lockable filing cabinets, fireproof safes, glass whiteboards, whiteboards of 6 ft and wider; under 335 micro-cut shredders, 4 x 6 label printers, duplex scanners, smart locks with no subscription, photo frames of 15 in and larger; under 128 Wi-Fi weather stations and wall clocks of 30 in and larger. Supply scan of Dec. 13 (5 pages, $80 floor): 27 to 46 listings pass for each, none in the shop.
- The rules of wave 4 apply (PLAYBOOK 2 set aside for these cells, the text rules, no guide until a cell passes, verdict by clicks and ChatGPT landings per 100 pages on the first Monday a cell is seven days live). Routine 2 takes these first, four a run. Chairs, desks and walking aids: no health, posture or pain claims; sizes and capacities as the listing states them.
- **No new paper calendar cells** until the weekly review of Dec. 21 has read the 1,160 added from Dec. 10 to 12.
- **Digital calendars have no new supply** (Dec. 13: 43 to 46 of 50 results already in the shop). They grow only by splits that move live products into a second-fact category (touchscreen, chore chart, mount), which the weekly review designs.
- Not queued: under-desk walking pads (health claims in most listings), portable monitors (supply is there, 34 pass; hold as reserve), e-ink tablets and time clocks (supply used up).


### Test wave 6 (opened Dec. 13, 2026): 18 cells from the second supply scan

Queued because the queue ran dry on Dec. 12 and 13 (three runs took nothing). 40 candidates scanned, 18 queued at 24 passes or more (two at 22 and 26 that split the live `dry-erase-calendars`, 61 live): dry erase wall calendars 48 inches and larger, acrylic wall calendars, wall calendar frames, outdoor clocks, world time zone clocks, mobile whiteboards, L-shaped desks, desks 60 inches and wider, desks with file drawers, bookcases with doors, printer stands, key cabinets, cash boxes, dual monitor arms, docking stations for two monitors, 13 inch laminators, portable monitors, clamp desk lamps. Wave 5 rules apply (no health, posture or comfort wording; sizes and capacities as the listing states). Not queued: atomic and digital wall clocks (categories 251 and 252 hold them), grandfather, cuckoo, mantel and pendulum clocks (8 to 15 passes), guillotine cutters (2), smart displays (31 of 40 in the shop), telescopes, binoculars, padfolios, fountain pens, globes, watch winders (under 20). Read with wave 5, one week after the last cell goes live.

## Christmas push (Dec. 8 to Dec. 25, 2026; the owner's order of Dec. 8)

Until Dec. 25 the daily routines run at double volume. After Dec. 25 this section no longer applies; the weekly review of Dec. 28 deletes it.

Why these families: the Amazon order report the owner sent on Dec. 8 showed that orders follow clicks across the whole catalog (most ordered items are not the product that was clicked), so the measure that pays is clicks per product. That is highest for digital calendars, then planners (hourly, daily, weekly); gifts, clocks and journals sit far below. The report's figures stay out of git.

- **Routine 2:** the pace is now set in Routine 2, "Pace" (300 a day in three runs, from Dec. 11); this line no longer applies.
- **Queue refill (step 11) during the push**, in this order: digital calendars by a second fact (subscription terms, touchscreen, chore chart, mount) while a size category is over 60; 2027-dated planners by layout, page size and slot length; 2027 wall and desk calendars by size and grid only if `reports/daily.md` shows the calendars family at 15 or more clicks per 100 products. No new gift cells: the gift pages of Dec. 6 are at 11 clicks per 100 products, and they are judged on Dec. 20.
- **Routine 3: four guides a day instead of two.** Two for the cells that went live (as written above; none for a test cell). Two more of type `price` or `alternatives` in digital calendars and 2027 planners (price bands not yet covered; alternatives to a brand whose product page has clicks), built from live products that are in stock, no delivery promises. No new gift guides (standing decision 5).
- **Guide queue (the owner's order of Dec. 13, 2026): six guides a day from Dec. 14 until `shop/data/guide-queue.json` is used up.** Two for the cells that went live, as before. Then three from the queue's `digital` lane and one from its `selling` lane, in file order (this replaces the "two more" of the line above while the queue has open rows; content test C1 has its ten guides and takes no more slots). Why (read Dec. 13, seven days of sampled visits and the click log from Dec. 6): the 22 digital calendar guides get 1.86 ChatGPT sessions a guide against 0.38 for planner guides and 0.23 for paper calendar guides; the family makes 197 clicks on 261 products with no new supply on Amazon; 141 of its products are in no guide (50 clicks per 100 against 105 for the 120 that are in one; part of that gap is that guides pick the stronger products), and NGTeco 21.5, JSUSOU 27, Changingtouch 15.6 and Dragon Touch 21.5 take clicks with no guide naming them. The `selling` lane is the same idea for the paper products that sell and have few guides: page-a-day (two guides for 95 products), appointment books, one-page-a-day and 30-minute planners, A5 refills. No advent. Rules for a queue row: (1) at least six live, in-stock products match the row's requirement as their listing states it, else mark it `"done": "thin"` and take the next; (2) at least half the products are not in the two guides nearest to it (size or price neighbours), and products with no guide yet come first, so 50 guides do not become one list 50 times; (3) the title names the requirement the way a buyer types it, the first table is the comparison by that requirement (size, price on a dated line, subscription terms as listed, what syncs), and every row links its product page; (4) no claim of testing, no "works with" beyond the listing, no delivery promises; (5) the guide links its two nearest guides and its category, and after the registry is updated `python3 shop/tools/guide_backlinks.py --guides <slugs> --apply` adds a guide block to the featured product pages (Routine 3 runs it for every guide it publishes, queue or not); (6) set `"done": "<date>"` and commit the file. Routine 5 reads the queue's guides on Dec. 28 against the family's older guides (2.9 ChatGPT sessions a guide a week for digital guides older than seven days): half of that or more and it refills the queue from the next second facts and brands; under a quarter and the pace goes back to four.
- **A run started by hand** (the owner or the managing session fires a routine outside its hour) is a full run: Routine 2 takes the next four open cells, Routine 3 writes up to four more guides, first for live cells that are not tests and have no guide, then `price` and `alternatives`. The per-day counts above are per run. A hand-started Routine 3 skips `article_check.py --sync` when a products run is on the API.
- **Routine 1:** repair up to ten guides a day instead of six, non-advent first.
- The weekly gate still rules: if the Dec. 14 or Dec. 21 review reads red, the push drops to the normal pace.

## Schedule (UTC; the tasks are in the owner's Claude account, "Scheduled")

| Routine | When | Name |
|---|---|---|
| 1 morning check | daily 03:17 | shop: morning check |
| 2 products | daily 05:07, 13:07, 21:07 | shop: products |
| 3 guides | daily 09:11 | shop: guides |
| 4 pruning and structure | Sunday 11:23 | shop: weekly pruning |
| 5 weekly review | Monday 11:37 | shop: weekly review |

To pause everything, disable the five tasks. To change what they do, edit this file: the tasks only say "read `shop/ROUTINES.md` and run routine N".
