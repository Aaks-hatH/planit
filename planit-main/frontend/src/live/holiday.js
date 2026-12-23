/* Which celebrations are on for a date. Preview any of them with ?holiday=<id>, or ?holiday=none. */
const DAY = 864e5;
export const HOLIDAYS = {
  christmas: { name: 'Christmas', hello: 'Merry Christmas', colors: ['#ff4d5e', '#ffd34d', '#59e07a', '#4db8ff'], fx: 'snow', hat: 'santa' },
  newyear: { name: 'New Year', hello: 'Happy New Year', colors: ['#ffd34d', '#fff1c9', '#c58bff'], fx: 'fireworks', hat: 'party' },
  lunarny: { name: 'Lunar New Year', hello: 'Happy Lunar New Year', colors: ['#ff4632', '#ffd34d'], fx: 'lanterns', hat: 'party' },
  valentine: { name: "Valentine's Day", hello: "Happy Valentine's Day", colors: ['#ff5d8f', '#ff9ab8', '#ffffff'], fx: 'hearts' },
  stpat: { name: "St. Patrick's Day", hello: "Happy St. Patrick's Day", colors: ['#3bbf5a', '#88e07a', '#ffd34d'], fx: 'clovers' },
  easter: { name: 'Easter', hello: 'Happy Easter', colors: ['#ff8fb1', '#8fd3ff', '#ffe27a', '#a5e89a'], fx: 'petals' },
  july4: { name: 'Independence Day', hello: 'Happy 4th of July', colors: ['#ff4d5e', '#ffffff', '#4d7dff'], fx: 'fireworks' },
  halloween: { name: 'Halloween', hello: 'Happy Halloween', colors: ['#ff8a1f', '#8a4bd6', '#59e07a'], fx: 'bats', hat: 'witch' },
  thanksgiving: { name: 'Thanksgiving', hello: 'Happy Thanksgiving', colors: ['#d9531e', '#f0a020', '#b33a1a', '#e8c24a'], fx: 'leaves' },
  diwali: { name: 'Diwali', hello: 'Happy Diwali', colors: ['#ff9a28', '#ffd34d', '#ff5d8f'], fx: 'lanterns' },
  hanukkah: { name: 'Hanukkah', hello: 'Happy Hanukkah', colors: ['#4db8ff', '#ffffff'], fx: 'lights' },
  ramadan: { name: 'Ramadan', hello: 'Ramadan Mubarak', colors: ['#ffcd5a', '#2fc4b0'], fx: 'lanterns' },
  eid: { name: 'Eid', hello: 'Eid Mubarak', colors: ['#ffcd5a', '#2fc4b0', '#59e07a'], fx: 'lanterns' },
};
const DIWALI = { 2026: [10, 8], 2027: [9, 29], 2028: [9, 17], 2029: [10, 5] }; // [month index, day]

const isKislev25 = (utc) => {
  try { return new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(utc) === '25 Kislev'; } catch { return false; }
};
const calParts = (utc, cal) => {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: 'UTC', month: 'numeric', day: 'numeric' }).formatToParts(utc).map((q) => [q.type, q.value]));
    return /^\d+$/.test(p.month) && /^\d+$/.test(p.day) ? { m: +p.month, d: +p.day } : null;
  } catch { return null; }
};
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return Date.UTC(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}

/* US-only dates (4th of July, Thanksgiving) follow the visitor's time zone. */
const inUS = () => {
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  return /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota)|Pacific\/Honolulu)/.test(z);
};

/* Celebrations on a local date, most important first. */
export function holidaysOn(date = new Date(), us = inUS()) {
  const y = date.getFullYear(), mo = date.getMonth(), da = date.getDate(), md = (mo + 1) * 100 + da;
  const day = Date.UTC(y, mo, da, 12), list = [];
  if (md >= 1231 || md <= 102) list.push('newyear');
  if (md >= 1201 && md <= 1226) list.push('christmas');
  if (md >= 1018 && md <= 1031) list.push('halloween');
  if (us && mo === 10) {
    const fourth = 1 + ((4 - new Date(y, 10, 1).getDay() + 7) % 7) + 21;
    if (da >= 20 && da <= fourth) list.push('thanksgiving');
  }
  if (md >= 207 && md <= 214) list.push('valentine');
  if (md >= 315 && md <= 317) list.push('stpat');
  if (us && md >= 701 && md <= 704) list.push('july4');
  const ea = easter(y); if (day >= ea - 7 * DAY && day <= ea + DAY) list.push('easter');
  const dw = DIWALI[y]; if (dw && Math.abs(day - Date.UTC(y, dw[0], dw[1], 12)) <= 2 * DAY) list.push('diwali');
  for (let k = -1; k < 8; k++) if (isKislev25(day - k * DAY)) { list.push('hanukkah'); break; } // from the first evening to the eighth day
  const ch = calParts(day, 'chinese'); if (ch && ch.m === 1 && ch.d <= 15) list.push('lunarny');
  const is = calParts(day, 'islamic-umalqura');
  if (is) { if ((is.m === 10 && is.d <= 3) || (is.m === 12 && is.d >= 10 && is.d <= 13)) list.push('eid'); else if (is.m === 9) list.push('ramadan'); }
  return list;
}

export function activeHolidays(search = window.location.search) {
  const q = new URLSearchParams(search).get('holiday');
  if (q === 'none') return [];
  if (q && Object.hasOwn(HOLIDAYS, q)) return [q];
  return holidaysOn();
}

/* "2 days to Christmas": only for the big fixed dates, up to two weeks ahead. */
export function countdown(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const [m, d, name] of [[0, 1, 'New Year'], [1, 14, "Valentine's Day"], [9, 31, 'Halloween'], [11, 25, 'Christmas']]) {
    let at = new Date(now.getFullYear(), m, d);
    if (at < today) at = new Date(now.getFullYear() + 1, m, d);
    const days = Math.round((at - today) / DAY);
    if (days > 0 && days <= 14) return `${days} ${days === 1 ? 'day' : 'days'} to ${name}`;
  }
  return '';
}
