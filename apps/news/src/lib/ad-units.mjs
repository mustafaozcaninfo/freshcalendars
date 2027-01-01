import { isStaleDailyPuzzle } from "./stale-puzzle.mjs";
/**
 * Fresh_News AdSense units, in plain JS so astro.config.mjs (the in-article rehype plugin) and
 * src/lib/ads.ts share one copy. The publisher ID matches ADSENSE_CLIENT in site-chrome.
 */
export const NEWS_AD_CLIENT = "ca-pub-2597035827677267";
export const NEWS_AD_UNITS = {
  1: "1955017321", // Fresh_News_1: in-article, under the first table (wide screens) or before the third section · home after "Coming up"
  2: "2717259646", // Fresh_News_2: listings mid-list
  3: "3950625273", // Fresh_News_3: wide-screen article sidebar · home mid-sections · printables mid-page
  4: "1404177977", // Fresh_News_4: home, lower sections
  5: "7542210911", // Fresh_News_5: end of home and listing pages
  6: "8981385284", // Fresh_News_Top: top of every page, under the breadcrumb
  7: "2999236762", // Fresh_News_Banner: above the headline until Jan. 1, 2027 (36% viewable); not in use
  // Square under the story headline (owner's decision, 2026-12-16). It reuses the Fresh_News_3 unit,
  // which already serves a fixed 300x250; give it its own unit in AdSense to report it separately.
  8: "3950625273",
};
export const ADS_ENABLED = process.env.NEWS_ADS !== "0";

/** Stories with this many H2 sections or more get two sidebar rail segments (ArticleAside). */
export const LONG_STORY_H2 = 7;

/**
 * In-article placement. One unit per story at any width: two lower ones (Fresh_News_2 and 4) and the
 * second in-article unit (Fresh_News_5) were seen by 24-37% of readers and went on Jan. 1, 2027.
 * Below-the-fold units are requested this far ahead of the viewport (see ADS_LOADER_JS).
 */
export const NEWS_AD_RULES = {
  minSections: 4, // stories with fewer H2 sections get no in-article unit
  wordsAfter: 100, // story words left after the last in-article unit
  lazyMargin: "200%", // request a unit when it is two screens from view
};

/** An H2 that opens a spoiler section ("Monday's answers ... (spoilers)"). */
const SPOILER_H2 = /\bspoilers?\b/i;

/**
 * Rehype plugin: the in-article unit. It goes before the third H2 (the lede, hero, key points and
 * the first two sections stay unbroken); on wide screens, when the story has a table above that
 * point, right under the table instead (two elements, one shown per width; the loader never
 * requests the hidden one). Never inside a spoiler section, so an ad never sits between puzzle
 * answers (one right before the spoiler heading is fine: a pause before the answers).
 */
export function rehypeMidArticleAd() {
  return (tree, file) => {
    // Stories only: policy pages in src/content/policies stay ad-free.
    if (!ADS_ENABLED || !/[\\/]content[\\/]articles[\\/]/.test(file?.path ?? file?.history?.[0] ?? "")) return;
    const fm = file.data?.astro?.frontmatter;
    // A story kept out of the index carries no ads (01-ADS-CENTER): marked noindex, or a stale daily puzzle page.
    const storyPath = file?.path ?? file?.history?.[0] ?? "";
    if (fm?.noindex || isStaleDailyPuzzle({ slug: storyPath.split(/[\\/]/).pop().replace(/\.md$/, ""), category: fm?.category, publishedAt: fm?.publishedAt })) return;
    const kids = tree.children;
    const h2 = kids.map((n, i) => (n.type === "element" && n.tagName === "h2" ? i : -1)).filter((i) => i >= 0);
    if (h2.length < NEWS_AD_RULES.minSections) return;
    // Running word count before each top-level node.
    const at = [0];
    kids.forEach((n, i) => { at[i + 1] = at[i] + words(n); });
    const total = at[kids.length];
    const spoiler = h2.map((i) => SPOILER_H2.test(text(kids[i])));
    let pick = -1;
    for (let k = 2; k < h2.length && pick < 0; k++) {
      if (spoiler[k - 1]) continue; // the ad would follow answers inside a spoiler section
      if (clickable(near(kids, h2[k], -1)) || clickable(near(kids, h2[k], 1))) continue; // printable or tool next to it
      if (total - at[h2[k]] < NEWS_AD_RULES.wordsAfter) break;
      pick = h2[k];
    }
    // Wide screens: right under the story's first table, where readers stop (Clarity: the table holds
    // them longest). Phones keep the place before the third section, two screens further down, so the
    // unit never meets "Read next". Election tables are ballots and results, puzzle tables are answers.
    const table = /^(elections|puzzles)$/.test(fm?.category ?? "") ? -1 : kids.findIndex(isTable);
    const underTable = pick > 0 && table >= 0 && table < pick && near(kids, table, 1) !== kids[pick]
      && !clickable(near(kids, table, 1)) && !clickable(kids[table]);
    // Insert from the bottom so the earlier index stays valid.
    if (pick > 0) kids.splice(pick, 0, midAd(NEWS_AD_UNITS[1], underTable ? "ad-slot--phone" : ""));
    if (underTable) kids.splice(table + 1, 0, midAd(NEWS_AD_UNITS[1], "ad-slot--desk"));
  };
}

/** A Markdown table, alone or in its scroll box (table-scroll.mjs runs first). */
function isTable(n) {
  return n.type === "element" && (n.tagName === "table" || [].concat(n.properties?.className ?? []).includes("table-scroll"));
}

/** The nearest non-blank node before (dir -1) or after the heading at index i (dir 1, skipping it). */
function near(kids, i, dir) {
  for (let j = i + dir; j >= 0 && j < kids.length; j += dir) if (kids[j].type !== "text" || kids[j].value.trim()) return kids[j];
  return null;
}

/** Download links, printable thumbnails and story tools: an ad beside them invites accidental
 * clicks and reads as one more download (Google ad placement policy). */
function clickable(n) {
  if (!n) return false;
  if (n.type === "raw") return /class="(tpl|tool-box)|<form|<button|\.pdf"/.test(n.value);
  if (n.type !== "element") return false;
  const cls = [].concat(n.properties?.className ?? []);
  if (/^(form|button)$/.test(n.tagName) || cls.includes("tpl") || cls.includes("tool-box")) return true;
  if (/\.pdf$|\/downloads\//.test(String(n.properties?.href ?? ""))) return true;
  return (n.children ?? []).some(clickable);
}

function text(n) {
  if (n.type === "text") return n.value;
  if (n.type === "raw") return n.value.replace(/<[^>]*>/g, " ");
  return (n.children ?? []).map(text).join(" ");
}

function words(n) {
  return (text(n).match(/\S+/g) ?? []).length;
}

function midAd(slot, width) {
  return {
    type: "element",
    tagName: "aside",
    properties: { className: ["ad-slot", "ad-slot--wide", "ad-slot--mid", ...(width ? [width] : [])], ariaLabel: "Advertisement" },
    children: [{
      type: "element",
      tagName: "ins",
      properties: {
        className: ["adsbygoogle"],
        style: "display:block",
        dataAdClient: NEWS_AD_CLIENT,
        dataAdSlot: slot,
        dataAdFormat: "auto",
        dataFullWidthResponsive: "true",
      },
      children: [],
    }],
  };
}
