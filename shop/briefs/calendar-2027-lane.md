# 2027 calendar load (Dec. 11 to 12, 2026): one lane of a parallel run

The owner's order of Dec. 11: build the shop's answer to "2027 calendar" and "January 2027 calendar" now, with as many products as pass. You run one lane and nothing else. Read `shop/ROUTINES.md` ("The main rule", "Rules for every routine", Routine 2 or 3 as your lane names, and **"What ChatGPT lands on"**), then `shop/briefs/push-lane.md`: everything there applies ("For every lane" and "Product lanes"), with these changes.

- Batch folders are `.cache/shop/batches/2026-12-11-<lane>-<n>/`; your queue is `shop/data/push/<lane>.json`, your log `shop/reports/push/<lane>.md`.
- Four lanes and the scheduled products routine (21:07 UTC) share the shop API. One call at a time, through the tools.
- **Cells are named for a requirement a buyer types** (a size, a grid, a span of months, a format, a calendar system), never for a picture theme. At the hand read of the picks keep any picture theme that meets the cell's requirement, and drop what does not state the requirement in its listing.
- **Titles follow the rule of "What ChatGPT lands on":** the year first ("2027 Wall Calendar, ..."), then the format, then two or three requirement words the listing states (size in inches, grid or block size, months covered with the first and last month, binding, paper weight, holidays listed), the brand last or left out. Say this to every writer and reviewer in their task. A 16-month or 18-month calendar names its first and last month.
- The dates of a calendar come from its listing only. Nothing that covers 2026 only.
- A top-up cell (it has a `cid`) stops at its `want` live products in the category; it has no category to create and no category top to write unless the category has none.
- New categories take `parent_id` 18. Rule 7 of push-lane.md stands with this shape only: a requirement plus "2027 calendar" (not a theme), after a supply look.
- Stop starting new work at 02:30 UTC.
