// Stories a build left out only because their publishedAt had not come yet. The desk publishes a
// batch a few minutes apart (CVS hours at 6:00, Walgreens hours at 6:10) and the stories link each
// other, so a build that runs between the two times holds a link to a page that is not there yet.
// That link heals at the next scheduled build; failing CI for it kept every other story off the
// site on Dec. 1, 2026. A target due within LINK_GRACE_MS of the build is reported, not failed; a
// link to a story scheduled further ahead is still an error (readers would hit a 404 for hours).
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

export const LINK_GRACE_MS = 2 * 3_600_000;

/** True when a story with this frontmatter goes live after `builtAt` and within the grace window. */
export function dueSoon(markdown, builtAt, grace = LINK_GRACE_MS) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(markdown)?.[1] ?? "";
  if (/^draft:\s*true/m.test(fm)) return false;
  const at = Date.parse(/^publishedAt:\s*"?([^"\n]+)/m.exec(fm)?.[1] ?? "");
  return Number.isFinite(at) && at > builtAt && at - builtAt <= grace;
}

/** /news/<slug>/ paths of the stories due soon after the build in `dist` was made. */
export function scheduledSoon(articlesDir, builtAt) {
  const out = new Set();
  (function walk(dir) {
    for (const f of readdirSync(dir)) {
      const p = path.join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith(".md") && dueSoon(readFileSync(p, "utf8"), builtAt)) out.add(`/news/${f.slice(0, -3)}/`);
    }
  })(articlesDir);
  return out;
}

/** When the build in `dist` was written: the checks compare against this, not against the clock. */
export const builtAt = (dist) => (existsSync(path.join(dist, "index.html")) ? statSync(path.join(dist, "index.html")).mtimeMs : Date.now());

/**
 * Body links from a story to a story that goes live later than the linking page does. A pull
 * request build renders every future story, so such a link passes there and then breaks `main`
 * when the first page is due: on Dec. 5, 2026 the Dec. 6 puzzle page linked the Dec. 7 page, a day
 * ahead, and every push stayed off the site for three hours. `stories` is `[{ slug, markdown }]`;
 * the linking page counts as live at its own publishedAt or `now`, whichever is later.
 */
export function linksAhead(stories, now = Date.now(), grace = LINK_GRACE_MS) {
  const at = new Map();
  for (const { slug, markdown } of stories) {
    const fm = /^---\n([\s\S]*?)\n---/.exec(markdown)?.[1] ?? "";
    if (/^draft:\s*true/m.test(fm)) continue;
    const t = Date.parse(/^publishedAt:\s*"?([^"\n]+)/m.exec(fm)?.[1] ?? "");
    if (Number.isFinite(t)) at.set(slug, t);
  }
  const out = [];
  for (const { slug, markdown } of stories) {
    if (!at.has(slug)) continue;
    const live = Math.max(at.get(slug), now);
    const body = markdown.replace(/^---\n[\s\S]*?\n---/, "");
    const seen = new Set();
    for (const m of body.matchAll(/\]\((?:https:\/\/freshcalendars\.com)?\/news\/([a-z0-9-]+)\/?(?:#[^)]*)?\)/g)) {
      const to = m[1];
      if (seen.has(to) || !at.has(to)) continue;
      seen.add(to);
      if (at.get(to) - live > grace) out.push({ from: slug, to, hours: Math.round((at.get(to) - live) / 3_600_000) });
    }
  }
  return out;
}
