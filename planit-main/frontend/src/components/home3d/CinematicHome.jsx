/**
 * CinematicHome: the PlanIt homepage experience.
 *   1. Agentic build   four named cursors assemble the hero in real time, then build each section as you scroll
 *   2. Spatial canvas  a WebGL world you travel through by scrolling (R3F, lazy loaded)
 *   3. Liquid reveal   canvas metaball mask that uncovers the hidden layer under your cursor
 *   4. Genie scroll    sections funnel / stretch / compress into each other
 * All product logic (create wizard, finder, saved events...) is passed in from pages/Home.jsx.
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Menu, X, AlertCircle, MousePointer2 } from 'lucide-react';
import { SmoothScroll } from '../liquid/LiquidKit';
import './home3d.css';

const SpatialWorld = lazy(() => import('./SpatialWorld'));

/* ── helpers ───────────────────────────────────────────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const hasWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };

/* ── 1. Agent cursors ──────────────────────────────────────────────────── */
const AGENTS = [
  { name: 'Ada', color: '#ffe14d', text: '#0d0e1c' },
  { name: 'Kai', color: '#ff7ac6', text: '#0d0e1c' },
  { name: 'Mo', color: '#6ff0c0', text: '#0d0e1c' },
  { name: 'Zed', color: '#4a62ff', text: '#ffffff' },
];
const Agents = { els: [], skip: false, busy: [false, false, false, false] };

function curMove(i, x, y, ms = 600, ez = 'cubic-bezier(.6,.02,.2,1)') {
  const el = Agents.els[i];
  if (!el) return Promise.resolve();
  const d = Agents.skip ? 0 : ms;
  el.style.transition = `transform ${d}ms ${ez}`;
  el.style.transform = `translate3d(${x}px,${y}px,0)`;
  return sleep(d);
}
async function curTravel(i, x, y, ms = 700) {
  const el = Agents.els[i];
  if (!el) return;
  let sx = 0, sy = 0;
  try { const m = new DOMMatrix(getComputedStyle(el).transform); sx = m.m41; sy = m.m42; } catch { /* noop */ }
  const mx = (sx + x) / 2 + (Math.random() - 0.5) * 200;
  const my = (sy + y) / 2 + (Math.random() - 0.5) * 160;
  await curMove(i, mx, my, ms * 0.5, 'cubic-bezier(.45,0,.85,.6)');
  await curMove(i, x, y, ms * 0.5, 'cubic-bezier(.1,.5,.3,1)');
}
const curShow = (i, on) => { const el = Agents.els[i]; if (el) el.style.opacity = on ? '1' : '0'; };
const curGrab = (i, on) => Agents.els[i]?.classList.toggle('grab', on);

function makeFrame(r, a) {
  const f = document.createElement('div');
  f.className = 'h3d-frame';
  f.style.cssText = `left:${r.left}px;top:${r.top}px;width:22px;height:22px;--c:${a.color};--t:${a.text}`;
  f.innerHTML = `<i></i><i></i><i></i><i></i><b>${a.name}</b>`;
  document.body.appendChild(f);
  return f;
}
function growFrame(f, w, h, d) {
  f.style.transition = `width ${d}ms cubic-bezier(.3,.7,.2,1),height ${d}ms cubic-bezier(.3,.7,.2,1)`;
  void f.offsetWidth;
  requestAnimationFrame(() => { f.style.width = `${w}px`; f.style.height = `${h}px`; });
}
const dropFrame = (f) => { f.classList.add('out'); setTimeout(() => f.remove(), 320); };

/** One cursor drags a frame open over an element: place -> resize -> reveal. */
async function placeEl(i, el, onDone) {
  const a = AGENTS[i];
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height || Agents.skip) { el.classList.add('bd-on'); onDone?.(); return; }
  await curTravel(i, r.left, r.top, 520 + Math.min(500, Math.hypot(r.left, r.top) * 0.25));
  curGrab(i, true);
  const f = makeFrame(r, a);
  const d = clamp(r.width * 0.9, 460, 900);
  el.style.setProperty('--bd', `${d}ms`);
  growFrame(f, r.width, r.height, d);
  requestAnimationFrame(() => el.classList.add('bd-on'));
  await curMove(i, r.right, r.bottom, d, 'cubic-bezier(.3,.7,.2,1)');
  curGrab(i, false);
  dropFrame(f);
  onDone?.();
}

/** Scroll build: two cursors draw a frame around a section, then its parts assemble. */
async function buildSection(sec, nCur) {
  const free = [];
  for (let i = 0; i < nCur && free.length < 2; i++) if (!Agents.busy[i]) free.push(i);
  if (!free.length || Agents.skip) { sec.classList.add('sec-built'); return; }
  free.forEach((i) => { Agents.busy[i] = true; curShow(i, true); });
  const r = sec.getBoundingClientRect();
  const vh = window.innerHeight;
  const top = Math.max(r.top, 84), bottom = Math.min(r.bottom, vh - 24);
  const left = r.left + 24, right = r.right - 24;
  const [a, b = a] = free;
  await Promise.all([curTravel(a, left, top, 650), curTravel(b, left + 40, top + 40, 650)]);
  curGrab(a, true); curGrab(b, true);
  const f = makeFrame({ left, top }, AGENTS[a]);
  const d = 800;
  growFrame(f, Math.max(40, right - left), Math.max(40, bottom - top), d);
  sec.classList.add('sec-built');
  await Promise.all([curMove(b, right, bottom, d, 'cubic-bezier(.3,.7,.2,1)'), curMove(a, left + (right - left) * 0.5, top + 10, d)]);
  curGrab(a, false); curGrab(b, false);
  dropFrame(f);
  free.forEach((i) => curTravel(i, left + Math.random() * (right - left), top + Math.random() * (bottom - top) * 0.7, 900));
  await sleep(1100);
  free.forEach((i) => { curShow(i, false); Agents.busy[i] = false; });
}

