"""Seed .cache/shop/audit/asin-map.json when it is empty or short (a fresh machine, state never pushed).

  python3 shop/tools/seed_map.py [minutes]     default 60; resumable, saves every 200 products, then run state.py push

stock_pass.py reads a missing product one call at a time and saves only at the end: with 6,400 products missing
that is over three hours and nothing is kept if it stops. This does the same reads (stock_pass.entry) from two
threads paced to 57 calls a minute together, under the API's 60, and can stop and resume. Reads only."""
import json, sys, threading, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call  # noqa: E402
import stock_pass as sp  # noqa: E402

DEADLINE = time.time() + 60 * float(sys.argv[1] if len(sys.argv) > 1 else 60)
m = sp.load(sp.MAP, {})
live, page = {}, 1
while True:
    s, r = call('GET', f'products?per_page=100&page={page}&enabled=true'); time.sleep(1.05)
    if s == 429: time.sleep(20); continue
    for p in r.get('data', []): live[str(p['id'])] = p['slug']
    if page >= (r.get('meta') or {}).get('last_page', page): break
    page += 1
todo = sorted((i for i in live if i not in m), key=int)
print('live', len(live), 'in map', len(m), 'to read', len(todo), flush=True)
lock, slot, n = threading.Lock(), [time.time()], [0]


def work():
    while time.time() < DEADLINE:
        with lock:
            if not todo: return
            i = todo.pop()
            wait = slot[0] - time.time(); slot[0] = max(slot[0], time.time()) + 1.05
        if wait > 0: time.sleep(wait)
        try: s, r = call('GET', f'products/{i}?include=offers,categories')
        except Exception: continue
        if s == 429:
            with lock: slot[0] = time.time() + 20
            continue
        d = r.get('data') or {}
        with lock:
            if s == 200 and d.get('categories'): m[i] = sp.entry(d); n[0] += 1
            if n[0] % 200 == 0: json.dump(m, open(sp.MAP, 'w')); print(n[0], flush=True)


ts = [threading.Thread(target=work) for _ in range(2)]
[t.start() for t in ts]; [t.join() for t in ts]
json.dump(m, open(sp.MAP, 'w'))
print('done: map', len(m), 'live', len(live), 'left', len([i for i in live if i not in m]), flush=True)
