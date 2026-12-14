import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';
import {Captions, Progress, Pop, flash, sec, FPS, Line} from './shared';
import {F} from './fonts';
import {ToonScene, ORANGE, BLUE} from './DroneToon';

const {M, G, A} = F;
const GREEN = '#00c853', RED = '#ff4d4d', INK = '#12324a';
const HANDLE = '@theitguys.online';

// Dialogue turns: [start, end, speaker, caption]
const T: [number, number, 'K' | 'G', string][] = [
  [0, 3.6, 'K', 'How does a drone even fly? It has no wings!'],
  [3.6, 8.88, 'G', 'It does. Each blade is a tiny wing, tilted, like your hand out of a car window.'],
  [8.88, 13.44, 'G', 'Spin it fast, and it pushes air down… and the air pushes the drone up.'],
  [13.44, 15.6, 'K', 'But why is the blade twisted?'],
  [15.6, 21.52, 'G', 'The tip moves faster than the middle, so the tip is flatter. That way the whole blade pushes evenly.'],
  [21.52, 24.24, 'K', 'Why not just stick four fans on a metal plate?'],
  [24.24, 29.12, 'G', 'The air would hit the plate and push it back down. Thin arms let the air rush through.'],
  [29.12, 30.88, 'K', 'And why an X?'],
  [30.88, 36.16, 'G', 'One fan in each corner, like the legs of a table. Put them in a line, and it wobbles like a see-saw.'],
  [36.16, 38.56, 'K', 'Okay, but how does it move?'],
  [38.56, 46.08, 'G', 'A tiny computer controls each motor. All four faster, it goes up. Back ones faster, it tilts and flies forward.'],
  [46.08, 46.96, 'K', 'And backwards?'],
  [46.96, 50.88, 'G', 'Front ones faster. It tilts back, and flies backwards.'],
  [50.88, 53.36, 'K', 'Then how do some drones do flips?!'],
  [53.36, 64.28, 'G', 'First it jumps up. Then it cuts the power on one side, and blasts the other… so it flips over. Then all four come back on, super fast, and catch it before it falls.'],
  [64.28, 66.28, 'K', "Why doesn't it spin like a top?"],
  [66.28, 73.0, 'G', 'Two fans spin one way, two spin the other. Their twists cancel out. To turn, it just speeds up one pair.'],
  [73.0, 75.0, 'K', 'And what if the wind hits it?'],
  [75.0, 80.6, 'G', 'A gyroscope feels every tiny tilt, and the computer fixes the fans hundreds of times a second.'],
  [80.6, 83.16, 'K', "So it's balancing all the time!"],
  [83.16, 87.56, 'G', 'All the time. Just like you on a cycle. What should I explain next?'],
];
const KL: Line[] = T.filter((t) => t[2] === 'K').map(([start, end, , text]) => ({start, end, text}));
const GL: Line[] = T.filter((t) => t[2] === 'G').map(([start, end, , text]) => ({start, end, text}));
export const D3_FRAMES = sec(90.2);

const Sky: React.FC = () => <AbsoluteFill style={{background: 'linear-gradient(180deg,#6cc8ff 0%,#b9ecff 60%,#e6fbff 100%)'}} />;
const Title: React.FC<{text: string; color?: string; top?: number}> = ({text, color = INK, top = 170}) =>
  <Pop style={{position: 'absolute', top, left: 0, width: 1080, textAlign: 'center'}}><span style={{fontFamily: G, fontWeight: 700, fontSize: 64, color, background: 'rgba(255,255,255,.75)', padding: '14px 34px', borderRadius: 30}}>{text}</span></Pop>;
