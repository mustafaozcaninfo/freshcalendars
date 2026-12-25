"""Check product text drafts against their retailer listings, then write them to the store and show the products.

A batch lives in one folder under .cache/shop/ (for example .cache/shop/season/):
  products.json   the fetched products (products/{id}?include=offers,categories,brand), each with `_cat` = category slug
  out*.json       agent drafts in the format of the product brief (title, subtitle, specs, sections ...) or {"id", "reject"}

  python3 shop/tools/product_apply.py <folder>            # check only: prints what passes, what fails and why
  python3 shop/tools/product_apply.py <folder> --apply    # write the passing drafts and enable those products

Nothing is written for a draft that fails. Rejected and failing products stay hidden.
Optional files in the folder: prune.json (a list of ids the editor drops) and cats.json ({id: {slug, title}} when a
product was moved to another category). A product already in apply-log.json is not written twice.
"""
import datetime as dt, glob, html, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import WORK, call  # noqa: E402
from more_links import lower_title  # noqa: E402

BAN = re.compile(r"\b(perfect|ultimate|best|must-have|luxury|luxurious|amazing|stunning|elevate[sd]?|journey|effortless(ly)?|game-changer|high-quality|top-notch|ideal|seamless(ly)?|robust|vibrant|boasts?|showcases?|delve|crucial|moreover|furthermore|whether you're|look no further|festive cheer|magic of|we tested|we tried|hands-on)\b", re.I)
LIMITS = {'title': (35, 70), 'link_title': (12, 42), 'subtitle': (70, 165), 'meta_title': (28, 62), 'meta_description': (115, 158), 'summary': (160, 330)}
# The printable that fits each category: (url, sentence with {a} where the link goes)
PRINT = {
    'default': ('https://freshcalendars.com/holidays/', 'For holiday dates, see our {a}holiday dates page</a>.'),
    'advent-calendars': ('https://freshcalendars.com/december-calendars.html', 'Print a free {a}December calendar</a> to mark December 1 to 24 beside it.'),
    'christmas-countdown-calendars': ('https://freshcalendars.com/december-calendars.html', 'A free {a}December calendar</a> shows the same countdown on paper.'),
    'christmas-planners-and-organizers': ('https://freshcalendars.com/december-calendars.html', 'Pair it with a free {a}December calendar</a> for the dates that cannot move.'),
    'wall-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    '12-day-advent-calendars': ('https://freshcalendars.com/december-calendars.html', 'Print a free {a}December calendar</a> to mark the 12 days you choose to open it.'),
    'daily-planners': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> give the month view beside a page per day.'),
    'monthly-planners': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> puts all twelve months on one sheet beside the monthly pages.'),
    'hourly-planners': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> give the month view beside an hourly page.'),
    'family-planners': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> give each person a sheet of their own.'),
    'weekly-planners': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the whole year on one sheet beside the weekly pages.'),
    # Evergreen kinds test (Nov. 27, 2026)
    'chore-charts-for-kids': ('https://freshcalendars.com/monthly-calendars/', 'A free {a}printable monthly calendar</a> beside the chart shows the weeks the chores repeat in.'),
    'kids-routine-and-reward-charts': ('https://freshcalendars.com/monthly-calendars/', 'A free {a}printable monthly calendar</a> gives the longer view next to a daily chart.'),
    'classroom-calendar-pocket-charts': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> give each student a paper copy of the month on the wall.'),
    'countdown-blocks': ('https://freshcalendars.com/holidays/', 'For dates that are fixed, our {a}holiday dates page</a> lists the days to count down to.'),
    'family-wall-calendars': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> give each person a sheet of their own beside the shared one.'),
    'desk-calendars': ('https://freshcalendars.com/monthly-calendars/', 'Free {a}printable monthly calendars</a> cover the same months on Letter or A4 paper.'),
    'dry-erase-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> gives a paper copy of the same year.'),
    # Clocks and digital calendars (Nov. 21, 2026)
    'digital-wall-calendars': ('https://freshcalendars.com/monthly-calendars/', 'A free {a}printable monthly calendar</a> is the paper backup when the screen is off.'),
    'perpetual-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the dates a perpetual calendar leaves out: the weekdays of a whole year.'),
    'countdown-clocks': ('https://freshcalendars.com/holidays/', 'The dates to count down to are on our {a}holiday dates page</a>.'),
    'visual-timers': ('https://freshcalendars.com/monthly-calendars/', 'For the longer view, print a free {a}monthly calendar</a> and block the days the timer counts in minutes.'),
    'talking-clocks': ('https://freshcalendars.com/monthly-calendars/', 'A large-print {a}monthly calendar</a> on the wall beside it shows the days ahead.'),
    'day-clocks': ('https://freshcalendars.com/monthly-calendars/', 'A large-print {a}monthly calendar</a> on the wall beside it shows the days ahead.'),
    'sunrise-alarm-clocks': ('https://freshcalendars.com/when-is/daylight-savings/', 'Mornings shift twice a year: see {a}when daylight saving time starts and ends</a>.'),
    'alarm-clocks': ('https://freshcalendars.com/when-is/daylight-savings/', 'Clocks change twice a year: see {a}when daylight saving time starts and ends</a>.'),
    'wall-clocks': ('https://freshcalendars.com/when-is/daylight-savings/', 'Clocks change twice a year: see {a}when daylight saving time starts and ends</a>.'),
    # Christmas and themed calendars test families (Nov. 23, 2026)
    'stocking-stuffers': ('https://freshcalendars.com/december-calendars.html', 'Print a free {a}December calendar</a> to plan the days left before Christmas morning.'),
    'christmas-craft-kits': ('https://freshcalendars.com/december-calendars.html', 'A free {a}December calendar</a> helps spread the projects over the weeks before Christmas.'),
    'elf-kits': ('https://freshcalendars.com/december-calendars.html', 'Print a free {a}December calendar</a> and write one idea on each night up to December 24.'),
    'christmas-eve-boxes': ('https://freshcalendars.com/when-is/christmas-eve/', 'See {a}when Christmas Eve falls</a> this year and the years after.'),
    'dog-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'cat-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'nature-and-national-park-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'art-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'funny-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'car-and-truck-calendars': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}printable yearly calendar</a> shows the same twelve months on one sheet.'),
    'greeting-card-organizers': ('https://freshcalendars.com/printable-yearly-calendar.html', 'A free {a}yearly calendar</a> on the wall keeps the same birthdays in view.'),
}


