import assert from "node:assert/strict";
import { it } from "node:test";
import { dueSoon, LINK_GRACE_MS } from "../../../scripts/lib/scheduled-links.mjs";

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
