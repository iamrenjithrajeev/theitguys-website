// Narrator (woman / man) and background sound controls shared by both readers.
import { getPref, setPref, esc, toast } from './app.js';
import { voices, pickVoice, voiceOptions, genderOf } from './tts.js';
import { SOUNDS, soundFor, play as playSound, stop as stopSound, setLevel, playing as soundPlaying } from './ambience.js';

const NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';

export async function setupPlayer({ speaker, slug, narrBtn, soundBtn, voiceSelect }) {
  // ---------- narrator ----------
  const list = await voices();
  const label = () => (getPref('gender') === 'male' ? 'Man' : 'Woman');
  function apply(announce) {
    const gender = getPref('gender') || 'female';
    const named = getPref('voice') && list.find((v) => v.name === getPref('voice') && genderOf(v) === gender);
    const v = named || pickVoice(list, gender);
    if (v) speaker.setVoice(v);
    narrBtn.innerHTML = `<span class="nv-dot ${gender}"></span><span>${label()}<span class="hide-sm"> voice</span></span>`;
    narrBtn.title = v ? 'Narrator: ' + v.name : 'Narrator';
    if (voiceSelect) {
      const opts = voiceOptions(list, gender);
      voiceSelect.innerHTML = (opts.length ? opts : voiceOptions(list)).map((o) => `<option value="${esc(o.name)}">${esc(o.name.replace(/^(Microsoft|Google) /, '').replace(/ Online \(Natural\)/, ' (Natural)'))} · ${esc(o.lang)}</option>`).join('');
      if (v) voiceSelect.value = v.name;
    }
    if (announce && v) toast(`${label()} narrator: ${v.name.replace(/^(Microsoft|Google) /, '').split(' - ')[0]}`);
  }
  if (!list.length) { narrBtn.hidden = true; if (voiceSelect) (voiceSelect.closest('label') || voiceSelect).hidden = true; }
  else {
    apply(false);
    // Only offer the switch when the device really has both kinds of voice.
    const hasBoth = voiceOptions(list, 'female').length && voiceOptions(list, 'male').length;
    narrBtn.onclick = () => {
      if (!hasBoth) { toast('This device only has one kind of English voice. More voices: see Settings.'); return; }
      setPref('gender', getPref('gender') === 'male' ? 'female' : 'male');
      setPref('voice', '');
      apply(true);
    };
    if (voiceSelect) voiceSelect.onchange = () => { const v = list.find((x) => x.name === voiceSelect.value); if (v) { setPref('voice', v.name); speaker.setVoice(v); } };
  }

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
  soundBtn.onclick = (e) => {
    e.stopPropagation();
    if (menu) return close();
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
  return { startSound: start, soundPlaying };
}