function AgentLayer() {
  return (
    <div className="h3d-agents" aria-hidden="true">
      {AGENTS.map((a, i) => (
        <div key={a.name} ref={(el) => { Agents.els[i] = el; }} className="acur" style={{ '--c': a.color, '--t': a.text, opacity: 0, transform: 'translate3d(-60px,-60px,0)' }}>
          <svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2l17 9.5-7.4 2.2L8 21.5z" fill="var(--c)" stroke="#07070b" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          <span>{a.name}</span>
        </div>
      ))}
    </div>
  );
}

/* ── 3. Liquid reveal ──────────────────────────────────────────────────── */
const REVEALS = [
  { src: '/media/home-story-1-room.webp', k: 'Before the doors open', t: 'Every room starts empty.' },
  { src: '/media/home-story-2-seating.webp', k: 'During setup', t: 'Every seat, placed.' },
  { src: '/media/home-story-3-doors.webp', k: 'At the door', t: 'Every guest, counted.' },
  { src: '/media/home-story-4-night.webp', k: 'After midnight', t: 'Every detail, handled.' },
];

function LiquidReveal({ reduced }) {
  const wrap = useRef(null);
  const cv = useRef(null);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const burst = useRef(0);
  useEffect(() => { idxRef.current = idx; }, [idx]);

  useEffect(() => {
    if (reduced) return undefined;
    const canvas = cv.current, box = wrap.current;
    const ctx = canvas.getContext('2d');
    const lo = document.createElement('canvas'); const lc = lo.getContext('2d', { willReadFrequently: true });
    const th = document.createElement('canvas'); const tc = th.getContext('2d');
    const imgs = REVEALS.map((r) => { const im = new Image(); im.src = r.src; return im; });
    const SC = 5;
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false, lastMove = 0;
    const pos = { x: 0, y: 0 }, tgt = { x: 0, y: 0 }, prev = { x: 0, y: 0 };
    const size = () => {
      W = box.clientWidth; H = box.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = W * dpr; canvas.height = H * dpr;
      lo.width = th.width = Math.ceil(W / SC); lo.height = th.height = Math.ceil(H / SC);
      pos.x = tgt.x = W / 2; pos.y = tgt.y = H / 2;
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(box);
    const onMove = (e) => { const r = box.getBoundingClientRect(); tgt.x = e.clientX - r.left; tgt.y = e.clientY - r.top; lastMove = performance.now(); };
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerdown', onMove);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { threshold: 0.05 });
    io.observe(box);

    function cover(im) {
      const ar = im.naturalWidth / im.naturalHeight || 1.6;
      let w = W, h = W / ar; if (h < H) { h = H; w = H * ar; }
      return [(W - w) / 2, (H - h) / 2, w, h];
    }
    function loop(now) {
      raf = 0; if (!visible) return;
      const idle = now - lastMove > 1800;
      if (idle) { const t = now / 1000; tgt.x = W * (0.5 + 0.32 * Math.sin(t * 0.7)); tgt.y = H * (0.5 + 0.26 * Math.sin(t * 1.13 + 1)); }
      prev.x = pos.x; prev.y = pos.y;
      pos.x += (tgt.x - pos.x) * 0.16; pos.y += (tgt.y - pos.y) * 0.16;
      const sp = Math.hypot(pos.x - prev.x, pos.y - prev.y);
      burst.current *= 0.93;
      const rad = (Math.min(W, H) * 0.075 + sp * 1.6 + burst.current * Math.max(W, H)) / SC;
      lc.globalCompositeOperation = 'destination-out'; lc.fillStyle = 'rgba(0,0,0,.075)'; lc.fillRect(0, 0, lo.width, lo.height);
      lc.globalCompositeOperation = 'source-over';
      const steps = Math.max(1, Math.ceil(sp / 6));
      for (let s = 1; s <= steps; s++) {
        const x = (prev.x + (pos.x - prev.x) * (s / steps)) / SC, y = (prev.y + (pos.y - prev.y) * (s / steps)) / SC;
        const g = lc.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        lc.fillStyle = g; lc.beginPath(); lc.arc(x, y, rad, 0, 6.2832); lc.fill();
      }
      // threshold the soft blobs into a hard-edged, organic liquid mask
      const id = lc.getImageData(0, 0, lo.width, lo.height); const d = id.data;
      for (let i = 3; i < d.length; i += 4) { const a = d[i]; d[i] = a < 80 ? 0 : a > 150 ? 255 : ((a - 80) * 255) / 70; }
      tc.putImageData(id, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
      const im = imgs[idxRef.current];
      if (im.complete && im.naturalWidth) ctx.drawImage(im, ...cover(im)); else { ctx.fillStyle = '#2236ff'; ctx.fillRect(0, 0, W, H); }
      const gr = ctx.createLinearGradient(0, H * 0.4, 0, H); gr.addColorStop(0, 'rgba(7,7,11,0)'); gr.addColorStop(1, 'rgba(7,7,11,.8)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe14d'; ctx.font = `700 ${clamp(W * 0.034, 15, 30)}px Unbounded, sans-serif`; ctx.textBaseline = 'alphabetic';
      ctx.fillText(REVEALS[idxRef.current].t.toUpperCase(), W * 0.05, H - H * 0.1);
      ctx.fillStyle = '#fff'; ctx.font = `600 ${clamp(W * 0.014, 12, 16)}px "Hanken Grotesk", sans-serif`;
      ctx.fillText(REVEALS[idxRef.current].k, W * 0.05, H - H * 0.16);
      ctx.globalCompositeOperation = 'destination-in'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(th, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); box.removeEventListener('pointermove', onMove); box.removeEventListener('pointerdown', onMove); };
  }, [reduced]);

  const next = () => { setIdx((i) => (i + 1) % REVEALS.length); burst.current = 0.35; };
  const cur = REVEALS[idx];
  return (
    <div className="lr" ref={wrap} onClick={next} role="group" aria-label="Interactive image reveal. Click to change the scene.">
      <div className="lr-base" style={{ backgroundImage: `url(${cur.src})` }} />
      <div className="lr-ghost" aria-hidden="true"><span>Hidden</span><span>in plain</span><span>sight</span></div>
      {reduced ? (
        <div className="lr-static" style={{ backgroundImage: `url(${cur.src})` }}><b>{cur.t}</b><small>{cur.k}</small></div>
      ) : <canvas ref={cv} aria-hidden="true" />}
      <p className="sr-only">{cur.k}. {cur.t}</p>
      <button type="button" className="lr-next" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next scene">
        {idx + 1}/{REVEALS.length} <ArrowRight size={14} />
      </button>
      <span className="lr-hint" aria-hidden="true"><MousePointer2 size={14} /> Move to reveal. Click to change scene.</span>
    </div>
  );
}

/* ── Main ──────────────────────────────────────────────────────────────── */
export default function CinematicHome(props) {
  const {
    brand, Logo, DeviceFrame, MODES, PATHS, FEATURES, USES, STEPS, FAQ, mode, m, created, createdView, formData,
    heroTitle, openWizard, pickMode, selectBranch, goHash, nameLabel, namePh, slugFinder, savedEvents, InstallApp,
    demos, menu, setMenu, startFree,
  } = props;

  const root = useRef(null);
  const worldWrap = useRef(null);
  const worldP = useRef(0);
  const [reduced] = useState(prefersReduced);
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 820);
  const [building, setBuilding] = useState(() => !prefersReduced());
  const [builtCount, setBuiltCount] = useState(0);
  const [armed, setArmed] = useState(false);
  const [worldOn, setWorldOn] = useState(false);
  const [gl, setGl] = useState(false);
  const [active, setActive] = useState(0);
  const [depth, setDepth] = useState(0);
  const started = useRef(false);
  const itemsTotal = useRef(1);
  const [brandIdx, setBrandIdx] = useState(0);
  const BRANDS = [['#2236ff', 'Midnight Blue'], ['#ff7ac6', 'Rosé'], ['#0c8a5b', 'Evergreen'], ['#ff6a1f', 'Ember']];

  useEffect(() => { setGl(hasWebGL()); }, []);
  useEffect(() => {
    const on = () => setMobile(window.innerWidth < 820);
    window.addEventListener('resize', on); return () => window.removeEventListener('resize', on);
  }, []);

  /* 1a. Opening agentic build */
  useEffect(() => {
    if (started.current) return undefined;
    started.current = true;
    const el = root.current;
    if (reduced || !el) { setBuilding(false); setArmed(false); return undefined; }
    Agents.skip = false; Agents.busy = [false, false, false, false];
    const items = [...el.querySelectorAll('[data-b]')];
    itemsTotal.current = items.length;
    const nCur = window.innerWidth < 820 ? 2 : 4;
    document.documentElement.classList.add('h3d-lock');
    const corners = [[-40, -40], [window.innerWidth + 40, -40], [window.innerWidth + 40, window.innerHeight + 40], [-40, window.innerHeight + 40]];
    for (let i = 0; i < nCur; i++) { const [x, y] = corners[i]; Agents.els[i].style.transition = 'none'; Agents.els[i].style.transform = `translate3d(${x}px,${y}px,0)`; curShow(i, true); }
    const groups = Array.from({ length: nCur }, () => []);
    items.forEach((n) => groups[(Number(n.dataset.b) || 0) % nCur].push(n));
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      items.forEach((n) => n.classList.add('bd-on'));
      document.querySelectorAll('.h3d-frame').forEach((f) => f.remove());
      document.documentElement.classList.remove('h3d-lock');
      for (let i = 0; i < 4; i++) { curGrab(i, false); curShow(i, false); Agents.busy[i] = false; }
      Agents.skip = false;
      setBuilding(false); setArmed(true);
    };
    el.__skipBuild = () => { Agents.skip = true; finish(); };
    Promise.race([
      Promise.all(groups.map(async (g, i) => { await sleep(i * 200); for (const n of g) await placeEl(i, n, () => setBuiltCount((c) => c + 1)); })),
      sleep(12000),
    ]).then(() => { if (!finished) sleep(250).then(finish); });
    return () => { document.documentElement.classList.remove('h3d-lock'); };
  }, [reduced]);

  /* 1b. Section builds on scroll */
  useEffect(() => {
    if (!armed || reduced) return undefined;
    const nCur = window.innerWidth < 820 ? 2 : 4;
    const secs = [...root.current.querySelectorAll('[data-sec]')];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !e.target.classList.contains('sec-built') && !e.target.__building) {
          e.target.__building = true; io.unobserve(e.target);
          buildSection(e.target, nCur).finally(() => e.target.classList.add('sec-built'));
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -18% 0px' });
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [armed, reduced]);

  /* 2/4. One scroll loop: genie transforms, world progress, pinned tracks, tilt */
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    let raf = 0, fxW = 0;
    const genies = [...el.querySelectorAll('[data-genie]')];
    const tilts = [...el.querySelectorAll('[data-tilt]')];
    const lines = [...el.querySelectorAll('[data-line]')];
    const fx = el.querySelector('.fx-wrap'), track = el.querySelector('.fx-track');
    const cards = track ? [...track.children] : [];
    let lastActive = -1;
    const measure = () => {
      if (!fx || !track) return;
      if (window.innerWidth < 900 || reduced) { fx.style.height = ''; fxW = 0; track.style.transform = ''; return; }
      fxW = Math.max(0, track.scrollWidth - window.innerWidth + 120);
      fx.style.height = `${fxW + window.innerHeight}px`;
    };
    const update = () => {
      raf = 0;
      const vh = window.innerHeight, vw = window.innerWidth, y = window.scrollY;
      el.style.setProperty('--sp', String(clamp(y / Math.max(1, document.documentElement.scrollHeight - vh))));
      el.style.setProperty('--sy', String(y));
      if (!reduced) {
        genies.forEach((g) => {
          const r = g.getBoundingClientRect();
          const soft = g.dataset.genie === 'soft';
          const e = ease(clamp(r.top / (vh * 0.85))), l = ease(clamp((vh - r.bottom) / (vh * 0.85)));
          if (e < 0.003 && l < 0.003) { if (g.__g) { g.style.transform = ''; g.style.clipPath = ''; g.style.opacity = ''; g.__g = 0; } return; }
          g.__g = 1;
          if (e >= 0.003) {
            const w = soft ? 0 : e * 36;
            g.style.transformOrigin = '50% 100%';
            g.style.transform = `translate3d(0,${-e * 4}vh,0) scale(${1 - e * 0.1},${1 + e * 0.12})`;
            g.style.clipPath = soft ? '' : `polygon(0 0,100% 0,${100 - w}% 100%,${w}% 100%)`;
            g.style.opacity = String(1 - e * 0.6);
          } else {
            const w = soft ? 0 : l * 36;
            g.style.transformOrigin = '50% 0%';
            g.style.transform = `translate3d(0,${l * 3}vh,0) scale(${1 - l * 0.1},${1 - l * 0.14})`;
            g.style.clipPath = soft ? '' : `polygon(${w}% 0,${100 - w}% 0,100% 100%,0 100%)`;
            g.style.opacity = String(1 - l * 0.65);
          }
        });
        tilts.forEach((t) => {
          const r = t.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          const k = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1), dir = Number(t.dataset.tilt) || 1;
          t.style.transform = window.innerWidth < 820 ? '' : `perspective(1500px) rotateY(${-k * 16 * dir}deg) rotateX(${k * 7}deg) scale(${1 - Math.abs(k) * 0.05})`;
        });
      }
      lines.forEach((ln) => { const r = ln.getBoundingClientRect(); ln.style.setProperty('--lp', String(clamp((vh * 0.72 - r.top) / r.height))); });
      const ww = worldWrap.current;
      if (ww) {
        const r = ww.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        worldP.current = p;
        ww.style.setProperty('--wp', String(p));
        setWorldOn(r.top < vh * 1.2 && r.bottom > -vh * 0.2);
        const idx = clamp(Math.round(p * 5) - 1, 0, 3);
        if (idx !== lastActive) { lastActive = idx; setActive(idx); }
      }
      if (fx && track && fxW > 0) {
        const r = fx.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        track.style.transform = `translate3d(${-p * fxW}px,0,0)`;
        cards.forEach((c) => { const cr = c.getBoundingClientRect(); c.style.setProperty('--d', String(clamp(((cr.left + cr.width / 2) - vw / 2) / (vw * 0.6), -1, 1))); });
      }
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onResize = () => { measure(); req(); };
    measure(); update();
    const t = setTimeout(onResize, 600);
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onResize);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); window.removeEventListener('scroll', req); window.removeEventListener('resize', onResize); window.removeEventListener('load', onResize); };
  }, [reduced, mobile, armed, building]);

  /* hero pointer parallax */
  const onHeroMove = useCallback((e) => {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', String(((e.clientX - r.left) / r.width - 0.5) * 2));
    e.currentTarget.style.setProperty('--my', String(((e.clientY - r.top) / r.height - 0.5) * 2));
  }, [reduced]);

  const pickFromWorld = (p) => { pickMode(p.id, 'create'); };
  const jumpWorld = (i) => {
    const ww = worldWrap.current; if (!ww) return;
    const top = ww.getBoundingClientRect().top + window.scrollY;
    const y = top + ((i + 1) / 5) * (ww.offsetHeight - window.innerHeight) + 2;
    if (window.lenis) window.lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };
  const nav = [['Explore', '#modes'], ['Events', '#events'], ['Venue', '#venue'], ['Features', '#features'], ['Claude', '#claude'], ['Discover', '/discover'], ['Blog', '/blog'], ['Help', '/help']];
  const worldOK = gl && !reduced;
  const cur = PATHS[active] || PATHS[0];
  const depthM = Math.round(depth * 118);

  const startPanel = (
    <div className="panel" id="start" data-b="3">
      <span className="stick" aria-hidden="true">Free<br />forever</span>
      {created ? createdView : (
        <>
          <h2 className="ph">Start free</h2>
          <label className="l" htmlFor="hero-title">{nameLabel}</label>
          <input id="hero-title" className="inp" value={formData.title} onChange={heroTitle} onKeyDown={(e) => e.key === 'Enter' && openWizard()} placeholder={namePh} autoComplete="off" />
          <div className="perf" aria-hidden="true" />
          <div className="choose" role="radiogroup" aria-label="Event mode">
            {MODES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={mode === x.id} data-mode={x.id} className={`ch${mode === x.id ? ' on' : ''}`} onClick={() => pickMode(x.id)}>
                <span className={`chi t-${x.tone}`}><x.icon size={16} strokeWidth={2.2} /></span>
                <span style={{ flex: 1 }}><b>{x.tab}</b><small>{x.short}</small>
                  {mode === x.id && <span className="mini">{x.incl.slice(0, 4).map((i) => <span key={i}>{i}</span>)}</span>}</span>
                <span className="dot" />
              </button>))}
          </div>
          <button className="btn pri wide" onClick={openWizard}>{m.cta}</button>
          <p className="sub2">{m.sub}</p>
          <p className="sub2" style={{ marginTop: 8 }}><button className="lnk" onClick={() => selectBranch(mode)}>See everything in {m.tab}</button> &nbsp;·&nbsp; <a className="lnk" href="#modes" onClick={(e) => goHash(e, '#modes')}>Compare all four</a></p>
          {mode === 'enterprise' && <div className="note"><AlertCircle size={15} style={{ marginTop: 2 }} />Mode cannot be changed after creation.</div>}
        </>
      )}
    </div>
  );

  return (
    <div ref={root} className={`h3d${building ? ' h3d-building' : ''}${armed ? ' h3d-armed' : ''}${reduced ? ' h3d-reduced' : ''}`}>
      <SmoothScroll enabled={!building} />
      <AgentLayer />
      <div className="h3d-bg" aria-hidden="true"><i /><i /></div>
      <div className="h3d-progress" aria-hidden="true"><i /></div>

      {building && (
        <div className="h3d-status" role="status" aria-live="polite">
          <span className="pulse" /> Agents assembling PlanIt <b>{Math.min(builtCount, itemsTotal.current)}/{itemsTotal.current}</b>
          <button type="button" onClick={() => root.current?.__skipBuild?.()}>Skip</button>
        </div>
      )}

      {/* NAV */}
      <header className="h3d-nav" data-b="0">
        <a href="#top" className="brand" aria-label={`${brand} home`} onClick={(e) => goHash(e, '#top')}><Logo size={30} /><span>{brand}</span></a>
        <nav className="links" aria-label="Primary">
          {nav.map(([l, h]) => <a key={l} href={h} onClick={(e) => goHash(e, h)}>{l}</a>)}
        </nav>
        <a href="#start" className="btn pri sm cta" onClick={startFree}>Start free</a>
        <button className="burger" aria-label="Toggle menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)}>{menu ? <X /> : <Menu />}</button>
        {menu && (
          <div className="h3d-menu">
            {nav.map(([l, h]) => <a key={l} href={h} onClick={(e) => goHash(e, h)}>{l}</a>)}
            <a href="/terms">Terms</a><a href="/privacy">Privacy</a>
            <InstallApp className="btn inst" appName={brand} onOpen={() => setMenu(false)}>Install the app</InstallApp>
            <a href="#start" className="btn pri" onClick={startFree}>Start free</a>
          </div>
        )}
      </header>

      <main id="top">
        {/* HERO */}
        <section className="h3d-hero" data-genie="" onPointerMove={onHeroMove}>
          <div className="hero-copy">
            <span className="kick" data-b="0"><i /> For event teams &amp; venues</span>
            <h1 data-b="1">Plan the night.<br /><em>Run the door.</em></h1>
            <p className="lead" data-b="1">One workspace for events and hospitality: team chat, tasks, RSVPs, check-in, and a live floor manager for restaurants. Explore it like a place, not a page.</p>
            <div data-b="3">{slugFinder}{savedEvents}</div>
            <div data-b="0"><InstallApp className="btn inst" wrapperClassName="hero-app" hint="iPhone, iPad, Android and Mac" appName={brand}>Install the app</InstallApp></div>
          </div>
          <div className="hero-stage">
            <div className="slab" data-b="2">
              <img src="/media/home-hero.webp" alt="A PlanIt event room being set up" />
              <span className="scan" aria-hidden="true" />
              <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
            </div>
            <span className="pin p1" data-b="1"><i />RSVP 128 / 140</span>
            <span className="pin p2" data-b="0"><i />Table 12 · seated</span>
            <span className="pin p3" data-b="2"><i />Door · 3 scanned/min</span>
            {startPanel}
          </div>
          <ul className="h3d-facts" data-b="0">{[['Free forever', 'No credit card, no per-seat pricing'], ['No guest accounts', 'Guests join by name with a personal QR'], ['Unlimited team', 'Organizers, vendors and volunteers'], ['Tidy by default', 'Event data auto-deleted 7 days after']].map(([t, d]) => <li key={t}><b>{t}</b>{d}</li>)}</ul>
          <div className="scrollcue" aria-hidden="true"><span />Scroll</div>
        </section>

        <div className="h3d-belt" aria-hidden="true"><div>{[0, 1].map((k) => USES.map(([id, l]) => <span key={`${k}-${id}`}>{l}</span>))}</div></div>

        {/* 3D SPATIAL CANVAS */}
        <section id="modes" className="world" ref={worldWrap} data-genie="soft" data-sec="" style={{ height: worldOK ? (mobile ? '420vh' : '560vh') : 'auto' }}>
          {worldOK ? (
            <div className="world-pin">
              <div className="world-canvas">
                <Suspense fallback={<div className="world-loading">Loading the world…</div>}>
                  <SpatialWorld paths={PATHS} progressRef={worldP} onPick={pickFromWorld} active={worldOn} mobile={mobile} onDepth={(d) => { if (Math.abs(d - depth) > 0.01) setDepth(d); }} />
                </Suspense>
              </div>
              <div className="world-vig" aria-hidden="true" />
              <div className={`world-intro${active === 0 && depth < 0.08 ? ' on' : ''}`} aria-hidden={!(active === 0 && depth < 0.08)}>
                <span className="eye" data-bi>Spatial canvas</span>
                <h2 data-bi>Step into PlanIt.</h2>
                <p data-bi>Four ways to start, placed in space. Keep scrolling to travel, move your mouse to look around, click any monolith to launch it.</p>
              </div>
              <aside className={`world-cap${depth >= 0.08 ? ' on' : ''}`} aria-live="polite">
                <span className={`tag t-${cur.tone}`}><cur.icon size={14} />{cur.tag}</span>
                <h3>{cur.h[0]} {cur.h[1]}</h3>
                <p>{cur.p}</p>
                <div className="row">
                  <button className="btn pri sm" onClick={() => pickMode(cur.id, 'create')}>{cur.cta} <ArrowRight size={14} /></button>
                  <button className="btn sm ghost" onClick={() => selectBranch(cur.id)}>See everything</button>
                </div>
              </aside>
              <div className="world-hud" aria-hidden="true">
                <span>DEPTH {String(depthM).padStart(3, '0')}m</span>
                <div className="rail"><i style={{ transform: `scaleY(${depth})` }} />{PATHS.map((p, i) => <button key={p.id} tabIndex={-1} className={active === i && depth >= 0.08 ? 'on' : ''} style={{ top: `${((i + 1) / 5) * 100}%` }} onClick={() => jumpWorld(i)}><b>{p.name}</b></button>)}</div>
              </div>
              <div className="world-keys" role="group" aria-label="Jump to a product">
                {PATHS.map((p, i) => <button key={p.id} className="sr-only focusable" onClick={() => jumpWorld(i)}>Travel to {p.name}</button>)}
              </div>
            </div>
          ) : (
            <div className="world-fallback">
              <div className="sh"><span className="eye" data-bi>Pick your path</span><h2 data-bi>Four ways to start.</h2></div>
              <div className="wf-grid">
                {PATHS.map((p, i) => (
                  <article key={p.id} className={`wf-card t-${p.tone}`} data-bi style={{ '--i': i }}>
                    <span className="tag"><p.icon size={14} />{p.tag}</span>
                    <h3>{p.h[0]} {p.h[1]}</h3><p>{p.p}</p>
                    <div className="row"><button className="btn pri sm" onClick={() => pickMode(p.id, 'create')}>{p.cta}</button><button className="btn sm ghost" onClick={() => selectBranch(p.id)}>See everything</button></div>
                  </article>))}
              </div>
            </div>
          )}
        </section>

        {/* LIQUID REVEAL */}
        <section id="reveal" className="reveal" data-genie="" data-sec="">
          <div className="reveal-head">
            <span className="eye" data-bi>Behind every event</span>
            <h2 data-bi>The part nobody sees <em>is the part we build.</em></h2>
            <p data-bi>Guests see a beautiful night. You see the seating plan, the guest list, the door count and the kitchen pass. Wipe the surface away.</p>
          </div>
          <div data-bi style={{ '--i': 3 }}><LiquidReveal reduced={reduced} /></div>
        </section>

        {/* EVENTS MANAGEMENT */}
        <section id="events" className="chap ch-events" data-genie="" data-sec="">
          <div id="showcase" />
          <div className="chap-copy">
            <span className="eye" data-bi>Events management</span>
            <h2 data-bi>One workspace for the whole team.</h2>
            <p data-bi>Chat, shared tasks, polls, budgets and RSVPs in a live space instead of five different apps. Tick a task off in the demo, it is the real thing.</p>
            <ul className="bul">
              {[['Guests RSVP in seconds', 'A shareable page on any phone. No app, no account.'], ['Your team plans together', 'Unlimited organizers, vendors and volunteers. Free.'], ['Tasks, polls, budget', 'Assign, vote, split expenses, all in one place.']].map(([t, d], i) => (
                <li key={t} data-bi style={{ '--i': i + 3 }}><i><Check size={14} /></i><span><b>{t}</b>{d}</span></li>))}
            </ul>
            <div className="row" data-bi style={{ '--i': 6 }}>
              <button className="btn pri" onClick={() => pickMode('standard', 'create')}>Start with Events <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('standard')}>See Events</button>
              <a className="lnk" href="/demo/rsvp">Try the RSVP demo</a>
            </div>
          </div>
          <div className="chap-stage">
            <div className="tilt" data-tilt="1"><DeviceFrame variant="browser" url="/e/summer-rooftop">{demos.events}</DeviceFrame></div>
            <div className="tilt phone" data-tilt="-1"><DeviceFrame variant="phone">{demos.rsvp}</DeviceFrame></div>
          </div>
        </section>

        {/* VENUE */}
        <section id="venue" className="chap ch-venue" data-genie="" data-sec="">
          <div className="chap-stage">
            <div className="tilt" data-tilt="-1"><DeviceFrame variant="browser" url="/e/taverna-roma/floor">{demos.venue}</DeviceFrame></div>
          </div>
          <div className="chap-copy">
            <span className="eye" data-bi>Restaurant management</span>
            <h2 data-bi>Seat a walk-in in one tap.</h2>
            <p data-bi>A live floor map, a walk-in waitlist with wait estimates, QR reservations and public wait boards. Hit <b>Seat next</b> and the tightest-fit table goes to the next party.</p>
            <div className="stats">
              {[['1 tap', 'to seat the next party'], ['Live', 'table states on every device'], ['0', 'expiry on your floor plan']].map(([a, b], i) => <div key={a} data-bi style={{ '--i': i + 3 }}><b>{a}</b><span>{b}</span></div>)}
            </div>
            <div className="row" data-bi style={{ '--i': 6 }}>
              <button className="btn pri" onClick={() => pickMode('table-service', 'create')}>Set up your venue <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('table-service')}>See Venue</button>
            </div>
          </div>
        </section>

        {/* DOOR */}
        <section id="door" className="chap ch-door" data-genie="" data-sec="">
          <div className="chap-copy">
            <span className="eye" data-bi>Visual demonstration</span>
            <h2 data-bi>Work the door yourself.</h2>
            <p data-bi>Scan guests in, hit a blocked or flagged one and override it with the manager PIN <b>1234</b>. Then fire a forged ticket and watch the security log catch it.</p>
            <div className="row" data-bi style={{ '--i': 3 }}>
              <button className="btn pri" onClick={() => pickMode('enterprise', 'create')}>Set up Enterprise <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('enterprise')}>See how the door works</button>
            </div>
          </div>
          <div className="chap-stage wide"><div className="tilt" data-tilt="1"><DeviceFrame variant="tablet" url="/e/tech-summit/check-in">{demos.enterprise}</DeviceFrame></div></div>
        </section>

        {/* FEATURES: horizontal pinned track */}
        <section id="features" className="fx-wrap" data-genie="soft">
          <div className="fx-pin">
            <div className="fx-head" data-sec="">
              <span className="eye" data-bi>Features &amp; capabilities</span>
              <h2 data-bi>Everything in one place. <em>Nothing across five apps.</em></h2>
            </div>
            <div className="fx-track">
              {FEATURES.map(([I, t, d, c], i) => (
                <article key={t} className={`fx-card ${(c || '').replace('w2', '').trim()}`}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <I size={34} strokeWidth={1.6} />
                  <h3>{t}</h3><p>{d}</p>
                </article>))}
              <article className="fx-card end"><h3>And it is free.</h3><p>No credit card. No per-seat pricing.</p><a className="btn pri sm" href="#create" onClick={(e) => goHash(e, '#create')}>Start free <ArrowRight size={14} /></a></article>
            </div>
          </div>
        </section>

        {/* HOW */}
        <section id="how" className="how" data-genie="" data-sec="">
          <div className="how-head"><span className="eye" data-bi>How it works</span><h2 data-bi>Live in about a minute.</h2></div>
          <ol className="how-list" data-line="">
            <span className="rail" aria-hidden="true"><i /></span>
            {STEPS.map(([t, d], i) => <li key={t} data-bi style={{ '--i': i + 1 }}><i>{`0${i + 1}`}</i><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </section>

        {/* CLAUDE + WHITE LABEL */}
        <section id="claude" className="duo" data-genie="" data-sec="">
          <div className="term" data-bi>
            <div className="term-bar"><i /><i /><i /><span>Claude · PlanIt connector</span></div>
            <ul>
              {['Add Sarah Jones, sarah@example.com', 'How many people have checked in so far?', 'Send an announcement: doors open in 10 minutes', 'Create 15 round tables of 10'].map((q, i) => (
                <li key={q} style={{ '--i': i }}><span className="u">{q}</span><span className="a"><Check size={13} /> Done.</span></li>))}
            </ul>
          </div>
          <div className="duo-copy">
            <span className="eye" data-bi>Claude integration</span>
            <h2 data-bi>Run your event by talking to Claude.</h2>
            <p data-bi>Add PlanIt to Claude once, then just ask. Build the guest list, set up seating, send announcements and watch check-ins without opening the dashboard.</p>
            <div className="row" data-bi>
              <a className="btn pri" target="_blank" rel="noopener noreferrer" href="https://claude.ai/customize/connectors?modal=add-custom-connector&mcpName=PlanIt&mcpServerUrl=https://planit-mcp.onrender.com/mcp">Add to Claude <ArrowUpRight size={15} /></a>
              <a className="btn ghost" href="/help#claude">How it works</a><a className="btn ghost" href="/mcp-docs">Docs</a>
            </div>
          </div>
        </section>

        <section id="white-label" className="wl" data-genie="" data-sec="" style={{ '--brand': BRANDS[brandIdx][0] }}>
          <div className="wl-copy">
            <span className="eye" data-bi>White label</span>
            <h2 data-bi>Launch your own branded event platform.</h2>
            <p data-bi>Run PlanIt under your own name, logo and colours, on your own domain. Pick a colour and watch the platform take it on.</p>
            <div className="sw" data-bi role="radiogroup" aria-label="Preview brand colour">
              {BRANDS.map(([c, n], i) => <button key={c} role="radio" aria-checked={i === brandIdx} aria-label={n} className={i === brandIdx ? 'on' : ''} style={{ background: c }} onClick={() => setBrandIdx(i)} />)}
            </div>
            <a className="btn pri" data-bi href="/white-label">Explore white label <ArrowUpRight size={15} /></a>
          </div>
          <div className="wl-prev" data-bi aria-hidden="true">
            <div className="bar"><b>Your Brand</b><span /><span /><span /></div>
            <div className="hero"><i /><i /><i /></div>
            <div className="btnp">Start free</div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="faq-s" data-genie="" data-sec="">
          <div className="faq-head"><span className="eye" data-bi>FAQ</span><h2 data-bi>Good questions.</h2><p data-bi>The short answers. Anything else, the help centre has it.</p></div>
          <div className="faq">{FAQ.map(([q, a], i) => <details key={q} data-bi style={{ '--i': i }}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        {/* CALL TO ACTION */}
        <section id="create" className="cta-s" data-genie="" data-sec="">
          <div className="cta-copy">
            <span className="eye" data-bi>Get started</span>
            <h2 data-bi>Open the <em>doors.</em></h2>
            <div className="mtabs" role="tablist" aria-label="Event type" data-bi>
              {MODES.map((x) => <button key={x.id} role="tab" aria-selected={mode === x.id} className={`mt${mode === x.id ? ' on' : ''}`} onClick={() => pickMode(x.id)}><x.icon size={16} />{x.tab}</button>)}
            </div>
            <h3 className="crh" data-bi>{m.title}</h3>
            <p className="crp" data-bi>{m.blurb}</p>
            <ul className="incl" data-bi>{m.incl.map((i) => <li key={i}><Check size={14} />{i}</li>)}</ul>
          </div>
          <div className="panel" data-bi style={{ '--i': 3 }}>
            {created ? createdView : (
              <>
                <m.icon size={28} style={{ color: 'var(--ac)', marginBottom: 14 }} />
                <h2 className="ph" style={{ fontSize: 24 }}>{m.launch}</h2>
                <label className="l" htmlFor="create-title">{nameLabel}</label>
                <input id="create-title" className="inp" value={formData.title} onChange={heroTitle} onKeyDown={(e) => e.key === 'Enter' && openWizard()} placeholder={namePh} autoComplete="off" />
                <div className="perf" aria-hidden="true" />
                <button className="btn pri wide" onClick={openWizard}>{m.cta}</button>
                <p className="sub2">{m.sub}</p>
                {mode === 'enterprise' && <div className="note"><AlertCircle size={15} style={{ marginTop: 2 }} />Mode cannot be changed after creation.</div>}
              </>
            )}
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="h3d-foot">
        <div className="word" aria-hidden="true">{brand}</div>
        <div className="cols">
          <div className="about"><Logo size={34} /><p>The planning hub for event teams, plus standalone RSVP pages when that&rsquo;s all you need.</p></div>
          {[['Product', [['Features', '#features'], ['Explore', '#modes'], ['RSVP pages', '#planit-rsvp'], ['Venue', '#planit-venue'], ['Claude integration', '/help#claude'], ['Discover', '/discover'], ['Blog', '/blog'], ['Get started', '#start']]],
            ['Company', [['About', '/about'], ['Careers', '/careers'], ['Terms of Service', '/terms'], ['Privacy Policy', '/privacy'], ['License', '/license'], ['Credits', '/credits']]],
            ['Connect', [['Contact / Support', '/support'], ['Wall of Supporters', '/support/wall'], ['System Status', '/status'], ['Help Center', '/help']]]].map(([t, ls]) => (
            <div key={t}><h4>{t}</h4><ul>{ls.map(([l, h]) => <li key={l}><a href={h} onClick={(e) => goHash(e, h)}>{l}</a></li>)}{t === 'Connect' && <li><InstallApp className="finst" appName={brand} iconSize={15}>Install the app</InstallApp></li>}</ul></div>))}
        </div>
        <div className="fine"><span>© 2026 {brand}. All rights reserved.</span><span>Built by Aakshat Hariharan</span></div>
      </footer>
    </div>
  );
}
