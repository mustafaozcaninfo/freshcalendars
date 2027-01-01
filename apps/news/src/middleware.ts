/**
 * Keeps year-named calendar links true after the calendar site moves on. Stories link evergreen
 * pages ("[2027 yearly calendar](/printable-yearly-calendar.html)"), and on Dec 25 that page turns to
 * 2028; this sends each such link to the page that shows the year its text names. It runs on the
 * rendered page because Astro caches rendered Markdown, which would keep an old year's links.
 */
import { defineMiddleware } from "astro:middleware";
import { hrefForLabel, resolveBakeToday } from "@freshcalendars/engine";
import { fixYearLinks } from "./lib/year-links";

const TODAY = resolveBakeToday();

export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next();
  if (!res.headers.get("content-type")?.includes("text/html")) return res;
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  return new Response(fixYearLinks(await res.text(), (path, label) => hrefForLabel(path, label, TODAY)), { status: res.status, statusText: res.statusText, headers });
});
