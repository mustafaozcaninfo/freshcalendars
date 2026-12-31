---
name: news-seo
description: The Fresh Calendars SEO playbook (SEO-HARITASI-TAM.md) as decisions a /news/ writer makes before and while writing - topic and intent, new story vs update vs section, cannibalization with /when-is/ pages, page anatomy, information gain, Discover and AI Overviews, linking and velocity. Use when choosing a story angle, planning a batch of stories, writing or reviewing a headline, lede or structure, or asking why a story does not rank.
---

# Ranking /news/ stories

The audit (`pnpm news:seo-audit`, `scripts/news-seo-audit.mjs`) already blocks the mechanical rules: banned words, em dashes, abbreviations, schema, H1, sitemaps, thin pages, clickbait, PDF metadata and repeated heroes. This skill covers the calls the audit cannot make. Sources are `(§NN l.LINE)` in `SEO-HARITASI-TAM.md`; `docs/NEWS-SEO-COMPLIANCE.md` maps every rule to its check.

## 1. Before writing: is this a page?

Run every candidate query through this tree (§04 l.1056-1084):

1. **Do we already have it?** `grep -ril "<keyword>" apps/news/src/content/articles` and check the calendar site's `/when-is/<holiday>/`. Search the query (WebSearch): if three or more of the top ten results would also answer one of our pages, it is the same intent. **Update that page** (§04 l.1060-1064).
2. **Different intent, and it is the core of a story?** New story.
3. **A sub-question with its own facts?** A section (H2) in the story that owns the topic.
4. **One sentence answers it?** One sentence plus an internal link to the page that owns it.

**Modifier variants are not new pages.** "Is the post office open on Veterans Day in Texas" and the same query for Ohio share one intent; a copy per state, city or store where only the name changes is a doorway page. Put the variants in a table in one story. A variant earns its own story only when it has different official facts (its own closures, rules or schedule from its own source).

**Cannibalization (§04 l.1195, l.1212).** The date answer ("when is Thanksgiving 2026") belongs to `/when-is/`. A story takes another intent (what is open, why this date, travel days, deals, hours, how to watch) and links to the when-is page.

**Stay in our source context (§04 l.947, l.1010-1015).** Calendars and dates, holidays, school calendars, election dates and deadlines, sky events, time changes, retail dates, daily puzzles. Since the February 2026 Discover core update, Google judges expertise topic by topic; a story far from these does not show (audit `04-TOPIC-FOCUS`).

