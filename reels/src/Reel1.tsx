import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {Captions, Progress, Punch, Pop, Typer, flash, sec, FPS, Line} from './shared';
import {F} from './fonts';

const {M, G, A, CV} = F;
const GREEN = '#00e676', CYAN = '#00b0ff', AMBER = '#ffb300', RED = '#ff4d4d', BG = '#030508';
export const HANDLE = '@theitguys.online';

// Caption text = what shows on screen; timings come from the voiceover lines.
const L: Line[] = [
  {start: 0, end: 5.64, text: 'I came to the UAE with a computer science degree… and a dream I kept to myself.'},
  {start: 5.64, end: 9.69, text: 'From day one, I worked with people from every corner of the world.'},
  {start: 9.69, end: 13.82, text: "Nobody called me a network engineer. Most didn't even know my name."},
  {start: 13.82, end: 17.45, text: 'But the moment a system crashed, I heard the same line…'},
  {start: 17.45, end: 19.33, text: 'Call the IT guy!'},
  {start: 19.33, end: 23.77, text: 'Every office. Every nationality. Every single day.'},
  {start: 23.77, end: 29.49, text: "So I made myself a promise. If I ever start something of my own… that's the name."},
  {start: 29.49, end: 31.22, text: 'The IT Guys.'},
  {start: 31.22, end: 35.58, text: "Honestly? It's still a dream. I haven't even registered it yet."},
  {start: 35.58, end: 41.69, text: "So stick around, and find out with me if this dream comes true… and what I'm doing about it."},
  {start: 41.69, end: 46.37, text: "It's not really day one. But from today… we start again."},
  {start: 46.37, end: 47.36, text: 'Day one.'},
];
export const R1_FRAMES = sec(50);

const Grid: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: BG}}>
    <AbsoluteFill style={{backgroundImage: `linear-gradient(${GREEN}12 1px, transparent 1px), linear-gradient(90deg, ${GREEN}12 1px, transparent 1px)`, backgroundSize: '60px 60px', backgroundPosition: `0 ${f * 1.5}px`}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, transparent 30%, #000 85%)'}} />
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 2px, transparent 2px 4px)'}} />
  </AbsoluteFill>;
};

