// Shared code for The IT Guys Books: saved progress, bookmarks, settings and optional accounts.
// Everything is saved in the browser first. If config.js has Supabase details, signed-in
// readers also get their progress and bookmarks synced across devices.
import { CONFIG } from './config.js?v=316527';
// Changes with every release (the build bumps the ?v= numbers), so data is never stale.
export const ASSET_V = new URL(import.meta.url).searchParams.get('v') || '0';

const KEY = 'itg_books_v1';
const blank = () => ({ progress: {}, bookmarks: [], removed: [], done: {}, days: [], prefsT: 0, prefs: { rate: 1, voice: '', theme: 'auto', size: 20, dict: true } });
const today = () => new Date().toISOString().slice(0, 10);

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
  // Moving on to the next chapter counts the one before as finished.
  if (cur && c === cur.c + 1) markDone(slug, cur.c, false);
  state.progress[slug] = { c, p, t: Date.now() };
  const d = today();
  if (state.days[state.days.length - 1] !== d) { state.days.push(d); state.days = state.days.slice(-400); }
  save();
}
export function markDone(slug, c, doSave = true) {
  const list = state.done[slug] || (state.done[slug] = []);
  if (!list.includes(c)) list.push(c);
  if (doSave) save();
}
// Days in a row with some reading, counting today or yesterday as the latest.
export function streak() {
  const set = new Set(state.days);
  const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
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
export function setPref(k, v) { state.prefs[k] = v; state.prefsT = Date.now(); save(); applyTheme(); }
export const getPref = (k) => state.prefs[k];

// A short message at the bottom of the screen.
export function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// Keep the screen on while listening, so phones don't lock and cut the voice off.
let lock = null;
export async function keepAwake(on) {
  try {
    if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && lock === null && document.body.dataset.playing === '1') keepAwake(true); });

// 'auto' follows the phone or computer's own light/dark setting.
const darkQ = matchMedia('(prefers-color-scheme: dark)');
export const themeNow = () => (state.prefs.theme === 'auto' ? (darkQ.matches ? 'dark' : 'light') : state.prefs.theme);
export function applyTheme() {
  const t = themeNow();
  document.documentElement.dataset.theme = t;
  document.documentElement.style.setProperty('--read-size', state.prefs.size + 'px');
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'dark' ? '#111318' : t === 'sepia' ? '#f5eedf' : '#fbfaf7';
}
darkQ.addEventListener('change', applyTheme);
applyTheme();

// Suggestions from what this reader has opened and finished: books that share the most
// topics with them, weighted by how much of each they read.
export function recommend(books, n = 4) {
  const read = Object.keys(state.progress).filter((s) => books.some((b) => b.slug === s));
  const by = Object.fromEntries(books.map((b) => [b.slug, b]));
  if (!read.length) return [];
  const weight = {};
  read.forEach((s) => { weight[s] = 1 + (state.done[s] || []).length; });
  return books.filter((b) => !read.includes(b.slug)).map((b) => {
    let score = 0, because = null, best = 0;
    for (const s of read) {
      const shared = by[s].tags.filter((t) => b.tags.includes(t));
      const v = shared.length * weight[s];
      score += v;
      if (v > best) { best = v; because = { book: by[s], tags: shared }; }
    }
    return { book: b, score, because };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, n);
}

// ---------- catalog ----------
let catalogP;
export function catalog() {
  catalogP ||= fetch('data/catalog.json?v=' + ASSET_V, { cache: 'no-cache' }).then((r) => r.json());
  return catalogP;
}
const bookCache = {};
export function book(slug) {
  if (slug.startsWith('c-')) return (bookCache[slug] ||= sharedBook(slug.slice(2)));
  bookCache[slug] ||= fetch('data/' + encodeURIComponent(slug) + '.json?v=' + ASSET_V).then((r) => {
    if (!r.ok) throw new Error('Book not found');
    return r.json();
  });
  return bookCache[slug];
}

// ---------- books shared by readers ----------
const COLORS = ['#3b4a6b', '#6b3b4a', '#2f5d50', '#7a5a2f', '#4a3b6b', '#2d4f6b', '#6b4a2f', '#3f5b3a'];
const rest = async (path) => {
  const headers = { apikey: CONFIG.supabaseAnonKey };
  if (sb) { const { data } = await sb.auth.getSession(); if (data.session) headers.Authorization = 'Bearer ' + data.session.access_token; }
  const r = await fetch(CONFIG.supabaseUrl + '/rest/v1/' + path, { headers });
  if (!r.ok) throw new Error('Could not load shared books');
  return r.json();
};
export function asBook(r) {
  const n = [...r.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    slug: 'c-' + r.id, id: r.id, community: true, title: r.title, author: r.author, year: r.year || '', translator: '',
    about: (r.brief && r.brief.summary) || r.note || '', note: r.note || '', tags: r.tags || [], color: COLORS[n % COLORS.length],
    words: r.words, shared_by: r.shared_by, rights: r.rights, source: r.source_url, status: r.status, brief: r.brief,
    chapters: r.chapters || Array.from({ length: r.chapter_count || 0 }, () => ({ title: '', words: 0 }))
  };
}
const LIST = 'id,title,author,year,tags,words,chapter_count,note,brief,shared_by,rights,source_url,status,created_at';
let communityP;
export function communityBooks() {
  if (!accountsOn()) return Promise.resolve([]);
  communityP ||= rest('shared_books?status=eq.approved&order=created_at.desc&limit=60&select=' + LIST).then((l) => l.map(asBook)).catch(() => []);
  return communityP;
}
async function sharedBook(id) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error('Book not found');
  await initAccounts();
  const l = await rest('shared_books?id=eq.' + id + '&select=' + LIST + ',chapters');
  if (!l.length) throw new Error('Book not found');
  return asBook(l[0]);
}
export async function shareBook(row) {
  await initAccounts();
  if (!user) throw new Error('Please sign in first.');
  const { data, error } = await sb.from('shared_books').insert({ ...row, user_id: user.id }).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}
