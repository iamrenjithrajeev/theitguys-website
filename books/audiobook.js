// Free human-read audiobooks from LibriVox (public domain, the files are hosted by the
// Internet Archive). data/audio/<slug>.json lists the recording's parts and, for each of our
// chapters, the part and second where that chapter starts.
// Real audio keeps playing with the screen off and shows on the lock screen, which the
// device voice can't always do.
export async function loadAudiobook(slug, v) {
  try {
    const r = await fetch('data/audio/' + encodeURIComponent(slug) + '.json?v=' + v);
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

// opts: { onState(playing), onChapter(c), onTime() }
export function createAudiobook(data, opts) {
  const a = new Audio();
  a.preload = 'none';
  let part = -1, playing = false, rate = 1, pendingSeek = 0;
  const setPlaying = (v) => { playing = v; opts.onState && opts.onState(v); };
  // Which of our chapters is being read right now.
  const chapterAt = (p, t) => {
    let c = 0;
    data.starts.forEach(([sp, st], i) => { if (sp < p || (sp === p && st <= t + 1)) c = i; });
    return c;
  };
  function load(p, at = 0) {
    part = Math.max(0, Math.min(p, data.parts.length - 1));
    pendingSeek = at;
    a.src = data.parts[part].u;
    a.playbackRate = rate;
  }
  a.addEventListener('loadedmetadata', () => { if (pendingSeek) { a.currentTime = Math.min(pendingSeek, Math.max(0, a.duration - 1)); pendingSeek = 0; } a.playbackRate = rate; });
  a.addEventListener('playing', () => setPlaying(true));
  a.addEventListener('pause', () => { if (!a.ended) setPlaying(false); });
  a.addEventListener('ended', () => {
    if (part < data.parts.length - 1) { load(part + 1); a.play().catch(() => setPlaying(false)); }
    else setPlaying(false);
  });
  a.addEventListener('error', () => { if (a.src) { setPlaying(false); opts.onError && opts.onError(); } });
  let lastC = -1, lastT = 0;
  a.addEventListener('timeupdate', () => {
    const c = chapterAt(part, a.currentTime);
    if (c !== lastC) { const was = lastC; lastC = c; if (was !== -1) opts.onChapter && opts.onChapter(c); }
    if (Date.now() - lastT > 900) { lastT = Date.now(); opts.onTime && opts.onTime(); }
  });
  return {
    data,
    get playing() { return playing; },
    get chapter() { return part < 0 ? -1 : chapterAt(part, a.currentTime); },
    get part() { return part; },
    get time() { return a.currentTime || 0; },
    get duration() { return a.duration || data.parts[Math.max(0, part)].d || 0; },
    // Play from the start of chapter c (or carry on, if we're already in it).
    play(c) {
      if (part < 0 || chapterAt(part, a.currentTime) !== c) { const [p, t] = data.starts[c] || [0, 0]; load(p, t); lastC = c; }
      setPlaying(true);
      a.play().catch(() => setPlaying(false));
    },
    pause() { a.pause(); setPlaying(false); },
    skip(sec) { if (part >= 0) a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 1, a.currentTime + sec)); },
    setRate(r) { rate = r; a.playbackRate = r; },
  };
}
export const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
