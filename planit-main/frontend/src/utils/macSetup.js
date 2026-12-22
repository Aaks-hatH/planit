import { useCallback, useEffect, useState } from 'react';

// The website and the Mac app update separately: always check what this app can do.
export const inMac = () => !!window.planitMac;
export const canSetup = () => !!window.planitMac?.setup;

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };
export const getRole = () => read('planit_mac_role', null);
export const saveRole = (value) => { write('planit_mac_role', value); window.dispatchEvent(new Event('planit-setup')); };

// Older apps cannot store test results, so the website keeps them.
const LOCAL = 'planit_mac_tested';
const DAYS_2 = 48 * 3600 * 1000;
export const testedOk = (state, key, sig = '') => {
  const t = state?.tested?.[key];
  return t && Date.now() - t.at < DAYS_2 && (t.sig || '') === sig ? t : null;
};
export async function run(action, arg) {
  const result = await window.planitMac.setup.run(action, arg);
  window.dispatchEvent(new Event('planit-setup'));
  return result;
}
export async function confirm(key, sig = '', how = 'you', ok = true) {
  if (canSetup()) return run('confirm', { key, sig, how, ok });
  const all = read(LOCAL, {});
  if (ok) all[key] = { at: Date.now(), sig, how: how === 'app' ? 'PlanIt checked' : 'You confirmed' }; else delete all[key];
  write(LOCAL, all);
  window.dispatchEvent(new Event('planit-setup'));
}

export function useMacState() {
  const [state, setState] = useState(null);
  const load = useCallback(async () => {
    if (!inMac()) return;
    try { setState(canSetup() ? await window.planitMac.setup.get() : { old: true, tested: read(LOCAL, {}) }); } catch { setState(null); }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 2500);
    window.addEventListener('planit-setup', load);
    return () => { clearInterval(timer); window.removeEventListener('planit-setup', load); };
  }, [load]);
  return state;
}
