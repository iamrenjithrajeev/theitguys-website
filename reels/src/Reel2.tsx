import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, spring} from 'remotion';
import {Captions, Progress, Phone, Punch, Pop, Typer, flash, sec, FPS, Line} from './shared';

import {F} from './fonts';
const {AB, A, CV, ML} = F;
const RED = '#6b1023', GOLD = '#f0bf5a', PAPER = '#fbeedd', LIVE = '#33d6c2';

const L: Line[] = [
  {start: 0, end: 4.68, text: 'What if your life was a story… and your friends wrote the next chapter?'},
  {start: 4.68, end: 8.8, text: 'Meet And Then. Your life, one chapter at a time.'},
  {start: 8.8, end: 12.12, text: 'Speak it or type it, in English or Malayalam.'},
  {start: 12.12, end: 16.64, text: 'Amma, Achan, that one teacher. They all become characters.'},
  {start: 16.64, end: 20.61, text: 'Friends add their side of what happened, and imagine how it ends.'},
  {start: 20.61, end: 23.85, text: 'Read it like a film. Listen like a podcast.'},
  {start: 23.85, end: 27.98, text: 'Start your story at story.theitguys.online'},
];
export const R2_FRAMES = sec(28.6);

const Stage: React.FC = () => {
  const f = useCurrentFrame();
  const sway = Math.sin(f / 40) * 6;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 110%, #a3203a 0%, #6b1023 45%, #3d0814 100%)'}}>
    <AbsoluteFill style={{background: `radial-gradient(circle at ${50 + sway}% 30%, rgba(255,230,170,.28), transparent 45%)`}} />
    {[0, 1].map((side) => <div key={side} style={{position: 'absolute', top: 0, bottom: 0, [side ? 'right' : 'left']: 0, width: 120, background: 'repeating-linear-gradient(90deg,#4a0a18 0 18px,#7d1629 18px 34px)', opacity: .8, borderRadius: side ? '0 0 0 60%' : '0 0 60% 0', transform: `skewX(${side ? -sway / 4 : sway / 4}deg)`}} />)}
    {Array.from({length: 26}).map((_, i) => {
      const x = (i * 137) % 1080, y = ((i * 251 + f * (0.6 + (i % 4) * 0.3)) % 2000) - 40;
      return <div key={i} style={{position: 'absolute', left: x, top: 1920 - y, width: 6 + (i % 3) * 3, height: 6 + (i % 3) * 3, borderRadius: 10, background: GOLD, opacity: 0.35}} />;
    })}
  </AbsoluteFill>;
};

// S0 — the hook: a book whose page turns
const S0 = () => {
  const f = useCurrentFrame();
  const turn = interpolate(f, [70, 110], [0, -180], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <Punch dur={sec(4.68)} from={1.1}><AbsoluteFill style={{alignItems: 'center', paddingTop: 260}}>
    <div style={{fontFamily: CV, fontSize: 70, color: GOLD}}>Chapter 1…</div>
    <div style={{perspective: 2000, marginTop: 30, position: 'relative', width: 840, height: 640}}>
      <div style={{position: 'absolute', inset: 0, background: PAPER, borderRadius: 20, boxShadow: '0 40px 100px #0008', padding: 60, fontFamily: AB, fontSize: 64, color: '#1b1215', lineHeight: 1.15}}>
        {f > 100 && <Typer text="…and then?" start={100} cps={14} caret={RED} />}
      </div>
      <div style={{position: 'absolute', top: 0, right: 0, width: 420, height: 640, background: '#fffdfb', borderRadius: '0 20px 20px 0', transformOrigin: 'left center', transform: `rotateY(${turn}deg)`, backfaceVisibility: 'hidden', padding: 40, fontFamily: AB, fontSize: 48, color: '#1b1215', borderLeft: '2px solid #e6d9d3'}}>
        Your<br />life<br />is a<br /><span style={{color: RED}}>story.</span>
      </div>
      <div style={{position: 'absolute', top: 0, left: 0, width: 420, height: 640, padding: 40, fontFamily: CV, fontSize: 56, color: '#6d5d61'}}>{f < 80 ? 'Once upon a time in Kerala…' : ''}</div>
    </div>
  </AbsoluteFill></Punch>;
};

// S1 — title reveal + phone
const S1 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 10, stiffness: 120}});
  return <AbsoluteFill>
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 110}}>
      <div style={{fontFamily: AB, fontSize: 170, color: PAPER, transform: `scale(${s})`, textShadow: '0 10px 40px #000a'}}>And Then<span style={{color: GOLD}}>…</span></div>
      <Pop delay={20}><div style={{transform: 'rotate(-3deg)', marginTop: 10}}><Phone src="story_hero.png" w={500} scroll={[0, 160]} dur={110} glow="#000c" /></div></Pop>
    </AbsoluteFill>
    <AbsoluteFill style={{background: GOLD, opacity: flash(f, 0) * 0.6}} />
  </AbsoluteFill>;
};

