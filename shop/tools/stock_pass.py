"""Daily stock pass: find enabled products Amazon no longer sells and take them off the shelf.

  python3 shop/tools/stock_pass.py            report only
  python3 shop/tools/stock_pass.py --apply    hide the dead ones (with a 301 to their category) and report

How it decides. Every enabled product's ASIN is looked up with the Creators API (10 a call, about
12 minutes for 6,000 products). A product is "dead today" when Amazon returns no item, no featured
offer, no price or OUT_OF_STOCK (LEADTIME, a later ship date, counts as sold), or when the shop holds no
offer for it at all (such a page shows a placeholder image), or when Amazon's only picture is its blank GIF. A product sold only by another retailer is skipped. One bad day can be a seller between shipments, so a product is hidden
only on its second dead day in a row (strikes are kept in .cache/shop/audit/stock-strikes.json).

What it never does. A product that a live article shows with a [product id="N"] shortcode is not
hidden: hiding it would leave an empty pick. It is listed under ARTICLES so the article can be fixed
first (shop-article skill, section 8). Nothing is reopened automatically either: a hidden product that
is back in stock is listed under BACK for a person to decide.

Files (all under .cache/shop/audit/, not in git): asin-map.json (id -> asin, slug, category; new
products are read from the API once), stock-strikes.json, stock-pass-<date>.json (the day's result).
"""
import datetime as dt, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import WORK, call  # noqa: E402
import amazon_creators as ac  # noqa: E402

A = WORK / 'audit'
MAP, STRIKES, HIDDEN = A / 'asin-map.json', A / 'stock-strikes.json', A / 'stock-hidden.json'
load = lambda p, d: json.load(open(p)) if p.exists() else d
NO_IMAGE = '/I/01RmK+J4pJL'   # Amazon's own 60 x 40 blank GIF, returned when a listing has no picture (found Nov. 28, 2026)


def get(path):
    for _ in range(6):
        s, r = call('GET', path); time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def write(method, path, body):
    for _ in range(5):
        s, r = call(method, path, body); time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def entry(p):
    """The Amazon offer when there is one; asin None means the product has no offer at all (its page shows a
    placeholder image); 'other' marks a product sold only by another retailer, which this pass leaves alone."""
    offs = p.get('offers') or []
    am = next((o for o in offs if o.get('merchant') == 'amazon' and o.get('merchant_product_id')), None)
    return {'asin': am['merchant_product_id'] if am else None, 'other': bool(offs) and not am, 'slug': p['slug'], 'cat': p['categories'][0]['slug']}


def asin_map():
    """Enabled products with their ASIN. Seeds from products-now.json, reads only new ids from the API."""
    m = load(MAP, {})
    if not m and (A / 'products-now.json').exists():
        for p in json.load(open(A / 'products-now.json')):
            if p.get('categories'): m[str(p['id'])] = entry(p)
    live, page = {}, 1
    while True:
        s, r = get(f'products?per_page=100&page={page}&enabled=true')
        for p in r.get('data', []): live[str(p['id'])] = p['slug']
        if page >= (r.get('meta') or {}).get('last_page', page): break
        page += 1
    for i in [i for i in live if i not in m]:
        s, r = get(f'products/{i}?include=offers,categories')
        d = r.get('data') or {}
        if s == 200 and d.get('categories'): m[i] = entry(d)
    for i in live:
        if i in m: m[i]['slug'] = live[i]
    json.dump(m, open(MAP, 'w'))
    return m, set(live)


def in_articles():
    used, page = {}, 1
    while True:
        s, r = get(f'articles?per_page=100&page={page}')
        for a in r.get('data', []):
            if a.get('enabled'):
                for i in re.findall(r'\[product id="(\d+)"\]', a.get('content') or ''): used.setdefault(i, []).append(a['slug'])
        if page >= (r.get('meta') or {}).get('last_page', page): break
        page += 1
    return used