// 1 — Kerala to Dubai: take off among the palms, pan across, land by the skyline
const Arrive = () => {
  const f = useCurrentFrame();
  const pan = interpolate(f, [55, 120], [0, -1080], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const px = interpolate(f, [8, 55, 120, 165], [180, 560, 560, 760], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const py = interpolate(f, [8, 50, 120, 165], [1150, 760, 760, 1120], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const prot = interpolate(f, [8, 30, 50, 120, 140, 165], [0, -22, -8, -8, 14, 4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const towers = [[60, 260], [150, 380], [240, 300], [330, 520], [420, 340], [500, 820], [580, 420], [670, 300], [760, 460], [850, 280], [940, 360]];
  const palms = [[40, 1.3], [210, 1], [380, 1.5], [600, 1.1], [800, 1.4], [960, 1]];
  return <Punch dur={sec(5.64)} from={1.05}><AbsoluteFill>
    <div style={{position: 'absolute', top: 0, left: 0, width: 2160, height: 1920, transform: `translateX(${pan}px)`}}>
      {/* Kerala */}
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, background: 'linear-gradient(180deg, #0b1d17 0%, #1f4d2e 55%, #ff9a3c33 62%, transparent 70%)'}} />
      <div style={{position: 'absolute', left: 0, top: 1240, width: 1080, height: 60, background: 'linear-gradient(90deg,#1b6f8a,#2a9bb5,#1b6f8a)', opacity: .8}} />
      {palms.map(([x, k], i) => <div key={i} style={{position: 'absolute', left: x, top: 1245 - 230 * k, fontSize: 230 * k, lineHeight: 1}}>🌴</div>)}
      <div style={{position: 'absolute', left: 0, width: 1080, textAlign: 'center', top: 540, fontFamily: CV, fontSize: 64, color: '#9be3b0'}}>Kerala, God's own country 🌿</div>
      {/* Dubai */}
      <div style={{position: 'absolute', left: 1080, top: 0, width: 1080, height: 1920, background: `linear-gradient(180deg, transparent 20%, ${AMBER}22 60%, transparent 75%)`}} />
      <div style={{position: 'absolute', left: 1080, width: 1080, top: 1240, height: 2, background: `${AMBER}66`}} />
      {towers.map(([x, h], i) => <div key={i} style={{position: 'absolute', left: 1080 + x, top: 1240 - h, width: i === 5 ? 50 : 80, height: h, background: '#0b1118', border: `2px solid ${AMBER}55`, borderBottom: 'none', clipPath: i === 5 ? 'polygon(40% 0,60% 0,100% 100%,0 100%)' : 'none', backgroundImage: `repeating-linear-gradient(0deg, transparent 0 22px, ${AMBER}33 22px 26px)`}} />)}
      <div style={{position: 'absolute', left: 1080, width: 1080, textAlign: 'center', top: 540, fontFamily: CV, fontSize: 64, color: AMBER}}>Dubai ✨</div>
    </div>
    <div style={{position: 'absolute', left: px, top: py, fontSize: 130, transform: `translate(-50%,-50%) rotate(${prot}deg)`}}>✈️</div>
    <Pop delay={12} style={{position: 'absolute', left: 120, top: 170}}>
      <div style={{width: 840, background: '#f4efe4', borderRadius: 28, padding: '28px 40px', fontFamily: M, color: '#111', boxShadow: '0 30px 80px #000a', transform: 'rotate(-3deg)'}}>
        <div style={{fontSize: 26, letterSpacing: 6, color: '#777'}}>BOARDING PASS · ONE WAY</div>
        <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', fontFamily: G, fontWeight: 700}}>
          <div><div style={{fontSize: 28, color: '#777'}}>KOCHI</div><div style={{fontSize: 100, lineHeight: 1}}>COK</div></div>
          <span style={{fontSize: 60, paddingBottom: 14}}>✈</span>
          <div style={{textAlign: 'right'}}><div style={{fontSize: 28, color: '#777'}}>DUBAI</div><div style={{fontSize: 100, lineHeight: 1, color: '#0a7d4a'}}>DXB</div></div>
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 28, borderTop: '3px dashed #bbb', paddingTop: 14, marginTop: 14}}><span>BAGGAGE: 🎓 CS degree</span><span>+ 1 dream 🤫</span></div>
      </div>
    </Pop>
  </AbsoluteFill></Punch>;
};

// 2 — every corner of the world
const World = () => {
  const words = [['Hello', CYAN], ['مرحبا', GREEN], ['Namaste', AMBER], ['Kumusta', '#c792ea'], ['Salaam', GREEN], ['Hola', RED], ['Ni hao', CYAN], ['Namaskaram', AMBER], ['Habari', '#c792ea'], ['Bonjour', CYAN]];
  const pos = [[90, 260], [600, 220], [300, 420], [700, 470], [80, 620], [520, 700], [160, 880], [520, 930], [760, 1100], [200, 1110]];
  return <Punch dur={sec(4.05)}><AbsoluteFill>
    <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontSize: 260, opacity: .25}}>🌍</div>
    {words.map(([w, c], i) => <Pop key={w} delay={i * 6} style={{position: 'absolute', left: pos[i][0], top: pos[i][1]}}>
      <div style={{fontFamily: G, fontWeight: 700, fontSize: 64, color: c, background: `${c}18`, border: `3px solid ${c}`, padding: '14px 32px', borderRadius: '36px 36px 36px 6px'}}>{w}</div>
    </Pop>)}
  </AbsoluteFill></Punch>;
};

