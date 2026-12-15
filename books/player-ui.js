// Narrator (woman / man) and background sound controls shared by both readers.
import { getPref, setPref, esc, toast } from './app.js?v=318235';
import { voices, onVoices, pickVoice, voiceOptions, genderOf, voiceLabel, supported } from './tts.js?v=318235';
import { SOUNDS, soundFor, play as playSound, stop as stopSound, setLevel, playing as soundPlaying } from './ambience.js?v=318235';

const NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';

export async function setupPlayer({ speaker, slug, narrBtn, soundBtn, voiceSelect, human }) {
  let closeS = () => {};
  // ---------- narrator ----------
  // A small menu (the same on phones and computers): woman or man, every voice on the
  // device with its accent, and reading speed.
  let list = await voices();
  const rateSel = document.getElementById('rate');
  const gender = () => getPref('gender') || 'female';
  const label = () => (gender() === 'male' ? 'Man' : 'Woman');
  // The voice to use for a gender. When the device has no voice of that kind we take a
  // different voice and lower the pitch for a man, so the switch still does something.
  function resolve(g = gender()) {
    const named = getPref('voice') && voiceOptions(list).find((v) => v.name === getPref('voice'));
    if (named) return { v: named, pitch: genderOf(named) === 'female' && g === 'male' ? 0.78 : 0.96 };
    const own = voiceOptions(list, g);
    if (own.length) return { v: own[0], pitch: 0.96 };
    const all = voiceOptions(list);
    const other = voiceOptions(list, g === 'male' ? 'female' : 'male')[0];
    const v = all.find((x) => x !== other && genderOf(x) === '') || all[0] || null;
    return { v, pitch: g === 'male' ? 0.8 : 1.05 };
  }
  function apply(announce) {
    const { v, pitch } = resolve();
    speaker.setVoice(v, pitch);
    narrBtn.hidden = !supported && !human;
    const hu = human && human.on();
    narrBtn.innerHTML = hu ? `<span class="nv-dot human"></span><span>Audiobook</span>` : `<span class="nv-dot ${gender()}"></span><span>${label()}<span class="hide-sm"> voice</span></span>`;
    narrBtn.title = hu ? 'Narrator: ' + human.readers.join(', ') + ' (LibriVox)' : v ? 'Narrator: ' + v.name : 'Narrator';
    if (voiceSelect) {
      const opts = voiceOptions(list);
      (voiceSelect.closest('label') || voiceSelect).hidden = !opts.length;
      voiceSelect.innerHTML = opts.map((o, n) => `<option value="${esc(o.name)}">${esc(voiceLabel(o, n))}</option>`).join('');
      if (v) voiceSelect.value = v.name;
    }
    if (announce && v) toast(`${label()} narrator: ${voiceLabel(v, 0).split(' · ').slice(0, 2).join(', ')}`);
  }
  apply(false);
  onVoices((l) => { list = l; apply(false); });
  if (voiceSelect) voiceSelect.onchange = () => { setPref('voice', voiceSelect.value); apply(false); };

  let nmenu = null;
  const closeN = () => { if (nmenu) { nmenu.remove(); nmenu = null; } };
  function sample(v, pitch) {
    if (!v || speaker.playing) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('Hello. I will read this book to you.');
    u.voice = v; u.lang = v.lang; u.pitch = pitch; u.rate = 0.94 * (getPref('rate') || 1);
    speechSynthesis.speak(u);
  }
  function drawN() {
    const cur = resolve();
    const g = gender();
    const mine = voiceOptions(list, g), rest = voiceOptions(list).filter((v) => !mine.includes(v));
    const row = (v, n) => `<button role="menuitemradio" aria-checked="${cur.v === v}" data-v="${esc(v.name)}"><span>${esc(voiceLabel(v, n))}</span></button>`;
    const rates = [[0.9, 'Slower'], [1, 'Normal'], [1.15, 'Faster'], [1.3, 'Fast']];
    const hu = human && human.on();
    const top = human ? `<p class="sm-title">Narrator</p>
      <div class="seg nm-h"><button data-h="1" aria-pressed="${hu}"><span class="nv-dot human"></span> Audiobook</button><button data-h="0" aria-pressed="${!hu}">Device voice</button></div>
      <p class="sm-note">${hu ? `A real person reading: ${esc(human.readers.slice(0, 3).join(', '))}, volunteers at <a href="${esc(human.page || 'https://librivox.org')}" target="_blank" rel="noopener">LibriVox</a>. Free and public domain. It follows the chapters but can’t highlight each line.` : 'The audiobook is read by a real person. The device voice can follow each paragraph and works offline.'}</p>` : '';
    if (hu) { nmenu.innerHTML = top + `<p class="sm-sub">Speed: use the speed menu next to the play button.</p>`; return; }
    nmenu.innerHTML = (top || '<p class="sm-title">Narrator</p>') + `
      <div class="seg nm-g"><button data-g="female" aria-pressed="${g === 'female'}"><span class="nv-dot female"></span> Woman</button><button data-g="male" aria-pressed="${g === 'male'}"><span class="nv-dot male"></span> Man</button></div>
      <p class="sm-sub">${mine.length ? 'Voices on this device' : 'Your device has no ' + (g === 'male' ? 'man' : 'woman') + '’s voice, so we deepen another one. Pick any voice below:'}</p>
      <div class="nm-list">${(mine.length ? mine : rest).map(row).join('')}${mine.length && rest.length ? `<details><summary>Other voices (${rest.length})</summary>${rest.map((v, n) => row(v, n + mine.length)).join('')}</details>` : ''}${list.length ? '' : '<p class="sm-note">Loading your device’s voices…</p>'}</div>
      <p class="sm-sub">Speed</p>
      <div class="seg nm-r">${rates.map(([r, t]) => `<button data-r="${r}" aria-pressed="${Number(getPref('rate') || 1) === r}">${t}</button>`).join('')}</div>
      <p class="sm-note">Tap a voice to hear it. For more natural voices: iPhone › Settings › Accessibility › Spoken Content › Voices (download an "Enhanced" one). Android › Settings › Text-to-speech › Google › Install voice data.</p>`;
  }
  narrBtn.onclick = (e) => {
    e.stopPropagation();
    if (nmenu) return closeN();
    closeS();
    nmenu = document.createElement('div');
    nmenu.className = 'soundmenu narrmenu';
    drawN();
    document.body.appendChild(nmenu);
    const r = narrBtn.getBoundingClientRect();
    nmenu.style.left = Math.max(12, Math.min(r.left + r.width / 2 - 150, innerWidth - 312)) + 'px';
    nmenu.style.bottom = (innerHeight - r.top + 12) + 'px';
    nmenu.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const h = ev.target.closest('[data-h]');
      if (h) { human.set(h.dataset.h === '1'); apply(false); drawN(); return; }
      const g = ev.target.closest('[data-g]'), v = ev.target.closest('[data-v]'), rt = ev.target.closest('[data-r]');
      if (g) { setPref('gender', g.dataset.g); setPref('voice', ''); apply(true); const c = resolve(); sample(c.v, c.pitch); }
      if (v) { setPref('voice', v.dataset.v); apply(false); const c = resolve(); sample(c.v, c.pitch); }
      if (rt) { setPref('rate', +rt.dataset.r); speaker.setRate(+rt.dataset.r); if (rateSel) { if (![...rateSel.options].some((o) => +o.value === +rt.dataset.r)) rateSel.add(new Option(rt.dataset.r + '×', rt.dataset.r)); rateSel.value = String(+rt.dataset.r); } }
      if (g || v || rt) { const keep = nmenu.querySelector('.nm-list').scrollTop; drawN(); nmenu.querySelector('.nm-list').scrollTop = keep; }
    });
  };
  document.addEventListener('click', (e) => { if (nmenu && !nmenu.contains(e.target)) closeN(); });

  // ---------- background sound ----------
  soundBtn.innerHTML = NOTE;
  const auto = soundFor(slug);
  const autoLabel = SOUNDS.find((s) => s.id === auto).label;
  let menu = null;
  const choice = () => getPref('sound') || 'off';
  const want = () => (choice() === 'auto' ? auto : choice());
  function refresh() {
    const on = choice() !== 'off';
    soundBtn.classList.toggle('timer-on', on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.title = on ? 'Background sound: ' + SOUNDS.find((s) => s.id === want()).label : 'Background sound';
  }
  function start() { if (choice() !== 'off') playSound(want()); }
  setLevel(getPref('soundLevel') ?? 0.35);
  refresh();
  // Browsers only allow sound after a tap, so start it on the first tap if it was left on.
  const first = () => { start(); removeEventListener('pointerdown', first, true); };
  if (choice() !== 'off') addEventListener('pointerdown', first, true);

  function close() { if (menu) { menu.remove(); menu = null; } }
  closeS = close;
  soundBtn.onclick = (e) => {
    e.stopPropagation();
    if (menu) return close();
    closeN();
    menu = document.createElement('div');
    menu.className = 'soundmenu';
    const row = (id, text, sub) => `<button role="menuitemradio" aria-checked="${choice() === id}" data-s="${id}"><span>${esc(text)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
    menu.innerHTML = `<p class="sm-title">Background sound</p>
      ${row('off', 'Off')}
      ${row('auto', 'Matches this book', autoLabel)}
      ${SOUNDS.map((s) => row(s.id, s.label)).join('')}
      <label class="sm-vol">Volume <input type="range" min="0.05" max="1" step="0.05" value="${getPref('soundLevel') ?? 0.35}" aria-label="Background volume"></label>
      <p class="sm-note">Kept quiet so it never covers the narrator.</p>`;
    document.body.appendChild(menu);
    const r = soundBtn.getBoundingClientRect();
    menu.style.left = Math.max(12, Math.min(r.left + r.width / 2 - 130, innerWidth - 272)) + 'px';
    menu.style.bottom = (innerHeight - r.top + 12) + 'px';
    menu.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest('[data-s]'); if (!b) return;
      setPref('sound', b.dataset.s);
      menu.querySelectorAll('[data-s]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      if (b.dataset.s === 'off') stopSound(); else playSound(want());
      refresh();
    });
    menu.querySelector('input').oninput = (ev) => { setLevel(+ev.target.value); setPref('soundLevel', +ev.target.value); };
  };
  document.addEventListener('click', (e) => { if (menu && !menu.contains(e.target)) close(); });
  return { startSound: start, soundPlaying, reapply: () => apply(false), voices: () => list };
}

// Shown when the device has no voice for the book's language (most often Malayalam).
// Explains how to get a free voice on this kind of device, or offers to listen in English.
export function noVoiceHelp(lang, { onEnglish } = {}) {
  document.querySelector('.nv-help')?.remove();
  const name = lang === 'hi' ? 'Hindi' : 'Malayalam', native = lang === 'hi' ? 'हिन्दी' : 'മലയാളം';
  const ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(ua) && 'ontouchend' in document), edge = /Edg\//.test(ua);
  const steps = android
    ? `<ol><li>Open your phone’s <b>Settings</b> and search for <b>Text-to-speech</b>.</li><li>Set the engine to <b>Speech Services by Google</b>, then tap the ⚙ gear.</li><li>Tap <b>Install voice data</b> › <b>${name} (${native})</b> › download.</li><li>Come back and reload this page.</li></ol>`
    : ios
      ? (lang === 'hi' ? `<ol><li>Open <b>Settings › Accessibility › Spoken Content › Voices</b>.</li><li>Choose <b>Hindi</b> and download a voice.</li><li>Come back and reload this page.</li></ol>` : `<p>iPhones and iPads don’t have a Malayalam voice yet. You can listen in English instead, or open this page on an Android phone or a computer with Microsoft Edge.</p>`)
      : edge
        ? `<p>Edge has free ${name} voices, but they need the internet. Check you’re online and reload the page.</p>`
        : `<p>Open this page in <b>Microsoft Edge</b>, which comes free with Windows and is available for Mac. It has natural ${name} voices built in (${lang === 'hi' ? 'Swara and Madhur' : 'Sobhana and Midhun'}). Your progress carries over when you’re signed in.</p>`;
  const box = document.createElement('div');
  box.className = 'nv-help';
  box.innerHTML = `<div class="nv-card" role="dialog" aria-label="No ${name} voice">
    <h3>No ${name} voice on this device</h3>
    <p>Read-aloud uses the voices that come with your device, and this one has no ${name} voice, so it stays silent.</p>
    ${steps}
    <div class="nv-act">${onEnglish ? '<button class="btn" data-en>Listen in English instead</button>' : ''}<button class="btn ghost" data-x>Close</button></div>
  </div>`;
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-en]')) { box.remove(); onEnglish(); }
    else if (e.target.closest('[data-x]') || e.target === box) box.remove();
  });
}
