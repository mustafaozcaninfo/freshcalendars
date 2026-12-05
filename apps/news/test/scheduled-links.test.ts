import assert from "node:assert/strict";
import { it } from "node:test";
import { dueSoon, linksAhead, LINK_GRACE_MS } from "../../../scripts/lib/scheduled-links.mjs";

const built = Date.parse("2026-12-01T11:01:00Z");
const story = (publishedAt: string, extra = "") => `---\ntitle: "x"\npublishedAt: "${publishedAt}"\n${extra}---\nbody`;

it("a story due minutes after the build is due soon", () => {
  assert.equal(dueSoon(story("2026-12-01T06:10:00-05:00"), built), true);
});

it("a live story, a draft and a story scheduled beyond the grace window are not", () => {
  assert.equal(dueSoon(story("2026-12-01T06:00:00-05:00"), built), false);
  assert.equal(dueSoon(story("2026-12-01T06:10:00-05:00", "draft: true\n"), built), false);
  assert.equal(dueSoon(story(new Date(built + LINK_GRACE_MS + 60_000).toISOString()), built), false);
  assert.equal(dueSoon("no frontmatter", built), false);
});

it("a page that links a story scheduled a day after it is caught, also before either is due", () => {
  const stories = [
    { slug: "dec-6", markdown: story("2026-12-05T00:05:00-05:00") + " [next](/news/dec-7/) [prev](/news/dec-5/)" },
    { slug: "dec-7", markdown: story("2026-12-06T00:05:00-05:00") + " [prev](/news/dec-6/)" },
    { slug: "dec-5", markdown: story("2026-12-04T00:05:00-05:00") },
  ];
  for (const now of ["2026-12-03T12:00:00Z", "2026-12-05T04:00:00Z"]) {
    assert.deepEqual(linksAhead(stories, Date.parse(now)), [{ from: "dec-6", to: "dec-7", hours: 24 }]);
  }
  assert.deepEqual(linksAhead(stories, Date.parse("2026-12-06T06:00:00Z")), []);
});

it("stories published minutes apart, an old story linking a live one and a draft target pass", () => {
  const now = Date.parse("2026-12-01T10:00:00Z");
  const stories = [
    { slug: "cvs", markdown: story("2026-12-01T06:00:00-05:00") + " [w](/news/walgreens/) [d](/news/draft/)" },
    { slug: "walgreens", markdown: story("2026-12-01T06:10:00-05:00") },
    { slug: "old", markdown: story("2026-10-01T06:00:00-04:00") + " [c](https://freshcalendars.com/news/cvs/#hours)" },
    { slug: "draft", markdown: story("2026-12-20T06:00:00-05:00", "draft: true\n") },
  ];
  assert.deepEqual(linksAhead(stories, now), []);
});