// 3 — the badge nobody reads
const Badge = () => {
  const f = useCurrentFrame();
  const strike1 = interpolate(f, [25, 40], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const strike2 = interpolate(f, [70, 85], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const Row: React.FC<{label: string; value: string; s: number}> = ({label, value, s}) => <div style={{marginTop: 30}}>
    <div style={{fontFamily: M, fontSize: 28, color: '#888', letterSpacing: 4}}>{label}</div>
    <div style={{position: 'relative', display: 'inline-block', fontFamily: G, fontWeight: 700, fontSize: 70, color: '#111'}}>{value}
      <div style={{position: 'absolute', left: -10, top: '52%', height: 12, width: `calc(${s}% + 20px)`, background: RED, borderRadius: 6, transform: 'rotate(-3deg)'}} /></div>
  </div>;
  return <Punch dur={sec(4.13)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 200}}>
    <div style={{width: 40, height: 140, background: `linear-gradient(${CYAN}, #0a5)`, borderRadius: 8}} />
    <div style={{width: 780, background: '#fff', borderRadius: 40, padding: '50px 60px', boxShadow: `0 40px 100px #000, 0 0 0 8px ${CYAN}55`, transform: `rotate(${Math.sin(f / 15) * 2}deg)`}}>
      <div style={{display: 'flex', gap: 30, alignItems: 'center'}}>
        <div style={{width: 170, height: 170, borderRadius: 24, background: '#dde3ea', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 110}}>🧑🏽‍💻</div>
        <div style={{fontFamily: M, fontSize: 34, color: '#0a7d4a', fontWeight: 700}}>STAFF<br />ID CARD</div>
      </div>
      <Row label="ROLE" value="Network Engineer" s={strike1} />
      <Row label="NAME" value="(nobody asked)" s={strike2} />
    </div>
  </AbsoluteFill></Punch>;
};

// 4 — systems crash
const Crash = () => {
  const f = useCurrentFrame();
  const errs = [['⚠ No Internet', 120, 260], ['🖨 Printer offline', 420, 430], ['✖ System error 0x0BAD', 60, 600], ['📶 Wi-Fi: disconnected', 360, 780], ['🔒 Password expired', 100, 960], ['⏳ Not responding…', 460, 1110]];
  const shake = f > 60 ? Math.sin(f * 5) * 8 : 0;
  return <Punch dur={sec(3.63)}><AbsoluteFill style={{transform: `translate(${shake}px,0)`}}>
    {errs.map(([t, x, y], i) => <Pop key={i} delay={i * 9} style={{position: 'absolute', left: x as number, top: y as number}}>
      <div style={{width: 600, background: '#1b1f27', border: `2px solid ${RED}`, borderRadius: 16, overflow: 'hidden', boxShadow: '0 20px 60px #000'}}>
        <div style={{background: RED, color: '#fff', fontFamily: M, fontSize: 24, padding: '6px 16px'}}>ERROR ✕</div>
        <div style={{fontFamily: M, fontSize: 38, color: '#fff', padding: '18px 22px'}}>{t}</div>
      </div>
    </Pop>)}
  </AbsoluteFill></Punch>;
};

// 5 — CALL THE IT GUY!
const Call = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 7, stiffness: 260}});
  const shake = f < 18 ? Math.sin(f * 6) * 20 : 0;
  return <AbsoluteFill style={{transform: `translate(${shake}px, ${shake / 2}px)`}}>
    <AbsoluteFill style={{background: `radial-gradient(circle, ${RED}55, transparent 60%)`}} />
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 420}}>
      <div style={{fontSize: 170, transform: `rotate(${Math.sin(f / 2) * 12}deg)`}}>📞</div>
      <div style={{fontFamily: G, fontWeight: 700, fontSize: 150, lineHeight: 0.95, textAlign: 'center', color: '#fff', transform: `scale(${0.4 + 0.6 * s}) rotate(-4deg)`, textShadow: `0 0 40px ${RED}, 0 8px 0 #000`}}>
        CALL THE<br /><span style={{color: GREEN}}>IT GUY!</span></div>
    </AbsoluteFill>
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, 0)}} />
  </AbsoluteFill>;
};

