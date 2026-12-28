"""Daily growth report: retailer clicks by product family, visits by source, the best and the dead categories.

  python3 shop/tools/growth_report.py [days]      default 21; writes shop/reports/daily.md and shop/reports/history.csv

Reads GET analytics/clicks and analytics/visits back to the first day wanted (about 60 to 150 calls) and joins clicks
to categories through .cache/shop/audit/asin-map.json (run state.py pull first). Live counts are the map without the
products in pruned.json and stock-hidden.json (from Dec. 28, 2026; before, hidden products were counted as live). The platform still changes a day's
count for two or three days, so history.csv is rewritten for the whole window on every run. The split that matters:
advent is a season, everything else is the base the daily routines are judged on (README, "Dec. 7: where the clicks
come from")."""
import collections, csv, datetime as dt, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call  # noqa: E402
CLOCKS = {'day-clocks', 'visual-timers', 'sunrise-alarm-clocks', 'alarm-clocks', 'wall-clocks', 'perpetual-calendars'}
FAMS = ['digital calendars', 'planners', 'calendars', 'clocks and timers', 'advent', 'gifts and Christmas', 'journals and supplies', 'unknown']
OWN = {'tr', 'qa'}


def family(s):
    s = s or ''
    if not s: return 'unknown'
    if 'advent' in s or 'countdown' in s: return 'advent'
    if 'gift' in s or 'christmas' in s or 'stocking' in s or 'elf' in s: return 'gifts and Christmas'
    if 'digital' in s and 'calendar' in s: return 'digital calendars'
    if s in CLOCKS or 'clock' in s or 'timer' in s: return 'clocks and timers'
    if 'planner' in s or 'appointment' in s: return 'planners'
    if 'calendar' in s: return 'calendars'
    return 'journals and supplies'


def pull(name, key, first):
    out, page = [], 1
    while True:
        for _ in range(6):
            try: s, r = call('GET', f'analytics/{name}?per_page=100&page={page}')
            except Exception: s = 0; time.sleep(10); continue
            if s == 200: break
            time.sleep(20)
        rows = r.get('data') or []; out += rows
        if not rows or min(x[key][:10] for x in rows) < first or page >= r['meta']['last_page']: break
        page += 1; time.sleep(1.05)
    return [x for x in out if x[key][:10] >= first]


