/* Winter snow: soft flakes, and snow settled on a random ledge near the top of the page.
   Drag on that snow to roll a ball (three at most). Drag a ball off the ledge to drop it.
   Season: Dec 1 to end of February. ?snow=on forces it, ?snow=off hides it. */
(() => {
  'use strict';
  const q = new URLSearchParams(location.search).get('snow');
  const month = new Date().getMonth();
  if (q === 'off' || (q !== 'on' && ![11, 0, 1].includes(month))) return;

  const MIN = 7, MAX = 27, SIT = 0.8, LIMIT = 3;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:58';
  document.body.appendChild(cv);
  const g = cv.getContext('2d');
  const rand = (a, b) => a + Math.random() * (b - a);

  let W = 0, H = 0, flakes = [], balls = [], drag = null, last = 0, age = 0;
  let host = null, ledge = null, searched = -9;

  /* one soft flake, drawn once and reused */
  const soft = document.createElement('canvas');
  soft.width = soft.height = 16;
  const sg = soft.getContext('2d'), fade = sg.createRadialGradient(8, 8, 0, 8, 8, 8);
  fade.addColorStop(0, '#fff'); fade.addColorStop(0.45, '#ffffffcc'); fade.addColorStop(1, '#fff0');
  sg.fillStyle = fade; sg.fillRect(0, 0, 16, 16);

  /* fixed grain, so snow does not shimmer between frames */
  const grain = Array.from({ length: 260 }, () => [Math.random(), Math.random(), rand(0.35, 1)]);
  const lumps = [rand(0, 6), rand(0, 6), rand(0, 6)];

  /* a "roof": any boxed element near the top of the page with clear sky above it */
  function findLedge() {
    const found = [...document.querySelectorAll('#root *')].filter(el => {
      const r = el.getBoundingClientRect(), top = r.top + scrollY;
      if (r.width < 220 || r.height < 36 || r.width > W * 0.92 || top < 130 || top > H * 0.85) return false;
      const c = getComputedStyle(el);
      if (c.visibility === 'hidden' || c.position === 'fixed') return false;
      return parseFloat(c.borderTopWidth) > 0 || !/transparent|, 0\)$/.test(c.backgroundColor);
    });
    host = found[Math.floor(Math.random() * found.length)] || null;
    if (host) balls = [];
  }

  function place() {
    if (!host || !host.isConnected) {
      host = ledge = null;
      if (age - searched > 1) { searched = age; findLedge(); }
      if (!host) return;
    }
    const r = host.getBoundingClientRect();
    const inset = Math.min(14, parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0) / 2;
    ledge = r.width ? { x: r.left + inset, y: r.top, w: r.width - inset * 2 } : null;
  }

  /* how deep the snow is at x along the ledge; it builds up slowly */
  function depth(x) {
    const edge = Math.min(1, Math.sqrt(Math.max(0, Math.min(x, ledge.w - x)) / 22));
    const bumps = Math.sin(x / 61 + lumps[0]) * 2.2 + Math.sin(x / 23 + lumps[1]) * 1.1 + Math.sin(x / 9 + lumps[2]) * 0.35;
    return edge * (6 + Math.min(1, age / 60) * 5 + bumps);
  }

  /* ball positions are relative to the ledge, so they scroll with it */
  const above = b => balls.find(o => o.under === b);
  const stackOf = b => { const s = []; for (; b; b = above(b)) s.push(b); return s; };
  const onLedge = b => b.x > -b.r * 0.3 && b.x < ledge.w + b.r * 0.3;
  const floor = b => -depth(Math.max(0, Math.min(ledge.w, b.x))) * 0.6 - b.r * 0.85;

  function update(dt) {
    const k = 1 - Math.exp(-20 * dt);
    if (drag) {
      const b = drag.b, tx = drag.px - drag.ox - ledge.x, py = drag.py - ledge.y;
      const rolling = !above(b) && onLedge(b) && Math.abs(py) < b.r + 18;
      const before = b.x;
      b.x += (tx - b.x) * k;
      b.y += ((rolling ? floor(b) : drag.py - drag.oy - ledge.y) - b.y) * k;
      if (rolling) {
        const moved = b.x - before;
        b.spin += moved / b.r;
        b.r = Math.min(MAX, b.r + Math.abs(moved) * 0.03);
      }
    }
    [...balls].sort((a, b) => b.y - a.y).forEach(b => {
      if (b === drag?.b) return;
      if (b.under) {
        b.x += (b.under.x + b.dx - b.x) * k;
        b.y += (b.under.y - (b.under.r + b.r) * SIT - b.y) * k;
        return;
      }
      const mine = stackOf(b);
      const s = balls.find(o => !mine.includes(o) && !above(o) && o !== drag?.b &&
        Math.abs(o.x - b.x) < o.r && b.r <= o.r * 1.25 && b.y < o.y);
      const rest = s ? s.y - (s.r + b.r) * SIT : onLedge(b) && b.y <= floor(b) + b.r ? floor(b) : Infinity;
      b.vy += 1500 * dt; b.y += b.vy * dt;
      if (b.y >= rest) {
        b.y = rest; b.vy = 0;
        if (s) { b.under = s; b.dx = Math.max(-s.r * 0.12, Math.min(s.r * 0.12, b.x - s.x)); }
      }
    });
    /* anything that fell off the screen is gone, freeing its snow */
    balls = balls.filter(b => b === drag?.b || ledge.y + b.y < H + 80);
  }

  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (w, c, ...p) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };

  function drawCap() {
    const top = [];
    for (let x = 0; x < ledge.w; x += 4) top.push([x, -depth(x)]);
    top.push([ledge.w, 0]);
    const s = g.createLinearGradient(0, ledge.y - 14, 0, ledge.y + 4);
    s.addColorStop(0, '#fbfdff'); s.addColorStop(0.65, '#e3ecf6'); s.addColorStop(1, '#adc0d8');
    g.fillStyle = s; g.beginPath(); g.moveTo(ledge.x, ledge.y);
    top.forEach(([x, y]) => g.lineTo(ledge.x + x, ledge.y + y));
    /* soft, uneven underside that droops over the edge */
    for (let x = ledge.w; x >= 0; x -= 6) g.lineTo(ledge.x + x, ledge.y + Math.max(0, Math.sin(x / 17 + lumps[1]) + Math.sin(x / 7)) * 1.6);
    g.fill();
    grain.forEach(([u, v, r]) => dot(ledge.x + u * ledge.w, ledge.y - v * depth(u * ledge.w) * 0.85, r * 0.8, v > 0.5 ? '#fff' : '#b9cbe0aa'));
  }

  function paint(b) {
    const x = ledge.x + b.x, y = ledge.y + b.y, r = b.r;
    const s = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.05);
    s.addColorStop(0, '#fff'); s.addColorStop(0.6, '#e9f0f8'); s.addColorStop(1, '#a9bdd6');
    dot(x, y, r, s);
    for (let i = 0; i < 46; i++) { /* packed, grainy surface */
      const [u, v, z] = grain[i], a = u * 6.3 + b.spin, d = Math.sqrt(v);
      dot(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, z * (d > 0.85 ? 1.6 : 0.8), i % 2 ? '#ffffffdd' : '#a3b8d277');
    }
  }
  function dress(s) {
    if (s.length < 2) return;
    const h = s[s.length - 1], x = ledge.x + h.x, y = ledge.y + h.y, r = h.r;
    if (s.length === 3) {
      const m = s[1], mx = ledge.x + m.x, my = ledge.y + m.y;
      for (const d of [-1, 1]) {
        line(2, '#6e5240', mx + d * m.r * 0.85, my, mx + d * m.r * 1.8, my - m.r * 0.5);
        line(1.4, '#6e5240', mx + d * m.r * 1.45, my - m.r * 0.3, mx + d * m.r * 1.55, my - m.r * 0.8);
      }
    }
    dot(x - r * 0.3, y - r * 0.2, r * 0.09, '#26303d');
    dot(x + r * 0.3, y - r * 0.2, r * 0.09, '#26303d');
    g.fillStyle = '#d98236'; g.beginPath();
    g.moveTo(x, y - r * 0.02); g.lineTo(x + r * 0.8, y + r * 0.18); g.lineTo(x, y + r * 0.22); g.fill();
  }

  function sky(dt, t) {
    const wind = Math.sin(t / 7000) * 9 + Math.sin(t / 2900) * 4;
    flakes.forEach(f => {
      f.y += (10 + f.z * 34) * dt;
      f.x += (wind * f.z + Math.sin(t / 1400 + f.p) * 7) * dt;
      if (f.y > H + 6) { f.y = -6; f.x = rand(0, W); }
      f.x = (f.x + W) % W;
      const size = 1.5 + f.z * f.z * 5;
      g.globalAlpha = 0.2 + f.z * 0.45;
      g.drawImage(soft, f.x, f.y, size, size);
    });
    g.globalAlpha = 1;
  }

  function frame(t) {
    const dt = Math.min((t - last) / 1000 || 0.016, 0.033);
    last = t; age += dt;
    g.clearRect(0, 0, W, H);
    place();
    if (ledge) {
      update(dt);
      /* fade out before it slides under the top of the window */
      g.globalAlpha = Math.max(0, Math.min(1, (ledge.y - 60) / 50));
      drawCap();
      balls.filter(b => !b.under).forEach(root => { const s = stackOf(root); s.forEach(paint); dress(s); });
      g.globalAlpha = 1;
    }
    sky(dt, t);
    requestAnimationFrame(frame);
  }

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const n = still ? 0 : Math.min(85, Math.round(W * H / 17000));
    flakes = Array.from({ length: n }, () => ({ x: rand(0, W), y: rand(0, H), z: Math.random(), p: rand(0, 6) }));
    if (host && !host.getBoundingClientRect().width) host = null;
  }

  /* input: the canvas ignores the pointer, so the page under it keeps working */
  const visible = () => ledge && ledge.y > 80 && ledge.y < H;
  const hit = (x, y) => visible() && [...balls].sort((a, b) => a.y - b.y)
    .find(b => Math.hypot(x - ledge.x - b.x, y - ledge.y - b.y) <= Math.max(b.r, 18));
  const onSnow = (x, y) => visible() && x > ledge.x && x < ledge.x + ledge.w && y < ledge.y + 4 && y > ledge.y - 20;
  const blocked = e => e.target.closest?.('a,button,input,textarea,select,dialog,[role="dialog"]');

  addEventListener('pointerdown', e => {
    if (e.button || drag || blocked(e)) return;
    let b = hit(e.clientX, e.clientY), fresh = false;
    if (!b && balls.length < LIMIT && onSnow(e.clientX, e.clientY)) {
      b = { x: e.clientX - ledge.x, r: MIN, under: null, vy: 0, dx: 0, spin: rand(0, 6) };
      b.y = floor(b); balls.push(b); fresh = true;
    }
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    b.under = null; b.vy = 0;
    balls.push(...balls.splice(balls.indexOf(b), 1));
    drag = { b, fresh, id: e.pointerId, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, ox: e.clientX - ledge.x - b.x, oy: e.clientY - ledge.y - b.y };
  }, true);
  addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) { drag.px = e.clientX; drag.py = e.clientY; }
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    /* a tap on bare snow leaves nothing behind */
    if (drag.fresh && Math.hypot(drag.px - drag.sx, drag.py - drag.sy) < 6) balls.splice(balls.indexOf(drag.b), 1);
    drag = null;
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('touchstart', e => {
    const t = e.touches[0];
    if (!blocked(e) && (hit(t.clientX, t.clientY) || (balls.length < LIMIT && onSnow(t.clientX, t.clientY)))) e.preventDefault();
  }, { passive: false, capture: true });

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();
