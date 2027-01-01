import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

// Super admins only. The server refuses every read and write without a fresh unlock,
// which is kept in memory only, so leaving the page locks it again.
export default function SecureSettings() {
  const [unlock, setUnlock] = useState('');
  const [d, setD] = useState(null);
  const [edits, setEdits] = useState({});
  const [password, setPassword] = useState('');
  const [totpCode, setTotp] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const lock = () => { setUnlock(''); setD(null); setEdits({}); };
  const run = async fn => {
    setBusy(true); setMsg('');
    try { await fn(); } catch (e) {
      if (e.response?.status === 423) lock();
      setMsg(e.response?.data?.error || e.message);
    }
    setBusy(false);
  };
  const auth = (token, extra = {}) => ({ headers: { 'x-settings-unlock': token, ...extra }, timeout: 60000 });

  const open = e => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/admin/secure/unlock', { password, totpCode });
      setPassword(''); setTotp('');
      setD((await api.get('/admin/secure', auth(data.unlock))).data);
      setUnlock(data.unlock);
    });
  };

  const save = () => run(async () => {
    const changes = (Object.entries(edits).map(([k, v]) => [k, typeof v === 'boolean' ? v : v === '' ? null : Number(v)]));
    const { data } = await api.put('/admin/secure/settings', { changes, version: d.version }, auth(unlock));
    setD(data); setEdits({}); setMsg('Saved. Every backend picks this up within 15 seconds.');
  });

  const upload = e => {
    const input = e.target, file = input.files?.[0];
    if (!file) return;
    run(async () => {
      const { data } = await api.post('/admin/secure/model', file, auth(unlock, { 'Content-Type': 'application/octet-stream' }));
      setD(data); setMsg('Model replaced.');
    }).finally(() => { input.value = ''; });
  };

  const field = 'border rounded px-3 py-1 bg-transparent';
  const button = `${field} cursor-pointer disabled:opacity-50`;

  if (!d) return (
    <form onSubmit={open} className="max-w-sm mx-auto p-6 flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Locked settings</h1>
      <p>Re-enter your password to unlock for 10 minutes. Sign in at <Link className="underline" to="/admin">/admin</Link> first.</p>
      {msg && <p role="alert">{msg}</p>}
      <input className={field} type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
      <input className={field} inputMode="numeric" autoComplete="one-time-code" placeholder="2FA code (if enabled)" value={totpCode} onChange={e => setTotp(e.target.value)} />
      <button className={button} disabled={busy}>Unlock</button>
    </form>
  );

  const groups = [...new Set(d.defs.map(x => x.group))];
  const changed = Object.keys(edits).length;
  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-bold">Security limits and model</h1>
      <p>Stored encrypted. Secrets and API keys stay in environment variables.</p>
      {msg && <p role="alert" className="border rounded p-2 my-2">{msg}</p>}
      <button className={button} onClick={lock}>Lock now</button>

      <section className="border rounded p-3 my-4">
        <h2 className="font-bold">Bot model</h2>
        <p>{d.model.loaded ? `Loaded. Last changed ${new Date(d.model.latest.createdAt).toLocaleString()} (${d.model.latest.source || 'earlier training'}).` : 'No model in the database. Bot scoring is running without it.'}</p>
        <label className="block mt-2">Replace with a model.json file
          <input className="block mt-1" type="file" accept=".json,application/json" disabled={busy} onChange={upload} />
        </label>
        <small>The model cannot be downloaded from here.</small>
      </section>

      {groups.map(g => (
        <section key={g} className="border rounded p-3 my-4">
          <h2 className="font-bold mb-2">{g}</h2>
          {d.defs.filter(x => x.group === g).map(x => {
            const value = edits[x.key] ?? d.values[x.key];
            const set = v => setEdits(old => ({ ...old, [x.key]: v }));
            return (
              <label key={x.key} className="flex items-center justify-between gap-3 py-1">
                <span>{x.label}</span>
                {typeof x.def === 'boolean'
                  ? <input type="checkbox" checked={value} onChange={e => set(e.target.checked)} />
                  : <input className={`${field} w-32 shrink-0`} type="number" min={x.min} max={x.max} step={Number.isInteger(x.def) ? 1 : 0.01} value={value} onChange={e => set(e.target.value)} />}
              </label>
            );
          })}
        </section>
      ))}
      <div className="sticky bottom-0 py-3 flex gap-2 backdrop-blur">
        <button className={button} disabled={busy || !changed} onClick={save}>Save {changed || ''} change{changed === 1 ? '' : 's'}</button>
        <button className={button} disabled={!changed} onClick={() => setEdits({})}>Discard</button>
      </div>
    </div>
  );
}
