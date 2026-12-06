"""Check review drafts against their listings and compute the Fresh Calendars Score (method v2, fixed yardstick of Nov. 12, 2026)."""
import json,re,sys,glob,unicodedata
D='.cache/shop/rev2/'
FEAT={'journal':['numbered_pages','index','lay_flat','pen_loop','pocket','ribbon','elastic','perforated','stickers'],
 'planner':['hourly_schedule','monthly_pages','month_tabs','pocket','ribbon','pen_loop','elastic','stickers','notes_pages','binding_flat'],
 'guided':['daily_prompts','review_pages','trackers','undated','hardcover','ribbon','intro_pages','extras'],
 'calendar':['large_blocks','holidays','pockets','ruled_blocks','hanger_stand','year_overview','thick_paper','extras']}
YARD={'planner':7,'journal':9,'guided':8,'calendar':6}; W={'journal':.5,'planner':.4,'guided':.3}
BAN=re.compile(r"\b(perfect|ultimate|best|must-have|premium|luxury|luxurious|amazing|stunning|elevate[sd]?|journey|effortless(ly)?|game-changer|high-quality|top-notch|ideal|seamless(ly)?|robust|vibrant|tested|hands-on|we tried|adhd|anxiety|dementia|autism|productivity|stress)\b",re.I)
NOTE=" Fresh Calendars Score, worked out from the maker's published details; we did not test it by hand."
def norm(s):
    s=unicodedata.normalize('NFKC',s or '').lower()
    for a,b in (('’',"'"),('‘',"'"),('“','"'),('”','"'),('–','-'),('—','-')): s=s.replace(a,b)
    return re.sub(r'\s+',' ',s).strip()
def score(t,gsm,n):
    fs=3+2*min(n,YARD[t])/YARD[t]; w=W.get(t)
    if w and gsm: return round(w*min(5.0,3+(max(gsm,80)-80)/40)+(1-w)*fs+1e-9,1)
    return round(fs+1e-9,1)
def run(files):
    items={i['id']:i for i in json.load(open(D+'all_items.json'))}; final,rej,skips=[],[],[]
    for fn in files:
        for d in json.load(open(fn)):
            it=items.get(d.get('id'))
            if not it: rej.append({'id':d.get('id'),'errors':['unknown id']}); continue
            if d.get('skip'): skips.append({'id':d['id'],'title':it['title'],'reason':d['skip']}); continue
            e=[]; t=it['type']; L=norm(it['listing']); Ln=L.replace(',','')
            f=d.get('features') or {}
            if set(f)!=set(FEAT[t]): e.append(f'feature keys differ: {sorted(set(f)^set(FEAT[t]))}')
            present=[k for k in FEAT[t] if f.get(k)]
            for k in present:
                if norm(f[k]) not in L or len(f[k])<4: e.append(f'quote not in listing [{k}]: {f[k]!r}')
            gsm=None
            if t in W and d.get('gsm') is not None:
                q=d.get('gsm_quote') or ''
                if norm(q) not in L or not re.search(r'\d',q): e.append(f'gsm quote not in listing: {q!r}')
                mg=re.search(r'(\d+(?:\.\d+)?)\s*(?:gsm|g/m|g/sm|gram)',q,re.I); ml=re.search(r'(\d+(?:\.\d+)?)[\s-]*(?:lb|lbs|pound)',q,re.I)
                gsm=float(mg.group(1)) if mg else round(float(ml.group(1))*1.48) if ml else None
                if gsm is None or not 40<=gsm<=400: e.append(f'gsm not readable from quote: {q!r}')
            v=(d.get('verdict') or '').strip(); pros,cons=d.get('pros') or [],d.get('cons') or []
            if not 150<=len(v)<=420: e.append(f'verdict length {len(v)}')
            if not 3<=len(pros)<=4: e.append(f'{len(pros)} pros')
            if not 1<=len(cons)<=3: e.append(f'{len(cons)} cons')
            for x in pros+cons:
                if len(x)>150: e.append(f'item too long: {x[:40]}')
            for c in cons:
                if not re.search(r'(?i)listed|not state|listing|end[s]? in|only|not included|sold separately|required|no \w+',c): e.append(f'con not worded as the listing\'s silence or a stated limit: {c[:60]}')
            text=' '.join([v]+pros+cons)
            b=BAN.search(text)
            if b: e.append(f'banned word: {b.group(0)}')
            if '—' in text or '!' in text or re.search(r'\$\s?\d',text) or '<' in text: e.append('em dash, exclamation, price or HTML')
            for n in set(re.findall(r'\d+(?:\.\d+)?',text.replace(',',''))):
                if n not in Ln: e.append(f'number not in listing: {n}')
            if t in W and gsm is None and not any('not stated' in c.lower() and 'paper' in c.lower() for c in cons): e.append('missing the paper-weight con')
            rec={'id':d['id'],'title':it['title'],'cat':it['cat'],'new_cat':it['new_cat'],'type':t,'gsm':gsm,'present':present,'n':len(present),'score':score(t,gsm,len(present)),'author_verdict':v+NOTE,'author_pros':pros,'author_cons':cons}
            (rej.append({**rec,'errors':e}) if e else final.append(rec))
    return final,rej,skips
if __name__=='__main__':
    files=sys.argv[1:] or sorted(glob.glob(D+'out*.json')); final,rej,skips=run(files)
    for r in rej[:40]: print('FAIL',r['id'],r['errors'][:3])
    print('pass',len(final),'fail',len(rej),'skipped',len(skips))
    if not sys.argv[1:]: json.dump(final,open(D+'final.json','w'),indent=1); json.dump(rej,open(D+'rejects.json','w'),indent=1); json.dump(skips,open(D+'skips.json','w'),indent=1)
    sys.exit(1 if rej else 0)
