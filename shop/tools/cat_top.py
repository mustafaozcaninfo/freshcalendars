"""Category tops (briefs/category-page.md) for any category: facts for the writer, the check, the write.

  python3 shop/tools/cat_top.py facts <slug> [<slug> ...]     .cache/shop/cattop/<slug>.facts.json (14 live products, listing text)
  python3 shop/tools/cat_top.py check <slug> [...]            the writer runs this until it passes
  python3 shop/tools/cat_top.py apply <slug> [...] [--apply]  answer and picker table into content_top, questions into content_bottom

One Sonnet writer for up to four categories: "Read shop/briefs/category-page.md and follow it. The batch folder is
.cache/shop/cattop/; check with `python3 shop/tools/cat_top.py check <slugs>`". Rerunnable: an older block is replaced."""
import datetime as dt, html, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call, backup  # noqa: E402
C = '.cache/shop/cattop/'; os.makedirs(C, exist_ok=True); H = 'https://shop.freshcalendars.com/products/'
BAN = re.compile(r"\b(perfect|ultimate|best|must-have|amazing|premium|seamless|robust|elevate[sd]?|game-changer|best-in-class|we tested|hands-on|in our tests|funny|hilarious|adhd|dementia|alzheimer\w*|anxiety|stress|sleep|focus|productiv\w+|habit|faith|deliver\w*|safe)\b|\$|—|!|\bnot\b[^.]{0,40}\bbut\b", re.I)
words = lambda t: len(re.findall(r"[\w'’-]+", t)); nums = lambda t: set(re.findall(r'\d+(?:\.\d+)?', t.replace(',', '')))


def get(path):
    for _ in range(6):
        s, r = call('GET', path); time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def cat(slug):
    page = 1
    while True:
        s, r = get(f'categories?per_page=100&page={page}')
        for c in r.get('data') or []:
            if c['slug'] == slug: return c
        if len(r.get('data') or []) < 100: sys.exit('no category ' + slug)
        page += 1


