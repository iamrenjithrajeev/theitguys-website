// Shared code for The IT Guys Books: saved progress, bookmarks, settings and optional accounts.
// Everything is saved in the browser first. If config.js has Supabase details, signed-in
// readers also get their progress and bookmarks synced across devices.
import { CONFIG } from './config.js';

const KEY = 'itg_books_v1';
const blank = () => ({ progress: {}, bookmarks: [], removed: [], prefs: { rate: 1, voice: '', theme: 'light', size: 20 } });

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') return { ...blank(), ...s, prefs: { ...blank().prefs, ...(s.prefs || {}) } };
  } catch (e) { /* fall through */ }
  return blank();
}
let state = load();
const listeners = new Set();
export const getState = () => state;
export function onChange(fn) { listeners.add(fn); }

function save(push = true) {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
  if (push) schedulePush();
}

export function setProgress(slug, c, p) {
  const cur = state.progress[slug];
  if (cur && cur.c === c && cur.p === p) return;
  state.progress[slug] = { c, p, t: Date.now() };
  save();
}
export function addBookmark(b) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  state.bookmarks.unshift({ id, t: Date.now(), ...b });
  save();
  return id;
}
export function removeBookmark(id) {
  state.bookmarks = state.bookmarks.filter((b) => b.id !== id);
  state.removed.push(id);
  save();
}
export function setPref(k, v) { state.prefs[k] = v; save(false); applyTheme(); }

export function applyTheme() {
  document.documentElement.dataset.theme = state.prefs.theme;
  document.documentElement.style.setProperty('--read-size', state.prefs.size + 'px');
}

// ---------- catalog ----------
let catalogP;
export function catalog() {
  catalogP ||= fetch('data/catalog.json').then((r) => r.json());
  return catalogP;
}
const bookCache = {};
export function book(slug) {
  bookCache[slug] ||= fetch('data/' + encodeURIComponent(slug) + '.json').then((r) => {
    if (!r.ok) throw new Error('Book not found');
    return r.json();
  });
  return bookCache[slug];
}
export const mins = (words) => {
  const m = Math.max(1, Math.round(words / 230));
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '');
};
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- accounts (optional) ----------
let sb = null;
let user = null;
export const accountsOn = () => Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
export const currentUser = () => user;

export async function initAccounts(onUser) {
  applyTheme();
  if (!accountsOn()) { onUser && onUser(null); return; }
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
  const { data } = await sb.auth.getSession();
  user = data.session ? data.session.user : null;
  onUser && onUser(user);
  if (user) await pull();
  sb.auth.onAuthStateChange(async (_e, session) => {
    const was = user && user.id;
    user = session ? session.user : null;
    if (user && user.id !== was) await pull();
    onUser && onUser(user);
  });
}

export async function signIn(email) {
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0] } });
  if (error) throw error;
}
export async function signOut() { await sb.auth.signOut(); user = null; }

function merge(a, b) {
  const out = blank();
  out.prefs = a.prefs;
  out.removed = [...new Set([...(a.removed || []), ...(b.removed || [])])];
  for (const src of [a.progress || {}, b.progress || {}]) {
    for (const [k, v] of Object.entries(src)) if (!out.progress[k] || out.progress[k].t < v.t) out.progress[k] = v;
  }
  const seen = new Map();
  [...(a.bookmarks || []), ...(b.bookmarks || [])].forEach((bm) => { if (!out.removed.includes(bm.id)) seen.set(bm.id, bm); });
  out.bookmarks = [...seen.values()].sort((x, y) => y.t - x.t);
  return out;
}

async function pull() {
  const { data, error } = await sb.from('reader_state').select('data').eq('user_id', user.id).maybeSingle();
  if (error) { console.warn('sync pull failed', error.message); return; }
  if (data && data.data) state = merge(state, data.data);
  save(false);
  await push();
}
let timer;
function schedulePush() {
  if (!sb || !user) return;
  clearTimeout(timer);
  timer = setTimeout(push, 2500);
}
async function push() {
  if (!sb || !user) return;
  const { progress, bookmarks, removed } = state;
  const { error } = await sb.from('reader_state').upsert({ user_id: user.id, data: { progress, bookmarks, removed }, updated_at: new Date().toISOString() });
  if (error) console.warn('sync push failed', error.message);
}

// Small account widget used on every page.
export function mountAccount(el) {
  const render = () => {
    if (!accountsOn()) {
      el.innerHTML = '<span class="acct-note" title="Your progress is saved on this device">Saved on this device</span>';
      return;
    }
    if (user) {
      el.innerHTML = '<span class="acct-note">Synced · ' + esc(user.email) + '</span> <button class="btn ghost sm" id="acctOut">Sign out</button>';
      el.querySelector('#acctOut').onclick = () => signOut().then(render);
    } else {
      el.innerHTML = '<button class="btn sm" id="acctIn">Sign in to sync</button>';
      el.querySelector('#acctIn').onclick = openSignIn;
    }
  };
  initAccounts(render);
  render();
}

function openSignIn() {
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = `<form method="dialog" class="signin">
      <h3>Keep your place on every device</h3>
      <p>Enter your email and we'll send you a sign-in link. No password needed. Your reading progress and bookmarks will follow you to your phone, laptop or tablet.</p>
      <input type="email" required placeholder="you@example.com" autocomplete="email" />
      <div class="row"><button class="btn ghost" value="cancel" formnovalidate>Cancel</button><button class="btn" value="ok">Send link</button></div>
      <p class="msg" role="status"></p></form>`;
  document.body.appendChild(d);
  const form = d.querySelector('form');
  form.addEventListener('submit', async (e) => {
    if (e.submitter && e.submitter.value === 'cancel') return;
    e.preventDefault();
    const msg = d.querySelector('.msg');
    try {
      await signIn(d.querySelector('input').value.trim());
      msg.textContent = 'Check your inbox and tap the link. You can close this window.';
    } catch (err) {
      msg.textContent = 'Could not send the link: ' + err.message;
    }
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}

// ---------- shared visuals ----------
const SLUGS = ['meditations', 'art-of-war', 'the-prince', 'sherlock-holmes', 'study-in-scarlet', 'franklin', 'epictetus', 'seneca', 'walden', 'emerson-essays'];
export function cover(b) {
  const n = SLUGS.indexOf(b.slug);
  const i = (n < 0 ? b.title.length : n) % 6;
  return `<div class="cv p${i}" style="--c:${b.color}" aria-hidden="true"><span class="ca">${esc(b.author)}</span><span class="ct">${esc(b.title)}</span><span class="rule"></span><span class="cy">${esc(b.year)}</span></div>`;
}
const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  prev: P('<path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/>'),
  next: P('<path d="M13 17l5-5-5-5M6 17l5-5-5-5"/>'),
  search: P('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>'),
  bookmark: P('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>'),
  link: P('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  menu: P('<path d="M4 6h16M4 12h16M4 18h10"/>'),
  headphones: P('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>'),
  layers: P('<path d="M12 2l10 6-10 6L2 8z"/><path d="M2 16l10 6 10-6"/>'),
  sync: P('<path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>'),
  file: P('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6M9 11h2"/>'),
  arrow: P('<path d="M5 12h14M13 6l6 6-6 6"/>')
};
export const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&display=swap">';
export function brandHTML() { return '<span class="mark">B</span><span>Books <small>by The IT Guys</small></span>'; }
export function stickyHeader() {
  const h = document.querySelector('header.top');
  if (!h) return;
  const f = () => h.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', f, { passive: true }); f();
}
