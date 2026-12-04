/**
 * /embed/discover — a listing of public events, like the Discover page, as a widget.
 *
 * Params (see utils/embed.js):
 *   events=slug-a,slug-b   curated list, shown in that order (omit for all upcoming public events)
 *   tag=music              only events with this tag
 *   limit=6                1–24
 *   layout=grid|list · cols=1–4 · cta=auto|rsvp|join|none · open=modal|tab
 *
 * Only public, upcoming events whose organizer allows embedding on the host site are returned.
 */
import { useCallback, useEffect, useState } from 'react';
import { embedAPI } from '../../services/api';
import EmbedFrame from '../../components/embed/EmbedFrame';
import {
  Cta, resolveCta, Calendar, MapPin, Users, fmtChip, Skeleton,
} from '../../components/embed/EmbedParts';
import { embedParams, pageUrl } from '../../utils/embed';
import { readableOn, textOnLight } from '../../utils/color';

function Item({ ev, p }) {
  const slug = ev.subdomain || ev._id;
  const own = !p.accent && ev.themeColor ? ev.themeColor : null;       // the host's accent wins; otherwise each card wears its event's colour
  const style = own ? { '--pe-accent': own, '--pe-on-accent': readableOn(own), '--pe-accent-text': textOnLight(own) || own } : undefined;
  const cta = resolveCta({
    cta: p.cta, joinTarget: ev.joinTarget,
    status: { rsvp: { state: ev.rsvpState || 'open' }, join: { state: 'open' } },
  });
  const spotsLeft = ev.spotsLeft;

  return (
    <li className="pe-item" style={style}>
      {ev.coverImage
        ? <div className="pe-cover"><img src={ev.coverImage} alt="" loading="lazy" /></div>
        : <div className="pe-cover pe-cover--blank" style={{ width: undefined }} />}
      <div className="pe-item-body">
        <span className="pe-date-chip">{fmtChip(ev.date, ev.timezone)}</span>
        <h3><a href={pageUrl.event(slug)} target="_blank" rel="noopener noreferrer">{ev.title}</a></h3>
        {ev.description && <p>{ev.description}</p>}
        <ul className="pe-meta">
          {ev.location && <li><MapPin aria-hidden="true" /><span>{ev.location}</span></li>}
          {spotsLeft != null && (
            <li><Users aria-hidden="true" /><span>{spotsLeft === 0 ? 'No spots left' : `${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} left`}</span></li>
          )}
          {spotsLeft == null && ev.participantCount > 0 && (
            <li><Users aria-hidden="true" /><span>{ev.participantCount} going</span></li>
          )}
        </ul>
        <div className="pe-actions">
          <Cta info={cta} slug={slug} size="sm" />
          <a className="pe-btn pe-btn--ghost pe-btn--sm" href={pageUrl.event(slug)} target="_blank" rel="noopener noreferrer">Details</a>
        </div>
      </div>
    </li>
  );
}

function Loading({ n, layout, cols }) {
  return (
    <EmbedFrame ready={false}>
      <ul className={layout === 'list' ? 'pe-list' : 'pe-grid'} data-cols={cols || undefined} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {Array.from({ length: Math.min(n, 3) }).map((_, i) => (
          <li key={i} className="pe-item"><Skeleton h={110} style={{ borderRadius: 0 }} /><div className="pe-item-body"><Skeleton h={14} w={90} /><Skeleton h={20} w="80%" /><Skeleton h={14} w="60%" /></div></li>
        ))}
      </ul>
    </EmbedFrame>
  );
}

export default function EmbedDiscover() {
  const p = embedParams();
  const [st, setSt] = useState({ phase: 'loading' });

  const load = useCallback(() => {
    setSt({ phase: 'loading' });
    const params = { limit: p.limit };
    if (p.events.length) params.events = p.events.join(',');
    if (p.tag) params.tag = p.tag;
    if (p.origin) params.origin = p.origin;
    embedAPI.getEvents(params)
      .then((r) => setSt({ phase: 'ready', events: r.data.events || [] }))
      .catch(() => setSt({ phase: 'error' }));
  }, [p.events, p.tag, p.limit, p.origin]);

  useEffect(() => { load(); }, [load]);

  if (st.phase === 'loading') return <Loading n={p.limit} layout={p.layout} cols={p.cols} />;

  if (st.phase === 'error') {
    return (
      <EmbedFrame>
        <div className="pe-empty">
          <strong>Couldn't load events</strong>
          <button type="button" className="pe-btn pe-btn--sm" onClick={load} style={{ marginTop: 10 }}>Try again</button>
        </div>
      </EmbedFrame>
    );
  }

  if (!st.events.length) {
    return (
      <EmbedFrame>
        <div className="pe-empty">
          <Calendar size={22} aria-hidden="true" style={{ marginBottom: 6 }} />
          <strong>No upcoming events right now</strong>
          Check back soon.
        </div>
      </EmbedFrame>
    );
  }

  return (
    <EmbedFrame>
      <ul className={p.layout === 'list' ? 'pe-list' : 'pe-grid'} data-cols={p.cols || undefined} style={{ listStyle: 'none', margin: 0, padding: 0 }} aria-label="Upcoming events">
        {st.events.map((ev) => <Item key={ev._id} ev={ev} p={p} />)}
      </ul>
      <div className="pe-foot" style={{ marginTop: 10 }}><a href={`${window.location.origin}/discover`} target="_blank" rel="noopener noreferrer">Powered by PlanIt</a></div>
    </EmbedFrame>
  );
}
