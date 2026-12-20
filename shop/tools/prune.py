"""Weekly pruning by the rule of Dec. 20, 2026 (README, "Rule from Dec. 20"): pages nobody reaches stop costing crawl.

  python3 shop/tools/prune.py            report only
  python3 shop/tools/prune.py --apply    stage 1 and stage 2 (never before Dec. 20, 2026; at most 400 pages a run)

Stage 1: a live product 30 days old or more with no visit (the platform's analytics_visits), no retailer click ever and no
row in the search exports (docs/desk/search-console.json, bing-shop.json) gets hide_from_search_engines.
Stage 2: a product that has carried stage 1 for 60 days and still has no visit and no click is hidden (enabled false)
with a 301 to its category.
Never touched: a product a live guide shows, a product with a published Fresh Calendars Score, a product in a category
younger than 30 days. Nothing is deleted. State: .cache/shop/audit/prune.json (state.py push stores it in git).
After --apply run relink.py --apply."""
import datetime as dt, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call  # noqa: E402
A = '.cache/shop/audit/'; START = dt.date(2026, 12, 20); CAP = 400


def w(method, path, body=None):
    for _ in range(6):
        try: s, r = call(method, path, body)
        except Exception: time.sleep(10); continue
        time.sleep(1.05)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def pages(path):
    out, page = [], 1
    while True:
        s, r = w('GET', f'{path}{"&" if "?" in path else "?"}per_page=100&page={page}'); out += r.get('data') or []
        if page >= (r.get('meta') or {}).get('last_page', page): return out
        page += 1


def main(apply):
    today = dt.date.today()
    if apply and today < START: sys.exit('the rule starts Dec. 20, 2026: report only until then')
    m = json.load(open(A + 'asin-map.json')); st = json.load(open(A + 'prune.json')) if os.path.exists(A + 'prune.json') else {}
    P = [p for p in pages('products?enabled=true') if p.get('enabled')]
    clicked = {str(c['product_id']) for c in pages('analytics/clicks') if c.get('product_id')}
    used = {i for a in pages('articles') if a.get('enabled') for i in re.findall(r'\[product id="(\d+)"\]', a.get('content') or '')}
    scored = {str(x.get('id')) for x in json.load(open('shop/ratings/published.json'))} if os.path.exists('shop/ratings/published.json') else set()
    seen = ''.join(open(f).read() for f in ('docs/desk/search-console.json', 'docs/desk/bing-shop.json') if os.path.exists(f))
    age = lambda p: (today - dt.date.fromisoformat(p['created_at'][:10])).days
    # the docstring's third exception: a category under 30 days old (a new cell) is still waiting for its first read;
    # a product the map has no category for is left alone too
    born = {c['slug']: c['created_at'][:10] for c in pages('categories') if c.get('created_at')}
    young = {str(p['id']) for p in P if (today - dt.date.fromisoformat(born.get((m.get(str(p['id'])) or {}).get('cat'), today.isoformat()))).days < 30}
    quiet = [p for p in P if age(p) >= 30 and not (p.get('analytics_visits') or 0) and str(p['id']) not in clicked | used | scored | young
             and p.get('author_rating') in (None, '', 0) and '/products/' + p['slug'] not in seen]
    s1 = [p for p in quiet if not p.get('hide_from_search_engines')]
    s2 = [p for p in quiet if p.get('hide_from_search_engines') and str(p['id']) in st and (today - dt.date.fromisoformat(st[str(p['id'])])).days >= 60]
    print(f'live {len(P)} | quiet for 30 days or more {len(quiet)} | stage 1 (out of search) {len(s1)} | stage 2 (hide with 301) {len(s2)}')
    if len(quiet) > 0.5 * len(P): sys.exit('more than half the shop reads as quiet: that is a data fault, nothing changed')
    if not apply: return
    n1 = n2 = 0
    for p in s1[:CAP]:
        s, r = w('PATCH', f"products/{p['id']}", {'hide_from_search_engines': True})
        if s == 200: st[str(p['id'])] = today.isoformat(); n1 += 1
    hidden = json.load(open(A + 'stock-hidden.json')) if os.path.exists(A + 'stock-hidden.json') else {}
    for p in s2[:CAP - n1]:
        i = str(p['id']); c = (m.get(i) or {}).get('cat')
        if not c: continue
        s, r = w('PATCH', f'products/{i}', {'enabled': False})
        if s != 200: continue
        s2_, r2 = w('POST', 'redirects', {'from': '/products/' + p['slug'], 'to': '/categories/' + c})
        hidden[i] = {'day': today.isoformat(), 'asin': (m.get(i) or {}).get('asin'), 'slug': p['slug'], 'cat': c, 'redirect': (r2.get('data') or {}).get('id'), 'why': 'pruned'}; n2 += 1
    json.dump(st, open(A + 'prune.json', 'w')); json.dump(hidden, open(A + 'stock-hidden.json', 'w'))
    print('out of search', n1, '| hidden with a 301', n2, '| cache', call('POST', 'store/clear-cache')[0])


if __name__ == '__main__':
    main('--apply' in sys.argv)
