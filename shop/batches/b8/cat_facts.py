"""Facts files for the category tops of the gift categories (briefs/category-page.md): 14 live products per category with
the retailer's title and bullets, in .cache/shop/b8c/<slug>.facts.json (listing text, never committed).

  python3 shop/batches/b8/cat_facts.py      after post.py; reads .cache/shop/b8*/state.json and products.json"""
import sys, json, glob, os, re, time, shutil
sys.path.insert(0, 'shop/tools')
from fs import call
C = '.cache/shop/b8c/'; os.makedirs(C, exist_ok=True)
shutil.copy('shop/batches/b8/cat_check.py', C + 'check.py')
ids = json.load(open('shop/batches/b8/catids.json')); by = {s: [] for s in ids}
for d in sorted(glob.glob('.cache/shop/b8*/state.json')):
    f = os.path.dirname(d) + '/'
    st = json.load(open(d))['products']; P = {p['id']: p for p in json.load(open(f + 'products.json'))}
    O = {x['id']: x for g in glob.glob(f + 'out*.json') for x in json.load(open(g)) if 'title' in x}
    for i, v in st.items():
        p = P[int(i)]; o = (p.get('offers') or [{}])[0]
        if v['cat'] in by: by[v['cat']].append({'id': int(i), 'name': O[int(i)]['title'], 'slug': v['slug'], 'listing_title': o.get('title'), 'features': o.get('features') or []})
# a category that was live before the batch (teacher gifts): add its older products from the relink snapshot
live = json.load(open('.cache/shop/relink/live.json')) if os.path.exists('.cache/shop/relink/live.json') else []
for s, rows in by.items():
    if len(rows) >= 14: continue
    have = {r['id'] for r in rows}
    for p in live:
        if len(rows) >= 14: break
        m = re.search(r'/categories/([a-z0-9-]+)">See all', p.get('content') or '')
        if not m or m.group(1) != s or p['id'] in have: continue
        st_, j = call('GET', f"products/{p['id']}?include=offers"); time.sleep(1.05)
        o = ((j.get('data') or {}).get('offers') or [{}])[0]
        if st_ == 200 and j['data'].get('enabled') and o.get('price') and o.get('stock_available') and len(o.get('features') or []) >= 3:
            rows.append({'id': p['id'], 'name': j['data']['title'], 'slug': j['data']['slug'], 'listing_title': o.get('title'), 'features': o['features']})
for s, rows in by.items():
    rows.sort(key=lambda r: r['id']); k = max(1, len(rows) // 14); pick = rows[::k][:14]   # spread over the category
    st_, j = call('GET', f'categories/{ids[s]}'); time.sleep(1.05); c = j['data']
    json.dump({'category': c['title'], 'slug': s, 'content_top_now': re.sub(r'<!--fc-cattop-->.*?<!--/fc-cattop-->\s*', '', c.get('content_top') or '', flags=re.S),
               'products_in_category': len(rows), 'products': pick}, open(C + s + '.facts.json', 'w'), indent=1)
    print(s, 'live', len(rows), 'in facts', len(pick))
