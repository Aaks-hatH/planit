/**
 * CinematicHome: the PlanIt homepage.
 *   - Dark, quiet, Apple / Linear / Vercel direction (Geist type, hairlines, one accent).
 *   - Unnamed agent cursors drag a selection frame over each element and reveal it. The cursor, the frame
 *     and the reveal all run off ONE progress value read from the element's live rect every frame, so they
 *     always match the asset exactly (even while the page is scrolling).
 *   - Spatial world: a pinned WebGL fly-through of the four products, scroll drives the camera.
 *   - Scroll motion everywhere: tilt-back stages, parallax layers, scroll-driven marquees, words that light up,
 *     count-ups, zoom-in sections and focus-on-scroll steps. All inside one rAF loop using individual transform
 *     properties (translate / scale) so effects never fight each other.
 *   - Liquid reveal canvas, spotlight cards, feature bento.
 * All product logic (create wizard, finder, saved events...) is passed in from pages/Home.jsx.
 */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Menu, X, AlertCircle, MousePointer2, Calendar, Zap, CheckSquare, Share2 } from 'lucide-react';
import { SmoothScroll } from '../liquid/LiquidKit';
import LiveSky from '../../live/LiveSky';
import HolidayDecor, { HolidayHat } from '../../live/HolidayDecor';
import { activeHolidays } from '../../live/holidays';
import './home3d.css';

const SpatialWorld = lazy(() => import('./SpatialWorld'));
// The Mac app keeps the same homepage but skips its heaviest effects so it stays smooth.
const isMacApp = () => typeof window !== 'undefined' && !!window.planitMac;
const hasWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };

/* ── helpers ───────────────────────────────────────────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

if (typeof window !== 'undefined' && window.location.pathname === '/') new Image().src = '/media/home-hero.webp';

/* ── 1. Agent cursors ──────────────────────────────────────────────────── */
const AGENTS = [{ c: '#ffffff' }, { c: '#7c8cff' }, { c: '#c58bff' }, { c: '#46e3a0' }];
const Cur = { els: [], pos: AGENTS.map(() => ({ x: -80, y: -80 })), busy: AGENTS.map(() => false), skip: false, max: 4 };

// The arrow's tip sits at (3,2) inside the svg, so offset by that to land the tip exactly on (x,y).
function place(i, x, y) {
  Cur.pos[i] = { x, y };
  const el = Cur.els[i];
  if (el) el.style.transform = `translate3d(${x - 3}px,${y - 2}px,0)`;
}
const showCur = (i, on) => { const el = Cur.els[i]; if (el) el.style.opacity = on ? '1' : '0'; };
const grab = (i, on) => Cur.els[i]?.classList.toggle('grab', on);

