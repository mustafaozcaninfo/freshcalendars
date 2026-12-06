# Shop handoff: run everything from this repository

Written Dec. 6, 2026 for the team that takes over https://shop.freshcalendars.com. Everything you need is in `shop/`; nothing depends on the previous machine. Read in this order:

1. this file (setup, what is open, what to do next);
2. `PLAYBOOK.md` (the rules of the production line, each with its evidence);
3. `README.md` (the log: platform behavior learned the hard way, routines, every measurement);
4. `briefs/product-page.md`, `briefs/category-page.md`, the skills `.claude/skills/shop-ops` and `shop-article`;
5. `ratings/METHODS.md` (the Fresh Calendars Score) and `AMAZON-CREATORS-API.md` (limits and license).

## 1. Setup

The repository is public. **No key, no Amazon listing text and no Associates figures ever go into git.** `.cache/` is gitignored and is the working folder of every tool.

| Secret | Where the tools read it | Where it lives |
|---|---|---|
| FreshStore Site API key | env `FRESHSTORE_TOKEN`, else file `.cache/shop/token` | GitHub Actions secret `FRESHSTORE_TOKEN` (already set); for a cloud or local session the owner adds it to that environment's secrets |
| Amazon Creators API | env `AMAZON_CREATORS_ID`, `AMAZON_CREATORS_SECRET`, optional `AMAZON_CREATORS_VERSION` (default `v3.1`), else file `.cache/shop/amazon-creators.txt` (`id=`, `secret=`, `version=`) | from the owner; not yet a GitHub secret |
| IndexNow key (only `post.py`) | file `shop/indexnow-key.txt` | in the repo: it is public by design (the shop serves it at `/<key>.txt`) and only lets a caller report our own URLs |

A GitHub Actions secret can be read only inside a workflow run. A Claude session (cloud or desktop) needs the same values in its own environment settings; nobody pastes them into chat, a file in git or a commit message.

Check the setup (prints a status code and a product count, no secret):

```bash
python3 -c "import sys; sys.path.insert(0,'shop/tools'); from fs import call; s,r=call('GET','products?per_page=1&enabled=true'); print(s,(r.get('meta') or {}).get('total'))"
```

Working rules that bite on day one (full list in `README.md` > Rules):

- 60 API requests a minute, shared. **Only the main session calls the shop API**; writer agents read and write files.
- Back up, change, read back, clear the cache once per batch, wait 2 to 4 minutes, check the live page.
- A content `PATCH` on a product wipes its sibling block: run `python3 shop/tools/relink.py --apply` after every batch.
- Amazon text (titles, bullets, prices) may be kept 24 hours and only in `.cache/`. ASINs and our own text may be committed.
- Amazon US only. Never touch disabled merchants, the platform's review stars or "Curated products only". No permanent delete without the owner's yes: hide (`enabled: false`) with a 301 instead.
- Never `wrangler deploy`, never force-push `main`.

## 2. What is live (Dec. 6, 2026)

- 6,276 live products, about 190 categories, 193 guides. ChatGPT sends 350 to 400 visits a day; 38 to 43% click through to Amazon.
- 275 products carry a published Fresh Calendars Score (`ratings/published.json`).
- Sibling blocks are current on every product page (rewritten Dec. 6).
- 58 guides repaired on Dec. 5 (sold-out picks replaced). The coffee advent guide has four products, under the floor of five: restock or merge.
- Six gift categories exist but are **disabled** until their products are published: ids 253 to 258 (`batches/b8/catids.json`). `teacher-gifts` (230) is live.

## 3. Open job A: Christmas gifts (batch 8). Do this first, the window closes about Dec. 20

158 products are imported and hidden, with no page text yet. Picks are in `batches/b8/picks.json` (ASIN and category only).

```bash
python3 shop/batches/b8/resume.py
```

Copies the scripts to `.cache/shop/b8/`, reads the picks again from the Creators API and drops what is sold out.

```bash
python3 .cache/shop/b8/fetch.py
```

Finds the imported products and writes `products.json` and the writer inputs `in00.json` and so on (25 products each).

Then:

1. One Sonnet writer per input file. Its prompt: "Read `shop/batches/b8/TASK.md` and follow it. Input `.cache/shop/b8/inNN.json`, output `.cache/shop/b8/outNN.json`." The task file sends it to `briefs/product-page.md` and to `precheck.py`, which it runs until clean.
2. Main session reads a sample of each output against its input: every number is in the listing, no outcome claims, no delivery promises.
3. `python3 shop/tools/product_apply.py .cache/shop/b8` (dry run), then with `--apply`. It publishes and enables the pages.
4. `python3 .cache/shop/b8/post.py .cache/shop/b8` sets slugs, moves products the writer marked `move`, clears the cache, pings IndexNow.
5. Enable categories 253 to 258 (`PATCH categories/{id}` with `{"enabled": true}`) only if each holds 15 or more live products; merge a thinner one into its nearest neighbor (PLAYBOOK 3.2).
6. Category tops for the seven gift categories: `briefs/category-page.md` (answer paragraph, picker table, three questions).
7. `python3 shop/tools/relink.py --apply`, one cache clear.
8. Three guides with the `shop-article` skill: gifts under $25, under $50, and by recipient. Most gifts that sell here cost under $30.
9. Live check of two products and one category per group, phone and desktop width (`tools/ui_shot.mjs`).

