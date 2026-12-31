/** Page structures from the supplied concept; all cards link to real generated files. */
import { MONTH_SLUGS, monthNumberToName, resolveFeaturedMonth, resolvePlanningYear, buildMonthGrid, schoolYearOverviewAssetPaths, schoolYearStartYear, type SeoMeta } from "@freshcalendars/engine";
import { breadcrumbNavHtml, esc, iconHtml, siteSearchHtml } from "@freshcalendars/site-chrome";
import { STUDIO_STYLES, studioAssets } from "./studio.js";
import { studioDisplaySrcset } from "./previews.js";
import { YEARLY_VARIANTS, BLANK_VARIANTS, WEEKLY_VARIANTS } from "./catalog.js";

const json = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c");
const smallDownload = (href: string, format: string) => `<a href="${esc(href)}" download class="file-chip">${iconHtml(format === "PDF" ? "pdf" : "image")}${format}</a>`;
/** Rendered width of the main studio preview: 420/430/540 px tall boxes, letter ratio (design.ts). */
/** The studio's H1 for a page with no month: the breadcrumb name, spelled out where the crumb is short. */
function studioHeading(crumb: string): string {
  if (/^\d{4} Calendar$/.test(crumb)) return `${crumb} Printable`;
  return ({ "Blank Calendar": "Blank Calendar Template", "Blank Yearly": "Blank Yearly Calendar Printable" } as Record<string, string>)[crumb] ?? crumb;
}

/** A library card's picture name: "November 2026 printable calendar", "2026 Classic Calendar, printable PDF". */
function printableName(title: string): string {
  return /calendar/i.test(title) ? `${title}, printable PDF` : `${title} printable calendar`;
}

export const STUDIO_MAIN_SIZES = "(max-width:640px) 325px, (max-width:1023px) 333px, 417px";
/**
 * Month pages show the studio WebPs (the 784 KB PNG was the phone LCP); other pages keep their PNG.
 * onerror falls back to the PNG while a server has the new HTML but not yet the new /assets files.
 */
