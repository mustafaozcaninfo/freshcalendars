# Reading the live shop and correcting what needs correcting

Shop: shop.freshcalendars.com, an Amazon US affiliate shop for calendars, planners, clocks and digital calendar screens. Today is Dec. 24, 2026; the texts must be right for a shopper who arrives from Dec. 26 through January. People arrive from ChatGPT and Google with a precise question; they stay when the first lines answer it with facts and they click when a pick is in stock and clearly suits them. That is what a correction is for.

You are given one batch file in `.cache/shop/depot/read/`. It holds whole pages: read-only title, the text fields (long HTML fields are lists of segments that join without a separator), `found_by_script` (suspicions of a script: check each, some are false alarms), and `picks` (every product the page links or shows, with today's stock and price). **Read every page of the batch from the first line to the last.** Then write `.cache/shop/depot/edits/<batch name>.json`:

```json
{"edits": [{"kind": "article", "id": 12, "slug": "...", "field": "content", "old": "exact text, copied, occurring once in the field", "new": "replacement", "class": "fact|link|stock|price|dated|language|clarity", "reason": "short: what was wrong and how you know"}],
 "read": ["slug", "..."], "unchanged": ["slug", "..."], "title_problems": [{"slug": "...", "why": "..."}], "needs_rewrite": [{"slug": "...", "why": "..."}]}
```

## What to correct

1. **fact**: a number, date, size, year or claim that contradicts the listing, the page's own table, or itself; a weekday that is wrong; a count that is no longer true ("16 products" in a category). Prefer wording that does not age over a new count.
2. **link**: a dead link. Point it at the live product that fits the same sentence, or at the category, and make the anchor text match. If nothing fits, keep the words and drop the link.
3. **stock**: a pick that is sold out or hidden. Choose an in-stock product that meets the same need with `python3 shop/tools/depot.py find '{"cats": ["..."], "must": "regex", "max": 50, "limit": 25}'` (reads local files only), read its listing in `.cache/shop/depot/listings.json` (id to ASIN: `shop/data/state/asin-map.json`), and replace every mention: the picker row, the table row, the section and its heading, the `[product id="N"]` line. Every fact about the new product comes from its listing. No product twice on a page. If no honest replacement exists, remove the pick everywhere, as long as five remain; otherwise report the page under `needs_rewrite`.
4. **price**: `price_moves` lists prices printed in a table that differ from the shop's price now. Replace the price and every figure computed from it (per month, per sheet), re-sort nothing, correct any sentence that ranks prices if the order changed, and set that table's "Prices checked" date to Dec. 24, 2026 only when every price of that table is now right.
5. **dated**: words that are wrong or stale after Christmas: "this Christmas", "before the holidays", "new this week", "most searched this week", "this season", a deal or a shipping deadline that has passed, "2026" where the buyer now needs 2027. A page about a Christmas or advent product stays as it is unless a sentence tells the reader to act by a date that has passed. "Prices checked <date>" and "listing read <date>" lines are true history: leave them unless you did the check.
6. **language**: a grammar slip, a word doubled, a sentence that cannot be understood on first reading, a wrong or missing word, a raw list or code left in a text, a sentence said twice on the page.
7. **clarity**, sparingly: a first paragraph that does not answer the page's question. Rewrite it so that it names two or three in-stock picks and the listed fact that decides each, 50 to 90 words. Not because you would word it differently: only when a shopper would not find the answer in it.

## What to leave alone

Titles, meta titles, slugs, headings that work, the disclosure, the method line, score texts and score numbers, the order of the page, blocks between `<!--fc-...-->` markers (scripts rebuild them), and every sentence that is right and clear. A page with nothing wrong is the normal case for product pages: list it under `unchanged`. A wrong title goes to `title_problems`, not into an edit. A change that only swaps synonyms does harm and will be thrown out.

## Rules for new text

Facts only from the listing or the page. "The listing states" for claims. No health, sleep, stress, focus, productivity, faith or money outcomes, no condition names, no delivery promises, no "tested", no hype, no urgency, no em dashes, no exclamation marks, no "not X but Y", no dollar amounts outside a dated table (a band like "under $30" on a price page is fine). US English, inches first. On a product page every number must be in that product's `listing_today`.
Keep `old` as short as it can be while occurring exactly once (a whole table row or paragraph is fine). Edits of one field are applied in order.

Check: `python3 shop/tools/text_edits.py check .cache/shop/depot/edits/<batch name>.json` until it reports 0 problems. Do not call the shop API, Amazon, the web or git. Edit no other file.

## What three full reads still missed (blind audit of Dec. 25, 2026: 272 pages, a wrong fact on about one page in sixteen)

Go through a product page row by row and sentence by sentence and find the words in the listing for each; reading for the general sense is what let these through.

- **"Not stated" that is stated.** The listing's `fields` (dims, weight, size, pack, color) and its title count as the listing. The usual ones: weight, dimensions, material ("wood", "fleece", "hardcover"), resolution, power ("just plug in"), a pocket named only in the title, ages. A figure that cannot be true (a box 0.04 inches deep) is quoted as listed and named as no usable measure.
- **A quantity with the wrong unit.** 60 monthly pages for 2 pages a month over 60 months; 24 socks for 24 pairs; six stickers for six sheets; the display size given as the size of the device; numbers in a sentence that do not add up to its total.
- **Words the listing never uses, given as the listing's.** licensed, official, reusable, leather-look, portable, numbered, dimmable, plug-in, "ages 3 and up" for "age 3", a wall or a desk the listing does not name, a contrast with another product the maker does not draw.
- **Comparisons across products** in guides and categories: "the largest", "the only", "starts earlier than the others", "both", "the other one in this category". Check each against every other listing on the page.
- **A repeat inside one answer**: the same gap or the same figure stated twice in two sentences. Keep one.
- **"The listing says" followed by a bare noun** ("The listing says extra thick paper"): "names", "lists" or "states".
