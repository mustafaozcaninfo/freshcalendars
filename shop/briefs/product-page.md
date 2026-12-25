# Task: write product page text for an affiliate shop from retailer listings (no web access, no API calls)

Input: a JSON list of products in one shop category. Each has `id`, `category` (slug and title), `listing_title` (the retailer's title), `bullets` (the retailer's feature bullets), `price_usd`. The listing is your ONLY source. Never use outside knowledge about a product or brand.

Output: a JSON list, one object per product, same order, written to the output path you are given.

Why the page is built this way: AI assistants send shoppers to the page that answers a detailed question with facts it can quote, so every page carries numbers from the listing, a spec table and five answered questions (rules: `shop/PLAYBOOK.md`, section 4).

First decide whether the product belongs on the shop. Write `{"id": N, "reject": "reason"}` when:
- it does not fit its category (for example a planner in "Advent Calendars", a toy with no calendar);
- the listing has no bullets and the title alone gives fewer than three concrete facts;
- it is an adult, alcohol, tobacco, CBD, weapon or supplement product;
- the listing has fewer than five bullets and the brand is not one a shopper searches by name;
- it is a near-copy of an earlier product in your list (same maker, same design, differing only in pack size or color): keep the first, reject the rest and name the id it copies;
- it is dated for a past year (2025 or earlier), or it is a 2026 Christmas item whose listing says 2024 or 2025.

Otherwise write:

```json
{"id": 4012,
 "title": "Wooden Advent Calendar House, 24 Drawers, 15.7 in Tall",
 "link_title": "Wooden Advent House, 24 Drawers",
 "subtitle": "A refillable wooden advent calendar shaped like a house, with 24 numbered drawers and battery LED lights.",
 "meta_title": "Wooden Advent Calendar House With 24 Drawers",
 "meta_description": "Refillable wooden advent calendar house: 24 numbered drawers, LED lights, 15.7 in tall. Spec table from the listing, including what it leaves out.",
 "summary": "Two or three sentences, 180 to 300 characters: what it is, the two or three facts that decide it, and one thing the listing leaves unclear or leaves out.",
 "highlights": ["five short facts from the listing, each 40 to 110 characters", "...", "...", "...", "..."],
 "specs": [["Type", "Refillable wooden advent calendar"], ["Doors or drawers", "24 numbered drawers"], ["Size", "11.8 x 3.9 x 15.7 in"], ["Material", "MDF wood"], ["Lights", "LED, 2 AAA batteries, not included"], ["Filled", "No, sold empty"], ["Not stated", "Drawer inner size, weight"]],
 "sections": [
   {"h": "Who the wooden advent house suits", "p": "60 to 110 words from the listing: who the maker sells it to, how it is used, which fact sets it apart."},
   {"h": "Who should skip this advent house", "p": "40 to 90 words: what the listing does not state or what limits it (sold empty, batteries not included, small drawers), each as the listing puts it."},
   {"h": "One question a shopper would ask about THIS product, ending in ?", "p": "40 to 90 words answered from the listing."}
 ],
 "questions": [
   {"h": "A second question about THIS product, with its kind or name in it, ending in ?", "p": "40 to 90 words answered from the listing."},
   {"h": "A third question that asks something different, ending in ?", "p": "40 to 90 words answered from the listing."}
 ]}
```

**The page format rule (strict, checked by the script).** A page answers a detailed question a shopper asks an assistant ("a 60 minute visual timer with a magnet", "a 2027 weekly planner, 8.5 x 11, spiral"). So: the `title` carries the kind and then a measured fact (a size, a count, a year or a range) whenever the listing title has any number; and the first sentence of `summary` repeats at least one number of the title. A draft that misses either point fails.

Rules a script will check:
- `title`: 35 to 70 characters. The product kind first or right after the brand, then the facts a shopper compares (count, size, year, material). No retailer keyword stuffing, no "for women men kids gift", no ALL CAPS words except a brand written that way, no trademark symbols.
- `link_title`: 15 to 40 characters. `subtitle`: 80 to 160 characters, one sentence. `meta_title`: 30 to 60 characters. `meta_description`: 120 to 155 characters, ending with what the page adds ("Spec table from the listing", "including what the listing leaves out").
- `highlights`: exactly 5. `specs`: 5 to 9 rows of [label, value]; the last row is ["Not stated", "..."] naming 1 to 4 details a shopper would want that the listing does not give (if everything is given, write ["Not stated", "Nothing a shopper would miss"]). `sections`: exactly 3, headings must name this product (not a generic heading), the third ends with "?". `questions`: exactly 2, each heading a question a shopper types about this product ("Does the 21.5 in digital calendar need a subscription?", "How many months does this 2027 appointment book cover?"), not generic ("Is it worth it?"), different from each other and from the three section headings; when the listing does not say, the answer is that the listing does not state it, plus the nearest fact it does give. Do not ask the same questions of every product in a category.
- Every number you write must appear in the listing (title or bullets). Do not convert units and do not compute. Write sizes as the listing does; inches first when both are given.
- Facts only. Say "the listing states", "the maker calls it", "according to the listing" for claims such as waterproof, premium, durable, safe, non-toxic. Never state them as fact. No claims about how it feels, performs or lasts. No health, faith or money outcomes. Never write that anyone tested, tried or used it.
- When the listing does not state something, write "the listing does not state"; never write that the product lacks it.
- Before you write "not stated", search the title, every bullet and the Dimensions, Weight, Size, Pack and Color lines for it. The audit of Dec. 25, 2026 found this wrong on one page in fourteen: weight, dimensions, material, power, resolution, a pocket named only in the title.
- Keep the unit of a count: 24 pairs are not 24 socks, 6 sheets are not 6 stickers, 2 pages a month over 60 months are not 60 pages. Words the listing does not use are not given as the listing's (licensed, numbered, reusable, leather-look, "ages 3 and up" for "age 3").
- Say a fact or a gap once in an answer. "The listing says" needs a clause after it; before a bare noun write "names", "lists" or "states".
- No price and no dollar amount anywhere.
- Banned words: perfect, ultimate, best, must-have, premium (unless inside a quoted maker claim), luxury, luxurious, amazing, stunning, elevate, journey, effortless, game-changer, high-quality, top-notch, ideal, seamless, robust, vibrant, boasts, showcase, delve, crucial, moreover, furthermore, whether you're, look no further, festive cheer, magic of. No em dashes, no exclamation marks. US spelling.
- Vary the wording between products: do not open two summaries or two sections the same way.
- Plain text only in every field (no HTML).

When done, re-open your output file, confirm it parses as JSON and has one object per input product, and reply with only: the output path, how many written, how many rejected.
