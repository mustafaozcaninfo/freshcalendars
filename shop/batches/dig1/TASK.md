# Fresh Calendars Score drafts, digital calendars: read a listing, mark stated features, write a short verdict

You get an input file `inNN.json`: a list of digital wall calendars, each with `id`, `listing_title` and `bullets` (the retailer listing: your ONLY source; no outside knowledge of a brand, an app or a model). Write `outNN.json` (same number) in the same folder: a JSON list, one object per product, same order. You never compute or write a score.

```json
{"id": 123,
 "features": {"no_subscription": "exact words copied from the listing that state it", "two_way_sync": null, "three_services": null, "full_hd": null, "storage_32gb": null, "mount_included": null, "chore_rewards": null, "meal_planner": null, "lock_or_sleep": null, "warranty": null},
 "verdict": "2 or 3 plain sentences, 200 to 420 characters: what it is, who it suits by its stated features, and the main trade-off.",
 "pros": ["3 or 4 stated facts, each 150 characters or fewer"],
 "cons": ["1 to 3 items, each 150 characters or fewer"]}
```

Or `{"id": 123, "skip": "reason"}` when the product is not a digital calendar display at all (a photo frame with no calendar function, an accessory, a paper product) or the listing gives too little to judge.

## Features: all ten keys must be present; the value is a verbatim quote or null

A value is a short run of words copied character for character from `listing_title` or one bullet (5 to 120 characters) that states the feature. If the listing does not state it, write null. Do not infer, and do not use what you know about the brand.

- `no_subscription`: the listing states that no subscription or monthly fee is needed. Null when the listing is silent, and null when it says some functions need a paid plan, a membership or a subscription (then say so in a con, in the listing's words).
- `two_way_sync`: the listing states two-way (or two way, 2-way, bidirectional, "both ways") calendar sync. "Sync" or "auto-sync" alone is not two-way: null.
- `three_services`: the listing names three or more calendar services it syncs with or imports from (Google, iCloud or Apple, Outlook, Yahoo, Cozi, TeamSnap and so on). Quote the run of words that names them. Two names or "popular calendars" is null.
- `full_hd`: the listing states a screen resolution of 1920 x 1080 or more (1080P, FHD, Full HD, 1920 x 1200, 2K, QHD, 4K). "HD" alone or "IPS" alone is null. The quote must contain the resolution words.
- `storage_32gb`: the listing states built-in storage of 32 GB or more. The quote must contain the number.
- `mount_included`: the listing states that a wall mount, bracket, magnetic mount or stand comes with it ("included", "comes with", "in the box", "built-in stand"). "Can be wall mounted", "supports wall mount" or "VESA compatible" with nothing said to be included is null.
- `chore_rewards`: the listing states a chore chart or task list with rewards, points or stars for children.
- `meal_planner`: the listing states meal planning, or a grocery or shopping list.
- `lock_or_sleep`: the listing states a parental or child lock, or a sleep mode, night mode or scheduled on and off.
- `warranty`: the listing states a warranty or a guarantee with a length (months or years). "Customer support" or "24/7 service" is null. The quote must contain the length.

## Verdict, pros and cons

- Facts only from the listing. No claims about how it looks, feels, performs or lasts; no "easy", "clear", "sharp", "smooth" or "reliable" as your own words. No health, sleep, stress, focus, productivity, habit, parenting or money outcomes. Never write that anyone tested, tried or used it. No price and no dollar amount. No delivery or gift-timing words.
- Every number you write must appear in the listing, written as the listing writes it. Do not convert or compute.
- Subscription terms are the most asked question: when the listing states them, the verdict says what it states ("The listing states that no subscription is needed"); when it is silent, one con is exactly "The listing does not state whether a subscription is needed".
- Pros: each a stated fact, with "the listing states" or "listed" where it is a claim. Cons: a feature of the list above the listing does not state, worded as the listing's silence ("No warranty length listed", "The listing does not state the screen resolution"), or a stated limit ("Cozi and TeamSnap are one-way imports only", "Some functions need a paid plan"). Never write that the product lacks something as a fact.
- Banned words: perfect, ultimate, best, must-have, premium, luxury, luxurious, amazing, stunning, elevate, journey, effortless, game-changer, high-quality, top-notch, ideal, seamless, robust, vibrant, crisp, hub. No em dashes, no exclamation marks. US spelling. Plain text.
- Vary the wording: do not open two verdicts the same way, and do not start with the brand name every time.

## Check before you reply

`python3 shop/batches/dig1/check.py .cache/shop/dig1/outNN.json` and fix every FAIL (the usual one is a quote that is not character for character in the listing: copy it again or set it to null). Do not call any API or network service; write only your output file. Reply with only: the output path, how many passed, how many skipped.