// 6 — everyone says it, every day
const Everyone = () => {
  const f = useCurrentFrame();
  const lines = [['Call the IT guy!', GREEN], ['IT guy evide?', AMBER], ['IT wale ko bulao!', CYAN], ['Call IT, habibi!', '#c792ea'], ['Tawagin ang IT guy!', GREEN], ["Where's the IT guy??", RED], ['Call the IT guy…', AMBER]];
  const day = 1 + Math.floor(Math.pow(Math.max(0, f) / 133, 2) * 2400);
  return <Punch dur={sec(4.44)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 170}}>
    <div style={{fontFamily: M, fontSize: 44, color: '#5a6375'}}>day <span style={{color: '#fff', fontSize: 64}}>{day.toLocaleString('en-US')}</span></div>
    <div style={{display: 'flex', flexDirection: 'column', gap: 18, marginTop: 30, width: 900}}>
      {lines.map(([t, c], i) => <Pop key={i} delay={i * 7} style={{alignSelf: i % 2 ? 'flex-end' : 'flex-start'}}>
        <div style={{fontFamily: G, fontWeight: 700, fontSize: 54, color: '#000', background: c, padding: '16px 32px', borderRadius: i % 2 ? '34px 34px 6px 34px' : '34px 34px 34px 6px'}}>{t}</div>
      </Pop>)}
    </div>
  </AbsoluteFill></Punch>;
};

// 7 — the promise, in a notebook
const Vow = () => {
  const f = useCurrentFrame();
  return <Punch dur={sec(5.72)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 220}}>
    <div style={{width: 860, height: 900, background: '#f6f1e2', borderRadius: 18, boxShadow: '0 40px 100px #000', padding: '70px 70px 0 120px', position: 'relative', backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 78px, #9cc3e6 78px 80px)', transform: 'rotate(2deg)'}}>
      <div style={{position: 'absolute', left: 90, top: 0, bottom: 0, width: 3, background: '#e88'}} />
      <div style={{fontFamily: CV, fontSize: 76, lineHeight: '80px', color: '#1c2a4a'}}>
        <Typer text="Note to self:" cps={16} caret="#1c2a4a" /><br />
        {f > 40 && <><Typer text="If I ever start something of my own…" start={40} cps={18} caret="#1c2a4a" /><br /></>}
        {f > 115 && <>name = <span style={{display: 'inline-block', width: 360, borderBottom: '5px solid #1c2a4a'}} /></>}
      </div>
    </div>
  </AbsoluteFill></Punch>;
};

// 8 — the name
const Name = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 9, stiffness: 120}});
  return <AbsoluteFill>
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 420}}>
      <div style={{transform: `scale(${0.3 + 0.7 * s})`, textAlign: 'center'}}>
        <div style={{fontFamily: G, fontWeight: 700, fontSize: 210, lineHeight: 0.95, color: '#fff', letterSpacing: -6}}>the<span style={{color: GREEN, textShadow: `0 0 50px ${GREEN}`}}>IT</span>guys</div>
      </div>
    </AbsoluteFill>
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, 0)}} />
  </AbsoluteFill>;
};

// 9 — not registered (yet)
const NotYet = () => {
  const f = useCurrentFrame();
  const stamp = spring({frame: f - 45, fps: FPS, config: {damping: 9, stiffness: 200}});
  return <Punch dur={sec(4.36)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 230}}>
    <div style={{width: 840, background: '#0d141b', border: `2px solid #2a3542`, borderRadius: 28, padding: 50, fontFamily: M, color: '#e0e6f1', position: 'relative'}}>
      <div style={{fontSize: 30, color: '#5a6375', letterSpacing: 4}}>COMPANY REGISTRATION</div>
      <div style={{fontSize: 54, marginTop: 24}}>Name: <span style={{color: GREEN}}>The IT Guys</span></div>
      <div style={{fontSize: 54, marginTop: 12}}>License: <span style={{color: '#5a6375'}}>————</span></div>
      <div style={{fontSize: 54, marginTop: 12}}>Status: <span style={{color: AMBER}}>dream</span></div>
      {f > 45 && <div style={{position: 'absolute', right: 40, bottom: -50, fontFamily: G, fontWeight: 700, fontSize: 84, color: RED, border: `8px solid ${RED}`, borderRadius: 16, padding: '6px 26px', transform: `rotate(-14deg) scale(${2 - stamp})`, opacity: Math.min(1, stamp * 1.4)}}>NOT YET</div>}
    </div>
  </AbsoluteFill></Punch>;
};

