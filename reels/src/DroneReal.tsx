// @ts-nocheck  (three.js JSX elements; types come from @react-three/fiber at runtime)
// Realistic studio drone for the explainer series: PBR materials, studio reflections, bloom.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import {useVideoConfig} from 'remotion';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

export const ACCENT = '#00e676';
export const ARM = 1.55; // motor distance from centre (diagonal)
export const MOTORS = [
  {x: -1, z: -1, dir: 1}, // front-left  CW
  {x: 1, z: -1, dir: -1}, // front-right CCW
  {x: -1, z: 1, dir: -1}, // back-left   CCW
  {x: 1, z: 1, dir: 1}, // back-right  CW
].map((m) => ({...m, x: (m.x * ARM) / Math.SQRT2, z: (m.z * ARM) / Math.SQRT2}));

// ---------- textures ----------
const carbonTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#111317';
  g.fillRect(0, 0, 256, 256);
  const s = 16;
  for (let y = 0; y < 256; y += s) for (let x = 0; x < 256; x += s) {
    const odd = ((x + y) / s) % 2;
    const grd = odd ? g.createLinearGradient(x, y, x + s, y) : g.createLinearGradient(x, y, x, y + s);
    grd.addColorStop(0, '#16181d'); grd.addColorStop(0.5, '#2b2f37'); grd.addColorStop(1, '#16181d');
    g.fillStyle = grd;
    g.fillRect(x + 1, y + 1, s - 2, s - 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---------- twisted propeller blade (the real thing: twist + taper + camber) ----------
const bladeGeometry = () => {
  const N = 28, M = 14, r0 = 0.1, R = 0.98;
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, r = r0 + (R - r0) * u;
    const chord = 0.2 * (1 - u * 0.55) * (u > 0.9 ? Math.sqrt(1 - ((u - 0.9) / 0.1) ** 2 * 0.85) : 1);
    const twist = THREE.MathUtils.degToRad(30 - 22 * u);
    for (let j = 0; j < 2 * M; j++) {
      const top = j < M, k = top ? j / (M - 1) : (j - M) / (M - 1);
      const sN = top ? k : 1 - k; // go along top then back along bottom
      const s = (sN - 0.5) * chord;
      const camber = 0.06 * chord * (1 - (2 * sN - 1) ** 2);
      const th = 0.018 * chord * Math.sqrt(Math.max(0, 1 - (2 * sN - 1) ** 2)) * (1.2 - u);
      const h = camber + (top ? th : -th);
      pos.push(r, s * Math.sin(twist) + h * Math.cos(twist), s * Math.cos(twist) - h * Math.sin(twist));
    }
  }
  const W = 2 * M;
  for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) {
    const a = i * W + j, b = i * W + ((j + 1) % W), c = (i + 1) * W + j, d = (i + 1) * W + ((j + 1) % W);
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
};

const useAssets = () => useMemo(() => ({
  blade: bladeGeometry(),
  body: new RoundedBoxGeometry(1.15, 0.34, 1.55, 6, 0.14),
  shell: new RoundedBoxGeometry(0.95, 0.2, 1.2, 6, 0.1),
  battery: new RoundedBoxGeometry(0.62, 0.24, 1.0, 4, 0.05),
  carbon: carbonTex(),
}), []);

// ---------- parts ----------
const Prop = ({A, dir, angle, blur, xray, hi = 0, hiColor = ACCENT}) => {
  const bladeMat = <meshPhysicalMaterial color="#1a1d22" roughness={0.35} metalness={0.1} clearcoat={0.6} side={THREE.DoubleSide} transparent opacity={xray ? 0.35 : 1 - blur * 0.85} />;
  const ghosts = blur > 0.05 ? [0.12, 0.24, 0.36, 0.48] : [];
  return <group scale={[1, 1, dir]}>
    <group rotation={[0, angle, 0]}>
      {[0, Math.PI].map((r) => <group key={r} rotation={[0, r, 0]}>
        <mesh geometry={A.blade} castShadow>{bladeMat}</mesh>
        <mesh position={[0.93, 0.004, 0]} rotation={[0, 0, 0]}><boxGeometry args={[0.08, 0.012, 0.075]} /><meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={blur > 0.3 ? 0.4 : 0.15} transparent opacity={1 - blur * 0.7} /></mesh>
      </group>)}
      {ghosts.map((g, i) => <group key={i} rotation={[0, -g * dir, 0]}>
        {[0, Math.PI].map((r) => <group key={r} rotation={[0, r, 0]}><mesh geometry={A.blade}><meshBasicMaterial color="#2a2f38" transparent opacity={blur * 0.13} side={THREE.DoubleSide} depthWrite={false} /></mesh></group>)}
      </group>)}
    </group>
    {/* motion disc */}
    {blur > 0.05 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <ringGeometry args={[0.12, 0.99, 64]} />
      <meshBasicMaterial color="#8a96a8" transparent opacity={blur * 0.07} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>}
    {blur > 0.05 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
      <ringGeometry args={[0.9, 0.97, 64]} />
      <meshBasicMaterial color={hi > 0.05 ? hiColor : ACCENT} transparent opacity={blur * 0.12 + hi * 0.75} depthWrite={false} side={THREE.DoubleSide} toneMapped={hi < 0.05} />
    </mesh>}
    {/* spinner cap */}
    <mesh position={[0, 0.05, 0]}><sphereGeometry args={[0.085, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#8d939c" metalness={0.8} roughness={0.45} /></mesh>
  </group>;
};

const Motor = ({xray, power}) => <group>
  {/* bell */}
  <mesh position={[0, -0.02, 0]} castShadow><cylinderGeometry args={[0.17, 0.18, 0.2, 40, 1, xray]} /><meshStandardMaterial color="#2a2d33" metalness={0.9} roughness={0.28} transparent={xray} opacity={xray ? 0.18 : 1} /></mesh>
  {[0, 1, 2].map((i) => <mesh key={i} position={[0, -0.08 + i * 0.06, 0]}><torusGeometry args={[0.178, 0.006, 8, 48]} /><meshStandardMaterial color="#9aa3af" metalness={1} roughness={0.25} /></mesh>)}
  {/* copper windings (visible in x-ray) */}
  {xray && Array.from({length: 12}).map((_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return <mesh key={i} position={[Math.cos(a) * 0.11, -0.02, Math.sin(a) * 0.11]} rotation={[0, -a, 0]}>
      <boxGeometry args={[0.05, 0.15, 0.035]} />
      <meshStandardMaterial color="#c9752f" metalness={0.8} roughness={0.35} emissive="#ff7a1a" emissiveIntensity={0.25 + power * 1.6} />
    </mesh>;
  })}
  <mesh position={[0, -0.15, 0]}><cylinderGeometry args={[0.13, 0.15, 0.08, 32]} /><meshStandardMaterial color="#15171b" metalness={0.6} roughness={0.4} /></mesh>
</group>;

const Arm = ({A, m, xray}) => {
  const ang = Math.atan2(m.x, m.z);
  return <group rotation={[0, ang, 0]}>
    <mesh position={[0, -0.04, ARM / 2 + 0.05]} castShadow>
      <boxGeometry args={[0.16, 0.05, ARM - 0.05]} />
      <meshPhysicalMaterial map={A.carbon} color="#ffffff" roughness={0.38} metalness={0.3} clearcoat={1} clearcoatRoughness={0.15} transparent={xray} opacity={xray ? 0.22 : 1} />
    </mesh>
    {/* motor mount */}
    <mesh position={[0, -0.06, ARM]}><cylinderGeometry args={[0.2, 0.2, 0.04, 32]} /><meshStandardMaterial color="#1b1e23" metalness={0.5} roughness={0.4} transparent={xray} opacity={xray ? 0.3 : 1} /></mesh>
  </group>;
};

const Internals = ({t, gyroGlow}) => <group>
  {/* flight controller board */}
  <mesh position={[0, 0.0, -0.05]}><boxGeometry args={[0.52, 0.025, 0.52]} /><meshStandardMaterial color="#0d4f2c" roughness={0.6} metalness={0.2} emissive="#0d4f2c" emissiveIntensity={0.3} /></mesh>
  {[[-0.14, -0.15], [0.14, -0.15], [-0.14, 0.08], [0.15, 0.1]].map(([x, z], i) => <mesh key={i} position={[x, 0.025, z - 0.05]}><boxGeometry args={[0.1, 0.03, 0.1]} /><meshStandardMaterial color="#111" roughness={0.4} metalness={0.5} /></mesh>)}
  {/* the gyro chip */}
  <mesh position={[0, 0.03, -0.05]}><boxGeometry args={[0.13, 0.035, 0.13]} /><meshStandardMaterial color="#0a0a0a" emissive={ACCENT} emissiveIntensity={0.3 + gyroGlow * (2.5 + Math.sin(t * 8) * 0.8)} /></mesh>
  {/* battery */}
  <mesh position={[0, 0.27, 0.05]}><boxGeometry args={[0.5, 0.18, 0.86]} /><meshStandardMaterial color="#2b3440" roughness={0.5} metalness={0.3} transparent opacity={0.55} /></mesh>
  {/* wires to each motor */}
  {MOTORS.map((m, i) => {
    const len = ARM - 0.25, ang = Math.atan2(m.x, m.z);
    return <group key={i} rotation={[0, ang, 0]}>
      <mesh position={[0, -0.03, 0.25 + len / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.012, len, 8]} /><meshStandardMaterial color="#d33" emissive="#ff3b3b" emissiveIntensity={0.6} /></mesh>
    </group>;
  })}
</group>;

// Downwash: glowing streaks falling under each spinning prop
const gradTex = (() => { let t; return () => {
  if (t) return t;
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.12, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256); t = new THREE.CanvasTexture(c); return t; }; })();
// Downwash: a soft column of pushed air under each prop + pressure rings sliding down
const Airflow = ({t, speeds, blocked = false}) => <group>
  {MOTORS.map((m, mi) => {
    const sp = speeds[mi];
    if (sp < 0.08) return null;
    return <group key={mi} position={[m.x, 0.1, m.z]}>
      {(blocked ? [0, 1, 2] : [0, 1]).map((i) => {
        const ph = (t * (0.9 + sp) + i / 2 + mi * 0.13) % 1;
        return <mesh key={i} position={[0, blocked ? 0.18 - ph * 0.1 : -0.15 - ph * 2.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[blocked ? 0.6 + ph * 0.9 : 0.95 + ph * 0.4, blocked ? 0.012 : 0.006, 6, 64]} />
          <meshBasicMaterial color={blocked ? '#ff4d4d' : '#9feaff'} transparent opacity={Math.sin(ph * Math.PI) * (blocked ? 0.6 : 0.2) * sp} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>;
      })}
    </group>;
  })}
</group>;

// Glowing curved arrow that shows which way a prop spins
export const SPIN_CW = '#00e676', SPIN_CCW = '#4fc3ff';
const SpinArc = ({dir, t}) => {
  const col = dir === 1 ? SPIN_CW : SPIN_CCW, arc = 2.2;
  return <group rotation={[0, -dir * t * 1.5, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.12, 0.022, 8, 64, arc]} /><meshBasicMaterial color={col} toneMapped={false} /></mesh>
    <group rotation={[0, dir === 1 ? -arc : 0, 0]}>
      <mesh position={[1.12, 0, 0]} rotation={[0, 0, dir === 1 ? Math.PI : 0]}><coneGeometry args={[0.07, 0.2, 16]} /><meshBasicMaterial color={col} toneMapped={false} /></mesh>
    </group>
  </group>;
};

export type Pose = {
  t: number; // seconds (drives spin)
  speeds?: [number, number, number, number]; // 0..1
  pos?: [number, number, number];
  rot?: [number, number, number]; // pitch(x), yaw(y), roll(z)
  xray?: number; // 0..1
  airflow?: boolean;
  gyroGlow?: number;
  lights?: boolean;
  arcs?: boolean;
  angles?: number[]; // explicit prop angles (integrated by the director)
  dirs?: number[]; // override spin directions (for the 'all same way' demo)
  hi?: number[]; // highlight ring per prop 0..1
  hiColor?: string;
  plate?: number; // 0..1 metal plate instead of X
  blocked?: boolean;
};

export const Drone: React.FC<Pose> = ({t, speeds = [1, 1, 1, 1], pos = [0, 0, 0], rot = [0, 0, 0], xray = 0, airflow = false, gyroGlow = 0, lights = true, arcs = false, angles, dirs, hi = [0, 0, 0, 0], hiColor = ACCENT, plate = 0, blocked = false}) => {
  const A = useAssets();
  const X = xray > 0.5;
  return <group position={pos} rotation={[rot[0], rot[1], rot[2], 'YXZ']}>
    {/* body */}
    <mesh geometry={A.body} castShadow>
      <meshPhysicalMaterial color="#1c1f24" roughness={0.32} metalness={0.4} clearcoat={1} clearcoatRoughness={0.12} transparent={X} opacity={X ? 0.12 : 1} depthWrite={!X} />
    </mesh>
    {X && <lineSegments><edgesGeometry args={[A.body, 25]} /><lineBasicMaterial color={ACCENT} transparent opacity={0.7} /></lineSegments>}
    {!X && <mesh geometry={A.shell} position={[0, 0.17, 0.02]}><meshPhysicalMaterial map={A.carbon} roughness={0.3} metalness={0.3} clearcoat={1} /></mesh>}
    {!X && [-0.3, -0.15, 0, 0.15, 0.3].map((z) => <mesh key={z} position={[0, 0.275, z + 0.1]}><boxGeometry args={[0.6, 0.012, 0.035]} /><meshStandardMaterial color="#0a0b0d" roughness={0.8} /></mesh>)}
    {!X && [-1, 1].map((sx) => <group key={sx}>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[sx * 0.578, 0.02, -0.3 + i * 0.12]}><boxGeometry args={[0.012, 0.12, 0.06]} /><meshStandardMaterial color="#07080a" roughness={0.9} /></mesh>)}</group>)}
    {!X && lights && <mesh position={[0, 0.0, 0.79]}><boxGeometry args={[0.5, 0.022, 0.01]} /><meshStandardMaterial color="#ff2a2a" emissive="#ff2a2a" emissiveIntensity={1.2} /></mesh>}
    {/* brand stripe + front camera */}
    {!X && lights && <mesh position={[0, 0.02, -0.785]}><boxGeometry args={[0.7, 0.03, 0.01]} /><meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={1.2} /></mesh>}
    <group position={[0, -0.12, -0.86]}>
      <mesh><sphereGeometry args={[0.13, 32, 32]} /><meshPhysicalMaterial color="#101215" metalness={0.6} roughness={0.15} clearcoat={1} transparent={X} opacity={X ? 0.25 : 1} /></mesh>
      <mesh position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 0.04, 32]} /><meshPhysicalMaterial color="#0a1a2a" metalness={1} roughness={0.05} clearcoat={1} emissive="#123a66" emissiveIntensity={0.4} /></mesh>
    </group>
    {X && <Internals t={t} gyroGlow={gyroGlow} />}
    {MOTORS.map((m, i) => {
      const sp = speeds[i];
      const d = dirs ? dirs[i] : m.dir;
      const angle = angles ? angles[i] * d : d * -t * (2 + sp * 60);
      return <group key={i}>
        <Arm A={A} m={m} xray={X} />
        <group position={[m.x, 0.12, m.z]}>
          <Motor xray={X} power={sp} />
          {arcs && <group position={[0, 0.12, 0]}><SpinArc dir={d} t={t} /></group>}
          <group position={[0, 0.1, 0]}><Prop A={A} dir={d} angle={angle} blur={Math.min(1, sp * 1.3)} xray={X} hi={hi[i]} hiColor={hiColor} /></group>
          {/* arm LEDs: white front, red back */}
          {lights && <mesh position={[0, -0.2, 0]}><sphereGeometry args={[0.035, 16, 16]} /><meshStandardMaterial color={m.z < 0 ? '#ffffff' : '#ff2a2a'} emissive={m.z < 0 ? '#ffffff' : '#ff2a2a'} emissiveIntensity={1.4} /></mesh>}
        </group>
      </group>;
    })}
    {airflow && <Airflow t={t} speeds={speeds} blocked={blocked} />}
    {plate > 0.01 && <group scale={[plate, 1, plate]}>
      <mesh position={[0, 0.05, 0]} castShadow><boxGeometry args={[3.5, 0.06, 3.5]} /><meshPhysicalMaterial color="#9aa1ab" metalness={1} roughness={0.32} clearcoat={0.4} /></mesh>
      {[-1, 1].map((a) => [-1, 1].map((b) => <mesh key={`${a}${b}`} position={[a * 1.4, 0.085, b * 1.4]}><cylinderGeometry args={[0.05, 0.05, 0.02, 16]} /><meshStandardMaterial color="#5c636d" metalness={1} roughness={0.3} /></mesh>))}
    </group>}
  </group>;
};

