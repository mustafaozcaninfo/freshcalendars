/**
 * Heroes for calendar-guide stories (and a few date stories with no usable licensed photo): each one draws the story's own answer (the numeral, the month
 * grid, the period bars), so no two guides share a picture and none needs a stock photo.
 * Every number and date in a drawing is in its story; month grids are computed here.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { fontFaces } from "./julian.js";
import { ROOT } from "./paths.js";
import { parse } from "yaml";
import { rng } from "./art.js";

const W = 1200, H = 675;
const INK = "#0f172a", MUTE = "#64748b", LINE = "#e2e8f0";
const txt = (x: number, y: number, s: string, size: number, fill = INK, weight = 800, anchor = "middle", family = "Sora") =>
  `<text x="${x}" y="${y}" font-family="${family}" font-weight="${weight}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const card = (x: number, y: number, w: number, h: number, fill = "#fff") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}"/>`;

/** A month of 2027 as a grid, Sunday first; `mark` returns a fill for a marked day. */
const month = (x: number, y: number, m: number, cell: number, accent: string, mark: (d: number, wd: number) => string | null, label = true) => {
  const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const first = new Date(Date.UTC(2027, m, 1)).getUTCDay(), days = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
  let out = label ? txt(x + cell * 3.5, y - 14, `${names[m]} 2027`, cell * 0.5, INK) : "";
  "SMTWTFS".split("").forEach((c, i) => { out += txt(x + i * cell + cell / 2, y + cell * 0.55, c, cell * 0.34, MUTE, 700, "middle", "Manrope"); });
  for (let d = 1; d <= days; d++) {
    const i = first + d - 1, cx = x + (i % 7) * cell + cell / 2, cy = y + cell + Math.floor(i / 7) * cell + cell / 2, f = mark(d, i % 7);
    if (f) out += `<circle cx="${cx}" cy="${cy}" r="${cell * 0.42}" fill="${f}"/>`;
    out += txt(cx, cy + cell * 0.14, String(d), cell * 0.38, f && f !== LINE ? "#fff" : INK, 700, "middle", "Manrope");
  }
  return out + `<rect x="${x - 6}" y="${y + cell * 0.8}" width="${cell * 7 + 12}" height="2" fill="${accent}" opacity=".5"/>`;
};