// S2 — English / Malayalam toggle + mic
const S2 = () => {
  const f = useCurrentFrame();
  const ml = Math.floor(f / 30) % 2 === 1;
  return <Punch dur={sec(3.32)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 260}}>
    <div style={{width: 300, height: 300, borderRadius: 150, background: `${LIVE}22`, border: `6px solid ${LIVE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150, boxShadow: `0 0 ${60 + Math.sin(f / 3) * 30}px ${LIVE}`}}>🎙️</div>
    <div style={{display: 'flex', gap: 8, alignItems: 'center', height: 120, marginTop: 30}}>
      {Array.from({length: 24}).map((_, i) => <div key={i} style={{width: 14, borderRadius: 7, background: LIVE, height: 20 + Math.abs(Math.sin(f / 3 + i * 0.7)) * 90}} />)}
    </div>
    <div style={{display: 'flex', marginTop: 40, background: '#0005', borderRadius: 60, padding: 8}}>
      {['English', 'മലയാളം'].map((t, i) => <div key={t} style={{fontFamily: i ? ML : A, fontWeight: 700, fontSize: 52, padding: '18px 50px', borderRadius: 50, background: (i === 1) === ml ? PAPER : 'transparent', color: (i === 1) === ml ? RED : PAPER}}>{t}</div>)}
    </div>
  </AbsoluteFill></Punch>;
};

// S3 — characters pop
const S3 = () => {
  const chars = [['Amma', '👩🏽', '#e9a23b'], ['Achan', '👨🏽', '#f3c74a'], ['Teacher', '👩🏽‍🏫', '#9bd0a8']];
  return <Punch dur={sec(4.52)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 220}}>
    <div style={{fontFamily: CV, fontSize: 80, color: GOLD}}>the cast of your life</div>
    <div style={{display: 'flex', gap: 40, marginTop: 50}}>
      {chars.map(([n, e, c], i) => <Pop key={n} delay={10 + i * 18}><div style={{textAlign: 'center'}}>
        <div style={{width: 260, height: 260, borderRadius: 130, background: c, border: '8px solid #1b1215', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150}}>{e}</div>
        <div style={{marginTop: 18, fontFamily: A, fontWeight: 800, fontSize: 48, background: PAPER, color: '#1b1215', padding: '8px 26px', borderRadius: 40, border: '4px solid #1b1215'}}>{n}</div>
      </div></Pop>)}
    </div>
    <Pop delay={75}><div style={{fontFamily: AB, fontSize: 70, color: PAPER, marginTop: 60}}>→ characters</div></Pop>
  </AbsoluteFill></Punch>;
};

// S4 — friends add their side (speech bubbles over phone)
const S4 = () => <Punch dur={sec(3.97)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 150}}>
  <Phone src="story_1.png" w={500} scroll={[420, 530]} zoom={1.5} dur={110} glow="#000c" />
  <Pop delay={12} style={{position: 'absolute', top: 260, left: 60}}><div style={{fontFamily: CV, fontSize: 64, background: PAPER, color: '#1b1215', padding: '18px 34px', borderRadius: 40, border: '5px solid #1b1215', transform: 'rotate(-6deg)'}}>I was there too!</div></Pop>
  <Pop delay={40} style={{position: 'absolute', top: 700, right: 50}}><div style={{fontFamily: CV, fontSize: 64, background: GOLD, color: '#1b1215', padding: '18px 34px', borderRadius: 40, border: '5px solid #1b1215', transform: 'rotate(5deg)'}}>What if it ends…</div></Pop>
</AbsoluteFill></Punch>;

// S5 — film / podcast
const S5 = () => {
  const f = useCurrentFrame();
  const second = f > 45;
  return <Punch dur={sec(3.24)}><AbsoluteFill style={{alignItems: 'center', paddingTop: 240}}>
    <div style={{fontSize: 260, transform: `rotate(${second ? 0 : Math.sin(f / 4) * 8}deg)`}}>{second ? '🎧' : '🎬'}</div>
    <div style={{display: 'flex', flexDirection: 'column', gap: 28, marginTop: 40}}>
      <div style={{fontFamily: A, fontWeight: 800, fontSize: 56, padding: '22px 60px', borderRadius: 60, background: second ? 'transparent' : RED, border: `4px solid ${PAPER}`, color: PAPER, transform: `scale(${second ? 0.92 : 1.05})`}}>▶ Read it like a film</div>
      <div style={{fontFamily: A, fontWeight: 800, fontSize: 56, padding: '22px 60px', borderRadius: 60, background: second ? GOLD : 'transparent', border: `4px solid ${second ? GOLD : PAPER}`, color: second ? '#1b1215' : PAPER, transform: `scale(${second ? 1.05 : 0.92})`}}>🎧 Listen like a podcast</div>
    </div>
  </AbsoluteFill></Punch>;
};

// S6 — CTA
const S6 = () => {
  const f = useCurrentFrame();
  const s = spring({frame: f, fps: FPS, config: {damping: 10}});
  return <AbsoluteFill style={{alignItems: 'center', paddingTop: 250}}>
    <div style={{fontFamily: CV, fontSize: 90, color: GOLD, transform: `scale(${s})`}}>Your turn:</div>
    <div style={{fontFamily: AB, fontSize: 150, color: PAPER, lineHeight: 1, transform: `scale(${s})`}}>and then…</div>
    <Pop delay={20}><div style={{marginTop: 70, fontFamily: A, fontWeight: 800, fontSize: 54, background: PAPER, color: RED, padding: '26px 50px', borderRadius: 30, boxShadow: `0 0 60px ${GOLD}88`}}>story.theitguys.online</div></Pop>
    <Pop delay={34}><div style={{fontFamily: A, fontSize: 36, color: PAPER, marginTop: 30, opacity: .8}}>by The IT Guys · link in bio</div></Pop>
  </AbsoluteFill>;
};

export const Reel2: React.FC = () => {
  const scenes: [React.FC, number, number][] = [[S0, 0, 4.68], [S1, 4.68, 8.8], [S2, 8.8, 12.12], [S3, 12.12, 16.64], [S4, 16.64, 20.61], [S5, 20.61, 23.85], [S6, 23.85, 28.6]];
  return <AbsoluteFill>
    <Stage />
    {scenes.map(([C, a, b], i) => <Sequence key={i} from={sec(a)} durationInFrames={sec(b) - sec(a)}><C /></Sequence>)}
    <Captions lines={L} accent={GOLD} font={A} top={1400} />
    <Progress color={GOLD} total={R2_FRAMES} />
    <Audio src={staticFile('vo2.mp3')} />
  </AbsoluteFill>;
};
