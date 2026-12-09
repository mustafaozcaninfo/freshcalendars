"""Sibling links from the live state: list every enabled product (content included), take each page's category from its
own block, rebuild the ring of eight among enabled products, write only the pages whose block changed.

  python3 shop/tools/relink.py            count the pages to rewrite
  python3 shop/tools/relink.py --apply    write them (about one a second) and clear the cache

Delete .cache/shop/relink/live.json and done.json before a new run: they hold the last run's snapshot and log."""
import sys,json,time,re,html,os,collections
sys.path.insert(0,'shop/tools')
import more_links as ml
from fs import call
D='.cache/shop/relink/'; os.makedirs(D,exist_ok=True); apply='--apply' in sys.argv
if os.path.exists(D+'live.json'): P=json.load(open(D+'live.json'))
else:
    P,page=[],1
    while True:
        s,r=ml.get(f'products?per_page=100&page={page}&enabled=true'); time.sleep(1.05)
        P+=[{'id':p['id'],'slug':p['slug'],'name':p['title'],'content':p.get('content')} for p in r['data'] if p.get('enabled')]
        if page>=r['meta']['last_page']: break
        page+=1
    json.dump(P,open(D+'live.json','w'))
amap=json.load(open('.cache/shop/audit/asin-map.json')); label={}
if os.path.exists('shop/data/state/asin-map.json'): amap.update(json.load(open('shop/data/state/asin-map.json')))   # batch.py move and post write the git copy
for p in P:
    m=re.search(r'<!--fc-more-->.*?<h3>More (.*?)</h3>.*?/categories/([a-z0-9-]+)">See all',p['content'] or '',re.S)
    if m: p['cat']=m.group(2); label[p['cat']]=html.unescape(m.group(1))
    else: p['cat']=(amap.get(str(p['id'])) or {}).get('cat')
if os.path.exists(D+'labels.json'):   # a category opened by this batch has no block yet to read its heading from: {slug: title}
    for k,v in json.load(open(D+'labels.json')).items(): label.setdefault(k,v)
by=collections.defaultdict(list); nocat=[p['id'] for p in P if not p['cat']]
for p in P:
    if p['cat']: by[p['cat']].append(p)
todo=[]; nolabel=set()
for c,g in by.items():
    if len(g)<2: continue
    if c not in label: nolabel.add(c); continue
    g.sort(key=lambda x:x['id'])
    for i,l in ml.ring(g,8).items():
        p=next(x for x in g if x['id']==i); new=ml.MARK.sub('',p['content'] or '').rstrip()+ml.block(c,label[c],l)
        if new!=p['content']: todo.append((p,c,l))
print('live',len(P),'cats',len(by),'no cat',nocat[:10],'no label',sorted(nolabel)[:10],'to rewrite',len(todo),'of which had no block',sum('<!--fc-more-->' not in (p['content'] or '') for p,_,_ in todo),flush=True)
if not apply: sys.exit()
LOG=D+'done.json'; done=set(json.load(open(LOG))) if os.path.exists(LOG) else set(); res=collections.Counter()
for n,(p,c,l) in enumerate(todo):
    if p['id'] in done: continue
    out=ml.write(p['id'],p['content'],ml.block(c,label[c],l),True); res[out]+=1
    if out==200: done.add(p['id'])
    if n%25==0: json.dump(sorted(done),open(LOG,'w')); print(n,dict(res),flush=True)
json.dump(sorted(done),open(LOG,'w')); print('done',dict(res),'cache',call('POST','store/clear-cache')[0],flush=True)