To pick more gifts, `pull.py` (queries) and `filter.py` (sales rank order, $15 to $160, five bullets, a number in the title, one per brand per category, exclusions for bulk packs, sized clothing, health and faith items, risky hardware) are the model; keep the filters.

## 4. Open job B: reviews for the unscored planners, calendars and journals

Our own review is the strongest lever on a product page (PLAYBOOK 4.7). 1,444 products were queued; this is where it stands:

| File in `batches/rev2/` | What |
|---|---|
| `scored.json` | 738 drafted and machine-checked reviews (our text: verdict, pros, cons, score). 282 score 4.0 or more and can be published after approval; the rest stay unpublished |
| `skipped.json` | 54 the writers skipped, with the reason |
| `remaining.json` | 652 not drafted yet (571 planners, 81 journals) |
| `TASK.md`, `check.py` | the writer's brief and the checker (verbatim quotes, numbers, wording, score arithmetic) |
| `build.py`, `publish.py` | rebuild the inputs; publish after approval |

**Nothing from this batch is published.** A score goes live only with Jessica Hartwell's approval (the owner relays it), only at 4.0 or more, and is never raised by hand.

Step 1, approval of what is drafted: write `ratings/approved-<date>.md` from `scored.json` (score of 4.0 or more; id, title, score, verdict), marking the rows with `new_cat: true` (categories the method had not covered before). Send it to the owner. After the yes:

```bash
python3 shop/batches/rev2/publish.py shop/batches/rev2/scored.json --apply
```

It writes `author_rating`, `author_verdict`, `author_pros`, `author_cons`, `author_reviewed_at`, skips products hidden since, appends to `ratings/published.json`, clears the cache once. Commit `published.json`. Check three live pages.

Step 2, the remaining 652. The inputs hold listing text, so they are rebuilt, never committed:

```bash
python3 shop/tools/fetchall.py
```

```bash
python3 shop/tools/stock_pass.py
```

```bash
python3 shop/tools/relink.py
```

```bash
mkdir -p .cache/shop/rev2 && cp shop/batches/rev2/TASK.md shop/batches/rev2/check.py .cache/shop/rev2/ && python3 shop/batches/rev2/build.py
```

The first three are dry runs that write the snapshots `build.py` reads (`.cache/shop/audit/products-now.json`, `asin-map.json`, `.cache/shop/relink/live.json`). `build.py` leaves out everything already in `scored.json`, `skipped.json` and `published.json` and writes about 18 input files of 40. One Sonnet writer per file ("Read `.cache/shop/rev2/TASK.md` and follow it. Input `inNN.json`, output `outNN.json`"), then `python3 .cache/shop/rev2/check.py` writes `final.json`. Move the checked records into a new `batches/rev2/scored-2.json` with the fields `scored.json` has (no listing text, no quotes), then approval and `publish.py` as in step 1.

Per PLAYBOOK 4.7 the next products scored should be a random half with the other half as control, read after 14 days. The 282 are not a random half; note the publish date so the readout can compare against the 652.

Not started: clocks, timers and digital calendars (about 960 products) need their own type in `ratings/METHODS.md` and on the public `/how-we-rate-products` page before any score. Supplies (pens, tape, stickers) are not scored: no effect in the data.

## 5. Dates

| When | What |
|---|---|
| daily | `python3 shop/tools/stock_pass.py --apply`, then `relink.py --apply` if anything was hidden |
| Dec. 10 to 20 | New Year wave: goal and habit trackers, budget planners, 2027 calendars, desk organization, with guides (PLAYBOOK 2, 300 to 400 products a week) |
| Dec. 12 and 19 | readouts: guide upgrade test (31 treated, 42 control), 18 new guides, category tops on 20 pages, two extra questions on 252 product pages (ids in `README.md`) |
| Dec. 20 | pruning review; the two-week gate (PLAYBOOK 8) |
| weekly | `python3 shop/tools/article_prices.py` |
| backlog | split the 21 categories over 60 products (PLAYBOOK 3.1); tops for the other categories; the product comparison-table pilot (4.8) |

## 6. Decisions that are the owner's

- Approval of scores (through Jessica Hartwell).
- A fresh Amazon Associates order report: it tells which products sell, and stays in `.cache/shop/report/`, never in git.
- Any permanent deletion, any change to merchants, tracking ids or platform settings, and turning Cloudflare AI Search back on (off since Dec. 1 for cost).

## 7. Logging

Add what you did and what you measured to `README.md` under a dated heading, change a rule in `PLAYBOOK.md` first and then the brief or tool that carries it, and commit scripts, ASIN or id lists and our own text only.
