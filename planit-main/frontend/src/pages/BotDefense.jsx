import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import api from '../services/api';
import { eventKind } from '../utils/eventKind';
import { formatDateInTimezone } from '../utils/timezoneUtils';
import '../styles/adminDark.css';

const BTN = 'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50';
const PLAIN = `${BTN} bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50`;
const SOLID = `${BTN} bg-neutral-900 border-neutral-900 text-white`;
const VIEWS = { flagged: 'Flagged', blocked: 'Blocked', all: 'All' };
const LABELS = { spam: 'Spam', bot: 'Bot', probing: 'Probing', real: 'Real person' };

const tone = (risk) => (risk >= 75 ? 'bg-red-50 text-red-700' : risk >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700');
const when = (d) => new Date(d).toLocaleString();

function savedDark() {
  try {
    const saved = localStorage.getItem('planit-admin-theme');
    if (saved) return saved === 'dark';
  } catch { /* storage blocked */ }
  return !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

function Stat({ label, value, note }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-neutral-900 tabular-nums">{value}</p>
      {note && <p className="mt-1 text-xs text-neutral-500">{note}</p>}
    </div>
  );
}

// Lets the person create exactly the event that was blocked. The link is shown once.
function AllowLink({ record, link, busy, onAllow }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [link?.url]);
  const { why } = record.allow;
  const active = !record.allowUsedAt && record.allowExpires && new Date(record.allowExpires) > new Date();
  const copy = () => navigator.clipboard?.writeText(link.url).then(() => setCopied(true)).catch(() => {});
  return (
    <div className="mt-3 border-t border-neutral-200 pt-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button className={SOLID} disabled={!!why || busy} onClick={onAllow}>{busy ? 'Making link…' : active ? 'Replace link' : 'Allow'}</button>
        <span className="text-neutral-500 min-w-0 flex-1">
          {why || (active && !link?.url ? `A link is active until ${when(record.allowExpires)}. Replacing it turns the old one off.` : 'Makes a one-time link for creating this exact event.')}
        </span>
      </div>
      {link?.url && !why && (
        <>
          <div className="mt-2 flex gap-2">
            <input className="input flex-1 min-w-0" readOnly value={link.url} aria-label="Allow link" onFocus={e => e.target.select()} />
            <button className={PLAIN} onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
          </div>
          <p className="mt-1 text-neutral-500">Email it to {record.email}. It works once, until {when(link.expiresAt)}, and can’t be shown again.</p>
        </>
      )}
      {link?.error && <p role="alert" className="mt-2 text-red-700">{link.error}</p>}
    </div>
  );
}

