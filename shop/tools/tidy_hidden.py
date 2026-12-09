"""One clean of the hidden shelf (main rule, order of work 1; owner's order of Dec. 9, 2026).

  python3 shop/tools/tidy_hidden.py            report
  python3 shop/tools/tidy_hidden.py --apply    do it

Reads .cache/shop/audit/disabled-full.json (every hidden product with no recorded reason: text, offers, categories and
today's Amazon stock) and redirects.json, then:
  reopen  written, in stock on Amazon, hidden with a 301, not in a Clean family: enable it and delete the redirect
  track   written, not in stock: stays hidden with its 301 and goes into stock-hidden.json, so the stock pass lists it when it is back
  delete  never written, never visited, imported before Dec. 8: deleted (no URL was ever live; the next pick imports it again if it passes)
Empty hidden categories named in EMPTY_CATS are deleted too. The record is shop/data/state/tidy-2026-12-09.json."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call
A = '.cache/shop/audit/'
CLEAN = {'journaling-supplies', 'bullet-journals', 'guided-journals', 'holiday-cards-and-gift-wrap', 'patriotic-and-military'}
EMPTY_CATS = (150, 151, 152, 153, 154, 155, 264, 266, 267, 272, 274)
apply = '--apply' in sys.argv
d = json.load(open(A + 'disabled-full.json')); R = {r['from'].rstrip('/'): r for r in json.load(open(A + 'redirects.json'))}
C = {c['slug']: c for c in json.load(open(A + 'cats-now.json'))}; ID = {c['id']: c for c in C.values()}
def top(v):
    c = C.get((v['cats'] or [''])[0])
    while c and c.get('parent_id'): c = ID[c['parent_id']]
    return c['slug'] if c else ''
def w(m, p, b=None):
    for _ in range(5):
        try: s, r = call(m, p, b) if b is not None else call(m, p)
        except Exception: time.sleep(10); continue
        time.sleep(1.3)
        if s != 429: return s, r
        time.sleep(20)
    return 0, {}
reopen = [v for v in d.values() if v['has_text'] and v['live_stock'] and top(v) not in CLEAN and '/products/' + v['slug'] in R]
track = [v for v in d.values() if v['has_text'] and not v['live_stock']]
delete = [v for v in d.values() if not v['has_text'] and not v['visits'] and not v['rating'] and v['created_at'] < '2026-12-08']
print('reopen', len(reopen), '| track', len(track), '| delete', len(delete), '| empty categories', len(EMPTY_CATS))
if not apply: sys.exit()
rp = 'shop/data/state/tidy-2026-12-09.json'; rec = json.load(open(rp)) if os.path.exists(rp) else {'reopened': {}, 'deleted': {}, 'categories_deleted': []}
save = lambda: json.dump(rec, open(rp, 'w'), indent=0, sort_keys=True)
for n, v in enumerate(reopen):
    i = str(v['id'])
    if i in rec['reopened']: continue
    s1, _ = w('PATCH', f"products/{i}", {'enabled': True}); s2, _ = w('DELETE', f"redirects/{R['/products/' + v['slug']]['id']}")
    if s1 == 200: rec['reopened'][i] = {'asin': v['asin'], 'slug': v['slug'], 'cat': (v['cats'] or [''])[0], 'redirect_deleted': s2 in (200, 204)}
    if n % 20 == 0: save(); print('reopen', n, flush=True)
save()
for n, v in enumerate(delete):
    i = str(v['id'])
    if i in rec['deleted']: continue
    s, _ = w('DELETE', f"products/{i}")
    if s in (200, 204): rec['deleted'][i] = v['asin']
    else: print('delete failed', i, s, flush=True)
    if n % 25 == 0: save(); print('delete', n, flush=True)
save()
for c in EMPTY_CATS:
    s, r = w('GET', f'categories/{c}'); x = r.get('data') or {}
    if s == 200 and not x.get('enabled') and not x.get('products_count'):
        s, _ = w('DELETE', f'categories/{c}')
        if s in (200, 204): rec['categories_deleted'].append(x.get('slug'))
save()
hp = 'shop/data/state/stock-hidden.json'; h = json.load(open(hp))
for v in track:
    h.setdefault(str(v['id']), {'asin': v['asin'], 'cat': (v['cats'] or [''])[0], 'day': 'before 2026-12-07', 'redirect': R.get('/products/' + v['slug'], {}).get('id'), 'slug': v['slug']})
json.dump(h, open(hp, 'w'), indent=0, sort_keys=True); json.dump(h, open(A + 'stock-hidden.json', 'w'), indent=0, sort_keys=True)
mp = 'shop/data/state/asin-map.json'; m = json.load(open(mp))
for i, x in rec['reopened'].items(): m[i] = {'asin': x['asin'], 'other': False, 'slug': x['slug'], 'cat': x['cat']}
json.dump(m, open(mp, 'w'), indent=0, sort_keys=True)
print('reopened', len(rec['reopened']), 'deleted', len(rec['deleted']), 'categories', rec['categories_deleted'], 'tracked', len(track), 'cache', call('POST', 'store/clear-cache')[0])
