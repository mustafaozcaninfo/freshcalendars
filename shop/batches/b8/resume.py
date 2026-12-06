"""Rebuild the gift batch's working files on a new machine (listing text is never in git: Amazon lets us keep it 24 hours).

  python3 shop/batches/b8/resume.py

Copies the batch scripts to .cache/shop/b8/, reads the picked ASINs (picks.json) again from the Creators API,
drops the ones no longer in stock, writes groups.json, allcats.json and pre-existing.json. Then run fetch.py."""
import sys, json, os, shutil, glob, time
sys.path.insert(0, 'shop/tools')
import amazon_creators as ac
from fs import call
S = 'shop/batches/b8/'; D = '.cache/shop/b8/'; os.makedirs(D, exist_ok=True)
for f in glob.glob(S + '*.py') + [S + 'TASK.md', S + 'catids.json']: shutil.copy(f, D)
picks = {p['asin']: p for p in json.load(open(S + 'picks.json'))}
got, errs = ac.items(list(picks))
keep = []
for d in got.values():
    p = picks.get(d['asin'])
    if not p or not d.get('price') or d.get('stock') not in ('IN_STOCK', 'IN_STOCK_SCARCE'): continue
    d['_cat'], d['_cid'] = p['cat'], p['cid']; keep.append(d)
json.dump(keep, open(D + 'groups.json', 'w'), indent=1)
cats, page = [], 1
while True:
    s, r = call('GET', f'categories?per_page=100&page={page}'); time.sleep(1.05)
    rows = r.get('data') or []
    cats += rows
    if len(rows) < 100: break
    page += 1
json.dump(cats, open(D + 'allcats.json', 'w'))
json.dump({}, open(D + 'pre-existing.json', 'w'))
print('picks', len(picks), 'still sold', len(keep), 'categories', len(cats))
