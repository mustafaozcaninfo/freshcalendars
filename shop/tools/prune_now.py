"""Early clean of the dead side (the owner's order of Dec. 8, 2026, ahead of the Dec. 20 rule in prune.py).

  python3 shop/tools/prune_now.py            report only
  python3 shop/tools/prune_now.py --apply    hide with a 301 to the category

Hidden: a live product 14 days old or more with no visit (analytics_visits) and no retailer click ever, in a family
named in FAMILIES (top-level category slugs: families under 5 clicks per 100 products, and advent once its season is
over) or in a failed test category named in CATS. Never touched: a product a live guide shows, a product with a rating, a product without a category in the map.
Nothing is deleted: enabled false plus a 301, the record in .cache/shop/audit/pruned.json (state.py carries it), so
`PATCH products/{id} {"enabled": true}` and `DELETE redirects/{id}` bring a page back. Run relink.py --apply afterwards.
Slow on purpose (one write every 2.5 s): the daily routines share the 60 calls a minute."""
import datetime as dt, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call  # noqa: E402
A = '.cache/shop/audit/'; MIN_AGE = 14
FAMILIES = {'journaling-supplies', 'bullet-journals', 'guided-journals', 'holiday-cards-and-gift-wrap', 'patriotic-and-military', 'advent-calendars',
            # the test areas outside the subject, failed at the review of Dec. 21, 2026 (ROUTINES.md, "Back to the subject")
            'home-and-office-devices', 'home-office-furniture-and-storage'}
# Failed test cells that sit inside a family that is not Clean (weekly.md of Dec. 21 and 28, 2026): cleaned by category.
# yearly-wall-planners failed on Dec. 21 but read 16 clicks per 100 in Dec. 21 to 27, so it left the list on Dec. 28.
CATS = {'baby-milestone-cards-and-calendars', 'sand-timers', 'employee-time-clocks', 'wifi-weather-stations', 'wall-clocks-30-inch-and-larger',
        'meal-planner-boards', 'wall-clocks-24-inch', 'moving-gear-wall-clocks', 'dry-erase-calendars-36-x-24', 'chalkboard-calendars',
        'japanese-calendars-2027', 'moon-phase-calendars', 'digital-photo-frames'}


def w(method, path, body=None, wait=1.05):
    for _ in range(6):
        try: s, r = call(method, path, body)
        except Exception: time.sleep(10); continue
        time.sleep(wait)
        if s != 429: return s, r
        time.sleep(25)
    return s, r


def pages(path):
    out, page = [], 1
    while True:
        s, r = w('GET', f'{path}{"&" if "?" in path else "?"}per_page=100&page={page}'); out += r.get('data') or []
        if page >= (r.get('meta') or {}).get('last_page', page): return out
        page += 1


def main(apply):
    today = dt.date.today(); m = json.load(open(A + 'asin-map.json'))
    cats = pages('categories'); byid = {c['id']: c for c in cats}; bys = {c['slug']: c for c in cats}
    def top(slug):
        c = bys.get(slug)
        while c and c.get('parent_id') in byid: c = byid[c['parent_id']]
        return c['slug'] if c else None
    P = [p for p in pages('products?enabled=true') if p.get('enabled')]
    clicked = {str(c['product_id']) for c in pages('analytics/clicks') if c.get('product_id')}
    used = {i for a in pages('articles') if a.get('enabled') for i in re.findall(r'\[product id="(\d+)"\]', a.get('content') or '')}
    age = lambda p: (today - dt.date.fromisoformat(p['created_at'][:10])).days
    dead = [p for p in P if age(p) >= MIN_AGE and not (p.get('analytics_visits') or 0) and str(p['id']) not in clicked | used
            and p.get('author_rating') in (None, '', 0) and (top((m.get(str(p['id'])) or {}).get('cat')) in FAMILIES or (m.get(str(p['id'])) or {}).get('cat') in CATS)]
    by = {}
    for p in dead: c = m[str(p['id'])]['cat']; by[c] = by.get(c, 0) + 1
    print(f'live {len(P)} | clicked ever {len(clicked)} | in guides {len(used)} | to hide {len(dead)}')
    for c, n in sorted(by.items(), key=lambda x: -x[1]): print(f'  {n:4d} {c}')
    if len(dead) > 0.25 * len(P): sys.exit('more than a quarter of the shop: that is a data fault, nothing changed')
    if not apply: return
    done = json.load(open(A + 'pruned.json')) if os.path.exists(A + 'pruned.json') else {}
    for k, p in enumerate(dead):
        i = str(p['id']); c = m[i]['cat']
        s, r = w('PATCH', f'products/{i}', {'enabled': False}, 2.5)
        if s != 200: print('fail', i, s, flush=True); continue
        s2, r2 = w('POST', 'redirects', {'from': '/products/' + p['slug'], 'to': '/categories/' + c}, 2.5)
        done[i] = {'day': today.isoformat(), 'asin': m[i].get('asin'), 'slug': p['slug'], 'cat': c, 'redirect': (r2.get('data') or {}).get('id'), 'why': 'no visit, no click in 14 days or more'}
        if k % 20 == 0: json.dump(done, open(A + 'pruned.json', 'w')); print(k + 1, 'of', len(dead), flush=True)
    json.dump(done, open(A + 'pruned.json', 'w'))
    print('hidden with a 301', len(dead), '| record', len(done), '| cache', call('POST', 'store/clear-cache')[0])


if __name__ == '__main__':
    main('--apply' in sys.argv)