export default function BotDefense() {
  const [d, setD] = useState(null), [error, setError] = useState('');
  const [view, setView] = useState('flagged'), [q, setQ] = useState('');
  const [dark] = useState(savedDark);
  const [picked, setPicked] = useState([]), [gone, setGone] = useState([]);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [links, setLinks] = useState({}), [linking, setLinking] = useState(''); // kept here so the 5s refresh leaves them alone
  const fail = (e) => setError(e.response?.data?.error || e.message);
  const load = () => api.get('/admin/security-bots', { params: { view, q } }).then(r => { setD(r.data); setError(''); }).catch(fail);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [view, q]);
  useEffect(() => {
    document.documentElement.classList.toggle('admin-dark-html', dark);
    return () => document.documentElement.classList.remove('admin-dark-html');
  }, [dark]);
  const post = (path, body) => api.post(`/admin/security-bots/${path}`, body).then(load).catch(fail);

  const allow = async (id) => {
    setLinking(id);
    try {
      const { data } = await api.post('/admin/security-bots/allow', { id });
      const url = new URL(data.url, window.location.origin).href;
      setLinks(l => ({ ...l, [id]: { url, expiresAt: data.expiresAt } }));
      await load();
    } catch (e) {
      setLinks(l => ({ ...l, [id]: { error: e.response?.data?.error || e.message } }));
    } finally { setLinking(''); }
  };

  // Only event submissions: deleting from an RSVP row would take the whole event with it.
  const deletable = (s) => s.kind === 'event' && s.eventId && !gone.includes(s.eventId);
  const toggle = (id) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  const remove = async (ids) => {
    const what = ids.length === 1 ? 'this event' : `these ${ids.length} events`;
    if (!window.confirm(`Permanently delete ${what}, including messages, files and RSVPs?`)) return;
    setBusy(true); setNotice('');
    const done = [], failed = [];
    for (const id of ids) {
      try { await api.delete(`/admin/events/${id}`); done.push(id); }
      catch (e) {
        if (e.response?.status === 404) done.push(id); // already deleted
        else failed.push(e.response?.data?.error || e.message);
      }
    }
    setGone(g => [...g, ...done]);
    setPicked(p => p.filter(id => !done.includes(id)));
    setNotice(`Deleted ${done.length}.${failed.length ? ` ${failed.length} failed: ${failed[0]}` : ''}`);
    await load();
    setBusy(false);
  };

  // Marked as junk by you, or unreviewed and high risk. Anything marked real is never included.
  const isSpam = (s) => s.verdict ? s.verdict !== 'real' : s.risk >= 75 && s.label !== 'normal';
  const spamIds = [...new Set((d?.items || []).filter(s => deletable(s) && isSpam(s)).map(s => s.eventId))]
    .filter(id => !d.items.some(s => s.eventId === id && s.verdict === 'real'));

  const shell = `min-h-screen bg-neutral-100 ${dark ? 'admin-dark' : ''}`;
  if (!d) return <div className={shell}><p className="p-8 text-sm text-neutral-600">{error || 'Loading…'}</p></div>;

  return (
    <div className={shell}>
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        <header>
          <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900">
            <ArrowLeft className="w-4 h-4" /> Admin
          </Link>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-neutral-900">Bot defense</h1>
              <p className="text-sm text-neutral-500">Review flagged activity and teach the model.</p>
            </div>
            <Link to="/admin/secure" className={PLAIN}>Limits and model</Link>
          </div>
        </header>

        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <Stat label="Waiting for review" value={d.waiting} />
          <Stat label="Blocked, last 24h" value={d.today.blocked} note={`${d.today.checked} recorded`} />
          <Stat label="Old events scanned" value={d.scan.checked}
            note={`${d.scan.flagged} flagged · ${d.scan.rounds} full rounds${d.scan.lastRun ? ` · ${new Date(d.scan.lastRun).toLocaleTimeString()}` : ''}`} />
          <Stat label="Confirmed lessons" value={d.lessons} />
        </div>
        {d.scan.error && <p className="text-sm text-red-700">Scan error: {d.scan.error}</p>}

        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold text-neutral-900">{d.model ? `Model from ${when(d.model.createdAt)}` : 'No model in the database'}</p>
            <p className="text-neutral-500">
              Training: {d.job.state}
              {d.job.state === 'done' && (d.job.accepted ? ', new model in use' : ', rejected because it did worse')} {d.job.error}
            </p>
          </div>
          <button className={SOLID} disabled={d.job.state === 'running'} onClick={() => post('train')}>
            {d.job.state === 'running' ? 'Training…' : 'Train now'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex gap-2">
            {Object.entries(VIEWS).map(([v, label]) => (
              <button key={v} className={view === v ? SOLID : PLAIN} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input className="input w-full" style={{ paddingLeft: 36 }} aria-label="Search" placeholder="Search reference code, IP, email or event ID"
              value={q} onChange={e => setQ(e.target.value.trim())} />
          </div>
        </div>

        {d.block && (
          <div className="card p-4 break-words text-sm">
            <p className="font-semibold text-neutral-900">Block {d.block.ref} · {d.block.code}</p>
            <p className="text-xs text-neutral-500">{when(d.block.at)} · IP {d.block.ip}{d.block.retryAfter ? ` · blocked for ${Math.ceil(d.block.retryAfter / 60)} min` : ''}</p>
            <p className="mt-2 text-neutral-700"><b>Shown to visitor:</b> {d.block.reason}</p>
            <p className="text-neutral-700"><b>Actual trigger:</b> {d.block.detail || d.block.path}</p>
          </div>
        )}

        {notice && <p role="status" className="card px-4 py-3 text-sm text-neutral-700">{notice}</p>}
        {d.items.some(deletable) && (
          <div className="flex flex-wrap items-center gap-2">
            {spamIds.length > 0 && (
              <button className={`${BTN} bg-red-600 border-red-600 text-white`} disabled={busy} onClick={() => remove(spamIds)}>
                {busy ? 'Deleting…' : `Delete all spam (${spamIds.length})`}
              </button>
            )}
            <button className={PLAIN} onClick={() => setPicked([...new Set(d.items.filter(deletable).map(s => s.eventId))])}>Select all events</button>
            {picked.length > 0 && <>
              <button className={PLAIN} onClick={() => setPicked([])}>Clear</button>
              <button className={`${BTN} bg-red-600 border-red-600 text-white`} disabled={busy} onClick={() => remove(picked)}>
                {busy ? 'Deleting…' : `Delete selected (${picked.length})`}
              </button>
            </>}
          </div>
        )}

        <div className="space-y-3">
          {d.items.length === 0 && <p className="card p-8 text-center text-sm text-neutral-500">Nothing to show here.</p>}
          {d.items.map(s => (
            <article key={s._id} className="card p-4 break-words">
              <div className="flex flex-wrap items-start justify-between gap-2">
                {deletable(s) && (
                  <input type="checkbox" className="mt-1.5" aria-label="Select event" checked={picked.includes(s.eventId)} onChange={() => toggle(s.eventId)} />
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-neutral-900">{s.title || s.kind}</h2>
                  <p className="text-sm text-neutral-500">{[s.name, s.email].filter(Boolean).join(' · ')}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone(s.risk)}`}>Risk {s.risk} · {s.label}</span>
              </div>
              {s.text && <p className="mt-3 text-sm leading-relaxed text-neutral-700 whitespace-pre-wrap max-h-40 overflow-y-auto">{s.text}</p>}
              {s.draft && (
                <p className="mt-3 text-sm text-neutral-700">
                  {[eventKind(s.draft).label, `/e/${s.draft.subdomain}`,
                    s.draft.date && `${formatDateInTimezone(s.draft.date, s.draft.timezone || 'UTC')} (${s.draft.timezone || 'UTC'})`,
                    s.draft.location].filter(Boolean).join(' · ')}
                </p>
              )}
              <p className="mt-3 text-xs text-neutral-500">
                {[s.ref, s.source === 'scan' ? 'found by scan' : s.ip, s.eventId, s.at && when(s.blockedAt || s.at), `action: ${s.action}`].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3">
                <span className="text-xs font-semibold text-neutral-500 mr-1">{s.verdict ? `Marked ${s.verdict}` : 'Mark as'}</span>
                {Object.entries(LABELS).map(([l, label]) => (
                  <button key={l} className={s.verdict === l ? SOLID : PLAIN} onClick={() => post('decide', { id: s._id, label: l })}>{label}</button>
                ))}
                {deletable(s) && (
                  <button className={`${BTN} ml-auto border-red-200 text-red-700 hover:bg-red-50`} disabled={busy} onClick={() => remove([s.eventId])}>Delete event</button>
                )}
                {gone.includes(s.eventId) && s.kind === 'event' && <span className="ml-auto text-xs text-red-700">Event deleted</span>}
              </div>
              {s.allow && <AllowLink record={s} link={links[s._id]} busy={linking === s._id} onAllow={() => allow(s._id)} />}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
