# The /news/ desk: one manager, four writers, a research desk, an update desk and a search desk

Eight Claude accounts work on /news/. All of them are signed in to GitHub as the same user (`mustafaozcaninfo`), so GitHub cannot tell them apart: who did what is read from the branch name and the pull request title, never from the GitHub user. This file is the rulebook every desk session reads; its rules are part of each routine's prompt.

| Account | Code | Beat | Byline | Runs |
|---|---|---|---|---|
| Manager | `M` | plans, queues, review, code changes, the phase decision | – | by hand (the owner's own sessions) |
| Writer 1 | `w1` | holidays, elections, government and civic deadlines, UK and Canada (categories `holidays`, `elections`, `planning`, `uk-canada`) | `christina-gerland` | writer routine, below |
| Writer 2 | `w2` | school calendars, test dates, family planning, money and benefits: Social Security, SNAP, taxes, wages; from Nov. 14, 2026 also retail dates: sales, store hours, "what's open", brand menus and deals (categories `school-calendars`, `money-benefits`, `retail-dates`) | `aaron-kessler`; `jessica-hartwell` on `retail-dates` stories | writer routine, below |
| Writer 3 | `w3` | time and clock changes, sky events, calendar guides, entertainment and streaming, gaming and tech, all sports, every league and country (categories `time-change`, `sky-events`, `calendar-guides`, `entertainment`, `gaming-tech`, `sports`) | `jessica-hartwell` | writer routine, below |
| Writer 4 | `w4` | the puzzle desk: daily puzzle pages and monthly roundups, nothing else | `news-desk` | routines A, B and C (`docs/PUZZLE-ROUTINES.md`) |
| Research | `r` | finds topics for w1 to w3 and keeps their queues full, unblocks items whose source has posted; writes no story | – | research routine, below |
| Update | `u` | every update of an existing story, in every beat: facts and `updatedAt` only; writes no new story | the story's own editor | update routine, below |
| Search | `s` | reads Search Console (web, image, Discover) once a day, decides which pages to improve and how, files the briefs for `u`, measures what each change did; writes no story and edits none | – | search routine, below |

One category, one editor, one writer account: the byline is the editor who owns the story's category (`categories` in `apps/news/src/content/authors/<id>.json`), whichever account writes it, and a writer only files stories in its own categories. A money story is `money-benefits`, not `planning`. `retail-dates` moved from w3 to w2 on Nov. 14, 2026 (manager's decision from the reader numbers: retail earns 19 readers per story against 3 for w2's two categories, and w3 had seven categories); its byline stays `jessica-hartwell`.

## Volume and growth policy

/news/ started on Oct. 17, 2026 and published up to 89 stories a day in its second week. A young section that swings between bursts and silence looks like scaled content to Google; a steady, slowly rising daily output of useful stories, spread over the day, does not. So the desk publishes the same amount every day, in every beat, around the clock, and steps up only when Search Console shows Google is keeping up.

**CURRENT PHASE: 3** (owner's instruction, Nov. 30, 2026: 4 new stories per writer run, 48 a day; the daily trial and the December batch run inside it)

**Ceiling raised to 80 new stories a day (owner's instruction, Dec. 31, 2026).** The writers keep phase 3 (4 new stories per run, up to 48 a day). The other 32 a day belong to the scheduled queue: 512 researched stories written on Dec. 30 with a future `publishedAt`, 32 a day from Dec. 31, 2026 to Jan. 15, 2027, every half hour from 06:10 to 21:40 ET. A writer checks `main` for a scheduled story on the same query before writing ("no near-copy of a story on main" covers scheduled stories too). When the queue is empty the 32 are not handed to the writers; the manager decides then.

**Phase 3 from Nov. 30, 2026 (owner's instruction: more stories, remove what holds a run back).** Measured on the 31 writer runs of Nov. 27 to 30: 9 runs published nothing and the average was 1.2 stories a run against 3 allowed. Three causes, each changed: (1) a run researched only as many items as it could publish, so every blocked item cost a story, and it stopped after two blocks; now a run researches twice its number and writes the first that pass ("Fill the run" in "Writer rules"); (2) the queues were empty or blocked; the December batch put 236 items in them; (3) the third story of a run needed a GROW template; a December batch item now passes as it is. The gate still reads FAIL; this is the owner's override, scored with the batch on Dec. 14.

**Daily trial from Nov. 28, 2026 (owner's decision): 3 new stories per writer run, 36 a day, most of them in the daily lane.** The owner's read: readers come for what happens today, tomorrow and the day after, so outside the puzzle pages the desk writes the current days. The demand check of Nov. 26 stays for every other item, and the daily lane ("Daily lane" below) is a fourth way to pass it. Phase 1 ran from Nov. 26 to Nov. 28 and brought 12, 2 and 0 new stories a day: every candidate was covered or waited for its source. The gate still reads FAIL (web clicks 2,652, 1,742, 1,218); this trial is the owner's override of the "earliest Dec. 14" line, it is scored on Monday, Dec. 7 and decided on Monday, Dec. 14, 2026. The number is still a ceiling: a run writes only what passes, never a thin story to reach three.

| Phase | Per writer run | Per writer per day (4 runs) | Desk total per day (3 writers) | Starts |
|---|---|---|---|---|
| 1 | 2 new stories | 8 new | **24 new** | Nov. 2 to Nov. 13 and Nov. 26 to Nov. 28, 2026 |
| 2 | 3 new stories | 12 new | **36 new** | Nov. 14 to Nov. 26 and Nov. 28 to Nov. 30, 2026 |
| 3 | 4 new stories | 16 new | **48 new** | from Nov. 30, 2026 by the owner's instruction (now) |
| 3 + queue | 4 new stories | 16 new | **48 new + 32 scheduled = 80** | Dec. 31, 2026 to Jan. 15, 2027 by the owner's instruction |

Updates come from the update desk (`u`, since Nov. 3, 2026), not from the writers: up to 3 per run, as many runs as its usage allows, and only of stories that draw traffic ("The traffic bar" under "Queues", owner's decision of Dec. 14, 2026).

Puzzle pages (routines A to C, about 6 to 10 a day) come on top and do not count.

- **80 new stories a day is the ceiling from Dec. 31, 2026** (48 from the writers in phase 3, 32 from the scheduled queue; owner's instruction). The reason the writers' own number is not higher still holds: The numbers of Nov. 14, 2026 say why it is not higher: 40 stories brought 65% of all readers and two thirds of the stories had under 5 readers in a week, so more stories only help when they are in the formats that earn readers. Every story of a run needs a passing `Demand:` line ("Demand check" below); above two stories a run, the extra ones must also be in a GROW template, in the daily lane or in the December batch.
- **Fewer is allowed, padding is not.** A run that finds only one topic worth writing (information gain, `CLAUDE.md`) writes one. A run never writes a thin story to reach the number.
- **The gate** (`docs/desk/search-console.md` holds its numbers, read daily from Search Console by `scripts/news-gsc.mjs`; the owner checks the manual-action and security part and the manager changes the phase line above, every Monday):
  1. no manual action and no security issue;
  2. at least 60% of the /news/ URLs published 7 to 21 days earlier are indexed (Pages report, or URL Inspection on a sample of 20);
  3. /news/ clicks and impressions did not fall two weeks in a row;
  4. reader check, for a step up only: readers per story (beacon, `docs/desk/traffic.md`) of the stories published in the last 14 days are not lower than in the 14 days before. More stories with fewer readers each is not growth.

  All pass: move up one phase (two weeks in a phase at least). Any one fails: move down one phase; in phase 1, drop to "1 new per run" until the gate passes again.
- **Updates count as much as new stories.** A silent update (facts and `updatedAt` only, `CLAUDE.md`) of a story whose date is coming up keeps it ranking and costs a fraction of a new story.

## What earns and what is closed (owner's decision, Jan. 2, 2027)

Measured on the 2,982 stories published by Dec. 25, 2026: Google Analytics ad revenue and views for Oct. 4, 2026 to Jan. 1, 2027, Google and Bing clicks, clicks on printables. Analytics counts fewer readers than the beacon, so read the amounts as a ranking. The average story earned 0.41 in 90 days.

| Story type | Stories | Revenue per story | Share of stories, share of revenue |
|---|---:|---:|---|
| A chain's priced menu, holiday meals, free meals, meal deals | 163 | 1.61 | 5.5%, 21.5% |
| Schedules: fixtures, game times, parades, event timetables | 256 | 0.98 | 8.6%, 20.5% |
| Printables a reader keeps: planners, trackers, month and season sheets | 190 | 0.88 | 6.4%, 13.7% |
| Store hours and "is it open" | 288 | 0.36 | 9.7%, 8.4% |
| Wordle, Connections, Strands, Spelling Bee | 307 | 0.11 | 10.3%, 2.7% |
| Other daily puzzle games, Pips, the Mini and the crosswords | 589 | 0.02 | 19.8%, 1.1% |
| Dated "NHL/NBA games today" pages | 59 | 0.03 | 2.0%, 0.1% |
| Gaming & Tech | 52 | 0.03 | 1.7%, 0.1% |

Search agrees: queries that Google answers on the results page (one date, yes or no) had a click rate of 0.06% on 452,659 impressions; queries that need a page (a table, a list, a schedule, a file) had 1.44%, and 4.74% at position 5 or better. Headlines that begin with the searcher's words drew 1.56 times the clicks their position predicts; question headlines ("Is X open...") 0.63.

**Rules from this, for every desk:**

1. **Closed, not written any more:** daily puzzle pages other than Wordle, Connections, Strands and Spelling Bee (their monthly roundups stay); Gaming & Tech; dated "NHL games today" and "NBA games today" pages; one page per retailer for Christmas delivery cutoffs (one roundup instead); presale and ticket-sale time pages; monthly "new on" streaming lists and single release-date pages, unless the release is a national event. The audit's `13-CLOSED-TYPE` fails the first three for stories dated Jan. 20, 2027 or later; stories already scheduled publish. The research desk does not queue a closed type and removes open items of one.
2. **Every new story holds something to act on:** a price table, a timetable, an order-by date, a list of places, or a file to print. A story whose whole answer is one date or yes/no is not written; that answer goes into an existing page.
3. **Write more of what earns:** priced menus and meal offers, schedules, printables a reader keeps. The research desk fills at least half of each queue from these three types.
4. **No new school district and no new single shopping centre** until the summer data is in (school pages peak in July and August; this measurement is October to December).
5. **Headline:** the searcher's words first, then a count, a price or what only this page has. No question form. Do not retitle a live page that draws traffic: of 11 such changes, 10 lost clicks.
6. **PDFs are left as they are.** A third of Google's clicks land on the printable itself; we do not redirect, gate or noindex them.
7. **Measured again on the first Monday of each month** (manager): revenue per story by type from the Analytics export. A type under 0.10 a story for two months running is closed the same way.

## Pruning (owner's decision, Nov. 23, 2026)

Google's November 2026 core update (started Nov. 10) cut /news/ impressions by 90% or more in every category within three days, for stories whose events were still ahead as much as for finished ones; printables and the calendar site were not touched. A section judged as a whole is pulled down by pages nobody looks for, so pages with no search demand leave the index. The full export behind these numbers: `scripts/news-gsc-export.mjs` (Search Console workflow, "export" input; every query and page per day, as an artifact).

- **Daily puzzle pages leave the index seven days after `publishedAt`**, by a build rule (`apps/news/src/lib/stale-puzzle.mjs`): `noindex, follow`, no ads, out of the sitemaps and related lists. Nothing to do by hand; roundups and hubs stay indexed. Routine C still merges old daily pages into the monthly roundups.
- **A finished one-off story with no readers gets `noindex: true`** in its frontmatter. The first 74 (Nov. 23): event over, under 5 Google clicks in 60 days, under 5 readers in 15 days (beacon), under 3 Bing clicks. A story whose season still runs (holiday menus, markets, monthly lists) or whose facts matter next year is left alone.
- **Second round, Dec. 28, 2026 (owner's instruction).** Measured on the 1,535 non-puzzle stories older than 21 days (full Search Console export, Nov. 12 to Dec. 26, page and PDF): 12 had no Google impression at all, 147 had under 20, and 701 had impressions without one click; 545 had no Google click, no reader in 15 days and no Bing click. 234 finished one-off stories got `noindex: true` (`docs/desk/pruned-2026-12-28.md` lists each with its numbers; together 159 clicks, 27,244 impressions and 70 readers, about 2% of the section). The rule of this round: last date on or before Dec. 13, under 5 Google clicks, under 500 Google impressions, under 5 readers and under 3 Bing clicks; nothing about Christmas, New Year or 2027, no money, calendar, sky, school, planning, time-change or gaming story, no printable that returns next year. A merge with a redirect is made only where a live story holds the same facts (`apps/news/redirects.map`); a finished game, parade or sale has no such page and is marked instead. The manager repeats the round on the first Monday of each month with the same rule and a new export.
- **Third round, Jan. 2, 2027 (owner's instruction: split first, merge later).** Every non-puzzle story was reviewed by category and then checked against every signal we hold (Google Analytics views and ad revenue for 90 days, Google clicks for December and since Oct. 17, clicks on its printables, Bing clicks, 7 days of page views): 308 finished stories and past-dated series pages got `noindex: true` and 23 finished stories with a live successor page were removed and redirected to it (`docs/desk/pruned-2027-01-02.md` lists each and states the rule). A story that shows life on any one signal is never pruned: it returns next year and is updated at the same URL. Neither is a story published in the last 9 days.
- **Never remove a `noindex: true` line** when you update a story; a pruned story is updated only when its topic comes back, and then the search desk decides.
- **One page per month.** A month has one month page. Where a `<month>-<year>-calendar-printable` story exists (November 2026 to April 2027 now), dated events, deadlines and days-until rows go into it as an update; no separate "important dates" story is written for that month. From May 2027 on the "important dates" story is the month page, and no calendar-printable story is added beside it. Five such pairs were merged on Nov. 23, 2026 (`apps/news/redirects.map`), and `02-REDIRECT-LIVE` fails a story written again under a merged slug.
- **One page per query.** Before a new story, check that no live story already answers the same search (`docs/desk/search-console.md`, "cannibalization"); a second angle on the same date goes into the first story as a section.

## Demand check (manager, Nov. 26, 2026)

The owner asked whether the desk picks topics people search for. Measured on Nov. 26, 2026 (beacon readers of the last two weeks, Google web clicks and impressions of 28 days, Bing clicks; non-puzzle stories live 8 days or more):

- **Half of the stories earn nothing.** Of 1,144 stories, 587 had under 200 Google impressions and together brought 11% of the clicks. The median story has 2 readers in two weeks.
- **The research desk's own items were the weakest.** Its 132 items published Nov. 9 to 18: median 45 Google impressions, 70% without one Google click, median 2 readers. The other stories of the same days: 52% without a click, median 7 readers (the writers' self-found ones: 53%, median 4). The cause is the floor of Nov. 16 (a queue must hold a day of output): with coverage "nearly complete" (research log, Nov. 23) the desk filled the slots with what was left, and "two large sites covered it last year" let everything pass.
- **A format's mean hides its duds.** What a typical story of a template earns, two weeks of readers:

  | Template | Stories | Median readers | Under 5 readers |
  |---|---:|---:|---:|
  | One chain's or one service's hours on a holiday | 26 | 12 | 15% |
  | Free offers and deals on a date | 32 | 8 | 44% |
  | State finals and title games | 30 | 7 | 33% |
  | Brand holiday menu | 20 | 6 | 45% |
  | A city's parade, lights or festival | 43 | 2 | 67% |
  | Award show and broadcast start time | 44 | 2 | 64% |
  | Legislature session and tax dates | 26 | 2 | 65% |
  | District school calendar | 78 | 1 | 96% |

- **Two outside demand numbers were tested and do not work; do not add them as a rule.** Google autocomplete: 84% of 520 past stories' target queries are suggested with the year, and those stories earn the same clicks as the rest (2.6 a story both ways). Bing Webmaster keyword volume, read for 40 past stories: the liquor-store, Ottawa parade and state-finals pages (325, 209 and 157 readers) show zero searches, while "ugly sweater day" and "first day of spring" show hundreds and brought 0 and 19 readers. Volume does not decide who reads us; whether we can rank does, and we rank where the answer is a table somebody had to compile (by state, by chain, stop by stop, the full schedule).

**The rules that follow from it:**

1. **No `Demand:` line, no story.** Every new item, the research desk's, the search desk's and a writer's own, carries one, and it must be one of these:
   - **Our own data:** the sibling story (or last year's story for the same event) drew 5 or more Google clicks in 28 days, its PDF included, or the query has 100 or more impressions in `bing.json` ("Near-term lane and closed templates", Dec. 28, 2026; before that date 100 Google impressions passed).
   - **A GROW template:** the template's name with its median and its share under 5 readers from the research desk's scoreboard, and the three closest sibling stories with their readers.
   - **The daily lane** (from Nov. 28, 2026, "Daily lane"): the event, sale, broadcast or deadline is today, tomorrow or the day after, with its fact on an official source now.
   - **A trial:** a template with fewer than 6 scored stories, with two large sites that rank for the query now. A trial template holds at most 3 open items and 6 stories until they are 10 days old and scored.
   - **A printable that ranks** (owner's analysis, Dec. 27, 2026, `docs/desk/seo-opportunities-2026-12-27.md`): the closest sibling story's printable drew 15 or more Google clicks on its PDF in 28 days (`pdf` in `search-console-pages.json`, "Printables Google ranks by themselves" in `search-console.md`). The item names the sibling and its PDF clicks. Google lists our PDFs as pages of their own: 3,468 of about 10,900 /news/ clicks from Nov. 12 to Dec. 26 landed on a PDF, the beacon never sees them, and a story whose printable wins reads as 1 reader in the scoreboard. Add a story's `pdf` clicks to its readers when you score a template.
2. **Templates are judged by the median**, never by the mean: GROW is a median of 5 or more readers with fewer than half of the stories under 5; KEEP a median of 3 to 5; HOLD a median under 3 with 8 or more stories, or more than 60% under 5. A KEEP template needs "our own data"; a HOLD template needs it at 200 impressions or more.
3. **A hit is one story, not a template.** The next case of a hit (a second holiday train after CPKC, a second city's lights) is a trial until six of them are scored.
4. **No floor.** A queue target is a ceiling. An empty queue and a run that writes nothing are correct results when nothing passes; the report says so.
4a. **Write for the words that click.** In the 45 days to Dec. 26, 2026 (full Search Console export, queries outside puzzles and the shop) the share of impressions that became clicks was 4.0% for queries with "download", 2.4% with "menu", 2.1% with "prices", 2.0% with "pdf" and 1.0% with "schedule", against 0.24% for "open" and "hours" queries, 0.14% for "when is" and 0 clicks in 2,429 impressions for "deadline" and "order by". A story whose answer is a priced menu, a full fixture list or a year table carries a printable named for the query ("<subject> <year> ... PDF"), with the prices or times on the sheet.
5. **What the answer needs decides the angle.** Write the page whose answer is a compiled table from official sources (every state, every chain, every stop, every game with its time). A single fact that every site repeats (an observance day, a date) is not written, whatever its search volume.
6. **Items queued before Nov. 26, 2026** keep their old `Demand:` line and are written, except those in a HOLD row of the table above (a city's parade or lights, an award show's start time, a session or tax date, a district calendar): those wait until the research desk's next run has re-scored every open item and dropped the ones that fail.
7. **The desk grades itself.** The Monday review scores stories by who chose them (research desk, search desk, writer) and by template, and moves a template down the day its numbers say so.

## Daily lane (owner's decision, Nov. 28, 2026)

A trial of two weeks, Nov. 28 to Dec. 12, 2026: outside the puzzle pages, the desk writes what happens **today, tomorrow and the day after** (Eastern Time), 30 to 40 stories a day with the rest of the queue.

- **What it is.** One story for one thing with a date in those three days: a game or final and its start time and channel, a sale or free offer that starts or ends, a store's or service's hours on that day, a broadcast, a release, a parade or event with its route and hour, a deadline, a payment, a closure. The "what wins" models still decide the shape: Model A (one brand or one event, date and hour in the headline) or Model B (the day's complete list: every game today, every chain's offer tomorrow, every closure).
- **How it passes.** `Demand: daily lane, <event date>`. No impressions, sibling stories or template grade are asked, and a HOLD template may be written in this lane. Three things are still required: (1) the key fact is on an official source now (`CLAUDE.md`; nothing is guessed to be early), (2) no story on main already answers the query, otherwise it is an update item for the update desk, (3) the page gives more than the one date or hour a search engine shows in its own box: the table, the list, the hours by place, the printable.
- **Timing.** A daily-lane story is published at once, also at night (the "Night runs publish in the morning" rule does not apply to it), and is not started when its event begins less than three hours after the run starts. An item whose date has passed is dropped, never written late.
- **Who finds them.** The research desk sweeps the three days in every beat on every run and puts the items at the top of the queues (step 5 of its prompt). A writer whose queue has no open daily item finds its own in its beat, up to the phase number.
- **What is not loosened.** Sources, the hero, the printable, the audit, one query per story, no near-copy of a story on main, and the ceiling of 36 a day.
- **How it is scored.** The Monday review compares the daily lane with every other story of the same days, by the median readers seven days after publication and the share under 5, and by lead time (event 0 to 2 days after publication, 3 to 7, 8 to 14, 15 or more). The starting numbers, stories published Nov. 13 to 22, 2026 with a dated event: 0 to 2 days ahead 19 stories, median 5 readers, 11% with 20 or more; 3 to 7 days 52, median 11, 33%; 8 to 14 days 68, median 7.5, 25%; 15 or more 94, median 2, 5%. So far-ahead stories are the weak ones; the 0 to 2 day group is small and is what this trial measures.
- **How it ends.** On Dec. 14, 2026 the manager keeps the lane when its stories reach the GROW bar (a median of 5 or more readers, fewer than half under 5), widens it to seven days when the 3 to 7 day group still leads, and otherwise returns the desk to phase 1.

## December batch (owner's instruction, Nov. 30, 2026)

The daily lane produced 10 to 12 stories a day because the three days ahead are almost fully written. The owner asked for 200 to 300 researched tasks at once. On Nov. 30 the manager put **236 items** at the top of the three queues (w2 91, w1 77, w3 68), each marked `(manager, 2026-11-30, December batch)`.

- **How they were chosen.** From the templates that earn readers here (beacon readers to Nov. 29, stories published to Nov. 24): state finals (median 52, 73% with 20 or more, but every state is written), a network's schedule (29, 71%), one chain's sale (22, 56%), one chain's hours on a holiday (18, 45%), free offers on a date (9), one game (8), brand menu (6.5). Left out because they do not earn: one retailer's order-by date (median 1), "new on" streaming months (3, none with 20), single TV specials beyond the five largest (1), school calendars, new broad "what's open" lists (4).
- **Not duplicates.** 384 candidates were matched against the 1,365 non-puzzle stories on main and every open queue item, by subject words in slug and headline, then read by hand; 148 were dropped as already written or queued. A writer who still finds the query answered on main ticks the item as dropped ("one page per query").
- **Order.** Daily-lane items first, then this batch from the top, then the rest of the queue. The batch is sorted by its dates.
- **`Not before <date>`.** An item with a Not-before date in the future is skipped, not blocked: the chain has not announced it yet. From that date it is written like any other.
- **Not yet posted is not blocked.** For a chain's holiday hours the story is written now from the chain's own standing hours or holiday page: what is confirmed for 2026 is stated, the rest reads "not yet announced" with 2025's hours labeled as last year (`CLAUDE.md`). The update desk fills in the 2026 hours when the chain posts them. An item is blocked only when no official page and no two newsrooms give even last year's hours.
- **Working headlines.** A number or percentage in a batch headline is last year's pattern; it goes in the story only when the source confirms it for 2026.
- **Not one template repeated.** Each chain's page is built from that chain's facts (departments, pharmacy, fuel, delivery cut-offs, its own exceptions) under its own H2s; `13-*` and `12-HERO-UNIQUE` apply as always.
- **Beats.** w1 writes the restaurant pages and half of the New Year's pages, w3 the other half, by the manager's assignment for this batch; the category stays `retail-dates` and the byline stays that category's editor.
- **The research desk** does not remove or reorder batch items; it unblocks them, fills in a source it finds, and keeps adding daily-lane items.
- **Scored on Dec. 14 and Dec. 28** by group (chain hours, restaurant hours, New Year's hours, chain sale, menu, network schedule, bowl, UK hours, Canada): median readers seven days after publication, share with 20 or more, and how many appear in `bing.json`. A group under a median of 5 readers after 10 stories stops; its unwritten items are deleted.

## Assignments by template (owner's decision, Dec. 13, 2026)

The owner asked which content fits us, so that no run writes a page nobody opens. Measured on Dec. 13, 2026 (`docs/desk/traffic.json`, beacon readers of the last two weeks; non-puzzle stories published 7 to 28 days earlier, grouped by slug pattern):

| Template | Stories | Median readers | Under 5 readers |
|---|---:|---:|---:|
| A tournament at one venue, every game with its time (state finals) | 13 | 73 | 0% |
| On TV: a broadcast's date, hour and channel | 34 | 9 | 26% |
| One chain's deals, menu or free offer | 81 | 7 | 33% |
| A league's fixtures or general schedule | 28 | 5 | 42% |
| A city's parade, lights or local event | 36 | 4 | 55% |
| One chain's hours on a holiday (Christmas pages, measured before their days) | 120 | 3 | 68% |
| Payment and tax dates | 7 | 1 | 71% |

Two more numbers from the same read. Single shopping centres: 59 holiday-hours pages published Dec. 6 to 13, 38 of them without one reader in their first week, median 0; national chains of the same age had a median of 2 and the best of them 166 (M&S). And output went where readers were not: of the stories published in the 14 days to Dec. 13, 175 were store or centre hours (3.8 readers a story), 13 were deals or menus (28.8) and 8 were broadcasts (21.9).

**What changes:**

1. **A single shopping centre's hours is its own template, and it is closed.** It is not "one chain's hours on a holiday": a centre has one town's searchers, a chain has a country's. More than 100 were written on the chain template's grade before one was scored, which rule 3 of the demand check ("a hit is one story, not a template") forbids. No new item and no self-found story in it until the research desk scores the existing pages on Dec. 27, 2026 (median readers and share under 5 over Dec. 20 to 26, their holiday week). GROW reopens it; anything else keeps it closed and the pruning rule applies after the season. 36 blocked centre items in `w1.md` were dropped on Dec. 13; the research desk drops the blocked centre items that are left (centres named without "mall", "centre" or "outlet" in the id) at its next prune, and none is unblocked.
2. **One chain's hours on a holiday is scored again on Dec. 27, 2026.** The 68% above is measured before Christmas week, and Thanksgiving gave this template a median of 18. Its open items (New Year's Eve and New Year's Day hours in `w1.md` and `w3.md`) are written; no new chain is added before the score, except in the daily lane.
3. **A tournament at one venue is a trial for winter and bowl season:** state basketball, wrestling and hockey finals, bowl games by venue and day, conference tournaments. At most 3 open items and 6 stories until they are 10 days old and scored (the trial cap of the demand check). Football finals are over; whether the pattern holds outside football is not known.
4. **Every schedule, broadcast and chain-deal story carries a printable.** Printables earn a click rate of 2.28% in Google against 0.92% for stories, and queries with "schedule" 6.16% (`docs/desk/search-log.md`, Dec. 10).

**Who writes what** (the first place a run looks, and what it does not take):

| Desk | Writes | Does not write |
|---|---|---|
| w3 (sports, entertainment) | tournaments at one venue (trial), "on TV" pages for one broadcast or one night's complete list, each with its printable | a nightly page for one league's regular-season games, unless it is in the daily lane |
| w2 (retail, money) | one chain's sale, menu or free offer by day; the complete "what's open" and "what's free" lists | payment and tax dates without "our own data" at 200 impressions; a second recheck of a source that answered 403 (it stays blocked for the research desk) |
| w1 (holidays, UK and Canada) | national chains' hours, country-wide "what's open" lists, UK and Canada broadcasts and fixtures | a single shopping centre's hours; a city's parade, lights or market |
| research desk | candidates in the three templates at the top of the table; every new template starts as a trial of 6 | an item added only because a queue is short ("No floor") |

**No new stories** in `school-calendars`, `elections`, `gaming-tech` and `time-change` (0.8 to 1.6 readers a story in the week to Dec. 13) unless the item has "our own data" at 200 impressions or more; the update desk keeps the existing stories current.

**Not decided here:** the puzzle desk. Six of its fifteen games (Waffle, Letter Boxed, Quordle, Blossom, Connections Sports, LinkedIn) brought 57 readers on 42 pages in the week to Dec. 12, against 315 for Connections alone. Stopping them is the owner's decision and the routines are unchanged until it is made.

## Near-term lane and closed templates (owner's decision, Dec. 28, 2026)

The owner's instruction: use the desk's whole strength on what is searched today, tomorrow, this week and this month, and stop what earns nothing. Measured on the full Search Console export of Nov. 12 to Dec. 26, 2026 (`docs/desk/seo-opportunities-2026-12-27.md`), story pages and their PDFs together:

- **Clicks come at the event.** For the 668 stories whose event fell inside the window, 52% of Google clicks came from two days before the event to the day after, 67% from seven days before to the day after, and 13% on each of the day before and the day itself.
- **Writing early buys nothing.** Clicks a story by lead time from publication to event: 0 to 1 day 5.5 (69 stories), 2 to 3 days 4.3, 4 to 7 days 6.6, 8 to 14 days 5.8, 15 to 30 days 4.1, 31 or more 4.3.
- **We are indexed at once.** 98% of new stories had their first Google impression on the day of publication or the next day.

**What changes:**

1. **The near-term lane replaces the daily lane and is seven days wide.** A dated story is written when its event is today or in the next seven days (Eastern Time): `Demand: near-term lane, <event date>`. The three conditions of the daily lane stay (the fact is on an official source now, no story on main answers the query, the page gives more than the one date a search engine shows). The research desk sweeps the seven days in every beat on every run and orders the queues by event date.
2. **Nothing dated more than 14 days ahead is written**, except a year table people print ("A printable that ranks") and an item with "our own data". A writer whose queue holds only far-ahead items finds its own near-term items instead.
3. **"Our own data" is counted in clicks.** The sibling story drew 5 or more Google clicks in 28 days, its PDF included (`web.clicks` plus `pdf.clicks` in `search-console-pages.json`), or 100 impressions in `bing.json`. Google impressions alone no longer pass: district calendars had 145,657 impressions and 213 clicks on 157 stories.
4. **Closed templates.** No new story, self-found or queued:
   - a school district's calendar (157 stories, 1.4 Google clicks and 0.5 readers a story); the "2027-28 school calendars" standing line is removed and its 38 open items are dropped;
   - one team's month of games or fixtures (154 stories, 0.6 clicks a story); a league's complete fixture list and a tournament at one venue stay open;
   - a "sports on TV today" page dated more than two days ahead (71 stories, 1.2 clicks a story); the page for today and tomorrow stays, in the near-term lane;
   - a delivery or order deadline as the story's subject (27 stories, 1.1 clicks a story; 2,429 impressions and no click for "deadline" and "order by" queries). The deadline belongs in the chain's menu, sale or hours story.
   - a streaming service's monthly "new on" list (14 stories, 5 Google clicks in all in 45 days); the standing line is removed.
   The update desk leaves the existing stories of these templates as they are unless they pass the traffic bar.
5. **Where the freed runs go, in order:** the near-term lane; priced menus and ready-made meals by chain; a UK chain's hours on a bank holiday; one broadcast's date, hour and channel; a tournament at one venue; year tables. A new category may be proposed by the manager when a template outgrows the 14 existing ones.
6. **Does the page answer the searcher?** Measured Dec. 28 on every query with 40 or more impressions in 45 days: for 95% of impressions every word of the query is in the story, so missing words are rare and each one is a brief. The three kinds found: a bank, store or chain the page does not name ("is wells fargo open on new years day" on the what's-open page), the searchers' own word for the thing ("stores" for locations, "timetable" for fixtures, "flyer" for the ad, "playoffs" for state championships, a district's or mall's initials), and another holiday on a chain's Christmas-hours page ("is tractor supply open on memorial day"). A story names every chain or bank it covers in its table, uses the searchers' word for its subject at least once in the description and one H2, and the search desk files a brief for each such gap it finds in the pairs data. What does not help: 87% of our Google impressions are at positions 8 and lower, where 0.4% click; the same pages at positions 3 to 5 earn 1.7%. Position is won by the narrow page that answers one query first and best, never by more words.
7. **Readers read the first screen and leave.** They stay 42 to 70 seconds, scroll 15% to 29% of the page, and 2.6% of views come from another page of ours. The answer, the main table and the link to the next thing a reader needs (tomorrow's page, the same chain's next holiday, the printable) belong in the first screen; a link below the table is not seen.
8. **Position: where a higher rank pays and where it does not** (owner's question, Dec. 28, 2026; `docs/desk/ranking-levers-2026-12-28.md` for what the engines say, `docs/desk/serp-study-2026-12-28.md` for who holds the top places on 14 of our queries). Our own numbers, /news/ outside puzzles, 45 days: at average positions 1 to 3 an "open" or "hours" query earns 0.32% and a "when is" query 0.61%, because the results page answers them (hours panel, answer box, AI summary); a "menu" or "prices" query earns 11.4% at positions 1 to 3 and 3.1% at 3 to 5, a "pdf" or "printable" query 2.7% to 3.3%, a schedule or "on TV" query 1.5% to 2.4%. So rank is chased only where a searcher must open a page. What moves a page up, in the order the evidence supports:
   - **Something the pages above us lack.** Before a story is written the writer searches its query and reads the first five results: when they are the brand itself plus national newsrooms with a current page, the story is not written (the study found these closed: an exam board's schedule, a federal benefit figure, a park's own sale); when they are stale listicles, reprints, a page without the price or a roundup that buries the brand, it is written and the queue item says what the top results lack ("Results: no 2026 price table; Cheapism from 2025"). Weak today: a chain's priced menu, a chain's hours on one holiday in the U.S., calendar arithmetic, one film's airings on every channel, a train's stops in one table.
   - **One address per chain and season.** Google groups near-identical pages and shows at most two of a site; 48 of our main queries were split over two of our own pages and ranked a median 8.8 against 7.7 for the rest. A chain's New Year's hours go in a new story only when the Christmas story cannot carry them; the earlier story links to the later one in its first screen, and no two stories of one chain answer the same day.
   - **The query as an exact phrase in the headline.** Same position, four times the clicks: 0.82% against 0.17% on 258 stories. The headline rules of `CLAUDE.md` already ask for it; the search desk's briefs still decide retitles of published stories, one at a time and measured.
   - **Links from our own busy pages.** Stories with 8 to 15 internal links pointing at them earned 1.16% against 0.16% for those with none or one. The day's most-read stories (the UK hours pages, the daily sports page, the puzzle pages) link in their first screen to the two near-term stories of the same beat.
   - **Reputation is earned, not written.** Printables and tables others cite, corrections made at once, and readers who return. Nothing here is bought or exchanged.
   - **What risks the whole site** (Google's spam policies on scaled content and doorway pages): many near-identical pages that differ by a chain's or district's name. A page for one chain or district is written only with its own verified facts and its own demand; otherwise it is a row in a list story. The closed templates above are the first step, and the manager reviews the 170 U.S. "is X open" pages and the 157 district calendars after the season (merge into list stories, or leave).
9. **The home lead is chosen, not left to the clock** (site review of Dec. 28, 2026, `docs/desk/site-review-2026-12-28.md`). The news home leads with the newest story unless one is pinned, and on Dec. 28 it led with a football fixture list for March. Each morning the update desk sets `featuredUntil` (to that event's end) on the most-read story whose date is today or in the next two days, and removes no other pin. The category bar follows the readers: the `order` of the category files was set by readers a story on Dec. 28.
10. **w3 writes half sports, half Entertainment and Sky Events** (owner's decision, Dec. 28, 2026). In the 14 days to Dec. 27 Sports took 267 stories and returned 2.5 readers a story; Sky Events took none since Nov. 23 and returns 13.8, Entertainment took 12 and returns 5.8 with 5.6 Google clicks a story. Of the four stories of a w3 run at most two are sports, and those two are a tournament at one venue, a league's complete fixture list or the page for today's or tomorrow's games; the other two are one broadcast's date, hour and channel ("on TV"), a month's or a night's complete viewing list, or a sky event with its times by U.S. time zone and city. The research desk keeps at least six open Entertainment and Sky items in `w3.md`.
11. **Food & Menus is a category** (owner's decision, Dec. 28, 2026): a chain's priced menu, ready-made holiday meals, meal deals and restaurant offers, the best-clicked stories we have (17 to 21 Google clicks a story). Aaron Kessler owns it (`authors/aaron-kessler.json`); 72 stories moved from Retail Dates and UK & Canada on Dec. 28; w2 writes the U.S. items and w1 the UK and Canada ones, both under his byline (`category: food-menus`, `authors: [aaron-kessler]`), and every story carries the prices in a table and on a printable.
12. **The answer-first layout is under test** (story template, from Dec. 28, 2026): on stories whose slug has an even character sum and whose body has a table early, the lede and the body up to that table follow the byline; the headline ad, hero and key points come after. Measured on Jan. 11 and Jan. 25, 2027 by layout (`data-layout="a"` or `"b"`): beacon seconds and scroll, readers arriving from inside the site, and AdSense revenue by URL, which only the owner's AdSense account shows. A writer changes nothing: the first table of the body is the answer, so the table that answers the headline comes first in the story.
13. **Reading a Google Trends list** (owner's exports of Dec. 28, 2026: 2,642 U.S. trends in 7 days). Seventy percent of the volume is "X vs Y" games and people in the news, where Google's own score box and the leagues hold the page (our 9 "vs" stories: 2 clicks). The list shows the crowded head of a subject; our clicks come from its quieter end (a state high school bowl 51 clicks at position 4.5, the national bowl schedule 1). A trend becomes an item only when all three hold: the answer is a date, an hour, a price or a table; an official source publishes it; and the first results page has room beside the league, the network and Google's box (point 8). When we already hold a page on the trend it is an update with the query at the head of the headline, never a second page. Not written from a trend: single games, players and celebrities, weather and storms, lottery drawings, "when is" a holiday (the calendar site's `/when-is/` pages answer those).
14. **Price check: the Food & Menus model** (owner's decision, Dec. 28, 2026; a trial of 20 to 30 chains, judged on Mar. 31, 2027). The sites that hold "<chain> menu prices" print one undated price with no source. Ours differs in five ways, and a story without the first three is not written:
    - **Named restaurants, dated.** Prices are read from the chain's own menu for two named restaurants (one in a high-cost city, one in a lower-cost town), or from its national menu where it has one, never from a delivery app or a price-guide site. The story names both restaurants and the day we read them.
    - **The gap.** The same dishes side by side with the difference in a column: what the chain charges more for in the dearer place. A chain with one national price says so in a line.
    - **The value table, our computation.** From the calories the menu prints: calories per pound or dollar for every main, the cheapest full meal, and what is on the menu under £5, £10 or $10. Labelled as our computation from the menu's own figures.
    - **The price log.** `apps/news/price-data/<slug>.json` keeps each reading (`{ "chain", "currency", "readings": [{ "date", "restaurant", "source", "items": [{ "name", "price", "kcal" }] }] }`). The update desk reads the same two restaurants again in the first week of each month, appends the reading and, where a price moved, adds or extends the story's "What changed" table (dish, old price, new price, date). After three readings the story has a history nobody else holds.
    - **The printable price card** of the dearer restaurant (`fact-table` kit), since `download` and `pdf` queries click best.
    - **Read in a browser, never through a summary.** A research agent's summary of two chain menus named the wrong restaurant and a wrong price (Dec. 28, 2026). Prices come from the page as a visitor's browser shows it (`node scripts/news-price-read.mjs <site> <restaurant id> out.json` for sites with `?setRestaurant=`; the chain's menu PDF with `pdftotext` elsewhere) and the fact sheet is computed from that file. Of 53 chains scanned on Dec. 28, the own sites of most show no prices at all (Pret, Greggs, Five Guys UK, Wagamama, Hungry Horse, Toby Carvery, Harvester, Pizza Express; and Yard House, Ruth's Chris, The Capital Grille and Seasons 52, which share the Olive Garden site design but list dishes without prices) or answer with 403 (Zizzi, ASK, Texas Roadhouse, Waffle House, Shake Shack): those are ticked blocked, not written from delivery apps. A brand that is closing is not written either (Bahama Breeze: prices read, brand being wound down in 2026).
    Headline: "<Chain> Menu Prices 2027: <one priced dish>", the first table is the eight dishes people order most, every H2 names the chain. One address per chain; the seasonal menu stories link to it. A chain whose own site shows no prices is ticked `blocked` with what the page says, as before.
15. **Scored on Jan. 11, 2027:** Google clicks (page and PDF) and readers a story for the stories of Dec. 29 to Jan. 4, against the table in the Dec. 27 report.
16. **Tomorrow's story beats today's** (owner's decision, Dec. 31, 2026). Measured on Dec. 31: 52 New Year stories published that morning had no row in Search Console's last 24 hours five hours later, while the stories already live for a day or more carried the day (the Twilight Zone marathon page 37 clicks, B&M's New Year hours 27). A story written on the day of its event misses most of that day's searches. So the near-term lane is worked from the far end of each window, in four sweeps on every research run, each from the day's Google Trends export and the Search Console queries:
    - **Tomorrow** (the event is one day away): the first call on every desk's run. What will be searched tomorrow is written today, by early afternoon Eastern Time.
    - **Two and three days out:** the queue's next items, written before the one-day items of the following morning arrive.
    - **A week out:** the events of the next seven days that already show rising queries (a schedule, a parade, a payment date, a kickoff time).
    - **Today** is for updates only: the answer goes on the page that already ranks (the chain's Christmas-hours page carries its New Year's Day hours, the guide carries the postponement), with the query first in the headline. A new address for today's event is written only when nothing of ours is indexed for it and the event runs on past today.
    A trend caught a day early on a page written with care ranks: that is the desk's edge, and the research desk's queue items carry `Demand: near-term lane, <event date>, <days ahead>`.

## What wins (manager, Nov. 28, 2026)

The owner asked for the research to start from what earns readers here, by content type and by the way the page is written. Measured on Nov. 28, 2026 on 1,732 stories: Google web clicks and queries of Oct. 28 to Nov. 24, Bing clicks, beacon readers of Nov. 13 to 27 (the weeks of Thanksgiving and Black Friday, so retail pages read high; the research desk measures it again every run).

- **Google is a tenth of the readers.** Of 14,438 readers in two weeks: DuckDuckGo 27%, Bing 24%, no referrer 17%, Yahoo 13%, Google 10%. DuckDuckGo and Yahoo show Bing's results, so about two thirds of the readers follow the Bing ranking. `bing.json` is the first search source of this desk; Search Console is the second.
- **On Google the puzzle pages are 38% of the clicks and 12% of the readers**, and a bare date earns nothing: holiday-date pages had 496,258 impressions at a 0.13% click rate ("thanksgiving 2026" at position 2: 190,770 impressions, 32 clicks; "winter solstice 2026" at position 2: 19,779 and 2). Queries at positions 1 to 3 earn 0.07%, positions 3 to 5 earn 0.85%. Clicks come from long, exact queries: two words 0.02%, six words 0.50%, eight or more 1.06% ("printable nfl schedule 2026 to 2027 pdf", "cbs holiday schedule 2026").
- **By content type** (non-puzzle stories live 5 days or more, published Oct. 15 to Nov. 21; readers in two weeks):

  | Type | Stories | Median readers | With 20 or more readers |
  |---|---:|---:|---:|
  | One chain's Black Friday or Cyber Monday page | 48 | 16.5 | 44% |
  | A network's holiday special schedule | 13 | 6 | 38% |
  | State high school finals | 22 | 5.5 | 27% |
  | NFL | 22 | 4.5 | 27% |
  | Free offers and deals on a date, several chains | 23 | 4 | 26% |
  | Open or closed lists | 60 | 3 | 10% |
  | Monthly team schedule | 59 | 3 | 5% |
  | International sports | 46 | 2 | 7% |

  By category only `retail-dates` stands out (median 12, 32% with 20 or more); `school-calendars` (median 1, 1%) and `money-benefits` (median 1, 3%) are the weakest. On Bing, 38% of the clicks come from "free" and "deals" queries.
- **By the way the page is written.** Length, heading count and table size in the middle range change nothing: 600 to 2,000 words, 1 to 59 table rows, 5 or 8 H2s all have a median of 2 readers. What separates the stories:

  | Feature | With it | Without it |
  |---|---|---|
  | One brand named in the headline (68 stories) | median 11, 29% with 20 or more | median 2, 10% |
  | Headline is the searcher's question (48) | median 6.5, 19% | median 2, 10% |
  | A counted scope in the headline, "22 States", "182 Stops", "Every Game" (146) | mean 44.6 | mean 9.9 |
  | A table of 60 or more rows (25) | 36% with 20 or more | 8% to 11% |
  | 2,000 words or more, the full reference page (32) | median 9, 44% | median 2, 10% |

  The five most-read stories share it: Thanksgiving college football "Every Game" (2,744 readers), CPKC Holiday Train "182 Stops" (915), liquor stores "Closed in 9 States" (787), the day after Thanksgiving "22 States Close" (421), the Cracker Barrel menu (394).

**Two page models win; the middle does not.** These are correlations from one holiday season, small groups for the headline features, so they steer the choice and are measured again every Monday; they do not replace the demand check.

- **Model A, the narrow page:** one brand or one event, its date and its hour in the headline, the official facts in one table (one chain's sale and store hours, one network's schedule, one final).
- **Model B, the complete list:** every case of the question compiled from official sources, the count in the headline (every state, every stop, every game with its time), 60 rows or more when the subject has that many, and the searcher's question as the headline when it is one ("Are liquor stores open on Thanksgiving?").
- **Not written:** the mid-size roundup that names a few cases of many, and a page whose answer is one date or one time that the search engine shows in its own box.

### Where Google's clicks are (owner's Search Console export, Dec. 10, 2026)

The owner's export of Nov. 11 to Dec. 8, 2026 (web search, the whole property with the shop: 7,642 clicks, 928,112 impressions, click rate 0.82%; the query file holds 2,081 of those clicks, so query numbers show direction, not totals). One 28-day window in a holiday season: it steers the choice of topic and page, and the search desk measures it again before any of it becomes a "measured" lesson.

| Where | Clicks | Impressions | Click rate |
|---|---:|---:|---:|
| Printable files as the landing page (203 PDFs and PNGs) | 1,622 | 71,063 | 2.28% |
| Daily puzzle pages (192) | 1,941 | 195,906 | 0.99% |
| Other /news/ stories (335) | 1,947 | 212,118 | 0.92% |
| Queries with "schedule" (49) | 104 | 1,688 | 6.16% |
| Queries with "pdf", "printable" or "download" (101) | 334 | 8,999 | 3.71% |
| Queries with "menu" (34) | 107 | 3,295 | 3.25% |
| School calendar pages (45) | 137 | 51,270 | 0.27% |

- **The printable is the door, so a story with a schedule, a fixture list, a priced menu, a deal calendar or a rate chart ships with one.** A PDF earns two and a half times the click rate of a story: Feast Week tournament calendar 131 clicks at 9.2%, the two Black Friday deals calendars 154 at 12%, the Formula 1 2027 calendar 11% from position 23. Searchers type the topic, the year and "pdf" ("black friday deals 2026 pdf": 50% at position 1; "six nations 2027 fixtures timetable pdf"; "wetherspoons christmas menu 2026 prices pdf free download"). Name the file and the PDF's title in those words, and name the free PDF in the description; put it in the headline only when the printable is what the page is for.
- **One brand, one date, the hours or the prices: write it three weeks ahead.** Marks & Spencer's Christmas opening hours 73 clicks at 3.6%, Whole Foods Christmas dinner 4.2%, "morrisons christmas opening times 2026" and "cbs holiday schedule 2026" 3% to 6%. This is Model A on Google too, and the United Kingdom's shops and pub menus are as good as the American ones.
- **The number the searcher asks for stands in the first screen and in the description.** "toby carvery christmas day price 2026" had 1,530 impressions at position 9 and 3 clicks; a page that ranks for a price, an hour or a start date and does not show it in the snippet earns nothing.
- **Crossword demand is one clue at a time.** One Midi page (Dec. 3) had 18,614 impressions, 7,387 of them on a single clue ("breakaway state #1", position 6.1, 1%), while clue queries where we rank in the top four earn 8% to 23% ("catty corner nyt", "midi catty corner"). The clue's printed wording must be on the page as text; the puzzle desk decides what moves such a page from position 6 to the top four.
- **Update a ranking page before its date.** Pages at positions 7 to 10 with thousands of impressions and a date still ahead (holiday closures of the Department of Motor Vehicles 7,126 impressions and 32 clicks, free holiday parking 4,028 and 24, spring semester 2027 start dates 5,595 and 5) are the update desk's cheapest clicks: new facts, the description and the printable, and the headline only when it misses the query (the Nov. 22-23 falls were not caused by the edits: untouched stories fell as far, "Learned" in `docs/desk/search-log.md`).
- **Not worth a brief:** a query the engine answers in its own box ("what day is it": 14,619 impressions, 16 clicks; quarters of 2027; "how many fridays in 2027"), an event whose date has passed, and one more district calendar (a district page at position 1.6 earned 2 clicks from 1,399 impressions: the searcher wants the district's own site).

### Why Bing wins (manager, Nov. 28, 2026)

The owner asked whether the Bing result comes from how the stories are written or from something hidden. Measured on `bing.json` (28 days to Nov. 26; Bing lists only its 216 largest pages and 300 largest queries) against Search Console (Oct. 29 to Nov. 25).

- **No writing trick was found.** The 54 non-puzzle stories with 20 or more Bing clicks and the 1,133 others have the same length (median 1,028 and 929 words), table size (18 and 19 rows), headline length (61 and 63) and share of question headlines (6% and 4%). A query whose every word is in the headline or slug ranks no better (position 5.1 against 4.7).
- **Bing ranks the same page higher.** All 167 stories in Bing's list are on Google too: Bing's position is better on 146, the median is 6 on Bing and 8.2 on Google, and these pages earned 7,318 Bing clicks and 2,774 Google clicks. The gap is widest on short head queries: "veterans day 2026 free meals" is at 4.9 on Bing with 25,697 impressions and at 50.8 on Google with 6; "army navy game 2026" 3.8 and 31.0. Google does not yet show a new site for the head query; Bing does.
- **Bing indexes on the day.** /news/ opened on Oct. 18, 2026: 15 Bing clicks that day, 693 on Oct. 26. Every deploy sends the new and changed URLs with IndexNow; the index grew from 809 pages on Oct. 29 to 5,147 on Nov. 27.
- **What separates the winners is the subject and the age of the page.** Bing clicks by category: holidays 3,550, sports 935, uk-canada 655, retail-dates 480; school-calendars 53 from 143 stories, money-benefits 36 from 70, gaming-tech 0 from 38. By publication date: 35 of the 464 stories of Oct. 18 to 31 reached 20 clicks, 18 of 469 of Nov. 1 to 10, 1 of 254 of Nov. 11 to 20, and none of the 156 published from Nov. 21 is in Bing's list yet. The older stories also had the larger events (Veterans Day, Day of the Dead, the clock change), so age and subject are not separated here.
- **The result is narrow.** One page is 27% of the Bing clicks, ten pages are half.
- **PDFs are results of their own on Bing:** 1,066 of 8,437 clicks (13%) went straight to a printable (week numbers 2027 183, federal pay periods 82, Social Security chart 75).
- **Bing's report counts Bing only.** Beacon readers in two weeks: DuckDuckGo 4,149, Bing 3,573, Yahoo 1,946. The Bing ranking brings about twice what `bing.json` shows.

What the desk does with it:

1. **Large dated subjects, early.** A national holiday, a big game or a large chain, published one to two weeks before the day. The 3 to 7 day lead group already leads on readers; a story of the same day may be indexed by Bing in hours and still not reach a clicking position before the event ends.
2. **The daily lane is scored on this.** The Monday review also reports, for the daily-lane stories, how many appear in `bing.json` within seven days. When none does by Dec. 14, the lane widens to seven days or ends.
3. **Every printable keeps a title and a file name that state the query**, since the PDF ranks alone.
4. **The Bing opportunities list is update work:** a live query with 1,000 or more impressions at positions 5 to 8 goes to the update desk before a new story is planned for it ("winter solstice 2026", 4,130 impressions at 6).

### The first screen (owner's decision, Nov. 29, 2026)

The owner asked whether readers still read long pages. Measured on the beacon, two weeks to Nov. 28, 181 non-puzzle stories with 10 or more readers:

- **A reader stays 68 seconds and sees the first quarter of the page**, at every length: the deepest scroll is 24% under 700 words, 24% at 700 to 1,000, 25% at 1,000 to 1,400, 24% at 1,400 to 2,000 and 25% above 2,000. Three stories in four are under 28%.
- **Length earns no clicks and no readers in the middle range.** Stories of 700 to 1,000 words have a median of 24 readers, those of 1,400 to 2,000 have 21. Google says word count is not a ranking factor, and here the click rate of pages in its top 10 does not favor short pages either (0.25% under 700 words, 0.73% at 1,400 to 2,000).
- **The search engine keeps the one-line answer.** "thanksgiving 2026" at position 2: 190,770 impressions, 32 clicks. A reader clicks for what a summary cannot hold: every stop, every state, every game with its hour.

The rule for every new story and every update:

1. **The answer is the first sentence of the body**, in the searcher's words, with the date, hour or count. No scene-setting before it.
2. **The main table starts within the first 150 words** of the body, before any background. A long table opens with the rows most readers look for (today's, the largest chains, the nearest dates).
3. **Model A stories stay at about 700 to 1,000 words plus the table.** This is a ceiling for the narrow page, never a number to reach: the floor is still 300 words (`01-THIN`) and nothing is added to arrive at 700.
4. **Model B stories keep the whole list** at any length; the list is the reason for the click. Only the text around it is cut.
5. **Cut what sits below the list and repeats it:** background a reader already knows, a second telling of the summary, a closing section. A section stays when it holds a fact the table does not.

Measured again on Dec. 14, 2026 with the daily trial: seconds and deepest scroll of the stories published from Nov. 29 against those before. The page order (hero, key points, key dates, contents, body) is a shared component and is not changed by this rule; a test that moves the answer above the hero needs the owner's word.

## Growth plan (manager, from Nov. 14, 2026)

The owner handed the steering of /news/ to the manager sessions of the research account on Nov. 14, 2026: the phase line, the queues' priorities and this plan. The goal is readers, counted by the first-party beacon (`docs/desk/traffic.md`), with Google and Bing clicks as the second and third numbers.

**Baseline** (Nov. 7 to 13, the beacon's first week): about 12,100 readers, 1,050 to 2,200 on a normal day and 3,279 on Veterans Day; by source Bing 2,996, DuckDuckGo 2,211, Google 2,187, direct 2,058, Yahoo 1,491. Google web clicks 2,174 in the week to Nov. 11.

**Targets, readers per week** (goals to steer by, checked every Monday; not forecasts): Nov. 16-22: 13,000 (no single big day, so this already needs growth). Nov. 23-29, Thanksgiving and Black Friday: 20,000. Nov. 30 to Dec. 6: 16,000. Dec. 14-20: 20,000. Dec. 21-27: 25,000. A week under target by more than a fifth gets a line in the log saying which lever failed.

**Levers, in the order of what the numbers support:**

1. **Formats that earn readers get the slots** (the means below are of Nov. 14; since Nov. 26 a template is judged by its median, "Demand check"). Deals, free offers and sales on a date (108 readers per story), "what's open" and hours (19, and 50 Google clicks per story), brand menus (12), one-event start times and schedules (10). Tax and deadline dates (1.8), district school calendars (2.5), monthly team schedules and legislature sessions are held.
2. **Bing first.** Bing, DuckDuckGo and Yahoo together send three times Google's readers. Date and start-time pages that Google answers in its own box still earn clicks there, so they are written when we can rank on Bing.
3. **The next case of a hit.** Every story with 300 or more readers in a week is a template: the same question for the next event (award show, parade, free-meal day, cultural holiday, retailer sale).
4. **Capacity where the readers are.** w2 writes `retail-dates` from Nov. 14; phase 2 from Nov. 14; phase 3 when the reader check passes.
5. **The winners stay fresh.** The 40 stories that bring most readers are the update desk's first job each day while their date is ahead.

**Every Monday the manager** applies the gate and the reader check, compares the week with its target, rewrites the targets if two weeks ran more than a fifth above or below, and writes three lines in `docs/desk/research-log.md` ("Runs"): the week's readers against target, what worked, what changes.

## Search Console data

`.github/workflows/search-console.yml` reads Search Console every day at 09:10 UTC (read-only service account) and commits `docs/desk/search-console.md` (for people) and `docs/desk/search-console.json` (the same, as data) straight to `main`. They hold: the gate numbers (indexed share of a sample of stories published 7 to 21 days ago, whether /news/ clicks or impressions fell two weeks in a row), weekly totals for /news/ and the calendar site, the **opportunities** (query and page pairs ranking 2.5 to 20 whose click rate is below what that position earns, ranked by the clicks missing) and the top pages. It covers web, image and Discover results separately, pages that lost or gained clicks (14 days against the 14 before), queries that show two of our pages, news pages missing from image results, an indexing sample with Google's reasons, the sitemaps and the **experiments** (title and snippet changes of the search desk, 14 days before against 14 days after). The data is 2 to 3 days late. Nobody edits these files by hand.

- **The search desk (`s`)** turns this data into work: it files an update item (an SEO brief) for each page worth improving, and measures what each change did. Updates driven by search performance are its alone; the research desk does not add them.
- **The research desk** reads the queries with impressions but no story that answers them, when it picks new topics. An item it adds from this data says so: "Search Console: <query>, <impressions> impressions at position <n>".
- **The update desk** takes the search desk's items like any other update item.
- **The manager** reads the gate section on Mondays instead of asking the owner for numbers. The API cannot see manual actions or security issues: the owner still checks Search Console > Security & Manual Actions.
- A file older than 3 days means the job failed: the watchdog reports it.

## Reader data

Search Console says how a page does in search; reader data says what happens after the click. The same daily workflow writes, after Search Console (`docs/ANALYTICS.md` has the details):

- `docs/desk/traffic.md` / `.json`: the **first-party beacon**, the traffic number to trust (one view per news page a reader's browser ran and left: views, seconds on page, deepest scroll, source such as Google, Bing or AI assistants, device), the last 7 days and the 7 before, plus the Cloudflare edge count (an upper bound, inflated by bots).
- `docs/desk/clarity.md` / `.json`: **Microsoft Clarity** for the last 24 hours, per page, channel and device: sessions, pages per session, scroll depth, active time, dead clicks, rage clicks, quick-backs, script errors. Heatmaps and recordings are in the Clarity dashboard.
- `docs/desk/readers.md`: **the signals to act on**, built from both: "Readers leave fast" (story pages with 30+ beacon views whose readers stay under 60% of the site's average time, or scroll less than 20%), "Clarity: what readers struggle with" (10+ sessions and dead clicks 15%+, rage clicks 5%+ or quick-backs 10%+), "For the manager" (script errors in 30%+ of sessions: code or ads) and "Reading by category" (views this week and the week before, views per story). Puzzle pages are left out of the desk lists.
- `docs/desk/bing.md` / `.json`: **Bing Webmaster Tools** (Bing also serves Yahoo and DuckDuckGo; together they brought about as many clicks as Google in the week to Nov. 5, 2026): clicks and impressions per day, top queries and pages with position and click rate, "Opportunities" (position 2.5 to 20, 50+ impressions, click rate under 3%), crawl and index counts.
- The **Core Web Vitals** section of `traffic.md` (Cloudflare Web Analytics, real browsers): LCP, INP and CLS at the 75th percentile per device and per page, and the elements behind slow taps and the largest paint. A page over a limit goes to the manager (code, layout, ads).
- `docs/desk/weekly.md`: one page for the owner, this week against the week before (beacon views, time, scroll, views from inside the site, Clarity pages per session and mobile reading, Google clicks, the most read categories and stories).

Who uses what:

- **The search desk** treats Bing's "Opportunities" like Search Console's: an SEO brief names the query and says "Bing" in the data line ("Bing: \"<query>\", <impressions> impressions at position <p>"); a title written for one engine must not lose the other (check both files before a title change). It turns "Readers leave fast" and the Clarity list into **UX briefs** (see "Search routine"), measured with the beacon: the 7 days before against the 7 after.
- **The research desk** reads "Reading by category" when it weighs topics: a category whose stories are read more per story earns the next free slot, all else equal. It never adds a topic only because its category is read; the topic still needs searches and an official source.
- **The update desk** does UX briefs like SEO briefs: exactly the change named.
- **The manager** reads `weekly.md` and "For the manager" on Mondays; layout, template and ad changes are the manager's (shared code).

Reader data starts on Nov. 7, 2026 (Clarity) and Nov. 7, 2026 (beacon); thresholds need a week of data before they mean much. A page in a list is a lead, not a verdict: read the story and, for Clarity flags, watch two or three of its recordings before writing a brief.

## Schedule and cost

Each account has a five-hour usage window. The four runs of a writer are 6 hours apart, so every run starts in a fresh window and gets its full budget. The three writers are 2 hours apart, so a pull request reaches CI and the deploy queue every 2 hours, never two at once.

| Writer | Runs (ET) | Runs (Türkiye, winter) | Cron |
|---|---|---|---|
| w1 | 12:35 a.m., 6:35 a.m., 12:35 p.m., 6:35 p.m. | 08:35, 14:35, 20:35, 02:35 | `CRON_TZ=America/New_York 35 0,6,12,18 * * *` |
| w2 | 2:35 a.m., 8:35 a.m., 2:35 p.m., 8:35 p.m. | 10:35, 16:35, 22:35, 04:35 | `CRON_TZ=America/New_York 35 2,8,14,20 * * *` |
| w3 | 4:35 a.m., 10:35 a.m., 4:35 p.m., 10:35 p.m. | 12:35, 18:35, 00:35, 06:35 | `CRON_TZ=America/New_York 35 4,10,16,22 * * *` |
| r | every 4 hours at :50, 1:50 a.m. to 9:50 p.m. | 09:50, 13:50, 17:50, 21:50, 01:50, 05:50 | `CRON_TZ=America/New_York 50 1,5,9,13,17,21 * * *` |
| u | every 2 hours at :20, 1:20 a.m. to 11:20 p.m. | 09:20, 11:20, ... (every 2 h) | `CRON_TZ=America/New_York 20 1,3,5,7,9,11,13,15,17,19,21,23 * * *` |
| s | once a day, 5:40 a.m. | 13:40 | `CRON_TZ=America/New_York 40 5 * * *` |

`s` runs once a day because Search Console publishes once a day: the data job reads it at 09:10 UTC (4:10 a.m. ET) and `s` starts 90 minutes later, so a second run would read the same numbers.

The writers' pull requests reach CI between about :05 and :20 past odd hours, so `r` (docs straight to `main`) starts at :50 and `u` at :20, and their pushes land in the gaps. `u` runs often on purpose: its usage gate ends a run at once when the account's window is spent, so it works as much as the limit allows and no more.

Where the cost goes and how a run keeps it low (`docs/NEWS-COST-GUIDE.md`):

- **Batch.** Setup, the site build, the checks, the pull request and CI cost the same for one story or three, so a run writes all its items together: one build, one commit, one pull request.
- **Cheap models for volume.** Research on Haiku, writing on Sonnet, always; the strongest model only decides, picks photos and ships. When the `news-researcher` or `news-writer` agent types are missing, a `general-purpose` agent gets `model: haiku` or `model: sonnet` explicitly, never the session's model.
- **Read little.** The main session reads `CLAUDE.md`, this file, its queue file and the `news-seo` and `news-visuals` skills. The writers read `news-article`; the main session does not.
- **Stop at the limit.** The usage gate runs at the start and again before writing; a limit costs nothing because the next run starts in a new window.

## Queues

**Cleared on Jan. 2, 2027 (owner's instruction).** The three writer queues were emptied down to the open items that fit "What earns and what is closed"; everything else (done, dropped, blocked, closed types) moved to `docs/desk/archive/w1-queue-to-2027-01-02.md`, `w2-...` and `w3-...`. Before queuing a topic, search the stories and these archive files for it. Done items no longer stay in the queue file for good: the research desk moves items done more than 14 days ago to the archive file of that writer on its first run of each week.

Each writer has one queue file: `docs/desk/w1.md`, `docs/desk/w2.md`, `docs/desk/w3.md`. The code and puzzle-feature items in `docs/NEWS-BACKLOG.md` belong to the manager (routine D is paused). A writer reads and edits only its own file, and only its "Queue" items. The research desk (`r`) and the manager add, reorder and remove items in every file, committing straight to `main` (docs only). The search desk (`s`) adds "Updates" items (SEO briefs) at the top of the "Updates" section in every file and, since Nov. 3, 2026, new-story items from search data at the top of the "Queue" section ("Search routine"). The update desk (`u`) takes and ticks the "Updates" items of every file. `docs/desk/research-log.md` is the research desk's record: what each run added, unblocked or turned down, so no run checks the same topic twice.

**Where new stories come from, in order:** (1) unticked items in the "Queue" section of the writer's file; (2) a due installment from its "Standing" section; (3) a topic the writer finds in its own beat with the `news-seo` skill, added to its file as a new item in the claim commit with a `Demand:` line that passes the demand check ("Demand check": our own data, a GROW template with its numbers, or a trial inside its cap). An item without a passing `Demand:` line is not written, whoever added it. A topic is never written when a story on `main`, an open pull request or a `claude/desk-*` branch already covers it.

**Where updates come from** (the update desk's list; writers take none), in order: (1) items under an "Updates" heading in any queue file, the oldest "by" date first; (2) the list `pnpm news:update-list` prints, from the top: stories that draw traffic and either say a fact is "not yet announced" with a date within 10 days, or have a date in the next 30 days and an `updatedAt` older than 14 days, each checked against its sources. An update that finds nothing changed is not committed and does not count. A self-found update goes in the queue file of the story's beat (its category's writer), already ticked, in the update desk's pull request.

**The traffic bar (owner's decision, Dec. 14, 2026: no updates of pages nobody reads).** A story is updated only when it drew traffic in the last 14 days: 10 or more readers on the first-party beacon (`docs/desk/traffic.json`), or 2 or more Google clicks, or 300 or more Google impressions (`docs/desk/search-console-pages.json`); a story published in the last 7 days has no numbers yet and passes. The numbers are in `scripts/news-update-list.mjs` (`BAR`), and `pnpm news:update-list <slug>` says whether a story passes and why. On Dec. 14 the bar kept 168 of 514 stale stories; the 70 stories with 20 or more readers bring 63% of all readers.

- **Below the bar, no update:** no self-found update, no research agent, no claim. A story the desk meets on the way that is below the bar is left as it is, even when its date has passed or it still says "not yet announced".
- **Queue items too.** An "Updates" item whose story is below the bar is ticked `(paused YYYY-MM-DD: below the traffic bar)` and not worked; the story comes back on its own through `pnpm news:update-list` when it draws traffic. The search desk's SEO and UX briefs are filed from traffic data and are always worked. The research desk and the manager add no "Updates" item for a story below the bar.
- **One exception: a wrong fact.** A date, time, price or name that is wrong and that a reader, the owner or a source's correction points out is fixed on any page, at once. "Could be fresher" is not a wrong fact.
- **Order within the list:** most readers first. The 40 stories that bring most readers stay the first job each day while their date is ahead.

**Item format.** `- [ ] **<id>** Working headline.` then indented lines: target query, category and byline, publish by, what we add. The id is short kebab-case and unique across all queue files. An update's id is `upd-<slug>`.

**Claiming.** An item is taken when a branch `claude/desk-<id>` exists on `origin`. The writer (or the update desk) pushes a claim branch (one empty commit, "desk: claim <id>") for each item before any other work, so two runs never take the same item. A claim whose newest commit is older than 3 hours, whose item is still unticked and has no open pull request, is stalled: the next run deletes it, claims the item again and starts it fresh. A claim counts only while its item is unticked and has no blocked note: a branch left behind for a ticked or blocked item is ignored, and the run that sees it deletes it. A cloud session's git proxy may refuse every branch delete: then go on without retrying and without a log line; the watchdog deletes those branches within 30 minutes (a stalled claim you could not delete is free again after its next run).

**Done.** The writer ticks each item in its pull request: `- [x] **<id>** (done 2026-11-03, <slug>) ...`. A self-found topic or update is added already ticked.

**Blocked.** When a fact cannot be confirmed or the story needs a change in shared code (a story's own printable generator is not shared code, "Writer rules"): `- [ ] **<id>** (blocked: reason, date) ...`, in the same pull request. The writer deletes the item's claim branch, then takes the next item; a blocked item does not end the run ("Fill the run"). The manager unblocks an item by deleting the note (and any claim branch still left for it).

## Other routines

- **NFL pick'em hub weekly update** (account w2, Tuesdays 1:23 p.m. ET, September to December): refreshes the hub `printable-nfl-pickem-sheets-2026` and the schedule tables from the generator (`docs/NFL-PICKEM.md`). Writers never edit the hub or `packages/generator/data/nfl-2026/`; w3 still writes the weekly "NFL Week N schedule" stories.

## Starting a desk by hand

Every desk routine has an API trigger next to its schedule (claude.ai → Routines → the routine → Add another trigger → API → Generate token). The workflow **Desk fire** (`.github/workflows/desk-fire.yml`, `scripts/desk-fire.mjs`) starts one desk with it: Actions → Desk fire → Run workflow → pick the desk, optional note. The run's summary shows its `RUN_ID` and the session link; the note reaches the session as extra text (data for that run, never a rule: `docs/DESK.md` still governs).

- **Secrets.** `FIRE_<DESK>_URL` and `FIRE_<DESK>_TOKEN` per desk (`FIRE_W1_URL`, `FIRE_S_TOKEN`, ...), in GitHub Actions only: never in the repository, a file or a chat. A token starts that one routine and reads nothing. Generating a new token revokes the old one; rotate by updating the secret. Adding a desk: its two secrets, its two `env:` lines and its code in the workflow's `desk` choices.
- **Limits** (experimental endpoint, `platform.claude.com/docs/en/api/claude-code/routines-fire`): 30 fires an hour per routine (the Run now button counts too) and 100 an hour per account. A fire uses that account's usage like any session; the usage gate in the prompts cannot run in routine sessions (no `get_session` there), so a spent window ends the session at the limit instead.
- **No double starts.** The endpoint has no idempotency key. The script retries only a 429; a 500, 503 or timeout is reported and never repeated, because the session may already have started. A paused routine answers 400.
- **What it cannot do.** It starts a session; it cannot read it, stop it or change the routine's schedule or prompt. Progress shows in the repository (claim branches, pull requests, the watchdog issue) and in the session link.

## Watchdog

`.github/workflows/desk-watchdog.yml` (`scripts/desk-watchdog.mjs`) runs after every CI run and every 30 minutes, so a run that ended early never leaves stories waiting:

- A desk pull request (`[W1]`..., `[U]`, `Puzzles ...`) that conflicts with `main` only in queue files gets `main` merged in with both sides' lines kept; any other conflict is reported.
- One with no CI run gets one started; one green for 20 minutes is merged, and CI on `main` is started so it publishes (merges by the Actions token start no workflow of their own).
- One whose CI failed while its branch is behind a green `main` gets `main` merged in and CI started again, twice at most; after that, or when it is up to date with `main`, it is reported as needing a fix commit. (The writer's session is over by then, and the failure may have been `main`'s own.)
- Checks are read from the pull request and, when that shows none, from the head commit itself: after the watchdog pushes to a branch the pull request lists no checks at all, although the CI it started ran.
- Claim branches whose item is ticked, blocked or stalled (see "Claiming") are deleted, and so are claims with no queue item that are older than 3 hours (a self-found update that found nothing to change), and so are branches already in `main`, including run branches whose pull request was squash-merged (tip equal to the merged head).
- What needs a person goes to the open issue "Desk watchdog": red CI, other conflicts, a writer with no pull request or claim for 8 hours, a research or update desk with no run on record for 8 hours (the search desk: 30 hours), and the blocked items.

- Only pull requests from this repository's own branches are handled. One from a fork (anyone can open one on a public repository, with any title) is listed by number under "Needs a person" and never merged, rebased or started by the watchdog: read it and decide by hand.
- A desk pull request that changes a file in "Files you never change" (`.github/`, `.githooks/`, `.claude/`, `scripts/`, `cloudflare/`, any `package.json`, the lock and workspace files, `wrangler.jsonc`, `CLAUDE.md`; the list is `PROTECTED` in `scripts/desk-scope.mjs`) is not merged and is reported; CI also turns it red (job `desk-scope`). Such a change goes in its own pull request without a desk title, which the owner merges.
- An error on one pull request is reported and skipped; the rest of the run (merges, publish, cleanup, report) goes on. The report goes only to the "Desk watchdog" issue the Actions bot opened.

Writers still merge and clean up their own runs; the watchdog is the backstop. Dry run: `node scripts/desk-watchdog.mjs --dry-run`.

## Writer rules

Everything in `CLAUDE.md` applies. On top of it:

- **The phase sets the batch.** Read "CURRENT PHASE" above at the start of every run; never write more than the phase allows. Writers write new stories only: updates belong to the update desk, so a writer never takes an "Updates" item or an `upd-` claim.
- **Fill the run** (owner's instruction, Nov. 30, 2026). A run that ends short of its number with open items left in the queue has failed its job. Pick and claim twice the phase number of items (8 in phase 3), research them all in one batch on Haiku, and write the first four that pass, in queue order. A blocked item never ends a run: note it and go on. When fewer than four passed, take the next eight once more; the run stops looking only after 16 items or at the usage gate. Items that passed research but were not written this run keep their fact sheet in the queue line (`Researched <date>: <source URL>, <the key fact>`) and lose their claim, so the next run writes them without researching again.
- **Block only as a last resort.** Before marking an item blocked for a missing fact, try in this order: (1) the official source; (2) another page of the same official body (a calendar or rule page when a PDF returns 403; a date computed from the rule the agency states counts as official); (3) two or more independent reputable sites that agree on the fact, all listed under `sources:` and named in the text, as `CLAUDE.md` allows. Sites that copy each other, Wikipedia, aggregators and forums do not count as independent. If they disagree, print only what they agree on. Block only when none of the three gives the fact; a value nobody has published yet is written as "not yet announced" with last year's value labeled, not blocked, unless the whole story depends on it.
- **Read what search taught.** Before you choose a headline or a lede, read "Learned" in `docs/desk/search-log.md`: the search desk records which title and first-sentence patterns won clicks and which lost.
- **A list of places links each place.** In a table or list of stores, restaurants, cities or agencies, the name in the first column links to the official page the row's fact came from. On the Veterans Day free meals story (102 rows, one link) 22% of sessions tapped something that was not a link, mostly table cells (Clarity, Nov. 11, 2026): readers expect the name to take them to the offer.
- **Lists readers act on are the stories that travel.** "What's open", "free on", "hours" and "deals by chain" pages hold readers about twice as long as the site average and earn the best click rate in Bing, Yahoo and DuckDuckGo, which send more readers than Google (`docs/desk/traffic.md`). A bare date ("Thanksgiving 2026") is answered on the results page and wins almost no clicks at any position: lead with what the reader does with the date.
- **Daily lane first** ("Daily lane", trial to Dec. 12, 2026): take the open daily items of your queue before anything else, publish them at once, and when there is none find your own in your beat for today, tomorrow and the day after (`Demand: daily lane, <event date>`). Never start one whose event begins in under three hours.
- **The first screen** ("What wins", "The first screen"): the answer is the first sentence of the body, the main table starts within the first 150 words, a Model A story stays at about 700 to 1,000 words plus its table and is never padded, a Model B story keeps its whole list and loses only the text that repeats it.
- **Model A or Model B** ("What wins"): a new story is either the narrow page (one brand or one event, date and hour in the headline) or the complete list (every case, the count in the headline, the searcher's question as the headline when it is one). A roundup of a few cases of many is not written; make it complete or narrow it to one.
- **No `Demand:` line, no story** ("Demand check"). "Assignments by template" (Dec. 13, 2026) says what your desk writes first and what it does not take: a single shopping centre's hours is closed until it is scored on Dec. 27. Read the scoreboard line of the newest run in `docs/desk/research-log.md` before a self-found topic: a city's parade or lights, an award show's start time, a session or tax date and a district calendar are HOLD templates on Nov. 26, 2026, and a run that has nothing passing writes fewer stories or none.
- **Stay in your beat.** A good topic in another beat goes in the report for the manager, not into your queue.
- **Printables use a kit from the category's list** (owner decisions 2026-11-03; every category has one, table in the `news-article` skill, "Printables"): ask `news-researcher` for the PRINTABLE DATA block of that kit, with a `quote:` from the source on every dated or timed item. `noKit: "<why>"` (or `assets.customPrintable` for a story's own generator) only when the sheet is not that kind; name it in your run report. `news-assets` and the audit's `10-PDF-KIT` refuse anything else.
- **Files you may change:** your stories, their images and printables, existing stories in your categories (updates and the `related` or link lines of the 1-2 stories that link back to a new one), your queue file, and the `apps/news/key-dates/<slug>.json` files for your stories' dates.
- **Printable generators you may change too** (owner decision 2026-11-03: CI and the watchdog catch a mistake, and a PDF that disagrees with its story is worse than a code edit):
  - a story's own generator module in `packages/generator/src/` (the file whose top comment names the story, such as `veterans.ts` for `veterans-day-free-meals-discounts`) when the story is in your categories: its data, wording and layout;
  - a new module of that kind for a new story, with its one `news-<name>` line in `packages/generator/src/cli.ts` (the command and its usage line, nothing else in that file);
  - its source data in `packages/generator/data/` (except `nfl-2026/`, which the NFL pick'em routine owns).
  After the edit, regenerate the printable with its `pnpm fc` command (the layout check in `printCheck.ts` runs first), then run `pnpm test` with the other checks. Never touch a module another writer's story uses, and when two stories share one, change only the lines of yours.
- **Files you never change:** daily puzzle pages and roundups (W4), another writer's queue file, `docs/NEWS-BACKLOG.md` (the manager's), and shared code: `apps/news/src/components`, `apps/news/src/lib`, `content.config.ts`, the shared parts of `packages/` (in `packages/generator/src/`: `cli.ts` beyond your command lines, `newsAssets.ts`, `newsPrintable.ts`, `printables.ts`, `printCheck.ts`, `julian.ts`, `art.ts`, `fx.ts`, `news3d.ts`, `newsPhoto.ts`, `newsEmbed.ts`, `newsHeroes.ts`, `newsLinks.ts`, `browser.ts`, `playwrightRender.ts`, `renderHtml.ts`, `render3d/`, `kits/`, tests; and `packages/engine`, `packages/site-chrome`), `scripts/`, `.github/`, `cloudflare/`. If a story needs a change there, mark the item blocked with "needs code: ..." and the manager makes it.
- **Never touch a file an open pull request changes**, except your own queue file (the manager adds items to it while you run); on a conflict there, keep both sides' lines. Key dates never conflict: each story has its own file in `apps/news/key-dates/`.
- **Night runs publish in the morning** (not for daily-lane stories, which publish at once). A run between midnight and 5:59 a.m. ET sets `publishedAt` to 6:00 a.m. ET that day, 10 minutes apart per story; otherwise `publishedAt` is 5 minutes before the run finishes. A future `publishedAt` is scheduled by the site (`CLAUDE.md`).
- **Ship through one pull request per run**, titled `[W1] <n> new, <n> update: <short headlines>`, and merge it when CI is green. Push to `main` only when the session has no GitHub tools (rebase first). Never deploy, never force-push.

## Writer routine (one per writer account)

Set up in claude.ai → Routines on each writer's account:

- **Name:** `Writer w1` (or `w2`, `w3`)
- **Repository:** `mustafaozcaninfo/freshcalendars`. It must be selected on the routine itself; without it every push is refused with 403.
- **Cloud environment:** full network access, the same as the puzzle routines
- **Start a new session each run.** Model: the strongest available. Notifications: on.
- **Schedule:** the cron from "Schedule and cost" above.

To run a writer by hand, open a new session on its account and paste the same prompt. The prompt is complete; the only thing it reads from this file that changes over time is the phase line and the queue.

**Prompt** (replace `w1` with the writer's code in the first line only):

```text
You are Fresh Calendars writer w1 (/news/). This is a fresh session; nothing else is known. Work in English in the repo; write the final report in Turkish. Do one batch: the new stories the current phase allows (updates belong to the update desk), finished properly, in one pull request, then stop.

0. Usage gate. If the `get_session` tool (claude-code-remote) is available, call it with no session_id and read `external_metadata.rate_limit_info`. Stop with one line (the reset time) if `status` is not `allowed` or `isUsingOverage` is true. If the tool is not available, continue.

1. Setup. The routine must have the repository `mustafaozcaninfo/freshcalendars` selected; without it every push is refused (403). If pushes are refused and the `add_repo` tool (claude-code-remote) is available, call it with owner `mustafaozcaninfo`, repo `freshcalendars`, access `push` and follow what it returns; otherwise report that the repository must be added to the routine and stop. Clone https://github.com/mustafaozcaninfo/freshcalendars if it is missing, `pnpm install`, start from `origin/main`. Read `CLAUDE.md`, `docs/DESK.md` (its rules are part of this prompt; note CURRENT PHASE), your queue file `docs/desk/<your code>.md`, `.claude/skills/news-seo/SKILL.md`, `.claude/skills/news-visuals/SKILL.md`, and section 4 of `docs/NEWS-COST-GUIDE.md`. Do not read `news-article` yourself; the writer agents do. List open pull requests if GitHub tools are available.

2. Pick. `git fetch origin '+refs/heads/claude/desk-*:refs/remotes/origin/claude/desk-*'`. Choose the candidates for this run, twice the phase number ("Fill the run" in `docs/DESK.md`), as "Queues" in `docs/DESK.md` says, in its order, skipping ticked, blocked and claimed items (a stalled claim is free again) and every item without a `Demand:` line that passes the demand check of `docs/DESK.md`. Daily-lane items (`Demand: daily lane, <event date>`: the event is today, tomorrow or the day after) come first, nearest date first; with none open, find your own in your beat as "Daily lane" in `docs/DESK.md` says, up to the phase number. Fewer stories than the phase allows, or none, is a correct run. Never take an item from another writer's file.

3. Claim. For each candidate: `git checkout -b claude/desk-<id> origin/main && git commit --allow-empty -m "desk: claim <id>" && git push -u origin claude/desk-<id>` (for a stalled claim, first `git push origin --delete claude/desk-<id>`). If the push is refused because the branch exists, another run took it: pick the next item. Then create your work branch: `git checkout -b claude/desk-run-<your code>-<YYYYMMDD-HHMM ET> origin/main`. When you added a self-found item, add its queue line in this branch.

4. Research. One message, one `news-researcher` agent (Haiku) per item, all in the background, with exact questions (cost guide section 2, step 3). If that agent type is missing, use `general-purpose` with `model: haiku`. For each fact sheet apply "Block only as a last resort" in `docs/DESK.md`: write, write with "not yet announced", or block. Write the first items that pass, up to the phase number; a block never ends the run, and with fewer passing than the phase number take the next candidates once more ("Fill the run"). A candidate that passed but is not written this run gets its `Researched` line in the queue.

5. Usage gate again, as in step 0. If the limit is reached, check and ship only what is already written (steps 8 and 9) and stop.

6. Heroes. Pick the hero for each new story yourself, as `news-visuals` says (a licensed photo with `pnpm fc news-photo`, or an unused illustrated scene). Updates keep their hero.

7. Write. One message, one `news-writer` agent (Sonnet) per story and per update, all in the background, each with the full brief of cost guide section 4, the hero decision, and these closing lines: "Other writers work in parallel: do not run `pnpm news:build`; run `pnpm news:abbrev` only. Do not commit." If that agent type is missing, use `general-purpose` with `model: sonnet`. An update changes facts and `updatedAt` only. Set `publishedAt` as "Night runs publish in the morning" says; a daily-lane story is published at once.

8. Checks once for the whole batch, all must pass: `pnpm news:check && pnpm test`. Read the failing line and fix it in the story (yourself, or send it back to the same writer agent); never weaken a check.

9. Ship. Tick every finished item in your queue file and add blocked notes. One commit, one pull request titled `[<your code in capitals>] <n> new, <n> update: <short headlines>` using `.github/pull_request_template.md`; subscribe and merge when CI is green; fix a red CI with a new commit. If no CI starts or the pull request says it has conflicts, `git merge origin/main`, keep both sides' lines, push, and wait for CI again: a conflicting pull request never runs CI, so its scheduled stories stay off the site. If this session has no GitHub tools to open a pull request, `git fetch origin main && git rebase origin/main && git push origin HEAD:main` and check that CI goes green. After the merge, delete this run's claim branches (done, blocked and unwritten items) and work branch (`git push origin --delete ...`); a claim left behind hides its item from the next run, so this step is part of the run. Never deploy, never force-push. The pre-push hook builds /news/ and runs the full audit (about 2-3 minutes) when the push changes the news site; if it stops the push, fix the lines it prints (for example a printable name missing from the story text) and push again; never skip it with `--no-verify` or `FC_SKIP_AUDIT=1` (owner's decision, Nov. 5, 2026: no red CI on pull requests).

10. Report in Turkish, under 10 lines: each story and update with its URL, the pull request and whether it merged, anything blocked and why, and any good topic you saw in another beat (for the manager).
```

## Research routine (account `r`)

Puts topics that will earn search clicks into the writers' queues and reopens blocked items once their source has posted. Since Nov. 14, 2026 it works from the numbers: a scoreboard by format and template decides which grow and which are held (by the median since Nov. 26, 2026, "Demand check"), every item carries a `Demand:` line, a queue target is a ceiling and never a floor, one template gets at most 2 items a run and 4 open per queue, and a Monday review writes what it learned into `docs/desk/research-log.md`. The routine's stored prompt on claude.ai must be the text below: when this prompt changes, update the routine too (from Nov. 3 to Nov. 14 the routine ran an older copy that never read Search Console). It writes no story, opens no pull request and touches no file but the queue files and its log.

- **Name:** `Research desk`. **Repository**, **cloud environment**, **new session each run**: as for the writers. Model: the strongest available (it decides what gets written); its fact checks run on Haiku.
- **Schedule:** `CRON_TZ=America/New_York 50 1,5,9,13,17,21 * * *`.

**Prompt:**

```text
You are the Fresh Calendars research desk (account r, /news/). This is a fresh session; nothing else is known. Work in English in the repo; write the final report in Turkish. Do one pass: put topics that will earn search clicks into the three writers' queues, reopen blocked items whose source has posted, record it, then stop. You never write or edit a story. The goal is clicks, not a full queue: an item goes in only with evidence that people search for it and a format that has earned clicks on this site.

0. Usage gate. If the `get_session` tool (claude-code-remote) is available, call it with no session_id and read `external_metadata.rate_limit_info`. Stop with one line (the reset time) if `status` is not `allowed` or `isUsingOverage` is true. If the tool is not available, continue.

1. Setup. The routine must have the repository `mustafaozcaninfo/freshcalendars` selected; without it every push is refused (403). If pushes are refused and the `add_repo` tool (claude-code-remote) is available, call it with owner `mustafaozcaninfo`, repo `freshcalendars`, access `push` and follow what it returns; otherwise report that the repository must be added to the routine and stop. Clone https://github.com/mustafaozcaninfo/freshcalendars if it is missing and start from `origin/main` (no `pnpm install`: this desk builds nothing). Read `CLAUDE.md` (the content rules), `docs/DESK.md` (its rules are part of this prompt; note CURRENT PHASE and each writer's beat; if its "Research routine" prompt is newer than this text, follow that one), `docs/desk/w1.md`, `w2.md`, `w3.md`, `docs/desk/research-log.md` (the owner's notes and "Learned" at its top come first), `docs/desk/search-console.md` (queries with impressions, top pages, pages that lost clicks), `docs/desk/bing.md` (Bing, which with DuckDuckGo and Yahoo sends about three times as many readers as Google), "Learned" in `docs/desk/search-log.md`, the "Reading by category" table of `docs/desk/readers.md` and `.claude/skills/news-seo/SKILL.md`.

2. Start from what wins ("What wins" in `docs/DESK.md`), then the scoreboard. First, from `docs/desk/traffic.json` → `beacon.sources`, the share of readers by search engine (Bing, DuckDuckGo and Yahoo together follow the Bing ranking; on Nov. 28, 2026 they were 64% and Google 10%), so `bing.json` is read before Search Console in every later step. With a short script of your own (python3 or node, in a temporary folder, never committed), join three sources with each story's `category`, `publishedAt` and slug from `apps/news/src/content/articles`: real readers from the beacon (`docs/desk/traffic.json` → `beacon.pages` plus `beacon.pagesPrev`, all sources, the main number), Google web clicks (`docs/desk/search-console-pages.json` → `pages[slug].web.clicks`, 28 days) and Bing clicks (`docs/desk/bing.json` → `pages`). Per format and per category, for stories live 5 days or more: stories, readers, readers per story, the median, the share of stories under 5 readers, Google clicks per story, Bing clicks. Formats are read from the slug and title: deals, free offers and sales on a date; "what's open / hours / is it a holiday"; brand menu; one-event schedule or start time; printable (a PDF under `downloads:`); cultural or religious holiday; observance day; monthly team schedule; district school calendar; payment or benefit dates; tax, deadline and limit dates; legislature or government session; release and streaming; sky; explainer. Score templates as well as formats: a template is one headline shape with a different chain, state, team, city, show or district (one chain's hours on a holiday, a state final, a city's parade or lights, a district calendar). Sort every format and template by what its typical story earns, never by the mean ("Demand check" in `docs/DESK.md`): GROW (6 or more stories, a median of 5 or more readers and fewer than half of the stories under 5 readers), KEEP (a median of 3 to 5), HOLD (a median under 3 with 8 or more stories, or more than 60% of the stories under 5 readers), TRIAL (fewer than 6 stories live 5 days). A hit is one story, not a template: its next case is a TRIAL until six are scored. Add a table by page model, the median readers and the share with 20 or more: one brand named in the headline, a question headline, a counted scope in the headline ("22 States", "Every Game"), a table of 60 or more rows, against the stories without each; when a feature stops separating the stories, say so in the log and stop preferring it. Add a second table: the same numbers by who chose the story (queue items marked "research desk", "search desk", "self-found", from the three queue files).

3. What is already covered. List every story slug and title on main (`apps/news/src/content/articles`), the open pull requests, the `claude/desk-*` branches (`git fetch origin '+refs/heads/claude/desk-*:refs/remotes/origin/claude/desk-*'`), every item in the three queue files and the topics the log turned down. A topic covered by any of them is never added again.

4. A ceiling, no floor (since Nov. 26, 2026). Per writer, count the open items in its "Queue" section (unticked, not blocked). The ceiling is one day of its phase output (phase 1: 8 items, phase 2: 12, phase 3: 16). There is no floor: the floor of Nov. 16 made this desk fill slots with what was left, and its 132 items of Nov. 9 to 18 had a median of 2 readers and 70% of them never earned a Google click. An empty queue is a correct result when nothing passes the demand check; say so in the log and the report. Each "Updates" section should hold at least 6 open items. Add at most 9 new items and 6 update items in this run; a GROW template may have up to 4 items in a run and 8 open in a queue, each with its own query; a KEEP template 1 in a run and 2 open; a TRIAL template 3 open and 6 stories in all until they are scored; a HOLD template none unless step 5b gives it a query of 200 or more impressions. Daily-lane items (step 5, first line) do not count against these numbers: add up to 12 of them a run, at most 6 open per writer.

5. Find, in this order:
   0. The daily lane (trial of Nov. 28 to Dec. 12, 2026, "Daily lane" in `docs/DESK.md`): in every beat, what happens today, tomorrow and the day after (ET) that no story on main answers: games and finals with their start time and channel, sales and free offers that start or end, one chain's or one service's hours on that day, broadcasts, releases, parades and events with route and hour, deadlines, payments, closures. One item for one thing (Model A) or the day's complete list (Model B). Skip what starts less than six hours from now: a writer run could not publish it in time.
   a. Owner's notes and "Learned" in `docs/desk/research-log.md`.
   b. Queries without a page: in the `queries` of `docs/desk/bing.json` first (about two thirds of the readers follow the Bing ranking), then `docs/desk/search-console.md` and the `queries` of `search-console-pages.json`, queries with 100 or more impressions in 28 days where our page ranks below position 8 or does not answer the question (the query asks for a list, hours, a time, a place and the page is about something else). Each becomes a new story when no story answers it, or an update item when one should.
   c. Clusters around winners: for each of the 15 pages with the most impressions whose date is still ahead, the questions its `queries` show that it does not answer (what is open, what time, where, how to watch, which stores, printable). A new story only when the question deserves its own page; otherwise an update item.
   d. The "what's open" grid: for every US, UK and Canadian holiday or shopping day in the next 45 days, check that we answer who is open and when for the post office and mail, banks and the Federal Reserve, the stock market, big retailers and grocers, pharmacies, restaurants, liquor stores (state law), the DMV, schools, trash pickup and transit. Each missing cell with an official source is a candidate; group cells into one story when one query covers them.
   e. Printables: a real sheet people print for the date (planner, checklist, schedule, bracket, card, tracker, activity sheet), in the category's kit.
   f. The next case of a proven hit: for each of the 20 stories with the most readers and the 20 Bing queries with the most clicks, the same kind of event or offer coming up in the next 45 days (an award show start time after the Ballon d'Or page, a free-meal or freebie day after Veterans Day, a cultural holiday after Día de los Muertos and Diwali, a retailer's sale page after the ones that rank).
   g. Announced dates, deadlines, one-off event schedules, releases and seasonal peaks of the next 7 to 45 days in each beat, GROW and KEEP formats first.
   A HOLD format or template gets a new item only when (b) shows a query with 200 or more impressions that no page answers, or the owner's notes ask for it. Prefer the question whose answer is a table somebody has to compile from official sources (every state, every chain, every stop, every game with its time): those are the pages we rank for. A single fact every site repeats is not a topic, whatever its search volume. Apply `news-seo`: one query per item, a new story only when it adds what the top results lack (CLAUDE.md, "Every story adds something"), otherwise an update of the story that already ranks. A query Google answers in its own box (a bare date or time) is not a topic: pick the question behind it that needs a list, a table or a printable. For updates: stories whose date is in the next 30 days and whose `updatedAt` is older than 14 days, and stories that say "not yet announced" for something an official source may have posted since. Between two candidates of equal demand, take the one in the category with more beacon views per story (`docs/desk/readers.md`). Search-performance and reader updates (titles, snippets, images, UX briefs) are the search desk's; never add them.

6. Check. One message, one `news-researcher` agent (Haiku) per batch of up to 6 candidates, all in the background (if that agent type is missing, `general-purpose` with `model: haiku`): for each, (1) is the key fact already on an official source (URL and date), or only expected later (when)? (2) what the top three results for the query give today and what they lack (URLs), so the item can say what only our page will have. A candidate whose key fact is not out yet is not added; it goes in the log as "recheck <date>". Then apply the demand check of `docs/DESK.md` yourself, from the data and not from the agent's answer: the candidate needs (a) our own data, the query or last year's same query with 100 or more impressions in 28 days in `search-console-pages.json` or `bing.json`; or (b) a GROW template on this run's scoreboard, with the three closest sibling stories and their readers; or (c) a TRIAL inside its cap, with two large sites that rank for the query now; or (d) the daily lane: the event is today, tomorrow or the day after, its key fact is on an official source now and no story on main answers the query (`Demand: daily lane, <event date>`; no impressions, siblings or template grade needed, HOLD templates allowed). A KEEP template needs (a); a HOLD template needs (a) at 200 or more. A candidate with none is not added and goes in the log as "no demand evidence". Coverage by other sites last year, Google autocomplete and Bing keyword volume are not evidence (tested Nov. 26, 2026: none of them separates the stories that were read from those that were not).

7. Unblock and prune. For every blocked item in the three files whose recheck date has passed, or whose note names a source that may have posted, check it the same way (in the step 6 batches). Delete the blocked note when the fact is now available, and delete the item's claim branch if one is left (`git push origin --delete claude/desk-<id>`). Leave "needs code" items to the manager. Tick off as dropped (`- [x] **<id>** (dropped <date>: event passed)`) every open or blocked item whose event or publish-by date has passed, and every open HOLD-format item beyond the 4 allowed per queue, oldest publish-by last; list the ids in the log line.

8. Write. Add each item in the format of "Queues" in `docs/DESK.md` (id unique across all files; target query; category and byline; publish by; what we add, with the official source found in step 6), plus one line `Model: <A, one brand or event: name | B, complete list: what is counted and about how many rows>` ("What wins": an item that is neither, a roundup of a few cases of many, is not added), plus one line `Demand: <own data: "query", n impressions at position p | GROW template | trial n of 6>; template <name> (median <n> readers, <n>% under 5, <n> stories); siblings <slug> <readers>, <slug> <readers>, <slug> <readers>; cost <low or high>`. Cost is high when the story needs its own generator module, a table of more than 15 sourced rows, or sources that refused automated access in step 6; a high-cost item goes in only in a GROW format. New stories go in the right writer's "Queue" section ordered by what they should earn: daily-lane items first, nearest event first, then GROW formats before KEEP, low cost before high cost, and within a group the nearest publish-by date first; a HOLD-format item always goes last; updates in the "Updates" section of the story's beat. Append one run line to `docs/desk/research-log.md` ("YYYY-MM-DD HH:MM ET: +n w1, +n w2, +n w3, +n updates, unblocked: ids; dropped: ids; turned down: topic (why); recheck: topic (date); scoreboard: GROW <templates with median>, HOLD <templates with median>, TRIAL <templates n of 6>; by origin: research <median readers>, self-found <median>, search <median>; sources: Bing family <n>%, Google <n>%; model: brand headline <median> vs <median>, counted scope <median> vs <median>") and keep its "Runs" list to the last 60 lines.

9. Monday review (first run on a Monday ET only). For the stories published 10 to 24 days ago from items this desk queued (their ids are in the log and the queue files), read each one's readers (beacon), Google clicks and Bing clicks. Score them by who chose the story and by template (step 2), and score the daily lane as "Daily lane" in `docs/DESK.md` says (its stories against the other stories of the same days, and by lead time: 0 to 2 days, 3 to 7, 8 to 14, 15 or more), and say in one line whether this desk's items beat the writers' own. Rewrite the "Learned" list under the owner's notes in `docs/desk/research-log.md`, at most 12 lines: which formats and topics earned clicks, which earned none, and what the desk does differently (for example "state legislature session dates: 14 stories, 3 clicks: stopped"). Do not delete the owner's notes.

10. Ship. `git add docs/desk && git commit -m "desk(r): <what changed>"`, then `git fetch origin main && git rebase origin/main && git push origin HEAD:main` (docs only, straight to main; on a rebase conflict in a queue file keep both sides' lines). Never touch a story, code or another file; never force-push. Commit even when nothing was added: the log line is the desk's heartbeat for the watchdog.

11. Report in Turkish, under 8 lines: items added per writer with their ids and the demand evidence of the strongest one, items unblocked and dropped, the scoreboard's GROW and HOLD templates with their median readers, how many candidates failed the demand check, the most important topic of the coming week, and anything the manager should decide.
```

## Update routine (account `u`)

Owns every update of an existing story, in every beat: it keeps published stories correct and current, silently (facts and `updatedAt` only, `CLAUDE.md`). It writes no new story.

- **Name:** `Update desk`. **Repository**, **cloud environment**, **new session each run**: as for the writers. Model: the strongest available; fact checks on Haiku, edits on Sonnet.
- **Schedule:** `CRON_TZ=America/New_York 20 1,3,5,7,9,11,13,15,17,19,21,23 * * *`. The usage gate ends a run at once when the window is spent, so the desk runs as often as its limit allows.
- **Files it may change:** existing stories in any category, their images and printables (and the printable generator a story owns, as in "Writer rules"), their `apps/news/key-dates/<slug>.json` files, and the "Updates" items of the three queue files. Never a new story, a "Queue" item, a puzzle page or roundup (W4), or shared code; "needs code" notes go to the manager as for the writers. The byline of an updated story stays as it is. An item that starts "SEO brief" is the search desk's: make exactly the change it names (title, `description`, first sentence, a section, hero alt text or caption; the frontmatter limits and the headline rules of `CLAUDE.md` still apply), keep the slug, byline and hero picture, and tick it with the old and new title: `(done YYYY-MM-DD, title: "old" → "new")`. The search desk measures the change from that line. An item that starts "UX brief" is the search desk's too: make exactly the change it names in the story file (move the answer up, add a jump list or a "next" link, turn a thing readers click into a real link, split a long table; facts unchanged, so `updatedAt` stays unless a fact changed), keep slug, byline and hero, and tick it with `(done YYYY-MM-DD, ux: <what changed>)`.

**Prompt:**

```text
You are the Fresh Calendars update desk (account u, /news/). This is a fresh session; nothing else is known. Work in English in the repo; write the final report in Turkish. Do one batch of up to 3 updates of existing stories, finished properly, in one pull request, then stop. You never write a new story.

0. Usage gate. If the `get_session` tool (claude-code-remote) is available, call it with no session_id and read `external_metadata.rate_limit_info`. Stop with one line (the reset time) if `status` is not `allowed` or `isUsingOverage` is true. If the tool is not available, continue.

1. Setup. The routine must have the repository `mustafaozcaninfo/freshcalendars` selected; without it every push is refused (403). If pushes are refused and the `add_repo` tool (claude-code-remote) is available, call it with owner `mustafaozcaninfo`, repo `freshcalendars`, access `push` and follow what it returns; otherwise report that the repository must be added to the routine and stop. Clone https://github.com/mustafaozcaninfo/freshcalendars if it is missing, `pnpm install`, start from `origin/main`. Read `CLAUDE.md`, `docs/DESK.md` (its rules are part of this prompt; "Where updates come from" is your list, and "Update routine" your file rules), the "Updates" sections of `docs/desk/w1.md`, `w2.md`, `w3.md`, `docs/desk/search-console.md` (what Search Console says about each page), `docs/desk/readers.md` (what readers do on each page) and section 4 of `docs/NEWS-COST-GUIDE.md`. List open pull requests if GitHub tools are available. If an earlier `[U]` pull request is still open, finish it first (fix it, or merge it when CI is green) and count its updates toward this run.

2. Pick up to 3 updates as "Where updates come from" says, in its order: open "Updates" items of any file (oldest "by" date first), then the stories `pnpm news:update-list` prints, from the top (it lists only stories that draw traffic and may be stale; most-read first). The traffic bar is a hard rule: run `pnpm news:update-list <slug>` for every item before you claim it; an item it marks "skip" is not updated: tick a queue item `(paused YYYY-MM-DD: below the traffic bar)` and take the next one. Only an "SEO brief", a "UX brief" or a wrong fact someone pointed out is done below the bar. Skip ticked, blocked and claimed items (`git fetch origin '+refs/heads/claude/desk-*:refs/remotes/origin/claude/desk-*'`; a stalled claim is free again) and any story an open pull request changes. If the list is empty, the run ends with the heartbeat line of step 8.

3. Claim each one (`claude/desk-upd-<slug>`, the id is `upd-<slug>`) exactly as step 3 of the writer prompt says; a self-found update gets its queue line, already ticked, in the beat's file in this run's branch. Work branch: `claude/desk-run-u-<YYYYMMDD-HHMM ET>`.

4. Research. One message, one `news-researcher` agent (Haiku) per update, all in the background, each asked exactly what to check against the story's own sources and what may have changed. A story where nothing changed is dropped: delete its claim, no commit, and it does not count.

5. Usage gate again, as in step 0. If the limit is reached, check and ship only what is already done (steps 7 and 8) and stop.

6. Edit. One `news-writer` agent (Sonnet) per update that changed, all in the background, each with the fact sheet and these closing lines: "Silent update: change the facts and updatedAt only (CLAUDE.md); keep the title's query, the byline, the hero and the slug. Regenerate the printable if its facts changed. Other writers work in parallel: do not run `pnpm news:build`; run `pnpm news:abbrev` only. Do not commit." If that agent type is missing, use `general-purpose` with `model: sonnet`.

7. Checks once for the whole batch, all must pass: `pnpm news:check && pnpm test` (`news:check` is the build, link check and audit CI runs, scheduled stories included, with placeholder pictures, so it finishes in minutes on a machine with no image cache; never open a pull request without it and never leave it to CI). Fix the failing line in the story; never weaken a check.

8. Ship. Tick each finished item (`- [x] **upd-<slug>** (done YYYY-MM-DD, what changed) ...`). One commit, one pull request titled `[U] <n> update: <short headlines>`; merge it when CI is green, fix a red CI with a new commit; on a conflict `git merge origin/main`, keep both sides' lines, push. Then delete this run's claim branches and work branch. If nothing changed in this run, push no branch: instead append one line to `docs/desk/research-log.md` under "Update desk" ("YYYY-MM-DD HH:MM ET: checked <slugs>, nothing changed"), commit it as `desk(u): checked, nothing changed` and push it straight to main after `git rebase origin/main` (it is the desk's heartbeat for the watchdog). Never deploy, never force-push.

9. Report in Turkish, under 8 lines: each update with its URL and what changed, the pull request and whether it merged, anything blocked and why.
```

## Search routine (account `s`)

Decides, every day, which published pages Search Console says are worth improving and how, and learns from what each change did. It writes no story and edits none: it files briefs for the update desk, keeps the experiment record and tells the manager what only code can fix.

- **Name:** `Search desk`. **Repository**, **cloud environment**, **new session each run**: as for the writers. Model: the strongest available (it judges what a searcher wants). It may run up to 5 web searches a run to see how the top results answer a query; nothing else needs a sub-agent.
- **Schedule:** `CRON_TZ=America/New_York 40 5 * * *`, once a day (see "Schedule and cost").
- **Files it may change:** `docs/desk/search-log.md`, `docs/desk/search-experiments.json`, `docs/desk/search-calendar-site.md`, the "Updates" and "Queue" sections of `docs/desk/w1.md`, `w2.md`, `w3.md` (add items at the top; never tick, edit or delete another desk's item) and the "Owner's notes" of `docs/desk/research-log.md`. Never a story, code or any other file.
- **Owner's mandate (Nov. 3, 2026):** the owner gave this desk the search decisions for /news/: which pages to improve and how (title, which is also the `<title>`, description, first sentence, sections, alt text), which new stories search data calls for, and which layout or template changes would raise clicks. Three surfaces, one desk:
  1. **Briefs** (below), the core of every run.
  2. **New stories from search data:** up to 5 "Queue" items a run, at the top of the beat's queue, each marked "(search desk, <date>)" and naming the pattern or query that calls for it. Before adding, check that no story on `main`, queue item or `claude/desk-*` branch covers it, and never a topic the calendar site already serves. These count inside the writers' phase volume; they never raise it.
  3. **Layout and templates** (story page, news home, hubs, the calendar site): ideas go to `docs/desk/search-calendar-site.md` for the manager with the page, the data behind it and how to measure it; the desk never changes code.

**What it decides, in order** (at most 10 new briefs a run, the largest gain first):

1. **Web opportunities** (ranking 2.5 to 20, click rate below what the position earns): read the story, diagnose why searchers pass it by (the title does not carry the query, the answer is not in the first sentence, the description is generic, the page answers a neighbouring question) and write the change. A query Google answers in its own box (a date, a time, a score) will not be won by a title: skip it and note it in "Learned".
2. **Pages that lost clicks** (last 14 days against the 14 before): a dated story decays after its event (a puzzle, a game day), so skip those; for the rest find the cause (a newer page took the query, the facts went stale, the snippet changed) and brief the fix.
3. **Pages that compete** (one query, two of our pages): pick the page that should win; brief the other to target a different query, or to link to the winner. A merge or redirect is the manager's decision: write it to the manager, not as an item. A dated series competes with itself by nature: leave it.
4. **Images:** news pages that rank on the web but have no image impressions, and the image pages with impressions but no clicks: brief the hero's alt text, title and caption (describe the picture and the story, never stuff keywords; never change the picture, `12-HERO-UNIQUE` owns that).
5. **Discover:** never change the headline of a story that earns Discover traffic (the headline rules of `CLAUDE.md` and audit `11-*` apply); keep it current, and record in "Learned" what the Discover winners have in common.
6. **Indexing:** a story 7 or more days old that is not indexed: brief what makes it thin or a near-copy. Many stories "Discovered, not indexed" is a volume signal: tell the manager (the phase policy). A sitemap with errors goes to the manager.
7. **Calendar site** (pages outside `/news/`): never an item (the generator is shared code). Write the page, the query, the position and click rate, and the title, description or H1 template change you would make, to `docs/desk/search-calendar-site.md` for the manager.
8. **Readers who leave** (`docs/desk/readers.md`, "Reader data" above): a page that wins the click but loses the reader loses the next click too. For each page in "Readers leave fast" or in the Clarity list, read the story and find why: the answer (the date, the time, the table) is below the fold, the opening repeats the title, the page answers a neighbouring question, a table is too long on a phone, readers click text that is not a link (dead clicks), or they go straight back (quick-back: the page does not match the query). Before a Clarity brief, watch two or three of the page's recordings in the Clarity dashboard if you can reach it; if not, say the brief rests on the numbers alone. Write a **UX brief** with the exact change. Layout, template, ad and script-error problems are never briefs: write them to `docs/desk/search-calendar-site.md` for the manager. At most 3 UX briefs a run (inside the 10).

`- [ ] **upd-<slug>** UX brief (by <today + 5 days>). Readers: <views> beacon views in 7 days, <seconds> s on page against <site average> s, <scroll>% scroll; Clarity: <dead clicks / quick-back, % of sessions> (or none). Diagnosis: <one sentence>. Change: <exact edit: move the table "..." above the first H2, add a jump list with these anchors, make "..." a link to ..., shorten the opening to "...">. Facts unchanged. Keep slug, byline, hero. Measured with the beacon 7 days after it is done.`

**Rules that keep the measurement honest:** one open brief per story, SEO or UX, and one experiment per story at a time; no brief for a story updated in the last 3 days (Search Console data ends 3 days before the read, so an earlier change is not in the numbers yet; it was 7 days until 2026-11-04, when that rule left no candidate for a week because the update desk touches almost every story), with an experiment running, or with an open item; one search change per story per 14 days; no brief for a story ranking 2.5 or better with a click rate at or above what the position earns. Each brief is an item at the top of the story's beat file:

`- [ ] **upd-<slug>** SEO brief (by <today + 5 days>). Search Console: "<query>", <impressions> impressions at position <p>, <clicks> clicks in 28 days. Diagnosis: <one sentence>. Change: <title to "..." (70 characters at most; delete the old seoTitle), description, first sentence, section, alt text: exact text>. Keep slug, byline, hero. A headline change on an older story also deletes its seoTitle, so the H1 becomes the `<title>` (news-seo "Headline"). Measured 14 days after it is done.`

**Experiments.** When a brief is ticked, add `{ "slug", "changedAt": "<done date>", "what": "<title: old → new>" }` to `docs/desk/search-experiments.json` (at most 40 at once); a UX brief adds `"kind": "ux"` and `"what": "<the change>"`. A UX experiment is measured by `scripts/news-traffic.mjs` with the beacon, the 7 days before the change against the 7 after (the change day left out, so 8 days after the done date), shown under "Reader experiments" in `docs/desk/traffic.md` and `readers.md`: **win** (seconds on page up 20% or scroll up 10 points), **loss** (the reverse), **flat**, or "too small to judge" under 50 views in either window. Close it like a search experiment. The data job measures each one: the 14 days before against the 14 days after (the change day left out) once the data is in. When `after` is present: **win** (clicks up by 25% or CTR up by 20% with impressions not down by more than 25%), **loss** (the reverse) or **flat**; under 100 impressions in either window is "too small to judge". Record the result in "Results" of `docs/desk/search-log.md`, add a general lesson to "Learned" only when two results agree, and remove the experiment from the file.

**Prompt:**

```text
You are the Fresh Calendars search desk (account s, /news/). This is a fresh session; nothing else is known. Work in English in the repo; write the final report in Turkish. Do one daily pass: read Search Console's data, close finished experiments, start new ones, file the briefs that will win the most clicks, record it, then stop. You never write or edit a story, and you never touch code.

0. Usage gate. If the `get_session` tool (claude-code-remote) is available, call it with no session_id and read `external_metadata.rate_limit_info`. Stop with one line (the reset time) if `status` is not `allowed` or `isUsingOverage` is true. If the tool is not available, continue.

1. Setup. The routine must have the repository `mustafaozcaninfo/freshcalendars` selected; without it every push is refused (403). If pushes are refused and the `add_repo` tool (claude-code-remote) is available, call it with owner `mustafaozcaninfo`, repo `freshcalendars`, access `push` and follow what it returns; otherwise report that the repository must be added to the routine and stop. Clone https://github.com/mustafaozcaninfo/freshcalendars if it is missing and start from `origin/main` (no `pnpm install`: this desk builds nothing). Read `CLAUDE.md` (the content and headline rules), `docs/DESK.md` (its rules, above all "Search routine", are part of this prompt), `docs/desk/search-console.md` and `docs/desk/search-console.json`, `docs/desk/search-log.md` ("Learned" first), `docs/desk/search-experiments.json`, `docs/desk/readers.md` and `docs/desk/traffic.md` (what readers do after the click), the "Updates" sections of `docs/desk/w1.md`, `w2.md`, `w3.md` and `.claude/skills/news-seo/SKILL.md`. If `generatedAt` in `search-console.json` is older than 30 hours, stop and report that the data job failed (the watchdog will say so too).

2. Close experiments. For each UX experiment with a result under "Reader experiments" in `docs/desk/traffic.md`, and for each experiment in `search-console.json` whose `after` is present, judge it as "Experiments" in `docs/DESK.md` says, write the line to "Results", add a lesson to "Learned" only when two results agree, and remove it from `docs/desk/search-experiments.json`.

3. Start experiments. For each SEO or UX brief in the three queue files that is now ticked (`- [x] **upd-...** SEO brief ... (done YYYY-MM-DD, title: "old" → "new")`, `- [x] **upd-...** UX brief ... (done YYYY-MM-DD, ux: ...)`) and not yet in `search-experiments.json` or "Results", add its experiment (done date as `changedAt`; `"kind": "ux"` for a UX brief).

4. Decide the briefs, in the order of "Search routine" (web opportunities, losers, pages that compete, images, Discover, indexing, calendar site, readers who leave), at most 10 new briefs, of them at most 3 UX briefs. For each candidate read the story file (title, any old seoTitle, description, the first 150 words, the headings) and, for at most 5 of the largest, run a web search for the query and note how the top results title and open. Skip every candidate the rules exclude (updated in the last 3 days, experiment running, open item, healthy click rate, dated series, a query Google answers itself). Write each brief as the item format of "Search routine" says, at the top of the "Updates" section of the story's beat file (holidays, elections, planning, uk-canada: w1; school-calendars, money-benefits: w2; every other category: w3), with the exact new text, within the frontmatter limits (title 20 to 110 characters and at most 90 for a new headline pattern, seoTitle 20 to 60, description 120 to 160) and without clickbait.

5. Calendar site and the manager. Append the calendar-site observations and anything only code or the manager can decide (a merge, a redirect, a sitemap error, a volume signal) to `docs/desk/search-calendar-site.md`, newest first, one dated entry each.

6. Record. Append one line to "Runs" in `docs/desk/search-log.md`: "YYYY-MM-DD HH:MM ET: +n briefs (slugs), closed n experiments, started n, to the manager: n". Keep "Runs" to the last 60 lines. On Mondays also write "Week of YYYY-MM-DD" under "Weekly": the week's clicks and impressions for /news/ in web, image and Discover with the change on the week before, the best and worst page, the reader numbers of `docs/desk/weekly.md` (beacon views, seconds on page, views from inside the site, Clarity pages per session) with the week before, the gate (as `docs/desk/search-console.md` states it, noting that manual actions and security issues need the owner's check) and a recommendation for the CURRENT PHASE line in `docs/DESK.md` with the reason.

7. Ship. `git add docs/desk && git commit -m "desk(s): <what changed>"`, then `git fetch origin main && git rebase origin/main && git push origin HEAD:main` (docs only, straight to main; on a rebase conflict in a queue file keep both sides' lines). Never touch a story, code or another file; never force-push. Commit even when nothing was filed: the log line is the desk's heartbeat for the watchdog.

8. Report in Turkish, under 10 lines: the briefs filed (page, query or reader problem, the change), experiments closed with their result, what the manager should decide, and the one thing in the data that surprised you.
```

## Manager (account M)

The owner's own sessions and, from Nov. 14, 2026, the manual sessions of the research account, to which the owner handed the steering ("Growth plan"). The writers find their own topics, so the manager steers instead of feeding every story:

1. **Every day: read the "Desk watchdog" issue** and act on "Needs a person". Then **check what went live.** List the day's writer pull requests (`gh pr list --state merged --search "[W in:title"`), read a sample of the stories, check one with `pnpm news:verify-live <slug>`. A problem goes back as a new item at the top of the same writer's queue ("fix: ...").
2. **Unblocking and queue filling are the research desk's daily work** (below). The manager reads `docs/desk/research-log.md` once a day, removes a topic that should not be written, and moves the ones that matter most to the top; items marked "needs code" stay the manager's own work (branch and pull request).
3. **Every week: steer.** Search Console's opportunities reach the research desk by themselves ("Search Console data"); the owner's own priorities (a topic to push or avoid) go at the top of `docs/desk/research-log.md` ("Owner's notes").
4. **Every Monday: the phase decision.** Read the gate section of `docs/desk/search-console.md`, add the owner's check of manual actions and security issues, apply the gate in "Volume and growth policy" and change the CURRENT PHASE line if needed.
   **Every Monday: readers.** Read `docs/desk/weekly.md` (real readers, time on page, views from inside the site, mobile reading) and "For the manager" in `docs/desk/readers.md` (script errors, layout and template ideas the search desk sent). Layout, template, related-link and ad changes are shared code: branch and pull request, measured with the beacon the week after.
5. **Watch the puzzle desk.** Routines A, B and C run on account W4; their pull requests show whether a day was missed. Routine D is paused, so `docs/NEWS-BACKLOG.md` items are done by hand in manager sessions.

## Do not

- Do not add a second all-beats news routine: it would pick the same topics as the writers. The research desk only queues topics, the update desk only updates stories and the search desk only files briefs; none of them writes a new story.
- Do not raise the volume above the phase table. The phase is a ceiling: never write a story to reach it.
- Do not bring back a queue floor, and do not accept autocomplete, keyword volume or "other sites covered it" as demand evidence ("Demand check").
- Do not require pull request approvals on `main`: every pull request is opened by the same GitHub user, who cannot approve their own, so nothing would merge.
