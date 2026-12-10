"""Inputs for the review writers: every live, unscored product of a rated type that is not drafted yet.
Needs .cache/shop/audit/asin-map.json (stock_pass.py) and a live list: .cache/shop/s1/live.json (id, title, cat; the push night's
score lane writes it from one pass over GET products) or .cache/shop/relink/live.json (relink.py dry run).
.cache/shop/audit/products-now.json (fetchall.py) is used when it is there; a listing it lacks is read from the Creators API.
Writes .cache/shop/rev2/all_items.json and inNN.json (listing text: working files, never committed)."""
import json,sys,collections,os
sys.path.insert(0,'shop/tools')
import amazon_creators as ac
D='.cache/shop/rev2/'; os.makedirs(D,exist_ok=True)
T={'planner':'academic-planners budget-planners business-planners daily-planners dated-planners family-planners hourly-planners monthly-planners planners teacher-planners undated-planners weekly-planners appointment-books-15-minute-slots half-hour-hourly-planners one-page-per-day-planners letter-size-weekly-planners a5-weekly-planners two-year-monthly-planners five-year-monthly-planners pocket-planners undated-hourly-planners letter-size-hourly-planners undated-daily-planners a5-daily-planners 18-month-planners b5-weekly-planners',
   'journal':'dotted-paper-journals graph-paper-journals hardcover-bullet-journals softcover-bullet-journals numbered-pages-journals refillable-journals leather-journals lined-journals',
   'guided':'gratitude-journals five-year-journals prayer-journals travel-and-reading-journals fitness-and-wellness-journals',
   'calendar':'wall-calendars desk-calendars art-calendars car-and-truck-calendars cat-calendars dog-calendars funny-calendars nature-and-national-park-calendars family-wall-calendars page-a-day-calendars pocket-calendars large-print-wall-calendars yearly-wall-planners trivia-and-word-daily-calendars dry-erase-calendars moon-phase-calendars gardening-calendars chinese-calendars-2027 birthday-calendars astrology-planners-and-datebooks:planner horse-calendars bird-calendars lighthouse-calendars farm-and-tractor-calendars beach-and-ocean-calendars wildlife-calendars train-calendars aircraft-calendars'}
EXTRA='.cache/shop/s1/calendar-cats.txt'   # themed 2027 calendar categories opened during a push, one slug a line
if os.path.exists(EXTRA): T['calendar']+=' '+' '.join(open(EXTRA).read().split())
NEW={'planner':'disc-bound-planners meal-planners wedding-and-event-planners','journal':'pocket-notebooks travelers-notebooks sketchbooks-and-blank-journals spiral-and-composition-notebooks','guided':'guided-journals self-care-journals kids-and-teen-journals dream-and-creative-journals'}
typ={c.split(':')[0]:(c.split(':')[1] if ':' in c else t) for t,v in T.items() for c in v.split()}; newc={c:t for t,v in NEW.items() for c in v.split()}
S1='.cache/shop/s1/live.json'
if os.path.exists(S1): live={p['id']:{**p,'name':p['title']} for p in json.load(open(S1)) if p.get('author_rating') is None}
else: live={p['id']:p for p in json.load(open('.cache/shop/relink/live.json'))}   # written by `python3 shop/tools/relink.py` (dry run)
m=json.load(open('.cache/shop/audit/asin-map.json'))
if os.path.exists('shop/data/state/asin-map.json'): m.update(json.load(open('shop/data/state/asin-map.json')))
pub={x['id'] for x in json.load(open('shop/ratings/published.json'))}
pub|={x['id'] for x in json.load(open('shop/batches/rev2/scored.json'))}|{x['id'] for x in json.load(open('shop/batches/rev2/skipped.json'))}   # already drafted
NOW='.cache/shop/audit/products-now.json'; now={p['id']:p for p in json.load(open(NOW))} if os.path.exists(NOW) else {}
items=[];need=[]
for i,p in live.items():
    if i in pub: continue
    e=m.get(str(i)) or {}; c=p.get('cat') or e.get('cat'); t=typ.get(c) or newc.get(c)
    if not t or not e.get('asin'): continue
    o=((now.get(i) or {}).get('offers') or [{}])[0]
    it={'id':i,'title':p['name'],'cat':c,'type':t,'new_cat':c in newc,'asin':e['asin'],'listing_title':o.get('title'),'bullets':[x for x in (o.get('features') or []) if not x.startswith('Amazon product details')]}
    items.append(it)
    if not it['bullets']: need.append(it)
print(len(items),'need listing',len(need),flush=True)
for k in range(0,len(need),10):
    ch=need[k:k+10]; got,err=ac.items([x['asin'] for x in ch])
    for x in ch:
        a=(got or {}).get(x['asin']) or {}
        x['listing_title']=x['listing_title'] or a.get('title'); x['bullets']=[b for b in (a.get('features') or []) if not b.startswith('Amazon product details')]
items=[x for x in items if x['listing_title'] and len(x['bullets'])>=3]
for x in items: x['listing']=x['listing_title']+'\n'+'\n'.join(x['bullets'])
json.dump(items,open(D+'all_items.json','w'))
print('scorable',len(items),collections.Counter(x['type'] for x in items),'in new categories',sum(x['new_cat'] for x in items))
by=collections.defaultdict(list)
for x in sorted(items,key=lambda x:(x['type'],x['cat'],x['id'])): by[x['type']].append(x)
n=0
for t,g in by.items():
    for k in range(0,len(g),35):
        json.dump([{k2:x[k2] for k2 in('id','type','cat','listing_title','bullets')} for x in g[k:k+35]],open(D+f'in{n:02d}.json','w'),indent=1); n+=1
print('input files',n)
