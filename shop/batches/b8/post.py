"""After apply: slugs from titles, category moves, cache clear, state file, IndexNow. Usage: post.py <folder>"""
import sys, json, glob, re, time, urllib.request
sys.path.insert(0, 'shop/tools')
from fs import call
D = sys.argv[1].rstrip('/') + '/'
T = {c['slug']: c for c in json.load(open('.cache/shop/b8/allcats.json'))}
o = {x['id']: x for f in sorted(glob.glob(D + 'out*.json')) for x in json.load(open(f)) if 'title' in x}
cat = {p['id']: p['_cat'] for p in json.load(open(D + 'products.json'))}
nocat = {p['id'] for p in json.load(open(D + 'products.json')) if not p.get('categories')}
log = {int(x['id'] if isinstance(x, dict) else x) for x in json.load(open(D + 'apply-log.json')) if not isinstance(x, dict) or x.get('status') == 200}
slug = lambda t: re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', t.lower().replace('&', 'and'))).strip('-')[:90].strip('-')
def w(method, path, body):
    for _ in range(5):
        s, r = call(method, path, body); time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r
seen, state = set(), {}
for i, x in o.items():
    if i not in log: continue
    sl = slug(x['title'])
    while sl in seen: sl += '-' + str(i)
    seen.add(sl)
    s, r = w('PATCH', f'products/{i}', {'slug': sl}); got = (r.get('data') or {}).get('slug') if s == 200 else None
    c = cat[i]
    if i in nocat and not x.get('move'):
        w('POST', f'products/{i}/categories', {'category_ids': [T[c]['id']]})
    if x.get('move') in T and x['move'] != c:
        s2, r2 = w('POST', f'products/{i}/categories', {'category_ids': [T[x['move']]['id']]}); c = x['move']
    state[str(i)] = {'slug': got or sl, 'cat': c}
json.dump({'published_at': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), 'products': state}, open(D + 'state.json', 'w'), indent=1)
print('cache', call('POST', 'store/clear-cache')[0], 'products', len(state))
H = 'https://shop.freshcalendars.com'; key = open('shop/indexnow-key.txt').read().strip()   # public by design: the shop serves it at /<key>.txt
urls = [f"{H}/products/{v['slug']}" for v in state.values()] + sorted({f"{H}/categories/{v['cat']}" for v in state.values()})
body = json.dumps({'host': 'shop.freshcalendars.com', 'key': key, 'keyLocation': f'{H}/{key}.txt', 'urlList': urls}).encode()
print('indexnow', urllib.request.urlopen(urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=60).status, len(urls))
