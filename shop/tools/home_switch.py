"""Homepage after advent (written Nov. 28, 2026; apply on or after Dec. 1, 2026).

  python3 shop/tools/home_switch.py            print what would change
  python3 shop/tools/home_switch.py --apply    back up, write, clear the cache

What changes: the H1, subtitle, description and keywords of page 7 (the title tag stays, README "Black
Friday"), the hero photo and button, the three highlight boxes, the Cyber Monday row's title, and the
order of the rows: 2027 planners, digital calendars and clocks, shop by type and the guides move above
the advent rows. Nothing is deleted. A section is moved with {"op": "move", "id": N, "position": K}
(K counts from 1; a K past the end means last).
"""
import json, sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fs import call, backup  # noqa: E402

H = 'https://shop.freshcalendars.com'
PAGE = {'title': '2027 Planners, Digital Calendars and Clocks',
        'subtitle': 'Planners and appointment books for 2027, touchscreen family calendars from 10 to 32 inches and clocks that show the day and date, compared from each listing.',
        'meta_description': '2027 planners, digital wall calendars, clocks and advent calendars compared from each listing: sizes, paper, screens and the price at Amazon.',
        'meta_keywords': '2027 planners, appointment books, digital wall calendars, day clocks, wall calendars, advent calendars'}
link = lambda u: {'link': u, 'new_tab': False, 'link_text': '', 'no_follow': False}
HERO = {'image': {'alt': 'A person writing notes in a desk calendar with a pen', 'title': '2027 planners and calendars',
                  'src': 'https://images.pexels.com/photos/6172482/pexels-photo-6172482.jpeg?auto=compress&cs=tinysrgb&w=1920'},
        'button_link': link(H + '/categories/planners'), 'button_text': 'Shop 2027 planners'}
BOXES = [('2027 appointment books', '15-minute slots, by hours and page size', '/articles/appointment-books-15-minute-slots'),
         ('Digital wall calendars', '10 to 32 inch screens by price per inch', '/articles/best-digital-wall-calendars'),
         ('12 day advent calendars', 'Sets with 12 doors, for a late start', '/categories/12-day-advent-calendars')]
FIRST = [1, 2, 22, 216, 5, 217, 196]     # boxes, hero, planners, digital calendars and clocks, shop by type, guides, trending
RETITLE = {215: 'Largest Advent Calendar Price Cuts'}


def sections():
    s, r = call('GET', 'pages/7/sections'); time.sleep(1.1)
    return sorted(r['data']['sections'], key=lambda x: x['position'])


def main(apply):
    assert 120 <= len(PAGE['meta_description']) <= 158 and len(PAGE['subtitle']) <= 165
    sec = sections(); by = {x['id']: x for x in sec}
    print('order now :', [x['id'] for x in sec])
    want = FIRST + [x['id'] for x in sec if x['id'] not in FIRST]
    print('order then:', want)
    ops = [{'op': 'update', 'id': 2, 'settings': {**by[2]['settings'], **HERO}},
           {'op': 'update', 'id': 1, 'settings': {**by[1]['settings'], 'boxes': [{'link': link(H + u), 'show': True, 'title': t, 'subtitle': s} for t, s, u in BOXES]}}]
    ops += [{'op': 'update', 'id': i, 'settings': {**by[i]['settings'], 'title': t}} for i, t in RETITLE.items() if i in by]
    print('page 7    :', json.dumps(PAGE)[:400]); print('updates   :', [o['id'] for o in ops])
    if not apply: return
    s, cur = call('GET', 'pages/7'); time.sleep(1.1)
    backup(f'page-7-{int(time.time())}', cur.get('data')); backup(f'home-sections-{int(time.time())}', sec)
    s, r = call('PATCH', 'pages/7', PAGE); time.sleep(1.1); print('page', s)
    s, r = call('PATCH', 'pages/7/sections', {'operations': ops}); time.sleep(1.1); print('sections', s, str(r)[:160] if s != 200 else '')
    for k, i in enumerate(want[:len(FIRST)]):
        if [x['id'] for x in sections()][k] == i: continue
        s, r = call('PATCH', 'pages/7/sections', {'operations': [{'op': 'move', 'id': i, 'position': k + 1}]}); time.sleep(1.1)
        if [x['id'] for x in sections()][k] != i:   # the platform counted from 0 after all
            call('PATCH', 'pages/7/sections', {'operations': [{'op': 'move', 'id': i, 'position': k}]}); time.sleep(1.1)
    print('order now :', [x['id'] for x in sections()])
    print('cache', call('POST', 'store/clear-cache')[0])


if __name__ == '__main__':
    main('--apply' in sys.argv)
