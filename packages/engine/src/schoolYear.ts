/** Academic Aug→Jul helpers for school-year hub + overview assets. */
import { resolvePlanningYear } from "./resolve.js";

export function schoolYearStartYear(today: Date = new Date()): number {
  const m = today.getMonth() + 1;
  return m >= 8 ? today.getFullYear() : today.getFullYear() - 1;
}

/**
 * School years the site offers, as start years, the one it leads with first. From Dec 25 to July 31
 * that is the next one (people plan ahead) and then the one in progress; from August only the new one.
 */
export function schoolYearsShown(today: Date = new Date()): number[] {
  return [...new Set([resolvePlanningYear(today), schoolYearStartYear(today)])];
}

/** e.g. 2026 → "2026-2027" */
export function schoolYearSpanLabel(startYear: number): string {
  return `${startYear}-${startYear + 1}`;
}

export function schoolYearOverviewAssetPaths(startYear: number): { png: string; pdf: string; span: string } {
  const span = schoolYearSpanLabel(startYear);
  return {
    span,
    png: `/assets/school/${span}/overview/calendar.png`,
    pdf: `/assets/school/${span}/overview/calendar.pdf`,
  };
}

/** Aug→Jul month numbers with calendar years. */
export function schoolYearMonthSpecs(startYear: number): { month: number; year: number }[] {
  const order = [8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7];
  return order.map((month) => ({
    month,
    year: month >= 8 ? startYear : startYear + 1,
  }));
}
