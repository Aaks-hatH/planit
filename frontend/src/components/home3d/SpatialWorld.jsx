/**
 * SpatialWorld: the navigable 3D canvas for the PlanIt homepage.
 * A camera flies along a spline past the four PlanIt product cards (click one to start it).
 * Restyled to match the rest of the page: near-black space, hairline card edges, soft tone glow,
 * a faint floor grid, sparse stars and a few quiet wire frames. Camera position is driven by page
 * scroll (progressRef) plus a little pointer parallax.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

const BG = '#050507';
const TONE = { lav: '#8a96ff', pk: '#ff7ac6', mn: '#6ff0c0', hl: '#ffd75e' };
const N = 4;
const STEP = 24;
const cardPos = (i) => new THREE.Vector3(i % 2 ? 5.4 : -5.4, i % 2 ? 0.8 : -0.4, -STEP * (i + 1));
const SANS = '"Hanken Grotesk", -apple-system, "SF Pro Display", system-ui, sans-serif';
const DISPLAY = 'Unbounded, "Hanken Grotesk", system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, Menlo, monospace';

function wrap(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const words = text.split(' ');
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y); y += lh; line = w; n += 1;
      if (n >= maxLines) return y;
    } else line = t;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

function drawCard(path, i) {
  const W = 640, H = 820;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const tone = TONE[path.tone] || '#8a96ff';
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#12131b'); g.addColorStop(1, '#08080c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // soft tone glow, top corner
  const rg = x.createRadialGradient(W * 0.85, 0, 0, W * 0.85, 0, W * 0.9);
  rg.addColorStop(0, `${tone}38`); rg.addColorStop(1, `${tone}00`);
  x.fillStyle = rg; x.fillRect(0, 0, W, H);
  // hairline frame
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.strokeRect(1, 1, W - 2, H - 2);
  // index + tag
  x.fillStyle = 'rgba(255,255,255,.38)'; x.font = `500 22px ${MONO}`;
  x.fillText(`0${i + 1} / 0${N}`, 48, 84);
  x.fillStyle = tone; x.beginPath(); x.arc(52, 138, 6, 0, 6.3); x.fill();
  x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `500 22px ${MONO}`;
  x.fillText(path.tag.toUpperCase(), 70, 146);
  // name
  x.fillStyle = '#fff'; x.font = `700 64px ${DISPLAY}`;
  try { x.letterSpacing = '-3px'; } catch { /* older canvas */ }
  x.fillText(path.name, 46, 262);
  try { x.letterSpacing = '0px'; } catch { /* older canvas */ }
  // headline + copy
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `500 30px ${SANS}`;
  const endY = wrap(x, `${path.h[0]} ${path.h[1]}`, 48, 338, W - 96, 40, 3);
  x.fillStyle = 'rgba(255,255,255,.52)'; x.font = `400 24px ${SANS}`;
  wrap(x, path.p, 48, endY + 22, W - 96, 34, 5);
  // chips
  let cx = 48, cy = H - 196;
  x.font = `500 21px ${SANS}`;
  path.who.forEach((w) => {
    const tw = x.measureText(w).width + 32;
    if (cx + tw > W - 48) { cx = 48; cy += 52; }
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1.5;
    x.beginPath(); x.roundRect(cx, cy, tw, 40, 20); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(w, cx + 16, cy + 27);
    cx += tw + 10;
  });
  // footer
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(48, H - 82, W - 96, 1);
  x.fillStyle = tone; x.font = `600 26px ${SANS}`;
  x.fillText('Start free  \u2192', 48, H - 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function Card({ i, tex, path, onPick }) {
  const g = useRef();
  const [hover, setHover] = useState(false);
  const pos = useMemo(() => cardPos(i), [i]);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(4.6, 5.9)), []);
  const color = TONE[path.tone] || '#8a96ff';
  useFrame((s, dt) => {
    if (!g.current) return;
    const t = s.clock.elapsedTime;
    g.current.position.y = pos.y + Math.sin(t * 0.6 + i) * 0.14;
    const k = hover ? 1.05 : 1;
    g.current.scale.x += (k - g.current.scale.x) * Math.min(1, dt * 8);
    g.current.scale.y = g.current.scale.x;
  });
  return (
    <group ref={g} position={pos.toArray()} rotation={[0, i % 2 ? -0.28 : 0.28, 0]}
      onClick={(e) => { e.stopPropagation(); onPick?.(path); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
      <mesh position={[0, 0, -0.08]}><planeGeometry args={[6.2, 7.4]} /><meshBasicMaterial color={color} transparent opacity={hover ? 0.12 : 0.05} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <mesh><planeGeometry args={[4.6, 5.9]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <lineSegments geometry={edges}><lineBasicMaterial color={color} transparent opacity={hover ? 0.9 : 0.4} /></lineSegments>
    </group>
  );
}

const PHOTOS = [
  { src: '/media/home-story-1-room.webp', p: [-15, 3.4, -10], r: 0.3, s: 8 },
  { src: '/media/home-story-2-seating.webp', p: [15, 5, -34], r: -0.34, s: 9 },
  { src: '/media/home-story-3-doors.webp', p: [-16, -1.2, -58], r: 0.34, s: 9 },
  { src: '/media/home-story-4-night.webp', p: [16.5, 3, -82], r: -0.3, s: 9 },
  { src: '/media/planit-skyline.webp', p: [0, 7, -138], r: 0, s: 60 },
];

function Photos() {
  const tex = useTexture(PHOTOS.map((p) => p.src));
  useMemo(() => tex.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; }), [tex]);
  const refs = useRef([]);
  useFrame((s) => {
    refs.current.forEach((m, i) => { if (m && i < 4) m.position.y = PHOTOS[i].p[1] + Math.sin(s.clock.elapsedTime * 0.4 + i * 2) * 0.3; });
  });
  return PHOTOS.map((p, i) => {
    const img = tex[i].image;
    const ar = img?.width && img?.height ? img.width / img.height : 16 / 10;
    return (
      <mesh key={p.src} ref={(m) => { refs.current[i] = m; }} position={p.p} rotation={[0, p.r, 0]}>
        <planeGeometry args={[p.s, p.s / ar]} />
        <meshBasicMaterial map={tex[i]} color={i === 4 ? '#4a5070' : '#7d84a6'} toneMapped={false} transparent opacity={i === 4 ? 0.4 : 0.5} />
      </mesh>
    );
  });
}