def main(apply):
    today = dt.date.today().isoformat()
    m, live = asin_map()
    known = live & set(m)
    dead = {i: 'no offer in the shop' for i in known if not m[i]['asin'] and not m[i].get('other')}
    ids = sorted((i for i in known if m[i]['asin']), key=int); checked = 0; prices = {}
    for k in range(0, len(ids), 10):
        chunk = ids[k:k + 10]
        got, err = ac.items([m[i]['asin'] for i in chunk])
        if any('status' in e for e in err): continue   # the call itself failed: no verdict for these ten today
        checked += len(chunk)
        prices.update({a: {k: d.get(k) for k in ('price', 'was', 'stock')} for a, d in (got or {}).items()})
        for i in chunk:
            d = (got or {}).get(m[i]['asin'])
            if not d: dead[i] = 'not returned'
            elif d.get('stock') not in ('IN_STOCK', 'IN_STOCK_SCARCE', 'LEADTIME', 'PREORDER', 'BACKORDER', 'AVAILABLE_DATE'): dead[i] = str(d.get('stock') or 'no offer')
            elif not d.get('price'): dead[i] = 'no price'
            elif NO_IMAGE in (d.get('image') or ''): dead[i] = 'no image on Amazon'
    json.dump({'day': today, 'prices': prices}, open(A / 'amazon-now.json', 'w'))   # price_sync.py reads it
    if checked < 0.9 * len(ids): sys.exit(f'only {checked} of {len(ids)} products could be checked; nothing changed')
    if len(dead) > 0.08 * len(ids): sys.exit(f'{len(dead)} of {len(ids)} read as dead, more than 8%: that is an API fault, not stock; nothing changed')
    strikes = load(STRIKES, {})
    strikes = {i: {'n': strikes.get(i, {}).get('n', 0) + (0 if strikes.get(i, {}).get('day') == today else 1), 'day': today, 'why': why} for i, why in dead.items()}
    json.dump(strikes, open(STRIKES, 'w'))
    used = in_articles()
    arts = {i: used[i] for i in dead if i in used}
    hide = [i for i in dead if i not in used and strikes[i]['n'] >= 2]
    first = [i for i in dead if i not in used and strikes[i]['n'] < 2]
    hidden = load(HIDDEN, {})
    done = []
    if apply:
        for i in hide:
            s, r = write('PATCH', f'products/{i}', {'enabled': False})
            if s != 200: print('hide failed', i, s); continue
            s2, r2 = write('POST', 'redirects', {'from': '/products/' + m[i]['slug'], 'to': '/categories/' + m[i]['cat']})
            hidden[i] = {'day': today, 'asin': m[i]['asin'], 'slug': m[i]['slug'], 'cat': m[i]['cat'], 'redirect': (r2.get('data') or {}).get('id')}
            done.append(i)
        if done: call('POST', 'store/clear-cache')
        json.dump(hidden, open(HIDDEN, 'w'))
    back = []
    old = [i for i in hidden if i not in done and hidden[i].get('asin')]
    for k in range(0, len(old), 10):
        got, err = ac.items([hidden[i]['asin'] for i in old[k:k + 10]])
        back += [i for i in old[k:k + 10] if (got or {}).get(hidden[i]['asin'], {}).get('stock') in ('IN_STOCK', 'IN_STOCK_SCARCE') and (got or {})[hidden[i]['asin']].get('price')]
    out = {'day': today, 'checked': checked, 'dead_today': len(dead), 'hidden_now': done, 'would_hide': [] if apply else hide, 'first_strike': first,
           'articles': arts, 'back_in_stock': back}
    json.dump(out, open(A / f'stock-pass-{today}.json', 'w'), indent=1)
    print(f"checked {checked} | dead today {len(dead)} | {'hidden' if apply else 'would hide'} {len(done) if apply else len(hide)} | first strike {len(first)} | in live articles {len(arts)} | hidden earlier and back in stock {len(back)}")
    for i, sl in sorted(arts.items(), key=lambda x: int(x[0])): print(f"ARTICLES product {i} ({dead[i]}) is shown in: {', '.join(sorted(set(sl)))}")
    for i in back: print(f"BACK product {i} /products/{hidden[i]['slug']}")


if __name__ == '__main__':
    main('--apply' in sys.argv)
