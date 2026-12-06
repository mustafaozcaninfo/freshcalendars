"""Check category top drafts (briefs/category-page.md). Usage: check.py <slug> [<slug> ...]  (run from the repo root)"""
import sys, json, re, os
C = os.path.dirname(os.path.abspath(__file__)) + '/'
BAN = re.compile(r"\b(perfect|ultimate|best|must-have|amazing|premium|seamless|robust|elevate[sd]?|game-changer|best-in-class|we tested|hands-on|in our tests|funny|hilarious|adhd|dementia|alzheimer\w*|anxiety|stress|sleep|focus|productiv\w+|habit|faith|deliver\w*|by christmas|safe)\b|\$|—|!|\bnot\b[^.]{0,40}\bbut\b", re.I)
words = lambda t: len(re.findall(r"[\w'’-]+", t))
nums = lambda t: set(re.findall(r'\d+(?:\.\d+)?', t.replace(',', '')))
bad = 0
for s in sys.argv[1:]:
    F = json.load(open(C + s + '.facts.json')); e = []
    try: o = json.load(open(C + s + '.out.json'))
    except Exception as x: print('FAIL', s, 'no valid out file', x); bad += 1; continue
    P = {p['id']: p for p in F['products']}; lt = {i: (p['listing_title'] or '') + ' ' + ' '.join(p['features']) for i, p in P.items()}
    allnum = set().union(*[nums(t) for t in lt.values()]) | {'14'}
    if not 60 <= words(o.get('answer', '')) <= 100: e.append(f"answer {words(o.get('answer',''))} words (60 to 100)")
    if sum(p['name'] in o.get('answer', '') for p in P.values()) < 2: e.append('answer names fewer than 2 products by their name')
    r = o.get('rows') or []
    if not 5 <= len(r) <= 6: e.append('rows: need 5 or 6')
    if len({x.get('id') for x in r}) != len(r): e.append('rows: a product twice')
    for x in r:
        if x.get('id') not in P: e.append(f"row id {x.get('id')} not in facts"); continue
        if not re.search(r'listing|maker|lists|states', x['why'], re.I): e.append(f"row {x['id']}: why not attributed")
        miss = nums(x['why']) - nums(lt[x['id']])
        if miss: e.append(f"row {x['id']}: numbers not in its listing {sorted(miss)}")
    q = o.get('questions') or []
    if len(q) != 3: e.append('questions: need exactly 3')
    for x in q:
        if not x['q'].strip().endswith('?'): e.append('question without ?')
        if not 40 <= words(x['a']) <= 80: e.append(f"answer to '{x['q'][:30]}' {words(x['a'])} words (40 to 80)")
    txt = ' '.join([o.get('answer', '')] + [x['q'] + ' ' + x['a'] for x in q])
    miss = nums(txt) - allnum
    if miss: e.append(f'numbers in answer or questions not in any listing {sorted(miss)}')
    full = txt + ' ' + ' '.join(x['need'] + ' ' + x['why'] for x in r)
    b = sorted({m.group(0).lower() for m in BAN.finditer(full)})
    if b: e.append(f'banned wording {b}')
    if '<' in full: e.append('HTML in text')
    print('FAIL' if e else 'PASS', s, e); bad += bool(e)
sys.exit(1 if bad else 0)
