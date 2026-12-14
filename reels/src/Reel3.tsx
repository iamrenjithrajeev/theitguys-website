import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {Captions, Progress, Phone, Punch, Pop, flash, sec, FPS, Line} from './shared';

import {F} from './fonts';
const {B, K, A} = F;
const YEL = '#ffd23f', BOARD = '#22332a', DARK = '#17130f', CHALK = '#f2efe6';

const L: Line[] = [
  {start: 0, end: 4.6, text: 'Remember pen fights on the last bench? We turned it into a game.'},
  {start: 4.6, end: 8.81, text: 'This is PenFlick. Flick your pen. Knock theirs off the bench.'},
  {start: 8.81, end: 12.28, text: 'Play online, ranked, or challenge a friend with a code.'},
  {start: 12.28, end: 17.53, text: "Story mode: you're the new kid in class. Beat ten classmates and win their pens."},
  {start: 17.53, end: 22.67, text: 'Heavy pens hit harder. Grippy pens stop faster. Collect them all.'},
  {start: 22.67, end: 27.43, text: "It's free, on your phone. penflick.theitguys.online"},
  {start: 27.43, end: 29.62, text: 'Tag the friend you always beat.'},
];
export const R3_FRAMES = sec(30.2);

const Pen: React.FC<{x: number; y: number; rot: number; body: string; cap: string; len?: number; label?: string}> = ({x, y, rot, body, cap, len = 360, label}) => (
  <div style={{position: 'absolute', left: x, top: y, width: len, height: 46, transform: `translate(-50%,-50%) rotate(${rot}deg)`, filter: 'drop-shadow(0 14px 8px rgba(0,0,0,.45))'}}>
    <div style={{position: 'absolute', left: 0, top: 10, width: 40, height: 26, background: '#cfcfcf', clipPath: 'polygon(0 50%,100% 0,100% 100%)'}} />
    <div style={{position: 'absolute', left: 36, right: 90, top: 0, bottom: 0, borderRadius: 10, background: `linear-gradient(180deg, #fff8 0, ${body} 30%, ${body} 70%, #0006 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: A, fontWeight: 800, fontSize: 18, color: '#fff9', letterSpacing: 2}}>{label}</div>
    <div style={{position: 'absolute', right: 0, width: 96, top: -3, bottom: -3, borderRadius: 14, background: `linear-gradient(180deg, #fff8 0, ${cap} 35%, #0007 100%)`}} />
  </div>
);

const Board: React.FC = () => (
  <AbsoluteFill style={{background: DARK}}>
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, #2c4436 0%, ${BOARD} 45%, ${DARK} 100%)`, opacity: .9}} />
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(255,255,255,.05) 1px, transparent 1px)', backgroundSize: '7px 7px'}} />
  </AbsoluteFill>
);

const Bench: React.FC<{top?: number}> = ({top = 560}) => (
  <div style={{position: 'absolute', left: 60, right: 60, top, height: 560, borderRadius: 16, background: 'repeating-linear-gradient(90deg, #8a5a2b 0 3px, #9b6834 3px 40px, #8f5f2e 40px 44px, #a06d38 44px 90px)', boxShadow: '0 30px 0 #5c3a1a, 0 60px 80px #000c', border: '6px solid #6b4220'}}>
    <div style={{position: 'absolute', left: 30, top: 40, fontFamily: K, fontSize: 40, color: '#5c3a1a', transform: 'rotate(-4deg)', opacity: .8}}>R ♥ ... 6-B</div>
  </div>
);

// S0 — the flick
const S0 = () => {
  const f = useCurrentFrame();
  const ax = interpolate(f, [22, 38], [250, 560], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const arot = interpolate(f, [22, 38], [-8, 14], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const t = Math.max(0, f - 36);
  const bx = 760 + t * 26, by = 800 - t * 14 + t * t * 1.4, brot = 6 + t * 24;
  const shake = f >= 36 && f < 46 ? Math.sin(f * 7) * 16 : 0;
  const finger = interpolate(f, [0, 20, 24, 34], [-200, 110, 150, -200], {extrapolateRight: 'clamp'});
  const boom = spring({frame: f - 36, fps: FPS, config: {damping: 8}});
  return <AbsoluteFill style={{transform: `translate(${shake}px, ${shake / 2}px)`}}>
    <div style={{position: 'absolute', top: 260, width: '100%', textAlign: 'center', fontFamily: K, fontSize: 64, color: CHALK}}>the last bench, 3:15 pm</div>
    <Bench />
    <Pen x={ax} y={820} rot={arot} body="#2c5fd6" cap="#1b3a8a" label="OFFICE STICK" />
    <Pen x={bx} y={by} rot={brot} body="#e04b3a" cap="#8c1d12" label="PERMANENT" />
    <div style={{position: 'absolute', left: finger, top: 760, fontSize: 130, transform: 'rotate(90deg)'}}>👆</div>
    {f >= 36 && f < 90 && <div style={{position: 'absolute', left: 560, top: 520, fontFamily: B, fontSize: 130, color: YEL, transform: `translate(-50%,0) scale(${boom}) rotate(-8deg)`, WebkitTextStroke: '5px #000'}}>THWACK!</div>}
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, 36) * 0.7}} />
  </AbsoluteFill>;
};

// S1 — logo + phone
const S1 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 9, stiffness: 140}});
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: 120}}>
    <div style={{fontFamily: K, fontWeight: 700, fontSize: 190, color: CHALK, transform: `scale(${s}) rotate(-3deg)`, textShadow: '0 0 30px #fff4'}}>PenFlick</div>
    <Pop delay={14}><div style={{transform: 'rotate(3deg)', marginTop: -10}}><Phone src="penflick_m.png" w={470} scroll={[0, 120]} dur={110} glow={`${YEL}44`} /></div></Pop>
  </AbsoluteFill>;
};