function mainImageAttrs(studioPng: string | null, png: string): string {
  if (!studioPng) return `src="${esc(png)}"`;
  const d = studioDisplaySrcset(studioPng);
  return `src="${d.src}" srcset="${d.srcset}" sizes="${STUDIO_MAIN_SIZES}" onerror="if(this.srcset){this.removeAttribute('srcset');this.src=this.getAttribute('src').replace(/-1100\\.webp$/,'.png')}"`;
}
export function homeConceptHero(today: Date): string {
  const y = resolvePlanningYear(today);
  const month = today.getMonth() + 1;
  const grid = ["S", "M", "T", "W", "T", "F", "S"].map(d => `<b>${d}</b>`).join("") + buildMonthGrid({ year: today.getFullYear(), month }).weeks.flat().map(c => `<span${c?.day === today.getDate() ? ' class="is-today"' : ""}>${c?.day ?? ""}</span>`).join("");
  // The desk calendar shows this month with today marked (the page is baked daily) and opens its page.
  const monthLabel = `${MONTH_SLUGS[month - 1]!.slice(0, 1).toUpperCase()}${MONTH_SLUGS[month - 1]!.slice(1, 3)} ${today.getFullYear()}`;
  const categories = [
    ["year", "Yearly<br>Calendars", "/printable-calendars.html", "green"],
    ["calendar", "Monthly<br>Calendars", "/monthly-calendars/", "blue"],
    ["holiday", "Holiday<br>Calendars", "/holidays/", "orange"],
    ["planner", "Planner<br>Templates", "/printable-weekly-calendar.html", "purple"],
    ["school", "School<br>Calendars", "/printable-school-calendar.html", "blue"],
    ["news", "News &amp;<br>Tips", "/news/", "pink"],
    ["tools", "All Tools", "/calendar-tools/", "green"],
  ];
  return `<section class="home-hero"><img class="hero-photograph" src="/img/design/planning-lake-v1.webp" width="1920" height="640" alt="A blank desk calendar and a mug on a wooden table beside a mountain lake" title="Free printable calendars from Fresh Calendars" fetchpriority="high"><div class="concept-wrap hero-copy"><p class="overline">No sign-up, no watermark</p><h1>Free printable calendars<br> for ${y} and ${y + 1}</h1><p class="hero-intro">Monthly, yearly, blank and weekly calendars in PDF and PNG,<br class="desktop-break"> with holiday dates and date calculators.</p>${siteSearchHtml(today, true)}<nav class="category-launchers" aria-label="Explore Fresh Calendars">${categories.map(([icon, label, href, color]) => `<a href="${href}" class="tone-${color}">${iconHtml(icon!)}<span>${label}</span></a>`).join("")}</nav></div><a class="hero-paper" href="/${MONTH_SLUGS[month - 1]}-calendars.html" aria-label="${monthLabel} printable calendar"><strong>${monthLabel}</strong><span class="hero-mini-months">${grid}</span><small>FRESHCALENDARS</small></a></section>`;
}
export function homeCalendarShelf(today: Date): string {
  const { year: y, month: m } = resolveFeaturedMonth(today);
  const month = studioAssets(y, m), floral = studioAssets(y, m, "floral"), planner = studioAssets(y, m, "notes-planner");
  const schoolStart = schoolYearStartYear(today), school = schoolYearOverviewAssetPaths(schoolStart);
  const cards = [
    { title: `${y} Calendar (Yearly)`, href: "/printable-calendars.html", png: `/assets/studio/yearly/${y}/minimal/calendar.png`, pdf: `/assets/studio/yearly/${y}/minimal/calendar.pdf`, tags: `yearly ${y}` },
    { title: `${monthNumberToName(m)} ${y} Calendar`, href: `/${MONTH_SLUGS[m - 1]}-calendars.html`, ...month, tags: `monthly ${y}` },
    { title: `${schoolStart}–${schoolStart + 1} Academic Calendar`, href: "/printable-school-calendar.html", png: school.png, pdf: school.pdf, tags: `school ${y}` },
    { title: `${y} Holiday Calendar`, href: "/holidays/", png: `/assets/${y}/yearly/holidays/calendar.png`, pdf: `/assets/${y}/yearly/holidays/calendar.pdf`, tags: `holidays yearly ${y}` },
    { title: "Monthly Planner", href: `/${MONTH_SLUGS[m - 1]}-calendars.html?style=notes-planner&year=${y}`, ...planner, tags: `planners monthly ${y}` },
    { title: "Blank Calendar", href: "/blank-calendars.html", png: "/assets/blank/classic/calendar.png", pdf: "/assets/blank/classic/calendar.pdf", tags: "blank" },
    { title: `${y + 1} Yearly Calendar`, href: "/printable-yearly-calendar.html", png: `/assets/${y + 1}/yearly/classic/calendar.png`, pdf: `/assets/${y + 1}/yearly/classic/calendar.pdf`, tags: `yearly ${y + 1}` },
  ];
  return `<section class="concept-wrap popular-calendars" data-shelf><div class="shelf-heading"><h2>Popular Printable Calendars</h2><div class="shelf-filters" role="group" aria-label="Filter popular calendars">${[[String(y), String(y)], [String(y + 1), String(y + 1)], ["monthly", "Monthly"], ["yearly", "Yearly"], ["holidays", "Holidays"], ["planners", "Planners"], ["school", "School"], ["blank", "Blank"], ["all", "All"]].map(([id, label]) => `<button data-shelf-filter="${id}" aria-pressed="${id === "all"}">${label}</button>`).join("")}</div><a href="/calendars/">View all</a></div><div class="calendar-shelf">${cards.map(c => `<article class="shelf-card" data-shelf-card data-tags="${c.tags}"><a href="${c.href}" class="shelf-preview"><img src="${"preview" in c ? c.preview : c.png.replace("calendar.png", "calendar-preview.webp")}" alt="${esc(c.title)}, free printable PDF" title="${esc(c.title)}, free printable PDF" width="220" height="285" loading="lazy"></a><h3><a href="${c.href}">${esc(c.title)}</a></h3><div class="file-chips">${smallDownload(c.pdf, "PDF")}${smallDownload(c.png, "PNG")}</div></article>`).join("")}</div><button class="shelf-next" data-shelf-next aria-label="Show more calendars">${iconHtml("arrow")}</button></section>`;
}
/** The planning year and the four after it; on Dec 25-31 the December page still shows the year before them. */
function studioYearOptions(shown: number): number[] {
  const first = resolvePlanningYear();
  return Array.from({ length: 5 }, (_, i) => Math.min(shown, first) + i);
}
export function calendarStudio(meta: SeoMeta, lead: string, selection: {year?: number; month?: number; start?: "monday" | "sunday"} = {}): string {
  const year = selection.year ?? meta.calendar.year ?? new Date().getFullYear(), month = selection.month ?? meta.calendar.month;
  const styles: {id:string;label:string;description:string;pdf?:string;png?:string}[] = month ? STUDIO_STYLES.map(s => ({...s})) : (meta.variants?.length ? meta.variants.map(v => ({ id: v.id, label: v.shortLabel, description: v.description, pdf: v.pdf, png: v.png })) : [{ id: "classic", label: "Classic", description: "Free printable calendar", pdf: meta.download.pdf, png: meta.download.png }]);
  if (meta.calendar.family === "yearly") {
    styles.unshift(...["minimal", "floral"].map(id => ({ id, label: id === "minimal" ? "Minimal" : "Floral", description: "Year at a glance", png: `/assets/studio/yearly/${year}/${id}/calendar.png`, pdf: `/assets/studio/yearly/${year}/${id}/calendar.pdf` })));
  }
  const initial = month ? studioAssets(year, month, "scenic", "letter", selection.start ?? "sunday") : { png: "png" in styles[0]! ? styles[0]!.png : meta.download.png, pdf: "pdf" in styles[0]! ? styles[0]!.pdf : meta.download.pdf };
  const monthName = month ? monthNumberToName(month) : "";
  const description = month ? `Free ${monthName} ${year} calendar to print. Pick a design, the paper size and the day the week starts, then download the PDF or PNG.` : lead;
  const model = { dated: !!month || (meta.calendar.year !== null && meta.pageId !== "guide-weekly"), defaultStart: selection.start ?? "sunday", titleKind: selection.start === "monday" ? "Monday-Start Calendar" : "Calendar", year, month, monthName, lead: description, baseTitle: studioHeading(meta.breadcrumbs.at(-1)!.name), crumb: meta.breadcrumbs.at(-1)!.name, years: month || meta.calendar.family === "yearly" ? studioYearOptions(year) : [year], styles };
  // Image search reads the alt text: name the month and year on every preview, not only the design.
  const altBase = month ? `${monthName} ${year} printable calendar` : meta.calendar.family === "yearly" ? `${year} printable yearly calendar` : model.baseTitle;
  const choice = (kind: string, value: string, label: string, selected = false) => `<button type="button" data-choice="${kind}" data-value="${value}" aria-pressed="${selected}">${label}</button>`;
  return `<section class="concept-wrap calendar-detail" data-studio><script type="application/json" data-studio-model>${json(model)}</script>${breadcrumbNavHtml(meta.breadcrumbs, " data-studio-crumb")}<div class="studio-columns"><div class="studio-visual"><div class="studio-preview"><button class="preview-arrow previous" data-style-step="-1" aria-label="Previous design">${iconHtml("arrow")}</button><img data-main-preview ${mainImageAttrs(month ? initial.png : null, initial.png)} alt="${esc(altBase)}, ${esc(styles[0]!.label)} design" title="${esc(altBase)}, ${esc(styles[0]!.label)} design" width="1100" height="1424" fetchpriority="high"><button class="preview-arrow next" data-style-step="1" aria-label="Next design">${iconHtml("arrow")}</button></div><div class="studio-thumbnails" aria-label="Choose a calendar design">${styles.map((s, i) => `<button type="button" data-choice="style" data-value="${s.id}" aria-pressed="${i === 0}" aria-label="${esc(s.label)} design"><img data-style-thumb="${s.id}" src="${month ? studioAssets(year, month, s.id).preview : "png" in s ? s.png : initial.png}" alt="${esc(altBase)}, ${esc(s.label)} design" title="${esc(altBase)}, ${esc(s.label)} design" width="90" height="115" loading="lazy"></button>`).join("")}</div><div class="studio-style-tabs">${styles.map((s, i) => choice("style", s.id, esc(s.label), i === 0)).join("")}</div></div><div class="studio-options"><h1 data-studio-title>${esc(month ? `${monthName} ${year} ${model.titleKind}` : model.baseTitle)}</h1><p data-studio-description>${esc(description)}</p><div class="studio-field" ${model.dated ? "" : "hidden"}><label for="studio-year">Calendar year</label><select id="studio-year" data-studio-year>${model.years.map(y => `<option value="${y}" ${y === year ? "selected" : ""}>${y}</option>`).join("")}</select></div><fieldset><legend>File format</legend><div class="option-row">${choice("format", "pdf", "PDF", true)}${choice("format", "png", "PNG")}</div></fieldset><fieldset><legend>Paper size</legend><div class="option-row">${choice("paper", "letter", "Letter (8.5″ × 11″)", true)}${choice("paper", "a4", "A4 (210 × 297 mm)")}</div></fieldset>${month ? `<fieldset><legend>Start day</legend><div class="option-row">${choice("start", "sunday", iconHtml("calendar") + "Sunday", selection.start !== "monday")}${choice("start", "monday", "Monday", selection.start === "monday")}</div></fieldset>` : ""}<p class="format-note" data-format-note>PDF, US Letter${month ? `, ${selection.start === "monday" ? "Monday" : "Sunday"} start` : ""}</p><a class="studio-primary" data-primary-download href="${initial.pdf}" download>${iconHtml("download")}<span data-primary-label>Download PDF</span></a><a class="studio-secondary" data-download-format="png" href="${initial.png}" download>${iconHtml("download")}<span data-secondary-label>Download PNG</span></a><div class="studio-actions"><a data-download-format="pdf" href="${initial.pdf}" target="_blank" rel="noopener">${iconHtml("print")}Print PDF</a><button type="button" data-favorite aria-pressed="false">${iconHtml("heart")}<span>Add to favorites</span></button><button type="button" data-calendar-share>${iconHtml("share")}Share</button></div><p class="studio-status" data-studio-status role="status"></p></div></div><div class="download-benefits">${[["download", "Free to download", "and print"], ["check", "PDF and PNG", "in every design"], ["pdf", "A4 and Letter", "sizes included"], ["school", "No sign-up,", "no watermark"]].map(([icon, title, sub]) => `<div>${iconHtml(icon!)}<p><strong>${title}</strong><span>${sub}</span></p></div>`).join("")}</div></section>`;
}

