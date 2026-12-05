# Category pages: an answer, a picker table and three questions at the top

A category page of the shop lists products. AI assistants and shoppers read its top text, so the top must answer "which one should I get" before the grid. For each category `<slug>` in .cache/shop/<batch>/ you get `<slug>.facts.json`: the category title, its current top text (`content_top_now`, HTML, stays on the page below your block), how many products it holds, and 14 in-stock products with `listing_title` and `features` (the retailer's bullets).

Write `<slug>.out.json`:

```json
{"answer": "60 to 100 words, plain text",
 "rows": [{"need": "a need in the shopper's words", "id": 1234, "why": "one concrete fact from that product's listing"}],
 "questions": [{"q": "A question a shopper types, with the subject in it?", "a": "40 to 80 words, plain text"}]}
```

- `answer`: what to check when choosing in this category and which kind suits whom, with two or three of the products named by their `name` and the listed fact that decides each. It must not repeat a sentence of `content_top_now`.
- `rows`: five or six, each a different product from the facts file and a different need ("the largest screen", "15-minute slots", "runs on batteries", "starts in any month"). `why` is a short sentence with a number or a named feature that appears in that product's `listing_title` or `features`, attributed ("The listing states ...", "The maker lists ...").
- `questions`: exactly three, different from each other, each about this kind of product ("How many alarms does a day clock need?", "Do digital wall calendars need a subscription?"), answered from what the 14 listings state (say "of the 14 listings read here" when you count), naming products where it helps.

Rules: facts only from the facts file; every number you write must appear in the listing of the product you attach it to. Never guess. No prices and no dollar amounts. We do not test products: never "we tested", "hands-on", "in our tests". No health, sleep, focus, productivity, habit, faith or money outcomes; no conditions such as ADHD or dementia. No hype words (perfect, ultimate, must-have, amazing, premium unless quoted, seamless, robust, elevate, game-changer, best-in-class). No em dashes, no exclamation marks, no "not X but Y". US English, inches first. Plain text only, no HTML.

Check: `python3 .cache/shop/<batch>/check.py <slug> [<slug> ...]` and fix every FAIL. Do not call any API, do not edit any file except your own `.out.json` files. Reply with only the check result per slug.
