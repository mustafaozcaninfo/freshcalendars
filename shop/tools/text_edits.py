"""Proposed changes to live shop texts as exact replacements: check them, apply them, take them back.

  python3 shop/tools/text_edits.py check <edits.json> [...]           every rule, against the texts as they were pulled
  python3 shop/tools/text_edits.py apply <edits.json> [...] [--apply] re-reads each page, replaces, writes; without --apply a dry run
  python3 shop/tools/text_edits.py undo <record.json>                 writes the old value of every field back

An edit: {"kind": "article|category|brand|page|product", "id": 1, "slug": "...", "field": "content", "old": "text that occurs
exactly once in the field", "new": "...", "class": "fact|link|stock|price|dated|language|clarity", "reason": "..."}.
Edits of one field are applied in order. Titles are not edited (the owner's order of Dec. 22, 2026), except with --titles, which
lets an edit of class "fact" correct a title, link_title or meta_title that states a wrong date or number. Slugs never change.
--scores does the same for the verdict, pros and cons of a score; the score itself is computed by the ratings scripts only.
The texts it checks against are in .cache/shop/depot/ (text.json, products.json, categories.json, listings.json, shop-prices.json)."""
import collections, datetime as dt, gzip, json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import ROOT, WORK, call  # noqa: E402
import article_check as ac  # noqa: E402
L = WORK / 'depot'; NOTITLE = {'title', 'meta_title', 'slug', 'link_title'}
FIELDS = {'article': {'content', 'subtitle', 'meta_description'}, 'category': {'content_top', 'content_bottom', 'subtitle', 'meta_description'},
          'brand': {'content', 'content_bottom', 'subtitle', 'meta_description'}, 'page': {'content', 'subtitle', 'meta_description'},
          'product': {'content', 'summary', 'subtitle', 'meta_description', 'highlights'}}
PATHS = {'article': 'articles', 'category': 'categories', 'brand': 'brands', 'page': 'pages', 'product': 'products'}
SCORES = {'author_verdict', 'author_pros', 'author_cons'} if '--scores' in sys.argv else set()   # facts in a score text; the number is never edited here
TITLES = '--titles' in sys.argv      # a wrong date or number in a title, corrected to the listing (class "fact" only)
LEN = {('product', 'title'): (30, 75), ('product', 'link_title'): (8, 60), ('product', 'meta_title'): (20, 65), ('product', 'summary'): (150, 340), ('product', 'subtitle'): (60, 170), ('product', 'meta_description'): (110, 160)}


def load():
    z = '-after' if '--after' in sys.argv else ''      # --after: against the texts as the first round left them
    X = json.load(open(L / f'text{z}.json')); D = {k: {x['id']: x for x in v} for k, v in (('article', X['articles']), ('brand', X['brands']), ('page', X['pages']),
        ('category', json.load(open(L / f'categories{z}.json'))), ('product', json.load(open(L / f'products{z}.json'))))}
    return D


def links_ok(html, D, own=''):
    live = {'products': {p['slug'] for p in D['product'].values()}, 'categories': {c['slug'] for c in D['category'].values() if c.get('enabled')},
            'articles': {a['slug'] for a in D['article'].values() if a.get('enabled')}, 'brands': {b['slug'] for b in D['brand'].values() if b.get('enabled')}}
    out = []
    for u in re.findall(r'href="(?:https://shop\.freshcalendars\.com)?/((?:products|categories|articles|brands)/[^"#?]+)', html):
        k, s = u.split('/', 1)
        if s.strip('/') not in live[k]: out.append(u)
    return out


