// "Read in…": shows the paragraphs on screen in easier English, or translated into
// Malayalam, Hindi or English, keeping the author's voice, names and meaning.
// Text goes to the book-ai function in small batches, starting where the reader is.
// Results are kept on this device, so a chapter is only done once per mode.
import { ai, toast, openSignIn } from './app.js?v=313415';

const KEY = 'itg_easy_v1:';
const MAX = 3000, BATCH = 8, TOTAL = 8000;
export const MODES = { simple: 'Easier English', ml: 'മലയാളം (Malayalam)', hi: 'हिन्दी (Hindi)', en: 'English' };
export const SPEECH_LANG = { simple: 'en', ml: 'ml', hi: 'hi', en: 'en' };

export function createEasy({ paras, key, book, privateText = false, startAt = () => 0, onChange = () => {} }) {
  let mode = '', run = 0;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(KEY + k)) || {}; } catch { return {}; } };
  const store = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* storage full: fine */ } };

  function restore() {
    paras().forEach((p) => { if (p.dataset.orig != null) p.textContent = p.dataset.orig; p.classList.remove('easy', 'easing'); p.removeAttribute('title'); p.removeAttribute('lang'); });
  }
  function put(p, t) { p.textContent = t; p.classList.add('easy'); p.classList.remove('easing'); p.title = MODES[mode] + '. Choose “Original” to see the author’s words.'; if (mode !== 'simple') p.lang = mode; }

  async function apply() {
    const me = ++run, m = mode, k = key() + (m === 'simple' ? '' : ':' + m), cache = load(k), list = paras();
    restore();
    const todo = [];
    for (const p of list) {
      if (p.dataset.orig == null) p.dataset.orig = p.textContent;
      const i = +p.dataset.i;
      if (cache[i]) put(p, cache[i]);
      else if (p.dataset.orig.length <= MAX && p.dataset.orig.split(/\s+/).length > 3) todo.push(p);
    }
    const s = startAt();
    todo.sort((a, b) => { const x = +a.dataset.i, y = +b.dataset.i; return (x < s ? 1e6 + x : x) - (y < s ? 1e6 + y : y); });
    while (todo.length && mode === m && me === run) {
      const batch = []; let n = 0;
      while (todo.length && batch.length < BATCH && n + todo[0].dataset.orig.length <= TOTAL) { n += todo[0].dataset.orig.length; batch.push(todo.shift()); }
      batch.forEach((p) => p.classList.add('easing'));
      try {
        const { texts } = await ai({ action: 'simplify', texts: batch.map((p) => p.dataset.orig), book: typeof book === 'function' ? book() : book, private: privateText, lang: m === 'simple' ? undefined : m });
        if (me !== run || mode !== m) return;
        batch.forEach((p, j) => { const t = texts && texts[j]; if (t) { put(p, t); cache[+p.dataset.i] = t; } else p.classList.remove('easing'); });
        store(k, cache);
      } catch (e) {
        batch.forEach((p) => p.classList.remove('easing'));
        set('');
        const why = (e.message || '') + ' ' + (e.code || '');
        if (e.code === 'auth' || e.code === 'guest_limit') { toast(e.code === 'auth' ? 'Sign in (free) to use this.' : e.message); openSignIn('up'); }
        else if (/configur/i.test(why)) toast('This is not switched on yet. Please try later.');
        else if (/limit/i.test(why)) toast('You have used today’s allowance. It resets tomorrow.');
        else toast('That did not work: ' + e.message);
        return;
      }
    }
  }
  function set(v) { mode = v || ''; run++; if (mode) apply(); else restore(); onChange(mode); }
  return { get mode() { return mode; }, get on() { return Boolean(mode); }, set, toggle: () => set(mode ? '' : 'simple'), refresh: () => { if (mode) apply(); } };
}

// A small "Read in" menu next to a button.
export function mountMenu(btn, easy, choices) {
  const menu = document.createElement('div');
  menu.className = 'soundmenu readin'; menu.hidden = true; menu.setAttribute('role', 'menu');
  const draw = () => {
    menu.innerHTML = '<p class="why">Read this book in</p>' + [['', 'Original']].concat(choices.map((c) => [c, MODES[c]]))
      .map(([v, l]) => `<button role="menuitemradio" aria-checked="${easy.mode === v}" data-v="${v}">${l}</button>`).join('') +
      '<p class="why">Rewritten by AI, keeping the author’s style. It may not be perfect.</p>';
  };
  btn.after(menu); btn.setAttribute('aria-haspopup', 'menu');
  btn.onclick = (e) => { e.stopPropagation(); draw(); menu.hidden = !menu.hidden; };
  menu.onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b) return; menu.hidden = true; easy.set(b.dataset.v); };
  document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== btn) menu.hidden = true; });
}
