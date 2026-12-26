"""Supply scan: does Amazon hold enough new, passing listings for a cell before it is queued?

  python3 shop/tools/supply_scan.py candidates.json [--pages 4]

candidates.json: {"<cell-slug>": ["<search query>", "<regex the title or bullets must match>", <price floor in cents>], ...}
Prints, per candidate: listings read, already in the shop, passing (in stock, priced, five bullets or more, a number
in the title, not off limits by batch.BAD, matching the regex), brands among them and their median price, and writes
the same to .cache/shop/audit/supply-scan-<date>.json. One query and four pages a candidate, so a cell with three
queries and six pages finds more; queue a candidate at 24 passes or more. Reads the Creators API only, not the shop.
"""
import datetime as dt, json, os, re, statistics, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import amazon_creators as ac, batch  # noqa: E402
from fs import WORK  # noqa: E402


def main():
    a = sys.argv[1:]
    if not a: raise SystemExit(__doc__)
    pages = int(a[a.index('--pages') + 1]) if '--pages' in a else 4
    have, out = batch.known() | batch.depot_asins(), {}
    for k, (q, must, floor) in json.load(open(a[0])).items():
        got = []
        for _ in range(3):
            try: got, _total = ac.search(q, pages, minReviewsRating=4, minPrice=floor); break
            except Exception: time.sleep(8)
        ok, inshop = [], 0
        for d in got:
            t = d['title'] or ''; txt = t + ' ' + ' '.join(d['features'])
            if d['asin'] in have: inshop += 1; continue
            if (d['stock'] not in ('IN_STOCK', 'IN_STOCK_SCARCE') or not d['price'] or len(d['features']) < 5
                    or not re.search(r'\d', t) or batch.BAD.search(txt) or not re.search(must, txt, re.I)): continue
            ok.append(d)
        pr = [float(d['price']) for d in ok]
        out[k] = {'q': q, 'listings': len(got), 'in_shop': inshop, 'pass': len(ok),
                  'brands': len({(d.get('brand') or d['title'].split()[0]).lower() for d in ok}),
                  'median': round(statistics.median(pr)) if pr else 0}
        print(k, out[k], flush=True)
    json.dump(out, open(WORK / 'audit' / f'supply-scan-{dt.date.today()}.json', 'w'), indent=1)


if __name__ == '__main__': main()
