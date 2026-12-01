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
