/**
 * /embed/event/:slug — the event information card.
 *
 * Everything a guest would read on the public landing page (/discover/:slug): cover, when, where,
 * description, highlights, agenda, FAQs, host, links, live spots left, and one primary button.
 * Built from the same public endpoints as that page; the RSVP/Join state comes from /api/embed/status.
 *
 * Params (see utils/embed.js): cta=auto|rsvp|join|none · open=modal|tab · compact=1 ·
 *   show=cover,tags,title,tagline,date,location,countdown,spots,description,highlights,sections,agenda,faq,host,links
 */
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { discoverAPI, embedAPI } from '../../services/api';
import EmbedFrame from '../../components/embed/EmbedFrame';
import {
  Cta, resolveCta, ICONS, Calendar, Clock, MapPin, Users, Timer, ExternalLink,
  fmtDay, fmtTime, useCountdown, safeUrl, Skeleton,
} from '../../components/embed/EmbedParts';
import { embedParams, pageUrl } from '../../utils/embed';

const ALL = ['cover', 'tags', 'title', 'tagline', 'date', 'location', 'countdown', 'spots', 'description', 'highlights', 'sections', 'agenda', 'faq', 'host', 'links'];
const COMPACT = ['title', 'tagline', 'date', 'location', 'countdown', 'spots'];

function Message({ title, text }) {
  return (
    <EmbedFrame>
      <div className="pe-card"><div className="pe-msg"><h2>{title}</h2><p>{text}</p></div></div>
    </EmbedFrame>
  );
}

function Loading() {
  return (
    <EmbedFrame ready={false}>
      <div className="pe-card">
        <Skeleton h={150} style={{ borderRadius: 0 }} />
        <div className="pe-body"><Skeleton h={24} w="70%" /><Skeleton h={14} w="45%" /><Skeleton h={14} w="55%" /><Skeleton h={44} w={150} /></div>
      </div>
    </EmbedFrame>
  );
}

