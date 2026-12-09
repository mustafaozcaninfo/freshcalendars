"""Read every hidden product that no state file explains, then its Amazon stock -> .cache/shop/audit/disabled-full.json (input of tidy_hidden.py).

  python3 shop/tools/hidden_read.py    about 1.6 s a product; resumable (delete disabled-full.json and disabled-list.json to start fresh)"""
import sys, json, time, os, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fs, amazon_creators as ac
A = '.cache/shop/audit/'
if not os.path.exists(A + 'disabled-list.json'):
    L, page = [], 1
    while True:
        s, d = fs.call('GET', f'products?per_page=100&page={page}&enabled=false'); L += d['data']
        if page >= d['meta']['last_page']: break
        page += 1; time.sleep(1.1)
    json.dump(L, open(A + 'disabled-list.json', 'w'))
    R, p = [], 1
    while True:
        s, d = fs.call('GET', f'redirects?per_page=100&page={p}'); R += d['data']
        if len(d['data']) < 100: break
        p += 1; time.sleep(1.1)
    json.dump(R, open(A + 'redirects.json', 'w'))
L = json.load(open(A + 'disabled-list.json'))
skip = set()
for f in ('pruned.json', 'stock-hidden.json'):
    if os.path.exists('shop/data/state/' + f): skip |= set(map(str, json.load(open('shop/data/state/' + f))))
today = time.strftime('%Y-%m-%d', time.gmtime())
out = A + 'disabled-full.json'; done = json.load(open(out)) if os.path.exists(out) else {}
todo = [p for p in L if str(p['id']) not in skip and str(p['id']) not in done and (p.get('created_at') or '') < today]   # today's imports belong to a running batch
print('unexplained hidden products to read', len(todo), flush=True)
for n, p in enumerate(todo):
    for a in range(5):
        try: s, j = fs.call('GET', f"products/{p['id']}?include=offers,categories,brand")
        except Exception: time.sleep(10); continue
        if s == 429: time.sleep(20); continue
        if s == 200:
            d = j['data']; done[str(p['id'])] = {'id': d['id'], 'title': d['title'], 'slug': d['slug'], 'created_at': d['created_at'], 'updated_at': d['updated_at'], 'has_text': bool(d.get('content')), 'words': len((d.get('content') or '').split()), 'visits': d.get('analytics_visits'), 'rating': d.get('author_rating'),
                                           'cats': [c['slug'] for c in d.get('categories') or []], 'offers': [{k: o.get(k) for k in ('merchant', 'merchant_product_id', 'price', 'in_stock', 'enabled', 'url')} for o in d.get('offers') or []]}
        break
    if n % 25 == 0: json.dump(done, open(out, 'w'))
    time.sleep(1.6)
def asin(v):
    for o in v['offers']:
        x = o.get('merchant_product_id') or ''
        if re.fullmatch(r'B0[A-Z0-9]{8}|\d{9}[\dX]', x): return x
        m = re.search(r'/dp/([A-Z0-9]{10})', o.get('url') or '')
        if m: return m.group(1)
for v in done.values(): v['asin'] = asin(v)
al = sorted({v['asin'] for v in done.values() if v['asin']}); got = {}
for k in range(0, len(al), 50):
    for t in range(6):
        try: r, _ = ac.items(al[k:k + 50]); got.update(r); break
        except Exception: time.sleep(15)
OK = ('IN_STOCK', 'IN_STOCK_SCARCE', 'LEADTIME', 'PREORDER', 'BACKORDER', 'AVAILABLE_DATE')
for v in done.values():
    g = got.get(v['asin']) if v['asin'] else None
    v['live_stock'] = bool(g and g.get('stock') in OK and g.get('price'))
json.dump(done, open(out, 'w'))
print(collections.Counter((('written' if v['has_text'] else 'not written'), ('in stock' if v['live_stock'] else 'no stock')) for v in done.values()))
