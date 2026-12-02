# Daily puzzle stories: games, release times and where answers come from

Reference for writing the daily puzzle hint pages on /news/ (category `puzzles`). Checked Oct. 24-25, 2026. "Official" means the publisher's own page or data; everything else is a cross-check. Re-verify anything marked unconfirmed before relying on it.

## Summary

| Game | Publisher | New puzzle | Answer source we use | Data ahead of time? | Free? |
|---|---|---|---|---|---|
| Wordle | The New York Times (editor Tracy Bennett) | Daily, midnight local time | NYT puzzle data (official) | **Yes, 10+ days ahead** | Yes (NYT Help Center) |
| Connections | NYT (editor Wyna Liu) | Daily, midnight local time | NYT puzzle data (official) | **Yes, 10+ days ahead** | Yes |
| Strands | NYT | Daily, midnight local time | NYT puzzle data (official) | **Yes, 10+ days ahead** | Yes |
| Pips | NYT (editor Ian Livengood) | Daily, midnight local time (NYT Help Center) | NYT puzzle data (official), solved and checked with `puzzlemd.py` | **Yes, 10+ days ahead** | Yes |
| Spelling Bee | NYT (editor Sam Ezersky) | Daily, overnight ET (about 3 a.m. ET in practice; unconfirmed officially) | Puzzle data embedded in the Spelling Bee page (official): today and yesterday only | No | Limited free access |
| The Mini | NYT (editor Joel Fagliano) | Daily; reported 10 p.m. ET the evening before (6 p.m. ET Saturday for Sunday) | NYT puzzle data for the current day (official) | No (current day only) | Subscriber-only per NYT Help Center |
| The Midi | NYT (editor Ian Livengood) | Daily; a themed crossword, 9×9 to 10×10 with about 30 to 36 clues and a title ("Midi Golf"). Release time unconfirmed: on Nov. 1, 2026 at 3 p.m. ET the next day was not out yet; treat it like the Mini | NYT puzzle data (official), same format as the Mini | No (checked: today and past days; data goes back to at least June 1, 2026, not Jan. 15, 2026) | Not confirmed |
| The Crossword (daily) | NYT (editor Will Shortz, per the puzzle data) | Daily; release time not confirmed on an NYT page (an NYT help page could not be read on Nov. 6, 2026). Like the Mini, the data serves today and past days only (checked Nov. 6, 2026: Nov. 7 not out at 1 p.m. ET) | NYT puzzle data (official), same format as the Mini: `svc/crosswords/v6/puzzle/daily/YYYY-MM-DD.json` | No (today and past days) | Not confirmed |
| Connections: Sports Edition | The Athletic with NYT Games | Daily, midnight local time (MediaPost) | Two published solutions (Beebom, Mashable/Parade/Technobezz) | No source found | Yes |
| Quordle | Merriam-Webster (bought it in Jan. 2023) | Daily (time unconfirmed) | Two published solutions | No | Yes |
| Blossom | Merriam-Webster | Daily (time unconfirmed) | Two solver sites for letters and pangrams (Connections Solver, Word.Tips, Beebom) | No | Yes |
| Contexto | contexto.me (creator unconfirmed) | Daily, 11 p.m. ET the evening before (as our pages say) | The game's own API (official): `api.contexto.me/machado/en/giveup/<n>` (answer) and `/top/<n>` (its closest-words ranking) | **Yes, days ahead** | Yes |
| Letter Boxed | NYT (editor Sam Ezersky) | Daily | NYT puzzle data (official), including the Times' own solution (`ourSolution`) | **Yes, about 2 days ahead** (checked Oct. 30, 2026: Nov. 1 out, Nov. 2 not yet) | Yes (data says `is_free`) |
| Waffle | wafflegame.net (Waffle Studio Ltd) | Daily, midnight GMT by default | The game's daily file (official): `wafflegame.net/daily1.txt` (base64 of UTF-16 JSON: `puzzle`, `solution`, `words`, `number`) | No (today only) | Yes |
| LinkedIn games (Queens, Tango, Zip, Mini Sudoku, Pinpoint, Crossclimb, Patches, Wend) | LinkedIn | Daily at midnight Pacific Time, 3 a.m. ET (LinkedIn Help) | Two published solutions; grid games often appear only as images, so only text answers agreed by two sources are printed | No | Yes, no account needed (LinkedIn Help) |