def text(s): return re.sub(r'\s+', ' ', s or '').strip()


def check(d, p):
    """Errors for one draft against its product's listing (empty list = pass)."""
    o = p['offers'][0]; listing = (o['title'] + ' ' + ' '.join(o.get('features') or [])).lower().replace(',', '')
    listing += ' ' + ' '.join('0' + x for x in re.findall(r'(?<!\d)\.\d+', listing))  # ".47 in" also matches "0.47"
    e = []
    for k, (lo, hi) in LIMITS.items():
        v = text(d.get(k))
        if not lo <= len(v) <= hi: e.append(f'{k} {len(v)} chars ({lo}-{hi})')
    hl = d.get('highlights') or []; specs = d.get('specs') or []; secs = d.get('sections') or []
    if len(hl) != 5: e.append(f'{len(hl)} highlights')
    if not 5 <= len(specs) <= 9 or any(len(r) != 2 for r in specs): e.append('specs rows')
    elif specs[-1][0].lower() != 'not stated': e.append('last spec row must be "Not stated"')
    if specs and specs[-1][0].lower() == 'not stated':   # the audit of Dec. 25, 2026: a detail called missing that the listing's own lines give
        gap = text(specs[-1][1]).lower()
        if re.search(r'(?<!paper )(?<!page )\bweight\b', gap) and re.search(r'\bweight: ?\d', listing): e.append('"Not stated" names the weight; the listing gives it')
        if re.search(r'^(?:exact |overall |any )?(?:dimensions|size)\b', gap) and re.search(r'\b(?:length|width): ?\d', listing): e.append('"Not stated" names the size; the listing gives dimensions')
    if len(secs) != 3: e.append(f'{len(secs)} sections')
    elif not text(secs[2].get('h')).endswith('?'): e.append('third heading must be a question')
    # Optional: up to two more reader questions, shown after the three sections (question test, Dec. 5, 2026).
    qs = d.get('questions') or []
    if len(qs) > 2: e.append(f'{len(qs)} extra questions (2 at most)')
    for q in qs:
        if not text(q.get('h')).endswith('?'): e.append('an extra question heading does not end with ?')
        if not 35 <= len(text(q.get('p')).split()) <= 95: e.append('an extra answer is outside 40 to 90 words')
    if len({text(x.get('h')).lower() for x in list(secs) + list(qs)}) != len(secs) + len(qs): e.append('a heading is repeated')
    allt = ' '.join([text(d.get(k)) for k in LIMITS] + [text(x) for x in hl] + [text(a) + ' ' + text(b) for a, b in specs if len([a, b]) == 2] + [text(s.get('h')) + ' ' + text(s.get('p')) for s in list(secs) + list(qs)])
    if re.search(r'<[a-z/]', allt): e.append('html in a field')
    if '$' in allt or '—' in allt or '!' in allt: e.append('dollar sign, em dash or exclamation mark')
    m = BAN.search(allt)
    if m: e.append('banned: ' + m.group(0))
    if any(w.lower() not in listing for w in re.findall(r'\b[A-Z]{5,}\b', text(d.get('title')))): e.append('caps word in title that is not a brand in the listing')
    bad = sorted({n for n in re.findall(r'\d+(?:\.\d+)?', allt.replace(',', '')) if n not in listing and n.lstrip('0') not in listing})
    if bad: e.append('numbers not in the listing: ' + ', '.join(bad[:8]))
    # The page answers a detailed question (README, "Page format rule"): the title carries a measured fact when the listing
    # has one, and the first sentence of the summary repeats a fact of the title, so the answer is in the first lines.
    tn = set(re.findall(r'\d+(?:\.\d+)?', text(d.get('title')).replace(',', '')))
    if not tn and re.search(r'\d', o['title']): e.append('title has no number though the listing title has one (size, count, year)')
    first = re.split(r'(?<=[.?])\s', text(d.get('summary')).replace(',', ''))[0]
    if tn and not tn & set(re.findall(r'\d+(?:\.\d+)?', first)): e.append('first sentence of summary repeats no number of the title')
    return e


