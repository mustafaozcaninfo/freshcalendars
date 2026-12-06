"""Publish approved Fresh Calendars Scores. Run ONLY after Jessica Hartwell approved the list (approved-<date>.md in shop/ratings/).

  python3 shop/batches/rev2/publish.py <scored.json>            dry run: counts
  python3 shop/batches/rev2/publish.py <scored.json> --apply    write scores of 4.0 or more, add them to shop/ratings/published.json

Scores under 4.0 are not shown (ratings/METHODS.md). A product hidden since the draft is skipped. One cache clear at the end."""
import json,sys,time,os
sys.path.insert(0,'shop/tools')
from fs import call
src=sys.argv[1]; apply='--apply' in sys.argv
S=[r for r in json.load(open(src)) if r['score']>=4.0]
pub=json.load(open('shop/ratings/published.json')); have={x['id'] for x in pub}
LOG='.cache/shop/rev2/published-log.json'; os.makedirs('.cache/shop/rev2',exist_ok=True); done=set(json.load(open(LOG))) if os.path.exists(LOG) else set()
todo=[r for r in S if r['id'] not in have and r['id'] not in done]
print('scored 4.0 or more',len(S),'| to publish',len(todo))
if not apply: sys.exit()
n=0
for r in todo:
    for _ in range(5):
        s,g=call('GET',f"products/{r['id']}"); time.sleep(1.05)
        if s!=429: break
        time.sleep(20)
    d=g.get('data') or {}
    if s!=200 or not d.get('enabled'): print('skip',r['id'],s); continue
    body={'author_rating':r['score'],'author_verdict':r['author_verdict'],'author_pros':r['author_pros'],'author_cons':r['author_cons'],'author_reviewed_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
    for _ in range(5):
        s,w=call('PATCH',f"products/{r['id']}",body); time.sleep(1.05)
        if s!=429: break
        time.sleep(20)
    if s!=200: print('ERR',r['id'],s,str(w)[:150]); continue
    done.add(r['id']); pub.append({'id':r['id'],'slug':d['slug'],'title':d['title'],'author_rating':r['score']}); n+=1
    if n%25==0: json.dump(sorted(done),open(LOG,'w')); json.dump(pub,open('shop/ratings/published.json','w'),indent=1); print(n,flush=True)
json.dump(sorted(done),open(LOG,'w')); json.dump(pub,open('shop/ratings/published.json','w'),indent=1)
print('published',n,'cache',call('POST','store/clear-cache')[0])
