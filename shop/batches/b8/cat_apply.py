"""Write the checked category tops: answer and picker table at the start of content_top (fc-cattop), three questions at the
start of content_bottom (fc-catq). Rerunnable: an older block is replaced. Backs each category up first.

  python3 shop/batches/b8/cat_apply.py [--apply]"""
import sys, json, re, html, time, datetime as dt, subprocess
sys.path.insert(0, 'shop/tools')
from fs import call, backup
C = '.cache/shop/b8c/'; ids = json.load(open('shop/batches/b8/catids.json')); H = 'https://shop.freshcalendars.com/products/'
if subprocess.run([sys.executable, C + 'check.py', *ids]).returncode: sys.exit('check failed: nothing written')
day = dt.date.today(); day = f"{day:%b}. {day.day}, {day.year}"; e = lambda t: html.escape(t.strip())
for s, cid in ids.items():
    F = json.load(open(C + s + '.facts.json')); o = json.load(open(C + s + '.out.json')); P = {p['id']: p for p in F['products']}
    st, j = call('GET', f'categories/{cid}'); time.sleep(1.05); c = j['data']; backup(f'cat-{cid}-b8', c)
    rows = ''.join(f'<tr><td>{e(r["need"])}</td><td><a href="{H}{P[r["id"]]["slug"]}">{e(P[r["id"]]["name"])}</a></td><td>{e(r["why"])}</td></tr>' for r in o['rows'])
    top = (f'<!--fc-cattop--><p>{e(o["answer"])}</p>\n<div class="fc-table"><table>\n<thead><tr><th>If you want</th><th>Pick</th><th>Why, from the listing</th></tr></thead>\n'
           f'<tbody>{rows}</tbody>\n<caption>Facts read from the retailer listings, {day}.</caption>\n</table></div><!--/fc-cattop-->\n')
    bot = '<!--fc-catq--><div class="fc-catq">' + ''.join(f'<h2>{e(q["q"])}</h2>\n<p>{e(q["a"])}</p>\n' for q in o['questions']) + '</div><!--/fc-catq-->\n'
    body = {'content_top': top + re.sub(r'<!--fc-cattop-->.*?<!--/fc-cattop-->\s*', '', c.get('content_top') or '', flags=re.S),
            'content_bottom': bot + re.sub(r'<!--fc-catq-->.*?<!--/fc-catq-->\s*', '', c.get('content_bottom') or '', flags=re.S)}
    if '--apply' in sys.argv:
        st, j = call('PATCH', f'categories/{cid}', body); time.sleep(1.05)
        print(s, st, 'fc-cattop' in ((j.get('data') or {}).get('content_top') or ''))
    else: print(s, 'would write', len(body['content_top']), len(body['content_bottom']))
if '--apply' in sys.argv: print('cache', call('POST', 'store/clear-cache')[0])
