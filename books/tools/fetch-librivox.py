# Finds a free, human-read LibriVox audiobook (public domain, hosted on the Internet Archive)
# for each English book, and saves data/audio/<slug>.json with its parts and, for every
# chapter of our text, which part and second it starts at.
# Run: python3 -I tools/fetch-librivox.py [slug ...]   (skips books already done)
import json, os, re, sys, time, urllib.parse, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
UA = {'User-Agent': 'ITGuysBooks/1.0 (https://books.theitguys.online; audiobook matcher)'}
# Better matches than a title search finds on its own.
TITLES = {'sherlock-holmes': 'Adventures of Sherlock Holmes', 'franklin': 'Autobiography of Benjamin Franklin', 'epictetus': 'Enchiridion',
          'seneca': 'On the Shortness of Life', 'emerson-essays': 'Essays, First Series', 'alice': "Alice's Adventures in Wonderland",
          'dorian-gray': 'Picture of Dorian Gray', 'tom-sawyer': 'Adventures of Tom Sawyer', 'eighty-days': 'Around the World in Eighty Days',
          'hound-of-the-baskervilles': 'Hound of the Baskervilles', 'great-gatsby': 'Great Gatsby', 'art-of-war': 'Art of War', 'the-prince': 'Prince',
          'study-in-scarlet': 'Study in Scarlet', 'time-machine': 'Time Machine', 'jungle-book': 'Jungle Book', 'the-prophet': 'Prophet'}

def get(url):
    for i in range(5):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code == 404: return {}
            time.sleep(10 * (i + 1))
        except Exception:
            time.sleep(10 * (i + 1))
    return {}

def secs(t):
    p = [int(x) for x in str(t).split(':')] if ':' in str(t) else [int(t or 0)]
    s = 0
    for x in p: s = s * 60 + x
    return s

def pick(book, recs):
    last = book['author'].split()[-1].lower()
    best, top = None, -1e9
    n = len(book['chapters'])
    for r in recs:
        if r.get('language') != 'English' or not r.get('sections') or not all(x.get('listen_url') for x in r['sections']): continue
        if last not in ' '.join(a['last_name'].lower() for a in r['authors']): continue
        t = r['title'].lower()
        if re.search(r'abridged|dramatic|excerpt|selection|version for children|retold|play', t): continue
        readers = {rd['display_name'] for s in r['sections'] for rd in s.get('readers', [])}
        score = (40 if len(readers) == 1 else 0) + (60 if len(r['sections']) == n else 0) - abs(len(r['sections']) - n) * 0.5
        score += 5 if 'version' not in t else 0
        if score > top: best, top = r, score
    return best

def main():
    cat = json.load(open(os.path.join(ROOT, 'data', 'catalog.json')))
    want = set(sys.argv[1:])
    for b in cat:
        if b.get('lang', 'en') != 'en' or (want and b['slug'] not in want): continue
        out = os.path.join(ROOT, 'data', 'audio', b['slug'] + '.json')
        if os.path.exists(out) and not want: continue
        title = TITLES.get(b['slug'], b['title'])
        d = get('https://librivox.org/api/feed/audiobooks/?' + urllib.parse.urlencode({'title': '^' + title, 'format': 'json', 'extended': 1, 'limit': 30}))
        r = pick(b, d.get('books', []))
        if not r: print(b['slug'], ': no full LibriVox recording found', flush=True); continue
        parts = [{'t': s['title'].strip(), 'u': s['listen_url'].replace('http://', 'https://').replace('www.archive.org', 'archive.org'), 'd': int(s.get('playtime') or 0),
                  'r': ', '.join(rd['display_name'] for rd in s.get('readers', []))} for s in r['sections'] if s.get('listen_url')]
        if not parts: print(b['slug'], ': recording has no audio files', flush=True); continue
        total = sum(p['d'] for p in parts) or 1
        words = [c.get('words', 0) for c in b['chapters']]
        # Where each chapter starts: the same part when the counts match, otherwise the same
        # share of the way through the recording as of the text.
        starts = []
        if len(parts) == len(words):
            starts = [[i, 0] for i in range(len(words))]
        else:
            ends, acc = [], 0
            for p in parts: acc += p['d']; ends.append(acc)
            before = 0
            for w in words:
                at = before / max(1, sum(words)) * total
                k = next((j for j, e in enumerate(ends) if e > at), len(parts) - 1)
                starts.append([k, max(0, int(at - (ends[k] - parts[k]['d'])))])
                before += w
        readers = sorted({p['r'] for p in parts if p['r']})
        json.dump({'id': r['id'], 'title': r['title'], 'page': r.get('url_librivox'), 'readers': readers[:6], 'solo': len(readers) == 1,
                   'exact': len(parts) == len(words), 'total': total, 'parts': parts, 'starts': starts},
                  open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
        print(b['slug'], ':', r['title'], '|', len(parts), 'parts for', len(words), 'chapters |', ', '.join(readers[:2]), flush=True)
        time.sleep(2)

main()
