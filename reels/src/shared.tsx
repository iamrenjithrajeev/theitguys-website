import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';

export const FPS = 30;
export type Line = {start: number; end: number; text: string};

// Lines -> timed words (weighted by length)
const wordsOf = (l: Line) => {
  const ws = l.text.split(' ');
  const w = ws.map((x) => x.length + 2);
  const total = w.reduce((a, b) => a + b, 0);
  let acc = l.start;
  return ws.map((t, i) => {
    const s = acc;
    acc += ((l.end - l.start) * 0.92 * w[i]) / total;
    return {t, s, e: acc};
  });
};

export const Captions: React.FC<{lines: Line[]; accent: string; font: string; top?: number; dark?: boolean}> = ({lines, accent, font, top = 1330, dark}) => {
  const f = useCurrentFrame();
  const sec = f / FPS;
  const line = lines.find((l) => sec >= l.start && sec < l.end + 0.05);
  if (!line) return null;
  const words = wordsOf(line);
  // show at most ~4 words per "page"
  const pages: typeof words[] = [];
  let cur: typeof words = [];
  words.forEach((w) => { cur.push(w); if (cur.length >= 4 || /[.?!…]$/.test(w.t)) { pages.push(cur); cur = []; } });
  if (cur.length) pages.push(cur);
  const page = pages.find((p) => sec < p[p.length - 1].e + 0.02) ?? pages[pages.length - 1];
  const pStart = Math.round(page[0].s * FPS);
  const pop = spring({frame: f - pStart, fps: FPS, config: {damping: 12, stiffness: 220}});
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top, padding: '18px 24px', borderRadius: 36, background: dark ? 'transparent' : 'rgba(0,0,0,.5)', boxShadow: dark ? 'none' : '0 0 60px 30px rgba(0,0,0,.35)', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 30px', transform: `scale(${0.85 + 0.15 * pop})`}}>
      {page.map((w, i) => {
        const active = sec >= w.s && sec < w.e + 0.08;
        const said = sec >= w.s;
        return (
          <span key={i} style={{
            fontFamily: font, fontWeight: 900, fontSize: w.t.length > 16 ? 56 : 84, lineHeight: 1.08, textTransform: 'uppercase', letterSpacing: -1,
            color: active ? accent : dark ? '#1b1215' : '#fff', opacity: said ? 1 : 0.35,
            WebkitTextStroke: dark ? '0' : '3px #000', paintOrder: 'stroke fill',
            textShadow: dark ? 'none' : '0 6px 0 rgba(0,0,0,.55)',
            transform: active ? 'translateY(-6px) scale(1.08)' : 'none', display: 'inline-block',
          }}>{w.t}</span>
        );
      })}
    </div>
  );
};

export const Progress: React.FC<{color: string; total: number}> = ({color, total}) => {
  const f = useCurrentFrame();
  return <div style={{position: 'absolute', top: 0, left: 0, height: 10, width: `${(f / total) * 100}%`, background: color, boxShadow: `0 0 20px ${color}`}} />;
};

// Phone mockup with a screenshot that can scroll
export const Phone: React.FC<{src: string; scroll?: [number, number]; dur?: number; w?: number; tilt?: number; glow?: string; zoom?: number}> = ({src, scroll = [0, 0], dur = 90, w = 560, tilt = 0, glow = '#000', zoom = 1}) => {
  const f = useCurrentFrame();
  const h = w * (932 / 430);
  const z = Math.max(zoom, 1 + Math.max(...scroll) / h + 0.01);
  const y = interpolate(f, [0, dur], scroll, {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  return (
    <div style={{width: w + 28, height: h + 28, borderRadius: 70, background: '#0c0c0e', padding: 14, boxShadow: `0 40px 120px ${glow}, 0 0 0 3px #333 inset`, transform: `rotate(${tilt}deg)`}}>
      <div style={{width: w, height: h, borderRadius: 56, overflow: 'hidden', position: 'relative', background: '#000'}}>
        <Img src={staticFile(src)} style={{width: w * z, position: 'absolute', top: -y, left: -(w * z - w) / 2}} />
        <div style={{position: 'absolute', top: 14, left: '50%', marginLeft: -60, width: 120, height: 34, borderRadius: 20, background: '#000'}} />
      </div>
    </div>
  );
};

// Scene entrance: zoom punch + blur, quick exit
export const Punch: React.FC<{children: React.ReactNode; dur: number; from?: number}> = ({children, dur, from = 1.25}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 14, stiffness: 160}});
  const out = interpolate(f, [dur - 6, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const blur = interpolate(s, [0, 1], [18, 0]);
  return <AbsoluteFill style={{transform: `scale(${from + (1 - from) * s})`, filter: `blur(${blur}px)`, opacity: Math.min(s * 2, 1) * out}}>{children}</AbsoluteFill>;
};

export const Pop: React.FC<{delay?: number; children: React.ReactNode; style?: React.CSSProperties; y?: number}> = ({delay = 0, children, style, y = 60}) => {
  const f = useCurrentFrame();
  const s = spring({frame: f - delay, fps: FPS, config: {damping: 11, stiffness: 180}});
  return <div style={{...style, opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * y}px) scale(${0.6 + 0.4 * s})`}}>{children}</div>;
};

export const Typer: React.FC<{text: string; start?: number; cps?: number; style?: React.CSSProperties; caret?: string}> = ({text, start = 0, cps = 28, style, caret = '#fff'}) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.floor(((f - start) / FPS) * cps));
  const blink = Math.floor(f / 12) % 2 === 0;
  return <span style={style}>{text.slice(0, n)}<span style={{color: caret, opacity: blink ? 1 : 0}}>▌</span></span>;
};

export const flash = (f: number, at: number) => interpolate(f, [at, at + 2, at + 8], [0, 0.9, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
export const sec = (s: number) => Math.round(s * FPS);
