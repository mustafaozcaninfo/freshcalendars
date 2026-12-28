# /news/ review, Dec. 28, 2026: categories, missed ground, and the site through a reader's eyes

Owner's request. Data: the Search Console export of Nov. 12 to Dec. 26 (page and PDF clicks), the first-party beacon of the last 15 days, and a visit to the live site on a phone (390 px wide) and a desktop (1366 px) with a headless browser.

## 1. Categories: where the work went and what came back

| Category | Stories | Last story | New in 14 days | Google clicks a story | Readers a story |
|---|---:|---|---:|---:|---:|
| UK & Canada | 332 | Dec. 27 | 64 | 5.1 | 16.1 |
| Sky Events | 33 | Nov. 23 | 0 | 2.0 | 13.8 |
| Retail Dates | 408 | Dec. 27 | 148 | 5.5 | 7.2 |
| Entertainment | 102 | Dec. 21 | 12 | 5.6 | 5.8 |
| Calendar Guides | 70 | Dec. 14 | 1 | 2.3 | 5.2 |
| Holidays | 253 | Dec. 5 | 0 | 3.5 | 3.3 |
| Planning | 44 | Dec. 16 | 1 | 1.3 | 2.6 |
| Sports | 562 | Dec. 27 | 267 | 2.6 | 2.5 |
| Money & Benefits | 79 | Dec. 27 | 1 | 2.9 | 2.2 |
| Gaming & Tech | 40 | Nov. 25 | 0 | 0.6 | 1.4 |
| Puzzles | 933 | Dec. 28 | 217 | (3.3 in the template table) | 1.3 |
| School Calendars | 183 | Dec. 27 | 37 | 1.6 | 0.8 |
| Time Change | 17 | Nov. 16 | 0 | 0.6 | 0.6 |
| Elections | 71 | Dec. 6 | 0 | 0.9 | 0.5 |

- **Output and return are upside down.** Sports took 267 of the last 14 days' stories and returns 2.5 readers a story; UK & Canada took 64 and returns 16.1; Sky Events and Entertainment, the second and fourth best, took 0 and 12.
- **Holidays has had no story since Dec. 5**, through Christmas and into New Year. New Year's Eve fireworks, free transit and parades were queued on Dec. 28.
- **Sky Events is the missed category:** 33 stories, 13.8 readers each, nothing since Nov. 23. January has the Quadrantids, the Wolf Moon (Jan. 22), the planets, and 2027 has a total solar eclipse on Aug. 2. A sky page is a table of local times, which is what we do well.
- **Entertainment is under-fed:** "on TV" pages are a top template (16.8 Google clicks a story) and the desk wrote 12 in two weeks.

## 2. Is a new category needed?

One. **Food & Menus** (working name): a chain's priced menu, ready-made holiday meals, meal deals, restaurant offers. These are our best-clicked stories (21.4 and 17.1 Google clicks a story) and they sit in two categories (Retail Dates and UK & Canada) under headings that do not say "menu" or "prices". A category gives them a hub page, a place in the bar and links between them. It needs an editor's name in `authors/<id>.json` (an existing editor can own it) and the move of about 60 stories; it is the owner's decision and is not made here.

Not needed: a TV category (Entertainment is the place; it needs stories, not a new name), a New Year or Christmas category (topic hubs do that).

## 3. Through a reader's eyes (phone, 390 x 664)

Measured on the M&S opening hours story, our most-read page:

| Block | Starts at (px) |
|---|---:|
| Header, search, category bar | 0 |
| Banner ad | 172 |
| Headline | 402 |
| Ad under the headline (286 px tall) | 512 |
| Lede: the answer in one sentence | 816 |
| Byline | 948 |
| Hero photo | 1,136 |
| Ad (426 px tall) | 1,447 |
| Key points | 1,897 |
| Key dates, printable teaser, contents | 2,565 |
| Intro paragraph (683 px tall) | 3,152 |
| **The hours table** | **4,172** |

The page is 18,606 px tall. Readers scroll 15% of it on average, about 2,800 px. **The first screen is the header, an ad and the headline; the answer sentence is on the second screen and the table, which is the answer, is on the seventh.** The same on the other stories measured: Whole Foods menu table at 3,621 px, sports on TV today at 3,295 px, on a desktop 2,700 to 3,100 px. The desk rule "the main table starts within the first 150 words" is true of the text and not of the page.

What a visitor needs and does not get in the first two screens: the answer for their store or game (the table, or its three most asked rows), the printable button, and the way to the next page (tomorrow's page, the same chain's next holiday).

Other things seen:

- **The category bar** showed Holidays, Elections, Planning, Schools first; Sports, UK & Canada and Entertainment were behind "More". Fixed in this change: the bar follows the readers (UK & Canada, Retail, Sports, Entertainment, Holidays, Puzzles, Sky ...).
- **The news home led with "AFL Fixture 2027" on Dec. 28**: the lead is simply the newest story. Fixed for this week by pinning the New Year's "what's open" story until Jan. 1; the rule is now that the update desk pins the most-read near-term story each morning.
- **The news home spends its first screen on a banner** ("News: latest calendar news ...") before any story.
- **The search box says "Search calendars and holidays"** on news pages; it does find stories (tested with "walmart", "tesco opening"), so the words are the only fault.
- No console error, no broken image, no failed request on the nine pages visited; no sideways scroll except the bars that scroll by design. Tap targets under 24 px: 3 on a story page.

## 4. Decisions asked of the owner

1. **Move the answer up** (a component change, its own pull request): lede directly under the headline, then the main table or a three-row answer box with the printable button, then the first ad, hero and key points. The ad under the headline moves below the answer; it is there by the owner's decision (`docs/NEWS-ADS.md`, slot 0b), so the change is run as a two-week test on half the stories with AdSense revenue and beacon scroll compared.
2. **Food & Menus category:** yes or no, and which editor owns it.
3. **Sports volume:** the near-term lane already stops far-ahead pages; whether w3 gives half its runs to Entertainment and Sky Events.
