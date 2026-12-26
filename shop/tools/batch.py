"""One product batch from a plan to live pages. Generic form of batches/b8 (pull, filter, fetch, precheck, post).

A batch lives in .cache/shop/batches/<name>/ (listing text, never committed). The session writes plan.json:

  [{"cat": "digital-calendars-15-inch", "cid": 261, "want": 30, "belongs": "one line for the writers: what belongs here",
    "queries": ["15.6 inch digital calendar", "..."], "must": "regex the listing title or bullets must match (optional)",
    "min_price": 15, "max_price": 1500}]

  python3 shop/tools/batch.py mkcat <folder>      create the plan's new categories, hidden
  python3 shop/tools/batch.py move <folder> [--apply]   move matching live products out of an oversized category
  python3 shop/tools/batch.py pick <folder>       search Amazon, filter (PLAYBOOK 2), write groups.json and print the picks
  python3 shop/tools/batch.py fetch <folder>      import the picks hidden, wait for them, write products.json, inNN.json, TASK.md
  python3 shop/tools/batch.py cats <folder>       cats.json for product_apply.py (run after the writers, before the apply)
  python3 shop/tools/batch.py precheck <folder> <outNN.json> ...     the writers' check
  python3 shop/tools/batch.py post <folder>       after product_apply.py --apply: slugs, moves, cache, IndexNow, state and the record in git

Between pick and fetch: read the printed list and delete from groups.json what does not belong. Between fetch and post:
one Sonnet writer per inNN.json ("Read <folder>/TASK.md and follow it. Input inNN.json, output outNN.json"), a read of the
drafts against the listings, `product_apply.py <folder>` and then `--apply`. Only the main session runs this file."""
import collections, datetime as dt, glob, json, os, re, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call  # noqa: E402
from more_links import lower_title  # noqa: E402

STATE = 'shop/data/state/'      # ids, ASINs and slugs only: kept in git so a fresh machine starts where the last one stopped
BAD = re.compile(r"wine|whiskey|whisky|bourbon|beer|cocktail|vodka|tequila|shot glass|flask|cbd|hemp|vape|cigar|ash ?tray|knife|knives|blade|tactical|supplement|vitamin|massag|heating pad|pain relief|weight loss|\badult\b|sexy|naughty|fart|poop|penis|boob|f\*|sh\*t|bitch|renewed|refurbished|\bused\b|lottery|adhd|autis|dementia|alzheimer|anxiety|insomnia|christian|bible|prayer|scripture|\bgod\b|jesus", re.I)
# A cell with "allow_faith": true (the owner's order of Dec. 14, 2026: visitors search the shop for faith planners) is
# checked without the faith words; every other off-limits word still applies. The pages describe the product only.
FAITH = r"|christian|bible|prayer|scripture|\bgod\b|jesus"
BAD_NO_FAITH = re.compile(BAD.pattern.replace(FAITH, ''), re.I)
assert BAD_NO_FAITH.pattern != BAD.pattern
OLD = re.compile(r'\b20(1\d|2[0-5])\b')          # dated for a past year
NO_IMAGE = '/I/01RmK+J4pJL'


def known():
    """Every ASIN the shop holds or held: the stored map, the hidden list and this machine's batch folders."""
    have = set()
    for f in (STATE + 'asin-map.json', STATE + 'stock-hidden.json', '.cache/shop/audit/asin-map.json', '.cache/shop/audit/stock-hidden.json'):
        if os.path.exists(f): have |= {v['asin'] for v in json.load(open(f)).values() if v.get('asin')}
    for f in glob.glob(STATE + 'rejected.json'): have |= set(json.load(open(f)))
    for f in glob.glob('.cache/shop/batches/*/groups.json'): have |= {d['asin'] for d in json.load(open(f))}
    return have


def depot_asins():
    """ASINs of the finished pages that wait in the depot (ROUTINES.md, "The depot"): a second page for one would compete with it."""
    return {x['asin'] for f in glob.glob('shop/depot/products/*.json') for x in json.load(open(f)) if x.get('asin') and not x.get('reject')}


