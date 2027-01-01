import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function BotDefense() {
  const [d, setD] = useState(null), [error, setError] = useState('');
  const [view, setView] = useState('flagged'), [q, setQ] = useState('');
  const load = () => api.get('/admin/security-bots', { params: { view, q } }).then(r => { setD(r.data); setError(''); })
    .catch(e => setError(e.response?.data?.error || e.message));
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [view, q]);
  const post = (path, body) => api.post(`/admin/security-bots/${path}`, body).then(load).catch(e => setError(e.response?.data?.error || e.message));
  const button = 'border rounded px-3 py-1 mr-2 mt-2';
  if (!d) return <p className="p-6">{error || 'Loading…'}</p>;
  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-bold">Bot defense</h1>
      {error && <p role="alert">{error}</p>}
      <p>Last 24 hours: {d.today.checked} recorded, {d.today.blocked} blocked. Waiting for review: {d.waiting}.</p>
      <p>Old-event scan: {d.scan.checked} checked, {d.scan.flagged} flagged, {d.scan.rounds} full rounds{d.scan.lastRun && `, last ran ${new Date(d.scan.lastRun).toLocaleTimeString()}`}. {d.scan.error}</p>
      <div>{['flagged', 'blocked', 'all'].map(v => <button key={v} className={button} aria-pressed={view === v} onClick={() => setView(v)}>{view === v ? `• ${v}` : v}</button>)}</div>
      <input className="border rounded px-3 py-1 mt-2 w-full bg-transparent" placeholder="Search reference code, IP, email or event ID" value={q} onChange={e => setQ(e.target.value.trim())} />
      {d.block && (
        <div className="border-2 rounded p-3 my-3 break-words">
          <b>{d.block.ref}</b> · {d.block.code} · {new Date(d.block.at).toLocaleString()}
          <div>Shown to visitor: {d.block.reason}</div>
          <div>Actual trigger: {d.block.detail || d.block.path}</div>
          <small>IP {d.block.ip}{d.block.retryAfter ? ` · blocked for ${Math.ceil(d.block.retryAfter / 60)} min` : ''}</small>
        </div>
      )}
      <p>{d.lessons} confirmed lessons. {d.model ? `Model from ${new Date(d.model.createdAt).toLocaleString()}.` : 'No model in the database.'} <Link className="underline" to="/admin/secure">Limits and model</Link></p>
      <p>Training: {d.job.state}{d.job.state === 'done' && (d.job.accepted ? ', new model in use' : ', rejected because it did worse')} {d.job.error}</p>
      <button className={button} disabled={d.job.state === 'running'} onClick={() => post('train')}>Train now</button>
      {d.items.map(s => (
        <div key={s._id} className="border rounded p-3 my-3 break-words">
          <b>{s.title || s.kind}</b> · risk {s.risk} · {s.label} · {s.action} · {s.verdict || 'not reviewed'}
          <div>{s.name} {s.email}</div><div>{s.text}</div><small>{s.ref} · {s.source === 'scan' ? 'found by scan' : s.ip} · {s.eventId}{s.at && ` · ${new Date(s.at).toLocaleString()}`}</small><br />
          {['spam', 'bot', 'probing', 'real'].map(l => <button key={l} className={button} onClick={() => post('decide', { id: s._id, label: l })}>{l}</button>)}
        </div>
      ))}
    </div>
  );
}
