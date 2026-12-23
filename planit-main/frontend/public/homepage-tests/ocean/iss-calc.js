/* Browser copy of iss.js (the server's /api/iss), used only when there is no server, e.g. static hosting.
   Same orbit maths; fetches the station's public orbital elements straight from CelesTrak / wheretheiss.at. */
(() => {
  const module = { exports: {} };
/* GET /api/iss?lat=40.4&lon=-74.4: where the International Space Station is, and its next passes over that spot.
   The orbit comes from the station's public orbital elements (a "TLE"), fetched from CelesTrak (or wheretheiss.at if that
   is down) and kept for 6 hours. Nothing about the visitor is stored; the position is rounded to 0.1 degrees.

   The maths is a small two-body orbit with the Earth's bulge (J2) and the TLE's drag term: no extra packages. It is good
   to a few kilometres for a day or two after the element set's date, which is a degree or two of sky and a few seconds of
   timing: right for "look up now, it's over there", not for pointing a telescope. Orbit sizes and the Sun use standard
   low-precision formulas, like ocean.js does for the Sun and Moon.

   Reply: { now: { lat, lon, alt }, passes: [ { rise, peak, set, maxAlt, riseAz, peakAz, setAz, visible, track: [[ms, alt, az, sunlit], ...] } ] }
   (alt/az in degrees, az is a compass bearing: 0 = north, 90 = east). "visible" = the station is lit by the Sun while the
   sky is dark where you are, the only time you can actually see it. */
const rad = Math.PI / 180, MU = 398600.4418, RE = 6378.137, J2 = 1.08263e-3, F = 1 / 298.257223563, E2 = F * (2 - F);
const SOURCES = ['https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle', 'https://api.wheretheiss.at/v1/satellites/25544/tles?format=text'];
let tleCache = null, tleAt = 0;
const passCache = new Map();

function parseTle(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean), l1 = lines.find((l) => l.startsWith('1 ')), l2 = lines.find((l) => l.startsWith('2 '));
  if (!l1 || !l2) throw new Error('no TLE');
  const yr = +l1.slice(18, 20), day = +l1.slice(20, 32);
  const epoch = Date.UTC(yr < 57 ? 2000 + yr : 1900 + yr, 0, 1) + (day - 1) * 864e5;
  const el = { epoch, ndot: +l1.slice(33, 43), inc: +l2.slice(8, 16) * rad, raan: +l2.slice(17, 25) * rad, ecc: +('0.' + l2.slice(26, 33).trim()), argp: +l2.slice(34, 42) * rad, m0: +l2.slice(43, 51) * rad, n: +l2.slice(52, 63) };
  if (![el.epoch, el.ndot, el.inc, el.raan, el.ecc, el.argp, el.m0, el.n].every(Number.isFinite) || el.n < 10 || el.n > 18) throw new Error('bad TLE');
  return el;
}
async function elements() {
  if (tleCache && Date.now() - tleAt < 6 * 36e5) return tleCache;
  let err;
  for (const url of SOURCES) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      tleCache = parseTle(await r.text()); tleAt = Date.now(); return tleCache;
    } catch (e) { err = e; }
  }
  if (tleCache) return tleCache; /* stale elements are better than none for a little while */
  throw err;
}

