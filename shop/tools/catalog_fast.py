"""The catalog for spec_pages.py in about 17 minutes instead of 2 hours 40: the shop's own list (100 a page) joined with
Amazon's Creators API (10 products a request) -> .cache/shop/audit/products-now.json, same shape as fetchall.py writes.

  python3 shop/tools/catalog_fast.py              reads both sources
  python3 shop/tools/catalog_fast.py --depot      joins what .cache/shop/depot/ already holds (products.json, categories.json, listings.json)

A product's categories are its own and every parent of them, so a list page still finds the products after a split."""
import datetime as dt, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import ROOT, WORK, call  # noqa: E402
import amazon_creators as amz  # noqa: E402
D = WORK / 'depot'; D.mkdir(exist_ok=True)


def pages(path):
    out, n = [], 1
    while True:
        s, r = call('GET', f'{path}{"&" if "?" in path else "?"}per_page=100&page={n}')
        if s == 429: time.sleep(20); continue
        out += r['data']; time.sleep(1.05)
        if n >= r['meta']['last_page']: return out
        n += 1


def main(depot):
    m = json.load(open(ROOT / 'shop/data/state/asin-map.json'))
    if depot: P, C, L = (json.load(open(D / f)) for f in ('products.json', 'categories.json', 'listings.json'))
    else:
        P, C, L = pages('products?enabled=true'), pages('categories'), {}
        A = [m[str(p['id'])]['asin'] for p in P if str(p['id']) in m]
        for k in range(0, len(A), 10): L.update(amz.items(A[k:k + 10])[0])
    by = {c['id']: c for c in C}; slug = {c['slug']: c for c in C}
    def line(s):
        out, c = [], slug.get(s)
        while c and c['slug'] not in out: out.append(c['slug']); c = by.get(c.get('parent_id') or (c.get('parent') or {}).get('id'))
        return out
    out, day = [], dt.date.today().isoformat()
    for p in P:
        v = m.get(str(p['id'])) or {}; l = L.get(v.get('asin'))
        if not l: continue
        own = line(v.get('cat') or '')
        # until Dec. 2026 a dated planner also sat in "2027 Planners"; since the splits its title says so
        if re.search('planner|appointment', ' '.join(own)) and re.search(r'2027', l['title'] or '') and 'dated-planners' not in own: own.append('dated-planners')
        out.append({'id': p['id'], 'slug': p['slug'], 'title': p['title'], 'link_title': p.get('link_title'), 'author_rating': float(p['author_rating']) if p.get('author_rating') else None, 'categories': [{'slug': s} for s in own],
                    'offers': [{'enabled': 1, 'currency': 'USD', 'title': l['title'] or '', 'features': l['features'], 'price': l['price'], 'price_full': l.get('was'), 'stock_available': l['stock'] in ('IN_STOCK', 'IN_STOCK_SCARCE'), 'price_checked_at': day}]})
    (WORK / 'audit').mkdir(exist_ok=True); json.dump(out, open(WORK / 'audit/products-now.json', 'w')); print(len(out), 'of', len(P), 'products with a listing')


if __name__ == '__main__': main('--depot' in sys.argv)
