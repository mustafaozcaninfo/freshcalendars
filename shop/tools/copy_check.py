"""Find picks that are copies of live pages, between `batch.py pick` and `batch.py fetch` (ROUTINES.md, Routine 2).

`batch.py pick` compares ASINs only, so a color copy or the same book under a second ASIN passes it (18 of 42 picks on
Dec. 26, 2026). This reads the listings of the live products of the matching categories and prints, for each pick, the
nearest live page and the nearest other pick by shared three-word runs. It decides nothing: the session reads the list.

  python3 shop/tools/copy_check.py read "planner|appoint|diar"      listings of the live categories whose slug matches
  python3 shop/tools/copy_check.py check <folder> [0.35]            the picks of groups.json at or over this share

Listing text stays in .cache/ (24 hours)."""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
STATE, OUT = 'shop/data/state/', '.cache/shop/live-listings.json'
load = lambda f: json.load(open(f)) if os.path.exists(f) else {}


def runs(d):
    w = re.findall(r'[a-z0-9.]+', ' '.join(d['features']).lower())
    return {tuple(w[i:i + 3]) for i in range(len(w) - 2)}


def share(a, b): return len(a & b) / max(1, min(len(a), len(b)))


def read(pattern):
    import amazon_creators as ac
    m, hidden, have = load(STATE + 'asin-map.json'), load(STATE + 'stock-hidden.json'), load(OUT)
    fresh = have if os.path.exists(OUT) and time.time() - os.path.getmtime(OUT) < 80000 else {}
    want = [(i, v) for i, v in m.items() if i not in hidden and v.get('asin') and re.search(pattern, v.get('cat') or '') and i not in fresh]
    got, errs = ac.items([v['asin'] for _, v in want])
    for i, v in want:
        if v['asin'] in got: fresh[i] = {**got[v['asin']], 'cat': v['cat'], 'slug': v['slug']}
    json.dump(fresh, open(OUT, 'w')); print('asked', len(want), 'answered', len(got), 'errors', len(errs), 'stored', len(fresh))


def check(folder, floor):
    picks, live = load(os.path.join(folder, 'groups.json')), load(OUT)
    L = [(i, d, runs(d)) for i, d in live.items()]; P = [(d['asin'], d, runs(d)) for d in picks]
    for k, (a, d, r) in enumerate(P):
        near = sorted(((share(r, x), i, y) for i, y, x in L), key=lambda t: -t[0])[:2]
        mate = sorted(((share(r, x), i, y) for i, y, x in P[:k]), key=lambda t: -t[0])[:1]
        same = [i for i, y, _ in L if d.get('parent') and y.get('parent') == d['parent']][:4]
        hit = [t for t in near + mate if t[0] >= floor]
        print(f"\n{'COPY?' if hit or same else 'clear'} {a} {d['_cat']} | {d['title'][:130]} | {d.get('color')} | same parent: {same}")
        for s, i, y in hit: print(f"    {s:.2f} {i} {y.get('cat') or y.get('_cat')} | {y['title'][:130]} | {y.get('color')}")


if __name__ == '__main__':
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    if sys.argv[1] == 'read': read(sys.argv[2])
    else: check(sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 0.35)
