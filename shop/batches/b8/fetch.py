"""Find the imported products (a second import call answers 'duplicate' with the product id), read them, write writer inputs."""
import sys, json, time, os, collections
sys.path.insert(0, 'shop/tools')
from fs import call
D = '.cache/shop/b8/'
k = json.load(open(D + 'groups.json')); pre = json.load(open(D + 'pre-existing.json'))
api = {d['asin']: d for d in k if d['asin'] not in pre}
g = collections.defaultdict(list)
for d in api.values(): g[d['_cid']].append(d['asin'])
def probe():
    ids = {}
    for cid, asins in g.items():
        s, r = call('POST', 'products/import-links', {'links': [f'https://www.amazon.com/dp/{a}' for a in asins], 'categories': [cid]}); time.sleep(1.1)
        for l in (r.get('data') or {}).get('links', []):
            if l.get('status') == 'duplicate' and l.get('product_id'): ids[l['asin']] = l['product_id']
    return ids
last, same = -1, 0
for n in range(16):
    ids = probe(); print('probe', n, len(ids), 'of', len(api), flush=True)
    same = same + 1 if len(ids) == last else 0
    if len(ids) >= len(api) - 2 or same >= 3: break
    last = len(ids); time.sleep(150)
out = D + 'products.json'; done = {p['id']: p for p in json.load(open(out))} if os.path.exists(out) else {}
T = {c['slug']: c['title'] for c in json.load(open(D + 'allcats.json'))}
r2 = lambda x: ('%.2f' % float(x)).rstrip('0').rstrip('.')
def facts(a):
    f = []
    if a.get('brand'): f.append('Brand: ' + a['brand'])
    if a.get('model'): f.append('Model: ' + str(a['model']))
    dm = a.get('dims') or {}
    for kk in ('length', 'width', 'height', 'weight'):
        if dm.get(kk):
            v, u = dm[kk].split(' ', 1); f.append(f'{kk.title()}: {r2(v)} {u.lower()}')
    for kk, lab in (('color', 'Color'), ('size', 'Size'), ('unit_count', 'Items in the pack')):
        if a.get(kk) not in (None, ''): f.append(f'{lab}: {a[kk]}')
    return 'Amazon product details for this listing. ' + '; '.join(f) + '.' if f else None
ins, drop = [], collections.Counter()
for asin, i in ids.items():
    a = api[asin]
    if i not in done:
        for _ in range(5):
            s, j = call('GET', f'products/{i}?include=offers,categories,brand'); time.sleep(1.05)
            if s != 429: break
            time.sleep(20)
        if s != 200: drop['get failed'] += 1; continue
        p = j['data']; p['_cat'] = a['_cat']; done[i] = p
    p = done[i]; o = (p.get('offers') or [{}])[0]
    if not (o.get('price') and o.get('stock_available')): drop['no price/stock in shop'] += 1; continue
    b = [x for x in (o.get('features') or a['features']) if not x.startswith('Amazon product details')]
    if len(b) < 3: drop['thin'] += 1; continue
    fx = facts(a)
    if fx: b.append(fx)
    o['features'] = b
    ins.append({'id': i, 'category': {'slug': a['_cat'], 'title': T[a['_cat']]}, 'listing_title': o.get('title') or a['title'], 'bullets': b, 'price_usd': float(o['price'])})
json.dump(list(done.values()), open(out, 'w'))
print('products', len(done), 'inputs', len(ins), dict(drop), flush=True)
ins.sort(key=lambda x: x['category']['slug']); size = 25; n = -(-len(ins) // size)
for q in range(n): json.dump(ins[q*size:(q+1)*size], open(D + f'in{q:02d}.json', 'w'), indent=1)
print('input files', n, collections.Counter(x['category']['slug'] for x in ins))