None of these publishers was found to post official daily hint articles that we could read. The NYT Help Center says Wordle Bot and similar companion tools need a subscription. So the hints on our pages are always our own, written from the confirmed answer.

## Numbering (as of Sunday, Oct. 25, 2026)

Counted one per day; each matches several independent sources, but none is printed on an NYT page we can read.

- Wordle #1954 (the puzzle data's `days_since_launch` field gives the number).
- Connections #1232 (#1 was June 12, 2023).
- Strands #966.
- Connections: Sports Edition #762 (launched Feb. 9, 2025).
- Quordle #1735.
- Contexto #1498 (counted one per day from #1 on Sept. 19, 2022; the game's own API serves the word for each number, and `news:puzzle-check` checks the pages against it).
- LinkedIn: Queens and Crossclimb #908, Zip #587, Tango #748, Mini Sudoku #440 are expected for Oct. 25 by counting from Oct. 24; confirm each day.
- Spelling Bee, Pips and the Mini have no public puzzle number. Do not invent one; the IDs in the data are internal.

## Official data, how to read it

All of these return JSON or HTML to a plain request (no login, no bot challenge). Use them as the publisher's own data; do not try to get around a page that blocks you.

- Wordle: `https://www.nytimes.com/svc/wordle/v2/YYYY-MM-DD.json` (`solution`, `days_since_launch`, `editor`).
- Connections: `https://www.nytimes.com/svc/connections/v2/YYYY-MM-DD.json` (`categories[].title`, `cards[].content`, in yellow, green, blue, purple order; `id` is internal, not the public number).
- Strands: `https://www.nytimes.com/svc/strands/v2/YYYY-MM-DD.json` (`clue`, `spangram`, `themeWords`, `editor`, `constructors`).
- Pips: `https://www.nytimes.com/svc/pips/v1/YYYY-MM-DD.json` (`easy`/`medium`/`hard` with `dominoes`, `regions`, `solution`, `constructors`). The `solution` pairs follow the order of `dominoes`; still solve and check every region before printing.
- The Mini: `https://www.nytimes.com/svc/crosswords/v6/puzzle/mini/YYYY-MM-DD.json` (any past day and today, and tomorrow from about 10 p.m. ET; not further ahead; clues and `answer` per cell). `mini.json` without a date is the current puzzle.
- The Midi: `https://www.nytimes.com/svc/crosswords/v6/puzzle/midi/YYYY-MM-DD.json` (same shape as the Mini, plus `title`, the day's theme, and `editor`); saved with `pnpm news:puzzle-data <date> --games midi`. Same page format and checks as the Mini (hint lines, answer table, "clues by <constructor>"); the build draws its grid the same way.
- The Crossword (daily, added Nov. 6, 2026): `https://www.nytimes.com/svc/crosswords/v6/puzzle/daily/YYYY-MM-DD.json` (same shape as the Mini, plus `editor`; weekday grids 15×15 with about 70 to 78 clues); saved with `pnpm news:puzzle-data <date> --games crossword`. Slug `nyt-crossword-answers-<month>-<d>-<yyyy>`, hub `/news/topic/nyt-crossword/`. Same page format and checks as the Mini (one hint line per clue, answer table, "clues by <constructor>"); the build draws the full grid. There is no public puzzle number; do not invent one. Rebus squares (Thursdays, often) keep every letter of the cell in the saved data ("ETA"); the answer table and the spoiler FAQ print them in brackets ("Walki[Eta]lkies"), which the check accepts because it compares letters only, followed by one line saying how each rebus entry reads. Hint lines count squares, not letters.
- Spelling Bee, also by date: `https://www.nytimes.com/svc/spelling-bee/v1/YYYY-MM-DD.json` (`center_letter`, `outer_letters`, `pangrams`, `answers`; `answers` can leave the pangrams out, so use the union), available about 10 days ahead.
- Letter Boxed: `https://www.nytimes.com/svc/letter-boxed/v1/YYYY-MM-DD.json` (`sides`, `par`, `ourSolution`, `dictionary`), about two days ahead; saved with `pnpm news:puzzle-data <date> --games letterboxed`. Write sides as "C/D/I" and words in Title case: runs of capitals fail 08-ABBREV.
- Spelling Bee: `https://www.nytimes.com/puzzles/spelling-bee` has `window.gameData` with `today` and `yesterday` (`centerLetter`, `outerLetters`, `pangrams`, `answers`, `editor`). Total points: 4-letter words 1 point, longer words 1 per letter, pangrams +7; Genius is 70% of the total (matches NYTBee).

A date returns a "404 page not found" body (with HTTP 200) until NYT publishes it, so check the body, not the status code.

## Daily routines

Two scheduled routines write the daily pages: official-data games every evening, published-solution games every morning. Schedules, setup steps and the full prompts: `docs/PUZZLE-ROUTINES.md`.

## Saved data and the answer check

Every page for Wordle, Connections, Strands, Pips, Spelling Bee, the Mini, the Midi (from Nov. 1, 2026), the daily Crossword (from Nov. 6, 2026), Letter Boxed, Contexto and Waffle (from Oct. 31, 2026) has its official data saved in `apps/news/src/content/puzzles/<game>/<date>.json` (`pnpm news:puzzle-data <from> [to]`). `pnpm news:puzzle-check` compares each page with it and CI runs it on every push, so a wrong answer or placement cannot publish. For Letter Boxed it checks the sides, par, the Times' solution and its route table, the dictionary size, and that every warm-up word is in the puzzle's dictionary and not part of the solution. For Contexto it checks the secret word (answer line and spoiler FAQ), today's game number, the letter count in the lede and hints, yesterday's word and number, and the next game's number; the saved file holds the date, the number counted from it (#1 was Sept. 19, 2022) and the word from `api.contexto.me/machado/en/giveup/<n>`, and a number the API has not published answers with an error and is not saved. For Waffle (`--games waffle`) it checks the number, the six answers, the first and last letter in each hint, the solved and starting grids, and replays the swap route on the starting grid; the game serves only today's file (it turns over at midnight GMT, 7 or 8 p.m. ET), so save it the day the page is written. The build draws the solved boards from the same files. Method: `.claude/skills/news-puzzles/SKILL.md`.

## Workflow that keeps traffic steady

1. **Wordle, Connections, Strands, Pips:** build pages several days ahead from the official data and set `publishedAt` to the evening before the puzzle date (ET). Auto-publish puts each one live at that time.
2. **The Mini:** write it once the current puzzle is the target date (after about 10 p.m. ET the evening before).
3. **Spelling Bee:** the target date appears in the page data overnight (about 3 a.m. ET). Open the page the evening before with the rules and yesterday's solution, then fill in hints and answers when the data turns over.
4. **Sports Edition, Quordle, Blossom, Contexto, LinkedIn:** publish only when two independent published solutions agree. LinkedIn goes live at 3 a.m. ET.
5. Every page: answers only in the spoiler section and spoiler FAQ, never in the title, description, summary or hero. Link the day's other puzzle pages.

## Cross-check sources that worked

- Sports Edition: Beebom (`beebom.com/puzzle/sports-connections-hint-today`), Mashable (also republished by WDC News 6), Parade via Yahoo Tech, Technobezz (often 403).
- Blossom: Connections Solver, Word.Tips, Beebom.
- Quordle and Contexto: Try Hard Guides, Analytics Insight, Beebom; check the date and number on each page, because several sites recycle last year's posts.
- LinkedIn: Sportsdunia, Try Hard Guides, TechWiser, Bloxodes (numbers only), FandomWire (often 403).

## Not usable

- Squaredle: the word lists in `squaredle.app/api/today-puzzle-config.js` are obfuscated; decoding them would get around the site's protection, so no answer pages.
- Octordle (Britannica), Globle, Letroso: no data file to read; the answer is worked out inside the game's own script, so reading it would mean reverse-engineering their code. Hurdle: the site did not answer a plain request. Daily Jumble: no official answer data found (Tribune posts the answer in the next day's paper). Checked Nov. 1, 2026; demand for these looked thin next to the games above (few current daily posts from large outlets).
- Washington Post Keyword, The Atlantic Bracket City, USA Today games: blocked or paywalled to plain requests (checked Oct. 26, 2026).
- Nerdle (checked Nov. 4, 2026): the publisher posts its own answer page each day (`nerdlegame.com/answers/classic/classic-nerdle-answer-YYYY-MM-DD.html`, today only; the next day answers 403; new puzzle at midnight GMT). Readable, but the official page already answers "nerdle answer today" with its own stats, and only Try Hard Guides and one small site post daily US pages, so a page of ours would add little. Held; revisit if large US outlets start daily posts.
- NYT Sudoku (checked Nov. 4, 2026): `nytimes.com/puzzles/sudoku/<level>` carries `window.gameData` with the puzzle and solution (today only), but no large outlet posts daily answer pages and a solved 9x9 grid is a thin page. Held.
- Phrazle (checked Nov. 4, 2026): the answer is not in the page and no data file was found; the site gives two different release times. Not usable.
- Checked Nov. 5, 2026, none usable: Clues by Sam, Murdle, PokeDoku, Semantle, Spotle, Bandle, Loldle and Colordle load the answer only inside their own script (pages show "Loading..." or a title); Immaculate Grid (Sports Reference) shows the grid but no answers; Travle hides the route; Crosswordle shows no answer text; NYT Tiles has no fixed answer; Britannica Tightrope and Revealed answer 403 to plain requests. Daily answer pages for these come only from fan sites (Try Hard Guides, Sportsdunia, Twinfinite), none from large US outlets. Revisit Revealed if Britannica opens to plain requests.
- Checked Nov. 7, 2026, none usable: Mathler, Thirdle, Factle (Front Office Sports), Merriam-Webster Missing Letter, Reunion and Tagline, and the Dictionary.com daily crossword (run by Arkadium) show no answer in the page to a plain request; Canuckle's official page answered 404; Puzzmo, the LA Times crossword and Britannica Loop refused plain requests. Universal crossword answers come only from aggregators. No large US outlet was found posting daily answer pages for any of them.
- Checked Nov. 9, 2026, none usable: Merriam-Webster Pilfer (the game page shows no answer); Victordle (Britannica, 403 to plain requests); Tradle (OEC, the page is a script shell with no answer; Flagle's OEC page answered 404); Heardle (heardle.app redirects to Spotify, no current daily game); Guardian Wordiply (no single daily answer, and the page could not be read); 7 Little Words and Hootle (Blue Ox Family Games; the publisher's sites show no answers, which come only from Try Hard Guides); Ponder Club Mini (no official site found). Not read, revisit: The New Yorker's Shuffalo (our fetch tool could not open newyorker.com) and Poeltl (poeltl.com did not resolve). No large US outlet was found posting daily answer pages for any of them.
- Checked Nov. 12, 2026, none usable: Hurdle (hurdle.world answered 404 twice); Poeltl (now at `poeltl.nbpa.com`, NBPA; the page shows the game number but keeps the player in its script; `poeltl.com` did not resolve); The New Yorker's Shuffalo and the WSJ puzzles (our fetch tool could not open newyorker.com or wsj.com; no daily answer pages from large outlets); Daily Themed Crossword (PlaySimple's site answered 503; answers only on fan sites); CodyCross (Fanatee posts no answers). NYT Games added no new daily game in 2026 (Crossplay is a two-player app game). Only fan sites (Nerdschalk, Power Up Gaming) post daily pages for any of them.
- Checked Nov. 13, 2026, none usable: Sedecordle (the page carries only a word list and picks the day's words with a seeded random script, `mersenne2.js`) and Duotrigordle (a script bundle, no answer in the page); Weddle (`playweddle.com` did not resolve through our proxy); Moviedle (`moviedle.app` returned an unrelated site); CineNerdle (now `cinenerdle.app`, title only); Puzzgrid (403 to plain requests); TimeGuessr (no answer in the page). No large US outlet was found posting daily answer pages for any of them in Nov. 2026, only fan sites (Pro Game Guides, Of Zen and Computing, NME's Moviedle guide).
- Checked Nov. 14, 2026, none usable: the Bing homepage quiz (Microsoft's own feed `bing.com/hp/api/v1/trivia?format=json` gives only question 1 of 3 with its options; questions 2 and 3 load inside a script panel on Bing search pages, so a full answer page cannot come from official data); Chess.com and Lichess daily puzzles (official JSON with the solution at `api.chess.com/pub/puzzle` and `lichess.org/api/puzzle/daily`, but no large US outlet posts daily answer pages, so demand looks thin; revisit if that changes); Redactle (the page is a script shell); Pimantle (`pimantle.com` is a parked domain); Set's daily puzzle (`setgame.com` served an expired certificate).
- Checked Nov. 17, 2026, none usable: The Guardian Quick crossword and Quiptic (theguardian.com answered a plain request with a bot challenge page, "Client Challenge"); Wordscapes Daily Puzzle (`wordscapes.com/daily-puzzle` 403); Apple News+ Emoji Game (subscriber-only, Apple Newsroom, July 17, 2025); Arkadium Word Wipe and an AP daily crossword (no official answer page found); Conexo, Lingle and Gridle (no current official source found); Unwordle (`unwordle.online`, an independent fan site that accepts several answer sets, so no single answer; daily pages only on Nerdschalk); Minute Cryptic (`minutecryptic.today`, one fan site only). No large US outlet (Mashable, CNET, Forbes, USA Today, Parade, Dexerto, Newsweek) was found posting daily answer pages for any of them in Nov. 2026.
- Checked Nov. 18, 2026, none usable: Actorle and GuessThe.Game (the page shows only a loading shell; the answer loads in the game's script); Squirdle (Fireblend; the page leaves the name blank); Tiki-Taka-Toe (several unrelated sites, player-search grids with no single answer); no official "Wordle Junior" exists. No new daily game from NYT Games, Merriam-Webster, LinkedIn, The Washington Post or USA Today in Oct. to Nov. 2026 (NYT's 2026 launch, Crossplay, is a two-player game). Not yet read, revisit: Pawmoku and Dayzle (seen only in Nov. 2026 news snippets).
- Checked Nov. 19, 2026, none usable: Pawmoku (Viral App Labs, a cats-and-dogs logic board launched Nov. 16, 2026 on iOS and Android; no official web page or published answer found, one trade article only) and Dayzle (`dayzlegame.com`, Toronto; a daily set of five puzzles drawn from about 30 games, so no single answer, and none shown in the page). No large US outlet (Mashable, CNET, Forbes, TechRadar, Parade, USA Today, Dexerto) was found posting daily answer pages in Nov. 2026 for any game outside the covered and ruled-out lists.
- Checked Nov. 20, 2026, none usable: Cubewords (Chonkers LLC, `cubewords.xyz`; the free daily cube shows no answer in the page, answers only on The Word Finder behind script buttons); Texas Monthly Word Wrangler (403 to plain requests); Apple News+ Quartiles stays subscriber-only. No large US outlet (Mashable, CNET, Forbes, TechRadar, Parade, USA Today, Dexerto, Newsweek, Tom's Guide, Polygon, GameRant) was found posting daily answer pages dated Nov. 13 to 20, 2026 for any game outside the covered and ruled-out lists; Nerdle still has no daily pages from large outlets (stays held).
- Checked Nov. 25, 2026, none usable: Dartwords (a daily word game launched Aug. 2026; hints only on The Word Finder, no large-outlet daily pages), Netflix Puzzled (Scattergories and the other dailies live inside the Netflix app; no public answer data found), Phoodle (answers only on fan and aggregator sites). No large US outlet was found posting daily answer pages dated Nov. 18 to 25, 2026 for any game outside the covered and ruled-out lists, and no new daily game from NYT Games, Merriam-Webster, LinkedIn, The Washington Post, USA Today or The Atlantic turned up.
- Checked Nov. 27, 2026, none usable: FIRSTS (Bleppo Games, `firsts.online`, a hex-grid daily mini crossword launched Nov. 26, 2026 per its Games Press release; the official page shows only a title, no answer, and no outlet posts daily pages yet; revisit in a month); Canoedle, dayly, One Stroke, RETESS, Riddly and Wordhop (listed as new on todaysdailies.com Nov. 18 to 24; no official answer page and no large-outlet daily pages). No new daily game from NYT Games, Merriam-Webster, LinkedIn, The Washington Post, The Atlantic or USA Today Nov. 18 to 27, 2026.
- Checked Nov. 30, 2026, none usable: Lexigo (listed on Merriam-Webster's games page but syndicated by Andrews McMeel; the page shows the clues, no dated answer) and Spelltower (Zach Gage, also on Merriam-Webster's games page; no single fixed daily answer in the page). No new daily game from NYT Games, Merriam-Webster, LinkedIn, The Washington Post or The Atlantic, and no large US outlet was found posting daily answer pages dated Nov. 25 to 30, 2026 for any game outside the covered and ruled-out lists.
- Checked Dec. 2, 2026, none usable: Chainle (`chainle.io`, a daily word chain launched Aug. 2026; GameRant posts daily answer pages, but the official page is a script shell showing only its title, no date, number or answer); Pokédle (`pokedoodle.com`, readable answers but eight mini games, not one puzzle, and no large-outlet daily pages); Guess Cornell (a campus game). No new daily game from NYT Games, Merriam-Webster, LinkedIn, The Washington Post, The Atlantic or USA Today Nov. 25 to Dec. 2, 2026. Revisit Chainle if its publisher starts showing the answer in a readable page.
- NYT Vertex ended Aug. 29, 2024 (NYT Help Center); Apple News+ Quartiles is subscriber-only; Worldle, Framed, Weaver, Dordle and Costcodle keep the answer out of the page (checked Nov. 4, 2026).

## Checks that catch scheduled pages

`pnpm news:build` leaves out stories with a future `publishedAt`, so verify and most of the audit never see them, but 12-HERO-UNIQUE in CI does. Before pushing scheduled pages: compare every hero with `duplicateHeroes(storyHeroes())` from `scripts/lib/hero-hash.mjs` (it includes scheduled stories; recolors do not change the hash, a different layout seed does: `heroes5.ts` rows take an optional 8th seed), and make sure no page links a story that goes live later than itself (news:verify reports it as broken until then).

## Week-old daily pages leave the index (Nov. 23, 2026)

A daily page is searched for on its day and the day after (96% of Google clicks in the first two days). Seven days after `publishedAt` the build marks it `noindex, follow`, drops its ads and takes it out of the sitemaps and related lists (`apps/news/src/lib/stale-puzzle.mjs`; `02-ROBOTS` checks it). No frontmatter change is needed, and monthly roundups and hubs are never affected.

## Merged daily pages (Nov. 7, 2026)

Daily pages dated before 2026-11-05 were written in the old model and 54 of them repeated the previous days' text (audit warning `13-PUZZLE-SIMILAR-OLD`). The owner merged them on Nov. 7, 2026:

- **25 pages of Oct. 25 to 31** (Contexto, Letter Boxed, Spelling Bee, Strands, Wordle) were deleted and 301-redirected to that game's October roundup (`apps/news/redirects.map`), which already lists every day's answer.
- **20 pages** (those games' Nov. 1 to 4 pages and Waffle Oct. 28 to Nov. 3) carry `noindex: true` until the November roundups exist; routine C then merges them the same way (`docs/PUZZLE-ROUTINES.md`, prompt C). Waffle has no roundup: its pages stay noindex.
- **23 more pages** of the games outside the official-data set (Blossom 7, LinkedIn 6, Quordle 10, Oct. 21 to Nov. 4), found once the similarity check covered every daily game, carry `noindex: true` for good: those games have no monthly roundup, and none of the pages had search traffic.
- **9 pages that still had search traffic** (Spelling Bee Oct. 27, 28, 30 and Nov. 1, 2, 4; Strands Nov. 3; Wordle Nov. 1 and 3) were rewritten in the new model.

Every indexable daily page now stays under the `13-PUZZLE-SIMILAR` limit. From the same day the checks cover every daily puzzle page in category `puzzles` (not only the games with official data), warn from 0.25 (`13-PUZZLE-SIMILAR-NEAR`), and fail a page whose `#how-it-works` link lands on a hub with no rules section (`13-PUZZLE-MODEL`).
