import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Drone, Studio, ACCENT, project, MOTORS, duskBg} from './DroneReal';
import {F} from './fonts';

const W = 1080, H = 1920;
// Shared brand frame: small corner mark, film grain/vignette
// Dusk city backdrop, out of focus (fake depth of field)
export const Dusk: React.FC<{glow?: string}> = ({glow = '#0f3a4a'}) => {
  const dots = Array.from({length: 46}).map((_, i) => ({x: (i * 137) % 1080, y: 1180 + ((i * 71) % 420), r: 10 + ((i * 29) % 34), c: i % 4 === 0 ? '#ffb45a' : i % 3 === 0 ? '#7fd3ff' : '#ffd9a0', o: 0.25 + ((i * 13) % 50) / 100}));
  const tow = [[60, 1250, 70], [150, 1120, 90], [260, 1290, 60], [340, 980, 46], [400, 1200, 110], [540, 1310, 80], [640, 1060, 70], [730, 1240, 90], [840, 1150, 64], [930, 1290, 100], [1010, 1200, 70]];
  return <AbsoluteFill style={{background: `linear-gradient(180deg, #03060a 0%, #061018 45%, ${glow} 72%, #0b1418 100%)`}}>
    <AbsoluteFill style={{filter: 'blur(18px)', opacity: 0.85}}>
      {tow.map(([x, y, w], i) => <div key={i} style={{position: 'absolute', left: x - w / 2, top: y, width: w, height: 1920 - y, background: '#05090d'}} />)}
      {dots.map((d, i) => <div key={i} style={{position: 'absolute', left: d.x, top: d.y, width: d.r * 2, height: d.r * 2, borderRadius: '50%', background: d.c, opacity: d.o}} />)}
    </AbsoluteFill>
  </AbsoluteFill>;
};
export const Brand: React.FC<{children?: React.ReactNode}> = ({children}) => <>
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.75) 100%)', pointerEvents: 'none'}} />
  <div style={{position: 'absolute', top: 64, left: 64, display: 'flex', alignItems: 'center', gap: 14, fontFamily: F.M, fontSize: 26, letterSpacing: 4, color: 'rgba(255,255,255,0.75)'}}>
    <div style={{width: 12, height: 12, borderRadius: 6, background: ACCENT, boxShadow: `0 0 14px ${ACCENT}`}} />THE IT GUYS
  </div>
  {children}
</>;
export const Headline: React.FC<{lines: string[]; accent?: number; y?: number; size?: number}> = ({lines, accent = -1, y = 1380, size = 96}) =>
  <div style={{position: 'absolute', top: y, left: 80, right: 80}}>
    {lines.map((l, i) => <div key={i} style={{fontFamily: F.A, fontWeight: 800, fontSize: size, lineHeight: 1.02, letterSpacing: -2, color: i === accent ? ACCENT : '#fff', textShadow: '0 4px 40px rgba(0,0,0,0.6)'}}>{l}</div>)}
  </div>;
const Label: React.FC<{p: [number, number, number]; cam: any; look: any; fov: number; text: string; sub: string; dx: number; dy: number}> = ({p, cam, look, fov, text, sub, dx, dy}) => {
  const [x, y] = project(p, cam, look, fov, W, H);
  const tx = x + dx, ty = y + dy;
  return <>
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      <circle cx={x} cy={y} r={7} fill={ACCENT} />
      <circle cx={x} cy={y} r={16} fill="none" stroke={ACCENT} strokeWidth={2} opacity={0.6} />
      <polyline points={`${x},${y} ${tx},${ty} ${tx + (dx > 0 ? 40 : -40)},${ty}`} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={2} />
    </svg>
    <div style={{position: 'absolute', top: ty - 46, left: dx > 0 ? tx + 50 : undefined, right: dx > 0 ? undefined : W - tx + 50, textAlign: dx > 0 ? 'left' : 'right'}}>
      <div style={{fontFamily: F.M, fontSize: 30, fontWeight: 700, color: '#fff', letterSpacing: 2}}>{text}</div>
      <div style={{fontFamily: F.M, fontSize: 24, color: 'rgba(255,255,255,0.6)', marginTop: 6}}>{sub}</div>
    </div>
  </>;
};

// Frame 0: cold open
const Cold = () => {
  const cam: [number, number, number] = [1.0, -2.6, 9.8];
  return <AbsoluteFill>
    <Studio cam={cam} look={[0, -0.2, 0]} fov={34} floor={false} bloom={1.1} bg={duskBg()}>
      <Drone t={0.4} speeds={[0, 0, 0, 0]} pos={[0, 0.6, 0]} rot={[0.15, 0.6, Math.PI * 0.88]} lights />
    </Studio>
    <Brand>
      <div style={{position: 'absolute', top: 160, right: 64, fontFamily: F.M, fontSize: 26, color: '#ff5a4d', letterSpacing: 3, textAlign: 'right'}}>● MOTORS: OFF<br /><span style={{color: 'rgba(255,255,255,0.55)'}}>ALT 4.2 m · 0 RPM</span></div>
      <Headline lines={['This drone just', 'switched off', 'its motors.']} accent={2} y={1330} />
      <div style={{position: 'absolute', top: 1690, left: 80, fontFamily: F.A, fontWeight: 700, fontSize: 52, color: 'rgba(255,255,255,0.7)'}}>In mid-air.</div>
    </Brand>
  </AbsoluteFill>;
};
// Frame 1: x-ray
const Xray = () => {
  const cam: [number, number, number] = [5.6, 6.6, 8.2], look: [number, number, number] = [0, -0.9, 0], fov = 36;
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #0b1a14 0%, #030506 70%)'}}>
    <Studio cam={cam} look={look} fov={fov} floor={false} bloom={1.2}>
      <Drone t={1.2} speeds={[0.5, 0.5, 0.5, 0.5]} xray={1} gyroGlow={1} rot={[0, 0.3, 0]} />
    </Studio>
    <Brand>
      <Label p={[0, 0.03, -0.05]} cam={cam} look={look} fov={fov} text="GYROSCOPE" sub="checks tilt 8,000×/sec" dx={-120} dy={-260} />
      <Label p={[MOTORS[3].x * Math.cos(0.3) + MOTORS[3].z * Math.sin(0.3), 0.1, -MOTORS[3].x * Math.sin(0.3) + MOTORS[3].z * Math.cos(0.3)]} cam={cam} look={look} fov={fov} text="MOTOR" sub="copper coils + magnets" dx={-260} dy={200} />
      <Headline lines={['The brain checks', 'its balance', '8,000 times a second.']} accent={2} y={1430} size={80} />
    </Brand>
  </AbsoluteFill>;
};
// Frame 2: hover with downwash
const Hover = () => {
  const cam: [number, number, number] = [-5.8, 5.6, 10.6];
  return <AbsoluteFill>
    <Studio cam={cam} look={[0, -0.9, 0]} fov={36} bloom={1.0} floor={false} bg={duskBg('#123a3a')}>
      <Drone t={2.3} speeds={[1, 1, 1, 1]} pos={[0, 0.2, 0]} rot={[0.04, -0.5, 0.03]} airflow arcs />
    </Studio>
    <Brand>
      <Headline lines={['Two spin this way.', 'Two spin that way.', 'So it never spins.']} accent={2} y={1360} size={86} />
    </Brand>
  </AbsoluteFill>;
};

export const StyleDrone: React.FC = () => {
  const f = useCurrentFrame();
  return f === 0 ? <Cold /> : f === 1 ? <Xray /> : <Hover />;
};
