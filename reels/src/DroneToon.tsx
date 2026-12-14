// @ts-nocheck  (three.js JSX elements; types come from @react-three/fiber at runtime)
import React from 'react';
import '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';

// Cute cartoon quadcopter. Orange props spin clockwise, blue props counter-clockwise.
export const ORANGE = '#ff8a3d', BLUE = '#3da5ff';
export type Toon = {
  speeds: [number, number, number, number]; // FL, FR, BL, BR  (0..1)
  x?: number; z?: number; y?: number; pitch?: number; roll?: number; yaw?: number;
  eyes?: 'happy' | 'dizzy' | 'wide' | 'focus';
  gyro?: number; // 0..1 how visible the gyro "inner ear" is
  arrows?: boolean;
  spinArrows?: boolean;
};
const MOTORS = [
  {x: -1.25, z: -1.25, dir: 1},
  {x: 1.25, z: -1.25, dir: -1},
  {x: -1.25, z: 1.25, dir: -1},
  {x: 1.25, z: 1.25, dir: 1},
];

const Prop = ({t, dir, sp}) => {
  const color = dir === 1 ? ORANGE : BLUE;
  return <group rotation={[0, dir * -t * (5 + sp * 26), 0]}>
    {[0, Math.PI / 2].map((r) => <group key={r} rotation={[0, r, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.11, 1.3, 6, 12]} /><meshToonMaterial color={color} /></mesh>
    </group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.85, 40]} /><meshBasicMaterial color={color} transparent opacity={0.1 + sp * 0.35} /></mesh>
  </group>;
};

const Eyes = ({kind, t}) => {
  const blink = Math.abs(Math.sin(t * 0.9)) > 0.985 ? 0.12 : 1;
  const h = kind === 'wide' ? 1.3 : kind === 'focus' ? 0.55 : 1;
  return <group position={[0, 0.02, 0.78]}>
    {/* dark visor "screen" */}
    <mesh scale={[1.25, 0.62, 0.5]}><sphereGeometry args={[0.6, 32, 32]} /><meshToonMaterial color="#1b2330" /></mesh>
    {[-0.27, 0.27].map((x, i) => <group key={i} position={[x, 0.03, 0.29]}>
      {kind === 'dizzy'
        ? <mesh rotation={[0, 0, t * 12 * (i ? 1 : -1)]}><torusGeometry args={[0.1, 0.03, 8, 24, Math.PI * 1.6]} /><meshBasicMaterial color="#7cf5a8" /></mesh>
        : <mesh scale={[1, h * blink, 0.4]}><sphereGeometry args={[0.12, 20, 20]} /><meshBasicMaterial color="#7cf5a8" /></mesh>}
    </group>)}
    {kind === 'happy' ? <mesh position={[0, -0.16, 0.29]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.1, 0.022, 8, 20, Math.PI]} /><meshBasicMaterial color="#7cf5a8" /></mesh> : null}
  </group>;
};

const Gyro = ({t, v, pitch, roll}) => v <= 0 ? null : <group position={[0, 0.95, 0]} scale={0.5 * v}>
  <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, 0.07, 12, 48]} /><meshToonMaterial color="#ffd24d" /></mesh>
  <group rotation={[pitch * 2, 0, 0]}><mesh><torusGeometry args={[0.82, 0.07, 12, 48]} /><meshToonMaterial color="#ff5d7a" /></mesh></group>
  <group rotation={[0, 0, roll * 2]}><mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.64, 0.07, 12, 48]} /><meshToonMaterial color="#3da5ff" /></mesh></group>
  <mesh rotation={[0, t * 8, 0]}><sphereGeometry args={[0.3, 20, 20]} /><meshToonMaterial color="#7cf5a8" /></mesh>
</group>;

