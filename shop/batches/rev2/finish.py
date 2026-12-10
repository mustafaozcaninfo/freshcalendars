"""Score lane of a push night: file a checked batch and write the day's approval list.

  python3 shop/batches/rev2/finish.py file <label> <writers>   after check.py (no arguments) left no reject: adds .cache/shop/rev2/final.json to
                                              scored.json and skips.json to skipped.json, notes the batch in shop/data/push/S1.json
  python3 shop/batches/rev2/finish.py list    after publish.py --apply: writes shop/ratings/approved-<today>.md from the night's batches
                                              (only products that are in published.json)

Scores come from check.py; nothing here changes one."""
import json,sys,time,os
D='.cache/shop/rev2/'; Q='shop/data/push/S1.json'; B='shop/batches/rev2/'
q=json.load(open(Q)) if os.path.exists(Q) else {'lane':'S1','batches':[]}
if sys.argv[1]=='file':
    final=json.load(open(D+'final.json')); skips=json.load(open(D+'skips.json')); rej=json.load(open(D+'rejects.json'))
    if rej: sys.exit('rejects left: run the reviewers again')
    sc=json.load(open(B+'scored.json')); have={x['id'] for x in sc}; sc+=[r for r in final if r['id'] not in have]
    sk=json.load(open(B+'skipped.json')); have={x['id'] for x in sk}; sk+=[r for r in skips if r['id'] not in have]
    json.dump(sc,open(B+'scored.json','w'),indent=1); json.dump(sk,open(B+'skipped.json','w'),indent=1)
    q['batches'].append({'label':sys.argv[2],'writers':int(sys.argv[3]),'at':time.strftime('%Y-%m-%dT%H:%MZ',time.gmtime()),'passed':[r['id'] for r in final],'skipped':[r['id'] for r in skips],'at_4':[r['id'] for r in final if r['score']>=4.0]})
    json.dump(q,open(Q,'w'),indent=1); print('filed',len(final),'skipped',len(skips),'at 4.0 or more',len(q['batches'][-1]['at_4']))
else:
    day=time.strftime('%Y-%m-%d',time.gmtime(time.time()-4*3600))   # a run past midnight UTC still belongs to the night's list
    pub={x['id'] for x in json.load(open('shop/ratings/published.json'))}; sc={x['id']:x for x in json.load(open(B+'scored.json'))}
    ids=[i for b in q['batches'] for i in b['at_4'] if i in pub]; n=sum(len(b['passed'])+len(b['skipped']) for b in q['batches'])
    rows=sorted((sc[i] for i in dict.fromkeys(ids)),key=lambda r:(-r['score'],r['type'],r['id']))
    out=[f"# Ratings approved {time.strftime('%b. %-d, %Y',time.strptime(day,'%Y-%m-%d'))} (method v2, batch rev2, the push night's score lane)","",
      f"Published under the owner's standing approval of Dec. 9, 2026 (`ROUTINES.md`, main rule 4). {n} unscored planners, calendars and journals were drafted from their listings by {sum(b['writers'] for b in q['batches'])} writers in {len(q['batches'])} runs; {sum(len(b['passed']) for b in q['batches'])} passed `check.py`, {sum(len(b['skipped']) for b in q['batches'])} were skipped as not of their type; {len(rows)} score 4.0 or more and are listed here. Scores under 4.0 stay unpublished. No score was typed or raised by hand.","",
      "| id | score | type | product |","|---|---:|---|---|"]+[f"| {r['id']} | {r['score']} | {r['type']} | {r['title'].replace('|','/')} |" for r in rows]
    open(f'shop/ratings/approved-{day}.md','w').write('\n'.join(out)+'\n'); print('listed',len(rows),'in',f'approved-{day}.md')
