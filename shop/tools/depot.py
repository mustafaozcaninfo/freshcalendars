"""The depot: guides and product pages written ahead of time and kept off the shop until the owner releases them.

What sits in shop/depot/ (git) is our own text only: no listing text, no key. Nothing here is live, and no command
except `release` writes to the shop. `release` refuses while shop/depot/STATUS.json says "hold".

  python3 shop/tools/depot.py check <slug> [...] | --all     fill the prices from the local listings, run every rule
  python3 shop/tools/depot.py render <slug> [--live]         the finished draft in .cache/shop/depot/render/<slug>.json
  python3 shop/tools/depot.py find '<json spec>'             products of the shop that match (for picking guide products)
  python3 shop/tools/depot.py list                           what is stored, by lane, and what is released
  python3 shop/tools/depot.py release <slug> [...]           publish guides (only after the owner's word)
  python3 shop/tools/depot.py pcheck <file> [...]            check stored product pages against their listings
  python3 shop/tools/depot.py stage <category> <folder>      a batch.py folder for the stored products of one category, with
                                                             the price and stock of today (a new category is created
                                                             hidden); then `batch.py fetch <folder>`
  python3 shop/tools/depot.py fill <folder>                  after the fetch: the stored texts as outNN.json, ready for
                                                             product_apply.py and `batch.py post` (ROUTINES.md, "The depot")
  python3 shop/tools/depot.py cats <slug> [...]              stored category tops (shop/depot/categories/) with the stock of
                                                             today, ready for `cat_top.py check` and `apply --apply`

Stored products sit in shop/depot/products/<category>.json, one object per ASIN in the format of briefs/product-page.md
with "asin" in place of "id". Their listing text stays in .cache/ and is read again from Amazon by `stage`.

A stored guide is an article draft (shop-article skill) with three additions, so that it does not go stale on the shelf:
  {{price:ID}}      today's price of product ID, "$19.99"          only inside a table
  {{each:ID:N}}     that price divided by N, "$1.67"               only inside a table
  {{checked}}       the day the prices were read, "Dec. 24, 2026"
A <tbody data-sort="price"> is sorted by the row's first {{price:ID}}, lowest first, on the day it is rendered.
"band": [low, high] in a price guide is checked against the price of the day."""
import datetime as dt, json, os, re, sys, time
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import ROOT, WORK, call  # noqa: E402
import article_check as ac  # noqa: E402

DEPOT = ROOT / 'shop' / 'depot'; G = DEPOT / 'guides'; LOCAL = WORK / 'depot'; OUT = LOCAL / 'render'
STATUS = DEPOT / 'STATUS.json'
MON = 'Jan. Feb. March April May June July Aug. Sept. Oct. Nov. Dec.'.split()


def day(d): return f'{MON[d.month - 1]} {d.day}, {d.year}'


def shelf():
    """{id: {title, slug, url, cat, listing, features, price, stock, brand ...}} from the local pulls (no API call)."""
    m = json.load(open(ROOT / 'shop/data/state/asin-map.json')); L = json.load(open(LOCAL / 'listings.json'))
    P = {p['id']: p for p in json.load(open(LOCAL / 'products.json'))}; out = {}
    for i, v in m.items():
        p, l = P.get(int(i)), L.get(v.get('asin'))
        if p and l: out[int(i)] = {'id': int(i), 'title': p['title'], 'slug': p['slug'], 'cat': v.get('cat'), 'score': p.get('author_rating'), 'asin': v['asin'],
                                   **{k: l.get(k) for k in ('parent', 'brand', 'price', 'stock', 'rank', 'dims', 'features', 'unit_count')}, 'listing': l.get('title')}
    return out


def in_stock(p): return p['stock'] in ('IN_STOCK', 'IN_STOCK_SCARCE') and p['price']


def find(spec):
    """spec: {"cats": [...], "must": regex, "not": regex, "min": 0, "max": 999, "per_brand": 3, "limit": 40}. One row per parent listing."""
    s = json.loads(spec); rows, par, br = [], set(), {}
    must, no = (re.compile(s[k], re.I | re.S) if s.get(k) else None for k in ('must', 'not'))
    for p in sorted(shelf().values(), key=lambda p: p['rank'] or 9e9):
        t = f"{p['title']} {p['listing']} {' '.join(p['features'] or [])}"
        if s.get('cats') and p['cat'] not in s['cats']: continue
        if not in_stock(p) or not s.get('min', 0) <= float(p['price']) <= s.get('max', 1e9): continue
        if must and not must.search(t) or no and no.search(t): continue
        if p['parent'] and p['parent'] in par: continue
        b = (p['brand'] or p['listing'].split()[0]).lower(); br[b] = br.get(b, 0) + 1
        if br[b] > s.get('per_brand', 3): continue
        par.add(p['parent']); rows.append(p)
    print(len(rows), 'match')
    for p in rows[:s.get('limit', 40)]: print(p['id'], f"${float(p['price']):.2f}", f"rank {p['rank']}", p['cat'], '|', p['title'], '|', f"score {p['score']}" if p['score'] else '')


