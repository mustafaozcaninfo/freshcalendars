import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import { POLICY_PAGES } from "./site";
import { isStaleDailyPuzzle } from "./stale-puzzle.mjs";

export type Article = CollectionEntry<"articles">;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Discover / Article rich results want large images; 1600px also covers 2x on 800px layouts. */
export const HERO_MIN_WIDTH = 1600;
/** Slugs that are section/policy routes under /news/. */
const RESERVED = new Set<string>(["page", "category", "author", "topic", "printables", "archive", "404", ...POLICY_PAGES]);

/**
 * Articles that may be rendered: no drafts in production builds and nothing
 * scheduled for later than `now` (scheduled.yml rebuilds and publishes once that time comes).
 * Dev server shows drafts so they can be reviewed.
 * NEWS_INCLUDE_FUTURE=1 also renders scheduled stories, so CI checks a story when it is pushed,
 * not when it comes due: a story that fails then holds back every story due with it. Such a build
 * is never published (astro.config.mjs marks it, cloudflare/deploy.sh refuses it).
 */
export const INCLUDE_FUTURE = process.env.NEWS_INCLUDE_FUTURE === "1";

/**
 * One instant for the whole build. A build takes several minutes and each page used to ask the
 * clock itself, so a story whose publishedAt fell inside the build was live for the pages drawn
 * late (the home page, the printables hub) and missing for the ones drawn early (its own page):
 * broken links, a red CI run and nothing published (Dec. 7, 2026, a 6:00 story in a 5:58-6:08 build).
 * Such a story now waits for the next build, which the scheduled-stories run starts within minutes.
 */
const BUILD_NOW = new Date();

/** `now` for a page: the build's instant in a production build, the clock in the dev server. */
export function buildNow(now: Date = new Date()): Date {
  return import.meta.env.DEV || now < BUILD_NOW ? now : BUILD_NOW;
}

export async function getPublishedArticles(at: Date = new Date()): Promise<Article[]> {
  const now = buildNow(at);
  const all = await checkedArticles();
  const showDrafts = import.meta.env.DEV || process.env.NEWS_INCLUDE_DRAFTS === "1";
  return all
    .filter((a) => (showDrafts || !a.data.draft) && (INCLUDE_FUTURE || a.data.publishedAt <= now))
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

let checkedOnce: Promise<Article[]> | undefined;

/**
 * Every article, validated. A build reads and checks them once: each page calls
 * getPublishedArticles several times (bar, rail, page), and resolving every reference of every
 * story on each call made the build grow with the square of the story count (about 40% of its
 * CPU at 525 stories). The dev server reads them fresh so edits show up.
 */
function checkedArticles(): Promise<Article[]> {
  if (import.meta.env.DEV) return readCheckedArticles();
  return (checkedOnce ??= readCheckedArticles());
}

async function readCheckedArticles(): Promise<Article[]> {
  const all = await getCollection("articles");
  for (const a of all) {
    if (!SLUG.test(a.id)) throw new Error(`article slug "${a.id}" must be lowercase kebab-case`);
    if (RESERVED.has(a.id)) throw new Error(`article slug "${a.id}" is reserved for a section page`);
    const w = a.data.hero.src.width;
    if (w < HERO_MIN_WIDTH) throw new Error(`article "${a.id}": hero is ${w}px wide, needs ${HERO_MIN_WIDTH}px`);
    // Astro does not check that references exist until they are resolved — do it for every build.
    const refs = [a.data.category, ...a.data.authors, ...a.data.related];
    for (const ref of refs) {
      if (!(await getEntry(ref))) {
        throw new Error(`article "${a.id}": unknown ${ref.collection} reference "${ref.id}"`);
      }
    }
    // Week-old daily puzzle pages leave the index (stale-puzzle.mjs); everything that reads
    // `noindex` (robots tag, sitemaps, feeds, related lists, ads) then treats them like a marked story.
    if (isStaleDailyPuzzle({ slug: a.id, category: a.data.category.id, publishedAt: a.data.publishedAt })) a.data.noindex = true;
  }
  return all;
}

/** Last meaningful change — drives dateModified, og:updated_time and sitemap lastmod. */
export function lastModified(a: Article): Date {
  return a.data.updatedAt ?? a.data.publishedAt;
}

export type Category = CollectionEntry<"categories">;
export type Author = CollectionEntry<"authors">;

export const categoryHref = (id: string) => `/news/category/${id}/`;
export const authorHref = (id: string) => `/news/author/${id}/`;

/** Categories in display order that have at least one published article (no thin, empty hubs). */
export async function getActiveCategories(articles: Article[]): Promise<Category[]> {
  const used = new Set(articles.map((a) => a.data.category.id));
  return (await getCollection("categories"))
    .filter((c) => used.has(c.id))
    .sort((a, b) => a.data.order - b.data.order);
}

export async function getCategoryNames(): Promise<Map<string, string>> {
  return new Map((await getCollection("categories")).map((c) => [c.id, c.data.name]));
}

/** Articles that belong in sitemaps and feeds (published and indexable). */
export async function getIndexableArticles(now: Date = new Date()): Promise<Article[]> {
  return (await getPublishedArticles(now)).filter((a) => !a.data.noindex);
}

export function newest(dates: Date[]): Date | undefined {
  return dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : undefined;
}