// S2 — modes
const S2 = () => {
  const f = useCurrentFrame();
  const code = 'PF-7K2Q'.slice(0, Math.max(0, Math.floor((f - 50) / 4)));
  return <Punch dur={sec(3.47)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 200, gap: 30}}>
    <Pop><div style={{width: 900, background: YEL, borderRadius: 30, padding: '36px 44px', color: DARK}}>
      <div style={{fontFamily: B, fontSize: 70}}>PLAY ONLINE</div><div style={{fontFamily: A, fontSize: 40}}>Quick match · ranked 🏆</div></div></Pop>
    <Pop delay={20}><div style={{width: 900, background: '#ffffff10', border: `3px solid ${YEL}66`, borderRadius: 30, padding: '36px 44px', color: CHALK}}>
      <div style={{fontFamily: B, fontSize: 60}}>PLAY A FRIEND</div>
      <div style={{marginTop: 18, fontFamily: B, fontSize: 64, color: YEL, letterSpacing: 8, background: '#0006', borderRadius: 16, padding: '10px 24px', display: 'inline-block', minWidth: 400}}>{code}<span style={{opacity: Math.floor(f / 8) % 2}}>_</span></div>
    </div></Pop>
  </AbsoluteFill></Punch>;
};

// S3 — story mode: chapter counter + won pens
const S3 = () => {
  const f = useCurrentFrame();
  const ch = Math.min(10, 1 + Math.floor(Math.max(0, f - 30) / 9));
  const pens = ['#e04b3a', '#2c5fd6', '#22a35a', '#ffb300', '#9b59d0', '#111', '#ff7aa8', '#18b7c9', '#c0c0c0', YEL];
  return <Punch dur={sec(5.25)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 200}}>
    <div style={{fontFamily: B, fontSize: 64, color: YEL}}>STORY MODE · 1 VS AI</div>
    <div style={{fontFamily: K, fontSize: 60, color: CHALK, marginTop: 10}}>new kid in Class 6-B 🎒</div>
    <div style={{fontFamily: B, fontSize: 200, color: CHALK, marginTop: 20, lineHeight: 1}}>{ch}<span style={{color: '#ffffff55'}}>/10</span></div>
    <div style={{position: 'relative', width: 900, height: 360, marginTop: 30}}>
      {pens.slice(0, ch).map((c, i) => <Pen key={i} x={450 + (i % 2 ? 1 : -1) * (40 + (i % 5) * 50)} y={40 + i * 30} rot={-25 + i * 6} body={c} cap="#0008" len={300} />)}
    </div>
  </AbsoluteFill></Punch>;
};