def main(days):
    today = dt.datetime.now(dt.timezone.utc).date(); first = (today - dt.timedelta(days=days)).isoformat()
    m = json.load(open('.cache/shop/audit/asin-map.json'))
    cat = lambda i: (m.get(str(i)) or {}).get('cat')
    C = [c for c in pull('clicks', 'clicked_at', first) if c.get('product_id')]; V = pull('visits', 'first_action_at', first)
    day = collections.defaultdict(collections.Counter)
    for c in C: day[c['clicked_at'][:10]][family(cat(c['product_id']))] += 1
    src = collections.defaultdict(collections.Counter)
    for v in V:
        if v['referrer_type_name'] == 'Direct Entry' and v.get('country_code') in OWN: continue
        d = v['first_action_at'][:10]; s = {'AI Assistant': 'ai', 'Search Engine': 'search'}.get(v['referrer_type_name'], 'other')
        src[d][s] += 1; src[d][s + '_clicked'] += (v.get('events') or 0) > 0
    ds = sorted(d for d in day if d < today.isoformat())       # full days only
    os.makedirs('shop/reports', exist_ok=True)
    with open('shop/reports/history.csv', 'w', newline='') as f:
        wr = csv.writer(f); wr.writerow(['day', 'clicks', 'base (no advent)'] + FAMS + ['ai visits', 'ai clicked', 'search visits', 'search clicked'])
        for d in ds:
            c = day[d]; t = sum(c.values()); wr.writerow([d, t, t - c['advent']] + [c[x] for x in FAMS] + [src[d]['ai'], src[d]['ai_clicked'], src[d]['search'], src[d]['search_clicked']])
    base = lambda d: sum(day[d].values()) - day[d]['advent']
    w1, w0 = ds[-7:], ds[-14:-7]; b1, b0 = sum(map(base, w1)), sum(map(base, w0))
    # the map keeps hidden products (their clicks still need a family); the live counts leave out the recorded hides
    gone = set()
    for n in ('pruned', 'stock-hidden'):
        p = f'.cache/shop/audit/{n}.json'
        if os.path.exists(p): gone |= set(json.load(open(p)))
    live = collections.Counter(v.get('cat') for i, v in m.items() if i not in gone); k7 = collections.Counter(); u7 = collections.defaultdict(set)
    for c in C:
        if c['clicked_at'][:10] in w1: s = cat(c['product_id']) or ''; k7[s] += 1; u7[s].add(c['product_id'])
    # every category's clicks, not only the 25 printed: the morning check reads it for the BACK list (Routine 1 step 3)
    json.dump({'day': today.isoformat(), 'clicks_7d': dict(k7)}, open('.cache/shop/audit/cat-clicks-7d.json', 'w'))
    L = [f'# Shop growth report, {today.isoformat()} (generated, do not edit)', '',
         f'Base clicks (everything except advent), last 7 full days: **{b1}** against {b0} the 7 days before ({(b1 - b0) * 100 // max(b0, 1):+d}%). '
         f'All clicks: {sum(sum(day[d].values()) for d in w1)} against {sum(sum(day[d].values()) for d in w0)}. '
         f'ChatGPT and other assistants: {sum(src[d]["ai"] for d in w1)} visits, {sum(src[d]["ai_clicked"] for d in w1)} clicked a retailer; search engines: {sum(src[d]["search"] for d in w1)} visits.', '',
         "The platform still changes a day's count for two or three days.", '', '## Clicks per day by family', '',
         '| Day | All | Base | ' + ' | '.join(FAMS[:7]) + ' | AI visits | Search visits |', '|---|' + '---:|' * 11]
    for d in ds[-14:]:
        c = day[d]; t = sum(c.values()); L.append(f'| {d} | {t} | {t - c["advent"]} | ' + ' | '.join(str(c[x]) for x in FAMS[:7]) + f' | {src[d]["ai"]} | {src[d]["search"]} |')
    fl = collections.Counter(); fk = collections.Counter()
    for s, n in live.items(): fl[family(s)] += n
    for s, n in k7.items(): fk[family(s)] += n
    L += ['', '## Families, last 7 days', '', '| Family | Live products | Clicks | Clicks per 100 products |', '|---|---:|---:|---:|']
    L += [f'| {x} | {fl[x]} | {fk[x]} | {100 * fk[x] / fl[x]:.1f} |' for x in sorted(FAMS, key=lambda x: -fk[x]) if fl[x]]
    rows = [(s, live[s], k7[s], len(u7[s])) for s in live if s and live[s] >= 10]
    L += ['', '## Categories that earn their place (clicks per product, 10 or more products)', '', '| Category | Live | Clicks | Per product | Products clicked |', '|---|---:|---:|---:|---:|']
    L += [f'| {s} | {n} | {k} | {k / n:.2f} | {100 * u // n}% |' for s, n, k, u in sorted(rows, key=lambda x: -x[2] / x[1])[:25]]
    over = sorted(((s, n) for s, n in live.items() if s and n > 60), key=lambda x: -x[1])
    L += ['', f'## Categories over 60 products ({len(over)}): the crawler sees 60, split these first', '', ', '.join(f'{s} {n}' for s, n in over) or 'none']
    dead = sorted(((s, n) for s, n, k, u in rows if k == 0 and n >= 15), key=lambda x: -x[1])
    L += ['', f'## Categories of 15 or more with no click in 7 days ({len(dead)}, {sum(n for s, n in dead)} products): add nothing here', '', ', '.join(f'{s} {n}' for s, n in dead) or 'none', '']
    open('shop/reports/daily.md', 'w').write('\n'.join(L))
    print('\n'.join(L[:3])); print('written: shop/reports/daily.md, shop/reports/history.csv')


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 21)
