import json,sys
sys.path.insert(0,'shop/tools')
import product_apply as pa
D='.cache/shop/b8/'; P={p['id']:p for p in json.load(open(D+'products.json'))}; bad=0;n=0;rej=0
for f in sys.argv[1:]:
    for d in json.load(open(f)):
        if d.get('reject'): rej+=1; continue
        p=P.get(d.get('id'))
        e=['unknown id'] if not p else pa.check(d,p)
        if p and len(d.get('questions') or [])!=2: e.append('needs exactly 2 questions')
        if e: bad+=1; print('FAIL',d.get('id'),e[:3])
        else: n+=1
print('pass',n,'fail',bad,'rejected',rej); sys.exit(1 if bad else 0)