const lerp = (f: number, a: number, b: number, v0: number, v1: number, ease = Easing.inOut(Easing.cubic)) => interpolate(f, [sec(a), sec(b)], [v0, v1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

// Wind streaks (2D)
const Wind: React.FC<{y?: number; dir?: 1 | -1; n?: number; color?: string}> = ({y = 700, dir = 1, n = 8, color = '#ffffff'}) => {
  const f = useCurrentFrame();
  return <>{Array.from({length: n}).map((_, i) => {
    const x = ((f * 28 + i * 170) % 1500) - 200;
    return <div key={i} style={{position: 'absolute', top: y + ((i * 97) % 500), left: dir === 1 ? x : 1080 - x, width: 220, height: 10, borderRadius: 5, background: color, opacity: 0.7}} />;
  })}</>;
};

// Airfoil cross-section
const Airfoil: React.FC<{angle: number; w?: number; color?: string}> = ({angle, w = 420, color = ORANGE}) =>
  <svg width={w} height={w * 0.4} viewBox="0 0 100 40" style={{transform: `rotate(${angle}deg)`, overflow: 'visible'}}>
    <path d="M2 22 C 10 8, 40 6, 98 20 C 60 24, 20 28, 2 22 Z" fill={color} stroke="#7a3a10" strokeWidth={1.5} />
  </svg>;

// Arrow (2D)
const Arrow: React.FC<{x: number; y: number; len: number; rot: number; color: string; w?: number}> = ({x, y, len, rot, color, w = 26}) =>
  <div style={{position: 'absolute', left: x, top: y, width: len, height: w, transform: `rotate(${rot}deg)`, transformOrigin: '0 50%'}}>
    <div style={{position: 'absolute', left: 0, top: w * 0.3, width: len - w, height: w * 0.4, background: color, borderRadius: 6}} />
    <div style={{position: 'absolute', right: 0, top: 0, width: 0, height: 0, borderTop: `${w / 2}px solid transparent`, borderBottom: `${w / 2}px solid transparent`, borderLeft: `${w * 1.2}px solid ${color}`}} />
  </div>;

// Top-view fan
const Fan: React.FC<{cx: number; cy: number; r?: number; dir: 1 | -1; speed?: number}> = ({cx, cy, r = 90, dir, speed = 1}) => {
  const f = useCurrentFrame();
  const c = dir === 1 ? ORANGE : BLUE;
  return <div style={{position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: r, background: `${c}33`, border: `4px solid ${c}88`}}>
    <div style={{position: 'absolute', inset: 0, transform: `rotate(${dir * f * 25 * speed}deg)`}}>
      <div style={{position: 'absolute', left: r * 0.1, top: r - 10, width: r * 1.8, height: 20, borderRadius: 10, background: c}} />
    </div>
    <div style={{position: 'absolute', left: r - 16, top: r - 16, width: 32, height: 32, borderRadius: 16, background: '#26313f'}} />
  </div>;
};
const Body2D: React.FC<{cx: number; cy: number; mood?: string}> = ({cx, cy, mood = '🙂'}) =>
  <div style={{position: 'absolute', left: cx - 80, top: cy - 80, width: 160, height: 160, borderRadius: 80, background: '#f4f7fb', border: '6px solid #00d26a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80}}>{mood}</div>;

// ---------- Scenes ----------
const Hover = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill>
    <ToonScene speeds={[0.6, 0.6, 0.6, 0.6]} y={Math.sin(f / 12) * 0.15} eyes="wide" />
    <Pop delay={8} style={{position: 'absolute', top: 260, left: 0, width: 1080, textAlign: 'center', fontSize: 170}}>🤔</Pop>
  </AbsoluteFill>;
};

const Wing = () => {
  const f = useCurrentFrame();
  const lift = lerp(f, 0.4, 2.2, 0, -120);
  const blade = spring({frame: f - sec(2.6), fps: FPS, config: {damping: 13}});
  return <AbsoluteFill>
    <Wind y={500} />
    <div style={{position: 'absolute', left: 300, top: 640 + lift, fontSize: 260, transform: 'rotate(-35deg)', opacity: 1 - blade}}>✋</div>
    <Title text="car window 🚗💨" top={200} />
    <div style={{position: 'absolute', left: 330, top: 660, opacity: blade, transform: `scale(${0.6 + 0.4 * blade})`}}>
      <Airfoil angle={-14} />
      <Arrow x={200} y={-40} len={260} rot={-90} color={GREEN} w={50} />
    </div>
    <div style={{position: 'absolute', top: 1100, width: 1080, textAlign: 'center', opacity: blade, fontFamily: G, fontWeight: 700, fontSize: 70, color: INK}}>blade = tiny wing</div>
  </AbsoluteFill>;
};

const Push = () => {
  const f = useCurrentFrame();
  const y = lerp(f, 1.5, 4.3, -0.8, 0.9);
  const up = spring({frame: f - sec(2.2), fps: FPS, config: {damping: 12}});
  return <AbsoluteFill>
    <ToonScene speeds={[0.95, 0.95, 0.95, 0.95]} y={y} eyes="happy" arrows />
    <Title text="push air DOWN ⬇" color={BLUE} top={1180} />
    <div style={{position: 'absolute', top: 160, width: 1080, textAlign: 'center', opacity: up, transform: `scale(${up})`}}>
      <span style={{fontFamily: G, fontWeight: 700, fontSize: 80, color: '#fff', background: GREEN, padding: '14px 40px', borderRadius: 40}}>air pushes UP ⬆</span>
    </div>
  </AbsoluteFill>;
};

const Twist = () => {
  const f = useCurrentFrame();
  const grow = (i: number) => spring({frame: f - sec(2.4) - i * 5, fps: FPS, config: {damping: 14}});
  return <AbsoluteFill>
    <Title text="one blade: middle → tip" top={170} />
    {/* blade top view */}
    <div style={{position: 'absolute', left: 90, top: 820, width: 900, height: 70, borderRadius: '35px 60px 60px 35px', background: ORANGE, border: '5px solid #7a3a10'}} />
    <div style={{position: 'absolute', left: 60, top: 810, width: 90, height: 90, borderRadius: 45, background: '#26313f'}} />
    {[0, 1, 2, 3, 4].map((i) => <Arrow key={i} x={200 + i * 170} y={720} len={(50 + i * 38) * grow(i)} rot={-90} color={i < 2 ? '#7aa7c7' : RED} w={36} />)}
    <div style={{position: 'absolute', left: 150, top: 930, fontFamily: M, fontSize: 40, color: INK}}>slow</div>
    <div style={{position: 'absolute', left: 840, top: 930, fontFamily: M, fontSize: 46, color: RED, fontWeight: 700}}>FAST</div>
    {/* cross sections */}
    <div style={{position: 'absolute', left: 90, top: 290, textAlign: 'center', opacity: grow(2)}}>
      <Airfoil angle={-26} w={300} />
      <div style={{fontFamily: G, fontSize: 44, color: INK, marginTop: 30}}>middle: steep</div>
    </div>
    <div style={{position: 'absolute', left: 640, top: 290, textAlign: 'center', opacity: grow(4)}}>
      <Airfoil angle={-7} w={300} />
      <div style={{fontFamily: G, fontSize: 44, color: INK, marginTop: 30}}>tip: flatter</div>
    </div>
    <div style={{position: 'absolute', top: 1080, width: 1080, textAlign: 'center', opacity: lerp(f, 5.2, 6, 0, 1)}}><span style={{fontFamily: G, fontWeight: 700, fontSize: 64, color: '#fff', background: GREEN, padding: '12px 36px', borderRadius: 36}}>= pushes evenly ✅</span></div>
  </AbsoluteFill>;
};

const Plate = () => {
  const f = useCurrentFrame();
  const sw = lerp(f, 4.4, 5.2, 0, 1); // plate -> X arms
  const rise = lerp(f, 5.4, 7.4, 0, -220);
  const fans: [number, number, 1 | -1][] = [[300, 640, 1], [780, 640, -1], [300, 1040, -1], [780, 1040, 1]];
  const t = (f % 30) / 30;
  return <AbsoluteFill>
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${rise}px)`}}>
      <div style={{position: 'absolute', left: 170, top: 520, width: 740, height: 640, borderRadius: 40, background: '#9aa8b8', border: '8px solid #5b6b7d', opacity: 1 - sw}} />
      {[[45], [-45]].map(([r], i) => <div key={i} style={{position: 'absolute', left: 140, top: 810, width: 800, height: 46, borderRadius: 23, background: '#00d26a', transform: `rotate(${r}deg) scaleX(${sw})`, opacity: sw}} />)}
      {fans.map(([x, y, d], i) => <Fan key={i} cx={x} cy={y} dir={d} />)}
      <Body2D cx={540} cy={840} mood={sw < 0.5 ? '😓' : '😄'} />
      {/* air: bouncing back (plate) or flowing through (arms) */}
      {fans.map(([x, y], i) => sw < 0.5
        ? <div key={'b' + i} style={{position: 'absolute', left: x - 13, top: y + 20 - Math.sin(t * Math.PI) * 120, fontSize: 60, color: RED}}>⬆</div>
        : <div key={'d' + i} style={{position: 'absolute', left: x - 18, top: y + 100 + t * 260, fontSize: 64, color: BLUE, opacity: 1 - t}}>⬇</div>)}
    </div>
    <Title text={sw < 0.5 ? '❌ fighting itself' : '✅ air rushes through'} color={sw < 0.5 ? RED : GREEN} top={200} />
  </AbsoluteFill>;
};

const Shape = () => {
  const f = useCurrentFrame();
  const line = lerp(f, 4.2, 4.6, 0, 1);
  const wob = Math.sin(f / 4) * 22 * line;
  return <AbsoluteFill>
    {line < 0.5 ? <>
      <Title text="one fan in each corner = a table 🪑" top={200} />
      <div style={{position: 'absolute', left: 240, top: 540, width: 600, height: 600, border: '6px dashed #5b6b7d', borderRadius: 20}} />
      {[[45], [-45]].map(([r], i) => <div key={i} style={{position: 'absolute', left: 115, top: 817, width: 850, height: 46, borderRadius: 23, background: '#00d26a', transform: `rotate(${r}deg)`}} />)}
      {([[240, 540, 1], [840, 540, -1], [240, 1140, -1], [840, 1140, 1]] as [number, number, 1 | -1][]).map(([x, y, d], i) => <Fan key={i} cx={x} cy={y} dir={d} />)}
      <Body2D cx={540} cy={840} mood="😎" />
    </> : <>
      <Title text="❌ all in a line = see-saw" color={RED} top={200} />
      <div style={{position: 'absolute', inset: 0, transform: `rotate(${wob}deg)`, transformOrigin: '540px 840px'}}>
        <div style={{position: 'absolute', left: 60, top: 817, width: 960, height: 46, borderRadius: 23, background: '#00d26a'}} />
        {([[130, 1], [330, -1], [750, 1], [950, -1]] as [number, 1 | -1][]).map(([x, d], i) => <Fan key={i} cx={x} cy={840} r={80} dir={d} />)}
        <Body2D cx={540} cy={840} mood="😵" />
      </div>
    </>}
  </AbsoluteFill>;
};

const Move = () => {
  const f = useCurrentFrame();
  const s = f / FPS;
  const brain = s > 2.4 && s < 4.4 ? 1 : 0;
  const up = s >= 4.2;
  const fwd = s >= 6.6;
  const y = lerp(f, 4.2, 6.4, -0.6, 0.8);
  const pitch = lerp(f, 6.6, 7.2, 0, 0.35);
  const z = lerp(f, 7.0, 9.9, 0, 4, Easing.in(Easing.quad));
  const sp: [number, number, number, number] = fwd ? [0.45, 0.45, 1, 1] : up ? [1, 1, 1, 1] : [0.5, 0.5, 0.5, 0.5];
  return <AbsoluteFill>
    <ToonScene speeds={sp} y={y} z={z} pitch={pitch} eyes={fwd ? 'focus' : 'happy'} arrows={up} />
    {brain ? <Pop style={{position: 'absolute', top: 200, left: 0, width: 1080, display: 'flex', justifyContent: 'center'}}>
      <div style={{width: 300, height: 220, borderRadius: 30, background: '#1b2330', border: '6px solid #7cf5a8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 60px #7cf5a8'}}>
        <div style={{fontSize: 90}}>🧠</div><div style={{fontFamily: M, fontSize: 32, color: '#7cf5a8'}}>tiny computer</div>
      </div>
    </Pop> : null}
    {up && !fwd ? <Title text="all 4 faster → UP ⬆" color={GREEN} top={200} /> : null}
    {fwd ? <Title text="back ones faster → tilt → GO ➡" color={GREEN} top={200} /> : null}
  </AbsoluteFill>;
};

const Back = () => {
  const f = useCurrentFrame();
  const pitch = lerp(f, 0.9, 1.5, 0, -0.35);
  const z = lerp(f, 1.3, 4.8, 0, -3.5, Easing.in(Easing.quad));
  const on = f > sec(0.9);
  return <AbsoluteFill>
    <ToonScene speeds={on ? [1, 1, 0.45, 0.45] : [0.6, 0.6, 0.6, 0.6]} y={0.3} z={z} pitch={pitch} eyes="focus" arrows={on} />
    <Title text={on ? 'front faster → tilt back ⬅' : 'backwards? 🤔'} color={on ? GREEN : INK} top={200} />
  </AbsoluteFill>;
};

const Flip = () => {
  const f = useCurrentFrame();
  const s = f / FPS;
  const roll = s < 5.8 ? 0 : lerp(f, 5.8, 8.6, 0, Math.PI * 2, Easing.inOut(Easing.sin));
  const y = s < 3.9 ? lerp(f, 2.5, 3.9, -0.3, 0.9) : s < 8.9 ? 0.9 + Math.sin(Math.min(1, (s - 3.9) / 5) * Math.PI) * 0.4 : lerp(f, 8.9, 10, 0.9, 0.3);
  const phase = s < 2.48 ? 0 : s < 4.1 ? 1 : s < 7.0 ? 2 : s < 8.9 ? 3 : 4;
  const sp: [number, number, number, number] = phase === 1 ? [1, 1, 1, 1] : phase === 2 ? [1, 0.03, 1, 0.03] : phase === 3 ? [0.04, 0.04, 0.04, 0.04] : phase === 4 ? [1, 1, 1, 1] : [0.6, 0.6, 0.6, 0.6];
  const titles = ['flips?! 🤸', '1️⃣ jump up ⬆', '2️⃣ one side OFF, other side BLAST', '3️⃣ upside down: fans off!', '4️⃣ all back ON, super fast ✅'];
  return <AbsoluteFill>
    <ToonScene speeds={sp} y={y} roll={roll} eyes={phase === 3 ? 'wide' : phase === 4 ? 'happy' : 'focus'} arrows={phase === 1 || phase === 2 || phase === 4} gyro={phase === 4 ? 1 : 0} />
    <Title text={titles[phase]} color={phase === 4 ? GREEN : phase >= 2 ? ORANGE : INK} top={200} />
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, sec(8.9)) * 0.35}} />
  </AbsoluteFill>;
};

const Spin = () => {
  const f = useCurrentFrame();
  const s = f / FPS;
  const turn = s > 4.8;
  const yaw = lerp(f, 4.8, 8.7, 0, -2.4, Easing.inOut(Easing.quad));
  const sp: [number, number, number, number] = turn ? [1, 0.3, 0.3, 1] : [0.7, 0.7, 0.7, 0.7];
  return <AbsoluteFill>
    <ToonScene speeds={sp} yaw={yaw} cam={[0, 13, 2.5]} look={[0, 0, 0]} spinArrows clouds={false} eyes="happy" />
    <Title text={turn ? 'orange faster → it turns ↻' : '2 this way ↻  ·  2 that way ↺'} top={200} />
    {s > 2.6 && !turn ? <Title text="twists cancel ✅" color={GREEN} top={1180} /> : null}
  </AbsoluteFill>;
};

const Gust = () => {
  const f = useCurrentFrame();
  const s = f / FPS;
  const roll = s < 1 ? 0 : s < 2.2 ? lerp(f, 1, 1.6, 0, 0.55) : lerp(f, 2.2, 4.2, 0.55, 0, Easing.out(Easing.elastic(1)));
  const gyro = lerp(f, 2.0, 2.6, 0, 1);
  return <AbsoluteFill>
    {s > 0.6 && s < 2.6 ? <Wind y={500} n={10} /> : null}
    <ToonScene speeds={s > 2.2 && s < 3.6 ? [1, 0.4, 1, 0.4] : [0.6, 0.6, 0.6, 0.6]} roll={roll} gyro={gyro} eyes={s < 2.2 && s > 1 ? 'dizzy' : s < 4 ? 'focus' : 'happy'} />
    {s > 2.2 ? <Title text="gyroscope: 'we're tilting!' 🔄" top={200} /> : <Title text="💨 wind!" top={200} />}
    {s > 4.2 ? <Title text="fixed, 100s of times a second" color={GREEN} top={1180} /> : null}
  </AbsoluteFill>;
};

const Happy = () => {
  const f = useCurrentFrame();
  const end = spring({frame: f - sec(4.4), fps: FPS, config: {damping: 9}});
  return <AbsoluteFill>
    <ToonScene speeds={[0.6, 0.6, 0.6, 0.6]} y={Math.sin(f / 10) * 0.25} roll={Math.sin(f / 14) * 0.08} eyes="happy" gyro={1} />
    <AbsoluteFill style={{background: 'rgba(3,5,8,.88)', opacity: Math.min(1, end * 1.2)}} />
    <AbsoluteFill style={{alignItems: 'center', paddingTop: 330, opacity: end}}>
      <div style={{fontFamily: G, fontWeight: 700, fontSize: 120, color: '#00e676', lineHeight: 1.1, textAlign: 'center', transform: `scale(${end})`, textShadow: '0 0 80px #00e676'}}>NOW YOU KNOW 🚁</div>
      <div style={{fontFamily: M, fontSize: 50, color: '#cfd8e3', marginTop: 30}}>what should I explain next? 👇</div>
      <div style={{marginTop: 40, fontFamily: G, fontWeight: 700, fontSize: 50, color: '#000', background: '#00e676', padding: '20px 54px', borderRadius: 100}}>follow the journey</div>
      <div style={{fontFamily: M, fontSize: 44, color: '#e0e6f1', marginTop: 26}}>{HANDLE}</div>
    </AbsoluteFill>
    <AbsoluteFill style={{background: '#fff', opacity: flash(f, sec(4.4)) * 0.6}} />
  </AbsoluteFill>;
};

const Tag: React.FC = () => {
  const f = useCurrentFrame();
  const s = f / FPS;
  const t = T.find((x) => s >= x[0] && s < x[1]);
  if (!t || s > 84.98) return null;
  const k = t[2] === 'K';
  return <div style={{position: 'absolute', top: 1330, left: 0, width: 1080, textAlign: 'center'}}>
    <span style={{fontFamily: G, fontWeight: 700, fontSize: 40, color: '#fff', background: k ? ORANGE : '#00a152', padding: '8px 26px', borderRadius: 30}}>{k ? '🧒 KID' : '💻 IT GUY'}</span>
  </div>;
};

export const Day3: React.FC = () => {
  const cuts = [0, 3.6, 8.88, 13.44, 21.52, 29.12, 36.16, 46.08, 50.88, 64.28, 73, 80.6, 90.2];
  const scenes: React.FC[] = [Hover, Wing, Push, Twist, Plate, Shape, Move, Back, Flip, Spin, Gust, Happy];
  const f = useCurrentFrame();
  return <AbsoluteFill>
    <Sky />
    {scenes.map((C, i) => {
      const from = sec(cuts[i]), dur = sec(cuts[i + 1]) - from;
      return <Sequence key={i} from={from} durationInFrames={dur}><C /></Sequence>;
    })}
    {f < sec(84.98) ? <>
      <Captions lines={KL} accent={ORANGE} font={A} top={1410} />
      <Captions lines={GL} accent="#00e676" font={A} top={1410} />
      <Tag />
      <div style={{position: 'absolute', top: 60, left: 50, fontFamily: G, fontWeight: 700, fontSize: 36, color: '#fff', background: INK, padding: '12px 26px', borderRadius: 60}}>HOW IT WORKS?</div>
    </> : null}
    <Progress color="#00e676" total={D3_FRAMES} />
    <Audio src={staticFile('vo_day3.mp3')} />
  </AbsoluteFill>;
};
