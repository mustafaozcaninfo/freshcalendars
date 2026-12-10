"""Give every guide at least two inbound links from related guides.

  python3 shop/tools/article_links.py            plan only: which guide gets a link from which (run --sync first)
  python3 shop/tools/article_links.py --apply    write it: backup, fresh read, PATCH, read back, one source a second
  python3 shop/tools/article_links.py --apply --only <source-slug>    one source, to check the result live first

Why: a guide no other guide links to is found late by Google (shop-article skill, "Link in"). On Dec. 11, 2026 the
platform's Internal Links page counted 52 such guides. This tool reads the synced corpus
(`article_check.py --sync`), counts the links between live guides, and for every guide with fewer than two inbound
links picks the most related guides as sources (hand-picked ones in `shop/articles/also-links.json` first, then
TF-IDF similarity plus shared products). Each source gets one paragraph between <!--fc-also--> markers, placed
before its last H2, holding one hand-written sentence per target from the same JSON file. The block is replaced
on every run, so the tool can be run again after new guides go live. A source carries at most three such links.
A target with no sentence in the JSON file is reported and skipped: write its sentence first.
"""
import collections, html, json, math, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call, backup  # noqa: E402
import article_check as ac  # noqa: E402

SAY = ac.REGISTRY.parent / 'also-links.json'
MARK = re.compile(r'\s*<!--fc-also-->.*?<!--/fc-also-->', re.S)
LINK = re.compile(r'href="(?:https://shop\.freshcalendars\.com)?/articles/([a-z0-9-]+)')
WANT, PER_SOURCE, FLOOR = 2, 3, 0.15


def plan():
    reg = {r['slug']: r for r in json.loads(ac.REGISTRY.read_text()) if r.get('enabled')}
    files = {s: (ac.CORPUS / f'{s}.html').read_text() for s in reg if (ac.CORPUS / f'{s}.html').exists()}
    bare = {s: MARK.sub('', c) for s, c in files.items()}        # links counted without our own block
    say = {k: v for k, v in json.loads(SAY.read_text()).items() if not k.startswith('_')}
    inb = {s: set() for s in bare}
    for o, c in bare.items():
        for m in set(LINK.findall(c)):
            if m in inb and m != o: inb[m].add(o)
    tok = {s: re.findall(r'[a-z]{3,}', (reg[s]['title'].lower() + ' ') * 6 + ac.text_of(c).lower()) for s, c in bare.items()}
    df = collections.Counter(w for s in tok for w in set(tok[s])); n = len(tok); vec = {}
    for s, ws in tok.items():
        v = {w: (1 + math.log(c)) * math.log(n / df[w]) for w, c in collections.Counter(ws).items() if df[w] < n * 0.6}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1; vec[s] = {w: x / norm for w, x in v.items()}

    def score(a, b):
        shared = len(set(reg[a].get('products') or []) & set(reg[b].get('products') or []))
        return sum(x * vec[b].get(w, 0) for w, x in vec[a].items()) + 0.03 * shared

    load, out, skipped = collections.Counter(), collections.defaultdict(list), []
    for t in sorted(bare, key=lambda s: (len(inb[s]), s)):
        need = WANT - len(inb[t])
        if need <= 0: continue
        if t not in say: skipped.append((t, 'no sentence in also-links.json')); continue
        ranked = [s for s in say[t].get('from', []) if s in bare]
        ranked += [s for x, s in sorted(((score(t, s), s) for s in bare if s != t), reverse=True) if x >= FLOOR and s not in ranked]
        got = 0
        for s in ranked:
            if got >= need: break
            if s in inb[t] or s == t or load[s] >= PER_SOURCE: continue
            out[s].append(t); load[s] += 1; got += 1
        if got < need: skipped.append((t, f'{need - got} link(s) short: no related guide above the floor'))
    return reg, files, say, out, skipped, inb


def block(targets, say, reg):
    parts = []
    for t in targets:
        text = say[t]['say']; m = re.search(r'\[(.+?)\]', text)
        a = f'<a href="/articles/{t}">{html.escape(m.group(1))}</a>'
        parts.append(html.escape(text[:m.start()]) + a + html.escape(text[m.end():]))
    return '\n<!--fc-also--><p class="fc-also">' + ' '.join(parts) + '</p><!--/fc-also-->\n'


def place(content, blk):
    c = MARK.sub('', content)
    i = c.rfind('<h2')
    return (c[:i].rstrip() + blk + c[i:]) if i > 0 else c.rstrip() + blk


def get(path):
    for _ in range(6):
        s, r = call('GET', path)
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def main(apply):
    reg, files, say, out, skipped, inb = plan()
    print(len(out), 'sources,', sum(len(v) for v in out.values()), 'links;',
          sum(1 for s in inb if not inb[s]), 'guides with no inbound link,', sum(1 for s in inb if len(inb[s]) == 1), 'with one')
    for t, why in skipped: print('skipped', t, '|', why)
    res = collections.Counter()
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    for s, targets in sorted(out.items()):
        if only and s != only: continue
        if not apply: print(s, '->', ', '.join(targets)); continue
        st, r = get(f"articles/{reg[s]['id']}"); time.sleep(1.05)
        if st != 200: res[f'get {st}'] += 1; continue
        cur = r['data'].get('content') or ''
        new = place(cur, block(targets, say, reg))
        if new == cur: res['same'] += 1; continue
        backup(f"article-{reg[s]['id']}-before-also", r['data'])
        for _ in range(5):
            st, r2 = call('PATCH', f"articles/{reg[s]['id']}", {'content': new})
            if st != 429: break
            time.sleep(20)
        time.sleep(1.05)
        ok = st == 200 and all(f'/articles/{t}"' in ((r2.get('data') or {}).get('content') or '') for t in targets)
        res['written' if ok else f'failed {st}'] += 1
        if ok: (ac.CORPUS / f'{s}.html').write_text(r2['data']['content'])
        else: print('FAILED', s, st, str(r2)[:200])
    if apply: print(dict(res))


if __name__ == '__main__':
    main('--apply' in sys.argv)
