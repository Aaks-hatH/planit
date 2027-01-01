import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import api from '../services/api';

const TONE = { high: 'bg-red-50 text-red-700', medium: 'bg-amber-50 text-amber-700' };

export default function EventScan({ eventId }) {
  const [report, setReport] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError(''); setReport(null);
    try { setReport((await api.get(`/admin/events/${eventId}/deep-scan`, { timeout: 120000 })).data); }
    catch (e) { setError(e.response?.data?.error || e.message); }
    setBusy(false);
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    a.download = `scan-${eventId}.json`;
    a.click();
  };
  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-neutral-900 flex items-center gap-2"><ShieldAlert className="w-4 h-4" /> Full event scan</h3>
          <p className="text-sm text-neutral-500">Checks this event, its organizer, and linked visitors and sessions for spam or malicious content.</p>
        </div>
        <button onClick={run} disabled={busy} className="px-4 py-2 rounded-lg bg-neutral-900 text-white text-sm font-medium disabled:opacity-50">{busy ? 'Scanning…' : 'Run scan'}</button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {report && (
        <div className="mt-4 space-y-3 text-sm break-words">
          <p className="font-semibold text-neutral-900">{report.total ? `${report.total} finding(s)` : 'Nothing suspicious found by these checks.'}</p>
          <p className="text-neutral-500">Scanned: {Object.entries(report.counts).map(([k, v]) => `${v} ${k}`).join(' · ')}</p>
          {report.notes.map(n => <p key={n} className="text-amber-700">{n}</p>)}
          {report.findings.map((f, i) => (
            <div key={i} className="rounded-lg border border-neutral-200 p-3">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[f.severity]}`}>{f.severity}</span>
              <span className="ml-2 font-semibold text-neutral-900">{f.type}</span>
              <p className="text-neutral-500">{f.where}</p>
              {f.detail && <p className="text-neutral-700">{f.detail}</p>}
            </div>
          ))}
          {report.visitors.length > 0 && (
            <div className="rounded-lg border border-neutral-200 p-3">
              <p className="font-semibold text-neutral-900">Browsers (vid) and sessions (sid)</p>
              {report.visitors.map(v => (
                <div key={v.vid} className="mt-2 text-xs text-neutral-600">
                  <p className="font-mono">{v.vid}{v.suspected && <span className="ml-2 font-semibold text-red-700">flagged</span>}</p>
                  <p className="font-mono text-neutral-400">{v.sids.join(', ') || 'no sessions'}</p>
                  <p>{v.records} record(s){v.identities.length ? ` · ${v.identities.join(', ')}` : ''}</p>
                </div>
              ))}
            </div>
          )}
          <button onClick={download} className="underline text-neutral-700">Download full report (includes vid and sid list)</button>
        </div>
      )}
    </div>
  );
}
