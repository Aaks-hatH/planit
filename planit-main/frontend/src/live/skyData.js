/* Where the visitor roughly is, the weather there, and where the sun and moon are.
   By default no IP lookup and no permission prompt: the city comes from the browser's time zone.
   "Use my location" is opt-in and only sends coordinates rounded to about 10 km.
   Weather: Open-Meteo. Its free API is for NON-COMMERCIAL use only. Set VITE_LIVE_WEATHER=off to switch it off. */
export const WEATHER_ON = import.meta.env.VITE_LIVE_WEATHER !== 'off';
const PLACE_KEY = 'planit-sky-place', CACHE_KEY = 'planit-sky-weather';
const round = (v) => Math.round(v * 10) / 10;

const store = {
  get(area, key) { try { return JSON.parse(window[area].getItem(key)); } catch { return null; } },
  set(area, key, v) { try { window[area].setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const json = async (url) => {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
};

/* A first guess that needs no network: longitude from the clock offset, a mid-northern latitude. */
export function guessPlace() {
  const y = new Date().getFullYear();
  const off = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  return { lat: 40, lon: -off / 4, name: '', guess: true };
}

export async function findPlace() {
  const mine = store.get('localStorage', PLACE_KEY);
  if (mine && Number.isFinite(mine.lat) && Number.isFinite(mine.lon)) return { ...mine, name: 'your area', mine: true };
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (!WEATHER_ON || !/^(Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(zone)) return guessPlace();
  const city = zone.split('/').pop().replace(/_/g, ' ');
  const cached = store.get('sessionStorage', `${PLACE_KEY}:${zone}`);
  if (cached) return cached;
  try {
    const g = (await json(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(city)}`)).results?.[0];
    if (!g) return guessPlace();
    const place = { lat: round(g.latitude), lon: round(g.longitude), name: g.name };
    store.set('sessionStorage', `${PLACE_KEY}:${zone}`, place);
    return place;
  } catch { return guessPlace(); }
}

export function useMyLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('unsupported')); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const place = { lat: round(coords.latitude), lon: round(coords.longitude) };
      store.set('localStorage', PLACE_KEY, place);
      resolve({ ...place, name: 'your area', mine: true });
    }, reject, { timeout: 10000, maximumAge: 36e5 });
  });
}
export function forgetMyLocation() { try { localStorage.removeItem(PLACE_KEY); } catch { /* fine */ } }

const PREVIEW = { clear: [0, 0], cloudy: [3, 100], rain: [63, 90], snow: [73, 90], fog: [45, 100] };

/* ?weather=clear|cloudy|rain|snow|fog previews a look without calling the service. */
export async function getWeather(place) {
  const fake = new URLSearchParams(window.location.search).get('weather');
  if (fake && Object.hasOwn(PREVIEW, fake)) return { code: PREVIEW[fake][0], cloud: PREVIEW[fake][1], temp: null, wind: 12, windDir: 270, preview: true };
  if (!WEATHER_ON || place.guess) return null;
  const key = `${place.lat},${place.lon}`, hit = store.get('sessionStorage', CACHE_KEY);
  if (hit && hit.key === key && Date.now() - hit.at < 15 * 6e4) return hit.value;
  try {
    const c = (await json(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=cloud_cover,weather_code,temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto`)).current;
    const value = { code: c.weather_code, cloud: c.cloud_cover, temp: c.temperature_2m, wind: c.wind_speed_10m, windDir: c.wind_direction_10m };
    store.set('sessionStorage', CACHE_KEY, { key, at: Date.now(), value });
    return value;
  } catch { return null; }
}

export function weatherKind(w) {
  if (!w) return 'unknown';
  const c = w.code;
  if (c >= 95) return 'storm';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
  if (c === 45 || c === 48) return 'fog';
  return c >= 3 || w.cloud > 70 ? 'cloudy' : 'clear';
}
export const KIND_LABEL = { storm: 'Thunderstorms', snow: 'Snow', rain: 'Rain', fog: 'Fog', cloudy: 'Cloudy', clear: 'Clear skies' };

/* Low-precision astronomy, as used by SunCalc. az: 0 = south, positive = west (degrees). */
const rad = Math.PI / 180, tilt = 23.4397 * rad;
const equatorial = (l, b) => ({ ra: Math.atan2(Math.sin(l) * Math.cos(tilt) - Math.tan(b) * Math.sin(tilt), Math.cos(l)), dec: Math.asin(Math.sin(b) * Math.cos(tilt) + Math.cos(b) * Math.sin(tilt) * Math.sin(l)) });
function horizontal(d, c, p) {
  const H = rad * (280.16 + 360.9856235 * d) + p.lon * rad - c.ra, phi = p.lat * rad;
  return { az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi)) / rad, alt: Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H)) / rad };
}
export function astronomy(time, place) {
  const d = time / 864e5 - 10957.5;
  const M = rad * (357.5291 + 0.98560028 * d), L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 102.9372) + Math.PI;
  const mM = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d);
  const moon = equatorial(rad * (218.316 + 13.176396 * d) + rad * 6.289 * Math.sin(mM), rad * 5.128 * Math.sin(F));
  return { sun: horizontal(d, equatorial(L, 0), place), moon: horizontal(d, moon, place) };
}