def body(d, p, cat_slug, cat_title, read_on):
    rows = ''.join(f'<tr><td>{html.escape(text(a))}</td><td>{html.escape(text(b))}</td></tr>' for a, b in d['specs'])
    kind = text(d['link_title'])
    s = d['sections']
    # every advent subcategory (toy, beauty, wooden ...) gets the December calendar line
    url, sent = PRINT.get(cat_slug) or PRINT['advent-calendars' if cat_slug.endswith('advent-calendars') else 'default']
    out = (f'<h3>{html.escape(kind)}: what the listing states</h3>\n<div class="fc-table fc-spec"><table>\n<thead><tr><th>Detail</th><th>What the listing states</th></tr></thead>\n<tbody>\n{rows}\n</tbody>\n'
           f'<caption>Source: the retailer listing, read {read_on}.</caption>\n</table></div>\n')
    out += f'<h3>{html.escape(text(s[0]["h"]))}</h3>\n<p>{html.escape(text(s[0]["p"]))} More options sit in the <a href="https://shop.freshcalendars.com/categories/{cat_slug}">{html.escape(lower_title(cat_title))} category</a>.</p>\n'
    out += f'<h3>{html.escape(text(s[1]["h"]))}</h3>\n<p>{html.escape(text(s[1]["p"]))}</p>\n'
    out += f'<h3>{html.escape(text(s[2]["h"]))}</h3>\n<p>{html.escape(text(s[2]["p"]))} {sent.format(a=f"<a href={chr(34)}{url}{chr(34)}>")}</p>\n'
    for q in d.get('questions') or []:
        out += f'<h3>{html.escape(text(q["h"]))}</h3>\n<p>{html.escape(text(q["p"]))}</p>\n'
    out += '<p>How this page was made: the facts come from the maker listing, collected by the Fresh Calendars team with AI help and checked before publishing. We do not test products by hand.</p>'
    return out