function tween(ms, fn, ez = easeIO) {
  return new Promise((res) => {
    if (Cur.skip || ms <= 0) { fn(1); res(); return; }
    const t0 = performance.now();
    const step = (now) => {
      if (Cur.skip) { fn(1); res(); return; }
      const k = clamp((now - t0) / ms);
      fn(ez(k));
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
function moveTo(i, getTarget, ms, arc = 0) {
  const s = { ...Cur.pos[i] };
  return tween(ms, (k) => { const t = getTarget(); place(i, lerp(s.x, t.x, k), lerp(s.y, t.y, k) + Math.sin(k * Math.PI) * arc); });
}
function makeFrame(a) {
  const f = document.createElement('div');
  f.className = 'h3d-frame';
  f.style.setProperty('--c', a.c);
  f.innerHTML = '<i></i><i></i><i></i><i></i>';
  document.body.appendChild(f);
  return f;
}
const dropFrame = (f) => { f.classList.add('out'); setTimeout(() => f.remove(), 380); };
const reveal = (el) => { el.style.clipPath = ''; el.classList.add('bd-on'); el.__st = 2; };

/** One cursor drags a frame from an element's top-left to its bottom-right while that same progress reveals it. */
async function dragReveal(i, el) {
  el.__st = 1;
  const r0 = el.getBoundingClientRect();
  if (Cur.skip || !r0.width || !r0.height) { reveal(el); return; }
  Cur.busy[i] = true;
  showCur(i, true);
  const dist = Math.hypot(r0.left - Cur.pos[i].x, r0.top - Cur.pos[i].y);
  await moveTo(i, () => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top }; }, clamp(dist * 0.2, 180, 360), (Math.random() - 0.5) * 70);
  grab(i, true);
  const f = makeFrame(AGENTS[i]);
  await tween(clamp(r0.width * 0.32, 280, 480), (k) => {
    const r = el.getBoundingClientRect();
    const w = r.width * k, h = r.height * k;
    f.style.left = `${r.left}px`; f.style.top = `${r.top}px`; f.style.width = `${w}px`; f.style.height = `${h}px`;
    place(i, r.left + w, r.top + h);
    el.style.clipPath = `inset(0 ${(1 - k) * 100}% ${(1 - k) * 100}% 0)`;
  }, easeOut);
  reveal(el);
  grab(i, false);
  dropFrame(f);
  Cur.busy[i] = false;
  setTimeout(() => { if (!Cur.busy[i]) showCur(i, false); }, 650);
}

function AgentLayer() {
  return (
    <div className="h3d-agents" aria-hidden="true">
      {AGENTS.map((a, i) => (
        <div key={a.c} ref={(el) => { Cur.els[i] = el; }} className="acur" style={{ transform: 'translate3d(-80px,-80px,0)' }}>
          <svg width="20" height="24" viewBox="0 0 20 24"><path d="M3 2v17.2l4.4-4.1 2.9 6.6 2.6-1.1-2.8-6.5h6.2L3 2z" fill={a.c} stroke="#050507" strokeWidth="1.3" strokeLinejoin="round" /></svg>
        </div>
      ))}
    </div>
  );
}

/* ── 2. Liquid reveal ──────────────────────────────────────────────────── */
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
      if (im.complete && im.naturalWidth) ctx.drawImage(im, ...cover(im)); else { ctx.fillStyle = '#10111c'; ctx.fillRect(0, 0, W, H); }
      const gr = ctx.createLinearGradient(0, H * 0.4, 0, H); gr.addColorStop(0, 'rgba(5,5,7,0)'); gr.addColorStop(1, 'rgba(5,5,7,.82)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff'; ctx.font = `700 ${clamp(W * 0.028, 18, 30)}px Unbounded, "Hanken Grotesk", system-ui, sans-serif`;
      ctx.fillText(REVEALS[idxRef.current].t, W * 0.05, H - H * 0.1);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = `500 ${clamp(W * 0.012, 12, 15)}px "Geist Mono", ui-monospace, monospace`;
      ctx.fillText(REVEALS[idxRef.current].k.toUpperCase(), W * 0.05, H - H * 0.16);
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
const STATEMENT = 'PlanIt replaces the group chat, the spreadsheet, the clipboard and the seating napkin. One calm workspace, from the first invite to the last guest out the door.'.split(' ');
/* Side-by-side comparisons shown on a type's detail page */
const COMPARES = {
  enterprise: {
    k: 'Compare', h: 'Events or Enterprise?',
    cols: [
      { icon: Calendar, t: 'Events (Standard)', sub: 'The full planning workspace', rows: [['Guests', 'Open RSVP link'], ['Team', 'Chat, tasks, polls, budget, unlimited members'], ['Best for', 'Weddings, retreats, team-run events']] },
      { icon: Zap, t: 'Enterprise', tag: 'Locked down', on: true, sub: 'Everything in Events, plus the door', rows: [['Guests', 'Personalized QR invites, groups and tables'], ['Door', 'Check-in dashboard, trust scoring, duplicate and forgery detection'], ['Best for', 'Large, ticketed or access-controlled events, 50+ attendees']] },
    ],
    warn: ['This cannot be changed later.', 'Switching between Standard and Enterprise isn\u2019t possible after your event is created.'],
  },
  rsvp: {
    k: 'Compare', h: 'Which one do you actually need?',
    cols: [
      { icon: Calendar, t: 'Standard Event', sub: 'The full workspace', rows: [['Setup time', '~5\u201310 min'], ['Included', 'Seating charts, floor management, enterprise check-in, RSVP page'], ['Best for', 'Weddings, galas, multi-day events']] },
      { icon: CheckSquare, t: 'RSVP Event', tag: 'Lightweight', on: true, sub: 'Just the RSVP page', rows: [['Setup time', '~1 min'], ['Included', 'Guest list, RSVP builder, basic check-in, analytics'], ['Intentionally left out', 'Seating charts, floor management, ticketing, advanced fraud detection'], ['Best for', 'Parties, meetups, simple gatherings']] },
    ],
  },
};

const NUMBERS = [[60, 'sec', 'to go live'], [0, '$', 'per-seat fees, ever'], [4, '', 'event types, one workspace'], [7, 'days', 'then event data tidies itself']];

export default function CinematicHome(props) {
  const {
    brand, Logo, DeviceFrame, MODES, PATHS, FEATURES, USES, STEPS, FAQ, mode, m, created, createdView, formData,
    heroTitle, openWizard, pickMode, selectBranch, goHash, nameLabel, namePh, slugFinder, savedEvents, InstallApp,
    demos, menu, setMenu, startFree, selectedBranch, branches, branchDemos, branchMode, backToAll,
  } = props;
  const inBranch = !!selectedBranch;

  const root = useRef(null);
  const worldWrap = useRef(null);
  const worldP = useRef(0);
  const hudTxt = useRef(null), railFill = useRef(null), introEl = useRef(null), capEl = useRef(null);
  const mouse = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const [reduced] = useState(prefersReduced);
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 820);
  const [building, setBuilding] = useState(() => !selectedBranch && !prefersReduced() && !isMacApp() && typeof window !== 'undefined' && window.scrollY < 48);
  const [gl, setGl] = useState(false);
  const [worldOn, setWorldOn] = useState(false);
  const [active, setActive] = useState(0);
  const armed = useRef(false);
  const started = useRef(false);
  const [brandIdx, setBrandIdx] = useState(0);
  const [holiday] = useState(() => activeHolidays()[0] || null);
  const [festive, setFestive] = useState(() => { try { return localStorage.getItem('planit-decor') !== 'off'; } catch { return true; } });
  const toggleFestive = () => setFestive((v) => { try { localStorage.setItem('planit-decor', v ? 'off' : 'on'); } catch { /* storage blocked */ } return !v; });
  const BRANDS = [['#6d7dff', 'Midnight'], ['#ff7ac6', 'Rosé'], ['#12a36b', 'Evergreen'], ['#ff7a2f', 'Ember']];

  useEffect(() => { setGl(!isMacApp() && hasWebGL()); }, []);
  useEffect(() => {
    const on = () => setMobile(window.innerWidth < 820);
    window.addEventListener('resize', on); return () => window.removeEventListener('resize', on);
  }, []);

  useEffect(() => () => { document.body.style.background = ''; }, []);

  /* A. Opening build: cursors draw each hero element into place (any scroll attempt finishes it instantly). */
  useEffect(() => {
    if (started.current) return undefined;
    started.current = true;
    const el = root.current;
    if (!el || reduced) { armed.current = true; setBuilding(false); return undefined; }
    if (selectedBranch) { // a type's detail page: no opening theatre, start at the top, show the nav straight away
      window.scrollTo(0, 0);
      el.querySelectorAll('[data-b]').forEach(reveal);
      armed.current = true; setBuilding(false);
      return undefined;
    }
    const vw = window.innerWidth, vh = window.innerHeight;
    Cur.max = vw < 820 ? 2 : 4;
    const all = [...el.querySelectorAll('[data-b]')];
    const fresh = window.scrollY < 48 && !isMacApp();
    if (!fresh) { // reloaded mid-page: no theatre, just show what is on screen
      all.forEach((n) => { if (n.getBoundingClientRect().top < vh) reveal(n); });
      armed.current = true; setBuilding(false);
      return undefined;
    }
    window.scrollTo(0, 0);
    const intro = all.filter((n) => n.getBoundingClientRect().top < vh - 48);
    const groups = Array.from({ length: Cur.max }, () => []);
    intro.forEach((n, j) => { n.__st = 1; groups[j % Cur.max].push(n); });

    const stop = (e) => {
      if (!el.isConnected) { off(); return; } // eslint-disable-line no-use-before-define
      if (e.type === 'keydown') {
        if (!['PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) return;
        if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
      }
      finish(); // eslint-disable-line no-use-before-define
    };
    const off = () => { window.removeEventListener('wheel', stop); window.removeEventListener('touchmove', stop); window.removeEventListener('keydown', stop); };
    window.addEventListener('wheel', stop, { passive: false });
    window.addEventListener('touchmove', stop, { passive: false });
    window.addEventListener('keydown', stop);

    const corners = [[-40, -40], [vw + 40, -40], [vw + 40, vh + 40], [-40, vh + 40]];
    for (let i = 0; i < Cur.max; i++) { place(i, corners[i][0], corners[i][1]); }

    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      Cur.skip = true;
      intro.forEach(reveal);
      document.querySelectorAll('.h3d-frame').forEach((f) => f.remove());
      for (let i = 0; i < 4; i++) { grab(i, false); showCur(i, false); Cur.busy[i] = false; }
      off();
      armed.current = true;
      setBuilding(false);
      setTimeout(() => { Cur.skip = false; }, 160);
    };
    el.__skipBuild = finish;

    Cur.skip = false;
    // Start once fonts are in (max 600ms), so frames are drawn around text at its final size.
    Promise.race([document.fonts?.ready, sleep(600)]).then(() => (finished ? null : Promise.race([
      Promise.all(groups.map(async (g, i) => { await sleep(i * 100); for (const n of g) await dragReveal(i, n); })),
      sleep(4500),
    ]))).then(() => sleep(120)).then(finish);
    return undefined;
  }, [reduced]);

  /* B. One scroll loop: every scroll-linked effect lives here. Reads first, writes second. */
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    const q = (s) => [...el.querySelectorAll(s)];
    const prog = el.querySelector('.h3d-progress i');
    const nav = el.querySelector('.h3d-nav');
    const rail = el.querySelector('.how-list .rail i');
    const howList = el.querySelector('.how-list');
    const tbs = q('[data-tb]').map((w) => ({ w, inner: w.querySelector('.tb-in'), last: '' }));
    const rvs = q('.rv');
    const builds = q('[data-b]');
    const pars = q('[data-par]').map((n) => ({ n, k: parseFloat(n.dataset.par) || 0, ref: n.parentElement }));
    const scrubs = q('[data-scrub]').map((n) => ({ n, words: [...n.querySelectorAll('span')] }));
    const counts = q('[data-count]');
    const grows = q('[data-grow]');
    const scales = q('[data-scale]');
    const belts = q('[data-belt]').map((n) => ({ n, dir: Number(n.dataset.belt) || -1, inner: n.firstElementChild }));
    const hows = q('.how-list li').map((li) => ({ li, h: li.querySelector('h3'), p: li.querySelector('p'), num: li.querySelector(':scope > i') }));
    const heroSlab = el.querySelector('[data-heroslab] .tb-in');
    const heroCopy = el.querySelector('.hero-copy');
    const heroStage = el.querySelector('.hero-stage');
    const orbs = q('.orb');
    const pins = q('.pin');
    let raf = 0, navSc = false, lastActive = -1, lastWorldOn = null, lastY = window.scrollY, vel = 0;

    const startCount = (n) => {
      n.__cnt = 1;
      const to = Number(n.dataset.count) || 0;
      const t0 = performance.now();
      const step = (now) => { const k = clamp((now - t0) / 1600); n.textContent = String(Math.round(to * easeOut(k))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const startBuild = async (n) => {
      n.__st = 1;
      let i = -1;
      for (let tries = 0; tries < 30 && i < 0; tries++) {
        i = Cur.busy.slice(0, Cur.max).indexOf(false);
        if (i < 0) await sleep(150);
      }
      if (i < 0 || n.getBoundingClientRect().bottom < 0) { reveal(n); return; }
      if (Cur.els[i] && Cur.els[i].style.opacity !== '1') place(i, Math.random() < 0.5 ? -60 : window.innerWidth + 60, window.innerHeight * (0.3 + Math.random() * 0.5));
      await dragReveal(i, n);
    };

    const update = () => {
      raf = 0;
      const vh = window.innerHeight, vw = window.innerWidth, y = window.scrollY;
      const max = document.documentElement.scrollHeight - vh;
      vel = vel * 0.8 + (y - lastY) * 0.2; lastY = y;
      if (prog) prog.style.transform = `scaleX(${clamp(y / Math.max(1, max)).toFixed(4)})`;
      const sc = y > 24;
      if (nav && sc !== navSc) { navSc = sc; nav.classList.toggle('sc', sc); }
      if (reduced) return;

      /* reads */
      const tbR = tbs.map((t) => t.w.getBoundingClientRect());
      const rvR = rvs.map((n) => (n.classList.contains('in') ? null : n.getBoundingClientRect()));
      const bdR = builds.map((n) => (n.__st ? null : n.getBoundingClientRect()));
      const parR = pars.map((p) => p.ref.getBoundingClientRect());
      const scrR = scrubs.map((s) => s.n.getBoundingClientRect());
      const cntR = counts.map((n) => (n.__cnt ? null : n.getBoundingClientRect()));
      const grR = grows.map((n) => n.getBoundingClientRect());
      const scaR = scales.map((n) => n.getBoundingClientRect());
      const howR = howList ? howList.getBoundingClientRect() : null;
      const hoR = hows.map((h) => h.li.getBoundingClientRect());
      const wwR = worldWrap.current ? worldWrap.current.getBoundingClientRect() : null;
      const beltW = belts.map((b) => (b.inner ? b.inner.scrollWidth / 4 : 0));

      /* writes */
      // hero: slab tips back + drifts as you leave, mouse adds parallax; copy lifts and fades
      const ms = mouse.current;
      ms.x += (ms.tx - ms.x) * 0.1; ms.y += (ms.ty - ms.y) * 0.1;
      const hs = clamp(y / (vh * 0.95));
      if (heroSlab) {
        const wide = vw >= 1020;
        heroSlab.style.transform = `rotateY(${((wide ? -15 : -6) + ms.x * 7).toFixed(2)}deg) rotateX(${(5 - ms.y * 5 + hs * 24).toFixed(2)}deg) translate3d(0,${(hs * 70).toFixed(1)}px,0) scale(${(1 - hs * 0.12).toFixed(4)})`;
      }
      // The copy holds saved events and Open / Check-in buttons, so it must stay fully visible and
      // scroll with the page. Never fade or offset it while any of it is on screen.
      if (heroCopy) { heroCopy.style.translate = ''; heroCopy.style.opacity = ''; }
      if (heroStage) heroStage.style.translate = `0 ${(y * 0.07).toFixed(1)}px`;
      orbs.forEach((o, k) => { o.style.translate = `0 ${(y * (0.08 + k * 0.05)).toFixed(1)}px`; });
      pins.forEach((p, k) => { const d = 10 + k * 9; p.style.translate = `${(-ms.x * d).toFixed(1)}px ${(-ms.y * d * 0.7).toFixed(1)}px`; });
      if (Math.abs(ms.tx - ms.x) > 0.004 || Math.abs(ms.ty - ms.y) > 0.004) req(); // eslint-disable-line no-use-before-define

      // tilt-back stages
      const tiltMax = vw < 820 ? 11 : 28;
      tbs.forEach((t, k) => {
        if (!t.inner) return;
        const r = tbR[k];
        const c = r.top + r.height * 0.5;
        const te = smooth(clamp((c - vh * 0.5) / (vh * 0.55 + r.height * 0.15)));
        const ue = smooth(clamp((vh * 0.5 - c) / (vh * 0.7)));
        const str = te < 0.003 && ue < 0.003 ? '' : `rotateX(${(tiltMax * te).toFixed(2)}deg) translate3d(0,${(-ue * 22).toFixed(1)}px,0) scale(${(1 - 0.07 * te - 0.05 * ue).toFixed(4)})`;
        if (str !== t.last) { t.last = str; t.inner.style.transform = str; }
      });
      // parallax layers (individual `translate` property, never fights transform)
      pars.forEach((p, k) => { const r = parR[k]; p.n.style.translate = `0 ${((r.top + r.height * 0.5 - vh * 0.5) * p.k).toFixed(1)}px`; });
      // words that light up
      scrubs.forEach((s, k) => {
        const r = scrR[k];
        const p = clamp((vh * 0.9 - r.top) / (vh * 0.3 + r.height * 0.45));
        const n = s.words.length;
        s.words.forEach((w, i) => { const t = clamp(p * (n + 6) - i); w.style.opacity = (0.4 + 0.6 * t).toFixed(3); });
      });
      // zoom-in containers and big type
      grows.forEach((n, k) => { const r = grR[k]; const e = smooth(clamp((r.top + r.height * 0.5 - vh * 0.5) / (vh * 0.7))); n.style.scale = String((1 - 0.14 * e).toFixed(4)); });
      scales.forEach((n, k) => { const r = scaR[k]; const s = smooth(clamp((vh * 0.98 - r.top) / (vh * 0.62))); n.style.scale = String((0.74 + 0.26 * s).toFixed(4)); n.style.opacity = String((0.6 + 0.4 * s).toFixed(3)); });
      // scroll-driven marquees (+ a touch of velocity skew)
      belts.forEach((b, k) => {
        const w = beltW[k] || 1;
        const off = (y * 0.45) % w;
        b.n.style.translate = `${(b.dir < 0 ? -off : off - w).toFixed(1)}px 0`;
        b.n.style.transform = `skewX(${clamp(-b.dir * vel * 0.12, -9, 9).toFixed(2)}deg)`;
      });
      // count-ups
      counts.forEach((n, k) => { const r = cntR[k]; if (r && r.top < vh * 0.88) startCount(n); });
      // how-it-works: the step nearest the middle of the screen is in focus
      hows.forEach((h, k) => {
        const r = hoR[k]; const d = Math.abs(r.top + r.height * 0.4 - vh * 0.5) / (vh * 0.5);
        const f = 1 - clamp(d * 1.15);
        if (h.h) h.h.style.opacity = (0.7 + 0.3 * f).toFixed(3);
        if (h.p) h.p.style.opacity = (0.65 + 0.35 * f).toFixed(3);
        if (h.num) { h.num.style.scale = (0.9 + 0.2 * f).toFixed(3); h.num.style.borderColor = f > 0.7 ? 'rgba(109,125,255,.9)' : ''; }
      });
      rvs.forEach((n, k) => { const r = rvR[k]; if (r && r.top < vh * 0.92) n.classList.add('in'); });
      if (howR && rail) rail.style.transform = `scaleY(${clamp((vh * 0.72 - howR.top) / howR.height).toFixed(4)})`;
      // spatial world progress
      if (wwR) {
        const p = clamp(-wwR.top / Math.max(1, wwR.height - vh));
        worldP.current = p;
        const on = wwR.top < vh * 1.2 && wwR.bottom > -vh * 0.2;
        if (on !== lastWorldOn) { lastWorldOn = on; setWorldOn(on); }
        const idx = clamp(Math.round(p * 5) - 1, 0, 3);
        if (idx !== lastActive) { lastActive = idx; setActive(idx); }
      }
      // safety net: at the bottom of the page, reveal anything the trigger lines could not reach
      if (y >= max - 6) {
        rvs.forEach((n) => n.classList.add('in'));
        counts.forEach((n) => { if (!n.__cnt) startCount(n); });
        if (armed.current) builds.forEach((n) => { if (!n.__st) reveal(n); });
      }
      // section builds
      if (armed.current) {
        builds.forEach((n, k) => {
          const r = bdR[k];
          if (!r) return;
          if (r.bottom < 0 || vw < 820) { if (r.top < vh * 0.9) reveal(n); return; }
          if (r.top < vh * 0.82) startBuild(n);
        });
      }
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    const t1 = setTimeout(req, 500);
    const t2 = setInterval(req, 1200); // cheap safety net: re-evaluates after fonts / images settle
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    window.addEventListener('load', req);
    el.__req = req;
    return () => {
      clearTimeout(t1); clearInterval(t2); cancelAnimationFrame(raf);
      window.removeEventListener('scroll', req); window.removeEventListener('resize', req); window.removeEventListener('load', req);
    };
  }, [reduced, gl]);

  /* C. Spotlight cards follow the pointer */
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    const onMove = (e) => {
      const s = e.target.closest?.('.spot'); if (!s) return;
      const r = s.getBoundingClientRect();
      s.style.setProperty('--sx', `${e.clientX - r.left}px`); s.style.setProperty('--sy', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    return () => el.removeEventListener('pointermove', onMove);
  }, []);

  const onHeroMove = (e) => {
    if (reduced) return;
    mouse.current.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.current.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    root.current?.__req?.();
  };

  // The world flies the camera; DOM readouts are written directly so scrolling never re-renders the page.
  const onDepth = useCallback((d) => {
    if (hudTxt.current) hudTxt.current.textContent = `DEPTH ${String(Math.round(d * 118)).padStart(3, '0')}m`;
    if (railFill.current) railFill.current.style.transform = `scaleY(${d.toFixed(4)})`;
    introEl.current?.classList.toggle('on', d < 0.08);
    capEl.current?.classList.toggle('on', d >= 0.08);
  }, []);
  const jumpWorld = (i) => {
    const ww = worldWrap.current; if (!ww) return;
    const top = ww.getBoundingClientRect().top + window.scrollY;
    const y = top + ((i + 1) / 5) * (ww.offsetHeight - window.innerHeight) + 2;
    if (window.lenis) window.lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const nav = [['Explore', '#modes'], ['Events', '#events'], ['Venue', '#venue'], ['Features', '#features'], ['Claude', '#claude'], ['Discover', '/discover'], ['Blog', '/blog'], ['Help', '/help']];
  const onStart = (e) => {
    if (!inBranch) { startFree(e); return; }
    e.preventDefault(); setMenu(false); pickMode(branchMode[selectedBranch], 'create');
  };
  const worldOK = gl && !reduced;
  const cur = PATHS[active] || PATHS[0];
  const beltSet = (rev) => [0, 1, 2, 3].map((k) => (rev ? [...USES].reverse() : USES).map(([id, l]) => <span key={`${k}-${id}`}>{l}</span>));

  const startPanel = (
    <div className="panel" id="start">
      <span className="stick" aria-hidden="true">Free forever</span>
      {created ? createdView : (
        <>
          <h2 className="ph">Start free</h2>
          <label className="l" htmlFor="hero-title">{nameLabel}</label>
          <input id="hero-title" className="inp" value={formData.title} onChange={heroTitle} onKeyDown={(e) => e.key === 'Enter' && openWizard()} placeholder={namePh} autoComplete="off" />
          <div className="perf" aria-hidden="true" />
          <div className="choose" role="radiogroup" aria-label="Event mode">
            {MODES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={mode === x.id} data-mode={x.id} className={`ch${mode === x.id ? ' on' : ''}`} onClick={() => pickMode(x.id)}>
                <span className="chi"><x.icon size={16} strokeWidth={2} /></span>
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

  let branchNode = null;
  if (inBranch) {
    const b = branches[selectedBranch];
    const demo = branchDemos[selectedBranch];
    const bm = branchMode[selectedBranch];
    const cmp = COMPARES[selectedBranch];
    const others = PATHS.filter((pt) => pt.branch !== selectedBranch);
    const last = b.h.length - 1;
    branchNode = (
      <>
        <section id="branch" className="br-hero">
          <button type="button" className="br-back rv" onClick={backToAll}><ArrowRight size={15} style={{ transform: 'rotate(180deg)' }} />All options</button>
          <span className="eye rv" style={{ '--i': 1 }}>{b.eyebrow}</span>
          <h1 className="rv" style={{ '--i': 2 }}>{b.h.map((l, i) => (i === last ? <em key={l}>{l}</em> : <span key={l}>{l}<br /></span>))}</h1>
          <p className="lead rv" style={{ '--i': 3 }}>{b.p}</p>
          <div className="row rv" style={{ '--i': 4 }}>
            <button type="button" className="btn pri" onClick={() => pickMode(bm, 'create')}>{b.cta} <ArrowRight size={16} /></button>
            <span className="br-note">{b.note}</span>
          </div>
        </section>

        <section className="feat-s br-feat">
          <div className="sec-head"><span className="eye rv">What&rsquo;s included</span><h2 className="rv" data-v="blur" style={{ '--i': 1 }}>{b.incTitle}</h2></div>
          <div className="br-grid">
            {b.items.map(([I, t, d], i) => (
              <article key={t} className="bcard spot rv" data-v="scale" style={{ '--i': i % 3 }}>
                <I size={26} strokeWidth={1.6} /><h3>{t}</h3><p>{d}</p>
              </article>))}
          </div>
        </section>

        <section className="chap br-demo">
          <div className="chap-copy">
            <span className="eye rv">{demo.k}</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>{demo.h}</h2>
            <p className="rv" style={{ '--i': 2 }}>{demo.p}</p>
            {demo.links.length > 0 && <div className="row rv" style={{ '--i': 3, marginTop: 24 }}>{demo.links.map(([l, h]) => <a key={h} className="lnk" href={h}>{l}</a>)}</div>}
          </div>
          <div className="chap-stage rv" data-v="scale" style={{ '--i': 2 }}>
            <DeviceFrame variant={demo.device} url={demo.url}>{demo.node}</DeviceFrame>
          </div>
        </section>

        {selectedBranch === 'events' && (
          <section className="br-call">
            <div className="callout rv" data-v="left">
              <b>See it in action</b>
              <p>Invites and RSVP pages guests actually want to share. Live countdowns, who else is going, a QR entry pass, and a personalized share card for every guest. Try the real thing, no account needed.</p>
              <div className="row"><a className="btn pri sm" href="/demo/invite">Open the invite demo <ArrowUpRight size={14} /></a><a className="btn sm" href="/demo/rsvp"><Share2 size={14} /> Try the RSVP demo</a></div>
            </div>
            <div className="callout rv" data-v="right" style={{ '--i': 1 }}>
              <b>Need door security?</b>
              <p>Enterprise adds personalized QR invites, a check-in dashboard and real-time attendance analytics. For events with 50+ guests.</p>
              <div className="row"><button type="button" className="btn sm" onClick={() => selectBranch('enterprise')}>See Enterprise <ArrowRight size={14} /></button></div>
            </div>
          </section>)}

        {cmp && (
          <section className="br-cmp">
            <div className="sec-head"><span className="eye rv">{cmp.k}</span><h2 className="rv" data-v="blur" style={{ '--i': 1 }}>{cmp.h}</h2></div>
            <div className="vs">
              {cmp.cols.map((c, i) => (
                <div key={c.t} className={`vcard rv${c.on ? ' on' : ''}`} data-v="scale" style={{ '--i': i }}>
                  {c.tag && <span className="tagl">{c.tag}</span>}
                  <b><c.icon size={17} /> {c.t}</b><small>{c.sub}</small>
                  <dl>{c.rows.map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}</dl>
                </div>))}
            </div>
            {cmp.warn && <div className="note rv"><AlertCircle size={15} style={{ marginTop: 2, flexShrink: 0 }} /><span><b>{cmp.warn[0]}</b> {cmp.warn[1]}</span></div>}
          </section>)}

        <section className="br-others">
          <div className="sec-head"><span className="eye rv">Not quite it?</span><h2 className="rv" data-v="blur" style={{ '--i': 1 }}>The other three types.</h2></div>
          <div className="paths-grid br-ogrid">
            {others.map((pt, i) => (
              <article key={pt.id} className={`pcard spot rv tone-${pt.tone}`} data-v="scale" style={{ '--i': i }}>
                <div className="pc-top"><span className="pc-ic"><pt.icon size={18} strokeWidth={1.9} /></span><span className="pc-tag">{pt.tag}</span></div>
                <h3>{pt.h[0]}<br />{pt.h[1]}</h3>
                <div className="row"><button type="button" className="btn pri sm" onClick={() => selectBranch(pt.id)}>{pt.cta}</button></div>
              </article>))}
          </div>
        </section>

        <section id="create" className="cta-s">
          <div className="cta-copy">
            <span className="eye rv">Get started</span>
            <h2 data-scale>{b.cta}.</h2>
            <h3 className="crh rv">{m.title}</h3>
            <p className="crp rv">{m.blurb}</p>
            <ul className="incl rv">{m.incl.map((i) => <li key={i}><Check size={14} />{i}</li>)}</ul>
          </div>
          <div className="panel rv" data-v="scale" style={{ '--i': 2 }}>
            {created ? createdView : (
              <>
                <m.icon size={26} style={{ color: '#b9c1ff', marginBottom: 14 }} />
                <h2 className="ph" style={{ fontSize: 22 }}>{m.launch}</h2>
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
      </>
    );
  }

  return (
    <div ref={root} className={`h3d${reduced ? ' h3d-reduced' : ' h3d-hide'}${building ? ' h3d-building' : ''}`}>
      <SmoothScroll enabled={!building && !isMacApp()} />
      <AgentLayer />
      <div className="h3d-bg" aria-hidden="true"><i /><i /><b className="orb o1" /><b className="orb o2" /><b className="orb o3" /></div>
      <div className="h3d-progress" aria-hidden="true"><i /></div>

      {building && (
        <div className="h3d-status" role="status" aria-live="polite">
          <span className="pulse" /> Building your page
          <button type="button" onClick={() => root.current?.__skipBuild?.()}>Skip</button>
        </div>
      )}

      <HolidayDecor holiday={holiday} on={festive} onToggle={toggleFestive} />

      {/* NAV */}
      <header className="h3d-nav" data-b>
        <a href="#top" className="brand" aria-label={`${brand} home`} onClick={(e) => goHash(e, '#top')}><Logo size={28} />{festive && <HolidayHat holiday={holiday} />}<span>{brand}</span></a>
        <nav className="links" aria-label="Primary">
          {nav.map(([l, h]) => <a key={l} href={h} onClick={(e) => goHash(e, h)}>{l}</a>)}
        </nav>
        <a href="#start" className="btn pri sm" onClick={onStart}>Start free</a>
        <button className="burger" aria-label="Toggle menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)}>{menu ? <X /> : <Menu />}</button>
        {menu && (
          <div className="h3d-menu">
            {nav.map(([l, h]) => <a key={l} href={h} onClick={(e) => goHash(e, h)}>{l}</a>)}
            <a href="/terms">Terms</a><a href="/privacy">Privacy</a>
            <InstallApp className="btn inst" appName={brand} onOpen={() => setMenu(false)}>Install the app</InstallApp>
            <a href="#start" className="btn pri" onClick={onStart}>Start free</a>
          </div>
        )}
      </header>

      <main id="top">
        {inBranch ? branchNode : (<>
        {/* HERO */}
        <section className="h3d-hero" onPointerMove={onHeroMove}>
          <LiveSky festive={festive} />
          <div className="hero-copy">
            <span className="kick" data-b><i /> For event teams &amp; venues</span>
            <h1 data-b>Plan the night.<br /><em>Run the door.</em></h1>
            <p className="lead" data-b>One workspace for events and hospitality: team chat, tasks, RSVPs, check-in, and a live floor manager for restaurants.</p>
            <div className="hero-find" data-b>{slugFinder}{savedEvents}</div>
            <div className="hero-app-w" data-b><InstallApp className="btn inst" wrapperClassName="hero-app" hint="iPhone, iPad, Android and Mac" appName={brand}>Install the app</InstallApp></div>
          </div>
          <div className="hero-stage">
            <div className="tbw hero-slabw" data-heroslab data-b>
              <span className="halo" aria-hidden="true" />
              <div className="tb-in slab">
                <div className="slab-bar"><i /><i /><i /><span>planitapp.live/e/summer-rooftop</span></div>
                <div className="slab-img"><img src="/media/home-hero.webp" alt="A PlanIt event room being set up" /><span className="scan" aria-hidden="true" /></div>
                <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
              </div>
              <span className="pin p1"><i />RSVP 128 / 140</span>
              <span className="pin p2"><i />Table 12 · seated</span>
              <span className="pin p3"><i />Door · 3 scanned/min</span>
            </div>
            <div className="hero-panel" data-b>{startPanel}</div>
          </div>
        </section>

        <ul className="h3d-facts" data-b>{[['Free forever', 'No credit card, no per-seat pricing'], ['No guest accounts', 'Guests join by name with a personal QR'], ['Unlimited team', 'Organizers, vendors and volunteers'], ['Tidy by default', 'Event data auto-deleted 7 days after']].map(([t, d]) => <li key={t}><b>{t}</b>{d}</li>)}</ul>

        {/* SCROLL-DRIVEN MARQUEES */}
        <div className="h3d-belts" aria-hidden="true">
          <div className="belt-row" data-belt="-1"><div>{beltSet(false)}</div></div>
          <div className="belt-row alt" data-belt="1"><div>{beltSet(true)}</div></div>
        </div>

        {/* STATEMENT: words light up as you scroll */}
        <section className="statement">
          <div className="scrub" data-scrub>{STATEMENT.map((w, i) => <span key={`${w}-${i}`}>{w} </span>)}</div>
        </section>

        {/* NUMBERS */}
        <section className="numbers">
          <div className="num-grid">
            {NUMBERS.map(([n, u, l], i) => (
              <div key={l} className="num rv" data-v="scale" style={{ '--i': i }}>
                <b><span data-count={n}>{reduced ? n : 0}</span>{u && <small>{u}</small>}</b>
                <span>{l}</span>
              </div>))}
          </div>
        </section>

        {/* SPATIAL WORLD */}
        <section id="modes" className="world" ref={worldWrap} style={{ height: worldOK ? (mobile ? '420vh' : '520vh') : 'auto' }}>
          {worldOK ? (
            <div className="world-pin">
              <div className="world-canvas">
                <Suspense fallback={<div className="world-loading">Loading the world…</div>}>
                  <SpatialWorld paths={PATHS} progressRef={worldP} onPick={(p) => pickMode(p.id, 'create')} active={worldOn} mobile={mobile} onDepth={onDepth} />
                </Suspense>
              </div>
              <div className="world-vig" aria-hidden="true" />
              <div className="world-intro on" ref={introEl}>
                <span className="eye">Spatial canvas</span>
                <h2>Step into PlanIt.</h2>
                <p>Four ways to start, placed in space. Keep scrolling to travel, move your mouse to look around, click any card to launch it.</p>
              </div>
              <aside className="world-cap" ref={capEl} aria-live="polite">
                <span className={`tag tone-${cur.tone}`}><cur.icon size={14} />{cur.tag}</span>
                <h3>{cur.h[0]} {cur.h[1]}</h3>
                <p>{cur.p}</p>
                <div className="row">
                  <button className="btn pri sm" onClick={() => pickMode(cur.id, 'create')}>{cur.cta} <ArrowRight size={14} /></button>
                  <button className="btn sm ghost" onClick={() => selectBranch(cur.id)}>See everything</button>
                </div>
              </aside>
              <div className="world-hud" aria-hidden="true">
                <span ref={hudTxt}>DEPTH 000m</span>
                <div className="rail"><i ref={railFill} />{PATHS.map((p, i) => <button key={p.id} tabIndex={-1} className={active === i ? 'on' : ''} style={{ top: `${((i + 1) / 5) * 100}%` }} onClick={() => jumpWorld(i)}><b>{p.name}</b></button>)}</div>
              </div>
              <div className="world-keys" role="group" aria-label="Jump to a product">
                {PATHS.map((p, i) => <button key={p.id} className="sr-only focusable" onClick={() => jumpWorld(i)}>Travel to {p.name}</button>)}
              </div>
            </div>
          ) : (
            <div className="paths-s">
              <div className="sec-head"><span className="eye rv">Pick your path</span><h2 className="rv" style={{ '--i': 1 }}>Four ways to start.</h2></div>
              <div className="paths-grid">
                {PATHS.map((p) => (
                  <article key={p.id} className={`pcard spot tone-${p.tone}`}>
                    <div className="pc-top"><span className="pc-ic"><p.icon size={18} strokeWidth={1.9} /></span><span className="pc-tag">{p.tag}</span></div>
                    <h3>{p.h[0]}<br />{p.h[1]}</h3><p>{p.p}</p>
                    <ul className="chips">{p.who.map((c) => <li key={c}>{c}</li>)}</ul>
                    <div className="row"><button className="btn pri sm" onClick={() => pickMode(p.id, 'create')}>{p.cta}</button><button className="btn sm ghost" onClick={() => selectBranch(p.id)}>See everything</button></div>
                  </article>))}
              </div>
            </div>
          )}
        </section>

        {/* LIQUID REVEAL */}
        <section id="reveal" className="reveal">
          <div className="reveal-head">
            <span className="eye rv">Behind every event</span>
            <h2 className="rv" style={{ '--i': 1 }}>The part nobody sees <em>is the part we build.</em></h2>
            <p className="rv" style={{ '--i': 2 }}>Guests see a beautiful night. You see the seating plan, the guest list, the door count and the kitchen pass. Wipe the surface away.</p>
          </div>
          <div data-b><div data-grow><LiquidReveal reduced={reduced} /></div></div>
        </section>

        {/* EVENTS */}
        <section id="events" className="chap ch-events">
          <div id="showcase" />
          <div className="chap-copy">
            <span className="eye rv" data-v="left">Events management</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>One workspace for the whole team.</h2>
            <p className="rv" style={{ '--i': 2 }}>Chat, shared tasks, polls, budgets and RSVPs in a live space instead of five different apps. Tick a task off in the demo, it is the real thing.</p>
            <ul className="bul">
              {[['Guests RSVP in seconds', 'A shareable page on any phone. No app, no account.'], ['Your team plans together', 'Unlimited organizers, vendors and volunteers. Free.'], ['Tasks, polls, budget', 'Assign, vote, split expenses, all in one place.']].map(([t, d], i) => (
                <li key={t} className="rv" data-v="left" style={{ '--i': i + 3 }}><i><Check size={13} /></i><span><b>{t}</b>{d}</span></li>))}
            </ul>
            <div className="row rv" style={{ '--i': 6 }}>
              <button className="btn pri" onClick={() => pickMode('standard', 'create')}>Start with Events <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('standard')}>See Events</button>
              <a className="lnk" href="/demo/rsvp">Try the RSVP demo</a>
            </div>
          </div>
          <div className="chap-stage tbw" data-tb data-b>
            <div className="tb-in">
              <DeviceFrame variant="browser" url="/e/summer-rooftop">{demos.events}</DeviceFrame>
              <div className="phone-over" data-par="-0.12"><DeviceFrame variant="phone">{demos.rsvp}</DeviceFrame></div>
            </div>
          </div>
        </section>

        {/* VENUE */}
        <section id="venue" className="chap ch-venue">
          <div className="chap-stage tbw" data-tb data-b>
            <div className="tb-in"><DeviceFrame variant="browser" url="/e/taverna-roma/floor">{demos.venue}</DeviceFrame></div>
          </div>
          <div className="chap-copy">
            <span className="eye rv" data-v="right">Restaurant management</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Seat a walk-in in one tap.</h2>
            <p className="rv" style={{ '--i': 2 }}>A live floor map, a walk-in waitlist with wait estimates, QR reservations and public wait boards. Hit <b>Seat next</b> and the tightest-fit table goes to the next party.</p>
            <div className="stats rv" data-v="scale" style={{ '--i': 3 }}>
              {[['1 tap', 'to seat the next party'], ['Live', 'table states on every device'], ['0', 'expiry on your floor plan']].map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}
            </div>
            <div className="row rv" style={{ '--i': 4 }}>
              <button className="btn pri" onClick={() => pickMode('table-service', 'create')}>Set up your venue <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('table-service')}>See Venue</button>
            </div>
          </div>
        </section>

        {/* DOOR */}
        <section id="door" className="chap ch-door">
          <div className="chap-copy">
            <span className="eye rv" data-v="left">Visual demonstration</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Work the door yourself.</h2>
            <p className="rv" style={{ '--i': 2 }}>Scan guests in, hit a blocked or flagged one and override it with the manager PIN <b>1234</b>. Then fire a forged ticket and watch the security log catch it.</p>
            <div className="row rv" style={{ '--i': 3 }}>
              <button className="btn pri" onClick={() => pickMode('enterprise', 'create')}>Set up Enterprise <ArrowRight size={16} /></button>
              <button className="btn ghost" onClick={() => selectBranch('enterprise')}>See how the door works</button>
            </div>
          </div>
          <div className="chap-stage tbw" data-tb data-b>
            <div className="tb-in"><DeviceFrame variant="tablet" url="/e/tech-summit/check-in">{demos.enterprise}</DeviceFrame></div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="feat-s">
          <div className="sec-head">
            <span className="eye rv">Features &amp; capabilities</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Everything in one place. <em>Nothing across five apps.</em></h2>
          </div>
          <div className="bento">
            {FEATURES.map(([I, t, d, c], i) => (
              <article key={t} className={`bcard spot rv ${c || ''}`} data-v="scale" style={{ '--i': i % 4 }}>
                <span className="n">{String(i + 1).padStart(2, '0')}</span>
                <I size={26} strokeWidth={1.6} />
                <h3>{t}</h3><p>{d}</p>
              </article>))}
          </div>
          <div className="feat-end rv">
            <div><h3>And it is free.</h3><p>No credit card. No per-seat pricing.</p></div>
            <a className="btn pri" href="#create" onClick={(e) => goHash(e, '#create')}>Start free <ArrowRight size={15} /></a>
          </div>
        </section>

        {/* HOW */}
        <section id="how" className="how">
          <div className="how-head"><span className="eye rv">How it works</span><h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Live in about a minute.</h2></div>
          <ol className="how-list">
            <span className="rail" aria-hidden="true"><i /></span>
            {STEPS.map(([t, d], i) => <li key={t}><i>{`0${i + 1}`}</i><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </section>

        {/* CLAUDE + WHITE LABEL */}
        <section id="claude" className="duo">
          <div className="term" data-b data-par="0.05">
            <div className="term-bar"><i /><i /><i /><span>Claude · PlanIt connector</span></div>
            <ul>
              {['Add Sarah Jones, sarah@example.com', 'How many people have checked in so far?', 'Send an announcement: doors open in 10 minutes', 'Create 15 round tables of 10'].map((q, i) => (
                <li key={q} style={{ '--i': i }}><span className="u">{q}</span><span className="a"><Check size={13} /> Done.</span></li>))}
            </ul>
          </div>
          <div className="duo-copy">
            <span className="eye rv">Claude integration</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Run your event by talking to Claude.</h2>
            <p className="rv" style={{ '--i': 2 }}>Add PlanIt to Claude once, then just ask. Build the guest list, set up seating, send announcements and watch check-ins without opening the dashboard.</p>
            <div className="row rv" style={{ '--i': 3 }}>
              <a className="btn pri" target="_blank" rel="noopener noreferrer" href="https://claude.ai/customize/connectors?modal=add-custom-connector&mcpName=PlanIt&mcpServerUrl=https://planit-mcp.onrender.com/mcp">Add to Claude <ArrowUpRight size={15} /></a>
              <a className="btn ghost" href="/help#claude">How it works</a><a className="btn ghost" href="/mcp-docs">Docs</a>
            </div>
          </div>
        </section>

        <section id="white-label" className="wl" style={{ '--brand': BRANDS[brandIdx][0] }}>
          <div className="wl-copy">
            <span className="eye rv">White label</span>
            <h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Launch your own branded event platform.</h2>
            <p className="rv" style={{ '--i': 2 }}>Run PlanIt under your own name, logo and colours, on your own domain. Pick a colour and watch the platform take it on.</p>
            <div className="sw rv" style={{ '--i': 3 }} role="radiogroup" aria-label="Preview brand colour">
              {BRANDS.map(([c, n], i) => <button key={c} type="button" role="radio" aria-checked={i === brandIdx} aria-label={n} className={i === brandIdx ? 'on' : ''} style={{ background: c }} onClick={() => setBrandIdx(i)} />)}
            </div>
            <a className="btn pri rv" style={{ '--i': 4 }} href="/white-label">Explore white label <ArrowUpRight size={15} /></a>
          </div>
          <div className="wl-prev rv" data-v="right" style={{ '--i': 2 }} aria-hidden="true">
            <div className="bar"><b>Your Brand</b><span /><span /><span /></div>
            <div className="hero"><i /><i /><i /></div>
            <div className="btnp">Start free</div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="faq-s">
          <div className="faq-head"><span className="eye rv">FAQ</span><h2 className="rv" data-v="blur" style={{ '--i': 1 }}>Good questions.</h2><p className="rv" style={{ '--i': 2 }}>The short answers. Anything else, the help centre has it.</p></div>
          <div className="faq">{FAQ.map(([q, a], i) => <details key={q} className="rv" style={{ '--i': i % 3 }}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        {/* CALL TO ACTION */}
        <section id="create" className="cta-s">
          <div className="cta-copy">
            <span className="eye rv">Get started</span>
            <h2 data-scale>Open the <em>doors.</em></h2>
            <div className="mtabs rv" role="tablist" aria-label="Event type">
              {MODES.map((x) => <button key={x.id} role="tab" aria-selected={mode === x.id} className={`mt${mode === x.id ? ' on' : ''}`} onClick={() => pickMode(x.id)}><x.icon size={15} />{x.tab}</button>)}
            </div>
            <h3 className="crh rv">{m.title}</h3>
            <p className="crp rv">{m.blurb}</p>
            <ul className="incl rv">{m.incl.map((i) => <li key={i}><Check size={14} />{i}</li>)}</ul>
          </div>
          <div className="panel rv" data-v="scale" style={{ '--i': 2 }}>
            {created ? createdView : (
              <>
                <m.icon size={26} style={{ color: '#b9c1ff', marginBottom: 14 }} />
                <h2 className="ph" style={{ fontSize: 22 }}>{m.launch}</h2>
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
        </>)}
      </main>

      {/* FOOTER */}
      <footer className="h3d-foot">
        <div className="word" aria-hidden="true" data-par="-0.06">{brand}</div>
        <div className="cols">
          <div className="about"><Logo size={32} /><p>The planning hub for event teams, plus standalone RSVP pages when that&rsquo;s all you need.</p></div>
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
