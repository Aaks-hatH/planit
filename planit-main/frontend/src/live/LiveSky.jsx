/* The living backdrop of the home page hero: real sun and moon, the weather, holiday effects,
   and a short status line. ?sky=dawn|day|sunset|night, ?weather=..., ?holiday=... preview any look. */
import { useEffect, useRef, useState } from 'react';
import { LocateFixed, LocateOff } from 'lucide-react';
import { WEATHER_ON, KIND_LABEL, astronomy, findPlace, forgetMyLocation, getWeather, guessPlace, useMyLocation, weatherKind } from './skyData';
import { HOLIDAYS, activeHolidays, countdown } from './holidays';
import './live.css';

const FORCED = { dawn: 2, day: 35, sunset: 1, night: -30 };
const rnd = (i) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };
const wrap = (a, m) => ((a % m) + m) % m;
const mph = () => /^en-(US|LR|MM)\b/i.test(navigator.language || '');

/* Deliberately dark in every phase so the white hero text stays readable. [top, middle] */
function skyColors(alt, morning) {
  if (alt > 8) return ['rgba(28,82,160,.75)', 'rgba(36,104,170,.28)'];
  if (alt > -6) return morning ? ['rgba(52,60,128,.75)', 'rgba(214,126,128,.34)'] : ['rgba(58,40,112,.78)', 'rgba(222,104,86,.36)'];
  return ['rgba(10,16,54,.85)', 'rgba(30,40,100,.3)'];
}

function paintParticles(g, fx, colors, W, H, T) {
  const n = Math.min(46, Math.round(W / 26));
  if (fx === 'fireworks') {
    for (let b = 0; b < 3; b++) {
      const per = 3.6, tt = T + b * 1.2, cyc = Math.floor(tt / per), t = (tt % per) / per / 0.75;
      if (t > 1) continue;
      const cx = (0.1 + 0.8 * rnd(cyc * 7 + b)) * W, cy = H * (0.1 + 0.3 * rnd(cyc * 5 + b + 9)), r = 14 + 80 * (1 - (1 - t) ** 2);
      g.fillStyle = colors[(cyc + b) % colors.length];
      g.globalAlpha = (1 - t) ** 1.4;
      for (let j = 0; j < 22; j++) { const a = (j / 22) * Math.PI * 2; g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r + t * t * 34, 3, 3); }
    }
    g.globalAlpha = 1;
    return;
  }
  const count = fx === 'lanterns' || fx === 'bats' ? 7 : fx === 'snow' ? n * 2 : n;
  for (let i = 0; i < count; i++) {
    const color = colors[i % colors.length];
    const x = wrap(rnd(i + 1) * W + Math.sin(T * 0.8 + i) * 22, W);
    const fall = wrap(rnd(i + 50) * H + T * (18 + rnd(i + 99) * 30), H);
    const rise = H - fall;
    g.globalAlpha = 0.75;
    g.fillStyle = color; g.strokeStyle = color;
    g.beginPath();
    if (fx === 'snow') { g.fillStyle = '#fff'; g.arc(x, fall, 1 + rnd(i) * 1.8, 0, 7); g.fill(); }
    else if (fx === 'leaves' || fx === 'petals') { g.ellipse(x, fall, fx === 'leaves' ? 6 : 4, 2.5, T + i, 0, 7); g.fill(); }
    else if (fx === 'clovers') { for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 3; g.moveTo(x, fall); g.arc(x + Math.cos(a) * 3.5, fall + Math.sin(a) * 3.5, 3.2, 0, 7); } g.fill(); }
    else if (fx === 'hearts') { g.moveTo(x, rise + 8); g.bezierCurveTo(x - 10, rise, x - 5, rise - 7, x, rise - 2); g.bezierCurveTo(x + 5, rise - 7, x + 10, rise, x, rise + 8); g.fill(); }
    else if (fx === 'lanterns') {
      const ly = H - wrap(rnd(i + 3) * H + T * (8 + rnd(i) * 8), H), lx = rnd(i + 7) * W + Math.sin(T * 0.5 + i) * 16;
      g.shadowColor = color; g.shadowBlur = 18; g.fillRect(lx, ly, 11, 15); g.shadowBlur = 0;
    } else if (fx === 'bats') {
      const bx = wrap(T * (24 + rnd(i) * 24) + rnd(i + 5) * W, W + 60) - 30, by = H * (0.1 + 0.35 * rnd(i + 8)) + Math.sin(T * 1.7 + i) * 14, f = Math.sin(T * 12 + i) * 5;
      g.strokeStyle = '#b690ff'; g.lineWidth = 2; g.moveTo(bx - 11, by - f); g.quadraticCurveTo(bx - 5, by - 5, bx, by); g.quadraticCurveTo(bx + 5, by - 5, bx + 11, by - f); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

/* Cloud and fog texture: tileable fractal noise, built once per look and reused every frame. */
const sheets = {};
function noiseSheet(key, rgb, cover, seed) {
  if (sheets[key]) return sheets[key];
  const W = 512, H = 256, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x2 = c.getContext('2d'), img = x2.createImageData(W, H);
  const at = (x, y) => rnd(seed + x * 57 + y * 131);
  const ease = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0, amp = 0.5;
    for (let o = 0; o < 5; o++) {
      const cols = 4 << o, fx = (x / W) * cols, fy = (y / H) * (cols * 0.9), ix = Math.floor(fx), iy = Math.floor(fy), u = ease(fx - ix), w = ease(fy - iy), nx = (ix + 1) % cols;
      const top = at(ix, iy) + (at(nx, iy) - at(ix, iy)) * u, bot = at(ix, iy + 1) + (at(nx, iy + 1) - at(ix, iy + 1)) * u;
      v += (top + (bot - top) * w) * amp; amp *= 0.5;
    }
    const d = ease(Math.max(0, Math.min(1, (v - (1 - cover) * 0.75) * 2.6)));
    const edge = ease(Math.min(1, y / 40, (H - y) / 130)); // soft top and bottom, never a straight line
    const i = (y * W + x) * 4;
    img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255 * d * edge;
  }
  x2.putImageData(img, 0, 0);
  sheets[key] = c;
  return c;
}
function drift(g, sheet, W, y, h, speed, alpha, T) {
  const tile = Math.max(W, 900), off = wrap(T * speed, tile);
  g.globalAlpha = alpha;
  for (let x = off - tile; x < W; x += tile) g.drawImage(sheet, x, y, tile + 1, h);
  g.globalAlpha = 1;
}

