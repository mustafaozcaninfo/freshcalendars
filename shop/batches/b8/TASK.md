# Batch 8 (Dec. 6, 2026): Christmas gifts by recipient, additions to the product brief

Read shop/briefs/product-page.md first and follow it exactly (including the two extra `questions`), with these changes for this batch.

**What this batch is for.** Shoppers ask an assistant "a Christmas gift for my mom under 30 dollars", "a white elephant gift people will fight over", "a gift for a coworker I do not know well". The page that gets quoted states what is in the box, its size or count, who the maker sells it to and what the listing leaves out. Put the two or three facts that set this product apart in the title and again in the first sentence of `summary`.

Each product has a `category`:

| slug | what belongs |
|---|---|
| `gifts-for-mom` | gifts a listing sells for mothers or women at home: jewelry, spa sets, kitchen and home pieces |
| `gifts-for-dad` | gifts a listing sells for fathers or men: tools, grilling, garage and desk pieces |
| `gifts-for-coworkers` | small office and desk gifts, notebook and pen sets, mugs, candles |
| `gifts-for-teens` | gifts for ages about 12 to 18: room lights, games, journal kits, music and photo gear |
| `gifts-for-grandparents` | memory journals, family photo frames, blankets and mugs sold for grandparents |
| `white-elephant-gifts` | gift-exchange items: games, kitchen gadgets, candles, desk toys, usually unisex |
| `teacher-gifts` | gifts a listing sells for teachers |

Rules for this batch, on top of the brief:
- A product may sit better in another category of this table: add `"move": "<slug>"` to its object. Do not reject for that.
- Reject (`{"id": N, "reject": "reason"}`) a product that is: a bulk pack meant for handing out (more than 6 identical items); clothing or footwear sold by size; sold on a health, sleep, stress or faith promise; made for another holiday (Valentine, Mother's Day, Easter); a baby product; or rude or sexual in its joke.
- The title names the thing, not the occasion: "Electric Lunch Box, 20 oz, Removable Container" and never "Christmas Gift for Mom". "Gift" may appear in `subtitle` or the first section ("who it suits") where the listing itself names the recipient ("the maker sells it as a gift for mothers").
- Personalized items: say what the buyer chooses (names, stones, photo) as the listing states it, and write in "Who should skip" that the listing does not state how long the engraving or customization takes unless it does. Never promise delivery by Christmas or any date.
- Food and scented items: list what is in the set as the listing does; no taste, health or allergy claims beyond a quoted listing statement.
- Electric items: state power source and any stated safety feature as "the listing states"; never say safe.
- No "funny", "hilarious" or "everyone will love" in your own voice; "the maker calls it a gag gift" is fine.

Write your output to the path you are given, then check it: `python3 .cache/shop/b8/precheck.py <your output file>` and fix every FAIL. Reply with only: the output path, how many written, how many rejected.
