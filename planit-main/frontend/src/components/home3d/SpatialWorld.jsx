/**
 * SpatialWorld: the navigable 3D canvas for the PlanIt homepage.
 * A camera flies along a spline through a digital world: the four PlanIt product
 * "monoliths" (click one to start it), floating photography, wire structures and a
 * starfield. Camera position is driven by the page scroll (progressRef) plus pointer parallax.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

const TONE = { lav: '#c9d0ff', pk: '#ff7ac6', mn: '#6ff0c0', hl: '#ffe14d' };
const N = 4;
const STEP = 24;
const cardPos = (i) => new THREE.Vector3(i % 2 ? 5.4 : -5.4, i % 2 ? 0.8 : -0.4, -STEP * (i + 1));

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
  const tone = TONE[path.tone] || '#ffe14d';
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#12142b'); g.addColorStop(1, '#07070f');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // blueprint grid
  x.strokeStyle = 'rgba(120,140,255,.10)'; x.lineWidth = 1;
  for (let k = 0; k < W; k += 40) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, H); x.stroke(); }
  for (let k = 0; k < H; k += 40) { x.beginPath(); x.moveTo(0, k); x.lineTo(W, k); x.stroke(); }
  x.fillStyle = tone; x.fillRect(0, 0, W, 14);
  x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '600 26px "Hanken Grotesk", system-ui, sans-serif';
  x.fillText(`0${i + 1} / 0${N}`, 44, 74);
  x.fillStyle = tone; x.font = '700 24px "Hanken Grotesk", system-ui, sans-serif';
  x.fillText(path.tag.toUpperCase(), 44, 124);
  x.fillStyle = '#fff'; x.font = '700 62px Unbounded, "Hanken Grotesk", system-ui, sans-serif';
  x.fillText(path.name.toUpperCase(), 44, 214);
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '400 27px "Hanken Grotesk", system-ui, sans-serif';
  const endY = wrap(x, `${path.h[0]} ${path.h[1]}`, 44, 290, W - 88, 38, 3);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '400 23px "Hanken Grotesk", system-ui, sans-serif';
  wrap(x, path.p, 44, endY + 24, W - 88, 33, 5);
  // chips
  let cx = 44, cy = H - 190;
  x.font = '600 21px "Hanken Grotesk", system-ui, sans-serif';
  path.who.forEach((w) => {
    const tw = x.measureText(w).width + 34;
    if (cx + tw > W - 44) { cx = 44; cy += 54; }
    x.strokeStyle = tone; x.lineWidth = 2;
    x.beginPath(); x.roundRect(cx, cy, tw, 42, 21); x.stroke();
    x.fillStyle = '#fff'; x.fillText(w, cx + 17, cy + 29);
    cx += tw + 12;
  });
  x.fillStyle = tone; x.fillRect(44, H - 76, W - 88, 2);
  x.fillStyle = '#fff'; x.font = '700 26px Unbounded, "Hanken Grotesk", system-ui, sans-serif';
  x.fillText('ENTER  \u2192', 44, H - 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function Card({ i, tex, path, onPick }) {
  const g = useRef();
  const [hover, setHover] = useState(false);
  const pos = useMemo(() => cardPos(i), [i]);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(4.6, 5.9)), []);
  const color = TONE[path.tone] || '#ffe14d';
  useFrame((s, dt) => {
    if (!g.current) return;
    const t = s.clock.elapsedTime;
    g.current.position.y = pos.y + Math.sin(t * 0.6 + i) * 0.16;
    const k = hover ? 1.06 : 1;
    g.current.scale.x += (k - g.current.scale.x) * Math.min(1, dt * 8);
    g.current.scale.y = g.current.scale.x;
  });
  return (
    <group ref={g} position={pos.toArray()} rotation={[0, i % 2 ? -0.32 : 0.32, 0]}
      onClick={(e) => { e.stopPropagation(); onPick?.(path); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}>
      <mesh position={[0, 0, -0.06]}><planeGeometry args={[5.2, 6.5]} /><meshBasicMaterial color={color} transparent opacity={hover ? 0.28 : 0.12} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <mesh><planeGeometry args={[4.6, 5.9]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <lineSegments geometry={edges}><lineBasicMaterial color={color} /></lineSegments>
    </group>
  );
}

const PHOTOS = [
  { src: '/media/home-story-1-room.webp', p: [-15, 3.4, -10], r: 0.35, s: 9 },
  { src: '/media/home-story-2-seating.webp', p: [15, 5, -34], r: -0.4, s: 10 },
  { src: '/media/home-story-3-doors.webp', p: [-16, -1.2, -58], r: 0.4, s: 10 },
  { src: '/media/home-story-4-night.webp', p: [16.5, 3, -82], r: -0.35, s: 10 },
  { src: '/media/home-hero.webp', p: [-13, 6, -100], r: 0.3, s: 9 },
  { src: '/media/planit-skyline.webp', p: [0, 7, -138], r: 0, s: 60 },
];

function Photos() {
  const tex = useTexture(PHOTOS.map((p) => p.src));
  useMemo(() => tex.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; }), [tex]);
  const refs = useRef([]);
  useFrame((s) => {
    refs.current.forEach((m, i) => { if (m && i < 5) m.position.y = PHOTOS[i].p[1] + Math.sin(s.clock.elapsedTime * 0.4 + i * 2) * 0.35; });
  });
  return PHOTOS.map((p, i) => {
    const img = tex[i].image;
    const ar = img?.width && img?.height ? img.width / img.height : 16 / 10;
    return (
      <mesh key={p.src} ref={(m) => { refs.current[i] = m; }} position={p.p} rotation={[0, p.r, 0]}>
        <planeGeometry args={[p.s, p.s / ar]} />
        <meshBasicMaterial map={tex[i]} color={i === 5 ? '#6f78b8' : '#9aa2d8'} toneMapped={false} transparent opacity={i === 5 ? 0.6 : 0.85} />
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
  return <points geometry={geo}><pointsMaterial color="#aab4ff" size={0.09} sizeAttenuation transparent opacity={0.85} depthWrite={false} /></points>;
}

function Wires({ count }) {
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    p: [(Math.random() - 0.5) * 34, (Math.random() - 0.5) * 14, -8 - Math.random() * 125],
    s: 0.8 + Math.random() * 2.6, k: Math.random() * 3, c: i % 5 === 0 ? '#ffe14d' : i % 3 === 0 ? '#ff7ac6' : '#2236ff',
  })), [count]);
  const edge = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1.6, 1)), []);
  const refs = useRef([]);
  useFrame((s) => { refs.current.forEach((m, i) => { if (m) { m.rotation.y = s.clock.elapsedTime * 0.15 + items[i].k; m.rotation.x = s.clock.elapsedTime * 0.08 + items[i].k; } }); });
  return items.map((it, i) => (
    <lineSegments key={i} ref={(m) => { refs.current[i] = m; }} geometry={edge} position={it.p} scale={it.s}>
      <lineBasicMaterial color={it.c} transparent opacity={0.55} />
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
    for (let i = 0; i < N; i++) { const c = cardPos(i); pts.push(new THREE.Vector3(c.x - (mobile ? 0 : 2.1 * Math.sign(c.x) * 0 + 2.2), c.y - (mobile ? 1.5 : 0), c.z)); }
    pts.push(new THREE.Vector3(0, 3, -STEP * N - 40));
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  }, [mobile]);
  const look = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    sp.current += (progressRef.current - sp.current) * Math.min(1, dt * 3.2);
    const t = Math.min(0.999, Math.max(0, sp.current));
    camCurve.getPoint(t, pos); lookCurve.getPoint(t, look);
    s.camera.position.set(pos.x + s.pointer.x * 0.7, pos.y + s.pointer.y * 0.4, pos.z);
    s.camera.lookAt(look.x + s.pointer.x * 0.5, look.y + s.pointer.y * 0.3, look.z);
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
      gl={{ antialias: !mobile, powerPreference: 'high-performance', alpha: false }} onCreated={({ gl, scene }) => { gl.setClearColor('#07070b'); scene.fog = new THREE.Fog('#07070b', 28, 120); }}>
      <Rig progressRef={progressRef} mobile={mobile} onDepth={onDepth} />
      <Stars count={mobile ? 500 : 1300} />
      <gridHelper args={[260, 130, '#2236ff', '#161a45']} position={[0, -4.2, -70]} />
      <Wires count={mobile ? 10 : 20} />
      <Suspense fallback={null}><Photos /></Suspense>
      {tex && paths.map((p, i) => <Card key={p.id} i={i} tex={tex[i]} path={p} onPick={onPick} />)}
    </Canvas>
  );
}
