"""Batch 8 (Dec. 6): Christmas gifts by recipient, picked by the playbook filter (shop/PLAYBOOK.md section 2) and Amazon's sales rank."""
import sys, json, glob, re, collections
sys.path.insert(0, 'shop/tools')
import amazon_creators as ac
D = '.cache/shop/b8/'
Q = {
 'gifts-for-mom': ['christmas gifts for mom', 'gifts for mom from daughter', 'mom gift box set', 'personalized gift for mom birthstone', 'gifts for mom who has everything', 'digital picture frame gift for mom'],
 'gifts-for-dad': ['christmas gifts for dad', 'gifts for dad who wants nothing', 'dad gift set tools gadgets', 'desk organizer charging station gift for men', 'grilling gift set for dad', 'gifts for dad from daughter'],
 'gifts-for-coworkers': ['christmas gifts for coworkers', 'office desk gifts for coworkers', 'desk gift set notebook pen', 'employee appreciation gifts bulk', 'boss gift desk decor', 'insulated tumbler gift set'],
 'gifts-for-teens': ['christmas gifts for teen girls', 'christmas gifts for teen boys', 'gifts for 14 year old girl', 'gifts for 15 year old boy', 'teen room decor led gift', 'journal kit for teen girls'],
 'gifts-for-grandparents': ['christmas gifts for grandma', 'christmas gifts for grandpa', 'grandparents gift family photo frame', 'digital photo frame for grandparents wifi', 'grandma gift blanket', 'memory book for grandparents'],
 'white-elephant-gifts': ['white elephant gifts for adults', 'secret santa gifts under 25', 'gift exchange gifts unisex', 'white elephant gift ideas useful', 'yankee swap gifts under 30'],
 'teacher-gifts': ['christmas gifts for teachers', 'teacher appreciation gift set', 'teacher tote bag gift', 'teacher desk gift personalized'],
}
TITLE = {'gifts-for-mom': 'Gifts for Mom', 'gifts-for-dad': 'Gifts for Dad', 'gifts-for-coworkers': 'Gifts for Coworkers', 'gifts-for-teens': 'Gifts for Teens', 'gifts-for-grandparents': 'Gifts for Grandparents', 'white-elephant-gifts': 'White Elephant Gifts', 'teacher-gifts': 'Teacher Gifts'}
CAP = {'gifts-for-mom': 48, 'gifts-for-dad': 48, 'gifts-for-coworkers': 45, 'gifts-for-teens': 45, 'gifts-for-grandparents': 45, 'white-elephant-gifts': 45, 'teacher-gifts': 30}
BAD = re.compile(r"wine|whiskey|whisky|bourbon|beer|cocktail|vodka|tequila|shot glass|flask|cbd|hemp|vape|cigar|ash ?tray|knife|knives|blade|tactical|supplement|vitamin|massag|heating pad|pain relief|weight loss|\badult\b|sexy|naughty|fart|poop|\bass\b|penis|boob|f\*|sh\*t|bitch|damn|renewed|refurbished|\bused\b|lottery|scratch", re.I)
have = set()
for f in glob.glob('.cache/shop/*/products*.json') + glob.glob('.cache/shop/*/groups.json') + glob.glob('.cache/shop/adv2/have-asins.txt'):
    try:
        if f.endswith('.txt'): have |= set(open(f).read().split()); continue
        for p in json.load(open(f)):
            if isinstance(p, dict) and p.get('asin'): have.add(p['asin'])
            for o in (p.get('offers') or []) if isinstance(p, dict) else []:
                if o.get('merchant_product_id'): have.add(o['merchant_product_id'])
    except Exception as e: print('skip', f, e)
have |= {v['asin'] for v in json.load(open('.cache/shop/audit/asin-map.json')).values() if v.get('asin')}
have |= {v['asin'] for v in json.load(open('.cache/shop/audit/stock-hidden.json')).values() if v.get('asin')}
print('known asins', len(have), flush=True)
raw = {}
for cat, qs in Q.items():
    for q in qs:
        for f in ({'minReviewsRating': 4, 'minPrice': 1500}, {'minReviewsRating': 4, 'minPrice': 6000}):
            got, total = ac.search(q, 3 if f['minPrice'] == 1500 else 2, **f)
            print(cat, '|', q, f['minPrice'], '|', len(got), 'of', total, flush=True)
            for d in got: d['_cat'] = cat; d['_q'] = q; raw.setdefault(d['asin'], d)
json.dump(list(raw.values()), open(D + 'raw.json', 'w'))
keep, parents, brands, drop, n, n60 = [], set(), collections.Counter(), collections.Counter(), collections.Counter(), collections.Counter()
def ok(d):
    t = d['title'] or ''
    if d['asin'] in have: return 'have'
    if d['stock'] not in ('IN_STOCK', 'IN_STOCK_SCARCE') or not d['price']: return 'no stock or price'
    if len(d['features']) < 5: return 'under 5 bullets'
    if not d.get('image') or '/I/01RmK+J4pJL' in d['image']: return 'no picture'
    if not re.search(r'\d', t): return 'no number in title'
    if BAD.search(t + ' ' + ' '.join(d['features'])): return 'off limits'
    if float(d['price']) < 15: return 'under $15'
    return None
order = sorted(raw.values(), key=lambda d: d['rank'] or 9e9)
for want60 in (True, False):   # first the $60+ share of each category (40% of the cap), then the rest by sales rank
    for d in order:
        c = d['_cat']; p = float(d['price'] or 0)
        if d.get('_kept'): continue
        if want60 and (p < 60 or n60[c] >= int(CAP[c] * .4)): continue
        why = ok(d)
        if why:
            if not want60: drop[why] += 1
            continue
        par = d['parent'] or d['asin']; b = (d['brand'] or d['title'].split()[0]).lower()
        if par in parents or par in have: drop['same parent'] += not want60; continue
        if brands[(c, b)] >= 2: drop['third of a brand'] += not want60; continue
        if n[c] >= CAP[c]: drop['over cap'] += not want60; continue
        parents.add(par); brands[(c, b)] += 1; n[c] += 1; n60[c] += p >= 60; d['_kept'] = 1; keep.append(d)
print('raw', len(raw), 'kept', len(keep), dict(drop)); print('per category', dict(n)); print('at $60 or more', dict(n60))
json.dump(keep, open(D + 'groups.json', 'w'), indent=1)
