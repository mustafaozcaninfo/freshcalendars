"""Exact replacements in the stored depot files (guides, product pages, category tops); nothing is sent to the shop.

  python3 shop/tools/depot_edits.py check <edits.json> [...]
  python3 shop/tools/depot_edits.py apply <edits.json> [...]

An edit: {"file": "guides/<slug>.json" | "products/<cell>.json" | "categories/<slug>.json", "asin": "B0..." (products only),
"old": "text as it stands in one string value", "new": "...", "reason": "..."}. `old` must occur exactly once in the page's
string values; with "all": true every occurrence is replaced. Run `depot.py check --all` and the product check afterwards."""
import json, os, sys
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'depot')
SKIP = {'asin', 'slug', 'type', 'cluster', 'lane', 'primary_query', 'author', 'article_category', 'image_query'}


def walk(v, f, k=None):
    if isinstance(v, str): return v if k in SKIP else f(v)
    if isinstance(v, list): return [walk(x, f, k) for x in v]
    if isinstance(v, dict): return {a: walk(b, f, a) for a, b in v.items()}
    return v


def main():
    mode, files = sys.argv[1], sys.argv[2:]; docs = {}; ok = bad = 0
    for path in files:
        for x in json.load(open(path))['edits']:
            f = os.path.join(D, x['file'].replace('..', ''))
            if f not in docs and os.path.exists(f): docs[f] = json.load(open(f))
            d = docs.get(f); why = None if d is not None else 'no such file'
            page = d if not isinstance(d, list) else next((p for p in d if p['asin'] == x.get('asin')), None)
            if not why and page is None: why = 'no such asin in the file'
            if not why:
                n = [0]; walk(page, lambda s: n.__setitem__(0, n[0] + s.count(x['old'])) or s)
                if not x.get('old') or x['old'] == x.get('new'): why = 'nothing changes'
                elif not n[0] or n[0] > 1 and not x.get('all'): why = f'old text occurs {n[0]} times'
            if why: bad += 1; print('FAIL', x.get('file'), x.get('asin') or '', why, '|', str(x.get('old'))[:80]); continue
            new = walk(page, lambda s: s.replace(x['old'], x['new'])); page.clear(); page.update(new); ok += 1
    if mode == 'apply':
        for f, d in docs.items(): json.dump(d, open(f, 'w'), indent=1, ensure_ascii=False)
    print(ok, 'edits', 'applied' if mode == 'apply' else 'pass,', bad, 'problems')


main()