def check(files, D=None):
    D = D or load(); bad = n = 0; good = []
    for f in files:
        E = json.load(open(f)); E = E['edits'] if isinstance(E, dict) else E; now = {}
        for x in E:
            e = []; k, i, fl = x.get('kind'), x.get('id'), x.get('field'); o = D.get(k, {}).get(i)
            if not o: e.append('no such page')
            elif fl in NOTITLE and not (TITLES and fl != 'slug' and x.get('class') == 'fact') or fl not in FIELDS[k] | NOTITLE | (SCORES if k == 'product' and x.get('class') == 'fact' else set()): e.append(f'field {fl} is not editable')
            else:
                raw = now.get((k, i, fl), o.get(fl)); cur = json.dumps(raw, ensure_ascii=False) if isinstance(raw, list) else (raw or '')
                if not x.get('old') or cur.count(x['old']) != 1: e.append(f"old text occurs {cur.count(x.get('old') or '~')} times")
                elif x['old'] == x.get('new'): e.append('nothing changes')
                else:
                    new = cur.replace(x['old'], x.get('new') or '')
                    t = ac.text_of(x.get('new') or '')
                    for name, rx in (('banned word', ac.BANNED), ('testing claim', ac.FAKE_TEST), ('urgency', ac.URGENCY)):
                        m = re.search(r'\b(?:' + rx + r')\b', t, re.I)
                        if m and m.group(0).lower() not in ac.text_of(x['old']).lower(): e.append(f'{name}: {m.group(0)}')
                    if '\u2014' in t or '!' in t: e.append('em dash or exclamation mark')
                    dl = set(links_ok(x.get('new') or '', D)); e += [f'dead link {u}' for u in dl]
                    for tag in ('p', 'table', 'tr', 'td', 'div', 'h2', 'h3', 'ul', 'li', 'a', 'tbody'):
                        if len(re.findall(f'<{tag}\\b', new)) - len(re.findall(f'</{tag}>', new)) not in (0, len(re.findall(f'<{tag}\\b', cur)) - len(re.findall(f'</{tag}>', cur))): e.append(f'<{tag}> no longer balanced')
                    if fl == 'meta_description' and k != 'product' and not 100 <= len(new) <= 160: e.append(f'meta_description {len(new)} characters')
                    lo, hi = LEN.get((k, fl), (0, 1e9))
                    if not lo <= len(new) <= hi: e.append(f'{fl} {len(new)} characters ({lo}-{hi})')
                    if fl == 'author_verdict' and (len(new) > 600 or 'we did not test it by hand' not in new): e.append('verdict: 600 characters and the closing note')
                    if fl in ('author_pros', 'author_cons') and (any(len(z) > 160 for z in json.loads(new)) or not json.loads(new)): e.append(f'{fl}: 1 or more items of 160 characters')
                    if len(cur) > 600 and len(new) < .6 * len(cur): e.append('removes over 40% of the text')
                    if not e: now[(k, i, fl)] = json.loads(new) if isinstance(raw, list) else new
            if e: bad += 1; print('FAIL', os.path.basename(f), k, i, fl, e, '|', (x.get('old') or '')[:70])
            else: n += 1; good.append(x)
        for (k, i, fl) in [z for z in now if z[0] == 'article' and z[2] == 'content']:      # no new problem by the guide checker
            a, r = D[k][i], next((r for r in ac.load(ac.REGISTRY, []) if r.get('id') == i), {})
            def fails(c):
                p = L / f'chk-{os.getpid()}.json'; p.write_text(json.dumps({'slug': a['slug'], 'title': a['title'], 'meta_description': now.get((k, i, 'meta_description'), a['meta_description']), 'type': r.get('type') if r.get('type') in ac.TYPES else 'best',
                    'primary_query': r.get('primary_query') or a['title'], 'cluster': r.get('cluster') or a['slug'], 'products': sorted({int(q) for q in re.findall(r'\[product id="(\d+)"\]', c)}) or [0], 'content': c, 'author': 'Jessica Hartwell', 'image_query': 'x', 'related': []}))
                s = {re.sub(r'\d+', 'N', m) for t, m in ac.check(str(p)) if t == 'FAIL'}; p.unlink(); return s
            more = fails(now[(k, i, fl)]) - fails(a['content'])
            if more: bad += 1; print('FAIL', os.path.basename(f), a['slug'], 'the edited guide fails:', sorted(more)[:4])
    print(f'{n} edits pass, {bad} problems'); return bad, good


def api(m, p, b=None):
    for _ in range(8):
        try: s, r = call(m, p, b)
        except Exception: time.sleep(8); continue
        if s != 429: return s, r
        time.sleep(20)
    return s, r


