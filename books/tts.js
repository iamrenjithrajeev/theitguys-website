// Read-aloud using the device's own text-to-speech voices (free, works offline on most devices).
// To sound more like a narrator than a machine it: picks the most natural voice available,
// reads sentence by sentence with short pauses, rests longer between paragraphs,
// and speaks a touch slower and softer.
export const supported = 'speechSynthesis' in window;

export function voices() {
  if (!supported) return Promise.resolve([]);
  return new Promise((res) => {
    const list = speechSynthesis.getVoices();
    if (list.length) return res(list);
    speechSynthesis.addEventListener('voiceschanged', () => res(speechSynthesis.getVoices()), { once: true });
    setTimeout(() => res(speechSynthesis.getVoices()), 2500);
  });
}
// Phones often add voices late; call fn whenever the list changes.
export function onVoices(fn) { if (supported) speechSynthesis.addEventListener('voiceschanged', () => fn(speechSynthesis.getVoices())); }

// Android's Google voices have codes instead of names (en-gb-x-gbb-local). Known ones:
const ANDROID_F = /-x-(gba|gbc|gbg|sfg|iob|iog|tpc|tpf|ahp|cxx|ena|aua|auc|fis)/i;
const ANDROID_M = /-x-(gbb|gbd|rjs|iol|iom|tpd|enc|end|aub|aud)/i;

const FEMALE = /female|woman|samantha|victoria|karen|moira|tessa|fiona|serena|kate|susan|zira|aria|jenny|libby|sonia|maisie|natasha|emma|ava|allison|hazel|heera|veena|neerja|raveena|lekha|sobhana|michelle|sara|catherine|joanna|amy|salli|kimberly|ivy|olivia|emily|clara|nicky|martha|isla|ana\b|ella|hollie|abbi|bella|elsie|siri.*(voice ?[24])|kalpana|swara|aditi|kajal|nora|zoe|ellie|joelle|grace/i;
const MALE = /\bmale|\bman\b|daniel|alex\b|fred|tom\b|oliver|arthur|george|david|mark\b|guy\b|ryan|thomas|rishi|prabhat|aaron|gordon|lee\b|ravi|william|brian|matthew|james|christopher|eric|roger|steffan|andrew|brandon|christopher|jacob|noah|alfie|elliot|ethan|liam|madhur|hemant|midhun|reed|evan|nathan|siri.*(voice ?[13])/i;
const QUALITY = /natural|neural|online|premium|enhanced|siri|wavenet|studio/i;

export const genderOf = (v) => {
  const id = v.name + ' ' + (v.voiceURI || '');
  if (ANDROID_F.test(id)) return 'female';
  if (ANDROID_M.test(id)) return 'male';
  return FEMALE.test(v.name) ? 'female' : MALE.test(v.name) ? 'male' : '';
};
const ACCENTS = { GB: 'British', US: 'American', IN: 'Indian', AU: 'Australian', IE: 'Irish', ZA: 'South African', NZ: 'New Zealand', CA: 'Canadian', SG: 'Singapore', NG: 'Nigerian', PH: 'Filipino' };
export const accentOf = (v) => ACCENTS[(v.lang.split(/[-_]/)[1] || '').toUpperCase()] || 'English';
// A short, friendly name for a voice: "Sonia · British", "Voice 2 · Indian".
export function voiceLabel(v, n) {
  let name = v.name.replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s*Online\s*\(Natural\)/i, '').replace(/\s*-\s*English.*$/i, '').replace(/\s*\(.*\)\s*$/, '');
  if (/-x-|^en[-_]|^english/i.test(name) || name.length < 2) name = 'Voice ' + (n + 1);
  if (/english/i.test(name)) name = name.replace(/\b(UK|US|India|Australia)?\s*English\b/i, '').trim() || 'Voice ' + (n + 1);
  return name + ' · ' + accentOf(v) + (QUALITY.test(v.name) ? ' · natural' : '');
}

// Score a voice: natural-sounding first, then a gentle, clear accent (British, then Indian, US, Australian).
// Language of the book being read ('en', 'ml', 'hi'...). Voices are chosen to match it.
let LANG = 'en';
export function setLang(l) { LANG = (l || 'en').toLowerCase(); }
export const getLang = () => LANG;
const TAGS = { en: 'en-GB', ml: 'ml-IN', hi: 'hi-IN' };
const fits = (v) => v.lang.toLowerCase().replace('_', '-').startsWith(LANG);
export const hasVoiceFor = (list) => list.some(fits);
function score(v) {
  let s = 0;
  if (QUALITY.test(v.name)) s += 10;
  if (/google/i.test(v.name)) s += 5;
  if (/microsoft/i.test(v.name) && !QUALITY.test(v.name)) s -= 4; // the old Windows voices sound robotic
  if (/compact|espeak|robot/i.test(v.name)) s -= 8;
  if (LANG === 'en') { if (/en[-_]GB/i.test(v.lang)) s += 4; else if (/en[-_]IN/i.test(v.lang)) s += 3; else if (/en[-_](US|AU|IE|NZ)/i.test(v.lang)) s += 2; }
  if (!fits(v)) s -= 20;
  return s;
}

