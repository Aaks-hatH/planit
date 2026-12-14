import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  UploadCloud, FileJson, Users, MessageSquare, BarChart3, CalendarClock, CheckSquare,
  Wallet, StickyNote, Paperclip, ShieldAlert, Code2, LayoutDashboard, Search, Download,
  X, Lock, ChevronDown, ChevronRight, Printer, UserCheck,
} from 'lucide-react';
import PublicLayout from '../components/ui/PublicLayout';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * BACKUP VIEWER  ·  /backup-viewer
 * Opens the JSON file from "Download all event data" (the 7-day deletion
 * warning) as a readable, searchable report. Everything runs in the browser:
 * the file is parsed locally and never uploaded anywhere.
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─── helpers ────────────────────────────────────────────────────────────────
const arr = (x) => (Array.isArray(x) ? x : []);
const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null);

function fmtDate(d, tz) {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt)) return String(d);
  try {
    return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', ...(tz ? { timeZone: tz } : {}) });
  } catch { return dt.toLocaleDateString(); }
}
function fmtDateTime(d, tz) {
  if (!d) return '—';
  const dt = new Date(d);
  if (isNaN(dt)) return String(d);
  try {
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) });
  } catch { return dt.toLocaleString(); }
}
function fmtTime(d) {
  const dt = new Date(d);
  return isNaN(dt) ? '' : dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
const money = (n) => (Number(n) || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
function fmtSize(b) {
  const n = Number(b) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
const dayKey = (d) => { const x = new Date(d); return isNaN(x) ? 'Unknown' : x.toDateString(); };

function downloadText(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
const csvCell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return 'That file is not a PlanIt event export.';
  if (!data.event && !data.exportInfo) return 'This JSON does not look like a PlanIt "Download all event data" file (no event or exportInfo section).';
  return null;
}

// ─── small UI pieces ────────────────────────────────────────────────────────
const mono = { fontFamily: 'var(--font-mono)' };
const muted = { color: 'var(--pi-text-muted)' };

function Card({ children, style, className = '' }) {
  return <div className={`card-flat ${className}`} style={{ padding: 20, ...style }}>{children}</div>;
}
function Stat({ label, value, sub }) {
  return (
    <Card style={{ padding: 16 }}>
      <div style={{ ...mono, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', ...muted }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 600, marginTop: 6, lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, marginTop: 4, ...muted }}>{sub}</div>}
    </Card>
  );
}
function Badge({ tone = 'neutral', children }) {
  const tones = {
    neutral: ['var(--pi-surface-sunk)', 'var(--pi-text-muted)'],
    live: ['var(--pi-live-soft)', 'var(--pi-live-ink)'],
    wait: ['var(--pi-wait-soft)', 'var(--pi-wait-ink)'],
    alert: ['var(--pi-alert-soft)', 'var(--pi-alert-ink)'],
    blue: ['var(--pi-accent-soft)', 'var(--pi-accent-ink)'],
  };
  const [bg, fg] = tones[tone] || tones.neutral;
  return <span style={{ background: bg, color: fg, borderRadius: 999, padding: '2px 9px', fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap' }}>{children}</span>;
}
function Empty({ text }) {
  return <Card style={{ textAlign: 'center', padding: 40, ...muted }}>{text}</Card>;
}
function Button({ children, onClick, primary, icon: Icon, style }) {
  return (
    <button
      type="button" onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '0 16px', borderRadius: 999,
        fontWeight: 500, fontSize: 14, cursor: 'pointer',
        background: primary ? 'var(--pi-action)' : 'transparent',
        color: primary ? 'var(--pi-action-ink)' : 'var(--pi-text)',
        border: primary ? '1px solid transparent' : '1px solid var(--pi-border-strong)', ...style,
      }}
    >
      {Icon && <Icon size={16} />}{children}
    </button>
  );
}
function SearchBox({ value, onChange, placeholder }) {
  return (
    <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
      <Search size={16} style={{ position: 'absolute', left: 12, top: 12, ...muted }} />
      <input
        value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        style={{ width: '100%', height: 40, padding: '0 12px 0 36px', borderRadius: 12, border: '1px solid var(--pi-border-strong)', background: 'var(--pi-surface)', color: 'var(--pi-text)', fontSize: 14 }}
      />
    </div>
  );
}
function Select({ value, onChange, options, label }) {
  return (
    <select
      value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
      style={{ height: 40, padding: '0 12px', borderRadius: 12, border: '1px solid var(--pi-border-strong)', background: 'var(--pi-surface)', color: 'var(--pi-text)', fontSize: 14 }}
    >
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
function Bar({ pct, color = 'var(--pi-accent)' }) {
  return (
    <div style={{ height: 8, borderRadius: 999, background: 'var(--pi-surface-sunk)', overflow: 'hidden' }}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', background: color, borderRadius: 999 }} />
    </div>
  );
}

// Big exports can hold hundreds of thousands of rows. Lists render a page at a
// time (searching and filtering still cover everything) so the tab stays fast.
function useLimit(deps = [], step = 100) {
  const [n, setN] = useState(step);
  useEffect(() => { setN(step); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return [n, (by) => setN((x) => x + (by || step))];
}
function More({ total, shown, onMore }) {
  if (shown >= total) return null;
  return (
    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', padding: '8px 0' }}>
      <Button onClick={() => onMore(100)}>Show 100 more</Button>
      {total - shown > 1000 && <Button onClick={() => onMore(1000)}>Show 1,000 more</Button>}
      <span style={{ fontSize: 13, ...muted }}>{shown.toLocaleString()} of {total.toLocaleString()} shown</span>
    </div>
  );
}

// ─── upload screen ──────────────────────────────────────────────────────────
function UploadScreen({ onLoad }) {
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const inputRef = useRef(null);

  const parse = useCallback((raw, name) => {
    setError('');
    setBusy(`Opening ${raw.length > 5e6 ? `${(raw.length / 1048576).toFixed(0)} MB file` : 'file'}…`);
    // let the "Opening…" message paint before the (possibly long) parse blocks the thread
    setTimeout(() => {
      try {
        const data = JSON.parse(raw);
        const problem = validate(data);
        if (problem) { setError(problem); setBusy(''); return; }
        onLoad(data, name, raw);
      } catch (e) {
        setError(`Could not read that as JSON: ${e.message}`);
        setBusy('');
      }
    }, 60);
  }, [onLoad]);

  const readFile = (file) => {
    if (!file) return;
    if (file.size > 400 * 1024 * 1024) { setError('That file is over 400 MB, which browsers cannot reliably open. Split the event export or open it on a computer with more memory.'); return; }
    setBusy('Reading file…');
    const reader = new FileReader();
    reader.onload = () => parse(String(reader.result), file.name);
    reader.onerror = () => { setError('Could not read that file.'); setBusy(''); };
    reader.readAsText(file);
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '8px 0 64px' }}>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files?.[0]); }}
        onClick={() => inputRef.current?.click()}
        role="button" tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        style={{
          border: `2px dashed ${drag ? 'var(--pi-accent)' : 'var(--pi-border-strong)'}`, borderRadius: 24,
          background: drag ? 'var(--pi-accent-soft)' : 'var(--pi-surface)', padding: '56px 24px', textAlign: 'center', cursor: 'pointer',
        }}
      >
        <UploadCloud size={40} style={{ margin: '0 auto', color: 'var(--pi-accent)' }} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 600, marginTop: 14 }}>Drop your event JSON here</div>
        <div style={{ marginTop: 6, ...muted }}>or tap to choose the file you downloaded from PlanIt</div>
        <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={(e) => readFile(e.target.files?.[0])} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16, fontSize: 13, ...muted }}>
        <Lock size={14} /> Your file is opened inside this browser tab only. It is never uploaded or sent to PlanIt.
      </div>

      {busy && (
        <div role="status" style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: 'var(--pi-accent-soft)', color: 'var(--pi-accent-ink)', fontSize: 14 }}>
          {busy} Large backups can take a few seconds.
        </div>
      )}

      {error && (
        <div role="alert" style={{ marginTop: 16, padding: '12px 16px', borderRadius: 12, background: 'var(--pi-alert-soft)', color: 'var(--pi-alert-ink)', fontSize: 14 }}>
          {error}
        </div>
      )}

      <details style={{ marginTop: 28 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 500 }}>Or paste the JSON text</summary>
        <textarea
          value={text} onChange={(e) => setText(e.target.value)} rows={8} placeholder='{ "exportInfo": { ... }, "event": { ... } }'
          style={{ ...mono, width: '100%', marginTop: 12, padding: 12, borderRadius: 12, border: '1px solid var(--pi-border-strong)', background: 'var(--pi-surface)', color: 'var(--pi-text)', fontSize: 13 }}
        />
        <div style={{ marginTop: 10 }}>
          <Button primary icon={FileJson} onClick={() => parse(text, 'pasted JSON')}>Open pasted JSON</Button>
        </div>
      </details>
    </div>
  );
}