def main(folder, apply):
    folder = WORK / folder if not os.path.isabs(folder) and not os.path.exists(folder) else folder
    P = {p['id']: p for p in json.load(open(os.path.join(folder, 'products.json')))}
    drafts = []
    for f in sorted(glob.glob(os.path.join(folder, 'out*.json'))): drafts += json.load(open(f))
    ok, rej, fail, seen_titles = [], [], [], {}
    for d in drafts:
        p = P.get(d.get('id'))
        if not p: fail.append((d.get('id'), ['unknown id'])); continue
        if d.get('reject'): rej.append((d['id'], d['reject'])); continue
        e = check(d, p)
        t = text(d.get('title')).lower()
        if t in seen_titles: e.append(f'title repeats product {seen_titles[t]}')
        seen_titles.setdefault(t, d['id'])
        o = p['offers'][0]
        if not (o.get('price') and o.get('stock_available')): e.append('no price or stock')
        (fail if e else ok).append((d['id'], e) if e else d)
    print(f'drafts {len(drafts)} | pass {len(ok)} | rejected by the writer {len(rej)} | fail {len(fail)} | no draft {len(P) - len(drafts)}')
    for i, e in fail[:60]: print('  FAIL', i, e[:3])
    json.dump({'pass': [d['id'] for d in ok], 'reject': rej, 'fail': fail}, open(os.path.join(folder, 'check.json'), 'w'), indent=1)
    if not apply: return
    read_on = dt.date.today().strftime('%b. %-d, %Y').replace('May.', 'May')
    lp = os.path.join(folder, 'apply-log.json'); log = json.load(open(lp)) if os.path.exists(lp) else []
    done = {l['id'] for l in log if l['status'] == 200}
    skip = set(json.load(open(os.path.join(folder, 'prune.json')))) if os.path.exists(os.path.join(folder, 'prune.json')) else set()
    cats = json.load(open(os.path.join(folder, 'cats.json'))) if os.path.exists(os.path.join(folder, 'cats.json')) else {}
    for d in ok:
        if d['id'] in done or d['id'] in skip: continue
        p = P[d['id']]; c = cats.get(str(d['id'])) or p['categories'][0]
        payload = {'title': text(d['title']), 'link_title': text(d['link_title']), 'subtitle': text(d['subtitle']), 'meta_title': text(d['meta_title']), 'meta_description': text(d['meta_description']),
                   'summary': text(d['summary']), 'highlights': [text(x) for x in d['highlights']], 'content': body(d, p, c['slug'], c['title'], read_on), 'enabled': True}
        try: s, r = call('PATCH', f"products/{d['id']}", payload)
        except Exception as e: s, r = 0, {'error': repr(e)}   # a dropped connection must not lose the log
        log.append({'id': d['id'], 'status': s, 'slug': (r.get('data') or {}).get('slug') if s == 200 else str(r)[:200], 'cat': c['slug']})
        if len(log) % 20 == 0: json.dump(log, open(lp, 'w'), indent=1)
        time.sleep(1.05)
    json.dump(log, open(lp, 'w'), indent=1)
    print('written and enabled', sum(1 for l in log if l['status'] == 200), '| errors', [l for l in log if l['status'] != 200][:5])
    # no cache clear here: clearing it during a long batch left every page cold and the site answered 502 (Nov. 19, 2026)


if __name__ == '__main__':
    a = sys.argv[1:] or sys.exit(__doc__)
    main(a[0], '--apply' in a)