// The best voice of the chosen kind ('female' or 'male'); falls back to the best English voice.
export function pickVoice(list, gender) {
  const en = list.filter(fits);
  const of = en.filter((v) => genderOf(v) === gender);
  const pool = of.length ? of : en.length ? en : LANG === 'en' ? list : [];
  return [...pool].sort((a, b) => score(b) - score(a))[0] || null;
}
export function bestVoice(list, wanted) {
  if (wanted) { const v = list.find((x) => x.name === wanted); if (v) return v; }
  return pickVoice(list, 'female');
}
export function voiceOptions(list, gender) {
  return list.filter((v) => fits(v) && (!gender || genderOf(v) === gender)).sort((a, b) => score(b) - score(a));
}

// Split text into sentences, each with the pause that should follow it.
function sentences(text) {
  const clean = text.replace(/\s+/g, ' ').replace(/\s*[—–]\s*/g, ', ').replace(/[_*#]/g, '').trim();
  const parts = clean.match(/[^.!?]+[.!?]+["'’”)]*\s*|[^.!?]+$/g) || [clean];
  const out = [];
  for (let p of parts) {
    p = p.trim();
    if (!p) continue;
    // Very long sentences are split at a semicolon or comma so the voice never runs out of breath.
    while (p.length > 240) {
      let cut = Math.max(p.lastIndexOf(';', 220), p.lastIndexOf(':', 220));
      if (cut < 80) cut = p.lastIndexOf(', ', 220);
      if (cut < 80) cut = p.lastIndexOf(' ', 220);
      out.push({ t: p.slice(0, cut + 1), pause: 160 });
      p = p.slice(cut + 1).trim();
    }
    out.push({ t: p, pause: /[?!]["'’”)]*$/.test(p) ? 420 : 340 });
  }
  return out;
}

// opts: { count(), text(i), onPara(i), onEnd(), onState(playing) }
export function createSpeaker(opts) {
  let silent = 0, index = 0, playing = false, token = 0, rate = 1, voice = null, current = null, timer = null, pitch = 0.96;
  const setPlaying = (v) => { playing = v; opts.onState && opts.onState(v); };
  const PARA_PAUSE = 700;
  function noVoice() { token++; clearTimeout(timer); speechSynthesis.cancel(); silent = 0; setPlaying(false); opts.onNoVoice && opts.onNoVoice(LANG); }

  function speakPara(i) {
    const my = ++token;
    clearTimeout(timer);
    speechSynthesis.cancel();
    if (i >= opts.count()) { setPlaying(false); opts.onEnd && opts.onEnd(); return; }
    index = i;
    opts.onPara && opts.onPara(i);
    const parts = sentences(opts.text(i) || '');
    let k = 0;
    const next = () => {
      if (my !== token || !playing) return;
      if (k >= parts.length) { timer = setTimeout(() => { if (my === token && playing) speakPara(i + 1); }, PARA_PAUSE / Math.max(rate, 0.75)); return; }
      const part = parts[k++];
      const u = new SpeechSynthesisUtterance(part.t);
      u.rate = rate * 0.94;   // a little slower than the device default
      u.pitch = pitch;        // a little softer (lower still for a man's voice made from a woman's)
      u.volume = 1;
      // Never let an English voice read Malayalam or Hindi: it just stays silent. With no
      // matching voice we pass the language alone, so the device can use its own engine.
      if (voice && fits(voice)) { u.voice = voice; u.lang = voice.lang; } else u.lang = TAGS[LANG] || LANG;
      let began = 0;
      u.onstart = () => { began = Date.now(); };
      u.onend = () => {
        // Ended at once without a sound: the device has no voice for this language.
        if (LANG !== 'en' && part.t.length > 12 && (!began || Date.now() - began < 120)) { if (++silent >= 2) return noVoice(); }
        else silent = 0;
        timer = setTimeout(next, part.pause / Math.max(rate, 0.75));
      };
      u.onerror = (e) => {
        if (/language-unavailable|voice-unavailable|synthesis-unavailable/.test(e.error)) return noVoice();
        if (e.error !== 'interrupted' && e.error !== 'canceled') next();
      };
      current = u; // keep a reference so the browser does not drop the event handlers
      speechSynthesis.speak(u);
    };
    next();
  }

  return {
    get index() { return index; },
    get playing() { return playing; },
    get voice() { return voice; },
    play(from = index) { if (!supported) return; setPlaying(true); speakPara(from); },
    pause() { token++; clearTimeout(timer); speechSynthesis.cancel(); setPlaying(false); },
    toggle(from) { playing ? this.pause() : this.play(from ?? index); },
    jump(i) { index = Math.max(0, Math.min(i, opts.count() - 1)); if (playing) speakPara(index); else opts.onPara && opts.onPara(index); },
    setRate(r) { rate = r; if (playing) speakPara(index); },
    setVoice(v, p = 0.96) { voice = v; silent = 0; pitch = p; if (playing) speakPara(index); },
    stop() { token++; clearTimeout(timer); speechSynthesis.cancel(); playing = false; }
  };
}