const gmst = (ms) => { const d = ms / 864e5 + 2440587.5 - 2451545.0; return (((280.46061837 + 360.98564736629 * d) % 360) + 360) % 360 * rad; };
/* the station's position in Earth-fixed coordinates (km) */
function ecef(el, ms) {
  const dt = (ms - el.epoch) / 864e5; /* days since the element set */
  const n0 = el.n * 2 * Math.PI / 86400, a = Math.cbrt(MU / (n0 * n0)), p = a * (1 - el.ecc * el.ecc), k = J2 * (RE / p) ** 2;
  const raan = el.raan - 1.5 * k * n0 * Math.cos(el.inc) * dt * 86400;
  const argp = el.argp + 0.75 * k * n0 * (5 * Math.cos(el.inc) ** 2 - 1) * dt * 86400;
  const M = el.m0 + 2 * Math.PI * (el.n * dt + el.ndot * dt * dt); /* the TLE stores half the first derivative, so the drag term is ndot * t^2 */
  let E = M; for (let i = 0; i < 8; i++) E = M + el.ecc * Math.sin(E);
  const xo = a * (Math.cos(E) - el.ecc), yo = a * Math.sqrt(1 - el.ecc * el.ecc) * Math.sin(E);
  const cw = Math.cos(argp), sw = Math.sin(argp), co = Math.cos(raan), so = Math.sin(raan), ci = Math.cos(el.inc), si = Math.sin(el.inc);
  const x1 = xo * cw - yo * sw, y1 = xo * sw + yo * cw;
  const eci = [x1 * co - y1 * ci * so, x1 * so + y1 * ci * co, y1 * si];
  const g = gmst(ms), cg = Math.cos(g), sg = Math.sin(g);
  return { eci, ecef: [eci[0] * cg + eci[1] * sg, -eci[0] * sg + eci[1] * cg, eci[2]] };
}
/* the Sun as a direction in the same (equatorial) frame, plus its height above an observer's horizon */
function sunVec(ms) {
  const d = ms / 864e5 - 10957.5, M = rad * (357.5291 + 0.98560028 * d), L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 102.9372) + Math.PI, t = 23.4397 * rad;
  return [Math.cos(L), Math.sin(L) * Math.cos(t), Math.sin(L) * Math.sin(t)];
}
const observer = (lat, lon) => { const sl = Math.sin(lat * rad), N = RE / Math.sqrt(1 - E2 * sl * sl); return { lat: lat * rad, lon: lon * rad, p: [N * Math.cos(lat * rad) * Math.cos(lon * rad), N * Math.cos(lat * rad) * Math.sin(lon * rad), N * (1 - E2) * sl] }; };
function look(o, e) { /* altitude and compass azimuth (degrees) of an Earth-fixed point */
  const d = [e[0] - o.p[0], e[1] - o.p[1], e[2] - o.p[2]], sl = Math.sin(o.lat), cl = Math.cos(o.lat), so = Math.sin(o.lon), co = Math.cos(o.lon);
  const east = -so * d[0] + co * d[1], north = -sl * co * d[0] - sl * so * d[1] + cl * d[2], up = cl * co * d[0] + cl * so * d[1] + sl * d[2];
  return { alt: Math.atan2(up, Math.hypot(east, north)) / rad, az: ((Math.atan2(east, north) / rad) + 360) % 360 };
}
const sunAlt = (o, ms) => { const s = sunVec(ms), g = gmst(ms), cg = Math.cos(g), sg = Math.sin(g); return look({ ...o, p: [0, 0, 0] }, [s[0] * cg + s[1] * sg, -s[0] * sg + s[1] * cg, s[2]]).alt; };
const lit = (r, s) => { const along = r[0] * s[0] + r[1] * s[1] + r[2] * s[2]; return along > 0 || Math.hypot(r[0] - along * s[0], r[1] - along * s[1], r[2] - along * s[2]) > RE; };

function passes(el, lat, lon, from) {
  const o = observer(lat, lon), out = [], STEP = 20e3, END = from + 40 * 36e5;
  const at = (ms) => { const p = ecef(el, ms), l = look(o, p.ecef); return { ...l, lit: lit(p.eci, sunVec(ms)) }; };
  let cur = null;
  for (let t = from - 10 * 6e4; t < END && out.length < 5; t += STEP) {
    const s = at(t);
    if (s.alt > 0) { if (!cur) cur = { start: t, samples: [] }; cur.samples.push([t, s]); }
    else if (cur) { finish(cur, t); cur = null; }
  }
  function finish(c, endT) {
    const peak = c.samples.reduce((m, q) => (q[1].alt > m[1].alt ? q : m));
    if (peak[1].alt < 10 || endT < from) return; /* skip grazing passes and ones already over */
    const track = [], first = c.samples[0], last = c.samples[c.samples.length - 1];
    let seen = 0;
    for (let t = first[0]; t <= last[0]; t += 10e3) {
      const s = at(t), dark = sunAlt(o, t) < -6; if (s.alt > 10 && s.lit && dark) seen++;
      track.push([t, +s.alt.toFixed(1), +s.az.toFixed(1), s.lit && dark ? 1 : 0]);
    }
    out.push({ rise: first[0], peak: peak[0], set: last[0], maxAlt: Math.round(peak[1].alt), riseAz: Math.round(first[1].az), peakAz: Math.round(peak[1].az), setAz: Math.round(last[1].az), visible: seen > 0, track });
  }
  return out;
}

module.exports = async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const q = req.query || {}, num = (v, max) => { const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN; return Number.isFinite(n) && Math.abs(n) <= max ? n : null; };
    const lat = num(q.lat, 90), lon = num(q.lon, 180);
    if (lat === null || lon === null) return res.json({});
    const rl = Math.round(lat * 10) / 10, ro = Math.round(lon * 10) / 10, key = rl + ',' + ro, hit = passCache.get(key);
    const el = await elements(), now = Date.now(), p = ecef(el, now), g = Math.hypot(...p.ecef);
    let list;
    if (hit && now - hit.at < 20 * 6e4) list = hit.list; /* recomputed every 20 minutes */
    else { list = passes(el, rl, ro, now); if (passCache.size > 2000) passCache.clear(); passCache.set(key, { at: now, list }); }
    res.json({
      now: { lat: Math.round(Math.asin(p.ecef[2] / g) / rad * 10) / 10, lon: Math.round(Math.atan2(p.ecef[1], p.ecef[0]) / rad * 10) / 10, alt: Math.round(g - RE) },
      passes: list.filter((x) => x.set > now),
    });
  } catch (e) { res.json({}); } /* no data: the page simply leaves the station out */
};
module.exports._test = { parseTle, ecef, observer, look, passes, sunVec, lit };

  window.IssCalc = async (lat, lon) => { let out = {}; await module.exports({ query: { lat: String(lat), lon: String(lon) } }, { set() {}, json(o) { out = o; } }); return out; };
})();
