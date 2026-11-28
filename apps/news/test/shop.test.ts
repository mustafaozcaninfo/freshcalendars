import { test } from "node:test";
import assert from "node:assert/strict";
import { CATEGORY_CAMPAIGN, SHOP_CAMPAIGNS, shopCampaign, shopCampaignFor } from "../src/lib/shop";

const at = (iso: string) => new Date(iso);

test("a story's own campaign wins over its category default", () => {
  const c = shopCampaignFor("advent-calendars", "time-change", at("2026-11-29T12:00:00-05:00"));
  assert.equal(c, SHOP_CAMPAIGNS["advent-calendars"]);
});

test("a category default shows when the story names no campaign", () => {
  assert.equal(shopCampaignFor(undefined, "time-change", at("2026-12-01T12:00:00-05:00")), SHOP_CAMPAIGNS.clocks);
  assert.equal(shopCampaignFor(undefined, "school-calendars", at("2026-12-01T12:00:00-05:00")), SHOP_CAMPAIGNS["academic-planners"]);
});

test("categories outside the map get no card", () => {
  for (const c of ["sports", "elections", "puzzles", "money-benefits", undefined]) {
    assert.equal(shopCampaignFor(undefined, c, at("2026-12-01T12:00:00-05:00")), null);
  }
});

test("an ended campaign falls back to the category default, and planners hand over to digital calendars", () => {
  assert.equal(shopCampaignFor("veterans-day", "calendar-guides", at("2026-12-05T12:00:00-05:00")), SHOP_CAMPAIGNS["digital-calendars"]);
  assert.equal(shopCampaign("planners-2027", at("2027-02-10T12:00:00-05:00")), SHOP_CAMPAIGNS["digital-calendars"]);
});

test("every category default names a real campaign", () => {
  for (const id of Object.values(CATEGORY_CAMPAIGN)) assert.ok(SHOP_CAMPAIGNS[id]);
});