/**
 * Library categories with a template count where the library itself lists them. The year list that
 * used to sit below repeated the toolbar's year select, so the select is the one year control.
 */
function librarySidebar(current: string, counts: Record<string, number> = {}) {
  const items: [string, string, string, string][] = [["tools", "All calendars", "/calendars/", "all"], ["year", "Yearly", "/calendars/?family=yearly", "yearly"], ["month", "Monthly", "/monthly-calendars/", "monthly"], ["holiday", "Holiday calendars", "/holidays/", "holidays"], ["school", "Academic calendars", "/printable-school-calendar.html", "school"], ["planner", "Planners", "/calendars/?family=weekly", "weekly"], ["blank", "Blank", "/calendars/?family=blank", "blank"], ["week", "Weekly planners", "/printable-weekly-calendar.html", "weekly-page"], ["calc", "Calendar tools", "/calendar-tools/", "tools"]];
  return `<aside class="library-sidebar"><nav aria-label="Calendar categories">${items.map(([icon, title, href, id]) => `<a href="${href}" data-library-family="${id}" ${id === current ? 'aria-current="page"' : ""}>${iconHtml(icon)}<span>${title}</span>${counts[id] ? `<span class="lib-count" aria-label="${counts[id]} templates">${counts[id]}</span>` : ""}</a>`).join("")}</nav></aside>`;
}
/** Templates per library family for the year the grid opens on, so the counts match its "N templates" line. */
function libraryCounts(cards: { family: string }[]): Record<string, number> {
  const counts: Record<string, number> = { all: cards.length };
  for (const c of cards) counts[c.family] = (counts[c.family] ?? 0) + 1;
  return counts;
}
export function calendarLibrary(today: Date, monthly: boolean): string {
  const year = resolvePlanningYear(today), years = Array.from({length:5},(_,i)=>year+i);
  const cards: { title: string; family: string; year?: number; month?: number; href: string; png: string; pdf: string; preview: string; style?: string }[] = [];
  for (const y of years) for (let m = 1; m <= 12; m++) { const style = m >= 2 && m <= 5 ? "floral" : "scenic", f = studioAssets(y, m, style); cards.push({ title: `${monthNumberToName(m)} ${y}`, year: y, month: m, family: "monthly", href: `/${MONTH_SLUGS[m - 1]}-calendars.html`, ...f, style }); }
  if (!monthly) {
    for (const y of years) for (const v of YEARLY_VARIANTS) cards.push({ title: `${y} ${v.shortLabel} Calendar`, year: y, family: "yearly", href: y === year ? "/printable-calendars.html" : "/printable-yearly-calendar.html", style: v.id, png: `/assets/${y}/yearly/${v.id}/calendar.png`, pdf: `/assets/${y}/yearly/${v.id}/calendar.pdf`, preview: `/assets/${y}/yearly/${v.id}/calendar-preview.webp` });
    for (const [family, variants, href] of [["blank", BLANK_VARIANTS, "/blank-calendars.html"], ["weekly", WEEKLY_VARIANTS, "/printable-weekly-calendar.html"]] as const) for (const v of variants) cards.push({ title: `${v.label} ${family === "blank" ? "Calendar" : "Planner"}`, family, href, style: v.id, png: `/assets/${family}/${v.id}/calendar.png`, pdf: `/assets/${family}/${v.id}/calendar.pdf`, preview: `/assets/${family}/${v.id}/calendar-preview.webp` });
  }
  // The browser moves this year's past months to the end (studio-client.ts), so the cards loaded
  // eagerly (the LCP) are the first three that stay at the top.
  const now = new Date(), cy = now.getFullYear(), cm = now.getMonth() + 1;
  const isPast = (c: { family: string; year?: number | null; month?: number | null }) => c.family === "monthly" && c.year === cy && !!c.month && c.month < cm;
  const firstRow = [...cards.filter((c) => !isPast(c)), ...cards.filter(isPast)].slice(0, 3);
  return `<div class="concept-wrap library-layout">${librarySidebar(monthly ? "monthly" : "all", libraryCounts(cards.filter((c) => !c.year || c.year === year)))}<section class="library-main" data-library data-family="${monthly ? "monthly" : "all"}" data-year="${year}">${breadcrumbNavHtml(monthly ? [{ name: "Home", url: "/" }, { name: "Calendars", url: "/calendars/" }, { name: "Monthly Calendars", url: "/monthly-calendars/" }] : [{ name: "Home", url: "/" }, { name: "Calendars", url: "/calendars/" }], " data-library-crumb")}<h1>${monthly ? "Monthly Calendars" : "Printable Calendars"} ${year}</h1><p class="library-intro" data-library-intro>Free printable calendars for ${year}. Download in PDF or PNG format. Choose your design, paper size and start day.</p><div class="library-toolbar"><label><span class="sr-only">Design</span><select name="design"><option value="all">All Designs</option>${STUDIO_STYLES.map(s => `<option value="${s.id}">${s.label}</option>`).join("")}</select></label><label><span class="sr-only">Month</span><select name="month"><option value="">All Months</option>${MONTH_SLUGS.map((_, i) => `<option value="${i + 1}">${monthNumberToName(i + 1)}</option>`).join("")}</select></label><label><span class="sr-only">Paper size</span><select name="paper"><option value="letter">Letter</option><option value="a4">A4</option></select></label><label><span class="sr-only">Start day</span><select name="start"><option value="sunday">Sunday Start</option><option value="monday">Monday Start</option></select></label><label><span class="sr-only">Year</span><select name="year">${years.map(y => `<option>${y}</option>`).join("")}</select></label><button type="button" data-library-reset>Reset filters</button></div><label class="library-search">${iconHtml("search")}<input name="library-search" type="search" placeholder="Find a calendar"></label><p class="library-count" data-library-count aria-live="polite"></p><div class="library-grid">${cards.map((c) => { const i = firstRow.indexOf(c); return `<article class="library-card" data-library-card data-family="${c.family}" data-year="${c.year ?? ""}" data-month="${c.month ?? ""}" data-default-style="${c.style ?? ""}" data-href="${c.href}" data-pdf="${c.pdf}"><a href="${c.href}" data-card-open><img src="${c.preview}" alt="${esc(printableName(c.title))}" title="${esc(printableName(c.title))}" width="500" height="647" ${i >= 0 && i < 3 ? `loading="eager"${i === 0 ? ' fetchpriority="high"' : ""}` : 'loading="lazy" decoding="async"'}><h2>${esc(c.title)}</h2></a><div class="file-chips"><a href="${c.pdf}" download data-card-pdf class="file-chip">${iconHtml("pdf")}PDF</a><a href="${c.png}" download data-card-png class="file-chip">${iconHtml("image")}PNG</a></div></article>`; }).join("")}</div><p data-library-empty hidden>No calendars match these filters. Try another month or design.</p></section></div>`;
}