export async function myShares() {
  await initAccounts();
  if (!user) return [];
  const { data } = await sb.from('shared_books').select(LIST + ',review_note').eq('user_id', user.id).order('created_at', { ascending: false });
  return (data || []).map((r) => ({ ...asBook(r), review_note: r.review_note }));
}
export async function isAdmin() {
  await initAccounts();
  if (!user) return false;
  const { data } = await sb.rpc('is_book_admin');
  return Boolean(data);
}
export async function reviewQueue(status = 'pending') {
  const { data, error } = await sb.from('shared_books').select(LIST + ',review_note,chapters').eq('status', status).order('created_at', { ascending: true }).limit(30);
  if (error) throw new Error(error.message);
  return data.map((r) => ({ ...asBook(r), review_note: r.review_note }));
}
export async function setReview(id, status, note = '') {
  const { error } = await sb.from('shared_books').update({ status, review_note: note || null, reviewed_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
}
export async function deleteShare(id) {
  const { error } = await sb.from('shared_books').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// ---------- AI helper (book-ai function on Supabase) ----------
let aiP;
export function aiStatus() {
  if (!accountsOn()) return Promise.resolve(false);
  aiP ||= fetch(CONFIG.supabaseUrl + '/functions/v1/book-ai', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseAnonKey }, body: '{"action":"status"}' })
    .then((r) => r.json()).then((j) => Boolean(j.configured)).catch(() => false);
  return aiP;
}
export async function ai(body) {
  await initAccounts();
  const { data } = sb ? await sb.auth.getSession() : { data: {} };
  // Guests can use it too (a smaller daily allowance); signed-in readers get more.
  const tok = data && data.session ? data.session.access_token : CONFIG.supabaseAnonKey;
  const r = await fetch(CONFIG.supabaseUrl + '/functions/v1/book-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseAnonKey, Authorization: 'Bearer ' + tok },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'Something went wrong.'); e.code = j.code; throw e; }
  return j;
}
// Built-in "About this book" cards, written by hand.
let briefsP;
export function briefs() { briefsP ||= fetch('data/briefs.json?v=' + ASSET_V).then((r) => r.json()).catch(() => ({})); return briefsP; }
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

const userFns = new Set();
let ready = null;
// Starts accounts once per page; every caller gets told when the signed-in reader changes.
export function initAccounts(onUser) {
  if (onUser) userFns.add(onUser);
  if (!accountsOn()) { onUser && onUser(null); return Promise.resolve(null); }
  if (ready) { ready.then(() => onUser && onUser(user)); return ready; }
  const tell = () => userFns.forEach((fn) => fn(user));
  ready = (async () => {
    try {
      const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      sb = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
      const { data } = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
      tell();
      if (user) await pull();
      sb.auth.onAuthStateChange((ev, session) => {
        const was = user && user.id;
        user = session ? session.user : null;
        tell();
        if (ev === 'PASSWORD_RECOVERY') userFns.forEach((fn) => fn(user, 'recovery'));
        if (user && user.id !== was) setTimeout(pull, 0);
      });
    } catch (e) {
      console.warn('accounts unavailable', e);
      sb = null; tell();
    }
    return user;
  })();
  return ready;
}
export const accountsReady = () => Boolean(sb);

const back = () => new URL('account.html', location.href).href;
// Accounts are a username and password, shared with And Then Stories (same Supabase project).
// The project's "signup" function creates the account already confirmed, so no email is needed.
const USER_DOMAIN = 'users.theitguys.online';
const loginEmail = (id) => (id.includes('@') ? id.trim().toLowerCase() : id.trim().toLowerCase() + '@' + USER_DOMAIN);
export const handle = (u = user) => (u && u.email ? (u.email.endsWith('@' + USER_DOMAIN) ? '@' + u.email.split('@')[0] : u.email) : '');
export async function signUp(name, username, password) {
  const r = await fetch(CONFIG.supabaseUrl + '/functions/v1/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseAnonKey },
    body: JSON.stringify({ username, password })
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || !out.ok) throw new Error(out.error || 'Could not create the account. Please try again.');
  await signInPassword(out.username, password);
  if (name) await updateAccount({ data: { name } }).catch(() => {});
  return 'in';
}
export async function signInPassword(id, password) {
  const { error } = await sb.auth.signInWithPassword({ email: loginEmail(id), password });
  if (error) throw error;
}
export async function signIn(email) {
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0] } });
  if (error) throw error;
}
export async function resetPassword(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: back() + '?reset=1' });
  if (error) throw error;
}
export async function updateAccount(fields) {
  const { data, error } = await sb.auth.updateUser(fields);
  if (error) throw error;
  user = data.user;
}
export async function signOut() { await sb.auth.signOut(); user = null; }
export const displayName = (u = user) => (u && ((u.user_metadata && (u.user_metadata.name || u.user_metadata.username)) || u.email.split('@')[0])) || '';