def w(method, path, body=None):
    for _ in range(6):
        try: s, r = call(method, path, body)
        except Exception: time.sleep(10); continue
        time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def pick(D):
    import amazon_creators as ac
    plan = json.load(open(D + 'plan.json')); have = known()
    have |= depot_asins()
    print('known asins', len(have), flush=True)
    year = dt.date.today().year; keep, parents = [], set()
    for c in plan:
        raw = {}
        for q in c['queries']:
            got, total = ac.search(q, c.get('pages', 3), minReviewsRating=4, minPrice=int(c.get('min_price', 15) * 100))
            print(c['cat'], '|', q, '|', len(got), 'of', total, flush=True)
            for d in got: raw.setdefault(d['asin'], d)
        must = re.compile(c['must'], re.I) if c.get('must') else None
        name = re.compile(c['must_title'], re.I) if c.get('must_title') else None  # the fact has to stand in the listing's own title
        drop, brands, n = collections.Counter(), collections.Counter(), 0
        for d in sorted(raw.values(), key=lambda d: d['rank'] or 9e9):
            t = d['title'] or ''; txt = t + ' ' + ' '.join(d['features']); par = d['parent'] or d['asin']
            b = (d.get('brand') or t.split()[0] if t else '').lower()
            if d['asin'] in have or par in have: drop['in the shop'] += 1
            elif d['stock'] not in ('IN_STOCK', 'IN_STOCK_SCARCE') or not d['price']: drop['no stock or price'] += 1
            elif not c.get('min_price', 15) <= float(d['price']) <= c.get('max_price', 1500): drop['price'] += 1
            elif len(d['features']) < 5: drop['under 5 bullets'] += 1
            elif not d.get('image') or NO_IMAGE in d['image']: drop['no picture'] += 1
            elif not re.search(r'\d', t): drop['no number in title'] += 1
            elif (BAD_NO_FAITH if c.get('allow_faith') else BAD).search(txt): drop['off limits'] += 1
            elif OLD.search(t) and str(year + 1) not in t and str(year) not in t: drop['past year'] += 1
            elif must and not must.search(txt): drop['not this kind'] += 1
            elif name and not name.search(t): drop['not in the title'] += 1
            elif par in parents: drop['same parent'] += 1
            elif brands[b] >= c.get('per_brand', 2): drop['third of a brand'] += 1
            elif n >= c['want']: drop['over quota'] += 1
            else:
                parents.add(par); brands[b] += 1; n += 1; d['_cat'], d['_cid'] = c['cat'], c['cid']; keep.append(d)
        print('==', c['cat'], 'raw', len(raw), 'kept', n, dict(drop))
        for d in keep[-n:] if n else []: print(f"  {d['asin']} {float(d['price']):8.2f} {d['rank'] or 0:>8} {d['title'][:105]}")
    json.dump(keep, open(D + 'groups.json', 'w'), indent=1)
    print('picked', len(keep), '| at $60 or more', sum(float(d['price']) >= 60 for d in keep))


def facts(a):
    f = []; r2 = lambda x: ('%.2f' % float(x)).rstrip('0').rstrip('.')
    if a.get('brand'): f.append('Brand: ' + a['brand'])
    if a.get('model'): f.append('Model: ' + str(a['model']))
    for k in ('length', 'width', 'height', 'weight'):
        v = (a.get('dims') or {}).get(k)
        if v:
            try: n, u = v.split(' ', 1); f.append(f'{k.title()}: {r2(n)} {u.lower()}')
            except ValueError: pass
    for k, lab in (('color', 'Color'), ('size', 'Size'), ('unit_count', 'Items in the pack')):
        if a.get(k) not in (None, ''): f.append(f'{lab}: {a[k]}')
    return 'Amazon product details for this listing. ' + '; '.join(f) + '.' if f else None


