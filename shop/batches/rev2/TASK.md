# Fresh Calendars Score drafts: read a listing, mark stated features, write a short verdict

You get an input file `inNN.json`: a list of products, each with `id`, `type`, `cat`, `listing_title` and `bullets` (the retailer listing: your ONLY source; no outside knowledge of a brand or product). Write `outNN.json` (same number) in this folder: a JSON list, one object per product, same order. You never compute or write a score.

```json
{"id": 123, "type": "planner",
 "features": {"hourly_schedule": "exact words copied from the listing that state it", "monthly_pages": null, "...": null},
 "gsm": 100, "gsm_quote": "100gsm thick paper",
 "verdict": "2 or 3 plain sentences, 200 to 420 characters: what it is, who it suits by its stated features, and the main trade-off.",
 "pros": ["3 or 4 stated facts, each 150 characters or fewer"],
 "cons": ["1 to 3 items, each 150 characters or fewer"]}
```

Or `{"id": 123, "skip": "reason"}` when the product is not of its type at all (for example a sticker pack filed under planners) or the listing gives too little to judge.

## Features: every key of the product's type must be present; the value is a verbatim quote or null

A value is a short run of words copied character for character from `listing_title` or one bullet (5 to 120 characters) that states the feature. If the listing does not state it, write null. Do not infer: a "hardcover" does not mean lay-flat; a "bookmark" counts as a ribbon only when the listing calls it a ribbon or a bookmark attached to the book, never a snap-in ruler.

- **planner**: `hourly_schedule` (hourly or time-slot schedule), `monthly_pages` (monthly calendar pages), `month_tabs`, `pocket` (back or inner pocket), `ribbon`, `pen_loop` (pen loop or holder), `elastic` (elastic closure), `stickers` (included), `notes_pages`, `binding_flat` (lay-flat, spiral or twin-wire binding)
- **journal**: `numbered_pages`, `index` (index or table of contents), `lay_flat` (lay-flat or opens flat), `pen_loop`, `pocket`, `ribbon`, `elastic` (elastic closure or strap), `perforated` (perforated sheets), `stickers` (included)
- **guided**: `daily_prompts` (daily prompts or guided sections), `review_pages` (weekly or monthly review pages), `trackers` (habit, mood, goal, reading, workout or food trackers or logs), `undated` (undated or start any day), `hardcover`, `ribbon`, `intro_pages` (how-to or introduction pages), `extras` (any of stickers, pocket, pen loop, lock, gift box)
- **calendar**: `large_blocks` (block size stated, or "large" or "jumbo" blocks), `holidays` (holidays printed), `pockets`, `ruled_blocks` (ruled or lined blocks), `hanger_stand` (hanging hole, stand or protective cover), `year_overview` (year-at-a-glance or reference calendars), `thick_paper` (thick or heavy paper stated), `extras` (stickers or extra notes pages)

`gsm` and `gsm_quote` (planner, journal, guided only): the paper weight when the listing states one, with the exact words that state it (the quote must contain the number, in gsm or lb). Otherwise both null, and one con must be exactly "Paper weight is not stated in the listing". For a calendar leave both null and do not add that con.

## Verdict, pros and cons

- Facts only from the listing. No claims about how it feels, performs or lasts. No health, sleep, focus, productivity, habit, faith or money outcomes; no conditions (ADHD, anxiety, dementia). Never write that anyone tested, tried or used it. No price and no dollar amount.
- Every number you write must appear in the listing, written as the listing writes it. Do not convert or compute.
- Pros: each a stated fact. Cons: a listed feature it lacks, worded as the listing's silence ("No pen loop listed", "The listing does not state the page count"), or a stated limit ("Dated pages end in June 2027"). Never write that the product lacks something as a fact; write that the listing does not list or state it.
- Banned words: perfect, ultimate, best, must-have, premium, luxury, luxurious, amazing, stunning, elevate, journey, effortless, game-changer, high-quality, top-notch, ideal, seamless, robust, vibrant. No em dashes, no exclamation marks. US spelling. Plain text.
- Vary the wording: do not open two verdicts the same way.

## Check before you reply

`python3 .cache/shop/rev2/check.py .cache/shop/rev2/outNN.json` and fix every FAIL (the usual one is a quote that is not character for character in the listing: copy it again or set it to null). Do not call any API or network service; write only your output file. Reply with only: the output path, how many passed, how many skipped.
