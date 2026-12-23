/* Pixel ocean behind the home page; you dive as you scroll.
   Sky, clouds, boat and fish shapes adapted from OpenKrillion (MIT License, Copyright (c) 2026 OpenKrillion contributors).
   Full license: ./OPENKRILLION-LICENSE.txt
   Copied from Sprout2STEM for PlanIt homepage test "ocean". No server: weather and the station are worked out in the browser. */
(() => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const meter = document.createElement('div');
  c.className = 'sea'; meter.className = 'depth'; c.setAttribute('aria-hidden', 'true'); meter.setAttribute('aria-hidden', 'true');
  document.body.prepend(c, meter);
  let W, H, depth = 0, last = 0;
  const n = (i) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
  const R = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  const wrap = (a, m) => ((a % m) + m) % m;
  function fish(a, b, s, d, col, eye) {
    x.save(); x.translate(a, b); x.scale(d * s, s); x.fillStyle = col;
    x.beginPath(); x.ellipse(0, 0, 8, 3.5, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(-7, 0); x.lineTo(-14, -4); x.lineTo(-14, 4); x.fill();
    R(4, -1, 1, 1, eye); x.restore();
  }

  /* ---- bioluminescent deep: jellyfish, anglerfish, glowing plankton. Fades in past ~50% depth. ---- */
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rgba = (c, a) => `rgba(${c},${a})`;
  function glow(a, b, r, c, al) {
    const g = x.createRadialGradient(a, b, 0, a, b, r);
    g.addColorStop(0, rgba(c, al)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2);
  }
  function jelly(a, b, s, T, i, c) {
    const pulse = 0.5 + 0.5 * Math.sin(T * 1.6 + i * 2), sq = 1 + 0.14 * Math.sin(T * 1.6 + i * 2);
    x.globalCompositeOperation = 'lighter'; glow(a, b + s * 0.4, s * 2.6, c, 0.22 + 0.2 * pulse);
    x.fillStyle = rgba(c, 0.5); x.beginPath(); x.ellipse(a, b, s, s * 0.8 * sq, 0, Math.PI, 2 * Math.PI); x.fill();
    x.fillStyle = rgba('255,255,255', 0.22); x.beginPath(); x.ellipse(a, b, s * 0.6, s * 0.45 * sq, 0, Math.PI, 2 * Math.PI); x.fill();
    for (let j = 0; j < 5; j++) for (let y = 0; y < s * 1.9; y += 4)
      R(a - s * 0.75 + j * s * 0.375 + Math.sin(T * 2 + y / 11 + j + i) * (3 + y / 14), b + y, 2, 4, rgba(c, 0.6 * (1 - y / (s * 2))));
    x.globalCompositeOperation = 'source-over';
  }
  function angler(a, b, s, d, T, i) {
    const pulse = 0.55 + 0.45 * Math.sin(T * 2.4 + i);
    x.save(); x.translate(a, b); x.scale(d * s, s);
    x.fillStyle = '#050f1c'; x.beginPath(); x.ellipse(0, 0, 11, 8, 0, 0, 7); x.fill();
    x.beginPath(); x.moveTo(-9, 0); x.lineTo(-18, -7); x.lineTo(-18, 7); x.fill();
    x.fillStyle = '#16405a'; x.beginPath(); x.ellipse(0, -1, 9, 5, 0, Math.PI, 2 * Math.PI); x.fill();
    for (let t = 0; t < 5; t++) R(4 + t * 1.4, 2 + (t % 2) * 2, 1, 2.4, '#e8fbff');
    R(5, -3, 2, 2, '#ffd166');
    x.restore();
    const lx = a + d * s * 14, ly = b - s * 15;
    x.strokeStyle = '#0b2a40'; x.lineWidth = Math.max(1, s * 0.7); x.beginPath(); x.moveTo(a + d * s * 5, b - s * 7); x.quadraticCurveTo(a + d * s * 10, b - s * 17, lx, ly); x.stroke();
    x.globalCompositeOperation = 'lighter'; glow(lx, ly, s * 15, '255,226,120', 0.35 + 0.35 * pulse);
    x.globalCompositeOperation = 'source-over'; R(lx - 2, ly - 2, 5, 5, '#fff6c8');
  }
  function deep(k, T) {
    const v = sm(0.5, 0.82, k); if (v < 0.01) return;
    x.globalAlpha = v; x.globalCompositeOperation = 'lighter'; glow(W / 2, H, W * 0.75, '30,70,190', 0.3); x.globalCompositeOperation = 'source-over';
    const nJ = W < 600 ? 4 : 8, pal = ['90,255,230', '190,120', '255,110,200', '110,170,255'];
    for (let i = 0; i < nJ; i++) {
      const c = ['90,255,230', '200,130,255', '255,110,200', '110,170,255'][i % 4], s = 14 + n(i + 70) * 26;
      jelly(n(i + 71) * W + Math.sin(T * 0.4 + i) * 40, wrap(n(i + 72) * H * 1.3 - depth * 0.28 - T * (3 + n(i + 73) * 5), H + 260) - 130, s, T, i, c);
    }
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      angler(wrap(n(i + 80) * W + T * (9 + i * 5) * d, W + 200) - 100, wrap(n(i + 82) * H - depth * 0.22, H), 2.2 + i * 0.8, d, T, i);
    }
    for (let i = 0; i < (W < 600 ? 40 : 80); i++) {
      const tw = Math.pow(Math.sin(T * 2 + i * 3), 2), c = i % 3 ? '120,255,225' : '210,150,255';
      R(n(i + 100) * W + Math.sin(T * 0.5 + i) * 14, wrap(n(i + 130) * H - T * (4 + n(i) * 6) - depth * 0.5, H), 3, 3, rgba(c, 0.15 + 0.75 * tw));
    }
    x.globalAlpha = 1;
  }

  /* ---- the surface: sky, sun, clouds and a boat above the waterline. It scrolls away as you dive. ---- */
  const PUFF = [[0,4,5,2],[2,3,7,3],[4,1,5,5],[6,0,4,5],[9,2,4,4],[12,3,5,2],[15,4,5,1],[1,5,6,1],[8,5,5,1]];
  const SHADE = [[1,5,4,1],[5,4,2,1],[8,5,4,1],[13,4,3,1]];
  /* ---- the real sky: sun and moon are calculated for the visitor's position and the current time; weather comes from /api/sky.
     Preview with ?sky=dawn|day|sunset|night and ?weather=clear|cloudy|rain|snow|fog ---- */
  /* ---- smooth sky: colours are blended continuously by the sun's height above the horizon, so sunset slides
     through dusk into darkness (and back out through dawn) instead of snapping between presets.
     K(sun altitude in degrees, sky gradient top/middle/horizon, cloud light/shade, water rgb) ---- */
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const K = (alt, sky, cloud, water) => ({ alt, sky: sky.map(hexRGB), cloud: cloud.map(hexRGB), water });
  const NIGHT = K(-18, ['#040920', '#0d1a40', '#263d6b'], ['#2c3d66', '#1f2e52'], [18, 58, 98]);
  const DAY = K(16, ['#81cbe8', '#a8dcef', '#f1f9ff'], ['#eef8fc', '#cfe4ec'], [40, 128, 174]);
  const EVENING = [NIGHT,
    K(-10, ['#0a1236', '#2a2a66', '#6a4580'], ['#3a3a68', '#2a2a52'], [28, 62, 106]),
    K(-4, ['#1c2158', '#7b4573', '#e8796f'], ['#c0707f', '#7e4a78'], [42, 68, 116]),
    K(0, ['#2c2a63', '#b25578', '#ffab66'], ['#e9909a', '#a95c86'], [52, 74, 124]),
    K(6, ['#4a68ad', '#df94a0', '#ffc994'], ['#f6c9c4', '#d09aae'], [46, 102, 150]), DAY];
  const MORNING = [NIGHT,
    K(-10, ['#0d1a45', '#2f3270', '#6a5290'], ['#3a4070', '#2c3258'], [28, 64, 108]),
    K(-4, ['#34457f', '#9a76a0', '#f0a58f'], ['#e6a9a8', '#a97c9a'], [40, 86, 138]),
    K(0, ['#8fb3e0', '#f3c3c9', '#ffe6c4'], ['#fff1ee', '#ecc9d2'], [46, 112, 158]),
    K(6, ['#86bfe6', '#c4dff0', '#fff0d8'], ['#fbf4f0', '#e2d6dc'], [44, 122, 168]), DAY];
  function palette(alt, morning) {
    const T = morning ? MORNING : EVENING;
    if (alt <= T[0].alt) return T[0];
    if (alt >= T[T.length - 1].alt) return T[T.length - 1];
    let i = 1; while (alt > T[i].alt) i++;
    const a = T[i - 1], b = T[i], t = (alt - a.alt) / (b.alt - a.alt);
    return { sky: a.sky.map((c, j) => mixC(c, b.sky[j], t)), cloud: a.cloud.map((c, j) => mixC(c, b.cloud[j], t)), water: mixC(a.water, b.water, t) };
  }
  const rgbStr = (c) => `rgb(${c.map(Math.round)})`;
  let pal = palette(30, false), sunAlt = 30, sunX = null, moonX = null;
  /* ?sky=dawn|day|sunset|night freezes the picture at one look: [sun altitude, morning?] */
  const FORCED = { dawn: [0, true], day: [30, false], sunset: [0, false], night: [-30, false] };

  /* ---- parameters. Any of these can go in the page URL (or in window.SKY_DEFAULTS, which the URL overrides):
     ?lat=35.68&lon=139.69        a position
     ?place=Tokyo                 a place name (looked up by /api/sky)
     ?ip=203.0.113.9              the position of an IP address (looked up by /api/sky)
     ?time=2026-06-21T20:30       a moment. Without a zone it is the local time at the place; ISO with Z or +hh:mm,
                                  a bare 18:30 (today, at the place) and epoch seconds/milliseconds also work
     ?speed=600                   how fast the clock runs (1 = real time, 0 = frozen), e.g. 600 = ten minutes per second
     ?weather=clear|cloudy|rain|snow|fog,  ?sky=dawn|day|sunset|night   ---- */
  const query = new URLSearchParams(location.search), DEF = window.SKY_DEFAULTS || {};
  const param = (k) => { const v = query.get(k); return v !== null && v !== '' ? v : DEF[k] != null ? String(DEF[k]) : null; };
  const forced = param('sky');
  const year = new Date().getFullYear();
  /* until /api/sky answers (or if it can't), guess the longitude from the time zone */
  let here = { lat: 40.4, lon: -Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset()) / 4, tz: null };
  const inRange = (v, lim) => v !== null && Number.isFinite(+v) && Math.abs(+v) <= lim;
  let explicit = inRange(param('lat'), 90) && inRange(param('lon'), 180);
  let skyDone; const skyReady = new Promise((r) => (skyDone = r)); /* settles once the first position/weather lookup has finished */
  if (explicit) here = { lat: +param('lat'), lon: +param('lon'), tz: param('tz') };
  const PREVIEW = { clear: { cloud: 0, code: 0 }, cloudy: { cloud: 100, code: 3 }, rain: { cloud: 90, code: 63 }, snow: { cloud: 90, code: 73 }, fog: { cloud: 100, code: 45 } };
  let fake = Object.hasOwn(PREVIEW, param('weather')) ? PREVIEW[param('weather')] : null;
  let weather = fake, live = false;

  /* ---- the clock: real time unless ?time= / ?speed= / SkyClock say otherwise. It is read from Date.now() every frame, so
     the sun keeps moving while the page stays open, even after a background tab wakes up. ---- */
  function zoneOffset(ms) { /* ms the place's clock is ahead of UTC at that instant */
    if (here.tz) try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: here.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms).map((q) => [q.type, q.value]));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
    } catch (e) { /* unknown zone name: fall through to the longitude */ }
    return Math.round(here.lon / 15 * 36e5);
  }
  const fromLocal = (localMs) => { const g = localMs - zoneOffset(localMs); return localMs - zoneOffset(g); };
  const clock = {
    anchor: Date.now(), wall: Date.now(), speed: 1, paused: false, loop: null,
    now() {
      let t = this.paused ? this.anchor : this.anchor + (Date.now() - this.wall) * this.speed;
      if (this.loop) t = this.loop.from + ((((t - this.loop.from) % this.loop.span) + this.loop.span) % this.loop.span);
      return t;
    },
    set(ms) { this.anchor = ms; this.wall = Date.now(); },
    setSpeed(v) { const t = this.now(); this.anchor = t; this.wall = Date.now(); this.speed = v; },
    pause() { this.anchor = this.now(); this.paused = true; },
    play() { this.wall = Date.now(); this.paused = false; },
  };
  const speedP = +param('speed');
  if (param('speed') !== null && Number.isFinite(speedP)) clock.speed = Math.max(0, Math.min(speedP, 2e5));
  /* a ?time= that is local to the place has to be re-worked once we learn the real time zone */
  let timeSpec = null, specUtc = 0;
  function resolveTime(spec) { /* -> UTC ms, or null */
    const s = spec.trim();
    if (/^\d{9,13}$/.test(s)) return { utc: s.length <= 10 ? +s * 1000 : +s };
    let m = /^(\d{1,2}):(\d{2})$/.exec(s);
    if (m) return { local: () => { const d = new Date(Date.now() + zoneOffset(Date.now())); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), +m[1], +m[2]); } };
    if (/(Z|[+-]\d\d:?\d\d)$/i.test(s) && !isNaN(Date.parse(s))) return { utc: Date.parse(s) };
    const loc = Date.parse(s.replace(' ', 'T') + 'Z'); /* read as if UTC, then it is the place's wall clock */
    return isNaN(loc) ? null : { local: () => loc };
  }
  function applyZone() {
    if (!timeSpec || !timeSpec.local) return;
    const u = fromLocal(timeSpec.local()); clock.anchor += u - specUtc; specUtc = u;
  }
  if (param('time')) {
    timeSpec = resolveTime(param('time'));
    if (timeSpec) { specUtc = timeSpec.local ? fromLocal(timeSpec.local()) : timeSpec.utc; clock.set(specUtc); }
  }

  /* standard low-precision astronomy formulas, as used by the SunCalc library */
  const rad = Math.PI / 180, tilt = 23.4397 * rad;
  const equatorial = (l, b) => ({ ra: Math.atan2(Math.sin(l) * Math.cos(tilt) - Math.tan(b) * Math.sin(tilt), Math.cos(l)), dec: Math.asin(Math.sin(b) * Math.cos(tilt) + Math.cos(b) * Math.sin(tilt) * Math.sin(l)) });
  function horizontal(d, c, loc) { /* az: 0 = south, positive = west */
    const H = rad * (280.16 + 360.9856235 * d) + loc.lon * rad - c.ra, phi = loc.lat * rad;
    return { az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi)) / rad, alt: Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H)) / rad };
  }
  function astronomy(time, loc = here) {
    const d = time / 864e5 - 10957.5;
    const M = rad * (357.5291 + 0.98560028 * d), L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 102.9372) + Math.PI;
    const sun = equatorial(L, 0);
    const mM = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
    const moon = equatorial(rad * (218.316 + 13.176396 * d) + rad * 6.289 * Math.sin(mM), rad * 5.128 * Math.sin(F));
    const far = 149598000, near = 385001 - 20905 * Math.cos(mM);
    const sep = Math.acos(Math.sin(sun.dec) * Math.sin(moon.dec) + Math.cos(sun.dec) * Math.cos(moon.dec) * Math.cos(sun.ra - moon.ra));
    const inc = Math.atan2(far * Math.sin(sep), near - far * Math.cos(sep));
    const side = Math.atan2(Math.cos(sun.dec) * Math.sin(sun.ra - moon.ra), Math.sin(sun.dec) * Math.cos(moon.dec) - Math.cos(sun.dec) * Math.sin(moon.dec) * Math.cos(sun.ra - moon.ra));
    return { sun: horizontal(d, sun, loc), moon: { ...horizontal(d, moon, loc), lit: (1 + Math.cos(inc)) / 2, waxing: side < 0 } };
  }
  let astro = astronomy(clock.now()), when = 'day', dark = 0;
  function update() { /* every frame: the maths is a few dozen operations, and this is what makes the sun visibly creep */
    astro = astronomy(clock.now());
    const f = Object.hasOwn(FORCED, forced) ? FORCED[forced] : null;
    sunAlt = f ? f[0] : astro.sun.alt;
    const morning = f ? f[1] : astro.sun.az < 0;
    pal = palette(sunAlt, morning);
    dark = sm(2, -12, sunAlt); /* 0 in daylight, 1 once it is properly dark */
    when = f ? forced : sunAlt > 6 ? 'day' : sunAlt < -6 ? 'night' : morning ? 'dawn' : 'sunset';
  }
  const code = () => (weather ? weather.code : 0);
  const raining = () => (code() >= 51 && code() <= 67) || (code() >= 80 && code() <= 82) || code() >= 95;
  const snowing = () => (code() >= 71 && code() <= 77) || code() === 85 || code() === 86;
  const foggy = () => code() === 45 || code() === 48;
  const cover = () => (weather ? weather.cloud / 100 : 0.4);

  /* the screen looks toward the equator: east on the left, west on the right (mirrored south of the equator) */
  function place(body, sea, top, size) {
    let az = body.az;
    if (here.lat < 0) az = -Math.sign(az) * (180 - Math.abs(az));
    const x0 = Math.max(0.03, Math.min(0.93, 0.5 + az / 250)) * W - size / 2;
    const room = Math.max(120, sea - top - 80);
    return [x0, sea - Math.min(1, body.alt / 75) * room - size / 2];
  }
  function drawSun(sx, sy, s) {
    const t = sm(2, 14, sunAlt), c = mixC([255, 150, 90], [255, 223, 133], t).map(Math.round).join(',');
    const halo = x.createRadialGradient(sx + s / 2, sy + s / 2, s / 3, sx + s / 2, sy + s / 2, s * 2);
    halo.addColorStop(0, `rgba(${c},.6)`); halo.addColorStop(1, `rgba(${c},0)`);
    R(sx - s * 1.5, sy - s * 1.5, s * 4, s * 4, halo);
    R(sx, sy, s, s, rgbStr(mixC([255, 154, 92], [255, 223, 133], t))); R(sx - s * 0.07, sy + s * 0.12, s * 1.14, s * 0.76, rgbStr(mixC([255, 180, 115], [255, 234, 167], t)));
  }
  function drawMoon(mx, my, size) { /* real phase, drawn as blocks; creamy and bright in the dark, pale in daylight */
    const N = 10, c = size / N, { lit, waxing } = astro.moon, lc = rgbStr(mixC([255, 255, 255], [244, 241, 208], dark)), la = lerp(0.85, 1, dark);
    x.save(); x.globalAlpha *= la;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u = ((i + 0.5) / N) * 2 - 1, v = ((j + 0.5) / N) * 2 - 1;
      if (u * u + v * v > 1.04) continue;
      const side = (waxing ? u : -u) * (here.lat < 0 ? -1 : 1);
      const bright = side >= (1 - 2 * lit) * Math.sqrt(Math.max(0, 1 - v * v));
      if (bright) R(mx + i * c, my + j * c, c + 0.6, c + 0.6, lc);
      else if (dark > 0.02) R(mx + i * c, my + j * c, c + 0.6, c + 0.6, `rgba(160,180,220,${(0.14 * dark).toFixed(3)})`);
    }
    x.restore();
  }
  /* warm glow that spreads along the horizon around the setting / rising sun */
  function horizonGlow(gx, sea) {
    const g = sm(-14, -2, sunAlt) * (1 - sm(2, 14, sunAlt)); if (g < 0.01) return;
    const r = Math.max(W * 0.65, 420);
    x.save(); x.translate(gx, sea + 6); x.scale(1, 0.62);
    const gg = x.createRadialGradient(0, 0, 0, 0, 0, r);
    gg.addColorStop(0, `rgba(255,150,90,${(0.6 * g).toFixed(3)})`); gg.addColorStop(0.45, `rgba(235,95,120,${(0.25 * g).toFixed(3)})`); gg.addColorStop(1, 'rgba(255,120,100,0)');
    x.fillStyle = gg; x.fillRect(-r, -r, r * 2, r * 2); x.restore();
  }
  /* glittering path of the sun / moon across the water (called while clipped to the sea) */
  function glints(cx, sea, T, col, k) {
    if (cx === null || k < 0.02) return;
    const len = Math.min(H * 0.4, H - sea);
    for (let y = 8; y < len; y += 5) {
      const f = 1 - y / len, w = (10 + y * 0.5) * (0.35 + 0.65 * Math.abs(Math.sin(T * 1.7 + y * 0.9)));
      R(cx + Math.sin(T * 1.1 + y * 0.21) * y * 0.1 - w / 2, sea + y, w, 2, `rgba(${col},${(k * f * 0.8).toFixed(3)})`);
    }
  }
  /* ---- constellations: real star positions (J2000: RA in hours, Dec in degrees, magnitude), turned into sky positions for the
     place and moment on screen. Only drawn after the visitor taps the "i" button. [name, stars[[ra, dec, mag]], lines[[a, b]]] ---- */
  const CONST = [
    ['Orion', [[5.919, 7.407, 0.5], [5.242, -8.202, 0.1], [5.419, 6.350, 1.6], [5.533, -0.299, 2.2], [5.604, -1.202, 1.7], [5.679, -1.943, 1.8], [5.796, -9.670, 2.1], [5.585, 9.934, 3.4]], [[7, 0], [7, 2], [0, 5], [2, 3], [3, 4], [4, 5], [5, 6], [3, 1]]],
    ['Taurus', [[4.599, 16.509, 0.9], [5.438, 28.608, 1.7], [5.627, 21.143, 3.0], [4.330, 15.628, 3.6], [4.477, 19.180, 3.5], [3.791, 24.105, 1.6]], [[2, 0], [0, 3], [3, 4], [4, 1]]],
    ['Gemini', [[7.577, 31.888, 1.6], [7.755, 28.026, 1.1], [6.629, 16.399, 1.9], [6.732, 25.131, 2.9], [6.383, 22.514, 3.1], [6.248, 22.507, 3.3], [7.335, 21.982, 3.5]], [[0, 3], [3, 4], [4, 5], [1, 6], [6, 2]]],
    ['Canis Major', [[6.752, -16.716, -1.5], [6.378, -17.956, 2.0], [6.977, -28.972, 1.5], [7.140, -26.393, 1.8], [7.402, -29.303, 2.4]], [[1, 0], [0, 3], [3, 4], [3, 2]]],
    ['Leo', [[10.139, 11.967, 1.4], [10.333, 19.842, 2.1], [11.235, 20.524, 2.6], [11.818, 14.572, 2.1], [11.237, 15.430, 3.3], [10.122, 16.763, 3.5], [10.278, 23.417, 3.4], [9.764, 23.774, 3.0], [9.879, 26.007, 3.9]], [[0, 5], [5, 1], [1, 6], [6, 8], [8, 7], [0, 4], [4, 3], [3, 2], [2, 4], [2, 1]]],
    ['Bootes', [[14.261, 19.182, -0.05], [14.750, 27.074, 2.4], [14.535, 38.308, 3.0], [15.258, 33.315, 3.5], [14.531, 30.371, 3.6]], [[0, 4], [4, 2], [2, 3], [3, 1], [1, 0]]],
    ['Scorpius', [[16.490, -26.432, 1.0], [16.090, -19.805, 2.6], [16.006, -22.622, 2.3], [16.598, -28.216, 2.8], [16.836, -34.293, 2.3], [16.909, -42.362, 3.6], [17.203, -43.239, 3.3], [17.622, -42.998, 1.9], [17.560, -37.104, 1.6]], [[1, 2], [2, 0], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]],
    ['Lyra', [[18.616, 38.784, 0.0], [18.835, 33.363, 3.5], [18.982, 32.690, 3.2], [18.746, 37.605, 4.3], [18.908, 36.899, 4.2]], [[0, 3], [3, 4], [4, 2], [2, 1], [1, 3]]],
    ['Cygnus', [[20.690, 45.280, 1.3], [20.370, 40.257, 2.2], [19.512, 27.960, 3.2], [20.770, 33.970, 2.5], [19.750, 45.131, 2.9]], [[0, 1], [1, 2], [4, 1], [1, 3]]],
    ['Aquila', [[19.846, 8.868, 0.8], [19.922, 6.407, 3.7], [19.771, 10.613, 2.7]], [[2, 0], [0, 1]]],
    ['Pegasus', [[23.079, 15.205, 2.5], [23.063, 28.083, 2.4], [0.220, 15.184, 2.8], [0.140, 29.091, 2.1]], [[0, 1], [1, 3], [3, 2], [2, 0]]],
    ['Cassiopeia', [[0.153, 59.150, 2.3], [0.675, 56.537, 2.2], [0.945, 60.717, 2.5], [1.430, 60.235, 2.7], [1.907, 63.670, 3.4]], [[0, 1], [1, 2], [2, 3], [3, 4]]],
    ['Big Dipper', [[11.062, 61.751, 1.8], [11.031, 56.382, 2.4], [11.897, 53.695, 2.4], [12.257, 57.033, 3.3], [12.900, 55.960, 1.8], [13.399, 54.925, 2.2], [13.792, 49.313, 1.9]], [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]],
    ['Southern Cross', [[12.443, -63.099, 0.8], [12.795, -59.689, 1.3], [12.519, -57.113, 1.6], [12.252, -58.749, 2.8]], [[0, 2], [1, 3]]],
  ].map(([name, st, lines]) => ({ name, lines, st: st.map(([ra, dec, mag]) => ({ ra: ra * 15 * rad, dec: dec * rad, mag })) }));
  let constOn = false, constNames = [], keepConst = false; /* keepConst: the demo page keeps the lines on through the daytime */
  function drawConstellations(sea, top, a, T) {
    const d = clock.now() / 864e5 - 10957.5, room = Math.max(120, sea - top - 80), seen = [];
    x.save(); x.lineCap = 'round';
    for (const cn of CONST) {
      const pts = cn.st.map((st) => {
        const h = horizontal(d, st, here); if (h.alt < 3 || Math.abs(h.az) > 128) return null;
        const az = here.lat < 0 ? -Math.sign(h.az) * (180 - Math.abs(h.az)) : h.az; /* same mirroring as the sun and moon */
        return { x: (0.5 + az / 250) * W, y: sea - Math.min(1.2, h.alt / 75) * room, mag: st.mag };
      });
      let drawn = 0;
      x.strokeStyle = `rgba(170,205,255,${(0.5 * a).toFixed(3)})`; x.lineWidth = 2; x.beginPath();
      for (const [i, j] of cn.lines) { const p = pts[i], q = pts[j]; if (p && q && p.y < sea - 6 && q.y < sea - 6) { x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); drawn++; } }
      x.stroke();
      if (!drawn) continue;
      seen.push(cn.name);
      for (const p of pts) {
        if (!p || p.y > sea - 6) continue;
        const sz = p.mag < 1 ? 10 : p.mag < 2.2 ? 8 : p.mag < 3.2 ? 6 : 4;
        R(p.x - sz / 2, p.y - sz / 2, sz, sz, `rgba(235,244,255,${(0.95 * a).toFixed(3)})`);
      }
    }
    x.restore();
    constNames = seen;
  }
  const CLOUDS = [[0.08, 0.02, 20], [0.56, 0.01, 12], [0.38, 0.34, 15], [-0.07, 0.4, 11], [0.86, 0.45, 14], [0.22, 0.15, 13], [0.72, 0.2, 18], [0.47, 0.5, 10], [0.94, 0.05, 16], [0.14, 0.52, 12], [0.64, 0.42, 17], [0.31, 0.04, 22], [0.78, 0.55, 11], [0.02, 0.24, 19]];

  /* =====================================================================================================
     LIVE EXTRAS: real wind, the International Space Station, seasons and holidays.
     Everything is worked out from the visitor's real place and date (the same clock as the sun and moon).
     Preview any of it with ?season=winter|spring|summer|autumn|none  ?holiday=halloween|none (see HOLIDAYS)
     ?wind=40&winddir=270 (km/h, and the compass direction it blows FROM)  ?iss=demo (a fake flyover now)  ?iss=off
     ===================================================================================================== */
  const DIRS16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const compass = (deg) => DIRS16[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
  const DAYMS = 864e5, still0 = still;
  let curT = 0, waveAmp = 1, cloudDrift = 0, lastCloudT = 0;

  /* ---- wind: from /api/sky (Open-Meteo), or ?wind= / SkyClock.setWind for a preview ---- */
  let windOver = param('wind') !== null && Number.isFinite(+param('wind')) ? { speed: +param('wind'), dir: param('winddir') !== null && Number.isFinite(+param('winddir')) ? +param('winddir') : 270 } : null;
  const windNow = () => windOver || (weather && Number.isFinite(weather.wind) ? { speed: weather.wind, dir: Number.isFinite(weather.windDir) ? weather.windDir : 270 } : null);
  const windK = () => { const w = windNow(); return w ? Math.min(1.6, w.speed / 40) : 0; }; /* 0 calm .. 1 = 40 km/h (a strong breeze) .. 1.6 gale */
  /* which way the air moves across the screen: the view faces the equator, so for the north the west is on the right */
  const windVx = () => { const w = windNow(); return w ? Math.sin(w.dir * rad) * (here.lat < 0 ? -1 : 1) : 0; };
  const miles = /^en-(US|LR|MM)\b/i.test(navigator.language || '');
  const temp = () => (weather && Number.isFinite(weather.temp) ? weather.temp : null);

  /* ---- the ISS: /api/iss gives its next passes with a 10-second track; here we replay the track against the clock ---- */
  let iss = null, issFake = null;
  async function loadIss() {
    if (param('iss') === 'off') return;
    if (param('iss') === 'demo') return fakeIss(true);
    let d = null;
    try {
      if (!window.IssCalc) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'iss-calc.js'; sc.onload = ok; sc.onerror = no; document.head.append(sc); });
      d = await window.IssCalc(here.lat, here.lon);
    } catch (e) { /* offline: no station */ }
    iss = d && Array.isArray(d.passes) ? d : null;
  }
  function fakeIss(on) { /* a flyover that is happening right now, NW over the top to the SE, for demos */
    if (!on) { issFake = null; return; }
    const t0 = clock.now() - 10e3, track = [];
    for (let s = 0; s <= 300; s += 5) { const u = s / 300; track.push([t0 + s * 1e3, 72 * Math.pow(Math.sin(Math.PI * u), 0.85), 315 - 180 * u, 1]); }
    issFake = { rise: t0, peak: t0 + 150e3, set: t0 + 300e3, maxAlt: 72, riseAz: 315, peakAz: 225, setAz: 135, visible: true, track };
  }
  function issAt(ms) { /* { alt, az (compass), vis } on whichever pass is under way, else null */
    const list = issFake ? [issFake] : iss ? iss.passes : [];
    for (const p of list) {
      if (ms < p.rise || ms > p.set) continue;
      const tr = p.track; let i = 0; while (i < tr.length - 2 && tr[i + 1][0] <= ms) i++;
      const a = tr[i], b = tr[Math.min(i + 1, tr.length - 1)], u = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (ms - a[0]) / (b[0] - a[0])));
      const dz = ((b[2] - a[2] + 540) % 360) - 180;
      return { alt: lerp(a[1], b[1], u), az: (a[2] + dz * u + 360) % 360, vis: !!a[3] };
    }
    return null;
  }
  function drawIss(px, py, s, T, a) {
    x.save(); x.globalAlpha *= a;
    x.globalCompositeOperation = 'lighter'; glow(px, py, 26 * s, '255,244,200', 0.45 + 0.2 * Math.sin(T * 5)); x.globalCompositeOperation = 'source-over';
    const q = 2.2 * s; x.translate(Math.round(px), Math.round(py)); x.scale(q, q);
    R(-1.5, -0.5, 3, 1, '#ffffff'); R(-8, -3, 5, 6, '#9fd0ff'); R(-8, -1, 5, 2, '#dff0ff'); R(3, -3, 5, 6, '#9fd0ff'); R(3, -1, 5, 2, '#dff0ff'); R(-0.5, -2, 1, 4, '#fff6d8');
    x.restore();
  }
  function drawIssNow(sea, top, bu, T) {
    const now = clock.now(), s0 = issAt(now); if (!s0 || !(s0.vis || issFake) || s0.alt <= 0) return;
    const azs = (a) => ((a - 180 + 540) % 360) - 180; /* compass -> the south-based azimuth place() uses */
    for (let k = 7; k >= 1; k--) { const t = issAt(now - k * 4e3); if (t && t.alt > 0) { const [tx, ty] = place({ az: azs(t.az), alt: t.alt }, sea, top, 6); x.globalAlpha = 0.09 * (8 - k); R(tx + 3, ty + 3, 3, 3, '#fff6d8'); } }
    x.globalAlpha = 1;
    const [ix, iy] = place({ az: azs(s0.az), alt: s0.alt }, sea, top, 14 * bu);
    drawIss(ix + 7 * bu, iy + 7 * bu, bu, T, Math.max(0.35, 1 - Math.max(0, cover() - 0.5) * 1.2));
  }

  /* ---- seasons: from the real date at the visitor's place; flipped south of the equator ---- */
  const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
  let seasonOver = SEASONS.includes(param('season')) || param('season') === 'none' ? param('season') : null;
  const localDate = (ms) => new Date(ms + zoneOffset(ms)); /* read with the getUTC* methods */
  function seasonAt(ms) {
    if (seasonOver) return seasonOver;
    if (Math.abs(here.lat) < 15) return 'tropical'; /* no real winter or autumn near the equator */
    const d = localDate(ms), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    const s = md >= 1221 || md < 320 ? 'winter' : md < 621 ? 'spring' : md < 922 ? 'summer' : 'autumn';
    return here.lat < 0 ? { winter: 'summer', spring: 'autumn', summer: 'winter', autumn: 'spring' }[s] : s;
  }
  const cold = () => (seasonOver ? true : temp() === null ? true : temp() <= 3); /* winter looks only turn icy when it really is cold */

  /* ---- holidays: by the local date. Moving ones come from the browser's own calendars (Hebrew, Chinese, Islamic) ---- */
  const HOLIDAYS = {
    newyear: "Happy New Year!", lunarny: 'Happy Lunar New Year!', valentine: "Happy Valentine's Day!", piday: 'Happy Pi Day! 3.14159265358979...', stpat: "Happy St. Patrick's Day!",
    easter: 'Happy Easter!', july4: 'Happy 4th of July!', halloween: 'Happy Halloween!', diwali: 'Happy Diwali!', hanukkah: 'Happy Hanukkah!', ramadan: 'Ramadan Mubarak', eid: 'Eid Mubarak!', christmas: 'Merry Christmas!',
  };
  const DIWALI = { 2025: [9, 20], 2026: [10, 8], 2027: [9, 29], 2028: [9, 17], 2029: [10, 5] }; /* [month index, day] of the main day, from published calendars */
  let holidayOver = Object.hasOwn(HOLIDAYS, param('holiday')) || param('holiday') === 'none' ? param('holiday') : null, holidayCache = { key: '', list: [], candles: 0 };
  const calParts = (utcMs, cal) => {
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-' + cal, { timeZone: 'UTC', month: 'numeric', day: 'numeric' }).formatToParts(utcMs).map((q) => [q.type, q.value]));
      return /^\d+$/.test(p.month) && /^\d+$/.test(p.day) ? { m: +p.month, d: +p.day } : null;
    } catch (e) { return null; }
  };
  const easterUTC = (y) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return Date.UTC(y, mo - 1, da); };
  const inUS = () => /^America\//.test(here.tz || '') ? here.lat > 17 && here.lat < 72 && here.lon < -64 && here.lon > -170 : !here.tz && here.lat > 24 && here.lat < 50 && here.lon < -66 && here.lon > -125;
  function holidaysAt(ms) { /* -> { list: [ids], candles } */
    if (holidayOver) return holidayOver === 'none' ? { list: [], candles: 0 } : { list: [holidayOver], candles: holidayOver === 'hanukkah' ? 4 : 0 };
    const d = localDate(ms), y = d.getUTCFullYear(), mo = d.getUTCMonth(), da = d.getUTCDate(), key = y + '-' + mo + '-' + da + (inUS() ? 'u' : '');
    if (holidayCache.key === key) return holidayCache;
    const list = [], day = Date.UTC(y, mo, da, 12), md = (mo + 1) * 100 + da;
    let candles = 0;
    if (md === 1231 || md === 101) list.push('newyear');
    if (md === 213 || md === 214) list.push('valentine');
    if (md === 314) list.push('piday');
    if (md === 316 || md === 317) list.push('stpat');
    if (md >= 1024 && md <= 1031) list.push('halloween');
    if (md >= 1218 && md <= 1226) list.push('christmas');
    if (inUS() && (md === 703 || md === 704)) list.push('july4');
    const ea = easterUTC(y); if (day >= ea - 2 * DAYMS && day <= ea + DAYMS) list.push('easter');
    const dw = DIWALI[y]; if (dw && Math.abs(day - Date.UTC(y, dw[0], dw[1], 12)) <= DAYMS) list.push('diwali');
    const ch = calParts(day, 'chinese'); if (ch && ch.m === 1 && ch.d <= 15) list.push('lunarny');
    const isl = calParts(day, 'islamic-umalqura'); if (isl) { if (isl.m === 9) list.push('ramadan'); if ((isl.m === 10 && isl.d <= 3) || (isl.m === 12 && isl.d >= 10 && isl.d <= 13)) list.push('eid'); }
    for (let k = 0; k < 8; k++) { if (new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(day - k * DAYMS) === '25 Kislev') { /* the month comes back as a name, not a number */ list.push('hanukkah'); candles = k + 1; break; } } /* 25 Kislev is the first night */
    holidayCache = { key, list, candles };
    return holidayCache;
  }

  /* ---- little helpers for drawing ---- */
  const BIT = { /* tiny bitmaps, '1' = pixel */
    heart: ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'],
    clover: ['01010', '11111', '01110', '11111', '01010', '00100'],
    leaf: ['00110', '01111', '11110', '01100'],
  };
  function bit(map, px, py, s, col) { map.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '1') R(px + i * s, py + j * s, s, s, col); }); }
  const flake = (i, T, sea, w, spd, sway, drift) => [wrap(n(i * 3 + 701) * W + Math.sin(T * 0.8 + i) * sway + T * drift, W + 20) - 10, wrap(n(i * 3 + 702) * sea + T * spd * (0.6 + n(i * 3 + 703) * 0.8), Math.max(1, sea))];
  const COLORS = ['255,120,120', '255,210,110', '140,255,170', '120,200,255', '230,150,255', '255,255,255'];
  function fireworks(sea, T) {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 4; b++) {
      const per = 3.4, tt = T + b * 0.9 + n(b + 900) * 3, cyc = Math.floor(tt / per), ph = (tt % per) / per; if (ph > 0.78) continue;
      const t = ph / 0.78, cx = (0.1 + 0.8 * n(cyc * 7 + b + 910)) * W, cy = sea * (0.12 + 0.42 * n(cyc * 5 + b + 930)), col = COLORS[(cyc + b) % COLORS.length], r = 14 + 78 * (1 - Math.pow(1 - t, 2));
      if (t < 0.07) glow(cx, cy, 60, col, 0.5 * (1 - t / 0.07));
      for (let j = 0; j < 20; j++) { const an = (j / 20) * Math.PI * 2 + b, px = cx + Math.cos(an) * r, py = cy + Math.sin(an) * r + t * t * 34; R(px, py, 3, 3, rgba(col, Math.pow(1 - t, 1.4) * 0.95)); R(px - Math.cos(an) * 7, py - Math.sin(an) * 7 - t * t * 8, 2, 2, rgba(col, Math.pow(1 - t, 1.6) * 0.5)); }
    }
    x.restore();
  }
  function lanterns(sea, T, col) {
    x.save();
    for (let i = 0; i < (W < 600 ? 5 : 9); i++) {
      const rise = wrap(T * (6 + n(i + 950) * 6) + n(i + 951) * sea, sea * 0.92), px = n(i + 952) * W + Math.sin(T * 0.5 + i) * 16, py = sea - rise, a = Math.min(1, rise / 40) * Math.min(1, (sea * 0.92 - rise) / 60);
      x.globalAlpha = a; x.globalCompositeOperation = 'lighter'; glow(px + 5, py + 6, 34, col, 0.5); x.globalCompositeOperation = 'source-over';
      R(px + 1, py - 2, 8, 2, '#5a2a10'); R(px, py, 10, 11, rgba(col, 0.95)); R(px + 3, py + 2, 4, 7, 'rgba(255,255,220,.8)'); R(px + 1, py + 11, 8, 2, '#5a2a10'); R(px + 4, py + 13, 2, 4, '#e8c35a');
    }
    x.restore();
  }
  function bats(sea, T) {
    for (let i = 0; i < 5; i++) {
      const sp = 22 + n(i + 960) * 22, px = wrap(T * sp + n(i + 961) * W, W + 80) - 40, py = sea * (0.12 + 0.4 * n(i + 962)) + Math.sin(T * 1.7 + i * 2) * 14, fl = Math.sin(T * 14 + i * 3) > 0;
      R(px, py, 4, 3, '#150c24'); R(px + 1, py - 1, 1, 1, '#150c24'); R(px + 2, py - 1, 1, 1, '#150c24');
      if (fl) { R(px - 5, py - 3, 5, 2, '#150c24'); R(px + 4, py - 3, 5, 2, '#150c24'); } else { R(px - 5, py + 1, 5, 2, '#150c24'); R(px + 4, py + 1, 5, 2, '#150c24'); }
    }
  }
  function sleigh(sea, T) {
    const per = 50, p = (T % per) / per; if (p > 0.9) return;
    const k = p / 0.9, px = -150 + k * (W + 300), py = sea * 0.26 + Math.sin(k * 7) * 16, s = 2.4, c = 'rgba(255,226,160,.95)', bob = Math.sin(T * 9);
    x.save(); x.translate(Math.round(px), Math.round(py)); x.scale(s, s);
    R(0, 0, 13, 4, c); R(-1, -2, 2, 3, c); R(0, 5, 15, 1, c); R(13, -1, 1, 2, c); /* the sleigh */
    R(2, -3, 4, 3, '#ff5a5a');
    for (let d = 0; d < 3; d++) { const dx = 20 + d * 12, up = Math.round(Math.sin(T * 9 + d)) ; R(dx, 1 + up, 7, 3, c); R(dx + 1, 4 + up, 1, 2, c); R(dx + 5, 4 + up + (bob > 0 ? 0 : 1), 1, 2, c); R(dx + 7, -1 + up, 3, 3, c); R(dx + 8, -4 + up, 1, 3, c); R(dx + 10, -4 + up, 1, 2, c); R(dx - 4, 2 + up, 4, 1, 'rgba(255,226,160,.5)'); }
    x.restore();
  }
  /* the effects are laid out in a fixed-height box whose bottom edge is the waterline, so they scroll with the page
     instead of squashing and jumping as the waterline moves */
  function skyFx(seaLevelY, top, T) {
    if (still0) return;
    const span = Math.max(H, 640);
    x.save(); x.beginPath(); x.rect(0, 0, W, seaLevelY + 8); x.clip(); x.translate(0, seaLevelY - span);
    skyFxInner(span, top, T);
    x.restore();
  }
  function heatLightning(sea, T) { /* summer: soft far-off flashes behind the clouds, no thunder */
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 2; b++) {
      const per = 8 + b * 3, tt = T + b * 4.1, cyc = Math.floor(tt / per), ph = tt % per; if (ph > 0.6) continue;
      const f = Math.max(0, Math.sin(ph * 16)) * (1 - ph / 0.6), cx = (0.1 + 0.8 * n(cyc * 3 + b + 970)) * W;
      glow(cx, sea * 0.78, W * 0.22, '205,215,255', 0.28 * f);
    }
    x.restore();
  }
  function skyFxInner(sea, top, T) {
    const season = seasonAt(clock.now()), hol = holidaysAt(clock.now()).list, vx = windVx(), wk = windK(), drift = (windNow() ? vx * (8 + 60 * wk) : 6);
    const night = dark > 0.25 || holidayOver || seasonOver;
    x.save();
    if (season === 'spring') for (let i = 0; i < W / 34; i++) { const [px, py] = flake(i, T, sea, 4, 20, 26, drift); R(px, py, 4, 3, i % 3 ? '#f7b6c8' : '#ffe0e8'); R(px + 1, py - 1, 2, 1, '#f08fae'); }
    if (season === 'autumn') for (let i = 0; i < W / 30; i++) { const [px, py] = flake(i, T, sea, 5, 34, 36, drift * 1.3); const c = ['#d9531e', '#f0a020', '#b33a1a', '#e8c24a'][i % 4]; bit(BIT.leaf, px, py + Math.sin(T * 3 + i) * 2, 2, c); }
    if (season === 'winter' && cold() && !snowing()) for (let i = 0; i < W / 70; i++) { const [px, py] = flake(i, T, sea, 3, 22, 18, drift * 0.6); R(px, py, 3, 3, 'rgba(255,255,255,.85)'); }
    if ((season === 'summer' || season === 'tropical') && dark > 0.45) heatLightning(sea, T);
    if ((season === 'summer' || season === 'spring' || season === 'tropical') && dark < 0.3 && !raining()) for (let i = 0; i < 3; i++) { /* gulls */
      const px = wrap(T * (16 + i * 4) * (i % 2 ? -1 : 1) + n(i + 820) * W, W + 60) - 30, py = sea * (0.2 + 0.18 * i) + Math.sin(T * 0.7 + i) * 8, f = Math.sin(T * 5 + i * 2) > 0 ? 2 : -1;
      const g = 'rgba(255,255,255,.9)'; R(px - 7, py + f, 4, 2, g); R(px - 3, py, 3, 2, g); R(px, py - 1 + 1, 3, 2, g); R(px + 3, py, 3, 2, g); R(px + 6, py + f, 4, 2, g);
    }
    for (const h of hol) {
      if (h === 'newyear' || h === 'july4' || h === 'lunarny') if (night) fireworks(sea, T);
      if (h === 'lunarny') lanterns(sea, T, '255,70,50');
      if (h === 'ramadan' || h === 'eid' || h === 'diwali') lanterns(sea, T, h === 'diwali' ? '255,150,40' : '255,205,90');
      if (h === 'eid' && night) fireworks(sea, T);
      if (h === 'valentine') for (let i = 0; i < W / 70; i++) { const px = n(i + 840) * W + Math.sin(T * 0.9 + i) * 18, rise = wrap(T * (14 + n(i + 841) * 14) + n(i + 842) * sea, sea * 0.95); bit(BIT.heart, px, sea - rise, 2 + (i % 2), i % 3 ? '#ff5d8f' : '#ff9ab8'); }
      if (h === 'stpat') for (let i = 0; i < W / 60; i++) { const [px, py] = flake(i + 40, T, sea, 5, 26, 30, drift); bit(BIT.clover, px, py, 2, i % 2 ? '#3bbf5a' : '#88e07a'); }
      if (h === 'piday') { x.font = '700 22px "Pixelify Sans", system-ui, sans-serif'; x.textAlign = 'center'; const digs = '3.14159265358979'; for (let i = 0; i < W / 90; i++) { const px = n(i + 860) * W, rise = wrap(T * (12 + n(i + 861) * 10) + n(i + 862) * sea, sea * 0.95), t = i % 4 === 0 ? 'π' : digs.slice(0, 3 + (i % 8)); x.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * (1 - rise / sea)})`; x.fillText(t, px, sea - rise); } }
      if (h === 'halloween' && night) bats(sea, T);
      if (h === 'christmas') for (let i = 0; i < W / 24; i++) { const [px, py] = flake(i + 300, T, sea, 3, 20, 26, drift), sz = i % 3 ? 2 : 4; R(Math.round(px), Math.round(py), sz, sz, i % 2 ? '#ffffff' : '#dff3ff'); }
      if (h === 'christmas' && night) { const md = (localDate(clock.now()).getUTCMonth() + 1) * 100 + localDate(clock.now()).getUTCDate(); if (md === 1224 || md === 1225 || holidayOver) sleigh(sea, T); }
    }
    x.restore();
  }

  /* ---- celebration hats: the boat's mast and the logo both wear one (the logo's lives in celebrate.css, drawn from these same pictures) ---- */
  const HAT_PAL = {'r':'#e0263f','R':'#8f1226','w':'#ffffff','W':'#c4d9e8','y':'#ffd24d','Y':'#c9962a','g':'#2fa35a','G':'#1b6b3a','k':'#1a1424','p':'#8a4bd6','b':'#2f6fe0','B':'#1b3f8f','o':'#ff8a1f','s':'#ffb3c9','S':'#ff6f91','n':'#7a4a22','c':'#4db8ff','t':'#2fc4b0','d':'#3a4a40','A':'#ffd24d','C':'#8a4bd6','P':'#ffffff'};
  const HATS = {
    christmas: ['.........www.', '......rrrrrww', '....rrrrrrrR.', '...rrrrrrrRR.', '..rrrrrrrrR..', '.wwwwwwwwwww.', '.wwwwwwwwwww.'],
    halloween: ['.....kk......', '.....kk......', '....kkkk.....', '....kkkk.....', '...kkkkkk....', '...ppppppp...', '..kkkkkkkkk..', '.kkkkkkkkkkk.'],
    easter: ['..ww....ww..', '.wsw....wsw.', '.wsw....wsw.', '.wsw....wsw.', '..ww....ww..', '.wwwwwwwwww.'],
    stpat: ['..ggggggg..', '..ggggggg..', '..ggggggg..', '..yyyyyyy..', 'ggggggggggg'],
    july4: ['..bbbbbbb..', '..bwbbbwb..', '..bbbwbbb..', '..rrrrrrr..', 'rrrrrrrrrrr'],
    valentine: ['.SS...SS.', 'SssSSSssS', 'SsSSSSSSS', 'SSSSSSSSS', '.SSSSSSS.', '..SSSSS..', '...SSS...', '....S....'],
    hanukkah: ['...bbbbb...', '.bbbbwbbbb.', 'bbbbwwwbbbb', '.bbbbwbbbb.'],
    ramadan: ['...ggggg...', '.ggggggggg.', '.ggggggggg.', 'yyyyyyyyyyy'],
    eid: ['...ggggg...', '.ggggggggg.', '.ggggggggg.', 'yyyyyyyyyyy'],
    newyear: ['.....P.....', '....AAA....', '...CCCCC...', '..AAAAAAA..', '.CCCCCCCCC.'],
    lunarny: ['.....P.....', '....AAA....', '...CCCCC...', '..AAAAAAA..', '.CCCCCCCCC.'],
    diwali: ['.....P.....', '....AAA....', '...CCCCC...', '..AAAAAAA..', '.CCCCCCCCC.'],
    piday: ['.....P.....', '....AAA....', '...CCCCC...', '..AAAAAAA..', '.CCCCCCCCC.'],
    party: ['.....P.....', '....AAA....', '...CCCCC...', '..AAAAAAA..', '.CCCCCCCCC.']
  };
  const hatFor = (list) => list.length ? (list.find((h) => HATS[h]) || 'party') : null;
  function drawHat(id, cx, by, flip) { /* art pixels; bottom row sits at by - 1; flip mirrors it so the pom-pom flops downwind */
    const rows = HATS[id], w = Math.max(...rows.map((r) => r.length)), x0 = cx - (w >> 1);
    rows.forEach((row, j) => { const at = (i) => (flip ? row[w - 1 - i] : row[i]) || '.'; let i = 0; while (i < w) { const ch = at(i); if (ch === '.') { i++; continue; } let k = i; while (k < w && at(k) === ch) k++; R(x0 + i, by - rows.length + j, k - i, 1, HAT_PAL[ch]); i = k; } });
  }
  /* ---- things that sit on the boat ---- */
  function boatExtras() { /* called inside boat()'s scaled drawing space (1 unit = one big pixel); the mast top is at (14, -20) */
    const T = curT, season = seasonAt(clock.now()), hol = holidaysAt(clock.now()).list, wk = windK(), vx = windVx();
    /* a pennant that really flies the wind */
    const len = 2 + Math.round(7 * Math.min(1.2, wk)), dir = Math.abs(vx) < 0.2 ? (windNow() && windNow().dir > 180 ? -1 : 1) : Math.sign(vx);
    if (wk < 0.06) R(14, -20, 1, 3, '#ffd166');
    else for (let i = 0; i < len; i++) R(dir > 0 ? 15 + i : 13 - i, -20 + Math.round(Math.sin(T * 7 - i * 0.9) * Math.min(1, wk)), 1, 2 - (i > len / 2 ? 1 : 0), '#ffd166');
    if (season === 'winter' && cold()) { R(4, -5, 20, 1, '#ffffff'); R(10, -11, 10, 1, '#ffffff'); R(8, -20, 5, 1, '#ffffff'); R(3, -5, 1, 1, '#dff3ff'); R(24, -5, 3, 1, '#dff3ff'); }
    if (hol.includes('christmas')) { /* two strings of lights from the masthead down to the bow and the stern, the colours chasing along like the real thing */
      const cols = ['#ff4d4d', '#4dff88', '#ffd24d', '#4db8ff'], ph = Math.floor(T * 2.2);
      const strand = (x0, y0, x1, y1, sag) => {
        const steps = Math.max(Math.abs(x1 - x0), 1);
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, px = Math.round(x0 + (x1 - x0) * t), py = Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag);
          R(px, py, 1, 1, '#1f5a3c');
          if (k % 3 === 1) { const c = cols[(Math.floor(k / 3) + ph) % 4]; x.globalAlpha = 0.2 + 0.25 * dark; R(px - 1, py, 3, 3, c); x.globalAlpha = 1; R(px, py + 1, 1, 2, c); }
        }
      };
      strand(14, -19, 1, -6, 3); strand(14, -19, 28, -7, 3);
    }
    if (hol.includes('halloween')) { const f = 0.75 + 0.25 * Math.sin(T * 9); R(4, -9, 1, 1, '#2e7d32'); R(3, -8, 5, 4, '#ff8a1f'); R(4, -7, 1, 1, '#2a1200'); R(6, -7, 1, 1, '#2a1200'); R(4, -5, 3, 1, '#2a1200'); x.globalAlpha = 0.25 * f; R(2, -9, 7, 6, '#ffd070'); x.globalAlpha = 1; }
    if (hol.includes('valentine')) { R(24, -8, 1, 1, '#ff5d8f'); R(23, -9, 1, 1, '#ff5d8f'); R(25, -9, 1, 1, '#ff5d8f'); }
    if (hol.includes('stpat')) { R(2, -10, 4, 1, '#27ae60'); R(3, -11, 2, 1, '#27ae60'); R(2, -9, 1, 1, '#27ae60'); R(5, -9, 1, 1, '#27ae60'); }
    { const hid = hatFor(hol); if (hid) drawHat(hid, 14, -20, dir < 0); } /* every celebration puts a hat on the mast */
  }
  /* ---- things that float on the water (drawn after the waves, so they sit on the surface) ---- */
  function waterFx(sea, T) {
    if (sea > H + 40) return;
    const season = seasonAt(clock.now()), hol = holidaysAt(clock.now()), wk = windK(), vx = windVx(), sp = windNow() ? vx * (3 + 22 * wk) : 3;
    const onWave = (px) => wave(px, sea, T);
    const drifted = (i, sc) => wrap(n(i + 1000) * W + T * sp * sc, W + 100) - 50;
    x.save();
    if (season === 'winter' && cold()) for (let i = 0; i < 6; i++) { const w = 26 + n(i + 1010) * 40, px = drifted(i, 0.5), py = onWave(px) - 3; R(px, py - 2, w, 4, '#e9f6fb'); R(px + 3, py - 4, w - 8, 2, '#ffffff'); R(px + 2, py + 2, w - 4, 2, '#a9d4e6'); }
    if (season === 'autumn') for (let i = 0; i < 9; i++) { const px = drifted(i + 20, 0.9), py = onWave(px) - 1; bit(BIT.leaf, px, py - 4 + Math.sin(T * 2 + i), 2, ['#d9531e', '#f0a020', '#b33a1a'][i % 3]); }
    if (hol.list.includes('easter')) for (let i = 0; i < 6; i++) { const px = drifted(i + 40, 0.4), py = onWave(px) - 6 + Math.sin(T * 1.5 + i) * 1.5, c = ['#ff8fb1', '#8fd3ff', '#ffe27a', '#a5e89a', '#d9a7ff'][i % 5]; R(px + 1, py, 4, 1, c); R(px, py + 1, 6, 4, c); R(px + 1, py + 5, 4, 1, c); R(px + 1, py + 2, 4, 1, '#ffffff'); }
    if (hol.list.includes('diwali')) for (let i = 0; i < 8; i++) { const px = drifted(i + 60, 0.35), py = onWave(px) - 3, f = 0.6 + 0.4 * Math.sin(T * 8 + i * 3); x.globalCompositeOperation = 'lighter'; glow(px + 4, py - 5, 22, '255,170,60', 0.5 * f); x.globalCompositeOperation = 'source-over'; R(px, py, 8, 2, '#b5532a'); R(px + 1, py + 2, 6, 1, '#8a3a1c'); R(px + 3, py - 4, 2, 3, '#ffd54a'); R(px + 3, py - 6, 1, 2, '#fff3b0'); }
    if (hol.list.includes('hanukkah')) { /* a menorah raft: one more candle each night (added right to left), the helper candle in the middle */
      const lit = Math.min(8, Math.max(0, hol.candles || 0)), px = W * 0.42, py = onWave(px + 27) - 4, order = [8, 7, 6, 5, 3, 2, 1, 0], on = new Set(order.slice(0, lit));
      R(px - 2, py, 58, 3, '#7a5a2a'); R(px + 20, py - 18, 3, 18, '#c9a43a');
      for (let i = 0; i < 9; i++) {
        const cx = px + i * 6, mid = i === 4, h = mid ? 14 : 8; R(cx, py - h, 2, h, '#e9d27a');
        if (lit > 0 && (mid || on.has(i))) { const f = 0.7 + 0.3 * Math.sin(T * 10 + i * 2); x.globalCompositeOperation = 'lighter'; glow(cx + 1, py - h - 4, 16, '255,190,80', 0.55 * f); x.globalCompositeOperation = 'source-over'; R(cx, py - h - 3, 2, 3, '#ffe27a'); R(cx, py - h - 4, 1, 2, '#fff7c0'); }
      }
    }
    x.restore();
    /* whitecaps on a windy day */
    if (wk > 0.55) { x.fillStyle = 'rgba(255,255,255,.85)'; for (let a = 0; a < W; a += 12) if (Math.sin(a * 0.011 + T * 0.7) > 0.82 && n(a + Math.floor(T * 3)) > 0.35) x.fillRect(a, wave(a, sea, T) - 3, 6, 2); }
  }

  /* ---- the "live" lines: holiday greeting, season, wind, the ISS. Shown inside the "i" panel. ---- */
  const chip = document.createElement('div'); chip.className = 'sky-now';
  let chipKey = '';
  function chipLines() {
    const lines = [], now = clock.now(), hol = holidaysAt(now).list;
    if (hol.length) lines.push(['b', hol.slice(0, 2).map((h) => HOLIDAYS[h]).join(' ')]);
    const w = windNow(), t = temp();
    { const se = seasonAt(now); if (se) lines.push(['span', se[0].toUpperCase() + se.slice(1) + (se === 'tropical' ? ' climate' : ' season')]); }
    if (w || t !== null) {
      const bits = [];
      if (w) bits.push(w.speed < 2 ? 'Calm air' : 'Wind ' + Math.round(miles ? w.speed * 0.621371 : w.speed) + (miles ? ' mph' : ' km/h') + ' from the ' + compass(w.dir));
      if (t !== null) bits.push(Math.round(miles ? t * 9 / 5 + 32 : t) + (miles ? '°F' : '°C'));
      lines.push(['span', bits.join(' · ')]);
    }
    const list = issFake ? [issFake] : iss ? iss.passes : [], cur = list.find((p) => now >= p.rise && now <= p.set && (p.visible || p === issFake));
    const dn = (a) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(a / 45) % 8];
    if (cur) lines.push(['span', 'The space station is crossing the sky now: ' + dn(cur.riseAz) + ' to ' + dn(cur.setAz) + '!']);
    return lines;
  }
  function updateChip() {
    const lines = chipLines(), key = JSON.stringify(lines);
    if (key === chipKey) return; chipKey = key;
    chip.replaceChildren(...lines.map(([tag, text]) => { const e = document.createElement(tag); e.textContent = text; return e; }));
  }
  const syncHols = () => { try { document.documentElement.setAttribute('data-hols', holidaysAt(clock.now()).list.join(' ')); } catch (e) { /* decor is optional */ } };
  setInterval(() => { if (!document.hidden) { updateChip(); syncHols(); } }, 1000); setTimeout(syncHols, 0);

  function cloud(a, b, s) {
    for (const [i, j, w, h] of PUFF) R(Math.round(a + i * s), Math.round(b + j * s), w * s, h * s, rgbStr(pal.cloud[0]));
    for (const [i, j, w, h] of SHADE) R(a + i * s, b + j * s, w * s, h * s, rgbStr(pal.cloud[1]));
  }
  function boat(a, b, s) {
    x.save(); x.translate(Math.round(a), Math.round(b)); x.scale(s, s);
    for (const [i, j, w, h] of [[0,-5,2,3],[1,-6,3,5],[3,-4,23,3],[4,-1,20,1],[5,0,18,1],[23,-5,4,2],[26,-7,4,1],[25,-6,3,2],[10,-10,10,1],[11,-9,2,5],[17,-9,2,5],[14,-20,1,11]]) R(i, j, w, h, '#0b2436');
    for (const [i, j, w, h] of [[9,-17,5,3],[10,-19,4,2],[8,-16,6,2],[7,-15,3,1]]) R(i, j, w, h, '#ff6f91');
    R(13, -9, 1, 3, '#9cc9d8'); R(16, -9, 1, 3, '#9cc9d8'); boatExtras(); x.restore();
  }
  /* waterline in page pixels: just above the hero's intro text, so words never straddle it */
  function seaLevel() {
    const hero = document.querySelector('.g-hero'), lead = hero && hero.querySelector('.g-lead');
    return lead ? hero.offsetTop + lead.offsetTop - 34 : null;
  }
  const wave = (a, sea, T) => sea + (Math.sin(a * 0.011 + T * 0.7) * 4 + Math.sin(a * 0.024 - T * 0.3) * 3) * waveAmp; /* waveAmp grows with the real wind */
  function surface(sea, T) {
    { const dt = T - lastCloudT; lastCloudT = T; const v = windVx(), f = windNow() ? (Math.abs(v) < 0.25 ? (v < 0 ? -0.25 : 0.25) : v) * (0.12 + 0.5 * windK()) : 0.25; if (dt > 0 && dt < 0.5) cloudDrift += dt * f; } /* clouds drift the way the real wind blows */
    const g = x.createLinearGradient(0, sea - H * 0.75, 0, sea), [hi, mid, low] = pal.sky.map(rgbStr);
    g.addColorStop(0, hi); g.addColorStop(0.6, mid); g.addColorStop(1, low);
    R(0, 0, W, sea + 8, g);
    const top = sea - seaY, u = Math.max(0.5, Math.min(1.15, W / 1300)); /* top = where the page's first pixel is now */
    const clear = 1 - cover() * 0.85, preview = Object.hasOwn(FORCED, forced);
    const starK = sm(-5, -16, sunAlt); /* stars fade in as the sky darkens */
    if (starK > 0.01) for (let i = 0; i < 110; i++) R(n(i + 200) * W, top + n(i + 320) * seaY * 0.85, i % 9 ? 2 : 4, i % 9 ? 2 : 4, `rgba(232,241,255,${((0.35 + 0.55 * Math.abs(Math.sin(T * 0.8 + i))) * clear * starK).toFixed(3)})`);
    if (constOn && starK > 0.02) drawConstellations(sea, top, starK * clear, T);
    x.save(); x.globalAlpha = Math.max(0.15, 1 - Math.max(0, cover() - 0.5) * 1.6); /* heavy cloud hides sun and moon */
    const bu = W < 600 ? 0.85 : u; /* the sun and moon stay big enough to see on a phone */
    const ss = 100 * bu, ms = 70 * bu;
    sunX = moonX = null;
    if (preview) {
      if (when === 'night') { drawMoon(W * (W < 600 ? 0.06 : 0.83), W < 600 ? sea - 135 : top + 84, ms); moonX = W * (W < 600 ? 0.06 : 0.83) + ms / 2; }
      else {
        const px = W * (when === 'dawn' ? 0.06 : 0.82), py = when === 'day' ? (W < 600 ? sea - 135 : top + 62) : sea - ss * 0.75;
        horizonGlow(px + ss / 2, sea); drawSun(px, py, ss); sunX = px + ss / 2;
      }
    } else {
      /* bodies keep going below the horizon so they sink into the water (the sea is painted over them) */
      if (astro.moon.alt > -9) { const [mx, my] = place(astro.moon, sea, top, ms); drawMoon(mx, my, ms); moonX = mx + ms / 2; }
      if (astro.sun.alt > -14) { const [sx, sy] = place(astro.sun, sea, top, ss); horizonGlow(sx + ss / 2, sea); drawSun(sx, sy, ss); sunX = sx + ss / 2; }
    }
    x.restore();
    drawIssNow(sea, top, bu, T);
    const grey = Math.max(0, cover() - 0.55) * 1.5 + (raining() ? 0.2 : 0);
    if (grey > 0) R(0, 0, W, sea + 8, `rgba(${when === 'night' ? '30,36,52' : '150,166,180'},${Math.min(0.62, grey)})`);
    const count = Math.round(1 + cover() * (CLOUDS.length - 1));
    for (const [cx, cy, cs] of CLOUDS.slice(0, W < 600 ? Math.ceil(count * 0.7) : count)) {
      const size = cs * u, span = W + size * 20;
      cloud(wrap(cx * W + cloudDrift * cs + size * 20, span) - size * 20, top + cy * seaY + 18, size);
    }
    if (raining()) for (let i = 0; i < W / 9; i++) R(wrap(n(i + 400) * W + T * (windNow() ? windVx() * (30 + 180 * windK()) : -60), W), wrap(n(i + 500) * sea + T * 620, Math.max(1, sea)), 2, 14, `rgba(${mixC([70,105,145],[210,235,255],dark).map(Math.round)},${lerp(0.75, 0.55, dark).toFixed(2)})`);
    if (snowing()) for (let i = 0; i < W / 9; i++) R(wrap(n(i + 400) * W + Math.sin(T + i) * 18 + T * (windNow() ? windVx() * (10 + 90 * windK()) : 0), W), wrap(n(i + 500) * sea + T * (30 + n(i) * 30), Math.max(1, sea)), 4, 4, `rgba(${mixC([140,165,195],[255,255,255],dark).map(Math.round)},.9)`);
    if (foggy()) R(0, 0, W, sea + 8, 'rgba(205,215,224,.45)');
    skyFx(sea, top, T);
    const bs = Math.max(2.6, Math.min(8, W / 250));
    boat(W * 0.22, sea + 3 + Math.sin(T * 1.3) * (2 + 2 * windK()), bs);
    for (let y = 0; y < sea; y += 4) R(0, y, W, 1, 'rgba(10,50,80,.045)');
  }
  let seaY = 0;

  /* ---- event buoys on the waterline. The events section sends its list (sea:events); RSVP asks it to open its own dialog (sea:rsvp). ---- */
  const buoys = document.createElement('div'), card = document.createElement('div');
  buoys.className = 'buoys'; card.className = 'buoy-card'; card.hidden = true;
  card.setAttribute('role', 'dialog'); card.id = 'buoy-card';
  let events = [], openBtn = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  function closeCard(refocus) {
    if (!openBtn) return;
    card.hidden = true; openBtn.setAttribute('aria-expanded', 'false');
    if (refocus) openBtn.focus();
    openBtn = null;
  }
  function openCard(ev, btn) {
    const again = openBtn === btn; closeCard();
    if (again) return;
    openBtn = btn; btn.setAttribute('aria-expanded', 'true');
    card.textContent = ''; card.setAttribute('aria-label', ev.title);
    card.append(el('b', '', ev.title));
    const facts = [ev.date, ev.time, ev.location].filter(Boolean);
    facts.forEach((f) => card.append(el('span', '', f)));
    if (ev.rsvpEnabled && ev.capacity && !ev.rsvpUrl) card.append(el('span', 'buoy-card__spots', ev.full ? 'Full, waitlist open' : ev.spotsLeft + (ev.spotsLeft === 1 ? ' spot left' : ' spots left')));
    let act;
    if (/^https?:\/\//i.test(ev.rsvpUrl || '')) { act = el('a', 'cp-btn cp-btn--gold', 'RSVP'); act.href = ev.rsvpUrl; act.target = '_blank'; act.rel = 'noopener noreferrer'; }
    else if (ev.rsvpEnabled) { act = el('button', 'cp-btn cp-btn--gold', ev.full ? 'Join waitlist' : 'RSVP'); act.type = 'button'; act.onclick = () => { closeCard(); dispatchEvent(new CustomEvent('sea:rsvp', { detail: ev.id })); }; }
    else { act = el('a', 'cp-btn', 'See details'); act.href = '#events'; act.onclick = () => closeCard(); }
    card.append(act);
    card.hidden = false;
    const r = btn.getBoundingClientRect(), half = card.offsetWidth / 2;
    card.style.left = Math.max(8, Math.min(innerWidth - half * 2 - 8, r.left + r.width / 2 - half)) + 'px';
    card.style.top = Math.max(8 + scrollY, r.top + scrollY - card.offsetHeight - 10) + 'px';
    act.focus({ preventScroll: true });
  }
  function renderBuoys() {
    closeCard(); buoys.textContent = '';
    const next = events.filter((e) => !e.past).sort((a, b) => String(a.startsAt || '9').localeCompare(String(b.startsAt || '9'))).slice(0, 4);
    next.forEach((ev, i) => {
      const b = el('button', 'buoy'); b.type = 'button';
      b.style.left = (innerWidth < 700 ? [46, 62, 77, 91] : [60, 71, 82, 92])[i] + '%';
      b.style.animationDelay = -i * 0.9 + 's';
      b.setAttribute('aria-label', 'Event: ' + [ev.title, ev.date].filter(Boolean).join(', '));
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'buoy-card');
      b.append(el('span', 'buoy__tag', ev.date || ev.title), el('i', 'buoy__float'));
      b.onclick = () => openCard(ev, b);
      buoys.append(b);
    });
  }
  function placeBuoys(level) {
    buoys.hidden = level === null;
    creditBox.hidden = level === null || !live;
    if (level !== null) creditBox.style.top = level + 'px';
    if (level === null) closeCard(); else buoys.style.top = level + 'px';
  }
  document.body.append(buoys, card);

  /* ---- the "i" button + bubble for the constellations. Only offered at night, while the sky is on screen. ---- */
  const css = document.createElement('style');
  css.textContent = `.sky-i{position:fixed;left:14px;z-index:6;width:34px;height:34px;border-radius:50%;border:2px solid rgba(207,238,255,.6);background:rgba(8,28,48,.85);color:#cfeeff;font:italic 700 18px/1 Georgia,serif;cursor:pointer;padding:0;box-shadow:0 3px 10px rgba(0,0,0,.35)}
.sky-i[hidden],.sky-info[hidden]{display:none}.sky-i:hover,.sky-i[aria-expanded=true]{background:#1d4f7a}.sky-i:focus-visible,.sky-info button:focus-visible{outline:2px solid #ffd166;outline-offset:2px}
.sky-info{position:fixed;left:14px;z-index:6;width:min(300px,calc(100vw - 28px));overflow:auto;padding:12px 14px 12px;background:rgba(8,28,48,.92);border:2px solid rgba(207,238,255,.35);border-radius:16px;color:#e8f4ff;font:.82rem/1.45 system-ui,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.4)}
.sky-info h3{margin:0 28px 6px 0;font:600 1rem "Pixelify Sans",system-ui,sans-serif;color:#ffd166}.sky-info p{margin:0 0 8px}.sky-info b{color:#cfeeff}
.sky-lapse{display:block;margin:2px 0 8px;padding:6px 12px;border-radius:999px;border:2px solid rgba(207,238,255,.5);background:rgba(255,255,255,.1);color:#e8f4ff;font:600 .8rem system-ui,sans-serif;cursor:pointer}.sky-lapse:hover,.sky-lapse[aria-pressed=true]{background:#1d4f7a}.sky-lapse:focus-visible{outline:2px solid #ffd166;outline-offset:2px}.sky-note{margin:0}
.sky-now{margin:0 0 8px}.sky-now b,.sky-now span{display:block}.sky-now b{color:#ffd166}.sky-info [hidden]{display:none}
.sky-x{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font:600 16px/1 system-ui;cursor:pointer;padding:0}.sky-x:hover{background:rgba(255,255,255,.25)}`;
  document.head.append(css);
  const iBtn = el('button', 'sky-i', 'i'), info = el('div', 'sky-info');
  iBtn.type = 'button'; iBtn.hidden = true; iBtn.setAttribute('aria-label', 'About the sky right now'); iBtn.setAttribute('aria-expanded', 'false'); iBtn.setAttribute('aria-controls', 'sky-info');
  info.id = 'sky-info'; info.hidden = true; info.setAttribute('role', 'region'); info.setAttribute('aria-label', 'About the sky');
  const xBtn = el('button', 'sky-x', '\u00d7'); xBtn.type = 'button'; xBtn.setAttribute('aria-label', 'Close this panel');
  const infoNow = el('p'), infoWhy = el('p');
  const lapseBtn = el('button', 'sky-lapse', 'Watch the sky turn'); lapseBtn.type = 'button'; lapseBtn.setAttribute('aria-pressed', 'false');
  infoWhy.innerHTML = 'The lines join real stars into <b>constellations</b>, patterns people have drawn for thousands of years. The stars in each one are really very far apart. They rise and set because <b>Earth spins</b> (15\u00b0 every hour), and the whole sky also slides about 1\u00b0 a night as Earth orbits the Sun, which is why winter and summer skies look different.';
  const infoTitle = el('h3'), skyNote = el('p', 'sky-note', 'This view looks toward the equator, so some northern or southern constellations sit off the edge of the screen.');
  info.append(infoTitle, xBtn, chip, infoNow, infoWhy, lapseBtn, skyNote);
  document.body.append(iBtn, info);
  /* "Watch the sky turn": runs the clock fast so Earth's spin visibly carries the stars (and the Moon) across the sky,
     then puts the real time back exactly where it would have been */
  let lapse = null;
  function setLapse(on) {
    if (on && !lapse) { lapse = { wall: Date.now(), t: clock.now(), speed: clock.speed, paused: clock.paused }; clock.play(); clock.setSpeed(2400); }
    else if (!on && lapse) { clock.setSpeed(lapse.speed); clock.set(lapse.t + (lapse.paused ? 0 : (Date.now() - lapse.wall) * lapse.speed)); if (lapse.paused) clock.pause(); lapse = null; }
    lapseBtn.setAttribute('aria-pressed', String(!!lapse)); lapseBtn.textContent = lapse ? 'Back to real time' : 'Watch the sky turn';
  }
  lapseBtn.onclick = () => setLapse(!lapse);
  /* the lines and the "i" panel are separate: closing the panel leaves the constellations up, and they stay until
     "Hide constellations" is pressed (the choice is remembered on this device) */
  const KEY = 'sky-constellations';
  function setPanel(open) {
    infoOpen = open; info.hidden = !open; iBtn.setAttribute('aria-expanded', String(open));
    if (!open) setLapse(false);
  }
  function setConst(on) {
    constOn = on; if (!on) { keepConst = false; constNames = []; setPanel(false); }
    try { on ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) { /* storage blocked: lines just last for this visit */ }
  }
  const hideBtn = el('button', 'sky-lapse', 'Hide constellations'); hideBtn.type = 'button';
  hideBtn.onclick = () => { setConst(false); iBtn.focus(); };
  lapseBtn.after(hideBtn);
  iBtn.onclick = () => { if (infoOpen) setPanel(false); else { if (isNight) setConst(true); updateChip(); setPanel(true); } };
  xBtn.onclick = () => { setPanel(false); iBtn.focus(); };
  try { if (localStorage.getItem(KEY)) constOn = true; } catch (e) { /* ignore */ }
  let shownNames = '', infoOpen = false, isNight = false;
  function skyUI(show, sea, night) {
    isNight = night;
    const stars = night || !!lapse; /* keep the controls while the time lapse runs on into daylight */
    for (const e of [infoNow, infoWhy, lapseBtn, hideBtn, skyNote]) e.hidden = !stars;
    infoTitle.textContent = stars ? 'Tonight\u2019s sky' : 'Right now';
    iBtn.hidden = !show;
    if (!show) { if (infoOpen) setPanel(false); return; }
    info.hidden = !infoOpen;
    iBtn.style.top = Math.max(64, sea - 52) + 'px';
    info.style.bottom = Math.max(8, innerHeight - (sea - 60)) + 'px'; info.style.maxHeight = Math.max(140, sea - 76) + 'px';
    if (infoOpen) {
      const t = constNames.length ? '<b>Above the horizon now:</b> ' + constNames.join(', ') + '.' : 'No named constellation is on screen right now.';
      if (t !== shownNames) { shownNames = t; infoNow.innerHTML = t; }
    }
  }
  /* Open-Meteo asks for a credit link wherever its data is shown */
  const credit = el('a', 'sky-credit', 'Weather data by Open-Meteo.com');
  credit.href = 'https://open-meteo.com/'; credit.target = '_blank'; credit.rel = 'noopener noreferrer';
  const creditBox = el('div', 'sky-credit-box'); creditBox.append(credit); creditBox.hidden = true; document.body.append(creditBox);
  /* Same answer as /api/sky, but fetched straight from the browser (both services allow it). Used when there is no server. */
  async function directSky(ask) {
    const J = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
    const nv = (v) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : null);
    let lat = nv(ask.get('lat')), lon = nv(ask.get('lon')), name, tz;
    if (lat === null || lon === null) {
      if (ask.get('place')) { const g = (await J('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=' + encodeURIComponent(ask.get('place')))).results?.[0]; if (!g) return {}; lat = g.latitude; lon = g.longitude; tz = g.timezone; name = [g.name, g.admin1, g.country].filter(Boolean).join(', '); }
      else { /* no IP lookup: the city named by the visitor's own time zone */
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        const city = /^(Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(zone) ? zone.split('/').pop().replace(/_/g, ' ') : '';
        const g = city && (await J('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=' + encodeURIComponent(city))).results?.[0];
        if (!g) return {};
        lat = g.latitude; lon = g.longitude;
      }
    }
    const rl = Math.round(lat * 10) / 10, ro = Math.round(lon * 10) / 10;
    let weather = null;
    try { const w = await J(`https://api.open-meteo.com/v1/forecast?latitude=${rl}&longitude=${ro}&current=cloud_cover,weather_code,temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto`), c = w.current, ok = (v) => (Number.isFinite(v) ? v : null); weather = { cloud: c.cloud_cover, code: c.weather_code, temp: ok(c.temperature_2m), wind: ok(c.wind_speed_10m), windDir: ok(c.wind_direction_10m) }; tz = w.timezone || tz; } catch (e) { /* sun and moon are still right */ }
    return { lat: name ? Math.round(lat * 100) / 100 : rl, lon: name ? Math.round(lon * 100) / 100 : ro, ...(name ? { name } : {}), tz, weather };
  }
  async function loadSky() {
    /* the server turns ?place= / ?ip= into a position, and returns the weather and time zone for wherever we are */
    const ask = new URLSearchParams();
    if (explicit) { ask.set('lat', here.lat); ask.set('lon', here.lon); } else for (const k of ['place']) if (param(k)) ask.set(k, param(k));
    if (explicit && fake) return skyDone(); /* nothing the server could add */
    try {
      const d = await directSky(ask);
      const moved = !explicit && Number.isFinite(d.lat) && Number.isFinite(d.lon);
      if (moved) here = { lat: d.lat, lon: d.lon, tz: here.tz };
      if (typeof d.tz === 'string') here.tz = d.tz;
      if (moved || d.tz) applyZone();
      if (!fake && d.weather && Number.isFinite(d.weather.cloud)) { weather = d.weather; live = true; }
      draw(last);
    } catch (e) { /* static hosting or offline: time zone guess, no weather */ }
    loadIss();
    skyDone();
  }
  setInterval(() => { if (!document.hidden) loadSky(); }, 15 * 60 * 1000);
  addEventListener('sea:events', (e) => { events = Array.isArray(e.detail) ? e.detail : []; renderBuoys(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCard(true); if (infoOpen) { setPanel(false); iBtn.focus(); } } });
  addEventListener('pointerdown', (e) => { if (!card.contains(e.target) && !(openBtn && openBtn.contains(e.target))) closeCard(); });
  let wasNarrow = innerWidth < 700;
  addEventListener('resize', () => { closeCard(); if (wasNarrow !== innerWidth < 700) { wasNarrow = !wasNarrow; renderBuoys(); } });

  function draw(t) {
    if (window.SKY_NO_DRAW) { c.style.display = 'none'; return; } /* the look-around page only wants the sky maths, not the painted sea */
    depth += (scrollY - depth) * (still ? 1 : 0.1);
    const k = Math.min(1, depth / Math.max(1, document.documentElement.scrollHeight - innerHeight)), T = still ? 0 : t / 1000;
    const level = seaLevel();
    seaY = level === null ? 0 : level;
    curT = T; waveAmp += (1 + 0.9 * windK() - waveAmp) * 0.05;
    update();
    document.body.dataset.sky = when;
    placeBuoys(level);
    const sea = level === null ? -60 : level - scrollY; /* follows the real scroll, so it stays glued to the text */
    document.body.classList.toggle('at-surface', sea > 70);
    skyUI(sea > 70, sea, sm(-5, -16, sunAlt) > 0.3); /* the i shows whenever the sky is in view */
    if (sea > -12) surface(sea, T);
    x.save();
    x.beginPath(); x.moveTo(0, wave(0, sea, T));
    for (let a = 12; a <= W + 12; a += 12) x.lineTo(a, wave(a, sea, T));
    x.lineTo(W + 12, H); x.lineTo(0, H); x.closePath(); x.clip(); /* everything below is underwater */
    /* darkens gradually over the whole page: bright at the surface, deep navy only near the bottom */
    const span = Math.max(H, document.documentElement.scrollHeight - seaY);
    for (let y = Math.max(0, Math.floor(sea) - 8); y < H; y += 6) {
      const m = Math.max(0, Math.min(1, (y - sea) / span));
      R(0, y, W, 7, `rgb(${pal.water.map((v, i) => Math.round(v + ([5, 10, 20][i] - v) * m))})`);
    }
    const clr = 1 - Math.min(1, Math.max(0, cover() - 0.3) * 1.4);
    glints(sunX, sea, T, mixC([255, 170, 100], [255, 238, 190], sm(2, 20, sunAlt)).map(Math.round).join(','), sm(-3, 2, sunAlt) * (1 - sm(25, 50, sunAlt)) * clr);
    if (astro.moon.alt > 0) glints(moonX, sea, T, '225,232,255', sm(0, 5, astro.moon.alt) * dark * (0.3 + 0.7 * astro.moon.lit) * clr);
    if (k < 0.4) { x.globalAlpha = 0.12 * (1 - k / 0.4); for (let i = 0; i < 6; i++) for (let y = 0; y < H * 0.6; y += 6) R(n(i + 60) * W + y * 0.35 + Math.sin(T / 1.5 + i) * 10, Math.max(0, sea) + y, 16, 6, '#cff6ff'); x.globalAlpha = 1; }
    for (let i = 0; i < 90; i++) R(n(i) * W, wrap(n(i + 3) * H + T * (3 + n(i) * 8) - depth * 0.35, H), 2, 2, '#bee0f840');
    for (let i = 0; i < (W < 600 ? 12 : 24); i++) {
      const d = i % 2 ? 1 : -1, glow = k > 0.45 && i % 3 === 0;
      fish(wrap(n(i + 32) * W + T * (8 + n(i + 40) * 26) * d, W + 120) - 60, wrap(n(i + 7) * H - depth * 0.3, H), 1.2 + n(i + 9) * 2, d, glow ? '#0b515e' : i % 5 ? '#04192a' : '#0a3550', glow ? '#52cdd6' : '#3f7f9f');
    }
    deep(k, T);
    x.globalAlpha = sm(0.04, 0.2, k); /* seaweed only once you're down there */
    for (let i = 0; i < W / 40; i++) { const h = 40 + n(i) * 90; for (let y = 0; y < h; y += 4) R(i * 40 + Math.sin(T + i + y / 30) * y / 9, H - y, 5, 5, i % 3 ? '#1d6b55' : '#3fa36a'); }
    x.restore();
    if (sea > -12) { x.strokeStyle = 'rgba(205,240,250,.75)'; x.lineWidth = 2; x.beginPath(); for (let a = 0; a <= W + 12; a += 12) x.lineTo(a, wave(a, sea, T)); x.stroke(); }
    if (sea > -12) waterFx(sea, T);
    meter.textContent = Math.max(0, Math.round((depth - seaY) / 2)) + ' m';
  }
  function size() { W = innerWidth; H = innerHeight; c.width = W / 2; c.height = H / 2; x.setTransform(0.5, 0, 0, 0.5, 0, 0); draw(last); }
  /* handle for the demo page (and the console): window.SkyClock */
  window.SkyClock = {
    get time() { return clock.now(); },
    get location() { return { ...here }; },
    get speed() { return clock.speed; },
    get paused() { return clock.paused; },
    set: (ms) => clock.set(ms), setSpeed: (v) => clock.setSpeed(v), play: () => clock.play(), pause: () => clock.pause(),
    loop: (from, span) => { clock.loop = from == null ? null : { from, span }; },
    ready: skyReady,
    get weather() { return { ...weather, live }; },
    /* a new position: the weather is looked up again for it */
    setLocation: (lat, lon, tz = null) => { here = { lat, lon, tz }; explicit = true; if (!fake) { weather = null; live = false; } applyZone(); return loadSky(); },
    constellations: (on) => { if (on) { constOn = true; keepConst = true; } else { keepConst = false; setConst(false); } },
    get constellationsOn() { return constOn; },
    setWeather: (name) => { fake = Object.hasOwn(PREVIEW, name) ? PREVIEW[name] : null; weather = fake; },
    astronomy: (ms, loc = here) => astronomy(ms, loc),
    /* every constellation star as a sky position for a place and moment (az 0 = south, positive = west; alt in degrees) */
    /* live extras, for the demo page and the console */
    seasonNow: () => seasonAt(clock.now()),
    setSeason: (name) => { seasonOver = SEASONS.includes(name) || name === 'none' ? name : null; },
    holidayNow: () => holidaysAt(clock.now()).list,
    holidays: Object.keys(HOLIDAYS),
    setHoliday: (name) => { holidayOver = Object.hasOwn(HOLIDAYS, name) || name === 'none' ? name : null; holidayCache.key = ''; },
    setWind: (speed, dir = 270) => { windOver = speed == null ? null : { speed: +speed, dir: +dir }; },
    get wind() { return windNow(); },
    fakeIss: (on) => { fakeIss(on); },
    constellationData: (ms, loc = here) => { const d = ms / 864e5 - 10957.5; return CONST.map((cn) => ({ name: cn.name, lines: cn.lines, stars: cn.st.map((st) => ({ ...horizontal(d, st, loc), mag: st.mag })) })); },
    zoneOffset,
    info: () => ({ time: clock.now(), astro, when, sunAlt, dark, location: { ...here }, weather: weather && { ...weather, live } }),
  };
  addEventListener('resize', size); size(); loadSky();
  /* the hero is rendered by React after this file runs, so redraw once it shows up */
  const ready = new MutationObserver(() => { if (document.querySelector('.g-lead')) { ready.disconnect(); draw(last); } });
  ready.observe(document.getElementById('root'), { childList: true, subtree: true });
  if (still) { addEventListener('scroll', () => draw(0), { passive: true }); setInterval(() => { if (!document.hidden) draw(0); }, 1000); } /* reduced motion: no animation, but the sun still moves */
  else (function loop(t = 0) { if (!document.hidden && t - last > 32) { last = t; draw(t); } requestAnimationFrame(loop); })();
})();

/* Scroll animations: things surface as they come into view. Nothing is hidden beforehand, so content never gets stuck invisible. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const seen = new WeakSet();
  const io = new IntersectionObserver((list) => list.filter((e) => e.isIntersecting).forEach((e, i) => {
    io.unobserve(e.target);
    e.target.animate([{ opacity: 0, translate: '0 60px', scale: 0.94 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 700, delay: i * 90, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  }), { threshold: 0.08 });
  const scan = () => document.querySelectorAll('.pi-fact, .g-mission, .g-nums li, .cp-section .cp-heading, .cp-section .cp-card, .planit-embed, .gfm-embed').forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
  new MutationObserver(scan).observe(document.getElementById('root'), { childList: true, subtree: true });
  scan();
})();

/* Hero parallax: scroll depth + pointer tilt, written to CSS variables on .g-hero (see home.css) */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let mx = 0, my = 0, cx = 0, cy = 0, cs = -1;
  addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  (function tick() {
    const hero = document.querySelector('.g-hero');
    if (hero) {
      const sy = Math.min(scrollY, innerHeight * 1.3);
      cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08;
      if (sy !== cs || Math.abs(mx - cx) > 0.001 || Math.abs(my - cy) > 0.001) {
        cs = sy; const st = hero.style;
        st.setProperty('--sy', sy.toFixed(1)); st.setProperty('--mx', cx.toFixed(3)); st.setProperty('--my', cy.toFixed(3));
      }
    }
    requestAnimationFrame(tick);
  })();
})();


/* Submarine scroll indicator + depth facts */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  /* submarine, pixel art, rides the right edge and dives as you scroll */
  const sub = document.createElement('div');
  sub.className = 'sub'; sub.setAttribute('aria-hidden', 'true');
  sub.innerHTML = '<span class="sub__beam"></span><svg viewBox="0 -3 30 17" shape-rendering="crispEdges">' +
    '<g class="sub__flip"><rect class="sub__prop" x="0" y="2" width="2" height="10" fill="#9fb4c0"/>' +
    '<rect x="2" y="5" width="22" height="4" fill="#ffd166"/><rect x="4" y="3" width="18" height="8" fill="#ffd166"/>' +
    '<rect x="4" y="9" width="18" height="2" fill="#e0a93a"/><rect x="2" y="7" width="22" height="2" fill="#f1bd4d"/>' +
    '<rect x="10" y="0" width="8" height="3" fill="#f1bd4d"/><rect x="16" y="-3" width="2" height="3" fill="#9fb4c0"/><rect x="16" y="-3" width="5" height="1" fill="#9fb4c0"/>' +
    '<rect x="7" y="5" width="3" height="3" fill="#7ee0ff"/><rect x="12" y="5" width="3" height="3" fill="#7ee0ff"/><rect x="17" y="5" width="3" height="3" fill="#7ee0ff"/>' +
    '<rect x="24" y="6" width="3" height="2" fill="#e0a93a"/></g></svg><i></i><i></i><i></i>';
  document.body.append(sub);

  /* depth facts */
  const FACTS = [
    [0.07, 'Free forever', 'No credit card and no per-seat pricing. Your whole team is unlimited.'],
    [0.24, 'No guest accounts', 'Guests join by name with a personal QR. RSVP pages open on any phone.'],
    [0.40, 'At the door', 'Enterprise mode flags duplicate and forged tickets, with a manager PIN override.'],
    [0.56, 'On the floor', 'Venue mode seats the next walk-in at the tightest-fit table in one tap.'],
    [0.72, 'Claude co-pilot', 'Add guests, send announcements and check attendance just by asking Claude.'],
    [0.88, 'Tidy by default', 'Event data is deleted 7 days after the event. Venue floor plans never expire.'],
  ];
  const fact = document.createElement('div');
  fact.className = 'fact'; fact.setAttribute('aria-hidden', 'true');
  fact.innerHTML = '<b></b><span></span>';
  document.body.append(fact);
  /* each fact belongs to a depth (the first number in FACTS). When you dive into its zone the submarine "says" it in a small bubble;
     it fades after a few seconds, or as soon as you leave the zone, and comes back if you return. */
  const ZONE = 0.1;
  let shown = -1, hideTimer = 0;
  function factFor(k) { for (let i = FACTS.length - 1; i >= 0; i--) if (k >= FACTS[i][0] && k < FACTS[i][0] + ZONE) return i; return -1; }
  function setFact(i) {
    clearTimeout(hideTimer); shown = i;
    if (i < 0) return fact.classList.remove('on');
    fact.querySelector('b').textContent = FACTS[i][1]; fact.querySelector('span').textContent = FACTS[i][2];
    fact.classList.add('on');
    hideTimer = setTimeout(() => fact.classList.remove('on'), 7000);
  }

  let lastY = scrollY, tilt = 0, vel = 0;
  (function loop() {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), k = Math.min(1, scrollY / max);
    vel += ((scrollY - lastY) - vel) * 0.2; lastY = scrollY;
    tilt += ((still ? 0 : Math.max(-1, Math.min(1, vel / 18))) - tilt) * 0.12;
    const top = 84 + k * Math.max(0, innerHeight - 84 - 130);
    sub.style.transform = `translateY(${top.toFixed(1)}px) rotate(${(-tilt * 38).toFixed(1)}deg)`;
    /* the bubble rides beside the submarine, and only exists below the surface */
    const f = document.body.classList.contains('at-surface') ? -1 : factFor(k);
    if (f !== shown) setFact(f);
    fact.style.transform = `translateY(${(top - 8).toFixed(1)}px)`;
    sub.style.setProperty('--lamp', Math.min(1, Math.max(0, (k - 0.12) / 0.2)).toFixed(2));
    requestAnimationFrame(loop);
  })();
})();
