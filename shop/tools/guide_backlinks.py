"""Link product pages back to the guides that feature them.

  python3 shop/tools/guide_backlinks.py --since 2026-12-13            count the pages to write
  python3 shop/tools/guide_backlinks.py --since 2026-12-13 --apply    write them and clear the cache
  python3 shop/tools/guide_backlinks.py --guides slug-a,slug-b --apply

Why: a guide links its products, but nothing on a product page pointed at the guide, so a visitor who lands on one
product (most ChatGPT landings) had no way to the comparison. The block lists up to three enabled guides from
shop/articles/registry.json that show the product, newest first. It sits between <!--fc-guides--> markers, before
the sibling block (<!--fc-more-->) when there is one, and is replaced on every run, so a hidden guide drops out.
Only products of the guides chosen with --since (published_at) or --guides are touched. Without --apply nothing is
written. About one product a second; waits out 429 and empty answers.
"""
import html, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import ROOT, call  # noqa: E402

MARK = re.compile(r'\s*<!--fc-guides-->.*?<!--/fc-guides-->', re.S)


def block(guides):
    items = ''.join(f'<li><a href="/articles/{g["slug"]}">{html.escape(g["title"])}</a></li>' for g in guides)
    return f'\n<!--fc-guides--><div class="fc-guides"><h3>Guides that compare this product</h3><ul>{items}</ul></div><!--/fc-guides-->'


def get(path):
    for _ in range(6):
        s, r = call('GET', path)
        if s == 200 and r.get('data'): return r['data']
        time.sleep(12)
    raise SystemExit(f'no answer for {path}')


def main():
    a = sys.argv[1:]; apply = '--apply' in a
    since = a[a.index('--since') + 1] if '--since' in a else None
    only = set(a[a.index('--guides') + 1].split(',')) if '--guides' in a else None
    if not since and not only: raise SystemExit(__doc__)
    reg = [g for g in json.load(open(ROOT / 'shop/articles/registry.json')) if g.get('enabled', True) and g.get('products')]
    reg.sort(key=lambda g: g.get('published_at') or '', reverse=True)
    chosen = [g for g in reg if (only and g['slug'] in only) or (since and (g.get('published_at') or '') >= since)]
    ids = sorted({i for g in chosen for i in g['products']})
    print(f'{len(chosen)} guides, {len(ids)} products')
    wrote = 0
    for i in ids:
        p = get(f'products/{i}'); time.sleep(1.05)
        if not p.get('enabled'): continue
        old = p.get('content') or ''
        base = MARK.sub('', old)
        b = block([g for g in reg if i in g['products']][:3])
        k = base.find('<!--fc-more-->')
        new = base[:k].rstrip() + b + '\n' + base[k:] if k >= 0 else base.rstrip() + b
        if new == old: continue
        wrote += 1
        if apply:
            s, _ = call('PATCH', f'products/{i}', {'content': new}); time.sleep(1.05)
            print(i, s, flush=True)
            if s != 200: raise SystemExit(f'PATCH {i} answered {s}')
    if apply and wrote: print('cache', call('POST', 'store/clear-cache')[0])
    print(f'{wrote} pages {"written" if apply else "to write"}')


if __name__ == '__main__': main()
