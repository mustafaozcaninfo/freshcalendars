"""Carry the shop's small state between machines through git: ids, ASINs, slugs and counters, never listing text.

  python3 shop/tools/state.py pull     shop/data/state/*.json -> .cache/shop/audit/   (first step of every routine)
  python3 shop/tools/state.py push     the other way, after stock_pass.py or a batch  (then commit shop/data/state)

Files: asin-map.json (id -> asin, slug, category), stock-strikes.json (dead days in a row), stock-hidden.json (hidden
products and their redirects), prune.json (pages taken out of search and when)."""
import json, os, shutil, sys
S, A = 'shop/data/state/', '.cache/shop/audit/'
FILES = ('asin-map.json', 'stock-strikes.json', 'stock-hidden.json', 'prune.json', 'pruned.json')
os.makedirs(S, exist_ok=True); os.makedirs(A, exist_ok=True)
cmd = sys.argv[1] if len(sys.argv) > 1 else ''
for f in FILES:
    src, dst = (S + f, A + f) if cmd == 'pull' else (A + f, S + f)
    if cmd not in ('pull', 'push'): sys.exit(__doc__)
    if not os.path.exists(src): continue
    d = json.load(open(src))
    if f == 'asin-map.json' and os.path.exists(dst):      # never lose an entry either side added
        old = json.load(open(dst))
        # batch.py move and post write the git copy directly, so on push the git copy wins for a product both sides hold
        d = {**d, **old} if cmd == 'push' else {**old, **d}
    json.dump(d, open(dst, 'w'), indent=0, sort_keys=True); print(cmd, f, len(d))