// S4 — pen locker stats
const S4 = () => {
  const f = useCurrentFrame();
  const stats: [string, number, string][] = [['WEIGHT', 0.9, '#e04b3a'], ['GRIP', 0.65, '#22a35a'], ['LENGTH', 0.75, '#2c5fd6']];
  return <Punch dur={sec(5.14)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 180}}>
    <div style={{fontFamily: B, fontSize: 80, color: CHALK}}>PEN LOCKER</div>
    <div style={{position: 'relative', width: 900, height: 200}}><Pen x={450} y={100} rot={Math.sin(f / 10) * 6} body="#e04b3a" cap="#8c1d12" len={560} label="PERMANENT" /></div>
    <div style={{width: 860, display: 'flex', flexDirection: 'column', gap: 34}}>
      {stats.map(([n, v, c], i) => {
        const w = interpolate(f, [15 + i * 12, 45 + i * 12], [0, v], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        return <div key={n}><div style={{fontFamily: B, fontSize: 42, color: CHALK}}>{n}</div>
          <div style={{height: 40, borderRadius: 20, background: '#ffffff18'}}><div style={{height: '100%', width: `${w * 100}%`, borderRadius: 20, background: c, boxShadow: `0 0 20px ${c}`}} /></div></div>;
      })}
    </div>
    <Pop delay={90}><div style={{fontFamily: K, fontSize: 60, color: YEL, marginTop: 40}}>collect them all ✨</div></Pop>
  </AbsoluteFill></Punch>;
};

// S5 — free on your phone CTA
const S5 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 9}});
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: 170}}>
    <div style={{fontFamily: B, fontSize: 210, color: YEL, transform: `scale(${s}) rotate(-4deg)`, WebkitTextStroke: '6px #000'}}>FREE</div>
    <Pop delay={10}><div style={{transform: 'scale(.8)', marginTop: -30}}><Phone src="penflick_m.png" w={420} scroll={[180, 0]} dur={100} glow={`${YEL}55`} /></div></Pop>
    <Pop delay={30} style={{position: 'absolute', top: 1180}}><div style={{fontFamily: A, fontWeight: 900, fontSize: 52, background: YEL, color: DARK, padding: '20px 40px', borderRadius: 24}}>penflick.theitguys.online</div></Pop>
  </AbsoluteFill>;
};

// S6 — tag a friend
const S6 = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: 300}}>
    <Pop><div style={{fontFamily: B, fontSize: 260, color: YEL, transform: `rotate(${Math.sin(f / 5) * 5}deg)`}}>@</div></Pop>
    <Pop delay={8}><div style={{fontFamily: K, fontWeight: 700, fontSize: 96, color: CHALK, textAlign: 'center', lineHeight: 1.1}}>tag your<br />bench rival 👇</div></Pop>
  </AbsoluteFill>;
};

export const Reel3: React.FC = () => {
  const scenes: [React.FC, number, number][] = [[S0, 0, 4.6], [S1, 4.6, 8.81], [S2, 8.81, 12.28], [S3, 12.28, 17.53], [S4, 17.53, 22.67], [S5, 22.67, 27.43], [S6, 27.43, 30.2]];
  return <AbsoluteFill>
    <Board />
    {scenes.map(([C, a, b], i) => <Sequence key={i} from={sec(a)} durationInFrames={sec(b) - sec(a)}><C /></Sequence>)}
    <Captions lines={L} accent={YEL} font={A} top={1400} />
    <Progress color={YEL} total={R3_FRAMES} />
    <Audio src={staticFile('vo3.mp3')} />
  </AbsoluteFill>;
};