def render(d, live=False):
    """The draft with today's numbers in it, and the problems found on the way."""
    c, bad, price = d['content'], [], {}
    S = {} if live else shelf()
    for i in d['products']:
        if live:
            from article_prices import offer
            v, why, _ = offer(i)
        else: v, why = (float(S[i]['price']), '') if i in S and in_stock(S[i]) else (None, 'not on the shelf or out of stock')
        if v is None: bad.append(f'product {i}: {why}')
        else: price[i] = v
    lo, hi = d.get('band') or (0, 1e9)
    bad += [f'product {i} at ${v:.2f} is outside the band' for i, v in price.items() if not lo <= v <= hi]
    for chunk in re.split(r'<table\b.*?</table>', c, flags=re.S | re.I):
        if re.search(r'\{\{(price|each):', chunk): bad.append('a price placeholder outside a table')
    if re.search(r'\$\s?\d', re.sub(r'(?:under|below|over|to|and|from) \$\d+|\$\d+ (?:or less|and under|to|and)', '', ac.text_of(c), flags=re.I)): bad.append('a typed dollar amount: use {{price:ID}}')

    def order(m):
        rows = re.findall(r'<tr\b.*?</tr>', m.group(2), re.S)
        key = lambda r: price.get(int((re.search(r'\{\{price:(\d+)', r) or [0, 0])[1]), 9e9)
        return m.group(1) + '\n'.join(sorted(rows, key=key)) + m.group(3)
    c = re.sub(r'(<tbody data-sort="price">)(.*?)(</tbody>)', order, c, flags=re.S).replace('<tbody data-sort="price">', '<tbody>')
    fill = lambda i, n: f'${price[i] / n:,.2f}' if i in price else '?'
    c = re.sub(r'\{\{price:(\d+)\}\}', lambda m: fill(int(m[1]), 1), c)
    c = re.sub(r'\{\{each:(\d+):(\d+(?:\.\d+)?)\}\}', lambda m: fill(int(m[1]), float(m[2])), c)
    today = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).date()
    c = c.replace('{{checked}}', day(today))
    if '{{' in c: bad.append('unknown placeholder: ' + c[c.find('{{'):][:40])
    return {**d, 'content': c, 'price_checked': today.isoformat(), 'refresh_by': (today + dt.timedelta(days=30)).isoformat()}, bad


def links(d):
    """Every internal link of the draft must point to a live page (local pulls and the registry)."""
    P = {p['slug'] for p in json.load(open(LOCAL / 'products.json'))}; C = {c['slug'] for c in json.load(open(LOCAL / 'categories.json')) if c.get('enabled', True)}
    A = {r['slug'] for r in ac.load(ac.REGISTRY, []) if r.get('enabled') is not False}; bad = []
    for u in re.findall(r'href="(?:https://shop\.freshcalendars\.com)?/((?:products|categories|articles)/[^"#?]+)', d['content']):
        k, s = u.split('/', 1)
        if s.strip('/') not in {'products': P, 'categories': C, 'articles': A}[k]: bad.append('dead link /' + u)
    for u in set(re.findall(r'href="(https://freshcalendars\.com/[^"#?]*)', d['content'])):
        if u not in FC: bad.append('freshcalendars.com page not on the allowed list: ' + u)
    return bad


FC = {'https://freshcalendars.com/' + x for x in ('', 'monthly-calendars/', 'holidays/', 'printable-yearly-calendar.html', 'printable-weekly-calendar.html', 'blank-calendars.html',
      '2027-calendar/', '2028-calendar/', 'january-2027-calendar/', 'february-2027-calendar/', 'march-2027-calendar/', 'july-2027-calendar/', 'printable-school-calendar.html',
      'printable-monday-start-calendar.html', 'print-guide.html', 'when-is/daylight-savings/', 'when-is/new-years-day/', 'calendar-tools/', 'page/school-holidays/')}


