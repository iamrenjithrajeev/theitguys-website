// @ts-nocheck
// "How a drone flies" — benchmark explainer. One continuous 3D scene driven by a director(t).
import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, interpolate, Easing} from 'remotion';
import {Drone, Studio, ACCENT, project, MOTORS, duskBg, Arrow3D, worldPoint, SPIN_CW, SPIN_CCW} from './DroneReal';
import {Brand} from './StyleDrone';
import {F} from './fonts';

const FPS = 30, W = 1080, H = 1920, RED = '#ff4d4d';
// line starts from the voiceover
const S = [0, 3.79, 6.48, 9.33, 12.64, 15.96, 18.96, 23.01, 25.86, 28.45, 32.5, 35.81, 37.85, 41.09, 44.49, 48.35, 52.06, 54.99, 57.84, 60.68, 64.47, 65.46, 69.02, 72.8, 76.28, 78.86];
export const DRONE_END = 80.4;
export const DRONE_FRAMES = Math.round(DRONE_END * FPS);

type V3 = [number, number, number];
const ease = Easing.inOut(Easing.cubic);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const L3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const seg = (t: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
const PI = Math.PI;

// Blade close-up geometry (front-right prop, stopped, pointing outwards)
const FR = MOTORS[1];
const BLADE_A = PI / 4; // blade points outwards from the front-right motor
const HOVER: V3 = [0, 0.2, 0];
const bladePt = (r: number): V3 => [FR.x + r * Math.cos(BLADE_A), HOVER[1] + 0.22, FR.z - r * Math.sin(BLADE_A)];

type State = {cam: V3; look: V3; fov: number; pose: any; floor?: boolean; extras?: React.ReactNode[]};

// ---------------- the director ----------------
const speedsAt = (t: number): number[] => direct(t).pose.speeds || [1, 1, 1, 1];
const direct = (t: number): State => {
  const coldPose = (roll: number) => ({speeds: [0, 0, 0, 0], pos: [0, 0.6, 0] as V3, rot: [0.15, 0.6, roll] as V3});
  // 0 – 6.48 cold open: upside down, slow-motion roll
  if (t < S[2]) {
    const k = t / S[2];
    return {cam: L3([1.0, -2.6, 9.8], [0.4, -2.0, 8.4], ease(k)), look: [0, -0.2, 0], fov: 34, pose: coldPose(lerp(PI * 0.8, PI * 0.95, k))};
  }
  // 6.48 – 7.6 rewind: roll unwinds fast, drone drops back to the ground
  if (t < 7.6) {
    const k = seg(t, S[2], 7.6);
    return {cam: L3([0.4, -2.0, 8.4], [2.2, -2.2, 8.2], k), look: L3([0, -0.2, 0], [0, -2.4, 0], k), fov: 34, floor: true,
      pose: {speeds: [0, 0, 0, 0], pos: L3([0, 0.6, 0], [0, -2.95, 0], k), rot: [lerp(0.15, 0, k), lerp(0.6, -0.4, k), lerp(PI * 0.95, 0, k)]}};
  }
  // 7.6 – 9.33 sitting on the ground
  if (t < S[3]) {
    const k = seg(t, 7.6, S[3]);
    return {cam: L3([2.2, -2.2, 8.2], [1.6, -2.4, 6.8], k), look: [0, -2.5, 0], fov: 34, floor: true, pose: {speeds: [0, 0, 0, 0], pos: [0, -2.95, 0], rot: [0, -0.4, 0]}};
  }
  // 9.33 – 12.64 one fan spins up, pushes air down
  if (t < S[4]) {
    const k = seg(t, S[3], S[4]);
    const sp = interpolate(t, [S[3], S[3] + 1.6], [0, 0.85], {extrapolateRight: 'clamp'});
    const m = worldPoint([MOTORS[0].x, 0.22, MOTORS[0].z], [0, -2.95, 0], [0, -0.4, 0]);
    return {cam: L3([m[0] - 2.4, m[1] + 0.9, m[2] + 3.2], [m[0] - 3.0, m[1] + 0.4, m[2] + 3.8], k), look: [m[0], m[1] - 0.2, m[2]], fov: 34, floor: true,
      pose: {speeds: [sp, sp, sp, sp], pos: [0, -2.95, 0], rot: [0, -0.4, 0], airflow: true}};
  }
  // 12.64 – 15.96 air down, drone up
  if (t < S[5]) {
    const k = seg(t, S[4], S[4] + 2.6);
    const y = lerp(-2.95, 0.2, k);
    return {cam: L3([-4.6, -1.6, 10.5], [-5.2, -0.4, 11.5], seg(t, S[4], S[5])), look: [0, lerp(-2, -0.6, k), 0], fov: 38, floor: true,
      pose: {speeds: [1, 1, 1, 1], pos: [0, y, 0], rot: [0, -0.4, 0], airflow: true},
      extras: [<Arrow3D key="up" from={[0, y + 0.45, 0]} dir={[0, 1, 0]} len={1.6 * Math.min(1, (t - S[4]) * 2)} color={ACCENT} w={0.06} />,
        <Arrow3D key="down" from={[0, y - 0.4, 0]} dir={[0, -1, 0]} len={1.6 * Math.min(1, (t - S[4]) * 2)} color={SPIN_CCW} w={0.06} />]};
  }
  // 15.96 – 18.96 if all spin the same way, the body spins
  if (t < S[6]) {
    const tt = t - S[5];
    const yaw = -0.4 + 0.35 * tt * tt;
    return {cam: [0.001, 9.5, 5.2], look: [0, 0, 0.3], fov: 36, pose: {speeds: [1, 1, 1, 1], pos: HOVER, rot: [0, yaw, 0], arcs: true, dirs: [1, 1, 1, 1]},
      extras: [<YawArc key="yaw" color={RED} />]};
  }
  // 18.96 – 23.01 two this way, two that way (top-down)
  if (t < S[7]) {
    const tt = t - S[6];
    const yaw = -0.4 + 0.35 * 9 + 2.1 * (1 - Math.exp(-tt * 1.6)); // spins down to a stop
    return {cam: L3([0.001, 9.5, 5.2], [0.001, 10.5, 2.2], seg(t, S[6], S[7])), look: [0, 0, 0], fov: 36, pose: {speeds: [1, 1, 1, 1], pos: HOVER, rot: [0, yaw, 0], arcs: true}};
  }
  const YAW_STILL = -0.4 + 0.35 * 9 + 2.1 * (1 - Math.exp(-4.05 * 1.6));
  // 23.01 – 25.86 cancels out, the drone stays still
  if (t < S[8]) {
    return {cam: L3([0.001, 10.5, 2.2], [-5.8, 5.6, 10.6], seg(t, S[7], S[8])), look: [0, -0.4, 0], fov: 36, pose: {speeds: [1, 1, 1, 1], pos: HOVER, rot: [0, YAW_STILL, 0], arcs: true, airflow: true}};
  }
  // 25.86 – 35.81 the twisted blade (front-right prop, motors stopped). Drone faces forward (yaw 0).
  if (t < S[11]) {
    const spin = t > S[10] ? (t - S[10]) * 0.9 : 0;
    const ang = [0, BLADE_A + spin, 0, 0];
    const mid = bladePt(0.55);
    const pc: V3 = [FR.x, 0.42, FR.z];
    let cam: V3, look: V3;
    const d: V3 = [Math.cos(BLADE_A), 0, -Math.sin(BLADE_A)], n: V3 = [Math.sin(BLADE_A), 0, Math.cos(BLADE_A)];
    const at = (b: V3, a: number, c: number, up: number): V3 => [b[0] + d[0] * a + n[0] * c, b[1] + up, b[2] + d[2] * a + n[2] * c];
    const side = at(pc, 0.55, 3.4, 1.0), along = at(pc, 2.9, 1.5, 0.55), top = at(pc, 1.4, 0.6, 6.2);
    if (t < S[9]) { const k = seg(t, S[8], S[9]); cam = L3(at(pc, 0.55, 4.4, 1.6), side, k); look = mid; }
    else if (t < S[10]) { const k = seg(t, S[9], S[10]); cam = L3(side, along, k); look = L3(mid, bladePt(0.45), k); }
    else { const k = seg(t, S[10], S[11]); cam = L3(along, top, k); look = L3(bladePt(0.45), at(pc, 0.6, 0, 0), k); }
    return {cam, look, fov: 34, soft: true, pose: {speeds: [0, 0, 0, 0], pos: HOVER, rot: [0, 0, 0], angles: ang.map((a, i) => (i === 1 ? a : [0.6, 0, 1.2, 2.0][i])), lights: false}};
  }
  // 35.81 – 41.09 the metal plate: heavy, blocks the air
  if (t < S[13]) {
    const k = seg(t, S[11], S[11] + 0.8);
    const sag = t > S[12] ? Math.sin((t - S[12]) * 3) * 0.05 - (t - S[12]) * 0.12 : 0;
    return {cam: L3([4.8, 3.2, 8.6], [5.4, 2.4, 9.4], seg(t, S[11], S[13])), look: [0, -0.3, 0], fov: 36,
      pose: {speeds: [1, 1, 1, 1], pos: [0, 0.2 + sag, 0], rot: [0, -0.5, 0], plate: k, airflow: true, blocked: k > 0.5}};
  }
  // 41.09 – 44.49 the X: light, strong, out of the way
  if (t < S[14]) {
    const k = seg(t, S[13], S[13] + 0.8);
    const y = 0.2 - (S[13] - S[12]) * 0.12;
    return {cam: L3([5.4, 2.4, 9.4], [3.8, 4.2, 9.0], seg(t, S[13], S[14])), look: [0, -0.4, 0], fov: 36,
      pose: {speeds: [1, 1, 1, 1], pos: [0, lerp(y, 0.4, seg(t, S[13], S[14])), 0], rot: [0, -0.5, 0], plate: 1 - k, airflow: true}};
  }
  // 44.49 – 52.06 x-ray: the gyro brain
  if (t < S[16]) {
    const k = seg(t, S[14], S[16]);
    const wob = t > S[15] ? Math.sin((t - S[15]) * 9) * 0.05 * Math.exp(-(t - S[15]) * 0.4) : 0;
    const a = lerp(0.3, -0.25, k);
    return {cam: [Math.sin(0.6 + a) * 10.4, 6.6, Math.cos(0.6 + a) * 10.4], look: [0, -0.9, 0], fov: 36,
      pose: {speeds: [0.5, 0.5, 0.5, 0.5], pos: [0, 0.4, 0], rot: [wob, 0.3, wob * 0.7], xray: 1, gyroGlow: 1}};
  }
  // 52.06 – 57.84 forward: back fans speed up, it tilts, push points forward (side view)
  if (t < S[18]) {
    const tilt = seg(t, S[17] - 0.3, S[17] + 0.9);
    const z = -tilt * (t - S[17] + 0.3) * 1.1;
    return {cam: [10.5, 0.8, lerp(0.5, -1.5, seg(t, S[16], S[18]))], look: [0, 0.1, lerp(0, -1.4, tilt)], fov: 36,
      pose: {speeds: [0.6, 0.6, 1, 1], hi: [0, 0, 1, 1], pos: [0, 0.4, z], rot: [-0.32 * tilt, 0, 0], airflow: true},
      extras: [<Arrow3D key="th" from={[0, 0.9, z]} dir={[0, Math.cos(0.32 * tilt), -Math.sin(0.32 * tilt)]} len={1.5} color={ACCENT} w={0.05} />]};
  }
  // 57.84 – 60.68 backward: front fans speed up
  if (t < S[19]) {
    const tilt = seg(t, S[18] + 0.4, S[18] + 1.4);
    const z0 = -(S[18] - S[17] + 0.3) * 1.1;
    const z = z0 + tilt * (t - S[18] - 0.4) * 1.3;
    const pitch = lerp(-0.32, 0.32, seg(t, S[18], S[18] + 1.2));
    return {cam: [10.5, 0.8, lerp(-1.5, -1.0, seg(t, S[18], S[19]))], look: [0, 0.1, z], fov: 36,
      pose: {speeds: [1, 1, 0.6, 0.6], hi: [1, 1, 0, 0], pos: [0, 0.4, z], rot: [pitch, 0, 0], airflow: true},
      extras: [<Arrow3D key="th" from={[0, 0.9, z]} dir={[0, Math.cos(pitch), -Math.sin(pitch)]} len={1.5} color={ACCENT} w={0.05} />]};
  }
  // 60.68 – 64.47 turn: one pair faster (top-down)
  if (t < S[20]) {
    const tt = t - S[19];
    return {cam: [0.001, 10.5, 2.6], look: [0, 0, 0], fov: 36,
      pose: {speeds: [1, 0.55, 0.55, 1], hi: [1, 0, 0, 1], hiColor: SPIN_CW, pos: HOVER, rot: [0, 0.4 * tt * tt * 0.5, 0], arcs: true}};
  }
  // 64.47 – 65.46 "And the flip?" camera swoops to the hero angle
  const flipYaw = 0.6;
  if (t < S[21]) {
    const k = seg(t, S[20], S[21]);
    return {cam: L3([0.001, 10.5, 2.6], [1.0, -2.6, 9.8], k), look: L3([0, 0, 0], [0, -0.2, 0], k), fov: 34, pose: {speeds: [1, 1, 1, 1], pos: L3(HOVER, [0, -0.2, 0], k), rot: [0, lerp(1.4, flipYaw, k), 0]}};
  }
  // 65.46 – 69.02 jump, cut one side, blast the other → roll
  if (t < S[22]) {
    const up = seg(t, S[21], S[21] + 1.2);
    const roll = lerp(0, PI * 0.85, seg(t, S[21] + 1.3, S[22]));
    const cut = t > S[21] + 1.3;
    return {cam: L3([1.0, -2.6, 9.8], [1.0, -2.6, 9.8], 0), look: [0, lerp(-0.2, 0.1, up), 0], fov: 34,
      pose: {speeds: cut ? [0.03, 1, 0.03, 1] : [1, 1, 1, 1], hi: cut ? [0, 1, 0, 1] : [0, 0, 0, 0], pos: [0, lerp(-0.2, 0.6, up), 0], rot: [lerp(0, 0.15, up), flipYaw, roll], airflow: !cut}};
  }
  // 69.02 – 72.8 upside down, motors almost off (matches the cold open)
  if (t < S[23]) {
    const k = (t - S[22]) / (S[23] - S[22]);
    return {cam: L3([1.0, -2.6, 9.8], [0.4, -2.0, 8.4], ease(k)), look: [0, -0.2, 0], fov: 34, pose: {...coldPose(lerp(PI * 0.85, PI * 0.97, k)), speeds: [0.04, 0.04, 0.04, 0.04]}};
  }
  // 72.8 – 76.28 all four back on, catch it
  if (t < S[24]) {
    const k = seg(t, S[23], S[23] + 1.6);
    return {cam: L3([0.4, -2.0, 8.4], [-4.0, 1.0, 9.6], seg(t, S[23], S[24])), look: [0, lerp(-0.2, 0.0, k), 0], fov: 36,
      pose: {speeds: [1, 1, 1, 1], pos: [0, lerp(0.6, 0.1, k), 0], rot: [lerp(0.15, 0, k), flipYaw, lerp(PI * 0.97, 2 * PI, k)], airflow: k > 0.7, gyroGlow: 1}};
  }
  // 76.28 – end hero hover
  const k = seg(t, S[24], DRONE_END);
  return {cam: L3([-4.0, 1.0, 9.6], [-5.2, 3.4, 11.6], k), look: [0, -0.2, 0], fov: 36, pose: {speeds: [1, 1, 1, 1], pos: [0, 0.1 + Math.sin(t * 1.4) * 0.04, 0], rot: [0.03, flipYaw - k * 0.4, 0.02], airflow: true}};
};

// integrated prop angles so speed changes never make the blades jump
const angleCache: number[][] = [];
const anglesAt = (f: number) => {
  for (let i = angleCache.length; i <= f; i++) {
    const prev = i === 0 ? [0, 0, 0, 0] : angleCache[i - 1];
    const sp = speedsAt(i / FPS);
    angleCache[i] = prev.map((a, j) => a - (0.06 + sp[j] * 2.0));
  }
  return angleCache[f];
};

// red arc around the body for the "body spins" beat
const YawArc = ({color}) => <group position={[0, 0.25, 0]}>
  <mesh rotation={[PI / 2, 0, 0]}><torusGeometry args={[2.7, 0.03, 8, 96, PI * 1.4]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
</group>;

// ---------------- 2D overlay ----------------
type Head = {t: number; e: number; lines: string[]; accent?: number; color?: string; size?: number; y?: number};
const HEADS: Head[] = [
  {t: 0, e: S[1], lines: ['This drone just', 'switched off', 'its motors.'], accent: 2},
  {t: S[1], e: S[2], lines: ["It's not falling.", "It's flipping."], accent: 1},
  {t: 7.7, e: S[3], lines: ['How does it', 'even fly?'], accent: 1},
  {t: S[3], e: S[4], lines: ['Each fan pushes', 'air down.'], accent: 1},
  {t: S[4], e: S[5], lines: ['Air goes down.', 'Drone goes up.'], accent: 1},
  {t: S[5], e: S[6], lines: ['But the body', 'wants to spin too.'], accent: 1, color: RED},
  {t: S[6], e: S[7], lines: ['Two spin this way.', 'Two spin that way.'], accent: -1},
  {t: S[7], e: S[8], lines: ['They cancel out.'], accent: 0},
  {t: S[8], e: S[9], lines: ['Each blade', 'is twisted.'], accent: 1},
  {t: S[9], e: S[10], lines: ['Steep in the middle.', 'Flat at the tip.'], accent: -1, size: 76},
  {t: S[10], e: S[11], lines: ['The tip moves faster,', 'so it needs less angle.'], accent: 1, size: 72},
  {t: S[11], e: S[12], lines: ['Why not a', 'metal plate?'], accent: 1},
  {t: S[12], e: S[13], lines: ['Heavy. And it', 'blocks the air.'], accent: 1, color: RED},
  {t: S[13], e: S[14], lines: ['An X is light,', 'strong, and', 'out of the way.'], accent: 2},
  {t: S[14], e: S[15], lines: ['The brain:', 'a tiny gyro chip.'], accent: 1},
  {t: S[15], e: S[16], lines: ['It checks its balance', 'up to 8,000 times', 'a second.'], accent: 1, size: 76},
  {t: S[16], e: S[17], lines: ['Forward?', 'Back fans speed up.'], accent: 1},
  {t: S[17], e: S[18], lines: ['It tilts.', 'The push points forward.'], accent: 1, size: 78},
  {t: S[18], e: S[19], lines: ['Backward?', 'Front fans speed up.'], accent: 1},
  {t: S[19], e: S[20], lines: ['To turn: one pair', 'speeds up.'], accent: 1},
  {t: S[20], e: S[21], lines: ['And the flip?'], accent: 0},
  {t: S[21], e: S[22], lines: ['Jump. Cut one side.', 'Blast the other.'], accent: 1},
  {t: S[22], e: S[23], lines: ['Upside down.', 'Motors almost off.'], accent: 1, color: RED},
  {t: S[23], e: S[24], lines: ['All four back on.', 'Caught.'], accent: 1},
  {t: S[24], e: DRONE_END - 0.1, lines: ['Now you know.'], accent: 0},
];

const Headline: React.FC<{h: Head; t: number}> = ({h, t}) => {
  const lt = t - h.t;
  const out = interpolate(t, [h.e - 0.18, h.e], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const size = h.size || 92;
  return <div style={{position: 'absolute', top: h.y || 1360, left: 80, right: 80, opacity: out}}>
    {h.lines.map((l, i) => {
      const k = interpolate(lt, [i * 0.12, i * 0.12 + 0.35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
      return <div key={i} style={{overflow: 'hidden'}}><div style={{fontFamily: F.A, fontWeight: 800, fontSize: size, lineHeight: 1.05, letterSpacing: -2, color: i === h.accent ? (h.color || ACCENT) : '#fff', transform: `translateY(${(1 - k) * 100}%)`, textShadow: '0 4px 40px rgba(0,0,0,0.6)'}}>{l}</div></div>;
    })}
  </div>;
};

const Tag: React.FC<{x: number; y: number; title: string; sub?: string; dx?: number; dy?: number; k?: number; color?: string}> = ({x, y, title, sub, dx = 140, dy = -120, k = 1, color = ACCENT}) => {
  const tx = Math.min(W - 360, Math.max(360, x + dx * k)), ty = Math.max(260, y + dy * k);
  const right = dx > 0;
  return <div style={{opacity: k}}>
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      <circle cx={x} cy={y} r={7} fill={color} />
      <circle cx={x} cy={y} r={16 + (1 - k) * 20} fill="none" stroke={color} strokeWidth={2} opacity={0.6} />
      <polyline points={`${x},${y} ${tx},${ty} ${tx + (right ? 40 : -40)},${ty}`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={2} />
    </svg>
    <div style={{position: 'absolute', top: ty - 44, left: right ? tx + 50 : undefined, right: right ? undefined : W - tx + 50, textAlign: right ? 'left' : 'right'}}>
      <div style={{fontFamily: F.M, fontSize: 30, fontWeight: 700, color: '#fff', letterSpacing: 2}}>{title}</div>
      {sub && <div style={{fontFamily: F.M, fontSize: 24, color: 'rgba(255,255,255,0.62)', marginTop: 6}}>{sub}</div>}
    </div>
  </div>;
};

const HUD: React.FC<{t: number; on: boolean; label?: string}> = ({t, on, label}) => {
  const blink = Math.floor(t * 3) % 2 === 0;
  return <div style={{position: 'absolute', top: 150, right: 64, textAlign: 'right', fontFamily: F.M, fontSize: 26, letterSpacing: 3}}>
    <div style={{color: on ? ACCENT : RED, opacity: on || blink ? 1 : 0.35}}>● {label || (on ? 'MOTORS: ON' : 'MOTORS: OFF')}</div>
  </div>;
};

const Rewind: React.FC<{t: number}> = ({t}) => {
  const k = interpolate(t, [S[2], S[2] + 0.1, 7.5, 7.7], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (k <= 0) return null;
  const jitter = Math.sin(t * 90) * 8;
  return <AbsoluteFill style={{opacity: k}}>
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 6px)', transform: `translateY(${jitter}px)`}} />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 0 9999px rgba(0,230,118,0.06)'}} />
    <div style={{position: 'absolute', top: 880, width: W, textAlign: 'center', fontFamily: F.M, fontWeight: 700, fontSize: 64, letterSpacing: 14, color: '#fff'}}>
      <span style={{display: 'inline-block', width: 0, height: 0, borderTop: '22px solid transparent', borderBottom: '22px solid transparent', borderRight: '34px solid #fff', marginRight: 6, verticalAlign: 'middle'}} />
      <span style={{display: 'inline-block', width: 0, height: 0, borderTop: '22px solid transparent', borderBottom: '22px solid transparent', borderRight: '34px solid #fff', marginRight: 28, verticalAlign: 'middle'}} />
      REWIND
    </div>
  </AbsoluteFill>;
};

const Overlay: React.FC<{t: number; st: State}> = ({t, st}) => {
  const P = (p: V3) => project(p, st.cam, st.look, st.fov, W, H);
  const pose = st.pose;
  const wp = (p: V3) => P(worldPoint(p, pose.pos || [0, 0, 0], pose.rot || [0, 0, 0]));
  const tags: React.ReactNode[] = [];
  const fade = (a: number) => interpolate(t, [a, a + 0.35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  // blade labels
  if (t >= S[9] && t < S[10]) {
    const [rx, ry] = P(bladePt(0.2)), [tx, ty] = P(bladePt(0.92));
    tags.push(<Tag key="root" x={rx} y={ry} title="MIDDLE · STEEP" sub="about 30°" dx={-120} dy={-220} k={fade(S[9] + 0.2)} />);
    tags.push(<Tag key="tip" x={tx} y={ty} title="TIP · FLAT" sub="about 8°" dx={120} dy={-200} k={fade(S[9] + 1.6)} />);
  }
  if (t >= S[10] + 0.6 && t < S[11]) {
    const a = BLADE_A + (t - S[10]) * 0.9, r = 0.95;
    const [cx, cy] = P([FR.x + r * Math.cos(a), HOVER[1] + 0.22, FR.z - r * Math.sin(a)]);
    tags.push(<Tag key="fast" x={cx} y={cy} title="TIP" sub="travels ~5x farther each turn" dx={60} dy={-330} k={fade(S[10] + 0.6)} />);
  }
  if (t >= S[12] && t < S[13]) {
    const [px, py] = P([1.2, 0.25, 1.2]);
    tags.push(<Tag key="heavy" x={px} y={py} title="HEAVY" sub="more weight to lift" dx={-160} dy={180} k={fade(S[12] + 0.1)} color={RED} />);
    const [bx, by] = wp([MOTORS[1].x, 0.12, MOTORS[1].z]);
    tags.push(<Tag key="block" x={bx} y={by} title="BLOCKS THE AIR" sub="push hits the plate" dx={-60} dy={-300} k={fade(S[12] + 1.2)} color={RED} />);
  }
  if (t >= S[14] + 0.5 && t < S[16]) {
    const [gx, gy] = wp([0, 0.03, -0.05]);
    tags.push(<Tag key="gyro" x={gx} y={gy} title="GYRO CHIP" sub="feels every tilt" dx={-120} dy={-300} k={fade(S[14] + 0.5)} />);
  }
  if (t >= S[16] && t < S[19]) {
    const fast = t < S[18] ? [2, 3] : [0, 1];
    fast.forEach((i) => {
      const [x, y] = wp([MOTORS[i].x, 0.3, MOTORS[i].z]);
      tags.push(<Tag key={`f${i}${fast[0]}`} x={x} y={y} title="FASTER" dx={i % 2 ? 90 : -90} dy={-200 - (i % 2) * 70} k={fade(t < S[18] ? S[16] + 0.3 : S[18] + 0.3)} />);
    });
  }
  const counter = t >= S[15] && t < S[16] ? Math.floor(interpolate(t, [S[15], S[15] + 2.5], [0, 8000], {extrapolateRight: 'clamp'})) : null;
  const hudOff = t < S[2] || (t >= S[22] && t < S[23]);
  const hudOn = t >= S[23] && t < S[23] + 2.2;
  return <AbsoluteFill>
    {tags}
    {counter !== null && <div style={{position: 'absolute', top: 1180, width: W, textAlign: 'center', fontFamily: F.M, fontWeight: 700, fontSize: 120, color: ACCENT, textShadow: `0 0 40px ${ACCENT}88`}}>{counter.toLocaleString('en-US')}<span style={{fontSize: 44, color: 'rgba(255,255,255,0.7)'}}> /sec</span></div>}
    {(hudOff || hudOn) && <HUD t={t} on={hudOn} />}
    {HEADS.filter((h) => t >= h.t && t < h.e).map((h) => <Headline key={h.t} h={h} t={t} />)}
    {t >= S[24] + 1.0 && <div style={{position: 'absolute', top: 1500, left: 80, fontFamily: F.A, fontWeight: 700, fontSize: 50, color: 'rgba(255,255,255,0.75)', opacity: fade(S[24] + 1.0)}}>What should I explain next?</div>}
    <Rewind t={t} />
  </AbsoluteFill>;
};

const BG = duskBg();
export const DroneReel: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const st = direct(t);
  const angles = anglesAt(f);
  // quick flash on hard cuts
  const cutFlash = S.slice(1, 24).reduce((m, c) => Math.max(m, interpolate(t, [c, c + 0.12], [0.22, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * (t >= c ? 1 : 0)), 0);
  return <AbsoluteFill style={{background: '#030508'}}>
    <Studio cam={st.cam} look={st.look} fov={st.fov} floor={!!st.floor} bloom={st.soft ? 0.5 : 1.0} rim={st.soft ? '#9fb4c8' : undefined} bg={BG}>
      <Drone t={t} angles={st.pose.angles || angles} {...st.pose} />
      {st.extras}
    </Studio>
    <Brand />
    <Overlay t={t} st={st} />
    <AbsoluteFill style={{background: '#fff', opacity: cutFlash, pointerEvents: 'none'}} />
    <Audio src={staticFile('vo_drone2.mp3')} />
    <Audio src={staticFile('drone2_bed.wav')} />
  </AbsoluteFill>;
};
