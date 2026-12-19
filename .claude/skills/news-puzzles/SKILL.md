---
name: news-puzzles
description: Write, schedule, check or improve the daily puzzle pages on Fresh Calendars /news/ (Wordle, Connections, Strands, Pips, Spelling Bee and the other games in docs/PUZZLES.md) so every answer matches the official data and every page gives searchers what they came for. Use whenever someone asks for puzzle hints or answers pages, asks whether the puzzle pages are ready for a date, or wants puzzle pages checked, fixed or enriched.
---

# Daily puzzle pages

Read `CLAUDE.md` and `docs/PUZZLES.md` first (games, release times, where the official data lives). This skill is the house method for the pages; `news-article` covers the general story rules and still applies. Byline: `[news-desk]`, category `puzzles`.

The rule that overrides everything else: **no wrong answer ever publishes.** Every answer, number, weekday and placement comes from the official data saved in the repo, and `pnpm news:puzzle-check` proves it before the commit and again in CI.

## What a searcher wants, and what the page gives them

People arrive from "wordle hint today", "connections answers today", "pips answer", "strands spangram". Most want one of three things, fast, without spoiling the rest:

1. **A nudge.** Graded hints, each behind a tap (`<details>`), so a glance does not give the game away. The build turns every `Label: text` list item in a hints or clues section into a tap-to-reveal hint, so keep that shape: `- **First letter:** T.` or `- Hint 1: ...`.
2. **The answer.** A "Skip to the answer" button at the top jumps to the spoiler section. The answers sit in text there (crawlable), with the solved board drawn under them.
3. **Yesterday's answer or the archive.** The shortcut bar links yesterday's page (only when it exists), the month's roundup (`<hub>-answers-<month>-<year>`, once it is live) and the game's hub (`/news/topic/<game>/`).

The build adds the shortcut bar, the tap-to-reveal hints and the boards (`apps/news/src/lib/puzzle-boards.mjs`), all server-rendered with no client JavaScript:

| Game | Board in the page | Where |
|---|---|---|
| Wordle | the five answer tiles in green | under "The answer to Wordle #N is X." |
| Connections | the four solved groups in the game's colors | under the answer list |
| Strands | the 6×8 board with the spangram (yellow) and theme words (blue) traced | under the answer list |
| Strands | the spangram letter by letter, one more letter per tap (nested `<details>`); keep the `## Spangram hints` heading and its list so it has a place | last item of the spangram hints list |
| Pips | each board (Easy, Medium, Hard) with colored regions, condition badges and every domino with its pips | under each level's placements |
| Spelling Bee | the honeycomb of the day's letters (no answers) | in the hint grid section |
| Mini Crossword | the filled grid with clue numbers | under the answer table |
| Letter Boxed | the box with the Times' solution traced, then every other two-word solution in the puzzle's word list (count and the 10 shortest) | under the route table |

The build also adds, from the saved data:

