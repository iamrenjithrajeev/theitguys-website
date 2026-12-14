import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, spring, Img} from 'remotion';
import {Captions, Progress, Phone, Punch, Pop, Typer, flash, sec, FPS, Line} from './shared';

import {F} from './fonts';
const {M, G, A} = F;
const GREEN = '#00e676', CYAN = '#00b0ff', AMBER = '#ffb300', BG = '#030508';

const L: Line[] = [
  {start: 0, end: 4.75, text: 'You studied computer science… then life sent you somewhere else.'},
  {start: 4.75, end: 7.92, text: 'But IT never stopped running in the background.'},
  {start: 7.92, end: 15.39, text: 'Seven years of side jobs across the UAE. Networks, CCTV, websites. One client at a time.'},
  {start: 15.39, end: 19.1, text: 'So we stopped waiting. This is The IT Guys.'},
  {start: 19.1, end: 24.0, text: 'Networking. Security cameras. Smart homes. Websites and apps.'},
  {start: 24.0, end: 27.48, text: "And now we're building our own products, in public."},
  {start: 27.48, end: 30.48, text: 'Follow along. Day one starts now.'},
];
export const R1_FRAMES = sec(31);

const Grid: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: BG}}>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${GREEN}14 1px, transparent 1px), linear-gradient(90deg, ${GREEN}14 1px, transparent 1px)`, backgroundSize: '60px 60px', backgroundPosition: `0 ${f * 1.5}px`}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, transparent 30%, #000 85%)'}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 2px, transparent 2px 4px)'}} />
  </AbsoluteFill>;
};

const Term: React.FC<{children: React.ReactNode; title?: string; w?: number}> = ({children, title = 'theITguys@mainframe:~$', w = 900}) => (
  <div style={{width: w, background: '#0a0f14ee', border: `2px solid ${GREEN}55`, borderRadius: 24, boxShadow: `0 0 80px ${GREEN}33`, overflow: 'hidden'}}>
    <div style={{display: 'flex', gap: 12, padding: '20px 26px', borderBottom: `1px solid ${GREEN}33`, alignItems: 'center'}}>
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 20, height: 20, borderRadius: 10, background: c}} />)}
      <span style={{fontFamily: M, color: '#5a6375', fontSize: 26, marginLeft: 16}}>{title}</span>
    </div>
    <div style={{padding: '30px 36px', fontFamily: M, fontSize: 40, lineHeight: 1.6, color: '#e0e6f1'}}>{children}</div>
  </div>
);

// S0 — the CS grad, redirected
const S0 = () => {
  const f = useCurrentFrame();
  const glitch = f > 75 && f < 95 ? Math.sin(f * 3) * 14 : 0;
  return <Punch dur={sec(4.75)}><AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 380}}>
    <div style={{transform: `translateX(${glitch}px)`}}>
      <Term>
        <div><span style={{color: GREEN}}>$</span> <Typer text="whoami" cps={14} caret={GREEN} /></div>
        {f > 22 && <div style={{color: CYAN}}>&gt; BSc Computer Science 🎓</div>}
        {f > 45 && <div><span style={{color: GREEN}}>$</span> <Typer text="./follow_dream.sh" start={45} cps={20} caret={GREEN} /></div>}
        {f > 85 && <div style={{color: '#ff5f57'}}>&gt; ERROR: life.exe redirected ⚠</div>}
      </Term>
    </div>
  </AbsoluteFill></Punch>;
};

// S1 — background process
const S1 = () => {
  const f = useCurrentFrame();
  const pulse = 0.5 + 0.5 * Math.sin(f / 4);
  return <Punch dur={sec(3.17)}><AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 380}}>
    <Term title="htop — background processes">
      {[['day_job.exe', '92%', '#5a6375'], ['bills.sh', '87%', '#5a6375'], ['IT_dream.sh', 'RUNNING', GREEN]].map(([n, c, col], i) => (
        <Pop key={n as string} delay={i * 8} y={30}><div style={{display: 'flex', justifyContent: 'space-between', color: col as string, fontWeight: i === 2 ? 800 : 400}}>
          <span>{i === 2 && <span style={{opacity: pulse}}>● </span>}{n}</span><span>{c}</span></div></Pop>))}
    </Term>
  </AbsoluteFill></Punch>;
};

// S2 — 7+ years counter + job chips
const S2 = () => {
  const f = useCurrentFrame();
  const n = Math.min(7, Math.floor(interpolate(f, [5, 60], [0, 7.99], {extrapolateRight: 'clamp'})));
  const chips = [['Networks', '🌐', CYAN], ['CCTV', '📹', AMBER], ['Websites', '💻', GREEN]];
  return <Punch dur={sec(7.47)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 230}}>
    <div style={{fontFamily: G, fontWeight: 700, fontSize: 380, lineHeight: 1, color: GREEN, textShadow: `0 0 60px ${GREEN}88`}}>{n}{f > 60 ? '+' : ''}</div>
    <div style={{fontFamily: M, fontSize: 56, color: '#e0e6f1', letterSpacing: 8}}>YEARS · ACROSS UAE 🇦🇪</div>
    <div style={{display: 'flex', gap: 24, marginTop: 70}}>
      {chips.map(([t, e, c], i) => <Pop key={t} delay={75 + i * 22}><div style={{fontFamily: M, fontSize: 44, padding: '20px 30px', borderRadius: 18, border: `3px solid ${c}`, color: c as string, background: `${c}18`}}>{e} {t}</div></Pop>)}
    </div>
    <Pop delay={150}><div style={{fontFamily: M, fontSize: 36, color: '#5a6375', marginTop: 40}}>// one client at a time</div></Pop>
  </AbsoluteFill></Punch>;
};

// S3 — logo reveal
const S3 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f - 40, fps: FPS, config: {damping: 9, stiffness: 120}});
  return <AbsoluteFill>
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 400}}>
      {f < 40 ? <div style={{fontFamily: M, fontSize: 64, color: AMBER}}><Typer text="$ ./launch.sh" cps={18} caret={AMBER} /></div> :
        <div style={{transform: `scale(${0.3 + 0.7 * s})`, textAlign: 'center'}}>
          <div style={{fontFamily: G, fontWeight: 700, fontSize: 200, lineHeight: 0.95, color: '#fff', letterSpacing: -6}}>the<span style={{color: GREEN, textShadow: `0 0 50px ${GREEN}`}}>IT</span>guys</div>
          <div style={{fontFamily: M, fontSize: 40, color: GREEN, marginTop: 24}}>[✓] theitguys.online — LIVE 🚀</div>
        </div>}
    </AbsoluteFill>
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, 40)}} />
  </AbsoluteFill>;
};

// S4 — services, fast cuts + phone
const S4 = () => {
  const f = useCurrentFrame();
  const items = [['Networking', '🌐', CYAN], ['Security Cameras', '📹', AMBER], ['Smart Homes', '🏠', GREEN], ['Websites & Apps', '⚡', '#c792ea']];
  const i = Math.min(3, Math.floor(f / 37));
  const [t, e, c] = items[i];
  const local = f - i * 37;
  const s = spring({frame: local, fps: FPS, config: {damping: 12, stiffness: 200}});
  return <Punch dur={sec(4.9)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 150}}>
    <div style={{transform: `scale(${0.7 + 0.3 * s}) rotate(${(1 - s) * -6}deg)`, textAlign: 'center'}}>
      <div style={{fontSize: 140}}>{e}</div>
      <div style={{fontFamily: G, fontWeight: 700, fontSize: 92, color: c as string, textShadow: `0 0 40px ${c}88`}}>{t}</div>
    </div>
    <div style={{marginTop: 40, transform: 'scale(.82)'}}><Phone src={['itguys_1.png', 'itguys_hero.png', 'itguys_2.png', 'itguys_3.png'][i]} scroll={[0, 120]} dur={37} w={430} glow={`${c}55`} /></div>
  </AbsoluteFill></Punch>;
};

// S5 — building in public: product tiles
const S5 = () => {
  const tiles = [
    {n: 'And Then…', d: 'your life, in chapters', bg: 'linear-gradient(135deg,#6b1023,#3d0814)', c: '#f0bf5a', img: 'story_hero.png'},
    {n: 'PenFlick', d: 'pen fight on the bench', bg: 'linear-gradient(135deg,#23362b,#17130f)', c: '#ffd23f', img: 'penflick_m.png'},
  ];
  return <Punch dur={sec(3.48)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 170}}>
    <Pop><div style={{fontFamily: M, fontSize: 46, color: GREEN, marginBottom: 40}}>$ git log --products</div></Pop>
    <div style={{display: 'flex', gap: 36}}>
      {tiles.map((t, i) => <Pop key={t.n} delay={8 + i * 10}><div style={{width: 440, height: 660, borderRadius: 40, background: t.bg, overflow: 'hidden', border: `3px solid ${t.c}66`, boxShadow: `0 30px 80px ${t.c}33`}}>
        <Img src={staticFile(t.img)} style={{width: '100%', height: 470, objectFit: 'cover', objectPosition: 'top'}} />
        <div style={{padding: 28}}><div style={{fontFamily: G, fontWeight: 700, fontSize: 56, color: t.c}}>{t.n}</div><div style={{fontFamily: M, fontSize: 28, color: '#e0e6f1'}}>{t.d}</div></div>
      </div></Pop>)}
    </div>
    <Pop delay={34}><div style={{fontFamily: M, fontSize: 40, color: AMBER, marginTop: 36}}>+ more shipping soon…</div></Pop>
  </AbsoluteFill></Punch>;
};

// S6 — Day 01 CTA
const S6 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 10}});
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: 260}}>
    <div style={{fontFamily: M, fontSize: 50, color: '#5a6375'}}>build_log.txt</div>
    <div style={{fontFamily: G, fontWeight: 700, fontSize: 300, color: GREEN, lineHeight: 1, transform: `scale(${s})`, textShadow: `0 0 70px ${GREEN}`}}>DAY 01</div>
    <Pop delay={18}><div style={{marginTop: 50, fontFamily: G, fontWeight: 700, fontSize: 52, color: '#000', background: GREEN, padding: '22px 60px', borderRadius: 100}}>+ Follow @theitguys</div></Pop>
    <Pop delay={28}><div style={{fontFamily: M, fontSize: 40, color: '#e0e6f1', marginTop: 30}}>theitguys.online</div></Pop>
  </AbsoluteFill>;
};

export const Reel1: React.FC = () => {
  const scenes: [React.FC, number, number][] = [[S0, 0, 4.75], [S1, 4.75, 7.92], [S2, 7.92, 15.39], [S3, 15.39, 19.1], [S4, 19.1, 24.0], [S5, 24.0, 27.48], [S6, 27.48, 31]];
  return <AbsoluteFill>
    <Grid />
    {scenes.map(([C, a, b], i) => <Sequence key={i} from={sec(a)} durationInFrames={sec(b) - sec(a)}><C /></Sequence>)}
    <Captions lines={L} accent={GREEN} font={A} top={1390} />
    <Progress color={GREEN} total={R1_FRAMES} />
    <Audio src={staticFile('vo1.mp3')} />
  </AbsoluteFill>;
};
