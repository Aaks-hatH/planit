/**
 * /embed/rsvp/:slug
 *   ?view=page (default)  the full guest RSVP page, for the host's modal (fixed-height frame, scrolls inside)
 *   ?view=form            a compact inline form that sizes itself to its content
 */
import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { rsvpAPI } from '../../services/api';
import RsvpFormBlock from '../../components/rsvpBlocks/RsvpFormBlock';
import { FONTS, getBgStyle } from '../../components/rsvpBlocks/theme';
import EmbedFrame from '../../components/embed/EmbedFrame';
import { Calendar, MapPin, fmtDay, fmtTime, Skeleton } from '../../components/embed/EmbedParts';
import { embedParams, reportRsvp, pageUrl } from '../../utils/embed';

const RSVPPage = lazy(() => import('../RSVPPage'));

function Msg({ title, text, accent }) {
  return (
    <EmbedFrame accent={accent}>
      <div className="pe-card"><div className="pe-msg"><h2>{title}</h2><p>{text}</p></div></div>
    </EmbedFrame>
  );
}

function PasswordGate({ eventId, accent, onUnlocked }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await rsvpAPI.verifyPassword(eventId, pw); onUnlocked(pw); }
    catch { setErr('That password is not correct.'); }
    finally { setBusy(false); }
  };
  return (
    <div className="pe-msg">
      <Lock size={22} aria-hidden="true" style={{ color: accent }} />
      <h2>This RSVP is password protected</h2>
      <form onSubmit={submit} style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 280 }}>
        <input
          type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Event password" aria-label="Event password"
          style={{ padding: '11px 14px', borderRadius: 10, border: '1px solid var(--pe-border)', background: 'var(--pe-surface)', color: 'var(--pe-text)', font: 'inherit' }}
        />
        {err && <p role="alert" style={{ color: '#ef4444' }}>{err}</p>}
        <button className="pe-btn" type="submit" disabled={busy || !pw}>Continue</button>
      </form>
    </div>
  );
}

function InlineForm() {
  const { slug } = useParams();
  const p = embedParams();
  const [st, setSt] = useState({ phase: 'loading' });
  const [pw, setPw] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    let alive = true;
    rsvpAPI.getPage(slug).then((res) => {
      if (!alive) return;
      const d = res.data;
      if (d.requiresPassword) {
        try { const c = sessionStorage.getItem(`rsvp_pw_${d.eventId}`); if (c) setPw(c); } catch { /* storage blocked */ }
      }
      setSt({ phase: 'ready', data: d });
      rsvpAPI.trackView(slug).catch(() => {});
    }).catch((err) => alive && setSt({ phase: err.response?.status === 404 ? 'missing' : 'error' }));
    return () => { alive = false; };
  }, [slug]);

  if (st.phase === 'loading') {
    return <EmbedFrame ready={false}><div className="pe-form-wrap" style={{ padding: 22, display: 'grid', gap: 12 }}><Skeleton h={20} w="60%" /><Skeleton h={48} /><Skeleton h={48} /></div></EmbedFrame>;
  }
  if (st.phase === 'missing') return <Msg title="Event not found" text="This RSVP link doesn't match an event on PlanIt." />;
  if (st.phase === 'error')   return <Msg title="Couldn't load the RSVP form" text="Please try again in a moment." />;

  const d = st.data;
  const rp = d.rsvpPage || {};
  const accent = p.accent || d.rsvpPageConfig?.accentColor || rp.accentColor || '#6366f1';
  // The host's theme wins when it asked for light/dark; otherwise the organizer's own background choice.
  const bgKey = p.theme === 'auto' ? (rp.backgroundStyle || 'dark') : p.theme;
  const isLight = bgKey === 'light';
  const fonts = FONTS[rp.fontStyle] || FONTS.modern;
  const tz = d.timezone;

  const closed = !rp.enabled || rp.accessMode === 'closed';
  const needsPw = rp.accessMode === 'password' && !pw;

  const onSubmitted = (result) => { setDone(result); reportRsvp(slug, result); };

  return (
    <EmbedFrame accent={accent} themeOverride={isLight ? 'light' : 'dark'}>
      <div className="pe-form-wrap" style={getBgStyle(bgKey, accent)}>
        <div className="pe-form-head">
          <h2 className={`pe-title ${fonts.heading}`} style={{ fontSize: 22 }}>{d.title}</h2>
          {(d.date || d.location) && (
            <ul className="pe-meta" style={{ marginTop: 8 }}>
              {d.date && <li><Calendar aria-hidden="true" /><span>{fmtDay(d.date, tz)} · {fmtTime(d.date, tz)}</span></li>}
              {d.location && <li><MapPin aria-hidden="true" /><span>{d.location}</span></li>}
            </ul>
          )}
        </div>

        {closed ? (
          <div className="pe-msg"><h2>RSVPs are closed</h2><p>This event is no longer accepting RSVPs.</p></div>
        ) : needsPw ? (
          <PasswordGate eventId={d.eventId} accent={accent} onUnlocked={(v) => { try { sessionStorage.setItem(`rsvp_pw_${d.eventId}`, v); } catch { /* ignore */ } setPw(v); }} />
        ) : done ? (
          <div className="pe-done" role="status">
            <div className="pe-tick"><Check aria-hidden="true" /></div>
            <h2>{done.waitlisted ? 'Added to the waitlist' : done.status === 'pending' ? 'Request submitted' : "You're on the list"}</h2>
            <p>{done.message}</p>
            {done.editToken && (
              <a className="pe-btn pe-btn--ghost pe-btn--sm" href={`${window.location.origin}/rsvp/manage/${encodeURIComponent(done.editToken)}`} target="_blank" rel="noopener noreferrer">Manage my RSVP</a>
            )}
            {done.ticket?.path && (
              <a className="pe-btn pe-btn--sm" href={`${window.location.origin}${done.ticket.path}`} target="_blank" rel="noopener noreferrer">View my ticket</a>
            )}
          </div>
        ) : (
          <RsvpFormBlock pageData={d} slug={slug} unlockedPw={pw} accent={accent} fonts={fonts} isLight={isLight} spacing="compact" align="left" onSubmitted={onSubmitted} />
        )}

        {!rp.hideBranding && (
          <div className="pe-foot" style={{ padding: '0 18px 12px' }}>
            <a href={pageUrl.rsvp(slug)} target="_blank" rel="noopener noreferrer" style={{ opacity: 0.6 }}>Powered by PlanIt</a>
          </div>
        )}
      </div>
    </EmbedFrame>
  );
}

export default function EmbedRsvp() {
  const p = embedParams();
  if (p.view === 'form') return <InlineForm />;
  // Modal: the normal RSVP page, untouched. It scrolls inside the host's fixed-size frame.
  return <Suspense fallback={null}><RSVPPage /></Suspense>;
}
