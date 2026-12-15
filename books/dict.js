// Tap-to-define: a built-in dictionary (WordNet, plus old English words) that works offline.
// If a word is missing, it tries the free online dictionary at dictionaryapi.dev when the page is allowed to.
import { ARCHAIC, IRREGULAR, lemmaCandidates, STOP } from './dict-rules.js?v=311491';
import { esc } from './app.js?v=311491';

const files = {};
function letter(k) {
  files[k] ||= fetch('data/dict/' + k + '.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return files[k];
}
async function find(w) {
  if (!w) return null;
  const k = /^[a-z]/.test(w) ? w[0] : '_';
  let e = (await letter(k))[w];
  if (typeof e === 'string') { const lemma = e; e = (await letter(lemma[0]))[lemma]; return e ? { word: lemma, ...e } : null; }
  return e ? { word: w, ...e } : null;
}

export function normalise(raw) {
  return String(raw || '').toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/'s$/, '');
}

export async function lookup(raw) {
  const w = normalise(raw);
  if (!w) return null;
  let e = await find(w);
  if (!e && IRREGULAR[w]) e = await find(IRREGULAR[w]);
  if (!e) for (const c of lemmaCandidates(w)) { e = await find(c); if (e) break; }
  if (!e) e = await online(w);
  return e;
}

async function online(w) {
  try {
    const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w));
    if (!r.ok) return null;
    const data = await r.json();
    const m = [], s = new Set();
    for (const d of data) for (const mean of d.meanings || []) {
      if (m.length >= 3) break;
      m.push([mean.partOfSpeech, mean.definitions.slice(0, 3).map((x) => (x.example ? [x.definition, x.example] : [x.definition]))]);
      (mean.synonyms || []).slice(0, 6).forEach((x) => s.add(x));
    }
    return m.length ? { word: data[0].word, m, s: [...s].slice(0, 8), web: 1 } : null;
  } catch { return null; }
}

// Find the word under a tap or click.
export function wordAt(x, y) {
  let node, offset;
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y); if (!p) return null; node = p.offsetNode; offset = p.offset;
  } else if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y); if (!r) return null; node = r.startContainer; offset = r.startOffset;
  }
  if (!node || node.nodeType !== 3) return null;
  const t = node.textContent;
  const isL = (c) => /[A-Za-z'’\-]/.test(c);
  let a = offset, b = offset;
  while (a > 0 && isL(t[a - 1])) a--;
  while (b < t.length && isL(t[b])) b++;
  let word = t.slice(a, b).replace(/^['’\-]+|['’\-]+$/g, '');
  if (!/[A-Za-z]/.test(word)) return null;
  // Hyphenated words: look up the part that was tapped.
  if (word.includes('-')) {
    const parts = t.slice(a, b).split('-'); let pos = a;
    for (const part of parts) { if (offset <= pos + part.length) { word = part; a = pos; b = pos + part.length; break; } pos += part.length + 1; }
  }
  const range = document.createRange();
  range.setStart(node, a); range.setEnd(node, Math.min(b, t.length));
  // Make sure the tap was really on the word, not in the margin next to it.
  const rect = [...range.getClientRects()].find((r) => x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4);
  return rect ? { word, range, rect } : null;
}

function mark(range) {
  if (!window.CSS || !CSS.highlights || !window.Highlight) return;
  CSS.highlights.set('lookup', new Highlight(range));
}
function unmark() { if (window.CSS && CSS.highlights) CSS.highlights.delete('lookup'); }

function say(word) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(word);
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

// Show the word card. actions: [{ id, label, icon, run }]
let card = null;
export function closeCard() { if (card) { card.remove(); card = null; } unmark(); }

export async function showCard({ word, range, rect, actions = [], speaking = false }) {
  closeCard();
  card = document.createElement('div');
  card.className = 'wcard';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Meaning of ' + word);
  const me = card;
  const showWord = !STOP.has(normalise(word));
  card.innerHTML = (showWord ? `<div class="wc-head"><strong>${esc(word)}</strong>
      <button class="wc-say" aria-label="Say the word" title="Say the word"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg></button>
      <button class="wc-x" aria-label="Close">✕</button></div>
      <div class="wc-body"><p class="wc-load">Looking up…</p></div>` : '') +
    (actions.length ? `<div class="wc-acts">${actions.map((a) => `<button data-a="${a.id}">${a.icon || ''}${esc(a.label)}</button>`).join('')}</div>` : '');
  document.body.appendChild(card);
  if (range) mark(range);
  place(card, rect);
  card.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target.closest('.wc-x')) return closeCard();
    if (e.target.closest('.wc-say')) return say(word);
    const syn = e.target.closest('[data-syn]');
    if (syn) { showCard({ word: syn.dataset.syn, rect, actions }); return; }
    const act = e.target.closest('[data-a]');
    if (act) { const a = actions.find((x) => x.id === act.dataset.a); closeCard(); a && a.run(); }
  });
  if (!showWord) return;
  const e = await lookup(word);
  if (card !== me) return;
  const body = card.querySelector('.wc-body');
  if (!e) {
    body.innerHTML = `<p class="wc-none">No meaning found for “${esc(word)}”. It may be a name or a very rare word.</p>`;
  } else {
    body.innerHTML = (normalise(e.word) !== normalise(word) ? `<p class="wc-from">from <b>${esc(e.word)}</b></p>` : '') +
      e.m.map(([pos, senses]) => `<div class="wc-pos"><span>${esc(pos)}</span><ol>${senses.map(([d, ex]) => `<li>${esc(d)}${ex ? `<em>“${esc(ex)}”</em>` : ''}</li>`).join('')}</ol></div>`).join('') +
      (e.s && e.s.length ? `<div class="wc-syn"><span>Similar words</span>${e.s.map((x) => `<button data-syn="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '') +
      (e.old ? '<p class="wc-src">An old word you\'ll often see in classic books.</p>' : `<p class="wc-src">${e.web ? 'From dictionaryapi.dev' : 'From WordNet, Princeton University'}</p>`);
  }
  place(card, rect);
}

function place(el, rect) {
  if (!rect) return;
  const phone = innerWidth < 640;
  el.classList.toggle('sheet', phone);
  if (phone) { el.style.left = el.style.top = ''; return; }
  const w = el.offsetWidth, h = el.offsetHeight;
  let left = rect.left + rect.width / 2 - w / 2;
  left = Math.max(12, Math.min(left, innerWidth - w - 12));
  let top = rect.bottom + 10;
  if (top + h > innerHeight - 110) top = Math.max(76, rect.top - h - 10);
  el.style.left = left + scrollX + 'px';
  el.style.top = top + scrollY + 'px';
}

document.addEventListener('click', (e) => { if (card && !card.contains(e.target)) closeCard(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