// ---------- studio: lighting, reflections, bloom ----------
const Post = ({bloom = 0.9}) => {
  const {gl, scene, camera, size} = useThree();
  const composer = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, {samples: 4, type: THREE.HalfFloatType});
    const c = new EffectComposer(gl, rt);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width, size.height), bloom * 0.7, 0.4, 0.9));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height, bloom]);
  useFrame(() => composer.render(), 1);
  return null;
};

const Env = ({bg}) => {
  const {gl, scene} = useThree();
  useMemo(() => { if (bg) { const t = new THREE.CanvasTexture(bg()); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; } }, [bg, scene]);
  useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl, scene]);
  return null;
};

const CamRig = ({pos, look, fov}) => {
  const {camera} = useThree();
  camera.position.set(...pos);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...look);
  return null;
};

export const Studio: React.FC<{cam: [number, number, number]; look?: [number, number, number]; fov?: number; floor?: boolean; bg?: () => HTMLCanvasElement; bloom?: number; rim?: string; children: React.ReactNode}> = ({cam, look = [0, 0, 0], fov = 32, floor = true, bloom = 0.9, rim = ACCENT, bg, children}) => {
  const {width, height} = useVideoConfig();
  return <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true}} camera={{fov, near: 0.1, far: 100}} shadows>
    <Env bg={bg} />
    <CamRig pos={cam} look={look} fov={fov} />
    {!bg && <fog attach="fog" args={['#05070a', 9, 26]} />}
    <ambientLight intensity={0.08} />
    <spotLight position={[2, 7, 3]} angle={0.5} penumbra={0.9} intensity={60} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} color="#ffffff" />
    <directionalLight position={[-5, 2, -4]} intensity={2.2} color={rim} />
    <directionalLight position={[5, 1, -3]} intensity={1.2} color="#6fa8ff" />
    {floor && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.2, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#0b0d10" roughness={0.55} metalness={0.6} />
    </mesh>}
    {children}
    <Post bloom={bloom} />
  </ThreeCanvas>;
};