/* Rain in three depths: far drops are short, faint and slow; near ones long and quick. */
function paintRain(g, W, H, T, slant) {
  [[0.45, 9, 520, 0.14, 0.7], [0.35, 18, 760, 0.22, 1], [0.2, 32, 1050, 0.3, 1.4]].forEach(([share, len, speed, alpha, width], layer) => {
    g.strokeStyle = `rgba(190,212,245,${alpha})`; g.lineWidth = width; g.beginPath();
    for (let i = 0, n = Math.round((W / 3.2) * share); i < n; i++) {
      const k = i + layer * 1000, v = speed * (0.85 + rnd(k + 7) * 0.3), l = len * (0.7 + rnd(k + 9) * 0.6);
      const y = wrap(rnd(k + 500) * (H + 60) + T * v, H + 60) - 30, x = wrap(rnd(k + 400) * W + (y / speed) * slant * speed, W);
      g.moveTo(x, y); g.lineTo(x + slant * l, y + l);
    }
    g.stroke();
  });
}

/* Snow in three depths, each flake soft-edged and swaying on its own. */
let flake;
function paintSnow(g, W, H, T, slant) {
  if (!flake) {
    flake = document.createElement('canvas'); flake.width = flake.height = 32;
    const f = flake.getContext('2d'), r = f.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    f.fillStyle = r; f.fillRect(0, 0, 32, 32);
  }
  [[0.55, 2.5, 22, 0.4], [0.32, 4.5, 36, 0.6], [0.13, 8, 58, 0.75]].forEach(([share, size, speed, alpha], layer) => {
    g.globalAlpha = alpha;
    for (let i = 0, n = Math.round((W / 5) * share); i < n; i++) {
      const k = i + layer * 1000, d = size * (0.7 + rnd(k + 3) * 0.7);
      const y = wrap(rnd(k + 50) * (H + 20) + T * speed * (0.75 + rnd(k + 99) * 0.5), H + 20) - 10;
      const x = wrap(rnd(k + 1) * W + Math.sin(T * (0.4 + rnd(k) * 0.6) + k) * (8 + size * 2) + T * slant * speed, W);
      g.drawImage(flake, x, y, d, d);
    }
  });
  g.globalAlpha = 1;
}

