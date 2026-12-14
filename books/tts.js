// Read-aloud using the device's own text-to-speech voices (free, works offline on most devices).
// Text is spoken one paragraph at a time, in short pieces, because long utterances get cut off in some browsers.
export const supported = 'speechSynthesis' in window;

export function voices() {
  if (!supported) return Promise.resolve([]);
  return new Promise((res) => {
    const list = speechSynthesis.getVoices();
    if (list.length) return res(list);
    speechSynthesis.addEventListener('voiceschanged', () => res(speechSynthesis.getVoices()), { once: true });
    setTimeout(() => res(speechSynthesis.getVoices()), 1500);
  });
}

// Prefer natural-sounding English voices when the reader has not picked one.
export function bestVoice(list, wanted) {
  if (wanted) { const v = list.find((x) => x.name === wanted); if (v) return v; }
  const en = list.filter((v) => /^en/i.test(v.lang));
  const score = (v) => (/natural|neural|online|premium|enhanced/i.test(v.name) ? 4 : 0) + (/google|microsoft|samantha|daniel|serena/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1) + (/en-(US|GB|IN)/i.test(v.lang) ? 1 : 0);
  return en.sort((a, b) => score(b) - score(a))[0] || list[0] || null;
}

function pieces(text) {
  const parts = text.replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]+["'’”)]*\s*|[^.!?;:]+$/g) || [text];
  const out = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + p).length > 220 && cur) { out.push(cur); cur = ''; }
    cur += p;
    while (cur.length > 260) { const cut = cur.lastIndexOf(' ', 240) > 60 ? cur.lastIndexOf(' ', 240) : 240; out.push(cur.slice(0, cut)); cur = cur.slice(cut); }
  }
  if (cur.trim()) out.push(cur);
  return out;
}

// opts: { count(): number of paragraphs, text(i): string, onPara(i), onEnd(), onState(playing) }
export function createSpeaker(opts) {
  let index = 0, playing = false, token = 0, rate = 1, voice = null, current = null;
  const setPlaying = (v) => { playing = v; opts.onState && opts.onState(v); };

  function speakPara(i) {
    const my = ++token;
    speechSynthesis.cancel();
    if (i >= opts.count()) { setPlaying(false); opts.onEnd && opts.onEnd(); return; }
    index = i;
    opts.onPara && opts.onPara(i);
    const chunks = pieces(opts.text(i) || '');
    let k = 0;
    const next = () => {
      if (my !== token || !playing) return;
      if (k >= chunks.length) { speakPara(i + 1); return; }
      const u = new SpeechSynthesisUtterance(chunks[k++]);
      u.rate = rate;
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.onend = next;
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') next(); };
      current = u; // keep a reference so the browser does not drop the event handlers
      speechSynthesis.speak(u);
    };
    next();
  }

  return {
    get index() { return index; },
    get playing() { return playing; },
    play(from = index) { if (!supported) return; setPlaying(true); speakPara(from); },
    pause() { token++; speechSynthesis.cancel(); setPlaying(false); },
    toggle(from) { playing ? this.pause() : this.play(from ?? index); },
    jump(i) { index = Math.max(0, Math.min(i, opts.count() - 1)); if (playing) speakPara(index); else opts.onPara && opts.onPara(index); },
    setRate(r) { rate = r; if (playing) speakPara(index); },
    setVoice(v) { voice = v; if (playing) speakPara(index); },
    stop() { token++; speechSynthesis.cancel(); playing = false; }
  };
}