// Helper so HTML labels can follow 3D points (same maths as the canvas camera)
export const project = (p: [number, number, number], cam: [number, number, number], look: [number, number, number], fov: number, w: number, h: number) => {
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 100);
  c.position.set(...cam); c.lookAt(...look); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h];
};

// Out-of-focus dusk city, drawn once as the scene background (fake depth of field)
export const duskBg = (glow = '#0f3a4a') => () => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1920);
  gr.addColorStop(0, '#02050a'); gr.addColorStop(0.45, '#061019'); gr.addColorStop(0.72, glow); gr.addColorStop(1, '#0a1316');
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  g.filter = 'blur(22px)';
  const tow = [[60, 1250, 70], [150, 1120, 90], [260, 1290, 60], [340, 980, 46], [400, 1200, 110], [540, 1310, 80], [640, 1060, 70], [730, 1240, 90], [840, 1150, 64], [930, 1290, 100], [1010, 1200, 70]];
  g.fillStyle = '#04080c';
  tow.forEach(([x, y, w]) => g.fillRect(x - w / 2, y, w, 1920 - y));
  for (let i = 0; i < 60; i++) {
    const x = (i * 137) % 1080, y = 1100 + ((i * 71) % 520), r = 8 + ((i * 29) % 30);
    g.globalAlpha = 0.25 + ((i * 13) % 50) / 100;
    g.fillStyle = i % 4 === 0 ? '#ffb45a' : i % 3 === 0 ? '#7fd3ff' : '#ffd9a0';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1; g.filter = 'none';
  return c;
};

// 3D arrow from a point along a direction
export const Arrow3D: React.FC<{from: [number, number, number]; dir: [number, number, number]; len: number; color?: string; w?: number}> = ({from, dir, len, color = ACCENT, w = 0.05}) => {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize()), [dir[0], dir[1], dir[2]]);
  if (len < 0.05) return null;
  return <group position={from} quaternion={q}>
    <mesh position={[0, len / 2 - 0.12, 0]}><cylinderGeometry args={[w, w, Math.max(0.01, len - 0.24), 16]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
    <mesh position={[0, len - 0.12, 0]}><coneGeometry args={[w * 2.6, 0.28, 24]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
  </group>;
};
// world position of a point given in drone-local space
export const worldPoint = (p: [number, number, number], pos: [number, number, number], rot: [number, number, number]) => {
  const v = new THREE.Vector3(...p).applyEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ'));
  return [v.x + pos[0], v.y + pos[1], v.z + pos[2]] as [number, number, number];
};