// 10 — will it come true?
const Loading = () => {
  const f = useCurrentFrame();
  const p = interpolate(f, [10, 170], [0, 7], {extrapolateRight: 'clamp'});
  return <Punch dur={sec(6.11)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 260}}>
    <div style={{fontFamily: M, fontSize: 56, color: '#e0e6f1'}}>$ ./dream.exe</div>
    <div style={{width: 860, height: 70, border: `4px solid ${GREEN}`, borderRadius: 16, marginTop: 40, padding: 8}}>
      <div style={{height: '100%', width: `${Math.max(2, p)}%`, background: GREEN, borderRadius: 8, boxShadow: `0 0 30px ${GREEN}`}} />
    </div>
    <div style={{fontFamily: M, fontSize: 44, color: GREEN, marginTop: 24}}>{p.toFixed(1)}% · loading…</div>
    <Pop delay={80}><div style={{fontFamily: G, fontWeight: 700, fontSize: 80, color: '#fff', marginTop: 90, textAlign: 'center'}}>will it come true? 🤔</div></Pop>
  </AbsoluteFill></Punch>;
};

// 11 — rewind the counter
const Rewind = () => {
  const f = useCurrentFrame();
  const n = Math.max(1, Math.round(interpolate(f, [20, 125], [2400, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)})));
  return <Punch dur={sec(4.68)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 330}}>
    <div style={{fontFamily: M, fontSize: 50, color: '#5a6375'}}>{f < 20 ? 'day ???' : '⏪ rewinding…'}</div>
    <div style={{fontFamily: G, fontWeight: 700, fontSize: 260, color: f < 20 ? '#5a6375' : '#fff', lineHeight: 1, marginTop: 20, filter: f > 20 && f < 125 ? 'blur(2px)' : 'none'}}>{f < 20 ? '????' : n.toLocaleString('en-US')}</div>
  </AbsoluteFill></Punch>;
};

// 12 — DAY 1
const Day1 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 8}});
  return <AbsoluteFill>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 300}}>
      <div style={{fontFamily: G, fontWeight: 700, fontSize: 360, color: GREEN, lineHeight: 1, transform: `scale(${s})`, textShadow: `0 0 80px ${GREEN}`}}>DAY 1</div>
      <Pop delay={20}><div style={{marginTop: 50, fontFamily: G, fontWeight: 700, fontSize: 50, color: '#000', background: GREEN, padding: '20px 54px', borderRadius: 100}}>follow the journey</div></Pop>
      <Pop delay={30}><div style={{fontFamily: M, fontSize: 44, color: '#e0e6f1', marginTop: 30}}>{HANDLE}</div></Pop>
    </AbsoluteFill>
    <AbsoluteFill style={{background: GREEN, opacity: flash(f, 0) * 0.6}} />
  </AbsoluteFill>;
};

export const Reel1: React.FC = () => {
  const cuts = [0, 5.64, 9.69, 13.82, 17.45, 19.33, 23.77, 29.49, 31.22, 35.58, 41.69, 46.37, 50];
  const scenes: React.FC[] = [Arrive, World, Badge, Crash, Call, Everyone, Vow, Name, NotYet, Loading, Rewind, Day1];
  return <AbsoluteFill>
    <Grid />
    {scenes.map((C, i) => <Sequence key={i} from={sec(cuts[i])} durationInFrames={sec(cuts[i + 1]) - sec(cuts[i])}><C /></Sequence>)}
    <Captions lines={L} accent={GREEN} font={A} top={1400} />
    <Progress color={GREEN} total={R1_FRAMES} />
    <Audio src={staticFile('vo1.mp3')} />
  </AbsoluteFill>;
};
