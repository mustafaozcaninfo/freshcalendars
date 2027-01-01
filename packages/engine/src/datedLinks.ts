/**
 * Which page shows a given month or year. The evergreen pages move on (/january-calendars.html shows
 * the next January, /printable-calendars.html the planning year); the dated pages do not.
 */
import { MONTH_SLUGS, monthNumberToSlug } from "./months.js";
import { resolveMonthYear, resolvePlanningYear } from "./resolve.js";

/** Years with studio printables: gen.ts draws the planning year and the four after it. */
export const DATED_YEARS = 5;
export function datedYears(today: Date): number[] {
  const first = resolvePlanningYear(today);
  return Array.from({ length: DATED_YEARS }, (_, i) => first + i);
}
export const monthYearPath = (year: number, month: number) => `/${monthNumberToSlug(month)}-${year}-calendar/`;
export const yearPath = (year: number) => `/${year}-calendar/`;

/** The page to link for a month of a year: the evergreen page while it shows that year, else the dated one. */
export function monthHref(year: number, month: number, today: Date): string | null {
  if (resolveMonthYear(month, today) === year) return `/${monthNumberToSlug(month)}-calendars.html`;
  return datedYears(today).includes(year) ? monthYearPath(year, month) : null;
}
export function yearHref(year: number, today: Date): string | null {
  const planning = resolvePlanningYear(today);
  if (year === planning) return "/printable-calendars.html";
  if (year === planning + 1) return "/printable-yearly-calendar.html";
  return datedYears(today).includes(year) ? yearPath(year) : null;
}

const YEARLY = new Set(["/printable-calendars.html", "/printable-yearly-calendar.html"]);
const EVERGREEN = new RegExp(`^/(${MONTH_SLUGS.join("|")})-calendars\\.html$`);

/** The year an evergreen month or yearly page shows today, or null for any other page. */
export function evergreenYear(path: string, today: Date): number | null {
  const month = MONTH_SLUGS.indexOf(EVERGREEN.exec(path)?.[1] as (typeof MONTH_SLUGS)[number]) + 1;
  if (month) return resolveMonthYear(month, today);
  if (YEARLY.has(path)) return resolvePlanningYear(today) + (path === "/printable-calendars.html" ? 0 : 1);
  return null;
}

/**
 * Where a link to an evergreen page should go when its text names one year ("2027 yearly calendar"):
 * the page that shows that year today. A year that is over has no page: its month link keeps the
 * evergreen month, its yearly link goes to the current yearly page. The path is unchanged when the
 * text names no year or several.
 */
export function hrefForLabel(path: string, label: string, today: Date): string {
  const shown = evergreenYear(path, today);
  const years = new Set(label.match(/\b20\d\d\b/g));
  if (shown === null || years.size !== 1) return path;
  const year = Number([...years][0]);
  if (year === shown) return path;
  const month = EVERGREEN.exec(path)?.[1];
  if (month) return monthHref(year, MONTH_SLUGS.indexOf(month as (typeof MONTH_SLUGS)[number]) + 1, today) ?? path;
  return yearHref(year, today) ?? (year < shown ? "/printable-calendars.html" : path);
}