- **Yesterday's answer** as the last section (`Yesterday's <Game> answer`) for Wordle, Connections, Strands, Letter Boxed and the Mini, with a link to yesterday's page once it is live. Do not write that section by hand. Spelling Bee pages keep their own yesterday section; Pips links yesterday's page in the shortcut bar.
- **Never link tomorrow's page from the body.** Pages go live a day apart, so a link to the next day's page ("Monday's Letter Boxed is up next") is a 404 for a day and turns `main` red; it did on Dec. 5, 2026. The series' previous/next links add it once that page is live, and `pnpm news:verify` fails a story that links a story scheduled after it.
- **Pips region hints** at the end of the hints section, for each level: every region's cells and rule ("R2C3 and R3C3 add up to 9 (two cells)"), top to bottom, and behind a tap one value in it with its domino (for a one-cell sum, where that domino's other half goes). Do not write them by hand; keep the two written hints per level.
- **Spelling Bee found-words tracker** under the honeycomb: the reader types the words they found, sees words, points, the Genius gap and what is left by first two letters; saved on their device for that date.
- **Wordle used-word checker** above the spoiler: every past answer from `apps/news/src/content/puzzles/wordle-history.json` plus the daily data files, never the day of the build or later. `node scripts/news-puzzle-data.mjs --wordle-history` tops the history up (optional; the daily files fill the gap).

- **Guess testers** above the spoiler, for the reader who wants to check one idea without spending a try in the real game: Wordle "test a guess" (green, yellow and gray tiles for any word), Connections "test a group" (tap four of today's 16 tiles; correct, one away, or not a group, no mistake counted), Strands "check a word" (theme word, spangram or neither, kept on the device for that date). The answer rides base64-encoded in a data attribute, never as page text.
- **One-answer reveals** inside the hints (no JavaScript, `<details>`): each Connections group ("Reveal the yellow group"), each Strands theme word and the spangram, each Mini answer, and Wordle's letters one at a time. A reader stuck on one item opens only that one.
- **Solving tips behind a tap**: the prose paragraphs of any "tips" section render inside "Show the solving tips"; paragraphs with links stay visible.
- **Hints and Answer buttons under the lede** (above the byline and hero), so the two things searchers want are one tap from the top on a phone.

These tools start hidden and are switched on by the story page's script (`apps/news/src/pages/[slug]/index.astro`), so the page reads the same without JavaScript.

### Spoiler discipline (checked by `news:puzzle-check` from Nov. 2, 2026 on)

The headline (also the `<title>`), description, key points, hero text, lede, and every section above the spoiler are what a searcher reads before deciding to look. None of them may give the answer away:

- No answer word there: the Wordle answer, Strands spangram and theme words (also not used inside another word's hint: no "a singer of ballads" when Singer is an answer), Spelling Bee pangrams, Letter Boxed solution words, Mini answers of five letters or more, Connections group names.
- Connections: no sentence that lists three or more entries of one group; the lede and title do not describe the four groups ("One group is …" gives every Hint 1 away). Title tail: `Two Hints per Group, Then the Answers`.
- Wordle: no letter named outside the clues ("starts with S", "its only vowel, O", "the double T"). Key points and tips speak in counts: vowel letters, repeated letter or not.
- Key points may name a trap (two entries that look alike sit in different groups) but never place an entry in its group.

### Titles match the query

The headline (`title`) is not written by hand: `node scripts/news-puzzle-titles.mjs` sets it for every page from Nov. 9, 2026 on (the H1 is the `<title>`, so there is no `seoTitle`), and audit `13-PUZZLE-TITLE` fails a page that differs or still carries a `seoTitle`. The formula (`scripts/lib/puzzle-titles.mjs`) is the game, its number, what the page gives, "Today" and the date with the month spelled out, the first that fits in 60 characters: `Connections #1245 Hints & Answers Today, November 7, 2026`, `Spelling Bee Hints & Answers Today, November 7, 2026`. Search Console shows readers type the full month name and the puzzle number. The `title` (the H1) keeps the AP date style and the day's angle.

What we add that most results lack: the guess testers and one-answer reveals, the drawn solved boards, Pips placements checked cell by cell and region-by-region Pips hints, trap explanations for Connections, the Spelling Bee hint grid with points and Genius and its found-words tracker, the Wordle used-word checker, every two-word Letter Boxed solution, and yesterday's solution on the same page. Connections: Sports Edition readers often do not know the names: after its answers, add one line per group saying who or what each entry is ("quarterbacks who won a Super Bowl with the Rams"), using only facts confirmed on a league, team or other authoritative page. No competitor does this. Keep adding: a fact others missed (a repeated Wordle answer, a double letter, a rare pangram) belongs in the summary.

Two scheduled routines run this workflow every day (`docs/PUZZLE-ROUTINES.md`): official-data games at 10:23 p.m. ET, published-solution games at 7:17 a.m. ET. A hand-run session should check open pull requests first so it does not write the same dates.

## Workflow (one session, a batch of days)

1. **See what is missing.** Pages are scheduled ahead: Wordle, Connections, Strands and Pips several days out; Spelling Bee as far as its data goes. List what exists per game and date, and what NYT has published:

   ```bash
   ls apps/news/src/content/articles/2026/11 | grep -E "^(wordle|nyt-)" | sort
   node scripts/news-puzzle-data.mjs 2026-11-12 2026-11-14     # saves what is published, reports what is not
   ```

2. **Save the official data first** (`pnpm news:puzzle-data <from> [to] [--games a,b]`). It writes `apps/news/src/content/puzzles/<game>/<date>.json`. A Spelling Bee page also shows yesterday's solution, so yesterday's Bee data must be saved too. Never write a page for a date whose data is not saved; the check fails it.

