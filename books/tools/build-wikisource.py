#!/usr/bin/env python3
"""Build Malayalam and Hindi books from Wikisource (public-domain texts only).

Usage: python3 -I tools/build-wikisource.py [slug ...]
Each book becomes data/<slug>.json and is merged into data/catalog.json.
Requests are paced (Wikimedia asks bots to go slowly and say who they are).
"""
import html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

UA = {'User-Agent': 'ITGuysBooks/1.0 (https://books.theitguys.online; book builder)'}
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data')
sys.path.insert(0, HERE)
from wikisource_books import BOOKS  # noqa: E402

def api(lang, **p):
    url = f'https://{lang}.wikisource.org/w/api.php?' + urllib.parse.urlencode({**p, 'format': 'json', 'formatversion': 2})
    for i in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                time.sleep(3)
                return json.load(r)
        except urllib.error.HTTPError as e:  # 429: wait as long as the server asks
            wait = int(e.headers.get('Retry-After') or 0) or 15 * (i + 1)
            print('    waiting', wait, 's (HTTP', e.code, ')', flush=True); time.sleep(min(wait, 120))
        except Exception:
            time.sleep(10 * (i + 1))
    raise RuntimeError('Wikisource did not answer: ' + url)

CACHE = os.environ.get('WS_CACHE') or os.path.join(HERE, '..', '..', '.ws-cache')

def page_html(lang, title):
    import hashlib
    os.makedirs(CACHE, exist_ok=True)
    f = os.path.join(CACHE, hashlib.sha1((lang + '|' + title).encode()).hexdigest() + '.json')
    if os.path.exists(f): d = json.load(open(f))
    else:
        d = api(lang, action='parse', page=title, prop='text', redirects=1)
        if 'parse' in d: json.dump(d, open(f, 'w'))
    if 'error' in d: raise RuntimeError(f"{title}: {d['error'].get('info')}")
    return d['parse']['text']

DROP = re.compile(r'<(table|style|script|sup|div|span)[^>]*class="[^"]*(ws-noexport|noprint|reference|mw-editsection|headertemplate|ws-header|wst-header|navbox|pagenum|ws-pagenum|mw-references)[^"]*"[^>]*>.*?</\1>', re.S)

def clean(s):
    s = re.sub(r'<br\s*/?>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace('­', '')
    s = '\n'.join(re.sub(r'[ \t ]+', ' ', l).strip() for l in s.split('\n'))
    return re.sub(r'\n{2,}', '\n', s).strip()

def blocks_from(h):
    h = re.sub(r'<style[^>]*>.*?</style>', '', h, flags=re.S)
    h = DROP.sub('', h)
    h = re.sub(r'<table.*?</table>', '', h, flags=re.S)  # navigation boxes
    out = []
    for m in re.finditer(r'<(p|h[2-4]|div class="poem"|dd|li)[^>]*>(.*?)</(p|h[2-4]|div|dd|li)>', h, re.S):
        tag, inner = m.group(1), m.group(2)
        t = clean(inner)
        if not t or re.fullmatch(r'[\d\s.\-–—*]+', t): continue
        if tag.startswith('h'): out.append({'h': t})
        else: out.append(t)
    return out

def subpages(lang, title, h):
    pre = '/wiki/' + urllib.parse.quote(title.replace(' ', '_')) + '/'
    seen, out = set(), []
    for m in re.finditer(r'href="(/wiki/[^"#?]+)"', h):
        href = m.group(1)
        if href.startswith(pre) and href not in seen:
            seen.add(href); out.append(urllib.parse.unquote(href[6:]).replace('_', ' '))
    return out

DIGITS = str.maketrans('०१२३४५६७८९൦൧൨൩൪൫൬൭൮൯', '01234567890123456789')
def num_key(t):
    last = t.split('/')[-1].translate(DIGITS)
    m = re.match(r'\D*(\d+)', last)
    return (0, int(m.group(1)), last) if m else (1, 0, last)

def words(bl): return sum(len((b if isinstance(b, str) else b['h']).split()) for b in bl)

def build(b):
    lang, title = b['lang'], b['wiki']
    main = page_html(lang, title)
    subs = b.get('pages') or subpages(lang, title, main)
    if len(subs) < 3:  # chapters only linked one to the next: list them all instead
        d = api(lang, action='query', list='allpages', apprefix=title + '/', aplimit=500)
        subs = sorted((p['title'] for p in d['query']['allpages']), key=num_key)
    chapters = []
    if subs:
        for t in subs:
            try: bl = blocks_from(page_html(lang, t))
            except Exception as e: print('   missing', t, e, flush=True); continue
            if words(bl) < 20: continue
            name = t.split('/')[-1].strip()
            chapters.append({'title': name, 'blocks': bl, 'words': words(bl)})
            print('  ', name[:40], words(bl), flush=True)
    else:
        bl = blocks_from(main)
        chapters.append({'title': b['title'], 'blocks': bl, 'words': words(bl)})
    out = {k: b.get(k) for k in ('slug', 'title', 'author', 'year', 'about', 'tags', 'color', 'lang')}
    out.update(translator=b.get('translator'), title_en=b.get('title_en'), author_en=b.get('author_en'),
               source=f'https://{lang}.wikisource.org/wiki/' + urllib.parse.quote(title.replace(' ', '_')),
               license='Public domain text, transcribed by Wikisource volunteers (CC BY-SA 4.0 for their edition).',
               chapters=chapters)
    json.dump(out, open(os.path.join(DATA, b['slug'] + '.json'), 'w'), ensure_ascii=False)
    w = sum(c['words'] for c in chapters)
    print(b['slug'], len(chapters), 'chapters', w, 'words', flush=True)
    meta = {k: out[k] for k in ('slug', 'title', 'author', 'translator', 'year', 'about', 'tags', 'color', 'lang', 'title_en', 'author_en')}
    meta.update(words=w, chapters=[{'title': c['title'], 'words': c['words']} for c in chapters])
    return meta

if __name__ == '__main__':
    want = set(sys.argv[1:])
    cat_path = os.path.join(DATA, 'catalog.json')
    cat = json.load(open(cat_path))
    for b in BOOKS:
        if want and b['slug'] not in want: continue
        try: meta = build(b)
        except Exception as e: print('SKIP', b['slug'], e, flush=True); continue
        cat = json.load(open(cat_path))  # re-read: another builder may have changed it
        cat = [c for c in cat if c['slug'] != meta['slug']] + [meta]
        json.dump(cat, open(cat_path, 'w'), ensure_ascii=False)
    print('catalog:', len(cat), 'books')
