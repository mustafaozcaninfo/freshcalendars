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