function merge(a, b) {
  const out = blank();
  const newer = (b.prefsT || 0) > (a.prefsT || 0) ? b : a;
  out.prefs = { ...blank().prefs, ...(newer.prefs || a.prefs) };
  out.prefsT = newer.prefsT || 0;
  out.removed = [...new Set([...(a.removed || []), ...(b.removed || [])])];
  for (const src of [a.progress || {}, b.progress || {}]) {
    for (const [k, v] of Object.entries(src)) if (!out.progress[k] || out.progress[k].t < v.t) out.progress[k] = v;
  }
  for (const src of [a.done || {}, b.done || {}]) {
    for (const [k, v] of Object.entries(src)) out.done[k] = [...new Set([...(out.done[k] || []), ...v])];
  }
  out.days = [...new Set([...(a.days || []), ...(b.days || [])])].sort().slice(-400);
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
  applyTheme();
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
  const { progress, bookmarks, removed, done, days, prefs, prefsT } = state;
  const { error } = await sb.from('reader_state').upsert({ user_id: user.id, data: { progress, bookmarks, removed, done, days, prefs, prefsT }, updated_at: new Date().toISOString() });
  if (error) console.warn('sync push failed', error.message);
}
addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); push(); } });

// Wipe this reader's saved reading, here and (if signed in) in their account.
export async function clearAll() {
  const keepPrefs = state.prefs;
  state = blank(); state.prefs = keepPrefs;
  save(false);
  if (sb && user) await sb.from('reader_state').delete().eq('user_id', user.id);
}

// Header controls used on every page: a light/dark switch and the account button.
export function mountAccount(el) {
  const theme = document.createElement('button');
  theme.className = 'icon-btn'; theme.id = 'themeBtn';
  const paintTheme = () => {
    const dark = themeNow() === 'dark';
    theme.innerHTML = dark ? ICON.sun : ICON.moon;
    theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', theme.title);
  };
  theme.onclick = () => { setPref('theme', themeNow() === 'dark' ? 'light' : 'dark'); paintTheme(); };
  darkQ.addEventListener('change', paintTheme);
  onChange(paintTheme);
  const box = document.createElement('span');
  box.className = 'acct-box';
  el.replaceChildren(theme, box);
  paintTheme();
  const render = () => {
    if (!accountsOn()) {
      box.innerHTML = '<a class="btn ghost sm" href="account.html">My reading</a>';
      return;
    }
    if (user) {
      const n = displayName();
      box.innerHTML = `<a class="avatar-btn" href="account.html" title="My reading · ${esc(handle())}"><span class="avatar">${esc(n.slice(0, 1).toUpperCase())}</span><span class="hide-sm">${esc(n)}</span></a>`;
    } else {
      box.innerHTML = '<button class="btn ghost sm hide-sm" data-mode="in">Sign in</button><button class="btn sm" data-mode="up">Sign up free</button>';
      box.querySelectorAll('button').forEach((b) => { b.onclick = () => openSignIn(b.dataset.mode); });
    }
  };
  render();
  initAccounts(render);
}