def twins(d, others):
    """Overlap with the other stored guides: the corpus check of article_check.py covers the live ones only."""
    e, ids = [], set(d['products']); mine = ac.shingles(ac.text_of(d['content']))
    h2 = lambda x: {ac.text_of(h).lower() for h in re.findall(r'<h2\b[^>]*>(.*?)</h2>', x['content'], re.S | re.I)}
    for o in others:
        if o['slug'] == d['slug']: continue
        b = set(o['products'])
        if o['type'] == d['type'] and len(ids & b) / len(ids | b) > 0.6: e.append(f'products overlap stored guide {o["slug"]} ({len(ids & b)}/{len(ids | b)})')
        if o['primary_query'].lower() == d['primary_query'].lower() or (o['cluster'], o['type']) == (d['cluster'], d['type']): e.append(f'same query or cluster as stored guide {o["slug"]}')
        if {h for h in h2(o) & h2(d) if len(h.split()) > 3}: e.append(f'H2 reused from stored guide {o["slug"]}: {sorted(h2(o) & h2(d))[0]}')
        if mine and len(mine & ac.shingles(ac.text_of(o['content']))) / len(mine) > 0.08: e.append(f'over 8% of 8-word runs shared with stored guide {o["slug"]}')
    return e


def check(slugs):
    every = [json.loads(f.read_text()) for f in sorted(G.glob('*.json')) if ac.load(f, None)]
    names = [d['slug'] for d in every] if slugs == ['--all'] else slugs; fails = 0; OUT.mkdir(parents=True, exist_ok=True)
    for s in names:
        d = ac.load(G / f'{s}.json', None)
        if not d: print('FAIL', s, 'no valid JSON'); fails += 1; continue
        r, bad = render(d); f = OUT / f'{s}.json'; f.write_text(json.dumps(r))
        res = ac.check(str(f)); bad += [m for k, m in res if k == 'FAIL'] + links(d) + twins(d, every)
        n = len(re.findall(r'<h[23]\b[^>]*>[^<]*\?\s*</h[23]>', d['content'], re.I))
        if n < 4: bad.append(f'{n} question headings (4 or more)')
        if len(ac.text_of(r['content']).split()) < 1100: bad.append('under 1,100 words')
        if not 30 <= len(d.get('subtitle') or '') <= 92 or '$' in (d.get('subtitle') or ''): bad.append('subtitle: 30 to 92 characters, no prices')
        fails += bool(bad); print('FAIL' if bad else 'PASS', s, *(f'\n   - {b}' for b in bad), *(f'\n   ~ {m}' for k, m in res if k == 'WARN'))
    print(f'{len(names) - fails} pass, {fails} fail'); sys.exit(1 if fails else 0)


def release(slugs):
    st = json.loads(STATUS.read_text())
    # "allowed": guides the owner released by name while the rest of the depot stays on hold
    shut = [] if st.get('state') == 'released' else [x for x in slugs if x not in st.get('allowed', [])]
    if shut: sys.exit(f'On hold, the owner has not released: {", ".join(shut)} (shop/depot/STATUS.json). Nothing was published.')
    import article_publish as ap
    for s in slugs:
        r, bad = render(json.loads((G / f'{s}.json').read_text()), live=True)
        if bad: print('SKIP', s, bad); continue
        OUT.mkdir(parents=True, exist_ok=True); f = OUT / f'{s}.json'; f.write_text(json.dumps(r))
        try: ap.main(str(f), False)
        except SystemExit as e: print('SKIP', s, e); continue
        st.setdefault('guides_live', {})[s] = r['price_checked']; STATUS.write_text(json.dumps(st, indent=1) + '\n'); time.sleep(2)


PROD = DEPOT / 'products'


def held(): return ac.load(STATUS, {}).get('state') != 'released'


def pcheck(files):
    """product_apply.py's check, with the listing taken from the local pick instead of the shop."""
    import batch, product_apply as pa
    X = {d['asin']: d for d in json.load(open(LOCAL / 'picks.json'))}; now = ac.load(LOCAL / 'depot-now.json', {}); bad = n = rej = 0; seen = {}
    for f in files:
        for d in json.load(open(f)):
            if d.get('reject'): rej += 1; continue
            x = X.get(d.get('asin')); o = {'title': x['title'], 'features': x['bullets'] + [batch.facts(now.get(x['asin']) or {}) or '']} if x else None   # the field line batch.py adds at release
            e = pa.check(d, {'offers': [o]}) if x else ['unknown asin']
            if len(d.get('questions') or []) != 2: e.append('needs exactly 2 questions')
            t = (d.get('title') or '').lower()
            if t in seen: e.append('title repeats ' + seen[t])
            seen[t] = d.get('asin')
            if e: bad += 1; print('FAIL', d.get('asin'), e[:4])
            else: n += 1
    print('pass', n, 'fail', bad, 'rejected', rej); sys.exit(1 if bad else 0)


