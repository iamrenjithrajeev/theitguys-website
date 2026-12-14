// "Easier English": rewrites the paragraphs on screen into plain modern English
// that keeps the author's voice, names and meaning. Text goes to the book-ai
// function in small batches, starting where the reader is. Results are kept on
// this device, so a chapter is only simplified once.
import { ai, toast, openSignIn } from './app.js?v=287767';

const KEY = 'itg_easy_v1:';
const MAX = 3000, BATCH = 8, TOTAL = 8000;

export function createEasy({ paras, key, book, privateText = false, startAt = () => 0, onChange = () => {} }) {
  let on = false, run = 0;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(KEY + k)) || {}; } catch { return {}; } };
  const store = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* storage full: fine */ } };

  function restore() {
    paras().forEach((p) => { if (p.dataset.orig != null) { p.textContent = p.dataset.orig; } p.classList.remove('easy', 'easing'); p.removeAttribute('title'); });
  }
  function put(p, t) { p.textContent = t; p.classList.add('easy'); p.classList.remove('easing'); p.title = 'Easier English. Turn it off to see the original.'; }

  async function apply() {
    const me = ++run, k = key(), cache = load(k), list = paras();
    const todo = [];
    for (const p of list) {
      if (p.dataset.orig == null) p.dataset.orig = p.textContent;
      const i = +p.dataset.i;
      if (cache[i]) put(p, cache[i]);
      else if (p.dataset.orig.length <= MAX && p.dataset.orig.split(/\s+/).length > 3) todo.push(p);
    }
    const s = startAt();
    todo.sort((a, b) => { const x = +a.dataset.i, y = +b.dataset.i; return (x < s ? 1e6 + x : x) - (y < s ? 1e6 + y : y); });
    while (todo.length && on && me === run) {
      const batch = []; let n = 0;
      while (todo.length && batch.length < BATCH && n + todo[0].dataset.orig.length <= TOTAL) { n += todo[0].dataset.orig.length; batch.push(todo.shift()); }
      batch.forEach((p) => p.classList.add('easing'));
      try {
        const { texts } = await ai({ action: 'simplify', texts: batch.map((p) => p.dataset.orig), book, private: privateText });
        if (me !== run || !on) return;
        batch.forEach((p, j) => { const t = texts && texts[j]; if (t) { put(p, t); cache[+p.dataset.i] = t; } else p.classList.remove('easing'); });
        store(k, cache);
      } catch (e) {
        batch.forEach((p) => p.classList.remove('easing'));
        set(false);
        if (e.code === 'auth') { toast('Sign in (free) to use Easier English.'); openSignIn('up'); }
        else if (/configur/i.test(e.message + (e.code || ''))) toast('Easier English is not switched on yet. Please try later.');
        else if (/quota|limit/i.test(e.message + (e.code || ''))) toast('You have used today’s Easier English allowance. It resets tomorrow.');
        else toast('Easier English failed: ' + e.message);
        return;
      }
    }
  }
  function set(v) { on = v; run++; if (on) apply(); else restore(); onChange(on); }
  return { get on() { return on; }, set, toggle: () => set(!on), refresh: () => { if (on) apply(); } };
}
