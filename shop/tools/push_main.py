"""Commit the shop files and push to main when several sessions push at once (the push night of Dec. 10, 2026).

  python3 shop/tools/push_main.py "shop(push): lane P1, batch 1 live"

Adds everything under shop/, commits, rebases on origin/main and pushes. When the rebase stops on a JSON file under
shop/ that both sides changed (state files, the article registry), the two versions are joined key by key (this
session's value wins on the same key; lists are joined without repeats) and the rebase goes on. Any other conflict
aborts the rebase and exits 1: resolve it by hand. Never force-pushes."""
import json, subprocess as sp, sys, time
def g(*a, ok=True):
    r = sp.run(['git', *a], capture_output=True, text=True)
    if ok and r.returncode: print('git', *a, '\n', r.stdout, r.stderr); sys.exit(1)
    return r
def join(a, b):
    if isinstance(a, dict) and isinstance(b, dict):
        out = dict(a)
        for k, v in b.items(): out[k] = join(a[k], v) if k in a else v
        return out
    if isinstance(a, list) and isinstance(b, list):
        return a + [x for x in b if x not in a]
    return b
msg = sys.argv[1]
g('add', 'shop')
if g('diff', '--cached', '--quiet', ok=False).returncode:
    g('commit', '-q', '-m', msg)
for attempt in range(6):
    g('fetch', '-q', 'origin', 'main')
    r = g('rebase', 'origin/main', ok=False)
    while r.returncode:
        bad = g('diff', '--name-only', '--diff-filter=U').stdout.split()
        if not bad: break
        for f in bad:
            if not (f.startswith('shop/') and f.endswith('.json')): g('rebase', '--abort', ok=False); print('conflict in', f, ': resolve by hand'); sys.exit(1)
            theirs = json.loads(g('show', ':2:' + f).stdout); mine = json.loads(g('show', ':3:' + f).stdout)   # in a rebase, :2: is main and :3: is this session's commit
            ind = 0 if '/state/' in f else 1
            json.dump(join(theirs, mine), open(f, 'w'), indent=ind, sort_keys='/state/' in f); g('add', f)
        r = sp.run(['git', '-c', 'core.editor=true', 'rebase', '--continue'], capture_output=True, text=True)
    p = g('push', '-q', 'origin', 'HEAD:main', ok=False)
    if not p.returncode: print('pushed', g('rev-parse', '--short', 'HEAD').stdout.strip()); sys.exit(0)
    print('push refused, retry', attempt, p.stderr[:200]); time.sleep(2 ** attempt * 2)
sys.exit(1)
