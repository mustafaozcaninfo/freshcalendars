# From position 8 to top 5: what the evidence supports (checked Dec. 28, 2026)

No source gives a recipe for moving from 8 to 5. What follows is what the engines say they reward, plus limited data.

## 1. What position 6-10 means

- Search Console position is the **topmost** position of your link, averaged over queries ([GSC help](https://support.google.com/webmasters/answer/7042828)). "8" is a blend, not one rank. Judge query by query, by country and device.
- **Position 1 with no clicks** can happen because every link in an AI Overview gets the Overview's one position, and links in a knowledge panel share the panel's position ([same page](https://support.google.com/webmasters/answer/7042828)). An impression means seen "or potentially seen". The answer may also already be on the results page (hours, scores). Google's local results for business searches rest on relevance, distance and popularity of Business Profiles, which a news page cannot be ([local ranking](https://support.google.com/business/answer/7091)).
- AI Overviews: [Ahrefs](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/) (300,000 informational keywords, Dec. 2025; correlation) found position-1 click-through rate (CTR) 58% lower than expected; raw CTR on those queries was 1.6%. [Pew](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) (900 US adults, March 2025): a result was clicked in 8% of visits with an AI summary against 15% without.
- [Backlinko](https://backlinko.com/google-ctr-stats) (4 million results, older data, updated 2025): #1 gets 27.6% CTR; positions 8-10 are about the same. Gains come from reaching the upper half, not from 10 to 9.
- New sites: I found no official Google statement of a trust delay. [Ahrefs](https://ahrefs.com/blog/how-long-does-it-take-to-rank-in-google-and-how-old-are-top-ranking-pages/): only 1.74% of new pages reached the top 10 within a year (URLs first seen Sept. 2023). Google's rater guidelines say a small site with little reputation information is "not indicative of high or low quality" (§3.3.5, [PDF](https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf)).

## 2. Levers, by evidence and control

| # | Lever | Evidence | Control |
|---|---|---|---|
|1|Original value per page|Strong (official)|High|
|2|Fresh, correct facts on time-sensitive queries|Strong|High|
|3|Fewer, stronger pages; no overlap|Strong|High|
|4|Titles and snippets (CTR)|Strong for display, weak for rank|High|
|5|Internal links, descriptive anchors|Official|High|
|6|Reputation: links, mentions, loyal readers|Official, size unknown|Low-medium|
|7|Site-wide quality|Official|Medium, slow|
|8|Page experience|Official, limited|High|

1. **Original value.** "Original content systems" favor the original source over pages citing it ([ranking systems](https://developers.google.com/search/docs/appearance/ranking-systems-guide)). Google asks whether you are "mainly summarizing what others have to say without adding much value" ([helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)). *Apply:* each story carries something no official page has, such as a cross-chain or year-over-year comparison, or a computed table. A PDF of the same facts is convenience, not new information (my judgment).
2. **Freshness.** Freshness systems show newer content where the query expects it ([ranking systems](https://developers.google.com/search/docs/appearance/ranking-systems-guide)). Raters are told outdated pages for recent-information queries "should receive low ratings". *Apply:* publish when demand starts, fix facts when they change, keep one visible date matching `datePublished`/`dateModified`, and never bump dates without real change ([dates](https://developers.google.com/search/docs/appearance/publication-dates)).
3. **Consolidate.** Google clusters near-identical pages and picks one canonical ([canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization)); site diversity generally limits a site to two listings. *Apply:* one URL per chain or event, updated for each date, instead of competing pages.
4. **Titles and snippets.** Use distinct, concise titles with no boilerplate; Google may rewrite them from headings, `og:title` or anchors ([title links](https://developers.google.com/search/docs/appearance/title-link)). Snippets come mainly from page text ([snippets](https://developers.google.com/search/docs/appearance/snippet)). *Apply:* answer first in the text, then give the reason to click (full list, exceptions, printable). Do not mass-retitle: Google advises against changing content already performing well ([core updates](https://developers.google.com/search/docs/appearance/core-updates)), and this repo's `docs/desk/search-log.md` measured losses after retitles.
5. **Internal links.** Google uses links to judge relevance and find pages; anchors should be descriptive ([links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)). *Apply:* from hubs and already-visited pages, link the story you want to lift, with the query in the anchor.
6. **Reputation and loyal readers.** PageRank/link analysis remains a ranking system. *Apply:* publish a few citable datasets a quarter and tell the people who would cite them. Readers who add you as a **favorite** (formerly "preferred source") are more likely to see you in Top Stories and AI features ([favorites](https://developers.google.com/search/docs/appearance/favorites)). The site has a button, but `PreferredSource.astro` still says "preferred source"; Google asks sites to move to "Add to favorites" wording.
7. **Site-wide quality.** Core-update recovery can take several months; deleting is a last resort but helps if sections were made for search first ([core updates](https://developers.google.com/search/docs/appearance/core-updates)). *Apply:* review zero-value templates and improve, merge or noindex them.
8. **Page experience.** Core Web Vitals, HTTPS, mobile, restrained ads ([page experience](https://developers.google.com/search/docs/appearance/page-experience)). Keep it clean; do not expect it to add three positions.

Low value here: `Article` markup helps Google understand titles, dates and images but is not a documented rank boost ([Article](https://developers.google.com/search/docs/appearance/structured-data/article)). E-E-A-T "isn't a specific ranking factor", though trust matters most. The Reviews system applies to reviews, not to hours or schedule stories.

## 3. Penalty risks at 40 stories a day

No page count is banned; the test is value and purpose ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies)).

- **Scaled content abuse:** "many pages are generated for the primary purpose of manipulating search rankings and not helping users... no matter how it's created". Examples include AI-generated pages "without adding value" and stitching content from other pages.
- **Doorway abuse:** "pages... created to rank for specific, similar search queries", including "substantially similar pages that are closer to search results than a clearly defined, browseable hierarchy" and region- or city-targeted pages that funnel users to one page.
- Helpful-content warning sign: "using extensive automation to produce content on many topics".
- Rater guidelines §4.6.5: abundant content "with little effort or originality with no editing or manual curation" often defines spam sites.
- **Site reputation abuse** concerns third-party pages exploiting a host's signals ([2024 post](https://developers.google.com/search/blog/2024/11/site-reputation-abuse)). Do not host partner or coupon content that way.

Practical gate (my recommendation): a per-chain or per-district page ships only if it has its own verified facts, its own demand, and something useful beyond swapped names. Otherwise it is a row in a hub table. At 40 a day, sample each week for near-duplicates and pages with no impressions; cut volume before quality.

## 4. Top Stories, Google News, Discover

**News / Top Stories.** No application: eligibility is automatic for publishers who meet the content policies ([Publisher Center](https://support.google.com/news/publisher-center/answer/9607025)). Required transparency: clear dates and bylines, information about authors, publication and company, and contacts; no misleading preview content ([policies](https://support.google.com/news/publisher-center/answer/6204050)). News ranking uses relevance, prominence, authoritativeness, freshness, usability, location and language ([ranking](https://support.google.com/news/publisher-center/answer/9606702)). A news sitemap lists only the last two days, up to 1,000 `news:news` tags ([sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap)); the repo has one.

**Discover** ([doc](https://developers.google.com/search/docs/appearance/google-discover)): indexed and policy-compliant is enough to be eligible. Recommended: images at least 1200 px wide, over 300,000 pixels, 16:9; `max-image-preview:large` (already set); no clickbait; timely or unique content. It also says to avoid "text-heavy images" in `og:image`/schema: check the hero overlays. Traffic is unpredictable.

## 5. Bing (and so DuckDuckGo and Yahoo, which draw heavily on it)

Microsoft's [How Bing delivers search results](https://support.microsoft.com/en-us/bing/how-bing-delivers-search-results) names:

- **Relevance:** intent match, including terms on the page and in link phrases.
- **Quality and credibility:** clarity, presentation, authority (first-hand or attributed, transparent ownership).
- **User engagement,** stated openly: clicks, time on results, quick returns, reformulated queries.
- **Freshness:** "Generally, Bing prefers fresh content."
- **Location and language,** and **page load time**.

Why a young site may rank better there (**inference, not a Microsoft statement**): exact query wording, on-page tables, freshness and direct answers fit these factors; competitors may optimize less for Bing.

[IndexNow](https://www.indexnow.org/faq) notifies Bing and others of added, changed or deleted URLs; it speeds discovery and does not promise rank. The repo already pings it (`cloudflare/index-ping.mjs`). Check in Bing Webmaster Tools that submissions are indexed.

The Bing Webmaster Guidelines [page](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a) needs JavaScript and I could not read its text, so nothing here quotes it.

## What to do, in order

1. Export queries with average position 4-12; search them and label each: AI Overview, local pack or panel, or plain links. Drop effort on answer-on-page queries.
2. On the best 20 plain-link pages, add unique information and inbound links. Leave titles alone unless testing against untouched control pages.
3. Merge overlapping pages and apply the per-page gate.
4. Ship favorites wording; check `og:image` text.
5. Track 28-day windows against controls, noting core updates and holiday demand swings.