export const ToonDrone: React.FC<Toon> = ({speeds, x = 0, z = 0, y = 0, pitch = 0, roll = 0, yaw = 0, eyes = 'happy', gyro = 0, arrows, spinArrows}) => {
  const t = useCurrentFrame() / 30;
  return <group position={[x, y, z]} rotation={[pitch, yaw, roll]}>
    {/* round body */}
    <mesh scale={[1, 0.62, 1]}><sphereGeometry args={[0.95, 40, 40]} /><meshToonMaterial color="#f4f7fb" /></mesh>
    <mesh position={[0, 0.42, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.6, 32, 32]} /><meshToonMaterial color="#00d26a" /></mesh>
    <Eyes kind={eyes} t={t} />
    {/* chunky arms */}
    {[Math.PI / 4, -Math.PI / 4].map((r) => <group key={r} rotation={[0, r, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.13, 3.2, 6, 12]} /><meshToonMaterial color="#00d26a" /></mesh>
    </group>)}
    {MOTORS.map((m, i) => <group key={i} position={[m.x, 0.05, m.z]}>
      <mesh><cylinderGeometry args={[0.26, 0.3, 0.38, 24]} /><meshToonMaterial color="#26313f" /></mesh>
      <group position={[0, 0.26, 0]}><Prop t={t} dir={m.dir} sp={speeds[i]} /></group>
      {spinArrows ? <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, t * m.dir * -4]}><torusGeometry args={[0.95, 0.05, 8, 32, Math.PI * 1.4]} /><meshBasicMaterial color={m.dir === 1 ? ORANGE : BLUE} /></mesh> : null}
      {arrows ? <group position={[0, -0.75 - speeds[i] * 0.5, 0]}>
        <mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.22, 0.5 + speeds[i] * 0.9, 16]} /><meshBasicMaterial color="#bfe6ff" transparent opacity={0.3 + speeds[i] * 0.5} /></mesh>
      </group> : null}
    </group>)}
    <Gyro t={t} v={gyro} pitch={pitch} roll={roll} />
  </group>;
};

const Cloud = ({x, y, z, s}) => <group position={[x, y, z]} scale={s}>
  {[[0, 0, 0, 1], [0.9, -0.1, 0, 0.75], [-0.9, -0.15, 0, 0.7], [0.4, 0.45, 0, 0.7]].map(([a, b, c, r], i) => <mesh key={i} position={[a, b, c]}><sphereGeometry args={[r, 20, 20]} /><meshToonMaterial color="#ffffff" /></mesh>)}
</group>;

export const ToonScene: React.FC<Toon & {clouds?: boolean; cam?: [number, number, number]; look?: [number, number, number]; children?: React.ReactNode}> = ({cam = [1.2, 3, 12], look = [0, 0.3, 0], children, clouds = true, ...p}) => {
  const {width, height} = useVideoConfig();
  const t = useCurrentFrame() / 30;
  return <ThreeCanvas width={width} height={height} camera={{position: cam, fov: 42}} onCreated={({camera}) => camera.lookAt(...look)}>
    <ambientLight intensity={1.1} />
    <directionalLight position={[4, 8, 5]} intensity={2.4} />
    {clouds ? <><Cloud x={-5 + Math.sin(t / 5)} y={3.5} z={-8} s={1.2} /><Cloud x={6} y={1.5} z={-10} s={1.5} /><Cloud x={-3} y={-2.5} z={-6} s={0.8} /></> : null}
    <ToonDrone {...p} />
    {/* soft ground shadow */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.6, 0]}><circleGeometry args={[1.6 - Math.min(1, (p.y ?? 0) * 0.25), 40]} /><meshBasicMaterial color="#0a3d6b" transparent opacity={0.18} /></mesh>
    {children}
  </ThreeCanvas>;
};

export const ToonTest: React.FC = () => <div style={{width: '100%', height: '100%', background: 'linear-gradient(180deg,#7fd3ff 0%,#c9f0ff 70%,#e9fbff 100%)'}}>
  <ToonScene speeds={[0.4, 0.4, 0.85, 0.85]} pitch={0.18} eyes="happy" gyro={1} arrows spinArrows />
</div>;
