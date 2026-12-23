/* Winter snow: falling flakes, a snow bank, and snowballs you can roll and stack.
   Season: Dec 1 to end of February. ?snow=on forces it, ?snow=off hides it. */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search).get('snow');
  const month = new Date().getMonth();
  if (q === 'off' || (q !== 'on' && ![11, 0, 1].includes(month))) return;

  const KEY = 'planit-snow', MIN = 10, MAX = 52, SIT = 0.82;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}

  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:58';
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:10px;bottom:44px;z-index:59;display:flex;gap:6px';
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.onclick = fn;
    b.style.cssText = 'font:13px system-ui,sans-serif;padding:6px 11px;border-radius:16px;border:1px solid #ffffff55;background:#0b1a30dd;color:#fff;cursor:pointer';
    bar.appendChild(b);
    return b;
  };
  document.body.append(cv, bar);
  const g = cv.getContext('2d');

  let W = 0, H = 0, ground = 0, balls = [], flakes = [], drag = null, last = 0, raf = 0;
  let on = saved.on !== false;

  const ball = (x, r, under) => {
    const b = { x, y: 0, r, under: under || null, vy: 0, dx: 0, spin: Math.random() * 6 };
    b.y = under ? under.y - (under.r + r) * SIT : ground - r * 0.85;
    balls.push(b);
    return b;
  };
  const above = b => balls.find(o => o.under === b);
  const stackOf = b => { const s = []; for (; b; b = above(b)) s.push(b); return s; };

  function save() {
    const data = balls.map(b => [b.x / W, b.r, balls.indexOf(b.under)]);
    try { localStorage.setItem(KEY, JSON.stringify({ on, balls: data })); } catch (e) {}
  }
  function starter() {
    balls = [];
    const x = W < 700 ? 34 : Math.max(70, W * 0.1);
    if (W < 700) { ball(x, 11, ball(x, 14, ball(x, 19))); return; }
    const a = ball(x, 36), b = ball(x, 27, a);
    ball(x, 20, b);
    ball(x + 130, 19);
  }
  function resize() {
    const oldW = W, d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; ground = H - 20;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    balls.forEach(b => { if (oldW) b.x *= W / oldW; });
    balls.filter(b => !b.under).forEach(root => stackOf(root).forEach(b => {
      b.y = b.under ? b.under.y - (b.under.r + b.r) * SIT : ground - b.r * 0.85;
    }));
    const n = still ? 0 : Math.min(120, Math.round(W * H / 14000));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2, p: Math.random() * 6 }));
  }

  /* the ball a falling ball would land on */
  function support(b) {
    const mine = stackOf(b);
    return balls.filter(o => !mine.includes(o) && !above(o) && o !== drag?.b &&
      Math.abs(o.x - b.x) < o.r * 0.95 && b.r <= o.r * 1.2 && b.y < o.y)
      .sort((m, n) => m.y - n.y)[0];
  }

  function update(dt, t) {
    const k = 1 - Math.exp(-22 * dt);
    if (drag) {
      const b = drag.b;
      const tx = Math.max(b.r, Math.min(W - b.r, drag.px - drag.ox));
      const rolling = !above(b) && drag.py > ground - b.r * 2;
      const ty = rolling ? ground - b.r * 0.85 : drag.py - drag.oy;
      const before = b.x;
      b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
      if (rolling) {
        const moved = b.x - before;
        b.spin += moved / b.r;
        if (b.y > ground - b.r * 1.3) b.r = Math.min(MAX, b.r + Math.abs(moved) * 0.035);
      }
    }
    /* lower balls first, so stacks follow smoothly */
    [...balls].sort((a, b) => b.y - a.y).forEach(b => {
      if (b === drag?.b) return;
      if (b.under) {
        b.x += (b.under.x + b.dx - b.x) * k;
        b.y += (b.under.y - (b.under.r + b.r) * SIT - b.y) * k;
        return;
      }
      const s = support(b);
      const rest = s ? s.y - (s.r + b.r) * SIT : ground - b.r * 0.85;
      b.vy += 1800 * dt; b.y += b.vy * dt;
      if (b.y >= rest) {
        b.y = rest;
        if (s) { b.under = s; b.dx = Math.max(-s.r * 0.15, Math.min(s.r * 0.15, b.x - s.x)); b.vy = 0; save(); }
        else b.vy = b.vy > 160 && !still ? -b.vy * 0.22 : 0;
      }
    });
    flakes.forEach(f => {
      f.y += (14 + f.r * 16) * dt; f.x += Math.sin(t / 1300 + f.p) * 0.25;
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
    });
  }

  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (w, c, ...p) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };

  function paint(b) {
    const { x, y, r } = b;
    const s = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r);
    s.addColorStop(0, '#fff'); s.addColorStop(0.7, '#eef3f8'); s.addColorStop(1, '#bfcddd');
    dot(x, y, r, s);
    for (let i = 0; i < 5; i++) {
      const a = b.spin + i * 1.9, d = r * (0.25 + (i % 3) * 0.22);
      dot(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.045, '#aebfd399');
    }
  }
  function dress(root) {
    const s = stackOf(root);
    if (s.length < 2) return;
    const head = s[s.length - 1], { x, y, r } = head;
    if (s.length > 2) {
      const m = s[s.length - 2];
      for (const d of [-1, 1]) {
        const ex = m.x + d * m.r * 1.8, ey = m.y - m.r * 0.5;
        line(3, '#7a5439', m.x + d * m.r * 0.85, m.y, ex, ey);
        line(2, '#7a5439', ex - d * 7, ey + 3, ex - d * 4, ey - 8);
      }
    }
    line(r * 0.34, '#2f9e5b', x - r * 0.75, y + r * 0.72, x, y + r * 0.92, x + r * 0.75, y + r * 0.72);
    line(r * 0.3, '#24824a', x + r * 0.35, y + r * 0.95, x + r * 0.5, y + r * 1.7);
    dot(x - r * 0.3, y - r * 0.2, r * 0.1, '#1b2430');
    dot(x + r * 0.3, y - r * 0.2, r * 0.1, '#1b2430');
    g.fillStyle = '#f08a2c'; g.beginPath();
    g.moveTo(x, y); g.lineTo(x + r * 0.95, y + r * 0.2); g.lineTo(x, y + r * 0.3); g.fill();
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    flakes.forEach(f => dot(f.x, f.y, f.r, '#ffffffaa'));
    g.fillStyle = '#e9eff6'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, ground - 5 + Math.sin(x / 90) * 3 + Math.sin(x / 37) * 2);
    g.lineTo(W, H); g.fill();
    balls.filter(b => !b.under).forEach(root => { stackOf(root).forEach(paint); dress(root); });
  }

  function frame(t) {
    const dt = Math.min((t - last) / 1000 || 0.016, 0.033);
    last = t;
    update(dt, t); draw();
    raf = requestAnimationFrame(frame);
  }

  /* input: the canvas ignores the pointer, so the page under it keeps working */
  const hit = (x, y) => [...balls].reverse().filter(b => Math.hypot(x - b.x, y - b.y) <= Math.max(b.r, 20))
    .sort((a, b) => a.y - b.y)[0];
  const blocked = e => !on || bar.contains(e.target) || e.target.closest?.('dialog,[role="dialog"],input,textarea,select');
  const onGround = e => e.clientY >= ground - 8 && !e.target.closest?.('a,button');

  addEventListener('pointerdown', e => {
    if (e.button || drag || blocked(e)) return;
    let b = hit(e.clientX, e.clientY), fresh = false;
    if (!b && onGround(e)) {
      if (balls.length >= 30) return;
      b = ball(e.clientX, MIN); fresh = true;
    }
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    b.under = null; b.vy = 0;
    balls.push(...balls.splice(balls.indexOf(b), 1)); /* draw on top */
    drag = { b, id: e.pointerId, fresh, moved: false, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, ox: e.clientX - b.x, oy: e.clientY - b.y };
  }, true);
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.px = e.clientX; drag.py = e.clientY;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true;
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { b, fresh, moved } = drag;
    drag = null;
    if (fresh && !moved) balls.splice(balls.indexOf(b), 1);
    if (moved) { /* a drag must not also click what is underneath */
      const stop = ev => { ev.preventDefault(); ev.stopPropagation(); };
      addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', stop, true), 50);
    }
    setTimeout(save, 700);
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    if (!blocked(e) && (hit(t.clientX, t.clientY) || onGround(e))) e.preventDefault();
  }, { passive: false, capture: true });

  const toggle = button('', () => { on = !on; apply(); save(); });
  const reset = button('Reset snowmen', () => { drag = null; starter(); save(); });
  function apply() {
    toggle.textContent = on ? 'Hide snow' : 'Let it snow';
    reset.hidden = !on; reset.style.display = on ? '' : 'none';
    cv.style.display = on ? '' : 'none';
    cancelAnimationFrame(raf);
    if (on) raf = requestAnimationFrame(frame);
  }

  resize();
  if (saved.balls?.length) {
    saved.balls.forEach(([x, r]) => ball(x * W, r));
    saved.balls.forEach(([, , u], i) => { balls[i].under = balls[u] || null; });
    resize();
  } else starter();
  addEventListener('resize', resize);
  apply();
})();