function paint(g, W, H, T, s) {
  g.clearRect(0, 0, W, H);
  const now = Date.now(), a = astronomy(now, s.place);
  const forced = FORCED[new URLSearchParams(window.location.search).get('sky')];
  const alt = forced ?? a.sun.alt, kind = weatherKind(s.weather);
  const [top, mid] = skyColors(alt, a.sun.az < 0);
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, top); grad.addColorStop(0.5, mid); grad.addColorStop(1, 'rgba(5,5,7,0)');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);

  const clear = 1 - Math.min(1, (s.weather?.cloud ?? 20) / 100) * 0.85;
  if (alt < -4) for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(232,241,255,${(0.25 + 0.55 * Math.abs(Math.sin(T * 0.8 + i))) * clear})`;
    g.fillRect(rnd(i + 200) * W, rnd(i + 320) * H * 0.6, i % 9 ? 1.5 : 2.5, i % 9 ? 1.5 : 2.5);
  }
  // Sun by day, moon by night, placed by their real height and direction.
  const body = alt > -4 ? { ...a.sun, alt: forced ?? a.sun.alt, rgb: alt > 10 ? '255,222,140' : '255,154,100' } : a.moon.alt > 0 || forced != null ? { ...a.moon, alt: Math.max(20, a.moon.alt), rgb: '226,232,255' } : null;
  if (body) {
    const x = Math.max(0.08, Math.min(0.92, 0.5 + body.az / 250)) * W, y = H * (0.46 - 0.36 * Math.max(0, Math.min(1, body.alt / 70)));
    const halo = g.createRadialGradient(x, y, 4, x, y, 130);
    halo.addColorStop(0, `rgba(${body.rgb},${0.55 * clear})`); halo.addColorStop(1, `rgba(${body.rgb},0)`);
    g.fillStyle = halo; g.fillRect(x - 130, y - 130, 260, 260);
    g.fillStyle = `rgba(${body.rgb},${0.95 * clear})`; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill();
  }

  const wind = s.weather?.wind ?? 8, dir = Math.sin(((s.weather?.windDir ?? 270) * Math.PI) / 180) >= 0 ? -1 : 1;
  const slant = dir * Math.min(0.28, 0.05 + wind / 120), wet = kind === 'rain' || kind === 'storm';
  if (kind === 'cloudy' || kind === 'snow' || wet) {
    const heavy = wet || (s.weather?.cloud ?? 60) > 75;
    const tone = wet ? [92, 104, 132] : [150, 162, 190];
    const speed = dir * (3 + wind / 4);
    drift(g, noiseSheet(`far${wet}${heavy}`, tone, heavy ? 0.72 : 0.52, 11), W, -H * 0.04, H * 0.62, speed * 0.55, wet ? 0.6 : 0.34, T);
    drift(g, noiseSheet(`near${wet}${heavy}`, tone, heavy ? 0.6 : 0.42, 907), W, -H * 0.08, H * 0.48, speed, wet ? 0.55 : 0.3, T);
  }
  if (kind === 'fog') {
    const haze = g.createLinearGradient(0, 0, 0, H);
    haze.addColorStop(0, 'rgba(170,182,204,.06)'); haze.addColorStop(0.55, 'rgba(170,182,204,.17)'); haze.addColorStop(1, 'rgba(170,182,204,0)');
    g.fillStyle = haze; g.fillRect(0, 0, W, H);
    const mist = noiseSheet('mist', [184, 194, 214], 0.66, 313);
    drift(g, mist, W, H * 0.12, H * 0.6, 7, 0.3, T);
    drift(g, mist, W, H * 0.34, H * 0.55, -11, 0.24, T);
  }
  if (wet) paintRain(g, W, H, T, slant);
  if (kind === 'storm' && T % 9 < 0.12) { g.fillStyle = 'rgba(215,224,255,.1)'; g.fillRect(0, 0, W, H); }
  if (kind === 'snow') paintSnow(g, W, H, T, slant * 0.6);

  if (s.festive && !s.still) {
    const h = HOLIDAYS[s.holiday];
    // Falling snow once is enough when it is really snowing; bats and fireworks wait for dusk.
    const dusk = h && (h.fx === 'bats' || h.fx === 'fireworks') && alt > 6 && !s.previewing;
    if (h && h.fx !== 'lights' && !dusk && !(h.fx === 'snow' && ['snow', 'rain', 'storm', 'fog'].includes(kind))) paintParticles(g, h.fx, h.colors, W, H, T);
  }
}

const timeOfDay = (h = new Date().getHours()) => (h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');

export default function LiveSky({ festive }) {
  const canvas = useRef(null);
  const [holiday] = useState(() => activeHolidays()[0] || null);
  const state = useRef({ place: guessPlace(), weather: null });
  const [info, setInfo] = useState({ place: state.current.place, weather: null });
  const [pass, setPass] = useState(null);
  const [problem, setProblem] = useState('');
  state.current.festive = festive;
  state.current.holiday = holiday;
  const redraw = useRef(() => {});

  const apply = async (place) => {
    const weather = await getWeather(place);
    state.current.place = place; state.current.weather = weather;
    setInfo({ place, weather });
    redraw.current();
  };

  useEffect(() => {
    let off = false;
    const load = () => findPlace().then((p) => { if (!off) apply(p); });
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 15 * 6e4);
    return () => { off = true; clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // the space station, once we know roughly where "here" is
    if (info.place.guess) return undefined;
    let off = false;
    const t = setTimeout(() => import('./iss').then((m) => m.nextVisiblePass(info.place.lat, info.place.lon)).then((p) => { if (!off) setPass(p); }), 2500);
    return () => { off = true; clearTimeout(t); };
  }, [info.place.lat, info.place.lon, info.place.guess]);

  useEffect(() => {
    const c = canvas.current, g = c?.getContext('2d');
    if (!g) return undefined;
    const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !!window.planitMac;
    state.current.still = still;
    state.current.previewing = new URLSearchParams(window.location.search).has('holiday');
    let W = 0, H = 0, raf = 0, last = 0, seen = true;
    const draw = (t = performance.now()) => paint(g, W, H, still ? 0 : t / 1000, state.current);
    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw();
    };
    const loop = (t) => { raf = requestAnimationFrame(loop); if (seen && !document.hidden && t - last > 15) { last = t; draw(t); } };
    redraw.current = () => draw();
    const ro = new ResizeObserver(size); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(c);
    size();
    if (!still) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); redraw.current = () => {}; };
  }, []);

  const { place, weather } = info;
  const kind = weatherKind(weather);
  const temp = weather && Number.isFinite(weather.temp) ? `${Math.round(mph() ? weather.temp * 1.8 + 32 : weather.temp)}°${mph() ? 'F' : 'C'}` : '';
  const hello = holiday && festive ? HOLIDAYS[holiday].hello : timeOfDay();
  const soon = countdown();
  const passing = pass && Date.now() >= pass.rise;

  const toggleLocation = async () => {
    setProblem('');
    if (place.mine) { forgetMyLocation(); apply(await findPlace()); return; }
    try { apply(await useMyLocation()); } catch { setProblem('Location is unavailable or blocked in this browser.'); }
  };

  return (
    <>
      <canvas ref={canvas} className="live-sky" aria-hidden="true" />
      <div className="live-line">
        <b>{hello}</b>
        {weather && <span>{[temp, KIND_LABEL[kind]].filter(Boolean).join(' · ')}{weather.preview ? ' (preview)' : ` in ${place.name}`}</span>}
        {soon && <span>{soon}</span>}
        {pass && <span>{passing ? 'The space station is overhead now' : `Space station visible ${new Date(pass.rise).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`}</span>}
        {WEATHER_ON && (
          <button type="button" onClick={toggleLocation} title={place.mine ? 'Stop using my location' : 'Show the weather where I am'}>
            {place.mine ? <><LocateOff size={12} /> Forget my location</> : <><LocateFixed size={12} /> Use my location</>}
          </button>
        )}
        {weather && !weather.preview && <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather by Open-Meteo</a>}
        {problem && <span role="alert">{problem}</span>}
      </div>
    </>
  );
}