def fetch(D):
    plan = {c['cat']: c for c in json.load(open(D + 'plan.json'))}
    api = {d['asin']: d for d in json.load(open(D + 'groups.json'))}
    g = collections.defaultdict(list)
    for d in api.values(): g[d['_cid']].append(d['asin'])

    def probe():   # a second import call answers "duplicate" with the product id
        ids = {}
        for cid, asins in g.items():
            for k in range(0, len(asins), 100):
                s, r = w('POST', 'products/import-links', {'links': [f'https://www.amazon.com/dp/{a}' for a in asins[k:k + 100]], 'categories': [cid]})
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
    s, r = w('GET', 'categories?per_page=100&page=1'); cats = r.get('data') or []; page = 1
    while len(r.get('data') or []) == 100: page += 1; s, r = w('GET', f'categories?per_page=100&page={page}'); cats += r.get('data') or []
    json.dump(cats, open(D + 'allcats.json', 'w')); T = {c['slug']: c['title'] for c in cats}
    ins, drop = [], collections.Counter()
    for asin, i in ids.items():
        a = api[asin]
        if i not in done:
            s, j = w('GET', f'products/{i}?include=offers,categories,brand')
            if s != 200: drop['get failed'] += 1; continue
            p = j['data']; p['_cat'] = a['_cat']; p['_asin'] = asin; done[i] = p
        p = done[i]; o = (p.get('offers') or [{}])[0]
        if p.get('enabled'): drop['already live'] += 1; continue
        if not (o.get('price') and o.get('stock_available')): drop['no price or stock in the shop'] += 1; continue
        b = [x for x in (o.get('features') or a['features']) if not x.startswith('Amazon product details')]
        if len(b) < 3: drop['thin'] += 1; continue
        fx = facts(a)
        if fx: b.append(fx)
        o['features'] = b
        ins.append({'id': i, 'category': {'slug': a['_cat'], 'title': T.get(a['_cat'], a['_cat'])}, 'listing_title': o.get('title') or a['title'], 'bullets': b, 'price_usd': float(o['price'])})
    json.dump(list(done.values()), open(out, 'w'))
    for f in glob.glob(D + 'in*.json'): os.remove(f)
    ins.sort(key=lambda x: x['category']['slug']); size = 25; n = -(-len(ins) // size)
    for q in range(n): json.dump(ins[q * size:(q + 1) * size], open(D + f'in{q:02d}.json', 'w'), indent=1)
    rows = '\n'.join(f"| `{s}` | {plan[s].get('belongs', T.get(s, s))} |" for s in sorted({x['category']['slug'] for x in ins}))
    open(D + 'TASK.md', 'w').write(open('shop/briefs/batch-task.md').read().replace('{FOLDER}', D.rstrip('/')).replace('{CATEGORIES}', rows))
    print('products', len(done), 'inputs', len(ins), dict(drop), '| input files', n, dict(collections.Counter(x['category']['slug'] for x in ins)))


def precheck(D, files):
    import product_apply as pa
    P = {p['id']: p for p in json.load(open(D + 'products.json'))}; bad = n = rej = 0
    for f in files:
        for d in json.load(open(f)):
            if d.get('reject'): rej += 1; continue
            p = P.get(d.get('id')); e = ['unknown id'] if not p else pa.check(d, p)
            if p and len(d.get('questions') or []) != 2: e.append('needs exactly 2 questions')
            if e: bad += 1; print('FAIL', d.get('id'), e[:3])
            else: n += 1
    print('pass', n, 'fail', bad, 'rejected', rej); sys.exit(1 if bad else 0)


def cats_file(D):
    """cats.json for product_apply.py: the category each page names, after the writers' moves."""
    T = {c['slug']: c['title'] for c in json.load(open(D + 'allcats.json'))}; P = {p['id']: p for p in json.load(open(D + 'products.json'))}; c = {}
    for f in glob.glob(D + 'out*.json'):
        for x in json.load(open(f)):
            if 'title' in x:
                s = x.get('move') if x.get('move') in T else P[x['id']]['_cat']; c[str(x['id'])] = {'slug': s, 'title': T[s]}
    json.dump(c, open(D + 'cats.json', 'w')); print('cats.json', len(c), dict(collections.Counter(v['slug'] for v in c.values())))


def post(D):
    T = {c['slug']: c for c in json.load(open(D + 'allcats.json'))}; P = {p['id']: p for p in json.load(open(D + 'products.json'))}
    o = {x['id']: x for f in sorted(glob.glob(D + 'out*.json')) for x in json.load(open(f))}
    log = {int(x['id'] if isinstance(x, dict) else x) for x in json.load(open(D + 'apply-log.json')) if not isinstance(x, dict) or x.get('status') == 200}
    slug = lambda t: re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', t.lower().replace('&', 'and'))).strip('-')[:90].strip('-')
    seen, state = set(), {}
    for i, x in o.items():
        if i not in log or 'title' not in x: continue
        sl = slug(x['title'])
        while sl in seen: sl += '-' + str(i)
        seen.add(sl)
        s, r = w('PATCH', f'products/{i}', {'slug': sl}); got = (r.get('data') or {}).get('slug') if s == 200 else None
        c = P[i]['_cat']
        have = {(k.get('id') if isinstance(k, dict) else k) for k in (P[i].get('categories') or [])}   # a pick the platform held under an old id keeps its old category
        if T[c]['id'] not in have and not x.get('move'): w('POST', f'products/{i}/categories', {'category_ids': [T[c]['id']]})
        if x.get('move') in T and x['move'] != c: w('POST', f'products/{i}/categories', {'category_ids': [T[x['move']]['id']]}); c = x['move']
        state[str(i)] = {'asin': P[i].get('_asin') or (P[i].get('offers') or [{}])[0].get('merchant_product_id'), 'slug': got or sl, 'cat': c}
    json.dump({'published_at': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), 'products': state}, open(D + 'state.json', 'w'), indent=1)
    # the stored state: the ASIN map every later pick and stock pass reads, the rejected ASINs, and the batch record
    os.makedirs(STATE, exist_ok=True); os.makedirs('shop/batches/log', exist_ok=True)
    mp = STATE + 'asin-map.json'; m = json.load(open(mp)) if os.path.exists(mp) else {}
    m.update({i: {'asin': v['asin'], 'other': False, 'slug': v['slug'], 'cat': v['cat']} for i, v in state.items()}); json.dump(m, open(mp, 'w'), indent=0, sort_keys=True)
    rp = STATE + 'rejected.json'; rej = set(json.load(open(rp))) if os.path.exists(rp) else set()
    rej |= {P[i].get('_asin') for i, x in o.items() if x.get('reject') and i in P and P[i].get('_asin')}; json.dump(sorted(rej), open(rp, 'w'), indent=0)
    name = os.path.basename(D.rstrip('/'))
    json.dump({'published_at': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), 'products': state,
               'rejected': {str(i): x['reject'] for i, x in o.items() if x.get('reject')}}, open(f'shop/batches/log/{name}.json', 'w'), indent=0, sort_keys=True)
    os.makedirs('.cache/shop/relink', exist_ok=True)   # relink.py reads the heading of a category that has no block yet from here
    lp = '.cache/shop/relink/labels.json'; lab = json.load(open(lp)) if os.path.exists(lp) else {}   # keep the labels of an earlier folder of the same run
    lab.update({s: T[s]['title'] for s in {v['cat'] for v in state.values()}}); json.dump(lab, open(lp, 'w'))
    print('cache', call('POST', 'store/clear-cache')[0], 'products', len(state), dict(collections.Counter(v['cat'] for v in state.values())))
    H = 'https://shop.freshcalendars.com'; key = open('shop/indexnow-key.txt').read().strip()   # public by design
    urls = [f"{H}/products/{v['slug']}" for v in state.values()] + sorted({f"{H}/categories/{v['cat']}" for v in state.values()})
    if urls:
        body = json.dumps({'host': 'shop.freshcalendars.com', 'key': key, 'keyLocation': f'{H}/{key}.txt', 'urlList': urls}).encode()
        try: print('indexnow', urllib.request.urlopen(urllib.request.Request('https://api.indexnow.org/indexnow', data=body, headers={'Content-Type': 'application/json; charset=utf-8'}), timeout=60).status, len(urls))
        except Exception as e: print('indexnow failed, send again later:', e)


