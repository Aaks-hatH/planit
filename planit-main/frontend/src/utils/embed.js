/**
 * frontend/src/utils/embed.js
 *
 * The embed protocol, in one place, for everything that runs INSIDE an embedded iframe.
 * (The host-page side is public/embed.js — keep PROTOCOL in sync with it.)
 *
 * URL scheme
 *   /embed/rsvp/:slug?view=page|form     RSVP page (modal) or compact inline form
 *   /embed/event/:slug                   event information card
 *   /embed/discover                      listing of public events
 *
 *   Shared query params (all optional, all validated here — never trusted raw):
 *     v        protocol version                      1
 *     id       instance id the host gave this frame  [A-Za-z0-9]{1,40}
 *     origin   the embedding site's origin           https://their-site.com
 *     loader   1 when public/embed.js is on the page (so buttons can ask it to open a modal)
 *     theme    light | dark | auto                   default auto
 *     accent   hex without '#', 3 or 6 digits       default: the event's own colour
 *     bg       card | transparent                    default card
 *     radius   0–32 (px)                             default 16
 *
 * postMessage (frame → host). Every message looks like:
 *     { source: 'planit-embed', v: 1, id, type, ...payload }
 *   ready                       the page rendered
 *   resize        {height}      content height in px (auto-height widgets only)
 *   open          {target:'rsvp'|'join', slug}   a button in a card/listing was clicked; host opens it
 *   rsvp:submitted {slug, response, status}      a guest RSVP'd. No names, emails or tokens, ever.
 *   rsvp:waitlisted {slug, response, status}
 *   close                       the page wants its modal closed
 */
import { useEffect, useRef } from 'react';

export const PROTOCOL = 1;

const ID_RE   = /^[A-Za-z0-9]{1,40}$/;
const HEX_RE  = /^([0-9a-f]{3}|[0-9a-f]{6})$/i;
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,99}$/;

export const isEmbedPath = (pathname = typeof window !== 'undefined' ? window.location.pathname : '') =>
  /^\/embed\/(rsvp|event|discover)(\/|$)/.test(pathname);

/** Origin of the embedding page as reported by the loader, or '' if absent/invalid. */
function cleanOrigin(v) {
  if (!v) return '';
  try {
    const u = new URL(v);
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.origin : '';
  } catch { return ''; }
}

const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
const int   = (v, lo, hi, dflt) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };

/** Parse and validate the query string once. Anything unrecognised falls back to its default. */
export function parseEmbedParams(search = typeof window !== 'undefined' ? window.location.search : '') {
  const q = new URLSearchParams(search);
  const accent = (q.get('accent') || '').replace(/^#/, '');
  const slugs = (q.get('events') || '').split(',').map((s) => s.trim().toLowerCase()).filter((s) => SLUG_RE.test(s)).slice(0, 24);
  return {
    id:       ID_RE.test(q.get('id') || '') ? q.get('id') : '',
    origin:   cleanOrigin(q.get('origin')),
    loader:   q.get('loader') === '1',
    theme:    oneOf(q.get('theme'), ['light', 'dark', 'auto'], 'auto'),
    accent:   HEX_RE.test(accent) ? `#${accent}` : '',
    bg:       oneOf(q.get('bg'), ['card', 'transparent'], 'card'),
    radius:   int(q.get('radius'), 0, 32, 16),
    view:     oneOf(q.get('view'), ['page', 'form'], 'page'),
    cta:      oneOf(q.get('cta'), ['auto', 'rsvp', 'join', 'none'], 'auto'),
    open:     oneOf(q.get('open'), ['modal', 'tab'], 'modal'),
    compact:  q.get('compact') === '1',
    show:     (q.get('show') || '').split(',').map((s) => s.trim()).filter(Boolean),
    events:   slugs,
    tag:      (q.get('tag') || '').slice(0, 30),
    limit:    int(q.get('limit'), 1, 24, 6),
    layout:   oneOf(q.get('layout'), ['grid', 'list'], 'grid'),
    cols:     int(q.get('cols'), 1, 4, 0),
  };
}

let _params = null;
export function embedParams() { return (_params ||= parseEmbedParams()); }

/** Send a message to the embedding page. Only non-sensitive data ever goes through here. */
export function postToHost(type, payload = {}) {
  if (typeof window === 'undefined' || window.parent === window) return;
  const { id, origin } = embedParams();
  try {
    // With a known host origin the message can only be delivered to that site. Without one (a plain
    // <iframe> snippet) '*' is used — acceptable because nothing sent here is private.
    window.parent.postMessage({ source: 'planit-embed', v: PROTOCOL, id, type, ...payload }, origin || '*');
  } catch { /* never let messaging break the page */ }
}

/**
 * Open an event's RSVP or Join page. With the loader present and open=modal, asks the host page to
 * show its modal; otherwise a normal new tab. Join always opens in its own tab (it's a full app).
 */
export function openFromEmbed(target, slug, { open = 'modal', loader = embedParams().loader } = {}) {
  if (target === 'rsvp' && loader && open === 'modal') { postToHost('open', { target, slug }); return true; }
  return false;   // caller falls through to the link's own href / target=_blank
}

export const pageUrl = {
  rsvp:  (slug) => `${window.location.origin}/rsvp/${encodeURIComponent(slug)}`,
  join:  (slug) => `${window.location.origin}/e/${encodeURIComponent(slug)}`,
  event: (slug) => `${window.location.origin}/discover/${encodeURIComponent(slug)}`,
};

/**
 * Keeps the host iframe exactly as tall as the content.
 * Measures the element's own box (never viewport units), so growing the frame can't feed back into the
 * measurement and run away. Reports on every size change, and re-reports once fonts and images settle.
 */
export function useAutoResize(enabled = true) {
  const ref = useRef(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    let last = 0, raf = 0;
    const report = () => {
      raf = 0;
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h && Math.abs(h - last) >= 1) { last = h; postToHost('resize', { height: h }); }
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(report); };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    ro?.observe(el);
    window.addEventListener('load', schedule);
    document.fonts?.ready?.then(schedule).catch(() => {});
    schedule();
    return () => { ro?.disconnect(); window.removeEventListener('load', schedule); if (raf) cancelAnimationFrame(raf); };
  }, [enabled]);
  return ref;
}

/**
 * Tell the host page a guest just RSVP'd. Safe to call from anywhere: it does nothing unless this
 * page is an /embed/* page. Payload is deliberately PII-free (no name, email, or edit token).
 */
export function reportRsvp(slug, result) {
  if (!isEmbedPath()) return;
  const waitlisted = !!result?.waitlisted;
  postToHost(waitlisted ? 'rsvp:waitlisted' : 'rsvp:submitted', {
    slug,
    response: ['yes', 'maybe', 'no'].includes(result?.response) ? result.response : null,
    status: waitlisted ? 'waitlisted' : (result?.status || 'confirmed'),
  });
}
