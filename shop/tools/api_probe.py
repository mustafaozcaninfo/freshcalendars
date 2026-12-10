"""Read-only probe of the FreshStore Site API: which of the newer endpoints answer on our store.

Makes about 30 GET calls, one a second, and prints the status and the shape of each answer (keys and
counts, never values that could be secrets). Changes nothing and spends no AI chips. Paste the dated
result into section 9 of shop/API.md.

    python3 shop/tools/api_probe.py
"""
import json, time
from fs import call

PATHS = [
    'store/info', 'store/stats', 'store/warnings', 'tools/offer-health', 'tools/review-facts',
    'store/product-twins', 'keep-fresh?days=7', 'store/indexnow?recent=3',
    'store/design/options', 'store/styles', 'store/menu', 'store/images',
    'settings/listing', 'settings/tags', 'settings/search', 'settings/person', 'settings/schema',
    'webhooks', 'webhooks/samples/product.published', 'webhooks/samples/offer.dead',
    'tags', 'tag-groups', 'populators?per_page=1', 'feeds',
    'article-factory', 'internal-links?orphans=0&per_page=1', 'products/review-drafts?per_page=1',
    'products/search-merchants?q=2027+wall+calendar&merchant=amazon&country=us',
    'data/openai-tokens', 'mcp/audit', 'mcp/activity',
]


def shape(v, depth=0):
    """Keys and counts only, so no setting value or listing text reaches the terminal."""
    if isinstance(v, dict):
        if depth >= 2: return '{%d keys}' % len(v)
        return {k: shape(x, depth + 1) for k, x in list(v.items())[:14]}
    if isinstance(v, list):
        return '[%d]' % len(v) + (' of ' + json.dumps(shape(v[0], depth + 1))[:140] if v else '')
    if isinstance(v, (bool, int, float)) or v is None: return v
    return 'str(%d)' % len(str(v))


def main():
    s, _ = call('GET', 'store/info')
    if s == 403:
        raise SystemExit('403 on store/info: the key is missing, wrong or expired. Check .cache/shop/token.')
    for p in PATHS:
        s, r = call('GET', p)
        body = r.get('data', r) if isinstance(r, dict) else r
        if s >= 400:
            out = {k: str(v)[:160] for k, v in r.items()} if isinstance(r, dict) else str(r)[:160]
        elif p == 'tools/review-facts' and isinstance(body, dict):
            out = {k: (body[k] if k in ('ai_chips', 'degraded') else shape(body[k], 1)) for k in body}
        elif p.startswith('settings/') and isinstance(body, dict):
            out = sorted(body.keys())
        else:
            out = shape(body)
        print(s, p, '=>', json.dumps(out)[:700])
        time.sleep(1.1)


if __name__ == '__main__':
    main()
