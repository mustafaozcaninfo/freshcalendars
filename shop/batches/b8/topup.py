"""Top-up for a gift category under the 15-product floor (PLAYBOOK 3.2): more picks for one category with the filters of
filter.py, written to .cache/shop/b8t/groups.json. Read the printed list, delete what does not belong, then import.

  python3 shop/batches/b8/topup.py gifts-for-grandparents 8 "query one" "query two" ..."""
import sys, json, re, os, glob
sys.path.insert(0, 'shop/tools')
import amazon_creators as ac
S = 'shop/batches/b8/'; T = '.cache/shop/b8t/'; os.makedirs(T, exist_ok=True)
cat, want, qs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
BAD = re.compile(re.search(r'BAD = re\.compile\(r"(.*?)", re\.I\)', open(S + 'pull.py').read()).group(1), re.I)
OFF = re.compile(re.search(r'OFF=re\.compile\(r"(.*?)", re\.I\)', open(S + 'filter.py').read()).group(1), re.I)
cid = json.load(open(S + 'catids.json'))[cat]
have = {p['asin'] for p in json.load(open(S + 'picks.json'))} | {v['asin'] for v in json.load(open('.cache/shop/audit/asin-map.json')).values() if v.get('asin')}
taken = {(d.get('brand') or d['title'].split()[0]).lower() for d in json.load(open('.cache/shop/b8/groups.json')) if d['_cat'] == cat}
raw = {}
for q in qs:
    got, total = ac.search(q, 2, minReviewsRating=4, minPrice=1500)
    print(q, '|', len(got), 'of', total, flush=True)
    for d in got: raw.setdefault(d['asin'], d)
keep, parents = [], set()
for d in sorted(raw.values(), key=lambda d: d['rank'] or 9e9):
    t = d['title'] or ''; b = (d.get('brand') or t.split()[0]).lower(); par = d['parent'] or d['asin']
    if d['asin'] in have or par in parents or b in taken or not d['rank']: continue
    if d['stock'] not in ('IN_STOCK', 'IN_STOCK_SCARCE') or not d['price'] or not 15 <= float(d['price']) <= 160: continue
    if len(d['features']) < 5 or not d.get('image') or '/I/01RmK+J4pJL' in d['image'] or not re.search(r'\d', t): continue
    if BAD.search(t + ' ' + ' '.join(d['features'])) or OFF.search(t): continue
    parents.add(par); taken.add(b); d['_cat'], d['_cid'] = cat, cid; keep.append(d)
keep = keep[:want * 2]
json.dump(keep, open(T + 'groups.json', 'w'), indent=1)
for d in keep: print(f"{d['asin']} {float(d['price']):6.2f} {d['rank']:>7} {d['title'][:110]}")