def mkcat(D):
    """Create the plan's new categories hidden (a cell with "new": {"title", "parent_id", "subtitle", "meta_title"} and no cid)."""
    plan = json.load(open(D + 'plan.json'))
    for c in plan:
        if c.get('cid') or not c.get('new'): continue
        n = c['new']; body = {'title': n['title'], 'slug': c['cat'], 'link_title': n.get('link_title') or n['title'], 'parent_id': n['parent_id'], 'subtitle': n['subtitle'],
                              'meta_title': n.get('meta_title') or n['title'], 'meta_description': n.get('meta_description') or n['subtitle'], 'enabled': False, 'show_in_menu': True}
        s, r = w('POST', 'categories', body); d = r.get('data') or {}
        if s not in (200, 201) or not d.get('id'): sys.exit(f"category {c['cat']} not created: {s} {json.dumps(r)[:300]}")
        if d.get('slug') != c['cat']: print('WARNING slug taken, the platform gave', d.get('slug'), '(a hidden category holds the slug: rename and reuse it, README)')
        c['cid'] = d['id']; c['cat'] = d['slug']; print('created', d['id'], d['slug'])
    json.dump(plan, open(D + 'plan.json', 'w'), indent=1)


def move(D, apply):
    """Split an oversized category (PLAYBOOK 3.1): live products of the cell's "from" category whose own title matches the
    cell's "move_title" (or "must_title", or "must") move into the cell. The page's category link is rewritten and its sibling block dropped (relink.py
    rebuilds it); the stored map follows. At most "move_max" (default 40) a cell."""
    plan = json.load(open(D + 'plan.json')); mp = STATE + 'asin-map.json'; m = json.load(open(mp))
    s, r = w('GET', 'categories?per_page=100&page=1'); cats = r.get('data') or []; page = 1
    while len(r.get('data') or []) == 100: page += 1; s, r = w('GET', f'categories?per_page=100&page={page}'); cats += r.get('data') or []
    T = {c['slug']: c for c in cats}; moved = {}
    for c in plan:
        if not (c.get('from') and c.get('must') and c.get('cid')): continue
        must = re.compile(c.get('move_title') or c.get('must_title') or c['must'], re.I); n = 0
        for i in sorted((i for i, v in m.items() if v.get('cat') == c['from']), key=int, reverse=True):
            if n >= c.get('move_max', 40): break
            s, r = w('GET', f'products/{i}'); p = r.get('data') or {}
            if s != 200 or not p.get('enabled') or not must.search(p.get('title') or ''): continue
            n += 1
            if not apply: print('would move', i, p['title'][:80], '->', c['cat']); continue
            old, new = T[c['from']], T[c['cat']]
            body = re.sub(r'\s*<!--fc-more-->.*?<!--/fc-more-->', '', p.get('content') or '', flags=re.S)
            body = body.replace(f'/categories/{old["slug"]}">{lower_title(old["title"])} category</a>', f'/categories/{new["slug"]}">{lower_title(new["title"])} category</a>')
            s1, _ = w('PATCH', f'products/{i}', {'content': body}); s2, _ = w('POST', f'products/{i}/categories', {'category_ids': [c['cid']]})
            if s1 == 200 and s2 in (200, 201): m[i]['cat'] = c['cat']; moved[i] = c['cat']
        print(c['from'], '->', c['cat'], n, 'moved' if apply else 'would move')
    if apply:
        json.dump(m, open(mp, 'w'), indent=0, sort_keys=True); json.dump(moved, open(D + 'moved.json', 'w'))
        os.makedirs('.cache/shop/relink', exist_ok=True); lp = '.cache/shop/relink/labels.json'
        lab = json.load(open(lp)) if os.path.exists(lp) else {}; lab.update({s: T[s]['title'] for s in set(moved.values())}); json.dump(lab, open(lp, 'w'))


if __name__ == '__main__':
    cmd, D = sys.argv[1], sys.argv[2].rstrip('/') + '/'
    if cmd == 'pick': pick(D)
    elif cmd == 'fetch': fetch(D)
    elif cmd == 'precheck': precheck(D, sys.argv[3:])
    elif cmd == 'cats': cats_file(D)
    elif cmd == 'post': post(D)
    elif cmd == 'mkcat': mkcat(D)
    elif cmd == 'move': move(D, '--apply' in sys.argv)
    else: sys.exit(__doc__)
