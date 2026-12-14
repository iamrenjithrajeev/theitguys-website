// Quiet background sounds, made live in the browser (no audio files): rain, ocean, fireplace, stream, calm music.
// They stay low under the narrator and fade in and out gently.
export const SOUNDS = [
  { id: 'rain', label: 'Soft rain' },
  { id: 'fire', label: 'Fireplace' },
  { id: 'ocean', label: 'Ocean waves' },
  { id: 'stream', label: 'Forest stream' },
  { id: 'calm', label: 'Calm music' }
];
// What suits each book: a rainy London evening for Holmes, a quiet hum for the philosophers, and so on.
const MATCH = {
  'sherlock-holmes': 'rain', 'study-in-scarlet': 'rain', 'art-of-war': 'fire', 'the-prince': 'fire', franklin: 'fire',
  meditations: 'calm', epictetus: 'calm', seneca: 'calm', walden: 'stream', 'emerson-essays': 'stream', pdf: 'rain'
};
export const soundFor = (slug) => MATCH[slug] || 'calm';

let ctx = null, master = null, current = null, level = 0.35;

function noise(type) {
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
    }
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  return src;
}
const filter = (type, freq, q = 0.7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; return f; };
const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
function lfo(rate, depth, target) {
  const o = ctx.createOscillator(), g = gain(depth);
  o.frequency.value = rate; o.connect(g); g.connect(target); o.start();
  return o;
}

// Each builder connects to `out` and returns a stop function.
const BUILD = {
  rain(out) {
    const n = noise('pink'), hp = filter('highpass', 700), lp = filter('lowpass', 7000), g = gain(0.55);
    n.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); n.start();
    const lowN = noise('brown'), lowLp = filter('lowpass', 300), lowG = gain(0.35);
    lowN.connect(lowLp); lowLp.connect(lowG); lowG.connect(out); lowN.start();
    const l = lfo(0.07, 0.12, g.gain);
    // occasional heavier drops
    const drops = setInterval(() => {
      const t = ctx.currentTime, d = noise('pink'), bp = filter('bandpass', 2500 + Math.random() * 3000, 8), dg = gain(0);
      d.connect(bp); bp.connect(dg); dg.connect(out);
      dg.gain.setValueAtTime(0, t); dg.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.2, t + 0.005); dg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      d.start(t); d.stop(t + 0.1);
    }, 140);
    return () => { clearInterval(drops); [n, lowN, l].forEach((x) => x.stop()); };
  },
  fire(out) {
    const n = noise('brown'), lp = filter('lowpass', 500), g = gain(0.7);
    n.connect(lp); lp.connect(g); g.connect(out); n.start();
    const l = lfo(0.3, 0.15, g.gain);
    const crackle = setInterval(() => {
      if (Math.random() > 0.55) return;
      const t = ctx.currentTime, d = noise('pink'), bp = filter('bandpass', 1200 + Math.random() * 2500, 3), dg = gain(0);
      d.connect(bp); bp.connect(dg); dg.connect(out);
      const peak = 0.3 + Math.random() * 0.5, len = 0.01 + Math.random() * 0.04;
      dg.gain.setValueAtTime(0, t); dg.gain.linearRampToValueAtTime(peak, t + 0.002); dg.gain.exponentialRampToValueAtTime(0.001, t + len);
      d.start(t); d.stop(t + len + 0.02);
    }, 90);
    return () => { clearInterval(crackle); n.stop(); l.stop(); };
  },
  ocean(out) {
    const n = noise('brown'), lp = filter('lowpass', 600), g = gain(0.15);
    n.connect(lp); lp.connect(g); g.connect(out); n.start();
    const hiss = noise('pink'), bp = filter('bandpass', 1500, 0.5), hg = gain(0.04);
    hiss.connect(bp); bp.connect(hg); hg.connect(out); hiss.start();
    // waves roll in about every 9 seconds
    const l1 = lfo(0.11, 0.55, g.gain), l2 = lfo(0.11, 0.1, hg.gain), l3 = lfo(0.11, 300, lp.frequency);
    return () => [n, hiss, l1, l2, l3].forEach((x) => x.stop());
  },
  stream(out) {
    const n = noise('pink'), bp = filter('bandpass', 1100, 0.9), g = gain(0.6);
    n.connect(bp); bp.connect(g); g.connect(out); n.start();
    const l1 = lfo(3.1, 260, bp.frequency), l2 = lfo(0.4, 0.15, g.gain);
    const n2 = noise('pink'), bp2 = filter('bandpass', 2600, 2), g2 = gain(0.18);
    n2.connect(bp2); bp2.connect(g2); g2.connect(out); n2.start();
    const l3 = lfo(5.3, 500, bp2.frequency);
    return () => [n, n2, l1, l2, l3].forEach((x) => x.stop());
  },
  calm(out) {
    // A slow, soft pad that drifts between four gentle chords.
    const CHORDS = [[220, 277.18, 329.63, 440], [196, 246.94, 293.66, 392], [174.61, 220, 261.63, 349.23], [196, 246.94, 329.63, 392]];
    const lp = filter('lowpass', 900), bus = gain(0.12);
    lp.connect(bus); bus.connect(out);
    const lw = lfo(0.05, 250, lp.frequency);
    const voices = CHORDS[0].map((f, i) => {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = gain(0.25);
      o.type = 'sine'; o2.type = 'triangle';
      o.frequency.value = f; o2.frequency.value = f * 1.003;
      o.connect(g); o2.connect(g); g.connect(lp); o.start(); o2.start();
      const trem = lfo(0.08 + i * 0.03, 0.08, g.gain);
      return { o, o2, trem };
    });
    let k = 0;
    const change = setInterval(() => {
      k = (k + 1) % CHORDS.length;
      const t = ctx.currentTime;
      voices.forEach((v, i) => {
        v.o.frequency.setTargetAtTime(CHORDS[k][i], t, 2.5);
        v.o2.frequency.setTargetAtTime(CHORDS[k][i] * 1.003, t, 2.5);
      });
    }, 14000);
    return () => { clearInterval(change); lw.stop(); voices.forEach((v) => [v.o, v.o2, v.trem].forEach((x) => x.stop())); };
  }
};

export function playing() { return current ? current.id : null; }

export function play(id) {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = gain(0); master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (current && current.id === id) return true;
  stop(true);
  const out = gain(0); out.connect(master);
  const t = ctx.currentTime;
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 3);
  master.gain.setTargetAtTime(level * 0.5, t, 0.5);
  current = { id, out, end: BUILD[id](out) };
  return true;
}

export function stop(swap = false) {
  if (!current) return;
  const c = current; current = null;
  const t = ctx.currentTime;
  c.out.gain.setTargetAtTime(0, t, swap ? 0.4 : 0.8);
  setTimeout(() => { try { c.end(); c.out.disconnect(); } catch { /* already stopped */ } }, swap ? 1500 : 3000);
}

// 0..1, kept low: the narrator always comes first.
export function setLevel(v) {
  level = v;
  if (ctx && master) master.gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.3);
}
