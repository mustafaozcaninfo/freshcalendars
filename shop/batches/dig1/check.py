"""Check digital calendar review drafts against their listings and compute the Fresh Calendars Score.

  python3 shop/batches/dig1/check.py [.cache/shop/dig1/outNN.json ...]    no arguments: every out*.json, and writes final.json, rejects.json, skips.json

Method v2 (ratings/METHODS.md): 3 + 2 x (features stated / yardstick), features only. The yardstick for the type
"digital" is frozen in METHODS.md on the day of the first batch. A feature counts only with a verbatim quote from the
listing, and the quote must carry the words that make it that feature (the patterns below), so a writer cannot mark
"sync" as two-way or "HD" as Full HD."""
import json, re, sys, glob, unicodedata
D = '.cache/shop/dig1/'
FEAT = ['no_subscription', 'two_way_sync', 'three_services', 'full_hd', 'storage_32gb', 'mount_included', 'chore_rewards', 'meal_planner', 'lock_or_sleep', 'warranty']
YARD = 9
NEED = {'no_subscription': r'subscription|monthly fee|fees?\b|membership',
        'two_way_sync': r'two[- ]way|2[- ]way|bi-?directional|both ways|mutually',
        'full_hd': r'1080|1920|1200|fhd|full hd|2k|qhd|4k|2560|3840|uhd',
        'storage_32gb': r'(32|64|128|256) ?gb?',
        'mount_included': r'mount|bracket|stand|magnet|hang',
        'chore_rewards': r'reward|point|star|chore|task',
        'meal_planner': r'meal|grocery|shopping|recipe',
        'lock_or_sleep': r'lock|sleep|night|auto|schedul|timer',
        'warranty': r'\d+.{0,12}(month|year|day)|(month|year|day).{0,12}\d+|lifetime'}
SERVICES = r'google|icloud|apple|outlook|yahoo|cozi|teamsnap|microsoft|office ?365|exchange|caldav|ical\b'
PAID = re.compile(r'(require|need)s? (a |an )?(paid|plus|premium|subscription|membership)|subscription (is )?required|paid plan|plus plan|separate subscription|paid (features?|functions?)', re.I)
BAN = re.compile(r"\b(perfect|ultimate|best|must-have|premium|luxury|luxurious|amazing|stunning|elevate[sd]?|journey|effortless(ly)?|game-changer|high-quality|top-notch|ideal|seamless(ly)?|robust|vibrant|crisp|hub|tested|hands-on|we tried|easy|easily|reliable|smooth(ly)?|sharp|stress|anxiety|adhd|productiv\w+|gift)\b", re.I)
NEG = re.compile(r'(no|zero|without|never)[ -](monthly )?(subscription|fee)s?( fees?)?( is| are)?( required| needed)?', re.I)  # a negated statement is not a paid plan
NOTE = " Fresh Calendars Score, worked out from the maker's published details; we did not test it by hand."
SILENT = 'The listing does not state whether a subscription is needed'


def norm(s):
    s = unicodedata.normalize('NFKC', s or '').lower()
    for a, b in (('’', "'"), ('‘', "'"), ('“', '"'), ('”', '"'), ('–', '-'), ('—', '-')): s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()


def score(n): return round(3 + 2 * min(n, YARD) / YARD + 1e-9, 1)


def run(files):
    items = {i['id']: i for i in json.load(open(D + 'all_items.json'))}; final, rej, skips = [], [], []
    for fn in files:
        for d in json.load(open(fn)):
            it = items.get(d.get('id'))
            if not it: rej.append({'id': d.get('id'), 'errors': ['unknown id']}); continue
            if d.get('skip'): skips.append({'id': d['id'], 'title': it['title'], 'reason': d['skip']}); continue
            e = []; L = norm(it['listing']); Ln = L.replace(',', '')
            f = d.get('features') or {}
            if set(f) != set(FEAT): e.append(f'feature keys differ: {sorted(set(f) ^ set(FEAT))}')
            present = [k for k in FEAT if f.get(k)]
            for k in present:
                q = norm(f[k])
                if q not in L or not 5 <= len(f[k]) <= 120: e.append(f'quote not in listing or wrong length [{k}]: {f[k]!r}')
                elif k == 'three_services':
                    if len(set(re.findall(SERVICES, q))) < 3: e.append(f'three_services quote names fewer than three services: {f[k]!r}')
                elif not re.search(NEED[k], q): e.append(f'quote does not state the feature [{k}]: {f[k]!r}')
            if 'no_subscription' in present and PAID.search(NEG.sub('', L)): e.append('no_subscription marked but the listing says a paid plan is needed for something: set it to null and write the con')
            v = (d.get('verdict') or '').strip(); pros, cons = d.get('pros') or [], d.get('cons') or []
            if not 200 <= len(v) <= 420: e.append(f'verdict length {len(v)}')
            if not 3 <= len(pros) <= 4: e.append(f'{len(pros)} pros')
            if not 1 <= len(cons) <= 3: e.append(f'{len(cons)} cons')
            for x in pros + cons:
                if len(x) > 150: e.append(f'item too long: {x[:40]}')
            for c in cons:
                if not re.search(r'(?i)listed|not state|listing|only|not included|sold separately|requires?|required|need|paid|no \w+', c): e.append(f"con not worded as the listing's silence or a stated limit: {c[:60]}")
            if 'no_subscription' not in present and not PAID.search(NEG.sub('', L)) and SILENT not in cons: e.append(f'missing the con: {SILENT}')
            text = ' '.join([v] + pros + cons)
            b = BAN.search(text)
            if b: e.append(f'banned word: {b.group(0)}')
            if '—' in text or '!' in text or re.search(r'\$\s?\d', text) or '<' in text: e.append('em dash, exclamation, price or HTML')
            for n in set(re.findall(r'\d+(?:\.\d+)?', text.replace(',', ''))):
                if n not in Ln: e.append(f'number not in listing: {n}')
            rec = {'id': d['id'], 'title': it['title'], 'type': 'digital', 'present': present, 'n': len(present), 'score': score(len(present)),
                   'author_verdict': v + NOTE, 'author_pros': pros, 'author_cons': cons}
            (rej.append({**rec, 'errors': e}) if e else final.append(rec))
    return final, rej, skips


if __name__ == '__main__':
    files = sys.argv[1:] or sorted(glob.glob(D + 'out*.json')); final, rej, skips = run(files)
    for r in rej[:40]: print('FAIL', r['id'], r['errors'][:3])
    print('pass', len(final), 'fail', len(rej), 'skipped', len(skips))
    if not sys.argv[1:]:
        json.dump(final, open(D + 'final.json', 'w'), indent=1); json.dump(rej, open(D + 'rejects.json', 'w'), indent=1); json.dump(skips, open(D + 'skips.json', 'w'), indent=1)