type Guide = { slug: string; bg: string; accent: string; kicker: string; title: string; dek: string; alt: string; art: (accent: string) => string };
const GUIDES: Guide[] = [
  { slug: "2027-in-roman-numerals-mmxxvii-year-chart", bg: "#2b1d14", accent: "#fbbf24", kicker: "Roman numerals", title: "2027 is MMXXVII", dek: "M + M + X + X + V + I + I = 2027.",
    alt: "The Roman numeral MMXXVII carved on a stone tablet with the sum that makes 2027",
    art: (a) => `<rect x="660" y="150" width="490" height="370" rx="14" fill="#e7dcc8"/><rect x="676" y="166" width="458" height="338" rx="8" fill="none" stroke="#b7a684" stroke-width="3"/>${txt(905, 330, "MMXXVII", 92, "#4a3b28")}${txt(905, 400, "1000 + 1000 + 10 + 10 + 5 + 1 + 1", 22, "#6b5a41", 700, "middle", "Manrope")}${txt(905, 462, "= 2027", 40, a === "" ? INK : "#8a5a12")}` },
  { slug: "class-of-2027-graduation-year-chart-grade-by-birth-year", bg: "#1e1b4b", accent: "#a5b4fc", kicker: "School year 2026-27", title: "Class of 2031 is in 8th grade", dek: "Every grade, kindergarten to 12th, with its graduating class.",
    alt: "A chart card pairing grades with graduating classes, 12th grade with the Class of 2027 and 8th grade with the Class of 2031",
    art: (a) => card(680, 90, 450, 500) + [["12th", "2027"], ["11th", "2028"], ["10th", "2029"], ["9th", "2030"], ["8th", "2031"], ["7th", "2032"]].map(([g, c], i) => `${i === 4 ? `<rect x="696" y="${182 + i * 62}" width="418" height="54" rx="12" fill="${a}" opacity=".45"/>` : ""}${txt(740, 220 + i * 62, g!, 30, INK, 800, "start")}${txt(1090, 220 + i * 62, `Class of ${c}`, 28, i === 4 ? "#312e81" : MUTE, 700, "end", "Manrope")}`).join("") + txt(905, 150, "Grade in 2026-27", 26, MUTE, 700, "middle", "Manrope") },
  { slug: "how-old-in-2027-age-chart-by-birth-year", bg: "#3b0764", accent: "#f0abfc", kicker: "Age chart 2027", title: "Born in 2000? You turn 27", dek: "Subtract the birth year from 2027. Chart for 1927 to 2027.",
    alt: "A card showing the subtraction 2027 minus 2000 equals 27 above a row of birthday candles",
    art: (a) => card(690, 110, 430, 460) + txt(905, 230, "2027", 84) + txt(905, 320, "− 2000", 84, MUTE) + `<rect x="740" y="350" width="330" height="6" rx="3" fill="${INK}"/>` + txt(905, 460, "27", 120, "#86198f") + Array.from({ length: 7 }, (_, i) => `<rect x="${770 + i * 45}" y="500" width="12" height="44" rx="4" fill="${a}"/><circle cx="${776 + i * 45}" cy="490" r="8" fill="#f59e0b"/>`).join("") },
  { slug: "anniversary-year-chart-2027-married-year-work-years", bg: "#4c0519", accent: "#fda4af", kicker: "Anniversary chart 2027", title: "Married in 2002: 25 years", dek: "Every start year from 1957 to 2026 and the year it marks in 2027.",
    alt: "Two interlocked rings above the years 2002 and 2027 and the number 25",
    art: (a) => card(690, 110, 430, 460) + `<circle cx="855" cy="250" r="78" fill="none" stroke="#d4a017" stroke-width="18"/><circle cx="955" cy="250" r="78" fill="none" stroke="#b9b9c3" stroke-width="18"/>` + txt(905, 420, "2002 to 2027", 46) + txt(905, 510, "25 years", 62, "#9f1239") + `<rect x="760" y="530" width="290" height="6" rx="3" fill="${a}"/>` },
  { slug: "how-many-days-in-2027-hours-minutes-seconds-midpoint", bg: "#042f2e", accent: "#5eead4", kicker: "2027 by the numbers", title: "365 days, 8,760 hours", dek: "The midpoint is noon on Friday, July 2.",
    alt: "A ring of twelve month segments around the number 365, with the midpoint marked at July 2",
    art: (a) => Array.from({ length: 12 }, (_, i) => { const a0 = (i * 30 - 90 + 2) * Math.PI / 180, a1 = ((i + 1) * 30 - 90 - 2) * Math.PI / 180, R = 225, r = 170, cx = 905, cy = 335; const p = (rr: number, t: number) => `${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * Math.sin(t)).toFixed(1)}`; return `<path d="M${p(R, a0)} A${R} ${R} 0 0 1 ${p(R, a1)} L${p(r, a1)} A${r} ${r} 0 0 0 ${p(r, a0)}Z" fill="${i < 6 ? a : "#fff"}" opacity="${i < 6 ? 0.9 : 0.85}"/>`; }).join("") + `<circle cx="905" cy="335" r="150" fill="#fff"/>` + txt(905, 345, "365", 110) + txt(905, 400, "days in 2027", 26, MUTE, 700, "middle", "Manrope") + `<circle cx="905" cy="560" r="12" fill="#f59e0b"/>` + txt(905, 615, "July 2, noon", 24, "#fff", 700, "middle", "Manrope") },
  { slug: "first-monday-first-friday-of-every-month-2027-dates", bg: "#0c4a6e", accent: "#7dd3fc", kicker: "2027 dates", title: "First Friday: Jan. 1, 2027", dek: "The 1st to 5th and last of every weekday, month by month.",
    alt: "A January 2027 calendar grid with the first Friday, Jan. 1, and the first Monday, Jan. 4, circled",
    art: (a) => card(670, 95, 470, 490) + month(709, 160, 0, 56, a, (d) => (d === 1 ? "#0369a1" : d === 4 ? "#f59e0b" : null)) },
  { slug: "months-with-5-weekends-2027-five-fridays-saturdays-sundays", bg: "#14532d", accent: "#86efac", kicker: "Five-weekend months", title: "January, May and October", dek: "The three months of 2027 with five full weekends.",
    alt: "Three small calendar grids for January, May and October 2027 with every Saturday and Sunday shaded",
    art: (a) => card(655, 70, 500, 540) + [0, 4, 9].map((m, i) => month(i === 2 ? 800 : 680 + i * 240, i === 2 ? 390 : 130, m, 30, a, (_d, wd) => (wd === 0 || wd === 6 ? "#15803d" : null))).join("") },
  { slug: "what-day-of-the-week-holidays-2027-christmas-halloween-july-4", bg: "#7f1d1d", accent: "#fca5a5", kicker: "Holidays in 2027", title: "Christmas is on a Saturday", dek: "Halloween, July 4 and Valentine's Day are all Sundays.",
    alt: "A list card giving the 2027 weekday of five holidays: Valentine's Day Sunday, July 4 Sunday, Halloween Sunday, Thanksgiving Thursday and Christmas Saturday",
    art: (a) => card(670, 95, 470, 490) + [["Valentine's Day", "Sun"], ["July 4", "Sun"], ["Halloween", "Sun"], ["Thanksgiving", "Thu"], ["Christmas", "Sat"], ["New Year's Eve", "Fri"]].map(([n, d], i) => `${txt(700, 172 + i * 72, n!, 28, INK, 700, "start", "Manrope")}<rect x="1010" y="${138 + i * 72}" width="104" height="48" rx="24" fill="${d === "Sat" ? "#b91c1c" : d === "Sun" ? "#f59e0b" : "#e2e8f0"}"/>${txt(1062, 171 + i * 72, d!, 24, d === "Thu" || d === "Fri" ? INK : "#fff")}`).join("") },
  { slug: "minutes-to-decimal-hours-conversion-chart-timesheet", bg: "#1f2937", accent: "#fcd34d", kicker: "Timesheet chart", title: "45 minutes is 0.75 hour", dek: "Every minute from 1 to 60 as a decimal hour.",
    alt: "A clock face with a three-quarter wedge shaded for 45 minutes beside the decimal 0.75",
    art: (a) => `<circle cx="905" cy="300" r="205" fill="#fff"/><path d="M905 300 L905 110 A190 190 0 1 1 715 300 Z" fill="${a}"/>` + Array.from({ length: 12 }, (_, i) => { const t = (i * 30 - 90) * Math.PI / 180; return `<circle cx="${(905 + 172 * Math.cos(t)).toFixed(1)}" cy="${(300 + 172 * Math.sin(t)).toFixed(1)}" r="${i % 3 ? 5 : 9}" fill="${INK}"/>`; }).join("") + `<circle cx="905" cy="300" r="12" fill="${INK}"/>` + `<rect x="775" y="525" width="260" height="84" rx="20" fill="#fff"/>` + txt(905, 585, "0.75", 60) },
  { slug: "semi-monthly-pay-schedule-2027-15th-and-last-day-paydays", bg: "#164e63", accent: "#67e8f9", kicker: "Semi-monthly pay 2027", title: "24 paydays, two patterns", dek: "The 15th and last day, or the 1st and 15th, with weekend dates flagged.",
    alt: "Two calendar tiles, one for the 15th and one for the last day of the month, above the line 24 paydays in 2027",
    art: (a) => card(670, 110, 470, 460) + [["15", "15th", "#0e7490", 700], ["31", "Last day", "#dc2626", 920]].map(([n, l, c, x]) => `<rect x="${x}" y="150" width="190" height="230" rx="18" fill="#f1f5f9"/><rect x="${x}" y="150" width="190" height="56" rx="18" fill="${c}"/>${txt((x as number) + 95, 189, l as string, 24, "#fff")}${txt((x as number) + 95, 330, n as string, 104)}`).join("") + txt(905, 460, "24 paydays in 2027", 36) + `<rect x="760" y="488" width="290" height="6" rx="3" fill="${a}"/>` + txt(905, 535, "twice a month", 24, MUTE, 700, "middle", "Manrope") },
  { slug: "4-4-5-calendar-2027-accounting-periods-week-dates", bg: "#312e81", accent: "#c7d2fe", kicker: "Accounting calendar", title: "4-4-5 calendar 2027", dek: "52 weeks from Sunday, Jan. 3, 2027 to Jan. 1, 2028.",
    alt: "Four rows of week blocks grouped four, four and five, one row for each quarter of a 4-4-5 calendar",
    art: (a) => card(655, 110, 500, 460) + [0, 1, 2, 3].map((q) => txt(690, 215 + q * 95, `Q${q + 1}`, 28, INK, 800, "start") + [4, 4, 5].map((n, p) => Array.from({ length: n }, (_, w) => `<rect x="${760 + [0, 4, 8][p]! * 28 + p * 14 + w * 28}" y="${186 + q * 95}" width="22" height="42" rx="5" fill="${["#4338ca", "#818cf8", "#f59e0b"][p]}"/>`).join("")).join("")).join("") + txt(905, 165, "4 weeks · 4 weeks · 5 weeks", 22, MUTE, 700, "middle", "Manrope") },
  { slug: "generation-years-chart-2027-ages-gen-z-millennials-gen-x-boomers", bg: "#422006", accent: "#fdba74", kicker: "Ages in 2027", title: "Generation years chart", dek: "Millennials turn 31 to 46 in 2027, by Pew Research Center birth years.",
    alt: "Four horizontal bars for Baby Boomers, Generation X, Millennials and Generation Z with the ages each turns in 2027",
    art: (a) => card(655, 100, 500, 480) + [["Baby Boomers", "63 to 81", 330, "#b45309"], ["Generation X", "47 to 62", 290, "#d97706"], ["Millennials", "31 to 46", 290, "#f59e0b"], ["Generation Z", "30 and under", 250, "#fbbf24"]].map(([n, r, w, c], i) => `${txt(690, 172 + i * 104, n as string, 26, INK, 800, "start")}<rect x="690" y="${186 + i * 104}" width="${w}" height="40" rx="10" fill="${c}"/>${txt(700 + (w as number) + 14, 215 + i * 104, r as string, 22, MUTE, 700, "start", "Manrope")}`).join("") + `<rect x="690" y="560" width="0" height="0" fill="${a}"/>` },
  { slug: "fiscal-year-2027-dates-federal-october-1-2026-september-30-2027", bg: "#0f172a", accent: "#93c5fd", kicker: "Federal fiscal year", title: "FY2027: Oct. 1 to Sept. 30", dek: "Four quarters from Oct. 1, 2026 to Sept. 30, 2027.",
    alt: "A timeline of four quarter blocks running from October 2026 to September 2027",
    art: (a) => card(655, 130, 500, 420) + [["Q1", "Oct. to Dec. 2026", "#1d4ed8"], ["Q2", "Jan. to March 2027", "#2563eb"], ["Q3", "April to June 2027", "#3b82f6"], ["Q4", "July to Sept. 2027", "#60a5fa"]].map(([q, d, c], i) => `<rect x="690" y="${170 + i * 90}" width="96" height="66" rx="14" fill="${c}"/>${txt(738, 215 + i * 90, q!, 30, "#fff")}${txt(806, 213 + i * 90, d!, 26, INK, 700, "start", "Manrope")}`).join("") + `<rect x="690" y="522" width="0" height="0" fill="${a}"/>` },
  { slug: "nba-all-star-voting-2027-ends-january-19", bg: "#1c1917", accent: "#fdba74", kicker: "NBA All-Star 2027", title: "Fan voting ends Jan. 19", dek: "Voting opened Dec. 15, 2026. The game is Feb. 21 in Phoenix.",
    alt: "A timeline card with three dates: voting opens Dec. 15, voting ends Jan. 19 and the All-Star Game on Feb. 21",
    art: (a) => card(665, 120, 480, 440) + `<rect x="742" y="190" width="8" height="300" rx="4" fill="${a}"/>` + [["Dec. 15", "Fan voting opens", "#ea580c"], ["Jan. 19", "Fan voting ends", "#dc2626"], ["Feb. 21", "All-Star Game, Phoenix", "#1c1917"]].map(([d, l, c], i) => `<circle cx="746" cy="${200 + i * 140}" r="20" fill="${c}"/>${txt(790, 196 + i * 140, d!, 40, INK, 800, "start")}${txt(790, 232 + i * 140, l!, 22, MUTE, 700, "start", "Manrope")}`).join("") },
  { slug: "medicare-advantage-open-enrollment-2027-january-1-march-31", bg: "#083344", accent: "#a5f3fc", kicker: "Medicare Advantage", title: "Open enrollment: Jan. 1 to March 31", dek: "For people already in a Medicare Advantage plan.",
    alt: "Three month blocks for January, February and March 2027 joined by one bar that runs from Jan. 1 to March 31",
    art: (a) => card(655, 150, 500, 380) + ["Jan.", "Feb.", "March"].map((m, i) => `<rect x="${690 + i * 148}" y="200" width="134" height="150" rx="16" fill="#ecfeff"/><rect x="${690 + i * 148}" y="200" width="134" height="44" rx="16" fill="#0e7490"/>${txt(757 + i * 148, 231, m, 24, "#fff")}${txt(757 + i * 148, 318, "2027", 34, "#155e75")}`).join("") + `<rect x="690" y="392" width="430" height="20" rx="10" fill="${a}"/><circle cx="700" cy="402" r="16" fill="#0e7490"/><circle cx="1110" cy="402" r="16" fill="#dc2626"/>` + txt(700, 470, "Jan. 1", 28, INK, 800, "start") + txt(1120, 470, "March 31", 28, INK, 800, "end") },
  { slug: "coming-of-age-day-2027-japan-january-11-monday", bg: "#500724", accent: "#fbcfe8", kicker: "Japan national holiday", title: "Coming of Age Day: Jan. 11, 2027", dek: "The second Monday of January.",
    alt: "A tear-off calendar page reading January 2027, 11, Monday, the date of Coming of Age Day in Japan",
    art: (a) => card(720, 110, 370, 450, "#fff7fb") + `<rect x="720" y="110" width="370" height="96" rx="22" fill="#be123c"/>` + txt(905, 172, "January 2027", 34, "#fff") + txt(905, 400, "11", 190, "#881337") + txt(905, 490, "Monday", 44, INK) + `<rect x="800" y="515" width="210" height="6" rx="3" fill="${a}"/>` },
  { slug: "pokemon-go-january-2027-events-calendar-every-date-and-time", bg: "#172554", accent: "#fde047", kicker: "January 2027 events", title: "Community Day is Jan. 16", dek: "Charcadet, 2 to 5 p.m. local time, plus the month's other dates.",
    alt: "A list card of four January 2027 game event dates, with Community Day on Jan. 16 highlighted",
    art: (a) => card(660, 110, 490, 460) + [["Jan. 2", "Community Day Classic"], ["Jan. 9", "Super Mega Raid Day"], ["Jan. 16", "Community Day"], ["Jan. 19", "Gone Fishing begins"]].map(([d, l], i) => `${i === 2 ? `<rect x="676" y="${150 + i * 100}" width="458" height="84" rx="16" fill="${a}"/>` : ""}<rect x="694" y="${162 + i * 100}" width="128" height="60" rx="14" fill="#1d4ed8"/>${txt(758, 202 + i * 100, d!, 26, "#fff")}${txt(842, 201 + i * 100, l!, 24, INK, 700, "start", "Manrope")}`).join("") },
  { slug: "the-traitors-us-season-5-peacock-january-14-2027", bg: "#1a0b0b", accent: "#fca5a5", kicker: "Season 5 premiere", title: "The Traitors US: Jan. 14", dek: "Episodes 1 and 2 at 9 p.m. ET, 6 p.m. PT, on Peacock.",
    alt: "A calendar page for Thursday, Jan. 14, 2027 beside two clock times, 9 p.m. ET and 6 p.m. PT",
    art: (a) => card(690, 100, 430, 480, "#fff5f5") + `<rect x="690" y="100" width="430" height="92" rx="22" fill="#7f1d1d"/>` + txt(905, 160, "Thursday", 34, "#fff") + txt(905, 345, "14", 170, "#450a0a") + txt(905, 400, "January 2027", 30, MUTE, 700, "middle", "Manrope") + `<rect x="720" y="440" width="180" height="96" rx="16" fill="${a}"/><rect x="910" y="440" width="180" height="96" rx="16" fill="#fee2e2"/>` + txt(810, 500, "9 p.m. ET", 28) + txt(1000, 500, "6 p.m. PT", 28) },
  { slug: "chicago-public-schools-calendar-2027-28-first-day-august-23", bg: "#0c4a6e", accent: "#fde68a", kicker: "Chicago Public Schools 2027-28", title: "First day: Mon., Aug. 23", dek: "Pre-K starts Tue., Aug. 24.",
    alt: "An August 2027 calendar grid with Monday the 23rd and Tuesday the 24th marked for the first days of school",
    art: (a) => card(670, 95, 470, 490) + month(709, 160, 7, 56, a, (d) => (d === 23 ? "#dc2626" : d === 24 ? "#0284c7" : null)) },
  { slug: "colorado-learners-permit-driver-education-january-1-2027", bg: "#14532d", accent: "#bbf7d0", kicker: "Colorado learner's permit", title: "New permit rules from Jan. 1, 2027", dek: "A 30-hour driver education course for applicants 15 to 17.",
    alt: "A card with a large number 30 and the words hours of driver education, ages 15 to 17, from Jan. 1, 2027",
    art: (a) => card(700, 130, 410, 420) + `<circle cx="905" cy="300" r="120" fill="none" stroke="${a}" stroke-width="22"/><path d="M905 180 A120 120 0 1 1 801 360" fill="none" stroke="#15803d" stroke-width="22" stroke-linecap="round"/>` + txt(905, 332, "30", 96) + txt(905, 470, "hours of driver education", 24, INK, 700, "middle", "Manrope") + txt(905, 510, "Ages 15 to 17", 24, MUTE, 700, "middle", "Manrope") },
  { slug: "virginia-driver-education-ages-18-20-january-1-2027", bg: "#312e81", accent: "#c7d2fe", kicker: "Virginia driver's license", title: "Ages 18 to 20: new rule Jan. 1, 2027", dek: "A 90-day permit and driver's ed before a first license.",
    alt: "Two stacked bars reading 90-day learner's permit and driver education, under the heading first license at 18 to 20",
    art: (a) => card(660, 140, 490, 400) + txt(905, 205, "First license at 18 to 20", 28) + `<rect x="700" y="245" width="410" height="110" rx="18" fill="#4338ca"/><rect x="700" y="385" width="410" height="110" rx="18" fill="${a}"/>` + txt(790, 322, "90", 64, "#fff") + txt(870, 312, "day learner's permit", 24, "#fff", 700, "start", "Manrope") + txt(905, 452, "Driver education", 34, "#1e1b4b") },
  { slug: "detroit-auto-show-2027-dates-hours-tickets", bg: "#27272a", accent: "#fca5a5", kicker: "Detroit Auto Show 2027", title: "Public show: Jan. 16 to 24", dek: "Huntington Place, Detroit. Media day is Jan. 14.",
    alt: "A strip of nine numbered day boxes from 16 to 24 for the public days of the Detroit Auto Show in January 2027",
    art: (a) => card(650, 190, 510, 300) + txt(905, 250, "January 2027", 30) + [16, 17, 18, 19, 20, 21, 22, 23, 24].map((d, i) => `<rect x="${674 + i * 52}" y="290" width="46" height="84" rx="10" fill="${i === 0 || i === 8 ? "#dc2626" : "#f4f4f5"}"/>${txt(697 + i * 52, 343, String(d), 22, i === 0 || i === 8 ? "#fff" : INK)}`).join("") + `<rect x="674" y="398" width="462" height="8" rx="4" fill="${a}"/>` + txt(905, 452, "Nine public days", 26, MUTE, 700, "middle", "Manrope") },
  { slug: "f1-2027-pre-season-testing-bahrain-february-24-27-dates", bg: "#450a0a", accent: "#fecaca", kicker: "F1 2027 testing", title: "Bahrain test: Feb. 24 to 27", dek: "The opening race weekend is March 12 to 14.",
    alt: "Four tiles in a two by two grid for Wednesday Feb. 24, Thursday Feb. 25, Friday Feb. 26 and Saturday Feb. 27",
    art: (a) => card(690, 110, 430, 460) + [["Wed.", "24"], ["Thu.", "25"], ["Fri.", "26"], ["Sat.", "27"]].map(([w, d], i) => `<rect x="${720 + (i % 2) * 192}" y="${140 + Math.floor(i / 2) * 200}" width="178" height="186" rx="18" fill="${i === 0 ? "#b91c1c" : "#fef2f2"}"/>${txt(809 + (i % 2) * 192, 190 + Math.floor(i / 2) * 200, `${w} Feb.`, 22, i === 0 ? "#fff" : MUTE, 700, "middle", "Manrope")}${txt(809 + (i % 2) * 192, 285 + Math.floor(i / 2) * 200, d!, 84, i === 0 ? "#fff" : INK)}`).join("") + `<rect x="720" y="540" width="370" height="6" rx="3" fill="${a}"/>` },
  { slug: "forza-horizon-6-ps5-launch-january-26-2027", bg: "#042f2e", accent: "#5eead4", kicker: "Forza Horizon 6 on PS5", title: "PS5 launch: Jan. 26, 2027", dek: "Premium early access starts Jan. 21.",
    alt: "Two rows on a card: early access Jan. 21 in a small row and PS5 launch Jan. 26 in a large highlighted row",
    art: (a) => card(670, 150, 470, 380) + `<rect x="700" y="180" width="410" height="96" rx="16" fill="#f0fdfa"/><rect x="700" y="300" width="410" height="200" rx="18" fill="#0f766e"/>` + txt(724, 240, "Jan. 21", 34, INK, 800, "start") + txt(1086, 238, "Early access", 22, MUTE, 700, "end", "Manrope") + txt(905, 400, "Jan. 26", 92, "#fff") + txt(905, 462, "PS5 launch", 28, a, 700, "middle", "Manrope") },
  { slug: "ghosts-season-6-premiere-january-21-2027-cbs", bg: "#1e1b4b", accent: "#ddd6fe", kicker: "Ghosts season 6", title: "Premiere: Thu., Jan. 21 on CBS", dek: "8:30 p.m. ET, then Mondays at 8 p.m. from Jan. 25.",
    alt: "A clock face with its hands at 8:30 above the line Thursday, Jan. 21, the season 6 premiere time on CBS",
    art: (a) => card(700, 100, 410, 480) + `<circle cx="905" cy="290" r="150" fill="#f5f3ff" stroke="#6d28d9" stroke-width="12"/>` + Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return `<circle cx="${905 + Math.sin(t) * 122}" cy="${290 - Math.cos(t) * 122}" r="6" fill="#6d28d9"/>`; }).join("") + `<line x1="905" y1="290" x2="905" y2="398" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><line x1="905" y1="290" x2="838" y2="320" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><circle cx="905" cy="290" r="12" fill="#6d28d9"/>` + txt(905, 505, "8:30 p.m. ET", 40) + txt(905, 548, "Thu., Jan. 21", 24, MUTE, 700, "middle", "Manrope") },
  { slug: "masters-snooker-2027-dates-alexandra-palace-january-10-17", bg: "#052e16", accent: "#86efac", kicker: "Masters snooker 2027", title: "Jan. 10 to 17 in London", dek: "Alexandra Palace hosts all eight days.",
    alt: "A triangle of fifteen red balls on a green card with the dates Jan. 10 to 17 printed under it",
    art: (a) => card(690, 110, 430, 460, "#15803d") + [1, 2, 3, 4, 5].map((n, r) => Array.from({ length: n }, (_, i) => `<circle cx="${905 + (i - (n - 1) / 2) * 62}" cy="${170 + r * 54}" r="27" fill="#dc2626"/><circle cx="${897 + (i - (n - 1) / 2) * 62}" cy="${162 + r * 54}" r="7" fill="#fca5a5"/>`).join("")).join("") + txt(905, 490, "Jan. 10-17", 56, "#fff") + txt(905, 535, "Alexandra Palace", 26, a, 700, "middle", "Manrope") },
  { slug: "nhl-all-star-game-2027-date-ubs-arena-fan-vote-january-10", bg: "#082f49", accent: "#fdba74", kicker: "NHL All-Star Game 2027", title: "Sat., Feb. 6 at UBS Arena", dek: "The fan vote closes Jan. 10 at 11:59:59 p.m. ET.",
    alt: "A ticket-shaped card with a stub reading Feb. 6 and the words All-Star Game, UBS Arena, fan vote closes Jan. 10",
    art: (a) => `<rect x="650" y="210" width="510" height="260" rx="24" fill="#fff"/><rect x="650" y="210" width="170" height="260" rx="24" fill="#ea580c"/><circle cx="820" cy="210" r="18" fill="#082f49"/><circle cx="820" cy="470" r="18" fill="#082f49"/>` + [250, 290, 330, 370, 410].map((y) => `<rect x="817" y="${y}" width="6" height="22" fill="#082f49"/>`).join("") + txt(735, 318, "FEB.", 34, "#fff") + txt(735, 400, "6", 86, "#fff") + txt(850, 300, "All-Star Game", 36, INK, 800, "start") + txt(850, 345, "UBS Arena", 26, MUTE, 700, "start", "Manrope") + `<rect x="850" y="375" width="280" height="56" rx="12" fill="#ffedd5"/>` + txt(990, 412, "Vote closes Jan. 10", 22, "#9a3412") + `<rect x="650" y="500" width="510" height="6" rx="3" fill="${a}"/>` },
  { slug: "no-tax-on-tips-overtime-2026-return-25000-12500-deduction", bg: "#064e3b", accent: "#a7f3d0", kicker: "Schedule 1-A", title: "Tip deduction: up to $25,000", dek: "Overtime: up to $12,500, or $25,000 on a joint return.",
    alt: "Two bars on a chart, a tall one labeled tips $25,000 and a half-height one labeled overtime $12,500",
    art: (a) => card(690, 100, 430, 480) + `<rect x="740" y="170" width="140" height="320" rx="14" fill="#047857"/><rect x="930" y="330" width="140" height="160" rx="14" fill="${a}"/><rect x="720" y="490" width="370" height="6" rx="3" fill="${INK}"/>` + txt(810, 155, "$25,000", 30) + txt(1000, 315, "$12,500", 30) + txt(810, 540, "Tips", 26, MUTE, 700, "middle", "Manrope") + txt(1000, 540, "Overtime", 26, MUTE, 700, "middle", "Manrope") },
  { slug: "rolex-24-2027-dates-daytona-nbc-tv-january-28-31", bg: "#1c1917", accent: "#fde047", kicker: "Rolex 24 at Daytona", title: "Race week: Jan. 28 to 31, 2027", dek: "The Roar fan event is Jan. 22 to 24.",
    alt: "A ring of 24 tick marks around the number 24 with the dates Jan. 28 to 31 printed beneath it",
    art: (a) => card(700, 100, 410, 480, "#fafaf9") + Array.from({ length: 24 }, (_, i) => { const t = (i * Math.PI) / 12; return `<line x1="${905 + Math.sin(t) * 128}" y1="${280 - Math.cos(t) * 128}" x2="${905 + Math.sin(t) * 158}" y2="${280 - Math.cos(t) * 158}" stroke="${i < 18 ? "#ca8a04" : "#d6d3d1"}" stroke-width="12" stroke-linecap="round"/>`; }).join("") + txt(905, 318, "24", 110) + txt(905, 505, "Jan. 28-31", 40) + txt(905, 548, "hours at Daytona", 24, MUTE, 700, "middle", "Manrope") },
  { slug: "super-bowl-lxi-week-events-2027-los-angeles-schedule", bg: "#3b0764", accent: "#f0abfc", kicker: "Super Bowl LXI week", title: "Super Bowl Experience: Feb. 10-13", dek: "At the Los Angeles Convention Center. Kids 12 and under free.",
    alt: "Four day tiles in a row for Wednesday Feb. 10 through Saturday Feb. 13 under the label Super Bowl Experience",
    art: (a) => card(645, 170, 520, 340) + txt(905, 235, "Super Bowl Experience", 30) + [["Wed.", "10"], ["Thu.", "11"], ["Fri.", "12"], ["Sat.", "13"]].map(([w, d], i) => `<rect x="${672 + i * 119}" y="270" width="107" height="150" rx="14" fill="${i === 3 ? "#7e22ce" : "#faf5ff"}"/>${txt(725 + i * 119, 312, w!, 20, i === 3 ? "#fff" : MUTE, 700, "middle", "Manrope")}${txt(725 + i * 119, 388, d!, 56, i === 3 ? "#fff" : INK)}`).join("") + txt(905, 475, "February 2027", 26, MUTE, 700, "middle", "Manrope") + `<rect x="760" y="530" width="290" height="6" rx="3" fill="${a}"/>` },
  { slug: "windows-server-2016-end-of-support-january-13-2027", bg: "#0f172a", accent: "#7dd3fc", kicker: "Microsoft support dates", title: "Windows Server 2016: Jan. 13, 2027", dek: "Support ends at 6:59:59 a.m. PT that day.",
    alt: "Three stacked server units with status lights, the bottom one red, beside the date Jan. 13, 2027",
    art: (a) => card(680, 120, 450, 440, "#f8fafc") + [0, 1, 2].map((i) => `<rect x="716" y="${160 + i * 92}" width="378" height="76" rx="12" fill="#1e293b"/><circle cx="752" cy="${198 + i * 92}" r="11" fill="${i === 2 ? "#ef4444" : "#22c55e"}"/><rect x="790" y="${188 + i * 92}" width="150" height="8" rx="4" fill="#475569"/><rect x="790" y="${204 + i * 92}" width="96" height="8" rx="4" fill="#475569"/>${[0, 1, 2, 3].map((k) => `<rect x="${980 + k * 24}" y="${180 + i * 92}" width="12" height="36" rx="3" fill="${a}"/>`).join("")}`).join("") + txt(905, 490, "Jan. 13, 2027", 44) + txt(905, 532, "End of support", 24, MUTE, 700, "middle", "Manrope") },
];