export function openSignIn(mode = 'up') {
  if (!accountsOn()) { location.href = 'account.html'; return; }
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = `<form class="signin" novalidate>
      <button type="button" class="x" aria-label="Close">×</button>
      <div class="seg" role="tablist"><button type="button" data-m="up">Create account</button><button type="button" data-m="in">Sign in</button></div>
      <h3></h3><p class="sub"></p>
      <label class="f up-only"><span>Your name <small>(optional)</small></span><input name="name" autocomplete="name" placeholder="What should we call you?"></label>
      <label class="f"><span class="uname">Username</span><input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="e.g. reader_01"></label>
      <label class="f pw"><span>Password</span><input name="password" type="password" minlength="8" autocomplete="current-password" placeholder="At least 8 characters"></label>
      <button class="btn accent wide" type="submit"></button>
      <p class="msg" role="status"></p>
      <p class="fine">No email needed. The same username works on <a href="https://story.theitguys.online" rel="noopener">And Then Stories</a>. Please remember your password: without an email we can't send a reset link. <a href="legal.html#privacy">Privacy</a></p></form>`;
  document.body.appendChild(d);
  const f = d.querySelector('form'), msg = d.querySelector('.msg');
  const set = (m) => {
    mode = m;
    f.dataset.mode = m;
    d.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    f.querySelector('h3').textContent = m === 'up' ? 'Your own reading room' : 'Welcome back';
    f.querySelector('.sub').textContent = m === 'up'
      ? 'Save your place, bookmarks and settings, get suggestions from what you read, and carry it all to any device.'
      : 'Sign in to pick up right where you stopped.';
    f.querySelector('[type=submit]').textContent = m === 'up' ? 'Create my account' : 'Sign in';
    f.password.autocomplete = m === 'up' ? 'new-password' : 'current-password';
    f.querySelector('.uname').textContent = m === 'up' ? 'Choose a username' : 'Username';
    msg.textContent = '';
  };
  set(mode);
  d.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => set(b.dataset.m); });
  d.querySelector('.x').onclick = () => d.close();
  const busy = async (fn) => {
    const btns = f.querySelectorAll('button'); btns.forEach((b) => { b.disabled = true; });
    try { await fn(); } catch (err) { msg.className = 'msg bad'; msg.textContent = friendly(err); }
    btns.forEach((b) => { b.disabled = false; });
  };
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(async () => {
      const id = f.user.value.trim(), pw = f.password.value;
      msg.className = 'msg';
      if (mode === 'up') {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(id)) throw new Error('Username: 3 to 20 letters, numbers or underscores.');
        if (pw.length < 8) throw new Error('Your password needs at least 8 characters.');
        await signUp(f.name.value.trim(), id, pw);
        d.close(); toast('Welcome, ' + displayName() + '! Your reading is now saved to your account.');
      } else {
        if (!id || !pw) throw new Error('Please enter your username and password.');
        await signInPassword(id, pw);
        d.close(); toast('Welcome back, ' + displayName() + '.');
      }
    });
  });
  d.addEventListener('close', () => d.remove());
  d.showModal();
}
function friendly(err) {
  const m = String(err && err.message || err);
  if (/invalid login/i.test(m)) return 'That username and password don’t match. Please try again.';
  if (/not confirmed/i.test(m)) return 'This account isn’t confirmed yet. Open the link in the email we sent, then sign in.';
  if (/rate limit/i.test(m)) return 'Too many tries. Please wait a minute and try again.';
  return m;
}

// ---------- shared visuals ----------
const SLUGS = ['meditations', 'art-of-war', 'the-prince', 'sherlock-holmes', 'study-in-scarlet', 'franklin', 'epictetus', 'seneca', 'walden', 'emerson-essays'];
export function cover(b) {
  if (b.img) return `<div class="cv cv-img" aria-hidden="true"><img src="${b.img}" alt="" loading="lazy" decoding="async" width="350" height="525"></div>`;
  const n = SLUGS.indexOf(b.slug);
  const i = (n < 0 ? b.title.length : n) % 6;
  return `<div class="cv p${i}" style="--c:${b.color}" aria-hidden="true"><span class="ca">${esc(b.author)}</span><span class="ct"${b.lang ? ` lang="${b.lang}"` : ""}>${esc(b.title)}</span><span class="rule"></span><span class="cy">${esc(b.year)}</span></div>`;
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
  arrow: P('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  moon: P('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  sun: P('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  spark: P('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>')
};
export const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&display=swap">';
export function brandHTML() { return '<span class="mark">B</span><span>Books <small>by The IT Guys</small></span>'; }
export function stickyHeader() {
  const h = document.querySelector('header.top');
  if (!h) return;
  const f = () => h.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', f, { passive: true }); f();
}
