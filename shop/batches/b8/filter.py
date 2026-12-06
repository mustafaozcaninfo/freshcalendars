"""Second pass over raw.json: the $60 quota pulled bulk packs and gadgets, so gifts are picked by sales rank alone, one per brand,
without bulk packs, sized clothing, health or faith products and risky hardware."""
import json,re,collections,sys
sys.path.insert(0,'.cache/shop/b8')
D='.cache/shop/b8/'; raw=json.load(open(D+'raw.json'))
src=open(D+'pull.py').read(); ns={}
exec(src.split("have = set()")[0],ns)   # Q, TITLE, BAD, have
BAD=ns['BAD']; mine={d['asin'] for d in raw}
import glob
have=set()
for f in glob.glob('.cache/shop/*/products*.json'):
    try:
        for q in json.load(open(f)):
            for o in (q.get('offers') or []) if isinstance(q,dict) else []:
                if o.get('merchant_product_id'): have.add(o['merchant_product_id'])
    except Exception: pass
have|={v['asin'] for v in json.load(open('.cache/shop/audit/asin-map.json')).values() if v.get('asin')}|{v['asin'] for v in json.load(open('.cache/shop/audit/stock-hidden.json')).values() if v.get('asin')}
KIND=re.compile(r'journal kit|diary|necklace|bracelet|ring\b|blanket|neon|picture frame|photo frame|spa|gift basket|gift box|tumbler|mug|candle|puzzle|lamp|projector|name ?plate|plaque|desk sign|notebook|slime|speaker|game|lego|spice',re.I); kinds=collections.Counter()
OFF=re.compile(r"\bbulk\b|appreciation gifts|\b(1[0-9]|[2-9]\d|\d{3,})\s*-?\s*(pcs|pack|sets?|pieces|pc)\b|\b(US|size)\s?\d|slipper|shirt|\bboots?\b|jacket|hoodie|pajama|socks|\bbra\b|scooter|helmet|drone|jump starter|curling|hair dryer|straightener|smart ring|fitness track|heart rate|stress relief|anxiety|chakra|crystal tree|money tree|christian|bible|faith|prayer|scripture|\bgod\b|jesus|church|sanitizer|lip balm|night vision|metal detector|laser tag|hot dog|vacuum sealer|baby|newborn|toddler|pregnan|valentine|mother'?s day|father'?s day|easter|halloween|10k|14k|solid gold|steamer|pickleball|golf|heated (jacket|vest)|essential oil|diffuser|electric blanket|heated blanket|heating", re.I)
CAP=40; MAXP=160
keep,parents,brands,drop,n=[],set(),set(),collections.Counter(),collections.Counter()
for d in sorted(raw,key=lambda d:d['rank'] or 9e9):
    t=d['title'] or ''; c=d['_cat']; txt=t+' '+' '.join(d['features'])
    if d['asin'] in have: drop['have']+=1; continue
    if d['stock'] not in('IN_STOCK','IN_STOCK_SCARCE') or not d['price']: drop['no stock or price']+=1; continue
    p=float(d['price'])
    if p<15 or p>MAXP: drop['price outside 15 to 160']+=1; continue
    if len(d['features'])<5: drop['under 5 bullets']+=1; continue
    if not d.get('image') or '/I/01RmK+J4pJL' in d['image']: drop['no picture']+=1; continue
    if not re.search(r'\d',t): drop['no number in title']+=1; continue
    if BAD.search(txt) or OFF.search(t): drop['off limits']+=1; continue
    if not d['rank']: drop['no sales rank']+=1; continue
    par=d['parent'] or d['asin']; b=(d['brand'] or t.split()[0]).lower()
    if par in parents: drop['same parent']+=1; continue
    if (c,b) in brands: drop['second of a brand']+=1; continue
    if n[c]>=CAP: drop['over cap']+=1; continue
    km=KIND.search(t); kd=(c,km.group(0).lower() if km else t.split()[0].lower())
    if kinds[kd]>=(4 if km else 2): drop['fifth of a kind']+=1; continue
    kinds[kd]+=1
    parents.add(par); brands.add((c,b)); n[c]+=1; keep.append(d)
print('kept',len(keep),dict(n)); print(dict(drop))
print('at $60+',sum(float(d['price'])>=60 for d in keep),'| $30-60',sum(30<=float(d['price'])<60 for d in keep),'| under $30',sum(float(d['price'])<30 for d in keep))
json.dump(keep,open(D+'groups.json','w'),indent=1)
by=collections.defaultdict(list)
for d in keep: by[d['_cat']].append(d)
for c,g in by.items():
    print('==',c)
    for d in g: print(f"  {float(d['price']):6.2f} {d['rank']:>7} {d['title'][:88]}")