export default function EmbedEvent() {
  const { slug } = useParams();
  const p = embedParams();
  const [st, setSt] = useState({ phase: 'loading' });

  useEffect(() => {
    let alive = true;
    setSt({ phase: 'loading' });
    Promise.allSettled([discoverAPI.getLanding(slug), embedAPI.getStatus(slug)]).then(([landing, status]) => {
      if (!alive) return;
      const s = status.status === 'fulfilled' ? status.value.data : null;
      if (landing.status === 'fulfilled') return setSt({ phase: 'ready', ev: landing.value.data.event, status: s });
      // The event exists but isn't public → the card can't show it, the buttons still work.
      if (s) return setSt({ phase: 'private', status: s });
      setSt({ phase: landing.reason?.response?.status === 404 ? 'missing' : 'error' });
    });
    return () => { alive = false; };
  }, [slug]);

  const shown = useMemo(() => {
    const list = p.show.length ? p.show : (p.compact ? COMPACT : ALL);
    return new Set(list.filter((k) => ALL.includes(k)));
  }, [p.show, p.compact]);

  const ev = st.ev;
  const countdown = useCountdown(ev?.date);

  if (st.phase === 'loading') return <Loading />;
  if (st.phase === 'missing') return <Message title="Event not found" text="This event link doesn't match an event on PlanIt." />;
  if (st.phase === 'error') return <Message title="Couldn't load this event" text="Please try again in a moment." />;
  if (st.phase === 'private') {
    return <Message title={st.status.event?.title || 'Event'} text="The organizer hasn't made this event public, so its details card isn't available. Use the RSVP or Join button instead." />;
  }

  const lp = ev.landing || {};
  const key = ev.subdomain || slug;   // canonical id for links and the loader
  const status = st.status;
  const has = (k) => shown.has(k);
  const cta = resolveCta({ cta: p.cta, joinTarget: ev.joinTarget, status, customLabel: lp.ctaLabel });

  // Spots: RSVP capacity when the button is RSVP, event-space capacity when it's Join.
  const spots = (() => {
    if (!status) return null;
    if (cta?.kind === 'join') {
      const { count, max } = status.join || {};
      return max ? { count, total: max, left: Math.max(0, max - count) } : (count ? { count } : null);
    }
    const { count, spotsLeft } = status.rsvp || {};
    if (spotsLeft != null && count != null) return { count, total: count + spotsLeft, left: spotsLeft };
    if (count) return { count };
    return null;
  })();

  const cover = ev.coverImage || ev.coverImageMobile;
  const tz = ev.timezone;
  const showCover = has('cover') && !p.compact;
  const hasMeta = (has('date') && ev.date) || (has('location') && ev.location);

  return (
    <EmbedFrame accent={ev.themeColor}>
      <article className={`pe-card${p.compact ? ' pe-compact' : ''}`} aria-label={ev.title}>
        {showCover && (cover
          ? (
            <div className="pe-cover">
              <picture>
                {ev.coverImageMobile && <source media="(max-width: 480px)" srcSet={ev.coverImageMobile} />}
                <img src={cover} alt="" loading="lazy" />
              </picture>
            </div>
          )
          : <div className="pe-cover pe-cover--blank" />)}

        <div className="pe-body">
          {has('tags') && ev.tags?.length > 0 && (
            <div className="pe-tags">{ev.tags.slice(0, 5).map((t) => <span key={t} className="pe-tag">{t}</span>)}</div>
          )}
          {has('title') && <h2 className="pe-title">{ev.title}</h2>}
          {has('tagline') && lp.tagline && <p className="pe-tagline">{lp.tagline}</p>}

          {(hasMeta || (has('countdown') && countdown)) && (
            <ul className="pe-meta">
              {has('date') && ev.date && (
                <li><Calendar aria-hidden="true" /><span>{fmtDay(ev.date, tz)}<span className="pe-sub">{fmtTime(ev.date, tz)}</span></span></li>
              )}
              {has('location') && ev.location && (
                <li><MapPin aria-hidden="true" /><span>{ev.location}</span></li>
              )}
              {has('countdown') && countdown && (
                <li><Timer aria-hidden="true" /><span className="pe-countdown">Starts in {countdown}</span></li>
              )}
            </ul>
          )}

          {has('spots') && spots && (
            <div className="pe-spots">
              <div className="pe-spots-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Users size={14} aria-hidden="true" />{spots.count} going</span>
                {spots.total ? <span>{spots.left === 0 ? 'No spots left' : `${spots.left} spot${spots.left === 1 ? '' : 's'} left`}</span> : null}
              </div>
              {spots.total ? (
                <div className="pe-bar" role="progressbar" aria-valuemin={0} aria-valuemax={spots.total} aria-valuenow={spots.count} aria-label="Spots taken">
                  <i className={spots.count / spots.total >= 1 ? 'full' : spots.count / spots.total >= 0.85 ? 'warn' : ''} style={{ width: `${Math.min(100, Math.round((spots.count / spots.total) * 100))}%` }} />
                </div>
              ) : null}
            </div>
          )}

          {has('description') && ev.description && <p className="pe-desc">{ev.description}</p>}

          {has('highlights') && lp.highlights?.length > 0 && (
            <div className="pe-hl">
              {lp.highlights.map((h, i) => {
                const Icon = ICONS[h.icon] || ICONS.star;
                return <div key={i}><Icon aria-hidden="true" /><div><strong>{h.title}</strong>{h.text && <span>{h.text}</span>}</div></div>;
              })}
            </div>
          )}

          {has('sections') && lp.sections?.map((s, i) => (
            <section key={i}><h3 className="pe-h">{s.title}</h3><p className="pe-desc">{s.body}</p></section>
          ))}

          {has('agenda') && ev.agenda?.length > 0 && (
            <section>
              <h3 className="pe-h">Agenda</h3>
              <ol className="pe-agenda">
                {ev.agenda.map((a) => (
                  <li key={a.id || a.title}>
                    <time>{a.time || ''}</time>
                    <div><b>{a.title}</b>{a.description && <span>{a.description}</span>}</div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {has('faq') && lp.faqs?.length > 0 && (
            <section className="pe-faq">
              <h3 className="pe-h">Questions</h3>
              {lp.faqs.map((f, i) => <details key={i}><summary>{f.q}</summary><p>{f.a}</p></details>)}
            </section>
          )}

          {has('host') && (lp.hostBio || lp.contactEmail || ev.organizerName) && (
            <section className="pe-host">
              <h3 className="pe-h">Hosted by {ev.organizerName || 'the organizer'}</h3>
              {lp.hostBio && <p>{lp.hostBio}</p>}
              {lp.contactEmail && <p><a href={`mailto:${lp.contactEmail}`}>{lp.contactEmail}</a></p>}
            </section>
          )}

          {has('links') && lp.links?.some((l) => safeUrl(l.url)) && (
            <div className="pe-links">
              {lp.links.filter((l) => safeUrl(l.url)).map((l, i) => (
                <a key={i} className="pe-link" href={l.url} target="_blank" rel="noopener noreferrer nofollow">{l.label}<ExternalLink aria-hidden="true" /></a>
              ))}
            </div>
          )}

          {(cta || !p.compact) && (
            <div className="pe-actions">
              <Cta info={cta} slug={key} />
              {!p.compact && (
                <a className="pe-btn pe-btn--ghost" href={pageUrl.event(key)} target="_blank" rel="noopener noreferrer">Full details</a>
              )}
            </div>
          )}

          {!ev.hideBranding && (
            <div className="pe-foot"><a href={window.location.origin} target="_blank" rel="noopener noreferrer">Powered by PlanIt</a></div>
          )}
        </div>
      </article>
    </EmbedFrame>
  );
}