// ─── tabs ───────────────────────────────────────────────────────────────────
function Overview({ data, go }) {
  const ev = data.event || {};
  const stats = data.statistics || {};
  const invites = arr(data.invites);
  const checked = invites.filter((i) => i.checkedIn).length;
  const attendees = invites.reduce((s, i) => s + (Number(i.actualAttendees) || 0), 0);
  const expenses = arr(ev.expenses);
  const spent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const tasks = arr(ev.tasks);
  const rsvps = arr(ev.rsvps);
  const rs = { yes: 0, maybe: 0, no: 0 };
  rsvps.forEach((r) => { if (rs[r.status] != null) rs[r.status] += 1; });

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <Card>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}>
          <Info label="Date" value={fmtDateTime(ev.date, ev.timezone)} />
          <Info label="Location" value={ev.location || '—'} />
          <Info label="Organizer" value={[ev.organizerName, ev.organizerEmail].filter(Boolean).join(' · ') || '—'} />
          <Info label="Event address" value={ev.subdomain ? `/e/${ev.subdomain}` : '—'} />
          <Info label="Type" value={ev.isEnterpriseMode ? 'Enterprise' : 'Standard'} />
          <Info label="Status" value={ev.status || '—'} />
        </div>
        {ev.description && <p style={{ marginTop: 18, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{ev.description}</p>}
      </Card>

      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
        <Stat label="Invited" value={stats.totalInvites ?? invites.length} sub={`${checked} checked in`} />
        <Stat label="Headcount" value={attendees} sub="actual attendees at the door" />
        <Stat label="Participants" value={stats.totalParticipants ?? arr(data.participants).length} />
        <Stat label="Messages" value={stats.totalMessages ?? arr(data.messages).length} />
        <Stat label="Polls" value={stats.totalPolls ?? arr(data.polls).length} />
        <Stat label="Files" value={stats.totalFiles ?? arr(data.files).length} />
        {expenses.length > 0 && <Stat label="Spent" value={money(spent)} sub={ev.budget ? `of ${money(ev.budget)} budget` : undefined} />}
        {tasks.length > 0 && <Stat label="Tasks done" value={`${tasks.filter((t) => t.completed).length}/${tasks.length}`} />}
      </div>

      {rsvps.length > 0 && (
        <Card>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 12 }}>RSVPs</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Badge tone="live">{rs.yes} yes</Badge><Badge tone="wait">{rs.maybe} maybe</Badge><Badge tone="alert">{rs.no} no</Badge>
          </div>
        </Card>
      )}

      {arr(ev.announcements).length > 0 && (
        <Card>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 12 }}>Latest announcement</h3>
          {(() => {
            const a = [...arr(ev.announcements)].sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt))[0];
            return (
              <div>
                <div style={{ fontWeight: 600 }}>{a.title} {a.important && <Badge tone="wait">Important</Badge>}</div>
                <div style={{ marginTop: 6, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{a.content}</div>
                <div style={{ marginTop: 8, fontSize: 12, ...muted }}>{a.author} · {fmtDateTime(a.createdAt)}</div>
              </div>
            );
          })()}
          <div style={{ marginTop: 12 }}><Button onClick={() => go('notes')}>See all notes and announcements</Button></div>
        </Card>
      )}
    </div>
  );
}
function Info({ label, value }) {
  return (
    <div>
      <div style={{ ...mono, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', ...muted }}>{label}</div>
      <div style={{ marginTop: 4, wordBreak: 'break-word' }}>{value}</div>
    </div>
  );
}

function Guests({ data }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('name');
  const [open, setOpen] = useState(null);
  const invites = arr(data.invites);
  const [limit, more] = useLimit([q, filter, sort]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = invites.filter((i) => {
      if (filter === 'in' && !i.checkedIn) return false;
      if (filter === 'out' && i.checkedIn) return false;
      if (filter === 'blocked' && !i.isBlocked) return false;
      if (!s) return true;
      return [i.guestName, i.guestEmail, i.guestPhone, i.inviteCode, i.notes].some((v) => String(v || '').toLowerCase().includes(s));
    });
    list = [...list].sort((a, b) => {
      if (sort === 'checkin') return new Date(b.checkedInAt || 0) - new Date(a.checkedInAt || 0);
      if (sort === 'party') return (b.groupSize || 0) - (a.groupSize || 0);
      return String(a.guestName || '').localeCompare(String(b.guestName || ''));
    });
    return list;
  }, [invites, q, filter, sort]);

  const exportCsv = () => {
    const head = ['Name', 'Email', 'Phone', 'Invite code', 'Status', 'Adults', 'Children', 'Group size', 'Actual attendees', 'Checked in', 'Checked in at', 'Checked in by', 'Blocked', 'Notes'];
    const lines = [head.map(csvCell).join(',')].concat(rows.map((i) => [
      i.guestName, i.guestEmail, i.guestPhone, i.inviteCode, i.status, i.adults, i.children, i.groupSize, i.actualAttendees,
      i.checkedIn ? 'Yes' : 'No', i.checkedInAt || '', i.checkedInBy || '', i.isBlocked ? 'Yes' : 'No', i.notes || '',
    ].map(csvCell).join(',')));
    downloadText('guest-list.csv', lines.join('\n'), 'text/csv');
  };

  if (!invites.length) return <Empty text="No guest invites in this export." />;
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, email, phone, code" />
        <Select label="Filter" value={filter} onChange={setFilter} options={[['all', 'All guests'], ['in', 'Checked in'], ['out', 'Not checked in'], ['blocked', 'Blocked']]} />
        <Select label="Sort" value={sort} onChange={setSort} options={[['name', 'Sort: name'], ['checkin', 'Sort: check-in time'], ['party', 'Sort: party size']]} />
        <Button icon={Download} onClick={exportCsv}>CSV</Button>
      </div>
      <div style={{ fontSize: 13, ...muted }}>{rows.length.toLocaleString()} of {invites.length.toLocaleString()} guests</div>
      <div style={{ display: 'grid', gap: 8 }}>
        {rows.slice(0, limit).map((i) => {
          const id = i._id || i.inviteCode;
          const isOpen = open === id;
          return (
            <Card key={id} style={{ padding: 0, overflow: 'hidden' }}>
              <button
                type="button" onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen}
                style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, color: 'inherit', cursor: 'pointer', padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center' }}
              >
                {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{i.guestName || 'Unnamed guest'}</div>
                  <div style={{ fontSize: 13, wordBreak: 'break-word', ...muted }}>{[i.guestEmail, i.guestPhone].filter(Boolean).join(' · ') || 'No contact info'}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {i.groupSize ? <Badge>Party of {i.groupSize}</Badge> : null}
                  {i.isBlocked && <Badge tone="alert">Blocked</Badge>}
                  {i.checkedIn ? <Badge tone="live">Checked in</Badge> : <Badge tone="wait">Not in</Badge>}
                </div>
              </button>
              {isOpen && (
                <div style={{ borderTop: '1px solid var(--pi-border)', padding: 16, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', background: 'var(--pi-surface-sunk)' }}>
                  <Info label="Invite code" value={<span style={mono}>{i.inviteCode || '—'}</span>} />
                  <Info label="Status" value={i.status || '—'} />
                  <Info label="Adults / children" value={`${i.adults ?? 0} / ${i.children ?? 0}`} />
                  <Info label="Actual attendees" value={i.actualAttendees ?? '—'} />
                  <Info label="Checked in" value={i.checkedIn ? `${fmtDateTime(i.checkedInAt)}${i.checkedInBy ? ` by ${i.checkedInBy}` : ''}` : 'No'} />
                  <Info label="Trust score" value={i.trustScore ?? '—'} />
                  {arr(i.plusOnes).length > 0 && <Info label="Plus ones" value={arr(i.plusOnes).map((p) => (typeof p === 'string' ? p : p?.name || JSON.stringify(p))).join(', ')} />}
                  {i.notes && <Info label="Notes" value={i.notes} />}
                  {i.isBlocked && <Info label="Blocked" value={`${i.blockedReason || 'No reason'}${i.blockedBy ? ` (by ${i.blockedBy})` : ''}`} />}
                  {arr(i.checkInHistory).length > 0 && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ ...mono, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', ...muted }}>Check-in history</div>
                      {arr(i.checkInHistory).map((h, n) => (
                        <div key={n} style={{ fontSize: 13, marginTop: 4 }}>
                          {fmtDateTime(h.checkedInAt)} · {h.checkedInBy || 'unknown'} · {h.actualAttendees ?? '?'} people
                          {h.reversed && <> · <Badge tone="alert">Reversed{h.reversalReason ? `: ${h.reversalReason}` : ''}</Badge></>}
                          {h.overrideUsed && <> · <Badge tone="wait">Override</Badge></>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <More total={rows.length} shown={Math.min(limit, rows.length)} onMore={more} />
    </div>
  );
}

function Messages({ data }) {
  const [q, setQ] = useState('');
  const [hideSystem, setHideSystem] = useState(false);
  const [order, setOrder] = useState('old');
  const all = arr(data.messages);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const dir = order === 'new' ? -1 : 1;
    return [...all]
      .sort((a, b) => dir * (new Date(a.createdAt) - new Date(b.createdAt)))
      .filter((m) => !(hideSystem && m.isSystemMessage))
      .filter((m) => !s || String(m.content || '').toLowerCase().includes(s) || String(m.username || '').toLowerCase().includes(s));
  }, [all, q, hideSystem, order]);
  const [limit, more] = useLimit([q, hideSystem, order], 200);

  if (!all.length) return <Empty text="No chat messages in this export." />;
  let lastDay = '';
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search messages or people" />
        <Select label="Order" value={order} onChange={setOrder} options={[['old', 'Oldest first'], ['new', 'Newest first']]} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={hideSystem} onChange={(e) => setHideSystem(e.target.checked)} /> Hide system messages
        </label>
      </div>
      <div style={{ fontSize: 13, ...muted }}>{list.length.toLocaleString()} of {all.length.toLocaleString()} messages</div>
      <Card style={{ padding: 16, display: 'grid', gap: 6 }}>
        {list.slice(0, limit).map((m, n) => {
          const dk = dayKey(m.createdAt);
          const sep = dk !== lastDay; lastDay = dk;
          return (
            <div key={m._id || n}>
              {sep && <div style={{ textAlign: 'center', ...mono, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', margin: '14px 0 8px', ...muted }}>{fmtDate(m.createdAt)}</div>}
              {m.isSystemMessage ? (
                <div style={{ textAlign: 'center', fontSize: 13, fontStyle: 'italic', ...muted }}>{m.content}</div>
              ) : (
                <div style={{ display: 'flex', gap: 10, padding: '6px 0' }}>
                  <div aria-hidden style={{ width: 32, height: 32, flex: '0 0 32px', borderRadius: 999, background: 'var(--pi-accent-soft)', color: 'var(--pi-accent-ink)', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 13 }}>
                    {String(m.username || '?').charAt(0).toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div><span style={{ fontWeight: 600 }}>{m.username || 'Unknown'}</span> <span style={{ fontSize: 12, ...muted }}>{fmtTime(m.createdAt)}</span></div>
                    <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: 1.5 }}>{m.content}</div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </Card>
      <More total={list.length} shown={Math.min(limit, list.length)} onMore={more} />
    </div>
  );
}

function Polls({ data }) {
  const polls = arr(data.polls);
  const [limit, more] = useLimit([], 25);
  if (!polls.length) return <Empty text="No polls in this export." />;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {polls.slice(0, limit).map((p, n) => {
        const options = arr(p.options);
        const total = options.reduce((s, o) => s + arr(o.votes).length, 0);
        const anon = p.anonymous ?? p.settings?.anonymous;
        const multi = p.allowMultiple ?? p.settings?.allowMultipleVotes;
        const closed = p.closedAt || p.status === 'closed';
        return (
          <Card key={p._id || n}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600 }}>{p.question}</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                {closed ? <Badge>Closed</Badge> : <Badge tone="live">Open</Badge>}
                {multi && <Badge tone="blue">Multiple choice</Badge>}
                {anon && <Badge>Anonymous</Badge>}
              </div>
            </div>
            <div style={{ fontSize: 13, marginTop: 4, ...muted }}>{p.createdBy ? `By ${p.createdBy} · ` : ''}{fmtDateTime(p.createdAt)} · {total} vote{total === 1 ? '' : 's'}</div>
            <div style={{ display: 'grid', gap: 14, marginTop: 16 }}>
              {options.map((o, k) => {
                const v = arr(o.votes).length;
                const pct = total ? (v / total) * 100 : 0;
                return (
                  <div key={k}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
                      <span>{o.text}</span><span style={{ ...mono, fontSize: 13 }}>{v} · {pct.toFixed(0)}%</span>
                    </div>
                    <Bar pct={pct} />
                    {!anon && v > 0 && <div style={{ fontSize: 12, marginTop: 6, ...muted }}>{arr(o.votes).slice(0, 200).map((x) => x.username).filter(Boolean).join(', ')}{v > 200 ? ` and ${(v - 200).toLocaleString()} more` : ''}</div>}
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}
      <More total={polls.length} shown={Math.min(limit, polls.length)} onMore={more} />
    </div>
  );
}

function Agenda({ data }) {
  const items = [...arr(data.event?.agenda)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!items.length) return <Empty text="No agenda items in this export." />;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {items.map((a, n) => (
        <Card key={a.id || n} style={{ display: 'flex', gap: 16 }}>
          <div style={{ ...mono, minWidth: 72, color: 'var(--pi-accent)', fontWeight: 500 }}>{a.time || '—'}</div>
          <div>
            <div style={{ fontWeight: 600 }}>{a.title}</div>
            {a.description && <div style={{ marginTop: 4, ...muted }}>{a.description}</div>}
            {a.duration ? <div style={{ marginTop: 6, fontSize: 12, ...muted }}>{a.duration} min</div> : null}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Tasks({ data }) {
  const tasks = arr(data.event?.tasks);
  const [show, setShow] = useState('all');
  const [limit, more] = useLimit([show]);
  if (!tasks.length) return <Empty text="No tasks in this export." />;
  const done = tasks.filter((t) => t.completed).length;
  const list = tasks.filter((t) => show === 'all' || (show === 'done' ? t.completed : !t.completed));
  const tone = { high: 'alert', medium: 'wait', low: 'neutral' };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Select label="Show" value={show} onChange={setShow} options={[['all', 'All tasks'], ['open', 'Open'], ['done', 'Completed']]} />
        <span style={{ fontSize: 13, ...muted }}>{done} of {tasks.length} complete</span>
      </div>
      {list.slice(0, limit).map((t, n) => (
        <Card key={t.id || n} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <CheckSquare size={18} style={{ marginTop: 2, color: t.completed ? 'var(--pi-live)' : 'var(--pi-text-faint)' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, textDecoration: t.completed ? 'line-through' : 'none' }}>{t.title}</div>
            {t.description && <div style={{ marginTop: 4, ...muted }}>{t.description}</div>}
            <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, ...muted }}>
              {t.assignedTo && <span>Assigned to {t.assignedTo}</span>}
              {t.dueDate && <span>Due {fmtDate(t.dueDate)}</span>}
              {t.completed && t.completedBy && <span>Done by {t.completedBy} {t.completedAt ? `on ${fmtDate(t.completedAt)}` : ''}</span>}
            </div>
          </div>
          <Badge tone={tone[t.priority] || 'neutral'}>{t.priority || 'medium'}</Badge>
        </Card>
      ))}
      <More total={list.length} shown={Math.min(limit, list.length)} onMore={more} />
    </div>
  );
}

function Expenses({ data }) {
  const ev = data.event || {};
  const expenses = arr(ev.expenses);
  const [limit, more] = useLimit([]);
  if (!expenses.length && !ev.budget) return <Empty text="No budget or expenses in this export." />;
  const total = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const budget = Number(ev.budget) || 0;
  const cats = {};
  expenses.forEach((e) => { const c = e.category || 'Uncategorized'; cats[c] = (cats[c] || 0) + (Number(e.amount) || 0); });
  const over = budget && total > budget;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
        <Stat label="Spent" value={money(total)} sub={`${expenses.length.toLocaleString()} expenses`} />
        <Stat label="Budget" value={budget ? money(budget) : '—'} />
        {budget ? <Stat label={over ? 'Over budget' : 'Remaining'} value={money(Math.abs(budget - total))} /> : null}
      </div>
      {budget ? <Card><Bar pct={(total / budget) * 100} color={over ? 'var(--pi-alert)' : 'var(--pi-accent)'} /></Card> : null}
      {Object.keys(cats).length > 0 && (
        <Card>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, marginBottom: 12 }}>By category</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => (
              <div key={c}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span>{c}</span><span style={mono}>{money(v)}</span></div>
                <Bar pct={total ? (v / total) * 100 : 0} />
              </div>
            ))}
          </div>
        </Card>
      )}
      <Card style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, minWidth: 520 }}>
          <thead>
            <tr style={{ textAlign: 'left', ...muted }}>
              {['Item', 'Category', 'Paid by', 'Date', 'Amount'].map((h) => <th key={h} style={{ padding: '12px 16px', fontWeight: 500 }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {expenses.slice(0, limit).map((e, n) => (
              <tr key={e.id || n} style={{ borderTop: '1px solid var(--pi-border)' }}>
                <td style={{ padding: '12px 16px' }}>{e.title}{e.notes && <div style={{ fontSize: 12, ...muted }}>{e.notes}</div>}</td>
                <td style={{ padding: '12px 16px' }}>{e.category || '—'}</td>
                <td style={{ padding: '12px 16px' }}>{e.paidBy || '—'}</td>
                <td style={{ padding: '12px 16px' }}>{fmtDate(e.date)}</td>
                <td style={{ padding: '12px 16px', ...mono }}>{money(e.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <More total={expenses.length} shown={Math.min(limit, expenses.length)} onMore={more} />
    </div>
  );
}

function Notes({ data }) {
  const ev = data.event || {};
  const ann = [...arr(ev.announcements)].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const notes = arr(ev.notes);
  const [aLim, moreA] = useLimit([], 50);
  const [nLim, moreN] = useLimit([], 50);
  if (!ann.length && !notes.length) return <Empty text="No notes or announcements in this export." />;
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {ann.length > 0 && (
        <section style={{ display: 'grid', gap: 10 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600 }}>Announcements</h3>
          {ann.slice(0, aLim).map((a, n) => (
            <Card key={a.id || n}>
              <div style={{ fontWeight: 600 }}>{a.title} {a.important && <Badge tone="wait">Important</Badge>}</div>
              <div style={{ marginTop: 6, whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>{a.content}</div>
              <div style={{ marginTop: 8, fontSize: 12, ...muted }}>{a.author} · {fmtDateTime(a.createdAt)}</div>
            </Card>
          ))}
          <More total={ann.length} shown={Math.min(aLim, ann.length)} onMore={moreA} />
        </section>
      )}
      {notes.length > 0 && (
        <section style={{ display: 'grid', gap: 10 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600 }}>Shared notes</h3>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
            {notes.slice(0, nLim).map((n, k) => (
              <div key={n.id || k} style={{ background: /^#[0-9a-f]{3,8}$/i.test(n.color || '') ? n.color : '#fef3c7', color: '#1c1917', borderRadius: 16, padding: 16 }}>
                <div style={{ fontWeight: 600 }}>{n.title}</div>
                <div style={{ marginTop: 6, whiteSpace: 'pre-wrap', lineHeight: 1.5, fontSize: 14 }}>{n.content}</div>
                <div style={{ marginTop: 10, fontSize: 12, opacity: 0.7 }}>{n.author} · {fmtDate(n.createdAt)}</div>
              </div>
            ))}
          </div>
          <More total={notes.length} shown={Math.min(nLim, notes.length)} onMore={moreN} />
        </section>
      )}
    </div>
  );
}

function People({ data }) {
  const ev = data.event || {};
  const participants = arr(data.participants).length ? arr(data.participants) : arr(ev.participants);
  const rsvps = arr(ev.rsvps);
  const rsvpBy = useMemo(() => Object.fromEntries(rsvps.map((r) => [r.username, r.status])), [rsvps]);
  const [limit, more] = useLimit([]);
  const rsvpOnly = useMemo(() => {
    const names = new Set(participants.map((p) => p.username));
    return rsvps.filter((r) => !names.has(r.username));
  }, [participants, rsvps]);
  const tone = { yes: 'live', maybe: 'wait', no: 'alert' };
  if (!participants.length && !rsvps.length) return <Empty text="No participants in this export." />;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {participants.slice(0, limit).map((p, n) => (
        <Card key={p._id || n} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14 }}>
          <div aria-hidden style={{ width: 36, height: 36, borderRadius: 999, background: 'var(--pi-accent-soft)', color: 'var(--pi-accent-ink)', display: 'grid', placeItems: 'center', fontWeight: 600 }}>
            {String(p.username || '?').charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600 }}>{p.username}</div>
            <div style={{ fontSize: 12, ...muted }}>Joined {fmtDate(p.joinedAt)}{p.lastSeenAt ? ` · last seen ${fmtDateTime(p.lastSeenAt)}` : ''}</div>
          </div>
          {rsvpBy[p.username] && <Badge tone={tone[rsvpBy[p.username]]}>RSVP {rsvpBy[p.username]}</Badge>}
          <Badge tone={p.role === 'organizer' ? 'blue' : 'neutral'}>{p.role || 'participant'}</Badge>
        </Card>
      ))}
      {rsvpOnly.slice(0, limit).map((r, n) => (
        <Card key={`r${n}`} style={{ display: 'flex', justifyContent: 'space-between', padding: 14 }}>
          <span style={{ fontWeight: 600 }}>{r.username}</span><Badge tone={tone[r.status]}>RSVP {r.status}</Badge>
        </Card>
      ))}
      <More total={Math.max(participants.length, rsvpOnly.length)} shown={Math.min(limit, Math.max(participants.length, rsvpOnly.length))} onMore={more} />
    </div>
  );
}

function Files({ data }) {
  const files = arr(data.files);
  const [limit, more] = useLimit([]);
  if (!files.length) return <Empty text="No files in this export." />;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ fontSize: 13, ...muted }}>The export holds links to the files, not the files themselves. Save anything you need from these links.</div>
      {files.slice(0, limit).map((f, n) => {
        const url = safeUrl(f.cloudinaryUrl) || safeUrl(f.url);
        return (
          <Card key={f._id || n} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14 }}>
            <Paperclip size={18} style={muted} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, wordBreak: 'break-word' }}>{f.originalName || f.filename}</div>
              <div style={{ fontSize: 12, ...muted }}>{fmtSize(f.size)} · {f.mimeType || 'unknown type'} · {f.uploadedBy || 'unknown'} · {fmtDateTime(f.uploadedAt)}</div>
            </div>
            {f.isDeleted && <Badge tone="alert">Deleted</Badge>}
            {url && <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--pi-accent)', fontWeight: 500, fontSize: 14 }}>Open</a>}
          </Card>
        );
      })}
      <More total={files.length} shown={Math.min(limit, files.length)} onMore={more} />
    </div>
  );
}

function Security({ data }) {
  const invites = arr(data.invites);
  const flagged = useMemo(() => invites.filter((i) => arr(i.scanAttempts).length || arr(i.securityFlags).length || i.isBlocked || i.markedAsDuplicate), [invites]);
  const [limit, more] = useLimit([], 50);
  if (!flagged.length) return <Empty text="No scan attempts, flags, or blocked guests were recorded." />;
  const sev = { low: 'neutral', medium: 'wait', high: 'alert', critical: 'alert' };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {flagged.slice(0, limit).map((i, n) => (
        <Card key={i._id || n}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontWeight: 600 }}>{i.guestName || 'Unnamed guest'}</span>
            <span style={{ ...mono, fontSize: 12, ...muted }}>{i.inviteCode}</span>
            {i.isBlocked && <Badge tone="alert">Blocked</Badge>}
            {i.markedAsDuplicate && <Badge tone="wait">Duplicate</Badge>}
            {i.trustScore != null && <Badge>Trust {i.trustScore}</Badge>}
          </div>
          {i.isBlocked && <div style={{ marginTop: 8, fontSize: 14 }}>{i.blockedReason || 'No reason recorded'}{i.blockedBy ? ` · by ${i.blockedBy}` : ''}{i.blockedAt ? ` · ${fmtDateTime(i.blockedAt)}` : ''}</div>}
          {arr(i.securityFlags).map((f, k) => (
            <div key={k} style={{ marginTop: 8, fontSize: 14 }}>
              <Badge tone={sev[f.severity] || 'neutral'}>{f.severity || 'flag'}</Badge> {f.flag}{f.notes ? ` · ${f.notes}` : ''}{f.autoResolved ? ' (auto-resolved)' : ''}
            </div>
          ))}
          {arr(i.scanAttempts).map((s, k) => (
            <div key={k} style={{ marginTop: 6, fontSize: 13, ...muted }}>
              Scan attempt {fmtDateTime(s.attemptedAt)}: {s.reason || 'no reason'}{s.attemptedBy ? ` · ${s.attemptedBy}` : ''}{s.deviceInfo ? ` · ${s.deviceInfo}` : ''}
            </div>
          ))}
        </Card>
      ))}
      <More total={flagged.length} shown={Math.min(limit, flagged.length)} onMore={more} />
    </div>
  );
}

function Raw({ data, raw }) {
  const [copied, setCopied] = useState(false);
  // For big files pretty-printing the whole object would freeze the tab, so show the start only.
  const text = raw || '';
  const small = text.length <= 400000;
  const shown = useMemo(() => {
    if (small) { try { return JSON.stringify(data, null, 2); } catch { return text; } }
    return `${text.slice(0, 20000)}\n\n… (preview only: showing the first 20,000 of ${text.length.toLocaleString()} characters. The file itself is complete.)`;
  }, [data, text, small]);
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <Button onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } }}>
          {copied ? 'Copied' : 'Copy JSON'}
        </Button>
        <Button icon={Download} onClick={() => downloadText('event-backup-copy.json', text, 'application/json')}>Save copy</Button>
      </div>
      <pre style={{ ...mono, fontSize: 12, lineHeight: 1.5, padding: 16, borderRadius: 16, background: 'var(--pi-surface-sunk)', border: '1px solid var(--pi-border)', overflow: 'auto', maxHeight: 600 }}>{shown}</pre>
    </div>
  );
}

// ─── page ───────────────────────────────────────────────────────────────────
export default function BackupViewer() {
  const [data, setData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [raw, setRaw] = useState('');
  const [tab, setTab] = useState('overview');

  const onLoad = useCallback((d, name, text) => { setData(d); setRaw(text || ''); setFileName(name); setTab('overview'); }, []);
  const close = () => { setData(null); setRaw(''); setFileName(''); };

  const tabs = useMemo(() => {
    if (!data) return [];
    const ev = data.event || {};
    const flagged = arr(data.invites).filter((i) => arr(i.scanAttempts).length || arr(i.securityFlags).length || i.isBlocked || i.markedAsDuplicate).length;
    return [
      ['overview', 'Overview', LayoutDashboard, null],
      ['guests', 'Guests', UserCheck, arr(data.invites).length],
      ['people', 'People', Users, arr(data.participants).length || arr(ev.participants).length],
      ['messages', 'Chat', MessageSquare, arr(data.messages).length],
      ['polls', 'Polls', BarChart3, arr(data.polls).length],
      ['agenda', 'Agenda', CalendarClock, arr(ev.agenda).length],
      ['tasks', 'Tasks', CheckSquare, arr(ev.tasks).length],
      ['money', 'Budget', Wallet, arr(ev.expenses).length],
      ['notes', 'Notes', StickyNote, arr(ev.notes).length + arr(ev.announcements).length],
      ['files', 'Files', Paperclip, arr(data.files).length],
      ['security', 'Security', ShieldAlert, flagged],
      ['raw', 'Raw JSON', Code2, null],
    ];
  }, [data]);

  const ev = data?.event || {};
  const title = ev.title || data?.exportInfo?.eventTitle || 'Event backup';

  return (
    <PublicLayout
      eyebrow="Data retention"
      title={data ? title : 'Open your event backup'}
      lead={data
        ? `Exported ${fmtDateTime(data.exportInfo?.exportedAt)}${data.exportInfo?.exportedBy ? ` by ${data.exportInfo.exportedBy}` : ''}${fileName ? ` · ${fileName}` : ''}`
        : 'Upload the JSON file you downloaded before your event data was deleted and read all of it here: guests, chat, polls, budget and more.'}
      actions={data ? (
        <>
          <Button icon={Printer} onClick={() => window.print()}>Print</Button>
          <Button icon={X} onClick={close}>Close file</Button>
        </>
      ) : null}
    >
      <div style={{ paddingBottom: 64 }}>
        {!data ? (
          <UploadScreen onLoad={onLoad} />
        ) : (
          <>
            <div role="tablist" aria-label="Backup sections" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 12, marginBottom: 20, borderBottom: '1px solid var(--pi-border)' }}>
              {tabs.map(([key, label, Icon, count]) => {
                const active = tab === key;
                return (
                  <button
                    key={key} type="button" role="tab" aria-selected={active} onClick={() => setTab(key)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '0 14px', borderRadius: 999, whiteSpace: 'nowrap', cursor: 'pointer',
                      fontSize: 14, fontWeight: 500, border: '1px solid transparent',
                      background: active ? 'var(--pi-action)' : 'transparent', color: active ? 'var(--pi-action-ink)' : 'var(--pi-text-muted)',
                    }}
                  >
                    <Icon size={15} />{label}{count ? <span style={{ ...mono, fontSize: 12, opacity: 0.7 }}>{count.toLocaleString()}</span> : null}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel">
              {tab === 'overview' && <Overview data={data} go={setTab} />}
              {tab === 'guests' && <Guests data={data} />}
              {tab === 'people' && <People data={data} />}
              {tab === 'messages' && <Messages data={data} />}
              {tab === 'polls' && <Polls data={data} />}
              {tab === 'agenda' && <Agenda data={data} />}
              {tab === 'tasks' && <Tasks data={data} />}
              {tab === 'money' && <Expenses data={data} />}
              {tab === 'notes' && <Notes data={data} />}
              {tab === 'files' && <Files data={data} />}
              {tab === 'security' && <Security data={data} />}
              {tab === 'raw' && <Raw data={data} raw={raw} />}
            </div>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
