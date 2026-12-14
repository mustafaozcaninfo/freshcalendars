# Product batch: additions to the product brief

Read `shop/briefs/product-page.md` first and follow it exactly (including the two extra `questions`), with these additions.

**What a page is for.** A shopper asks an assistant a detailed question ("a 15.6 inch digital calendar with no subscription", "a 2027 appointment book with 15-minute slots"), and the assistant sends them to the page whose title carries the words of the question. So the `title` names the kind and then the two or three facts a shopper filters on, in the listing's own terms: screen size, slot length, page size, layout, date range, "no subscription" when the listing says so. The same facts open the `summary`.

Each product has a `category`:

| slug | what belongs |
|---|---|
{CATEGORIES}

Rules on top of the brief:
- A product may sit better in another category of this table: add `"move": "<slug>"` to its object. Do not reject for that.
- Reject (`{"id": N, "reject": "reason"}`) a product that does not have the fact its category is named for (a 10 inch screen in a 15 inch category and no better category in the table), is sold on a health, sleep, stress, focus or faith promise (in a category for Christian or faith products, opened on the owner's order of Dec. 14, 2026, the faith subject itself is not a reason to reject: describe the format, the date range and the verses or sections the listing names, and reject only a listing that cannot be described without a promise about faith, prayer or any other outcome), names a medical condition as its purpose, or is dated for a past year.
- Subscription, app and account facts: write exactly what the listing states ("the listing states no subscription is required"); when it says nothing, the "Not stated" row says so.
- Electric items: power source and any stated certification as "the listing states"; never say safe.
- Never promise delivery by any date.

Write your output to the path you are given, then check it: `python3 shop/tools/batch.py precheck {FOLDER} <your output file>` and fix every FAIL. Do not call the shop API or any other network service. Reply with only: the output path, how many written, how many rejected (with reasons) and any moves.

Never reach a word floor by restating a sentence already on the page. If the listing gives no more facts, write the shorter answer and say what the listing does not state.
