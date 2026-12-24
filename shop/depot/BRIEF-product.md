# Writing product pages for the depot

Follow `shop/briefs/product-page.md` and the additions in `shop/briefs/batch-task.md` exactly, with these changes, because the page is stored and goes live on a later day:

- Each input object carries `asin` instead of `id`. Write `"asin"` in your output object, never an id.
- Input and output paths are given to you. Check with `python3 shop/tools/depot.py pcheck <output file>` (not `batch.py precheck`) and fix every FAIL.
- Say nothing about price, stock, sales rank, ratings or "new".
- `category` says where the product goes. A product without the fact its category is named for is rejected: `{"asin": "...", "reject": "reason"}`. So is a near-copy of an earlier product in your file, one dated for a past year, one sold on a health, sleep, stress, focus or faith promise, and one whose listing gives fewer than three concrete facts.
- Two pages of your file must not open the same way or ask the same questions.
- The title starts with the kind, or with the year and the kind for a dated product, and carries the measured fact a shopper filters on.

Do not call the shop API, Amazon or the web, and do not touch git.
