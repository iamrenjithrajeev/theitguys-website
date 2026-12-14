// Builds books/data/dict/<letter>.json from WordNet 3.x (Princeton, free licence) for tap-to-define.
// Usage: node books/tools/build-dictionary.mjs <path-to-wordnet-dict-folder> [extra-text-files...]
// Get the folder from the "wordnet-db" npm package: npm pack wordnet-db, then unpack it; it is package/dict.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { ARCHAIC, IRREGULAR, lemmaCandidates } from '../dict-rules.js';

const dir = process.argv[2];
if (!dir) { console.error('Pass the WordNet dict folder'); process.exit(1); }
const POS = { noun: 'n', verb: 'v', adj: 'a', adv: 'r' };
const LABEL = { n: 'noun', v: 'verb', a: 'adjective', s: 'adjective', r: 'adverb' };

// ---------- read WordNet ----------
const index = {};   // lemma -> { pos: { offsets:[], tagged:n } }
const synsets = {}; // pos:offset -> { words, gloss }
for (const [file, p] of Object.entries(POS)) {
  for (const line of (await readFile(`${dir}/index.${file}`, 'utf8')).split('\n')) {
    if (!line || line[0] === ' ') continue;
    const f = line.trim().split(' ');
    const lemma = f[0];
    if (lemma.includes('_')) continue; // single words only
    const pCnt = +f[3];
    const senseCnt = +f[4 + pCnt];
    const tagged = +f[5 + pCnt];
    const offsets = f.slice(6 + pCnt, 6 + pCnt + senseCnt);
    (index[lemma] ||= {})[p] = { offsets, tagged };
  }
  for (const line of (await readFile(`${dir}/data.${file}`, 'utf8')).split('\n')) {
    if (!line || line[0] === ' ') continue;
    const bar = line.indexOf(' | ');
    const f = line.slice(0, bar).split(' ');
    const wCnt = parseInt(f[3], 16);
    const words = [];
    for (let i = 0; i < wCnt; i++) words.push(f[4 + i * 2].replace(/\(.*\)$/, '').replace(/_/g, ' '));
    synsets[p + ':' + f[0]] = { words, gloss: line.slice(bar + 3).trim() };
  }
}
console.log('WordNet lemmas:', Object.keys(index).length);

// ---------- which words to include ----------
// Every word that appears in our books, plus every WordNet word seen in everyday text (tagged in SemCor),
// so most words in readers' own PDFs are covered too.
const wanted = new Set();
const dataDir = new URL('../data/', import.meta.url);
for (const f of await readdir(dataDir)) {
  if (!f.endsWith('.json') || f === 'catalog.json' || f === 'paths.json') continue;
  const b = JSON.parse(await readFile(new URL(f, dataDir), 'utf8'));
  for (const c of b.chapters) for (const blk of c.blocks) {
    const t = typeof blk === 'string' ? blk : blk.h;
    for (const w of t.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || []) wanted.add(w.replace(/'s$/, ''));
  }
}
// Optional extra text files (e.g. a book a reader listens to privately): only their word list is used.
for (const extra of process.argv.slice(3)) {
  for (const w of (await readFile(extra, 'utf8')).toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) || []) wanted.add(w.replace(/'s$/, ''));
}
const bookWords = wanted.size;
for (const [lemma, ps] of Object.entries(index)) {
  if (/^[a-z]+$/.test(lemma) && Object.values(ps).some((x) => x.tagged > 0)) wanted.add(lemma);
}
console.log('distinct book words:', bookWords, '· total wanted:', wanted.size);

// ---------- build entries ----------
const lookupLemma = (w) => {
  if (index[w]) return w;
  if (IRREGULAR[w] && index[IRREGULAR[w]]) return IRREGULAR[w];
  for (const c of lemmaCandidates(w)) if (index[c]) return c;
  return null;
};
function entry(lemma) {
  const out = [];
  const syn = new Set();
  const order = Object.entries(index[lemma]).sort((a, b) => b[1].tagged - a[1].tagged);
  for (const [p, info] of order.slice(0, 3)) {
    const senses = [];
    for (const off of info.offsets.slice(0, 3)) {
      const s = synsets[p + ':' + off];
      if (!s) continue;
      const parts = s.gloss.split(/;\s*(?=")/);
      const def = parts[0].replace(/;\s*$/, '').trim();
      const ex = (parts[1] || '').match(/"([^"]+)"/);
      senses.push(ex ? [def, ex[1]] : [def]);
      s.words.forEach((x) => { if (x.toLowerCase() !== lemma && syn.size < 8) syn.add(x); });
    }
    if (senses.length) out.push([LABEL[p], senses]);
  }
  return { m: out, s: [...syn] };
}

const files = {};
const put = (word, value) => { const k = /^[a-z]/.test(word) ? word[0] : '_'; (files[k] ||= {})[word] = value; };
let entries = 0, links = 0;
const done = new Set();
for (const w of wanted) {
  if (ARCHAIC[w]) continue;
  const lemma = lookupLemma(w);
  if (!lemma) continue;
  if (!done.has(lemma)) { put(lemma, entry(lemma)); done.add(lemma); entries++; }
  if (lemma !== w) { put(w, lemma); links++; } // a form like "abated" points to "abate"
}
for (const [w, def] of Object.entries(ARCHAIC)) { put(w, { m: [['old English', [[def[0]]]]], s: def[1] || [], old: 1 }); entries++; }

const out = new URL('../data/dict/', import.meta.url);
await mkdir(out, { recursive: true });
let total = 0;
for (const [k, v] of Object.entries(files)) {
  const json = JSON.stringify(v);
  total += json.length;
  await writeFile(new URL(k + '.json', out), json);
}
console.log('entries:', entries, '· word forms linked:', links, '· size:', (total / 1048576).toFixed(1), 'MB in', Object.keys(files).length, 'files');
