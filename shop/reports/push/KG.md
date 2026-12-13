# Lane KG (guides): 2027 calendar load, Dec. 11 to 12, 2026

Brief: `shop/briefs/calendar-2027-lane.md`, task in the starting message. Times are UTC.

## Task 1: new guide for "2027 calendar" (live 21:42)

- `calendar-by-format` (article 279), "2027 Calendar by Format: 9 Types Compared by Size and Months", type `best`, cluster `2027-calendar`, sidebar category 18. No live guide held the query (`GET articles`, 277 read: the nearest were `best-wall-calendars` and `how-to-choose-a-wall-calendar`, one format each).
- Picker table first, nine picks, one in-stock product per format: wall 10372, large grid 11453, desk pad 12174, desk easel 12210, page a day 10534, magnetic 12403, pocket 10548, three-month 12640, family organizer 9253. Price table dated Dec. 11; the 2027 federal holidays with observed days are computed (Python `datetime`, rules of 5 U.S.C. 6103).
- Large grid pick comes from `large-print-wall-calendars` (K1's `large-grid-wall-calendars`, 339, was still hidden) and the family organizer from `wall-calendars`: the shop has no family organizer category.
- Hand edits after the writer: the lede's date sentence, a claim that the 2027 printable covers December 2026 (removed), "most writing space per day" for a listing that states no box size (reworded).

## Task 2: `january-calendar` refreshed (live 21:45)

- Same URL, same hero, same title ("January 2027 Calendar: Starts Friday, 2 Federal Holidays": the query was already first). New: the month's facts computed again (starts Friday, 31 days, New Year's Day Jan. 1 and Martin Luther King Jr. Day Jan. 18, 21 weekdays, 19 working days, six rows on a Sunday start, ISO week 1 from Jan. 4), then a picker table and eight picks whose listing states January 2027 to December 2027, one per format: 10394, 11458, 12170, 12199, 12412, 10417, 12641, 9243. All eight old picks left the page (they stay live).
- One link to the free printable, https://freshcalendars.com/january-2027-calendar/ (opened: 200, "Free Printable January 2027 Calendar PDF with Holidays"); the old link to `january-calendars.html` is gone. The second freshcalendars.com link the checker asks for is https://freshcalendars.com/2027-calendar/ (200).
- Dropped: the paydays section (not a computed fact).

## Task 3: category 18 `calendars` (21:46)

- title "Calendars" to "2027 Calendars" (the H1); subtitle "Wall, large grid, three-month, desk pad, desk easel, page-a-day, magnetic and pocket calendars"; meta title "2027 Calendars: Wall, Desk, Page-a-Day, Magnetic and Pocket"; meta description names the same formats; keywords lead with "2027 calendar". Slug and menu label (`link_title` "Calendars") unchanged. Backup of the old texts: `.cache/shop/backup/cat-18-kg-before.json` (old subtitle "Wall and desk calendars for the year ahead", old meta title "Wall and Desk Calendars for 2027").
- Top text with `cat_top.py`: answer, six picker rows (one per format), three questions. The category has no products of its own, so the facts file was built by hand from 14 in-stock products of its format categories.
- `category_guides.py`: 1 category updated (18 now lists `calendar-by-format`).

## How the lane ran

- `fetchall.py` was stopped after 125 products (one call per product for 7,168 products on the shared limit); candidates were chosen from the product list and 49 listings were read one by one. `article_check.py --sync` was not run (products lanes on the API), so the 8-word overlap check against the live corpus did not run for these two drafts; the registry checks did.
- Live check at 390 px, all three pages: 200, one H1, no overflow.

## Task 4: guides for the categories K1 put live (read from `main` at 21:49: three cells live, K2 none)

- `18-month-wall-calendars` (article 280, new, live 22:00), "18 Month Wall Calendar 2027: Jan 2027 to Jun 2028, 10 Picks by Size", type `best`, category 345: ten of the 25 in-stock products, spec table, price per month table (price / 18).
- `vertical-wall-calendars` (article 281, new, live 22:01), "2027 Vertical Wall Calendar: 10 Picks, 5.88 x 16.5 to 24 x 36 in", type `best`, category 341: ten of 22 in stock, sheet areas computed from listed sizes.
- `large-grid-wall-calendars` (article 121, refreshed, live 22:01): the live guide already held the cell's query (cluster `wall-large-grid`), so it was refreshed and no second guide written. Same URL and hero; title now "Large Wall Calendars With Big Boxes 2027: 10 Picks by Block Size"; all picks replaced by ten products of the new category 339 (the nine old picks stay live in `wall-calendars`); sidebar category 20 to 339.
- Hand edits after the writers: wording about how a sheet is packed ("ships rolled"), a seller's self-description, a use claim no listing makes (gel pens), a claim that the 2027 printable covers months of 2028.
- Open points seen in listings (on the pages as written, for the product lanes): 12957 sits in `vertical-wall-calendars` but its listing gives 22 x 17 in; 12975's feature heading says 12-Month while its title says January 2027 to June 2028; 12938 mentions "18 months of pages" in a 12-month listing; products 12951 and 12981 read as not enabled with no offer.
- `category_guides.py` run after the three; live check at 390 px: 200, one H1, no overflow.

## Stop (logged Dec. 12, 05:50)

- The session's worker stopped after the push of 22:05 and came back at 05:48, past the 02:30 stop. No half-hour read of K1 and K2 ran in between and no further guide was started. Guides of task 4: 3 of at most 8.
- Left, live with 15 or more products and no guide from this lane (read from `main` at 05:48): K1 `12-x-17-wall-calendars` (346, 23), `8-5-x-11-wall-calendars` (347, 20), `twin-wire-wall-calendars` (348, 18); K2 `blank-diy-calendars` (352, 16), `wall-calendars-with-stickers` (353, 20), `julian-date-calendars` (354, 29), `ruled-block-wall-calendars` (355, 15), `desk-calendars-with-to-do-lists` (356, 15). Routine 3 takes them as cells that went live in the last three days; check the registry for a guide that already holds a cell's query before writing a new one (as with large grid).
- Not run: `article_check.py --sync` and `--orphans` (each new guide is linked from its category by `category_guides.py` and from `january-calendar` or `calendar-by-format`'s siblings; the two new cell guides have no inbound link from an older guide yet), and `relink.py` (the managing session's).
