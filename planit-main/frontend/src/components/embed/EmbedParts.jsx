/**
 * Small pieces shared by the embedded event card and listing.
 */
import { useEffect, useState } from 'react';
import {
  ArrowRight, Calendar, Clock, MapPin, Users, Timer, ExternalLink,
  Star, Ticket, Gift, Car, Utensils, Heart, Shirt, Accessibility, Wifi, Music, Camera, Sparkles,
} from 'lucide-react';
import { embedParams, openFromEmbed, pageUrl } from '../../utils/embed';

export const ICONS = {
  star: Star, clock: Clock, map: MapPin, ticket: Ticket, gift: Gift, car: Car, utensils: Utensils,
  heart: Heart, shirt: Shirt, accessibility: Accessibility, wifi: Wifi, music: Music, camera: Camera,
  users: Users, sparkles: Sparkles,
};
export { ArrowRight, Calendar, Clock, MapPin, Users, Timer, ExternalLink };

/* ── dates (always in the event's own timezone) ─────────────────────────────── */
function fmt(date, tz, opts) {
  try { return new Intl.DateTimeFormat(undefined, { ...opts, timeZone: tz || undefined }).format(new Date(date)); }
  catch { return new Intl.DateTimeFormat(undefined, opts).format(new Date(date)); }
}
export const fmtDay   = (d, tz) => fmt(d, tz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtTime  = (d, tz) => fmt(d, tz, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
export const fmtShort = (d, tz) => fmt(d, tz, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtChip  = (d, tz) => fmt(d, tz, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function useCountdown(date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!date) return undefined;
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, [date]);
  if (!date) return null;
  const diff = new Date(date).getTime() - now;
  if (diff <= 0) return null;
  const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000), m = Math.floor((diff % 3600000) / 60000);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
}

/* ── the one primary button ─────────────────────────────────────────────────── */
const LABELS = {
  rsvp: { open: 'RSVP', waitlist: 'Join waitlist', full: 'Event full', closed: 'RSVPs closed', ended: 'Event ended', unavailable: 'RSVP unavailable' },
  join: { open: 'Join the event', full: 'Event full', ended: 'Event ended', unavailable: 'Not available' },
};

/**
 * Decides which button to show and in what state.
 *   cta        'auto' → whatever the organizer picked for the public button · 'rsvp' · 'join' · 'none'
 *   joinTarget 'rsvp' | 'space' | 'closed' (from the API)
 *   status     { rsvp: { state }, join: { state } } — optional; when missing the button is assumed open
 */
export function resolveCta({ cta, joinTarget, status, customLabel }) {
  if (cta === 'none') return null;
  if (cta === 'auto' && joinTarget === 'closed') return { kind: 'rsvp', disabled: true, label: LABELS.rsvp.closed };
  const kind = cta === 'auto' ? (joinTarget === 'space' ? 'join' : 'rsvp') : cta;
  const state = (kind === 'rsvp' ? status?.rsvp?.state : status?.join?.state) || 'open';
  const open = state === 'open' || state === 'waitlist';
  const L = LABELS[kind];
  return {
    kind,
    disabled: !open,
    label: open ? (state === 'waitlist' ? L.waitlist : (customLabel || L.open)) : (L[state] || 'Unavailable'),
  };
}

export function Cta({ info, slug, size }) {
  const p = embedParams();
  if (!info) return null;
  const cls = `pe-btn${size === 'sm' ? ' pe-btn--sm' : ''}`;
  if (info.disabled) return <span className={cls} aria-disabled="true" role="link">{info.label}</span>;
  const href = info.kind === 'join' ? pageUrl.join(slug) : pageUrl.rsvp(slug);
  return (
    <a
      className={cls}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => { if (info.kind === 'rsvp' && openFromEmbed('rsvp', slug, { open: p.open, loader: p.loader })) e.preventDefault(); }}
    >
      {info.label}<ArrowRight aria-hidden="true" />
    </a>
  );
}

export const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? u : null);

export function Skeleton({ h = 16, w = '100%', style }) {
  return <div className="pe-skel" style={{ height: h, width: w, ...style }} />;
}