def reads(G):
    """The live pages to be written, read just before their turn: a page of the shop's list (100 records) at a time, so that a
    record is at most two minutes old when it is written and costs one request, not two. A few pages are read one by one."""
    for kind in ('product', 'article', 'category', 'brand', 'page'):
        want = [i for k, i in G if k == kind]
        if len(want) < 12:
            for i in want:
                s, r = api('GET', f'{PATHS[kind]}/{i}'); yield kind, i, (r.get('data') or None) if s == 200 else None
            continue
        left, n = set(want), 1
        while left:
            s, r = api('GET', f'{PATHS[kind]}?per_page=100&page={n}')
            for o in r.get('data') or []:
                if o['id'] in left: left.discard(o['id']); yield kind, o['id'], o
            if n >= ((r.get('meta') or {}).get('last_page') or 1): break
            n += 1
        for i in left: s, r = api('GET', f'{PATHS[kind]}/{i}'); yield kind, i, (r.get('data') or None) if s == 200 else None


def apply(files, write):
    G = collections.OrderedDict(); rec, done, skip, seen = [], 0, 0, 0
    for f in files:
        E = json.load(open(f))
        for x in (E['edits'] if isinstance(E, dict) else E): G.setdefault((x['kind'], x['id']), []).append(x)
    name = ROOT / 'shop/data/state' / f"text-edits-{dt.datetime.now(dt.timezone.utc):%Y-%m-%d-%H%M%S}.json.gz"
    def keep(): name.write_bytes(gzip.compress((json.dumps(rec, indent=0, ensure_ascii=False) + '\n').encode()))
    for k, i, o in reads(G):
        E = G[(k, i)]; seen += 1
        if o and any(x['field'] not in o for x in E): s, r = api('GET', f'{PATHS[k]}/{i}'); o = (r.get('data') or None) if s == 200 else None
        if not o: print('skip: not readable', k, i, flush=True); skip += len(E); continue
        body, used = {}, []
        for x in E:
            raw = body.get(x['field'], o.get(x['field'])); cur = json.dumps(raw, ensure_ascii=False) if isinstance(raw, list) else (raw or '')
            if cur.count(x['old']) != 1: print('skip: text changed since the read', k, i, x['field'], x['old'][:60].replace('\n', ' '), flush=True); skip += 1; continue
            v = cur.replace(x['old'], x['new']); body[x['field']] = json.loads(v) if isinstance(raw, list) else v; used.append({q: x.get(q) for q in ('field', 'old', 'new', 'class', 'reason')})
        if not body: continue
        if write:
            s, r = api('PATCH', f'{PATHS[k]}/{i}', body)
            if s != 200: print('FAILED', k, i, s, json.dumps(r)[:200], flush=True); skip += len(used); continue
            rec.append({'kind': k, 'id': i, 'slug': o.get('slug'), 'edits': used})
            if len(rec) % 25 == 0: keep()
            if len(rec) % 100 == 0: print(k, len(rec), 'of', len(G), 'pages written', flush=True)
        done += len(used)
    if write: keep(); print('cache', call('POST', 'store/clear-cache')[0], '| record', name.relative_to(ROOT))
    print(f'{len(G)} pages, {done} edits', 'written' if write else 'would be written', f'| skipped {skip}')


def undo(f):
    for r in reversed(json.loads(gzip.open(f).read() if f.endswith('.gz') else open(f).read())):
        s, j = api('GET', f"{PATHS[r['kind']]}/{r['id']}"); o = j.get('data') or {}; body = {}
        for x in reversed(r['edits']):
            raw = body.get(x['field'], o.get(x['field'])); cur = json.dumps(raw, ensure_ascii=False) if isinstance(raw, list) else (raw or '')
            if x['new'] and cur.count(x['new']) == 1: v = cur.replace(x['new'], x['old']); body[x['field']] = json.loads(v) if isinstance(raw, list) else v
            else: print('by hand:', r['kind'], r['id'], x['field'], x['old'][:80])
        if body: print(r['kind'], r['id'], api('PATCH', f"{PATHS[r['kind']]}/{r['id']}", body)[0])


if __name__ == '__main__':
    a = [x for x in sys.argv[2:] if not x.startswith('--')]; cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'check': sys.exit(1 if check(a)[0] else 0)
    elif cmd == 'apply': apply(a, '--apply' in sys.argv)
    elif cmd == 'undo': undo(a[0])
    else: sys.exit(__doc__)