**Pick the angle that deserves to rank (§04 l.925, l.1036).** Ask what we add that the top results lack. One of these, at least:
- a full date or time table computed from the official source (by state, by time zone, by wave),
- a printable a reader keeps,
- a side-by-side of official sources, or a fact others missed on the official page (the NYC Marathon's first course change in 15 years; a fee-free day three days away that the brief did not mention),
- a countdown or computed weekday answer.
A page that only restates one official page has no information gain and is the first thing a core update replaces (§02 l.464, l.589).

**Where Google's clicks are (Search Console, Nov. 11 to Dec. 8, 2026).** A printable file as the landing page earns 2.28% against 0.92% for a story, and queries with "pdf" or "schedule" earn 3.7% to 6.2%. So when the subject is a schedule, a fixture list, a priced menu, a deal calendar or a rate chart, the printable is the angle: name its file and title in the searcher's words ("<topic> <year> pdf") and name the free PDF in the description. The numbers, the page types that win and the ones that do not are in `docs/DESK.md`, "Where Google's clicks are".

**Not announced yet is not a story (owner, Nov. 8, 2026).** When the facts the query asks for (the date, the time, the channel, the price) are mostly "not yet announced", do not publish a page of last year's values and empty rows: put the item in the queue with a recheck date, or answer it as one section of a story that has facts. An editor review found two such stories (a turkey pardon page whose week table was all "not announced", a fight page without a start time); they rank for nothing and teach Google the section is thin.

## 2. Timing

- **Publish before the searches peak**, not on the day: a race, holiday or deadline story 5 to 10 days ahead, a sky event a week ahead. Our Google News sitemap lists a story only for 48 hours after `publishedAt` (`09-NEWS-SITEMAP`), so that window should fall while people are searching.
- **Tomorrow's story, not today's** (owner's decision, Dec. 31, 2026; `docs/DESK.md` "Near-term lane", item 16). A new page published on the day of its event misses most of that day's searches. Write today what is searched tomorrow, then what is two, three and seven days out; for today's event, put the answer on the page that already ranks and lead its headline with the query.
- **Update rather than duplicate (§03 l.880).** Same intent next week or next year: edit the existing story and set `updatedAt` to now (ET). Updates and error fixes are silent: no "Last updated" callout and no new `corrections` entry; the page's Updated time is the signal (corrections policy, revised 2026-10-30). Correction notes already published stay. A page with click history ranks better than a new copy of it.
- **Plan the update when you publish.** If an official figure is still pending (AAA forecast, closure times), say so in the story and list the recheck date in the commit message.
- **Velocity (§03 l.758, l.834).** No fixed weekly cap since 2026-10-25 (owner's decision); `03-VELOCITY` only warns above 150 stories in 7 days. Publish only as many as the editors can check. **Stop rule:** if the indexed share or new queries fall two weeks in a row, publish fewer new stories and update existing ones until they recover.

## 3. Page anatomy

- **First sentence answers the query (§08 l.2329)** with the date, time, number or rule, the entity and the official source by name. The next sentences give the main condition or exception (which states, which offices, which time zone) and what the rest of the story covers. Context comes after.
- **Centerpiece unbroken (§01 l.202-206, l.314):** H1, lede, byline, hero and key points sit together; nothing splits them.
- **Headline = `<title>` = `og:title`.** From Nov. 9, 2026 the H1 is the search title too: no `seoTitle` (`13-TITLE-IS-H1`). Google builds its title link from the `<title>`, the H1 and `og:title`; one text for all three leaves it nothing to rewrite. Most newsrooms work this way (63% of 105 stories from 21 news sites, Nov. 8, 2026). Our old 60-character `seoTitle` cut the fact that wins the click ("Miami-Dade School Calendar 2026-27: Breaks" for an H1 that named the dates). The headline formula:
  1. **Query first, in the searcher's words.** Take the top query from Search Console or the news-researcher brief and put it at the start, in the form people type: "WCPSS Calendar 2026-27" (searchers type the abbreviation; the H1 is not prose, so an abbreviation that is the query may stand alone there), "Thanksgiving 2026", "Printable NFL Schedule 2026-2027". Year in the form the query uses.
  2. **One fact after the colon, the one that earns the click.** A date, a time, a count, or what only we give: "Winter Break Dec. 21-Jan. 1, Last Day June 8", "Dec. 21 at 3:50 p.m. ET", "All 272 Games, Free PDFs". One or two items, never a list of four.
  3. **40 to 70 characters** (`13-TITLE-IS-H1` fails above 70). Google shows about 55-65 characters on a phone; what goes past 70 is never read. The rest goes in the description.
  4. **This page only.** If the headline would still be true with another city, team or year swapped in, the fact is missing: "X Calendar 2026-27: Breaks" on twenty district pages is the boilerplate Google rewrites. Each page names its own dates.
  5. **No site name, no hype, no withheld answer.** Discover demotes "You won't believe" and headlines that hide the date.
  Before and after: "Wake County Public Schools Calendar 2026-27: Winter Break Dec. 21-Jan. 1, Spring Break Mar. 29-Apr. 2" (101) → "WCPSS Calendar 2026-27: Winter Break Dec. 21-Jan. 1, Last Day June 8" (69). "Thanksgiving 2026 Is Thursday, Nov. 26: Why the Date Moves, Dates to 2035, Game and Parade Times" (96) → "Thanksgiving 2026 Is Thursday, Nov. 26: Parade and Game Times" (61). "Winter Solstice 2026: Shortest Day Is Dec. 21 at 3:50 p.m. ET, With Sunset Times for 8 U.S. Cities" (98) → "Winter Solstice 2026: Dec. 21 at 3:50 p.m. ET, Sunset by City" (62).
- **`description` is the snippet and the lede (120-155 characters, `13-DESC-SNIPPET`).** Search Console shows what wins: pages whose description promises something past the bare answer earn clicks at position 7 ("Lyft's VOTE26 code takes 50% off one ride…", 8.5%; "full dates by team", 4.5%; "a team finder and free printable PDFs", 4.2%), while descriptions that hand over every date and spend a third of their length on spelled-out names earn nothing ("Wake County Public School System (WCPSS)… ends June 8": 0.05% at position 6). The formula:
  1. **Sentence one: the query words and the key fact**, so Google bolds the match and the reader trusts the page: "Thanksgiving 2026 is Thursday, Nov. 26."
  2. **Sentence two: what only this page has**, the reason to click instead of reading Google's box: the printable, the table by state or city, every game time, dates through 2035, the one fact others missed. Name it concretely ("a printable 10x10 grid", "sunset times for 8 cities"), never "and more".
  3. **No characters on abbreviations every reader knows.** Write ET, NFL, EDT, UK alone (the `COMMON` list in `scripts/lib/abbrev.mjs`); "Eastern Time (ET)" in a description fails. Name an agency without its acronym ("per the U.S. Naval Observatory") and expand the acronym in the body where it is first used; spell out an abbreviation in the description only when the searcher types it ("Wake County Public School System (WCPSS)").
  4. **At most 155 characters**, so the snippet ends on your words, not "…". Do not repeat the headline's wording past the query.
- **H2s are the questions readers type (§04 l.1100, §08 l.2336):** "Where to watch in person", "What the waiver does and does not cover". Short, with the entity or attribute in them. A heading that three other stories already use word for word ("How we keep this accurate", "Key dates", "Print your checklist", "Plan the week") fails `13-H2-REUSE`; write "Christmas market dates to mark in Toronto" instead. Dated series (NBA games today) may share their headings.
- **Match the form to the content (§08 l.2494-2522):** dates, times and prices go in tables, steps in a numbered list, items without order in a bulleted list; what and why go in prose. If the search results show tables, give a better table.
- **Every number has a source, a year and a scope.** Official source first; when none is reachable, the fact goes in only if a search finds it in two or more independent reputable sources that agree (both listed in `sources:` with their dates and named in the text). Write the fact with what it applies to: "USPS post offices close on Nov. 11, per the USPS holiday schedule" rather than "mail is closed". Last year's figure is labeled as last year's, never presented as this year's.
- **The verb carries the source's certainty (§08 l.2329).** "Closes", "is", "requires" only when the official source states it; "is scheduled to", "plans to", "has not announced" when that is what it says. Do not hedge a confirmed fact, and do not firm up a plan into a fact. Pick the exact relation: "observes" a holiday is not "closes for" it, "is eligible" is not "will receive".
- **Bridges, not link dumps (§04 l.959):** link a calendar page or related story in the sentence where the reader needs it.
- **Word economy (§08 l.2320):** every paragraph adds a fact. Long but useful is fine; padding to look complete is not. Floor: 300 words (`01-THIN`).

## 4. Writing that reads as human work

The audit catches the banned list, em dashes, "not X but Y", wrap-up endings and low burstiness; `pnpm news:abbrev` runs the same rules on your story in a second, before the push. From Nov. 9, 2026 a new story also fails on (`scripts/lib/writing-rules.mjs`, audit `02-WRITING-NEW`):
- documented AI tells and press-release words: additionally, notably, boasts, nestled, multifaceted, garner, indelible, rich history, testament to, serves as, stands as, plays a vital role, bursting with, mouth-watering, must-have, must-see, perfect for, irresistible, indulgent, delectable (quote a company's wording as a quote, never as our description),
- the page talking about itself more than twice ("This story", "This page", "The table below"): state the fact; the reader sees the table,
- an FAQ answer that repeats the description: each FAQ answers something the lede does not.

And it is warned (shown in the audit, fix when you touch the story) on: "our count / our reading / our calculation" more than four times (say once how a number was computed), "Mark ... on the printable calendar" more than once, "stated" or "pointed out" (AP style: "said"), and "currently", "right now", "soon", "recently", "this week" without a date. A sentence used word for word in five or more stories is reported too (`02-CROSS-STORY`).

Also avoid (§02 l.605-612):
- every section ending in a three-item list, or every paragraph of the same length,
- the same hook in unrelated stories: the clock change ("U.S. clocks fall back Nov. 1") goes in the description or summary only when the story is about it (Time Change category or the headline says so); elsewhere it is one body sentence where it changes a time (`13-CLOCK-HOOK`),
- a description or first summary bullet that copies another story's opening; start from this story's own fact,
- a closing summary of what was just said,
- opinion in factual prose (`08-NO-OPINION`); opinions only as attributed quotes, and election stories stay nonpartisan,
- unsourced superlatives, invented people, quotes, counts or reviewers (§02 l.469, §07 l.2148),
- a trend claim the table next to it does not support: before writing "falls as", "rises every year", "the earliest since", check every row of the table you computed (an editor found "the per-person amount falls as the household grows" above a table where six people get more per person than five).
Vary sentence length on purpose; the audit only enforces a floor.

## 5. AI Overviews and Discover

- **Cited answers get quoted (§05 l.1548):** name the source in the sentence, include the exact number, and keep the answer in the first lines. Studies show citations, quotations and statistics raise visibility in AI answers; keyword repetition does not.
- **Utility is the click AI cannot take (§05 l.1244):** the printable, the full table, the countdown. Point to them early in the story.
- **Discover image:** a unique hero, no text-heavy poster (see the `news-visuals` skill). A repeated picture across stories is a repeated page to the feed.
- **US readers:** U.S. dates and Eastern Time (ET) with other zones where it matters; U.S. sources first.

## 6. Links and entity

- At least two calendar pages (`internalLinks`) and up to three related stories (`related`); every story reachable from /news/ (`04-OUTER-CORE`, `04-NO-ORPHANS`).
- **Link back from existing stories.** A new story is added to the `related` list or the body of 1-2 existing stories on the same topic (replace the weakest pick if a list already has three). Only when the topics really match: a Black Friday story links from the Cyber Monday story, not from a meteor shower. `13-INBOUND` fails a new story no other story links to; the automatic similarity picks do not count.
- Anchor text says what the target is ("November 2026 printable calendar"), never a bare keyword string (§06 l.1622, l.1719).
- Outbound links go to the official source. Commercial links carry `rel="sponsored"` and a disclosure (`06-SPONSORED`).
- One organization entity, byline `news-desk` unless a real named editor signs; no `sameAs` we do not own (§07 l.2159).
- Off-site tactics in the playbook (micro-sites, Reddit networks, external link campaigns) are not writer work and several break Google's policies (§06 l.1683-1706, §07 l.2181-2192).

## 7. Red lines (§00 l.100-108)

No deceptive pages or redirects, no fake accounts or networks, no unprovable superiority claims, no "free" promise that is not fully true, no thin pages written to look short, no hiding sources or credits.

## 8. Self-check before commit

- [ ] The query is not already owned by another story or a `/when-is/` page.
- [ ] The story adds at least one thing the top results lack (and it is in the first screen).
- [ ] First sentence: date or number, entity, official source.
- [ ] Every figure has its source, year and scope; verbs match what the source confirms; pending figures say "not yet announced" with last year's value labeled.
- [ ] H2s are reader questions; structured facts are in tables.
- [ ] Hero is unique and printable is built from the story's facts (`news-visuals`).
- [ ] Two calendar links, up to three related stories, linked in context; 1-2 existing stories on the same topic now link to this one.
- [ ] Headline is the `<title>` (no `seoTitle`): query first in the searcher's words, one fact, 40-70 characters, true of this page only; description 120-155 characters, key fact plus what only this page has; no H2 or opening copied from other stories; no clock-change hook outside a time-change story.
- [ ] `pnpm news:check && pnpm test` pass.
