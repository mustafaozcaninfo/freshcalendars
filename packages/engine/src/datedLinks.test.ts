import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fixYearLinks } from "../../../apps/news/src/lib/year-links.js";
import { hrefForLabel } from "./datedLinks.js";

describe("hrefForLabel", () => {
  const autumn = new Date(2026, 10, 1), lead = new Date(2026, 11, 25), feb = new Date(2027, 1, 10);
  const next = "/printable-yearly-calendar.html", now = "/printable-calendars.html";

  it("follows a named year across the turn", () => {
    assert.equal(hrefForLabel(next, "2027 yearly calendar", autumn), next);
    assert.equal(hrefForLabel(next, "2027 yearly calendar", lead), now);
    assert.equal(hrefForLabel(now, "2028 calendar", lead), next);
    assert.equal(hrefForLabel(next, "2029 calendar", lead), "/2029-calendar/");
    assert.equal(hrefForLabel("/january-calendars.html", "January 2027 calendar", lead), "/january-calendars.html");
    assert.equal(hrefForLabel("/january-calendars.html", "January 2027 calendar", feb), "/january-2027-calendar/");
    assert.equal(hrefForLabel(next, "2026 yearly calendar", feb), now, "a year that is over: the current year's page");
    assert.equal(hrefForLabel("/december-calendars.html", "December 2026", lead), "/december-calendars.html");
  });

  it("leaves other links alone", () => {
    assert.equal(hrefForLabel(next, "printable yearly calendar", lead), next);
    assert.equal(hrefForLabel(next, "2026 and 2027 calendars", lead), next);
    assert.equal(hrefForLabel("/november-calendars.html", "November 2025 calendar", feb), "/november-calendars.html");
    assert.equal(hrefForLabel("/printable-school-calendar.html", "2027 school calendar", feb), "/printable-school-calendar.html");
  });

  it("rewrites only the href", () => {
    assert.equal(
      fixYearLinks(`<a class="x" href="${next}" title="t">The <b>2027</b> calendar</a> <a href="/news/">2027</a>`, (p, l) => hrefForLabel(p, l, lead)),
      `<a class="x" href="${now}" title="t">The <b>2027</b> calendar</a> <a href="/news/">2027</a>`,
    );
  });
});
