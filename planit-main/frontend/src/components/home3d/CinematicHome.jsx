/**
 * CinematicHome: the PlanIt homepage.
 *   - Dark, quiet, Apple / Linear / Vercel direction (Geist type, hairlines, one accent).
 *   - Unnamed agent cursors drag a selection frame over each element and reveal it. The cursor, the frame
 *     and the reveal all run off ONE progress value read from the element's live rect every frame, so they
 *     always match the asset exactly (even while the page is scrolling).
 *   - Tilt-back scroll: stages start tipped back in 3D and settle flat as they reach the middle of the screen.
 *   - Liquid reveal canvas, spotlight cards, a pinned-free feature bento (no horizontal hijacking).
 * All product logic (create wizard, finder, saved events...) is passed in from pages/Home.jsx.
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Menu, X, AlertCircle, MousePointer2 } from 'lucide-react';
import { SmoothScroll } from '../liquid/LiquidKit';
import './home3d.css';

/* ── helpers ───────────────────────────────────────────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const smooth = (t) => t * t * (3 - 2 * t);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const prefersReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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
  await moveTo(i, () => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top }; }, clamp(dist * 0.3, 260, 560), (Math.random() - 0.5) * 110);
  grab(i, true);
  const f = makeFrame(AGENTS[i]);
  await tween(clamp(r0.width * 0.45, 380, 720), (k) => {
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
      ctx.fillStyle = '#fff'; ctx.font = `600 ${clamp(W * 0.034, 20, 36)}px Geist, Inter, system-ui, sans-serif`;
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
export default function CinematicHome(props) {
  const {
    brand, Logo, DeviceFrame, MODES, PATHS, FEATURES, USES, STEPS, FAQ, mode, m, created, createdView, formData,
    heroTitle, openWizard, pickMode, selectBranch, goHash, nameLabel, namePh, slugFinder, savedEvents, InstallApp,
    demos, menu, setMenu, startFree,
  } = props;

  const root = useRef(null);
  const [reduced] = useState(prefersReduced);
  const [building, setBuilding] = useState(() => !prefersReduced() && typeof window !== 'undefined' && window.scrollY < 48);
  const armed = useRef(false);
  const started = useRef(false);
  const [brandIdx, setBrandIdx] = useState(0);
  const BRANDS = [['#6d7dff', 'Midnight'], ['#ff7ac6', 'Rosé'], ['#12a36b', 'Evergreen'], ['#ff7a2f', 'Ember']];

  /* A. Opening build: cursors draw each hero element into place (scroll is held without touching layout). */
  useEffect(() => {
    if (started.current) return undefined;
    started.current = true;
    const el = root.current;
    if (!el || reduced) { armed.current = true; setBuilding(false); return undefined; }
    const vw = window.innerWidth, vh = window.innerHeight;
    const lite = vw < 820;
    Cur.max = lite ? 2 : 4;
    const all = [...el.querySelectorAll('[data-b]')];
    const fresh = window.scrollY < 48;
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
      e.preventDefault();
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
    Promise.race([
      Promise.all(groups.map(async (g, i) => { await sleep(i * 140); for (const n of g) await dragReveal(i, n); })),
      sleep(9000),
    ]).then(() => sleep(220)).then(finish);
    return undefined;
  }, [reduced]);

  /* B. One scroll loop: progress bar, tilt-back stages, reveal-on-scroll, section builds. Reads first, writes second. */
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    const prog = el.querySelector('.h3d-progress i');
    const nav = el.querySelector('.h3d-nav');
    const rail = el.querySelector('.how-list .rail i');
    const howList = el.querySelector('.how-list');
    const tbs = [...el.querySelectorAll('[data-tb]')].map((w) => ({ w, inner: w.querySelector('.tb-in'), last: '' }));
    const rvs = [...el.querySelectorAll('.rv')];
    const builds = [...el.querySelectorAll('[data-b]')];
    let raf = 0, navSc = false;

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
      if (prog) prog.style.transform = `scaleX(${clamp(y / Math.max(1, max)).toFixed(4)})`;
      const sc = y > 24;
      if (nav && sc !== navSc) { navSc = sc; nav.classList.toggle('sc', sc); }
      if (reduced) return;

      // reads
      const tbR = tbs.map((t) => t.w.getBoundingClientRect());
      const rvR = rvs.map((n) => (n.classList.contains('in') ? null : n.getBoundingClientRect()));
      const bdR = builds.map((n) => (n.__st ? null : n.getBoundingClientRect()));
      const howR = howList ? howList.getBoundingClientRect() : null;

      // writes
      const tiltMax = vw < 820 ? 11 : 26;
      tbs.forEach((t, k) => {
        if (!t.inner) return;
        const r = tbR[k];
        const c = r.top + r.height * 0.5;
        const te = smooth(clamp((c - vh * 0.5) / (vh * 0.55 + r.height * 0.15)));
        const ue = smooth(clamp((vh * 0.5 - c) / (vh * 0.7)));
        const str = te < 0.003 && ue < 0.003 ? '' : `rotateX(${(tiltMax * te).toFixed(2)}deg) translate3d(0,${(-ue * 22).toFixed(1)}px,0) scale(${(1 - 0.06 * te - 0.05 * ue).toFixed(4)})`;
        if (str !== t.last) { t.last = str; t.inner.style.transform = str; }
      });
      rvs.forEach((n, k) => { const r = rvR[k]; if (r && r.top < vh * 0.92) n.classList.add('in'); });
      if (howR && rail) rail.style.transform = `scaleY(${clamp((vh * 0.72 - howR.top) / howR.height).toFixed(4)})`;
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
    return () => {
      clearTimeout(t1); clearInterval(t2); cancelAnimationFrame(raf);
      window.removeEventListener('scroll', req); window.removeEventListener('resize', req); window.removeEventListener('load', req);
    };
  }, [reduced]);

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

  const nav = [['Explore', '#modes'], ['Events', '#events'], ['Venue', '#venue'], ['Features', '#features'], ['Claude', '#claude'], ['Discover', '/discover'], ['Blog', '/blog'], ['Help', '/help']];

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

  return (
    <div ref={root} className={`h3d${reduced ? ' h3d-reduced' : ' h3d-hide'}${building ? ' h3d-building' : ''}`}>
      <SmoothScroll enabled={!building} />
      <AgentLayer />
      <div className="h3d-bg" aria-hidden="true"><i /><i /></div>
      <div className="h3d-progress" aria-hidden="true"><i /></div>

      {building && (
        <div className="h3d-status" role="status" aria-live="polite">
          <span className="pulse" /> Building your page
          <button type="button" onClick={() => root.current?.__skipBuild?.()}>Skip</button>
        </div>
      )}

      {/* NAV */}
      <header className="h3d-nav" data-b>
        <a href="#top" className="brand" aria-label={`${brand} home`} onClick={(e) => goHash(e, '#top')}><Logo size={28} /><span>{brand}</span></a>
        <nav className="links" aria-label="Primary">
          {nav.map(([l, h]) => <a key={l} href={h} onClick={(e) => goHash(e, h)}>{l}</a>)}
        </nav>
        <a href="#start" className="btn pri sm" onClick={startFree}>Start free</a>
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
        <section className="h3d-hero">
          <div className="hero-copy">
            <span className="kick" data-b><i /> For event teams &amp; venues</span>
            <h1 data-b>Plan the night.<br /><em>Run the door.</em></h1>
            <p className="lead" data-b>One workspace for events and hospitality: team chat, tasks, RSVPs, check-in, and a live floor manager for restaurants.</p>
            <div className="hero-find" data-b>{slugFinder}{savedEvents}</div>
            <div className="hero-app-w" data-b><InstallApp className="btn inst" wrapperClassName="hero-app" hint="iPhone, iPad, Android and Mac" appName={brand}>Install the app</InstallApp></div>
          </div>
          <div className="hero-panel" data-b>{startPanel}</div>
        </section>

        {/* TILT-BACK STAGE */}
        <section className="h3d-stage" aria-label="PlanIt in use">
          <div className="tbw" data-tb data-b>
            <div className="tb-in slab">
              <div className="slab-bar"><i /><i /><i /><span>planitapp.live/e/summer-rooftop</span></div>
              <div className="slab-img"><img src="/media/home-hero.webp" alt="A PlanIt event room being set up" /></div>
              <span className="pin p1"><i />RSVP 128 / 140</span>
              <span className="pin p2"><i />Table 12 · seated</span>
              <span className="pin p3"><i />Door · 3 scanned/min</span>
            </div>
          </div>
        </section>
        <ul className="h3d-facts" data-b>{[['Free forever', 'No credit card, no per-seat pricing'], ['No guest accounts', 'Guests join by name with a personal QR'], ['Unlimited team', 'Organizers, vendors and volunteers'], ['Tidy by default', 'Event data auto-deleted 7 days after']].map(([t, d]) => <li key={t}><b>{t}</b>{d}</li>)}</ul>

        <div className="h3d-belt" aria-hidden="true"><div>{[0, 1].map((k) => USES.map(([id, l]) => <span key={`${k}-${id}`}>{l}</span>))}</div></div>

        {/* FOUR PATHS */}
        <section id="modes" className="paths-s">
          <div className="sec-head">
            <span className="eye rv">Pick your path</span>
            <h2 className="rv" style={{ '--i': 1 }}>Four ways to start.</h2>
            <p className="rv" style={{ '--i': 2 }}>Each one has its own page with a live demo. Pick the one that sounds like you, or start with Events and grow from there.</p>
          </div>
          <div className="paths-grid" data-b>
            {PATHS.map((p, i) => (
              <article key={p.id} className={`pcard spot tone-${p.tone}`}>
                <div className="pc-top"><span className="pc-ic"><p.icon size={18} strokeWidth={1.9} /></span><span className="pc-tag">{p.tag}</span><span className="pc-n">0{i + 1}</span></div>
                <h3>{p.h[0]}<br />{p.h[1]}</h3>
                <p>{p.p}</p>
                <ul className="chips">{p.who.map((c) => <li key={c}>{c}</li>)}</ul>
                <div className="row">
                  <button className="btn pri sm" onClick={() => pickMode(p.id, 'create')}>{p.cta} <ArrowRight size={14} /></button>
                  <button className="btn sm ghost" onClick={() => selectBranch(p.id)}>See everything</button>
                </div>
              </article>))}
          </div>
        </section>

        {/* LIQUID REVEAL */}
        <section id="reveal" className="reveal">
          <div className="reveal-head">
            <span className="eye rv">Behind every event</span>
            <h2 className="rv" style={{ '--i': 1 }}>The part nobody sees <em>is the part we build.</em></h2>
            <p className="rv" style={{ '--i': 2 }}>Guests see a beautiful night. You see the seating plan, the guest list, the door count and the kitchen pass. Wipe the surface away.</p>
          </div>
          <div data-b><LiquidReveal reduced={reduced} /></div>
        </section>

        {/* EVENTS */}
        <section id="events" className="chap ch-events">
          <div id="showcase" />
          <div className="chap-copy">
            <span className="eye rv">Events management</span>
            <h2 className="rv" style={{ '--i': 1 }}>One workspace for the whole team.</h2>
            <p className="rv" style={{ '--i': 2 }}>Chat, shared tasks, polls, budgets and RSVPs in a live space instead of five different apps. Tick a task off in the demo, it is the real thing.</p>
            <ul className="bul">
              {[['Guests RSVP in seconds', 'A shareable page on any phone. No app, no account.'], ['Your team plans together', 'Unlimited organizers, vendors and volunteers. Free.'], ['Tasks, polls, budget', 'Assign, vote, split expenses, all in one place.']].map(([t, d], i) => (
                <li key={t} className="rv" style={{ '--i': i + 3 }}><i><Check size={13} /></i><span><b>{t}</b>{d}</span></li>))}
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
              <div className="phone-over"><DeviceFrame variant="phone">{demos.rsvp}</DeviceFrame></div>
            </div>
          </div>
        </section>

        {/* VENUE */}
        <section id="venue" className="chap ch-venue">
          <div className="chap-stage tbw" data-tb data-b>
            <div className="tb-in"><DeviceFrame variant="browser" url="/e/taverna-roma/floor">{demos.venue}</DeviceFrame></div>
          </div>
          <div className="chap-copy">
            <span className="eye rv">Restaurant management</span>
            <h2 className="rv" style={{ '--i': 1 }}>Seat a walk-in in one tap.</h2>
            <p className="rv" style={{ '--i': 2 }}>A live floor map, a walk-in waitlist with wait estimates, QR reservations and public wait boards. Hit <b>Seat next</b> and the tightest-fit table goes to the next party.</p>
            <div className="stats rv" style={{ '--i': 3 }}>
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
            <span className="eye rv">Visual demonstration</span>
            <h2 className="rv" style={{ '--i': 1 }}>Work the door yourself.</h2>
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
            <h2 className="rv" style={{ '--i': 1 }}>Everything in one place. <em>Nothing across five apps.</em></h2>
          </div>
          <div className="bento" data-b>
            {FEATURES.map(([I, t, d, c], i) => (
              <article key={t} className={`bcard spot ${c || ''}`}>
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
          <div className="how-head"><span className="eye rv">How it works</span><h2 className="rv" style={{ '--i': 1 }}>Live in about a minute.</h2></div>
          <ol className="how-list">
            <span className="rail" aria-hidden="true"><i /></span>
            {STEPS.map(([t, d], i) => <li key={t} className="rv" style={{ '--i': 1 }}><i>{`0${i + 1}`}</i><h3>{t}</h3><p>{d}</p></li>)}
          </ol>
        </section>

        {/* CLAUDE + WHITE LABEL */}
        <section id="claude" className="duo">
          <div className="term" data-b>
            <div className="term-bar"><i /><i /><i /><span>Claude · PlanIt connector</span></div>
            <ul>
              {['Add Sarah Jones, sarah@example.com', 'How many people have checked in so far?', 'Send an announcement: doors open in 10 minutes', 'Create 15 round tables of 10'].map((q, i) => (
                <li key={q} style={{ '--i': i }}><span className="u">{q}</span><span className="a"><Check size={13} /> Done.</span></li>))}
            </ul>
          </div>
          <div className="duo-copy">
            <span className="eye rv">Claude integration</span>
            <h2 className="rv" style={{ '--i': 1 }}>Run your event by talking to Claude.</h2>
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
            <h2 className="rv" style={{ '--i': 1 }}>Launch your own branded event platform.</h2>
            <p className="rv" style={{ '--i': 2 }}>Run PlanIt under your own name, logo and colours, on your own domain. Pick a colour and watch the platform take it on.</p>
            <div className="sw rv" style={{ '--i': 3 }} role="radiogroup" aria-label="Preview brand colour">
              {BRANDS.map(([c, n], i) => <button key={c} type="button" role="radio" aria-checked={i === brandIdx} aria-label={n} className={i === brandIdx ? 'on' : ''} style={{ background: c }} onClick={() => setBrandIdx(i)} />)}
            </div>
            <a className="btn pri rv" style={{ '--i': 4 }} href="/white-label">Explore white label <ArrowUpRight size={15} /></a>
          </div>
          <div className="wl-prev rv" style={{ '--i': 2 }} aria-hidden="true">
            <div className="bar"><b>Your Brand</b><span /><span /><span /></div>
            <div className="hero"><i /><i /><i /></div>
            <div className="btnp">Start free</div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="faq-s">
          <div className="faq-head"><span className="eye rv">FAQ</span><h2 className="rv" style={{ '--i': 1 }}>Good questions.</h2><p className="rv" style={{ '--i': 2 }}>The short answers. Anything else, the help centre has it.</p></div>
          <div className="faq rv">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        {/* CALL TO ACTION */}
        <section id="create" className="cta-s">
          <div className="cta-copy">
            <span className="eye rv">Get started</span>
            <h2 className="rv" style={{ '--i': 1 }}>Open the <em>doors.</em></h2>
            <div className="mtabs rv" role="tablist" aria-label="Event type">
              {MODES.map((x) => <button key={x.id} role="tab" aria-selected={mode === x.id} className={`mt${mode === x.id ? ' on' : ''}`} onClick={() => pickMode(x.id)}><x.icon size={15} />{x.tab}</button>)}
            </div>
            <h3 className="crh rv">{m.title}</h3>
            <p className="crp rv">{m.blurb}</p>
            <ul className="incl rv">{m.incl.map((i) => <li key={i}><Check size={14} />{i}</li>)}</ul>
          </div>
          <div className="panel rv" style={{ '--i': 2 }}>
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
      </main>

      {/* FOOTER */}
      <footer className="h3d-foot">
        <div className="word" aria-hidden="true">{brand}</div>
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