3. **Write the pages from the data**, one file per game and date. Copy only the shape of the newest page of the same game: its section headings and the answer line formats the check reads. Write every sentence fresh for the day (see "Write every day fresh" below; `13-PUZZLE-SIMILAR` fails a page that repeats the last three days). Slugs: `wordle-hint-answer-today-<month>-<d>-<yyyy>-<number>`, `nyt-connections-hints-answers-…-<number>`, `nyt-strands-hints-answers-…-<number>`, `nyt-pips-hints-answers-…`, `nyt-spelling-bee-hints-answers-…`. `publishedAt` is 12:05 a.m. ET the day before the puzzle (`2026-11-09T00:05:00-05:00` for Nov. 10).
   - Compute, never recall: weekday (`node -e 'console.log(new Date("2026-11-10T12:00:00").toDateString())'`), puzzle numbers (Connections #1 was June 12, 2023; Strands #1 was March 4, 2024; Wordle's number is `days_since_launch` in its data), letter counts, Spelling Bee points (4-letter word 1 point, longer words 1 per letter, +7 per pangram, Genius = 70% rounded half up).
   - Pips: generate the placement lines and the region list from the data (the `pipsValues`/`pipsRegionOk` helpers in `apps/news/src/lib/puzzles.mjs`), never by hand. Each line is `- a-b: <cell of a> = a, <cell of b> = b`, in the data's order. If a domino can be flipped without breaking a rule, say so, and still print the data's placement.
   - Every hint must be true for the data: count letters, check which word repeats a letter, check traps against the actual groups. Read each hint against the answer before moving on.
   - Answers only in the spoiler section and the spoiler FAQ, never in the title, description, summary, hero, lede, tips or another item's hint (see "Spoiler discipline"; the check fails the page).
   - The Mini: NYT serves the Mini for any past day and today (the next day's from about 10 p.m. ET), never days ahead, so save it with `pnpm news:puzzle-data <date> --games mini` once it is out; a missed day can be filled in later. Hint lines keep the shape `- **1-Across** (5 letters), *clue as printed*: hint.`; the check compares the quoted clue and the letter count with the data.
   - The Midi (`--games midi`, slug `nyt-midi-crossword-answers-<date>`): the Mini's bigger themed sibling, same data, same page shape and checks as the Mini, plus a section on the day's theme title (from `title` in the data) that names no answer.
   - The daily Crossword (`--games crossword`, slug `nyt-crossword-answers-<date>`, from Nov. 6, 2026): the main 15×15 (Sunday 21×21) grid, same data, page shape and checks as the Mini; one hint line for every clue (70 or more). Served for today and past days only, like the Mini.
   - Letter Boxed: NYT publishes its data about two days ahead (`--games letterboxed`). The check compares the sides table, par, the dictionary size, the Times' solution, its route table (`| Word | F2, L1, … |`) and the warm-up words (each must be in the saved `dictionary` and not in the solution) with the data.
   - Waffle (routine B): the game's daily file serves today only, so save it before writing the page (`pnpm news:puzzle-data <today> --games waffle`). The check compares the answer table (`| Across | Row 1 | Tuber |`), the hint lines' first and last letters, the FAQ answers, the solved and starting grids and the swap route (replayed on the starting grid) with the data. Pages before Oct. 31, 2026 have no data and are skipped.
   - Quote official wording exactly (group names, entries, clues). The writing audit skips that quoted text when it is capitalized as printed, but checks every word we write around it.

4. **Hero**: add one row per page to `PUZZLE_HEROES` in `packages/generator/src/heroes5.ts` (vary the accent so no two match) and run `pnpm fc news-heroes5 --only <date-part>`. Look at one or two.

5. **Check**, all must pass:

   ```bash
   node scripts/news-puzzle-titles.mjs   # sets the standard title (H1 and <title>) on every new page (13-PUZZLE-TITLE)
   pnpm news:abbrev                # 1 second: abbreviations and the audit's writing rules (banned words, superlatives) on the pages you changed
   pnpm news:puzzle-check          # answers vs saved official data (seconds; run it after every edit)
   NEWS_INCLUDE_FUTURE=1 pnpm news:build && pnpm news:verify && pnpm news:seo-audit && pnpm test
   ```

   Scheduled pages are not in the build until their time, so `news:puzzle-check` is the gate that covers them. If it fails, fix the page, never the data or the check. If the data itself looks wrong, refetch with `--force` and compare.

6. **Commit** the pages, their data files, hero images and `heroes5.ts`; push per `CLAUDE.md`. In the message, list the dates, numbers and anything not yet published (for example "Spelling Bee Nov. 9 not published yet").


## Write every day fresh

Google treats near-identical daily pages as one page shown many times, and readers stop trusting them. Audit `13-PUZZLE-SIMILAR` (`scripts/lib/puzzle-similarity.mjs`) cuts each page's body, summary and FAQ into three-word runs and fails a page for a puzzle date from Nov. 5, 2026 on when 0.35 or more of its runs are shared with any of the previous three pages of the same game. It reads the Markdown, so scheduled pages are checked before they go live. Aim under 0.25 (`SIMILAR_TARGET`): the audit warns about pages between 0.25 and 0.35 (`13-PUZZLE-SIMILAR-NEAR`), which is where a game drifts when its day-specific section is the same sentence frame with new numbers. Measure a draft with `node -e 'import("./scripts/lib/puzzle-similarity.mjs").then(m=>console.log(m.similarityProblems("apps/news/src/content/articles").fails))'`.

- **Same skeleton, new text.** Keep the headings and the answer line formats (the check reads them). Do not carry sentences over from earlier days: lede, hints, tips, answer notes and FAQ answers are written for this puzzle. Writer briefs say so in these words: "Write the text from scratch. Do not move sentences over from the model page; copy only its headings and answer line formats."
- **No rules section on the daily page.** Audit `13-PUZZLE-MODEL` fails a page for a puzzle date from Nov. 5, 2026 on that has a "How … works" or "How to play" section, or no link to its hub's `#how-it-works`; the "Desk watchdog" issue shows the same check and how far ahead each game is written, every run. Blossom, Quordle and Waffle pages (routine B) follow the same rule with their hubs (`/news/topic/blossom/`, `/news/topic/quordle/`, `/news/topic/waffle/`). How each game works lives once on its hub (`guide` in `apps/news/src/lib/topics.ts`, shown at `/news/topic/<hub>/#how-it-works`). The daily page links it in one sentence that names something about today ("Today's par is 5; the rules are on our [Letter Boxed page](/news/topic/nyt-letter-boxed/#how-it-works).").
- **One section only today's data can fill**, computed by script from the saved data:
  - Wordle: where today's letters sit compared with the full answer history (repeats of past answers, letter positions, the closest past answers by shared letters).
  - Connections: why each red herring nearly fits (which entry could join which other group).
  - Strands: the spangram's path across the board and which theme words share the densest corner.
  - Spelling Bee: the day's hardest words (longest, rarest letter pairs) and how far Genius sits from the four-letter words alone.
  - Pips: the forced first move on each board and why.
  - Letter Boxed: the hardest letter pairs on today's sides, how many two-word solutions the day's dictionary allows (count them), and the longest word.
  - Contexto: the game's own top 30 closest words, grouped by why they sit near the answer, and two tempting wrong paths that rank far away.
  - The Mini and the Midi: the clue whose wordplay is least literal, explained without the answer.
  - The daily Crossword: the day's question-mark (wordplay) clues, each trick explained without the answer, plus how the grid is built (lengths, longest entries).
- **Scan the competition first, then write what they lack.** Before writing a round, send one `news-researcher` (Haiku) per game, all in one message, with this brief: "Search for '<game> hints answer today <Month D, YYYY>' (and '<game> <number>'). Open the top 5 dated pages for this exact puzzle that load without a block. For each, return in under 120 words: URL, publisher, the H2 headings, what extra they offer (word meaning, history, stats, tools, grids, videos). Then list 3 angles none of them covers that the official data can support. Do not copy any text or any answer from them; skip pages that block automated access." Pick one of those angles for the day-specific section and the day's FAQ question, so the page adds something the top results lack (`news-seo`, information gain). Competitor pages are for spotting gaps only: never take an answer, a hint or a sentence from them (answers come only from the saved official data), and note in the PR which angle each page took.
- **Vary the computed section's sentences, not just its numbers.** "The spangram has 9 letters and splits the board in two" filled in every day is the same page each day. Say what is particular to this board (where the theme words crowd, which word is the trap, how today differs from yesterday) in a new sentence shape.
- **The FAQ changes every day.** At most two standard questions (number, next puzzle); at least one question only today's puzzle raises ("Why does Shell Game count as a scheme?", "Is there a one-word Letter Boxed solution today?").

## Checking existing dates ("are the Oct. 28 pages ready?")

Run `pnpm news:puzzle-check <date-part>` (for example `october-28`). It lists any page that disagrees with the saved data. A page without saved data fails with the exact `news:puzzle-data` command to run. Games with no official data we can save (Quordle, Blossom, LinkedIn games, Connections: Sports Edition) are not in the check; Contexto and Waffle are (Waffle: save today's file with `pnpm news:puzzle-data <today> --games waffle`; Contexto: save its data with `pnpm news:puzzle-data <date> --games contexto` before writing a page, and the day before's too, since the page names yesterday's word); follow `docs/PUZZLES.md` for their sources (two published solutions that agree, or today's data for the Mini).

## Adding a game to the check and the boards

Add it to `GAMES` in `apps/news/src/lib/puzzles.mjs` (slug prefix, hub, numbering), its URL and trim function to `scripts/news-puzzle-data.mjs`, a `CHECK.<game>` function to `scripts/news-puzzle-check.mjs` (parse the page's answer lines, compare with the data, report each difference), and, if a board helps the reader, a drawing function in `puzzle-boards.mjs`. Test the check by breaking a page on purpose and confirming it fails.

## Rules the build and audit enforce on these pages

- No `<div>` inside the story body (the audit reads the prose up to the first `</div>`); boards use `figure`, `ol`, `span` and inline SVG.
- Text on colored tiles keeps WCAG AA contrast (`pnpm smoke:contrast`); SVG text is drawn dark on light fills.
- No in-article ad inside a spoiler section (`01-ADS-SPOILER`); the ad plugin runs after the boards are in place.
- Content works without JavaScript (`02-NO-JS-CONTENT`).