def facts(slugs):
    m = json.load(open('.cache/shop/audit/asin-map.json'))
    if os.path.exists('shop/data/state/asin-map.json'): m.update(json.load(open('shop/data/state/asin-map.json')))   # batch.py post writes the git copy
    for s in slugs:
        ids = sorted((int(i) for i, v in m.items() if v.get('cat') == s), reverse=True); rows = []
        k = max(1, len(ids) // 20)
        for i in ids[::k]:                       # spread over the category, newest first
            if len(rows) >= 14: break
            st, j = get(f'products/{i}?include=offers'); d = j.get('data') or {}; o = (d.get('offers') or [{}])[0]
            if st == 200 and d.get('enabled') and o.get('price') and o.get('stock_available') and len(o.get('features') or []) >= 3:
                rows.append({'id': i, 'name': d['title'], 'slug': d['slug'], 'listing_title': o.get('title'), 'features': o['features']})
        c = cat(s)
        json.dump({'category': c['title'], 'slug': s, 'id': c['id'], 'content_top_now': re.sub(r'<!--fc-cattop-->.*?<!--/fc-cattop-->\s*', '', c.get('content_top') or '', flags=re.S),
                   'products_in_category': len(ids), 'products': rows}, open(C + s + '.facts.json', 'w'), indent=1)
        print(s, 'live', len(ids), 'in facts', len(rows))


def check(slugs):
    bad = 0
    for s in slugs:
        F = json.load(open(C + s + '.facts.json')); e = []
        try: o = json.load(open(C + s + '.out.json'))
        except Exception as x: print('FAIL', s, 'no valid out file', x); bad += 1; continue
        P = {p['id']: p for p in F['products']}; lt = {i: (p['listing_title'] or '') + ' ' + ' '.join(p['features']) for i, p in P.items()}
        allnum = set().union(*[nums(t) for t in lt.values()]) | {'14', str(len(P))}
        if not 60 <= words(o.get('answer', '')) <= 100: e.append(f"answer {words(o.get('answer', ''))} words (60 to 100)")
        if sum(p['name'] in o.get('answer', '') for p in P.values()) < 2: e.append('answer names fewer than 2 products by their name')
        r = o.get('rows') or []
        if not 5 <= len(r) <= 6: e.append('rows: need 5 or 6')
        if len({x.get('id') for x in r}) != len(r): e.append('rows: a product twice')
        for x in r:
            if x.get('id') not in P: e.append(f"row id {x.get('id')} not in facts"); continue
            if not re.search(r'listing|maker|lists|states', x['why'], re.I): e.append(f"row {x['id']}: why not attributed")
            miss = nums(x['why']) - nums(lt[x['id']])
            if miss: e.append(f"row {x['id']}: numbers not in its listing {sorted(miss)}")
        q = o.get('questions') or []
        if len(q) != 3: e.append('questions: need exactly 3')
        for x in q:
            if not x['q'].strip().endswith('?'): e.append('question without ?')
            if not 40 <= words(x['a']) <= 80: e.append(f"answer to '{x['q'][:30]}' {words(x['a'])} words (40 to 80)")
        txt = ' '.join([o.get('answer', '')] + [x['q'] + ' ' + x['a'] for x in q])
        miss = nums(txt) - allnum
        if miss: e.append(f'numbers in answer or questions not in any listing {sorted(miss)}')
        full = txt + ' ' + ' '.join(x['need'] + ' ' + x['why'] for x in r)
        for p in P.values(): full = full.replace(p['name'], ' ')   # our own page titles are not wording (a safe is named "Safe")
        b = sorted({m.group(0).lower() for m in BAN.finditer(full)})
        if b: e.append(f'banned wording {b}')
        if '<' in full: e.append('HTML in text')
        print('FAIL' if e else 'PASS', s, e); bad += bool(e)
    return bad


def apply(slugs, write):
    if check(slugs): sys.exit('check failed: nothing written')
    day = dt.date.today(); day = f"{day:%b}. {day.day}, {day.year}"; e = lambda t: html.escape(t.strip())
    for s in slugs:
        F = json.load(open(C + s + '.facts.json')); o = json.load(open(C + s + '.out.json')); P = {p['id']: p for p in F['products']}
        st, j = get(f"categories/{F['id']}"); c = j['data']; backup(f"cat-{F['id']}-top-{dt.date.today()}", c)
        rows = ''.join(f'<tr><td>{e(r["need"])}</td><td><a href="{H}{P[r["id"]]["slug"]}">{e(P[r["id"]]["name"])}</a></td><td>{e(r["why"])}</td></tr>' for r in o['rows'])
        top = (f'<!--fc-cattop--><p>{e(o["answer"])}</p>\n<div class="fc-table"><table>\n<thead><tr><th>If you want</th><th>Pick</th><th>Why, from the listing</th></tr></thead>\n'
               f'<tbody>{rows}</tbody>\n<caption>Facts read from the retailer listings, {day}.</caption>\n</table></div><!--/fc-cattop-->\n')
        bot = '<!--fc-catq--><div class="fc-catq">' + ''.join(f'<h2>{e(q["q"])}</h2>\n<p>{e(q["a"])}</p>\n' for q in o['questions']) + '</div><!--/fc-catq-->\n'
        body = {'content_top': top + re.sub(r'<!--fc-cattop-->.*?<!--/fc-cattop-->\s*', '', c.get('content_top') or '', flags=re.S),
                'content_bottom': bot + re.sub(r'<!--fc-catq-->.*?<!--/fc-catq-->\s*', '', c.get('content_bottom') or '', flags=re.S)}
        if write:
            st, j = call('PATCH', f"categories/{F['id']}", body); time.sleep(1.05); print(s, st, 'fc-cattop' in ((j.get('data') or {}).get('content_top') or ''))
        else: print(s, 'would write', len(body['content_top']), len(body['content_bottom']))
    if write: print('cache', call('POST', 'store/clear-cache')[0])


if __name__ == '__main__':
    a = [x for x in sys.argv[2:] if not x.startswith('--')]; cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'facts': facts(a)
    elif cmd == 'check': sys.exit(1 if check(a) else 0)
    elif cmd == 'apply': apply(a, '--apply' in sys.argv)
    else: sys.exit(__doc__)