def stage(cat, folder):
    if held(): sys.exit('The depot is on hold: the owner has not released it (shop/depot/STATUS.json).')
    import amazon_creators as am, batch
    folder = folder.rstrip('/') + '/'; os.makedirs(folder, exist_ok=True); cell = json.loads((DEPOT / 'cells.json').read_text())['cells'][cat]
    want = [d['asin'] for d in json.loads((PROD / f'{cat}.json').read_text()) if not d.get('reject')]; have = batch.known()
    got, _ = am.items([a for a in want if a not in have]); keep = [d for d in got.values() if in_stock(d)]
    json.dump([{'cat': cat, 'want': len(keep), 'belongs': cell['belongs'], 'queries': [], **{k: cell[k] for k in ('cid', 'new') if cell.get(k)}}], open(folder + 'plan.json', 'w'), indent=1)
    if not cell.get('cid'):      # a new category: created hidden, batch.py post and the category top come before it is shown
        batch.mkcat(folder); cells = json.loads((DEPOT / 'cells.json').read_text()); cell['cid'] = json.load(open(folder + 'plan.json'))[0]['cid']
        cells['cells'][cat]['cid'] = cell['cid']; (DEPOT / 'cells.json').write_text(json.dumps(cells, indent=1) + '\n')
    for d in keep: d['_cat'], d['_cid'] = cat, cell['cid']
    json.dump(keep, open(folder + 'groups.json', 'w'), indent=1); print(cat, 'stored', len(want), 'in stock today', len(keep), '| next: batch.py fetch', folder)


def fill(folder):
    folder = folder.rstrip('/') + '/'; ids = {p['_asin']: p['id'] for p in json.load(open(folder + 'products.json'))}; cats = {c['cat'] for c in json.load(open(folder + 'plan.json'))}
    out = [{'id': ids[d['asin']], **{k: v for k, v in d.items() if k != 'asin'}} for c in cats for d in json.loads((PROD / f'{c}.json').read_text()) if d['asin'] in ids and not d.get('reject')]
    json.dump(out, open(folder + 'out00.json', 'w'), indent=1); print('out00.json', len(out), 'of', len(ids), '| next: batch.py precheck, cats, product_apply.py, batch.py post')


def cats(slugs):
    if held(): sys.exit('The depot is on hold: the owner has not released it (shop/depot/STATUS.json).')
    import cat_top
    for s in slugs:
        o = json.loads((DEPOT / 'categories' / f'{s}.json').read_text()); rows = []
        if o.get('new'):   # written before its products had a page: Amazon numbers stand where the ids belong
            ids = {v['asin']: int(i) for i, v in json.load(open(ROOT / 'shop/data/state/asin-map.json')).items()}
            o['products'] = [ids[a] for a in o['products'] if a in ids]; o['rows'] = [{**r, 'id': ids.get(r['id'], r['id'])} for r in o['rows']]
            o['id'] = o.get('id') or next((c['id'] for n in (1, 2, 3, 4) for c in cat_top.get(f'categories?per_page=100&page={n}')[1].get('data') or [] if c['slug'] == s), None)
            if not o['id']: print(s, 'has no category yet: put its products live first (Routine 2)'); continue
        for i in o['products']:
            r, j = cat_top.get(f'products/{i}?include=offers'); d = j.get('data') or {}; f = (d.get('offers') or [{}])[0]
            if r == 200 and d.get('enabled') and f.get('stock_available'): rows.append({'id': i, 'name': d['title'], 'slug': d['slug'], 'listing_title': f.get('title'), 'features': f.get('features') or []})
        json.dump({'category': o['category'], 'slug': s, 'id': o['id'], 'content_top_now': '', 'products_in_category': len(rows), 'products': rows}, open(cat_top.C + s + '.facts.json', 'w'), indent=1)
        json.dump({k: o[k] for k in ('answer', 'rows', 'questions')}, open(cat_top.C + s + '.out.json', 'w'), indent=1); print(s, len(rows), 'of', len(o['products']), 'in stock')
    print('next: python3 shop/tools/cat_top.py check', ' '.join(slugs), '(a sold-out pick fails here: choose another), then apply --apply')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    if a[0] == 'check': check(a[1:])
    elif a[0] == 'find': find(a[1])
    elif a[0] == 'release': release(a[1:])
    elif a[0] == 'pcheck': pcheck(a[1:])
    elif a[0] == 'stage': stage(a[1], a[2])
    elif a[0] == 'fill': fill(a[1])
    elif a[0] == 'cats': cats(a[1:])
    elif a[0] == 'render':
        r, bad = render(json.loads((G / f'{a[1]}.json').read_text()), '--live' in a); OUT.mkdir(parents=True, exist_ok=True); (OUT / f'{a[1]}.json').write_text(json.dumps(r)); print(OUT / f'{a[1]}.json', bad or 'ready')
    elif a[0] == 'list':
        st = ac.load(STATUS, {}); print('state:', st.get('state'))
        for f in sorted(G.glob('*.json')): d = json.loads(f.read_text()); print(d['type'], d['slug'], '|', d['title'], '| live' if d['slug'] in st.get('guides_live', {}) else '')
    else: sys.exit(__doc__)