function Stars({ count }) {
  const geo = useMemo(() => {
    const a = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { a[i * 3] = (Math.random() - 0.5) * 120; a[i * 3 + 1] = (Math.random() - 0.5) * 50; a[i * 3 + 2] = 20 - Math.random() * 170; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g;
  }, [count]);
  return <points geometry={geo}><pointsMaterial color="#b4bcff" size={0.07} sizeAttenuation transparent opacity={0.6} depthWrite={false} /></points>;
}

function Wires({ count }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    p: [(Math.random() - 0.5) * 34, (Math.random() - 0.5) * 14, -8 - Math.random() * 125],
    s: 0.7 + Math.random() * 1.8, k: Math.random() * 3, c: i % 4 === 0 ? '#b18cff' : '#7c8cff',
  })), [count]);
  const edge = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1.6, 1)), []);
  const refs = useRef([]);
  useFrame((s) => { refs.current.forEach((m, i) => { if (m) { m.rotation.y = s.clock.elapsedTime * 0.12 + items[i].k; m.rotation.x = s.clock.elapsedTime * 0.06 + items[i].k; } }); });
  return items.map((it, i) => (
    <lineSegments key={i} ref={(m) => { refs.current[i] = m; }} geometry={edge} position={it.p} scale={it.s}>
      <lineBasicMaterial color={it.c} transparent opacity={0.22} />
    </lineSegments>
  ));
}

function Rig({ progressRef, mobile, onDepth }) {
  const sp = useRef(0);
  const camCurve = useMemo(() => {
    const pts = [new THREE.Vector3(0, 1.2, 12)];
    for (let i = 0; i < N; i++) { const c = cardPos(i); pts.push(new THREE.Vector3(c.x * 0.3, c.y + 0.6, c.z + (mobile ? 11 : 9.5))); }
    pts.push(new THREE.Vector3(0, 2, -STEP * N - 14));
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  }, [mobile]);
  const lookCurve = useMemo(() => {
    const pts = [new THREE.Vector3(0, 1, -4)];
    for (let i = 0; i < N; i++) { const c = cardPos(i); pts.push(new THREE.Vector3(c.x - (mobile ? 0 : 2.2), c.y - (mobile ? 1.5 : 0), c.z)); }
    pts.push(new THREE.Vector3(0, 3, -STEP * N - 40));
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  }, [mobile]);
  const look = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    sp.current += (progressRef.current - sp.current) * Math.min(1, dt * 3.2);
    const t = Math.min(0.999, Math.max(0, sp.current));
    camCurve.getPoint(t, pos); lookCurve.getPoint(t, look);
    s.camera.position.set(pos.x + s.pointer.x * 0.6, pos.y + s.pointer.y * 0.35, pos.z);
    s.camera.lookAt(look.x + s.pointer.x * 0.45, look.y + s.pointer.y * 0.25, look.z);
    onDepth?.(sp.current);
  });
  return null;
}

export default function SpatialWorld({ paths, progressRef, onPick, active = true, mobile = false, onDepth }) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let dead = false;
    const make = () => { if (!dead) setTex(paths.map((p, i) => drawCard(p, i))); };
    const f = document.fonts?.load?.('700 40px Unbounded');
    if (f) Promise.race([f, new Promise((r) => setTimeout(r, 1500))]).then(make, make); else make();
    return () => { dead = true; };
  }, [paths]);
  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={[1, mobile ? 1.2 : 1.6]} camera={{ fov: mobile ? 62 : 52, near: 0.1, far: 260, position: [0, 1.2, 12] }}
      gl={{ antialias: !mobile, powerPreference: 'high-performance', alpha: false }} onCreated={({ gl, scene }) => { gl.setClearColor(BG); scene.fog = new THREE.Fog(BG, 26, 115); }}>
      <Rig progressRef={progressRef} mobile={mobile} onDepth={onDepth} />
      <Stars count={mobile ? 350 : 800} />
      <gridHelper args={[260, 130, '#262a55', '#12142b']} position={[0, -4.2, -70]} />
      <Wires count={mobile ? 7 : 12} />
      <Suspense fallback={null}><Photos /></Suspense>
      {tex && paths.map((p, i) => <Card key={p.id} i={i} tex={tex[i]} path={p} onPick={onPick} />)}
    </Canvas>
  );
}
