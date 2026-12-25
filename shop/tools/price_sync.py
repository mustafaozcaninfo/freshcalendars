"""Bring the shop's stored Amazon prices in line with Amazon's own answer (Creators API).

  python3 shop/tools/price_sync.py                 what differs (a dry run)
  python3 shop/tools/price_sync.py --apply [N]     writes the N largest differences (default: all) to the offers

Why: the platform re-reads prices in a paced job that takes about five days for the whole catalog. A visitor's browser loads
today's price when the page opens, but the page a crawler reads, the product cards and the ChatGPT feed show the stored one.
Every price written here was read from Amazon in the same run. `price_checked_at` cannot be set through the API, so the page keeps
the older check date until the platform's own job comes by. Differences under 2% are left to that job.
Run it after stock_pass.py: that pass has just read every price (audit/amazon-now.json), so only the differing ones are asked
again. 150 list calls, then one write a second."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import ROOT, WORK, call  # noqa: E402
import amazon_creators as ac  # noqa: E402


def api(m, p, b=None):
    for _ in range(8):
        try: s, r = call(m, p, b)
        except Exception: time.sleep(8); continue
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def main():
    m = json.load(open(ROOT / 'shop/data/state/asin-map.json')); live = {v['asin'] for v in m.values() if v.get('asin')}
    day = WORK / 'audit' / 'amazon-now.json'; old = WORK / 'depot' / 'listings.json'      # today's stock pass, or an earlier full read
    seen = json.load(open(day)) if day.exists() else {}
    seen = seen['prices'] if seen.get('day') == time.strftime('%Y-%m-%d', time.gmtime()) else json.load(open(old)) if old.exists() else {}
    offers, n = {}, 1
    while True:
        s, r = api('GET', f'offers?per_page=100&page={n}&merchant=amazon')
        for o in r['data']:
            a = o['merchant_offer_id']
            if a in live and o.get('enabled') and o.get('price') and not o.get('price_hidden'): offers[a] = (o['id'], float(o['price']), float(o['price_full'] or 0), (o.get('price_checked_at') or '')[:10])
        if n >= r['meta']['last_page']: break
        n += 1
    (WORK / 'offers-now.json').write_text(json.dumps(offers))   # what the shop stored, with the day the platform checked it
    gap = lambda a, p: abs(offers[a][1] - p) / p
    # an earlier read picks the candidates; without one every offer is asked again
    ask = [a for a in offers if not seen.get(a) or (seen[a].get('price') and gap(a, float(seen[a]['price'])) >= .02)]
    now, _ = ac.items(ask); todo = []
    for a, d in now.items():
        if d.get('price') and d['stock'] in ('IN_STOCK', 'IN_STOCK_SCARCE') and gap(a, float(d['price'])) >= .02:
            p = float(d['price']); w = float(d['was']) if d.get('was') and float(d['was']) > p else p
            todo.append((gap(a, p), offers[a][0], a, offers[a][1], p, w, offers[a][3]))
    todo.sort(reverse=True); print(len(offers), 'offers,', len(ask), 'asked,', len(todo), 'differ by 2% or more,', sum(t[0] >= .1 for t in todo), 'by 10% or more', flush=True)
    for t in todo[:5]: print(f'  {t[2]} shop {t[3]} amazon {t[4]} (checked {t[6]})')
    if '--apply' not in sys.argv: return
    k = [int(x) for x in sys.argv if x.isdigit()]; todo = todo[:k[0]] if k else todo; ok = 0; rec = []
    for g, i, a, old, p, w, _ in todo:
        s, r = api('PATCH', f'offers/{i}', {'price': p, 'price_full': w})
        if s == 200: ok += 1; rec.append([i, a, old, p])
        else: print('FAILED', a, s, json.dumps(r)[:120], flush=True)
        if ok % 100 == 0 and ok: print(ok, 'of', len(todo), flush=True)
    (WORK / 'price-sync.json').write_text(json.dumps(rec)); call('POST', 'store/clear-cache'); print(ok, 'prices written')


if __name__ == '__main__': main()