const page = (fonts: string, g: Guide) => {
  const r = rng(`guide:${g.slug}`), tilt = (r() * 2 - 1) * 5;
  const dots = Array.from({ length: 22 }, () => `<circle cx="${(560 + r() * 640).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(8 + r() * 26).toFixed(0)}" fill="${g.accent}" opacity="${(0.05 + r() * 0.12).toFixed(2)}"/>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box}html,body{margin:0}body{width:${W}px;height:${H}px;overflow:hidden;background:${g.bg};font-family:Manrope,sans-serif;position:relative}
.k{position:absolute;left:64px;top:110px;font-weight:800;font-size:15px;letter-spacing:.16em;text-transform:uppercase;color:${g.accent}}
.t{position:absolute;left:64px;top:148px;width:540px;font-family:Sora;font-weight:800;color:#fff;line-height:1.05;font-size:60px;letter-spacing:-.01em}
.d{position:absolute;left:64px;top:${g.title.length > 22 ? 420 : 350}px;width:500px;color:#e5e7eb;font-size:21px;line-height:1.4;font-weight:600}
.brand{position:absolute;right:28px;bottom:20px;font-size:13px;font-weight:700;letter-spacing:.06em;color:rgba(255,255,255,.75)}
</style></head><body><svg width="${W}" height="${H}" style="position:absolute;inset:0"><defs><filter id="sh"><feDropShadow dx="0" dy="16" stdDeviation="16" flood-opacity=".35"/></filter></defs>${dots}<g filter="url(#sh)" transform="rotate(${tilt.toFixed(1)} 905 335)">${g.art(g.accent)}</g></svg>
<div class="k">${g.kicker}</div><div class="t">${g.title}</div><div class="d">${g.dek}</div><div class="brand">freshcalendars.com/news</div></body></html>`;
};

/** Draws the calendar-guide heroes (all, or those whose slug contains `only`) and prints each alt text. */
export async function buildGuideHeroes(only?: string): Promise<void> {
  const fonts = await fontFaces();
  const browser = await chromium.launch({ headless: true });
  try {
    for (const g of GUIDES) {
      if (only && !g.slug.includes(only)) continue;
      const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
      await p.setContent(page(fonts, g), { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      const png = await p.screenshot({ type: "png" });
      await p.close();
      const dir = path.join(ROOT, "apps/news/src/assets/news", g.slug);
      await fs.mkdir(dir, { recursive: true });
      await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(dir, `${g.slug}.jpg`));
      await fs.writeFile(path.join(dir, `${g.slug}.hero.json`), `${JSON.stringify({ kind: "custom" }, null, 2)}\n`);
      console.log(`${g.slug}\t${g.alt}`);
    }
  } finally {
    await browser.close();
  }
}

// ── Heroes drawn from a story's own frontmatter (assets.art) ──────────────────────────────────────
// For date stories with no licensed photo of the subject: the writer lists the story's key facts as
// pairs and picks a shape; the palette and the placement come from the slug, so two stories with the
// same shape still differ.
type StoryArt = { kind?: string; title?: string; dek?: string; items?: [string, string][]; palette?: number };
/** [background, accent on the background, strong fill, soft fill] */
const PALETTES: [string, string, string, string][] = [
  ["#0c4a6e", "#fde68a", "#0369a1", "#e0f2fe"], ["#14532d", "#bbf7d0", "#15803d", "#f0fdf4"], ["#312e81", "#c7d2fe", "#4338ca", "#eef2ff"],
  ["#27272a", "#fca5a5", "#dc2626", "#f4f4f5"], ["#450a0a", "#fecaca", "#b91c1c", "#fef2f2"], ["#042f2e", "#5eead4", "#0f766e", "#f0fdfa"],
  ["#1e1b4b", "#ddd6fe", "#6d28d9", "#f5f3ff"], ["#082f49", "#fdba74", "#ea580c", "#fff7ed"], ["#064e3b", "#a7f3d0", "#047857", "#ecfdf5"],
  ["#1c1917", "#fde047", "#ca8a04", "#fefce8"], ["#3b0764", "#f0abfc", "#7e22ce", "#faf5ff"], ["#0f172a", "#7dd3fc", "#0284c7", "#f8fafc"],
  ["#500724", "#fbcfe8", "#be123c", "#fff1f2"], ["#172554", "#fde047", "#1d4ed8", "#eff6ff"], ["#422006", "#fed7aa", "#c2410c", "#fff7ed"],
  ["#134e4a", "#fef08a", "#0d9488", "#f0fdfa"], ["#3f3f46", "#a5f3fc", "#0891b2", "#ecfeff"], ["#4a044e", "#fef3c7", "#a21caf", "#fdf4ff"],
  ["#1a2e05", "#d9f99d", "#4d7c0f", "#f7fee7"], ["#2e1065", "#fecdd3", "#9333ea", "#faf5ff"],
];
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Font size that keeps `s` inside `w` px (Sora bold runs about 0.6 em a character). */
const fit = (s: string, w: number, max: number, ratio = 0.6) => Math.max(14, Math.min(max, Math.floor(w / (ratio * Math.max(1, String(s).length)))));
const KINDS = ["tearoff", "tiles", "timeline", "list", "bars", "ring"];

const storyArt = (a: StoryArt, pal: [string, string, string, string], r: () => number): { svg: string; alt: string } => {
  const [, accent, strong, soft] = pal, items = (a.items ?? []).map(([x, y]) => [esc(x ?? ""), esc(y ?? "")] as [string, string]);
  const dx = Math.round((r() * 2 - 1) * 26), dy = Math.round((r() * 2 - 1) * 22), say = (a.items ?? []).map(([x, y]) => (y ? `${x} ${y}` : x));
  const list = (lead: string) => { let out = lead; for (const [i, t] of say.entries()) { const next = `${out}${i ? ", " : " "}${t}`; if (next.length > 150) break; out = next; } return out; };
  const g = (svg: string) => `<g transform="translate(${dx} ${dy})">${svg}</g>`;
  if (a.kind === "tearoff") {
    const [top, big] = items[0] ?? ["", ""], [bottom, chip] = items[1] ?? ["", ""];
    return { alt: list("A calendar page reading"), svg: g(card(700, 105, 410, 465, soft) + `<rect x="700" y="105" width="410" height="92" rx="22" fill="${strong}"/>` + txt(905, 165, top, fit(top, 370, 34), "#fff")
      + txt(905, big.length <= 2 ? 385 : 360, big, fit(big, 370, big.length <= 2 ? 190 : 110)) + txt(905, 455, bottom, fit(bottom, 370, 34), MUTE, 700, "middle", "Manrope")
      + (chip ? `<rect x="745" y="485" width="320" height="56" rx="14" fill="${strong}"/>${txt(905, 522, chip, fit(chip, 290, 26), "#fff")}` : `<rect x="800" y="510" width="210" height="6" rx="3" fill="${accent}"/>`)) };
  }
  if (a.kind === "tiles") {
    const n = Math.min(items.length, 4), long = Math.max(...items.slice(0, n).map(([, v]) => v.length)) > (n === 2 ? 9 : 6);
    if (long) { // long values read better as stacked rows than as narrow columns
      const h = n === 2 ? 170 : n === 3 ? 126 : 96, y0 = 337 - (n * h + (n - 1) * 12) / 2;
      return { alt: list("Tiles reading"), svg: g(card(650, y0 - 24, 510, n * h + (n - 1) * 12 + 48) + items.slice(0, n).map(([l, v], i) => {
        const y = y0 + i * (h + 12), on = i === 0;
        return `<rect x="670" y="${y}" width="470" height="${h}" rx="18" fill="${on ? strong : soft}"/>${txt(692, y + 34, l, fit(l, 420, 22, 0.56), on ? "#fff" : MUTE, 700, "start", "Manrope")}${txt(692, y + h - 24, v, fit(v, 430, Math.min(56, h - 62)), on ? "#fff" : INK, 800, "start")}`;
      }).join("")) };
    }
    const cols = n === 4 ? 2 : n, rows = n === 4 ? 2 : 1, w = (470 - (cols - 1) * 14) / cols, h = rows === 2 ? 200 : 300, y0 = rows === 2 ? 125 : 185;
    return { alt: list("Tiles reading"), svg: g(card(650, y0 - 30, 510, rows * h + (rows - 1) * 14 + 60) + items.slice(0, n).map(([l, v], i) => {
      const x = 670 + (i % cols) * (w + 14), y = y0 + Math.floor(i / cols) * (h + 14), on = i === 0;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${on ? strong : soft}"/>${txt(x + w / 2, y + 48, l, fit(l, w - 24, 24, 0.56), on ? "#fff" : MUTE, 700, "middle", "Manrope")}${txt(x + w / 2, y + h / 2 + 44, v, fit(v, w - 24, 84), on ? "#fff" : INK)}`;
    }).join("")) };
  }
  if (a.kind === "timeline") {
    const n = Math.min(items.length, 4), gap = n > 1 ? 330 / (n - 1) : 0;
    return { alt: list("A timeline card with"), svg: g(card(660, 110, 490, 460) + (n > 1 ? `<rect x="738" y="175" width="8" height="330" rx="4" fill="${accent}"/>` : "") + items.slice(0, n).map(([d, l], i) =>
      `<circle cx="742" cy="${175 + i * gap}" r="20" fill="${i === n - 1 ? INK : strong}"/>${txt(785, 180 + i * gap, d, fit(d, 330, 38), INK, 800, "start")}${txt(785, 214 + i * gap, l, fit(l, 330, 22, 0.54), MUTE, 700, "start", "Manrope")}`).join("")) };
  }
  if (a.kind === "list") {
    const n = Math.min(items.length, 5), step = 420 / n, cw = Math.max(...items.slice(0, n).map(([c]) => c.length)) > 9 ? 215 : 150; // wider chip for date ranges
    return { alt: list("A list card with"), svg: g(card(655, 105, 500, 470) + items.slice(0, n).map(([c, l], i) => {
      const y = 130 + i * step, hh = step - 14;
      return `${i === 0 ? `<rect x="671" y="${y - 6}" width="468" height="${hh + 12}" rx="16" fill="${accent}"/>` : ""}<rect x="689" y="${y + 6}" width="${cw}" height="${hh - 12}" rx="14" fill="${strong}"/>${txt(689 + cw / 2, y + hh / 2 + 9, c, fit(c, cw - 18, 26), "#fff")}${txt(708 + cw, y + hh / 2 + 8, l, fit(l, 415 - cw, 24, 0.54), INK, 700, "start", "Manrope")}`;
    }).join("")) };
  }
  if (a.kind === "bars") {
    const n = Math.min(items.length, 4), nums = items.slice(0, n).map(([, v]) => Number(String(v).replace(/[^0-9.]/g, "")) || 0), max = Math.max(1, ...nums), min = Math.min(...nums), w = Math.min(130, 380 / n - 20);
    return { alt: list("A bar chart comparing"), svg: g(card(680, 95, 450, 490) + `<rect x="710" y="495" width="390" height="6" rx="3" fill="${INK}"/>` + items.slice(0, n).map(([l, v], i) => {
      const cx = 710 + (390 / n) * (i + 0.5), hh = max > min ? Math.round(110 + ((nums[i]! - min) / (max - min)) * 190) : 220; // from a raised floor, so close values still differ
      return `<rect x="${cx - w / 2}" y="${495 - hh}" width="${w}" height="${hh}" rx="12" fill="${i === 0 ? strong : accent}"/>${txt(cx, 480 - hh, v, fit(v, 390 / n - 8, 28))}${txt(cx, 545, l, fit(l, 390 / n - 8, 24, 0.54), MUTE, 700, "middle", "Manrope")}`;
    }).join("")) };
  }
  const [big, cap] = items[0] ?? ["", ""], [line] = items[1] ?? [""];
  return { alt: list("A ring around"), svg: g(card(700, 100, 410, 480, soft) + `<circle cx="905" cy="285" r="140" fill="none" stroke="${accent}" stroke-width="24"/><path d="M905 145 A140 140 0 1 1 784 355" fill="none" stroke="${strong}" stroke-width="24" stroke-linecap="round"/>`
    + txt(905, 285 + fit(big, 210, 110) * 0.35, big, fit(big, 210, 110)) + txt(905, 500, cap, fit(cap, 370, 38)) + (line ? txt(905, 545, line, fit(line, 370, 24, 0.54), MUTE, 700, "middle", "Manrope") : "")) };
};

/** Draws heroes for the given story slugs from each story's `assets.art` block and prints `slug<TAB>alt`. */
export async function buildStoryHeroes(slugs: string[]): Promise<void> {
  const fonts = await fontFaces(), base = path.join(ROOT, "apps/news/src/content/articles");
  const files = new Map<string, string>();
  for (const y of await fs.readdir(base)) for (const m of await fs.readdir(path.join(base, y))) for (const f of await fs.readdir(path.join(base, y, m))) files.set(f.replace(/\.md$/, ""), path.join(base, y, m, f));
  const browser = await chromium.launch({ headless: true });
  try {
    for (const slug of slugs) {
      const file = files.get(slug);
      if (!file) throw new Error(`${slug}: no story file`);
      const front = parse(/^---\n([\s\S]*?)\n---/.exec(await fs.readFile(file, "utf8"))![1]!) as { assets?: { kicker?: string; art?: StoryArt } };
      const a = front.assets?.art;
      if (!a || !KINDS.includes(a.kind ?? "") || !a.title || !a.items?.length) throw new Error(`${slug}: assets.art needs kind (${KINDS.join(", ")}), title and items`);
      if (a.title.length > 34) throw new Error(`${slug}: assets.art.title is ${a.title.length} characters, at most 34`);
      const r = rng(`story-hero:${slug}`), pal = PALETTES[a.palette ?? Math.floor(r() * PALETTES.length)]!;
      const { svg, alt } = storyArt(a, pal, r);
      const g: Guide = { slug, bg: pal[0], accent: pal[1], kicker: esc(front.assets?.kicker ?? ""), title: esc(a.title), dek: esc(a.dek ?? ""), alt, art: () => svg };
      const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
      await p.setContent(page(fonts, g), { waitUntil: "load" });
      await p.evaluate(() => document.fonts.ready);
      const png = await p.screenshot({ type: "png" });
      await p.close();
      const dir = path.join(ROOT, "apps/news/src/assets/news", slug);
      await fs.mkdir(dir, { recursive: true });
      await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(dir, `${slug}.jpg`));
      await fs.writeFile(path.join(dir, `${slug}.hero.json`), `${JSON.stringify({ kind: "custom" }, null, 2)}\n`);
      console.log(`${slug}\t${alt}`);
    }
  } finally {
    await browser.close();
  }
}
