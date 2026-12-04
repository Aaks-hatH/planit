/**
 * Builds the copy-paste snippets the organizer's Embed panel shows.
 * Pure functions (no React, no window) so the output is easy to test.
 *
 * Widget kinds:
 *   rsvp-button   <div data-planit="rsvp">            opens the RSVP page in a modal (or a new tab)
 *   join-button   <div data-planit="join">            opens the Event Space in a new tab / popup
 *   rsvp-form     <div data-planit="rsvp" data-view="form">   inline form
 *   event         <div data-planit="event">           event information card
 *   discover      <div data-planit="discover">        listing of events
 */

export const KINDS = [
  { id: 'rsvp-button', label: 'RSVP button',     needs: 'event', blurb: 'A button that opens your RSVP page in a pop-up on their site.' },
  { id: 'join-button', label: 'Join button',     needs: 'event', blurb: 'A button that takes guests into your Event Space.' },
  { id: 'event',       label: 'Event card',      needs: 'event', public: true, blurb: 'Everything about the event: date, place, agenda, FAQs and a button.' },
  { id: 'rsvp-form',   label: 'Inline RSVP form', needs: 'event', blurb: 'The RSVP form itself, right in the page.' },
  { id: 'discover',    label: 'Event listing',   needs: 'none',  public: true, blurb: 'A Discover-style list of events (yours, or all public ones).' },
];

const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hexNoHash = (v) => String(v || '').replace(/^#/, '');

/** attrs: [name, value, default] — omitted when empty or equal to the default, so snippets stay short. */
function attrs(list) {
  return list
    .filter(([, v, d]) => v !== undefined && v !== null && v !== '' && v !== false && String(v) !== String(d ?? ''))
    .map(([k, v]) => ` data-${k}="${esc(v === true ? 'true' : v)}"`)
    .join('');
}

function query(obj) {
  const q = Object.entries(obj)
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v === true ? 1 : v)}`)
    .join('&');
  return q ? `?${q}` : '';
}

/**
 * @param {object} a
 * @param {string} a.origin  where PlanIt is served from (window.location.origin)
 * @param {string} a.kind    one of KINDS[].id
 * @param {string} a.slug    the event's subdomain (ignored for 'discover')
 * @param {object} a.o       options chosen in the panel
 * @returns {{ script: string, iframe: string|null, link: string, previewUrl: string|null }}
 */
export function buildSnippets({ origin, kind, slug, o = {} }) {
  const loader = `<script async src="${origin}/embed.js"></script>`;
  const wrap = (type, extra, body = '') => `<div data-planit="${type}"${slug && type !== 'discover' ? ` data-event="${esc(slug)}"` : ''}${extra}>${body}</div>\n${loader}`;

  const look = [['theme', o.theme, 'auto'], ['accent', o.accent], ['bg', o.bg, 'card'], ['radius', o.radius, 16]];

  if (kind === 'rsvp-button') {
    const fallback = `<a href="${origin}/rsvp/${esc(slug)}">${esc(o.label || 'RSVP')}</a>`;   // shown until the script runs (and if it never does)
    return {
      script: wrap('rsvp', attrs([['label', o.label], ['style', o.style, 'solid'], ['size', o.size, 'md'], ['accent', o.accent], ['radius', o.radius, 10], ['mode', o.mode, 'modal'], ['block', o.block]]), fallback),
      iframe: null,
      link: `${origin}/rsvp/${slug}`,
      previewUrl: null,
    };
  }

  if (kind === 'join-button') {
    const fallback = `<a href="${origin}/e/${esc(slug)}">${esc(o.label || 'Join the event')}</a>`;
    return {
      script: wrap('join', attrs([['label', o.label], ['style', o.style, 'solid'], ['size', o.size, 'md'], ['accent', o.accent], ['radius', o.radius, 10], ['mode', o.mode, 'tab'], ['block', o.block]]), fallback),
      iframe: null,
      link: `${origin}/e/${slug}`,
      previewUrl: null,
    };
  }

  if (kind === 'rsvp-form') {
    const params = { view: 'form', theme: o.theme !== 'auto' ? o.theme : '', accent: hexNoHash(o.accent) };
    const url = `${origin}/embed/rsvp/${encodeURIComponent(slug)}${query(params)}`;
    return {
      script: wrap('rsvp', ` data-view="form"${attrs([['theme', o.theme, 'auto'], ['accent', o.accent]])}`),
      iframe: frame(url, 'RSVP form', 760),
      link: `${origin}/rsvp/${slug}`,
      previewUrl: url,
    };
  }

  if (kind === 'event') {
    const show = Array.isArray(o.show) && o.show.length ? o.show.join(',') : '';
    const url = `${origin}/embed/event/${encodeURIComponent(slug)}${query({
      theme: o.theme !== 'auto' ? o.theme : '', accent: hexNoHash(o.accent), bg: o.bg !== 'card' ? o.bg : '',
      radius: o.radius !== 16 ? o.radius : '', cta: o.cta !== 'auto' ? o.cta : '', compact: o.compact, show,
    })}`;
    return {
      script: wrap('event', attrs([...look, ['cta', o.cta, 'auto'], ['open', o.open, 'modal'], ['compact', o.compact], ['show', show], ['max-width', o.maxWidth], ['align', o.maxWidth ? 'center' : '']])),
      iframe: frame(url, 'Event details', o.compact ? 360 : 820),
      link: `${origin}/discover/${slug}`,
      previewUrl: url,
    };
  }

  // discover
  const events = (o.events || '').split(/[\s,]+/).filter(Boolean).join(',');
  const url = `${origin}/embed/discover${query({
    events, tag: o.tag, limit: o.limit !== 6 ? o.limit : '', layout: o.layout !== 'grid' ? o.layout : '',
    theme: o.theme !== 'auto' ? o.theme : '', accent: hexNoHash(o.accent), bg: o.bg !== 'card' ? o.bg : '',
    radius: o.radius !== 16 ? o.radius : '', cta: o.cta !== 'auto' ? o.cta : '',
  })}`;
  return {
    script: wrap('discover', attrs([['events', events], ['tag', o.tag], ['limit', o.limit, 6], ['layout', o.layout, 'grid'], ...look, ['cta', o.cta, 'auto'], ['open', o.open, 'modal']])),
    iframe: frame(url, 'Upcoming events', 560),
    link: `${origin}/discover`,
    previewUrl: url,
  };
}

function frame(url, title, height) {
  return `<iframe src="${esc(url)}" title="${esc(title)}" width="100%" height="${height}" style="border:0;max-width:100%" loading="lazy" sandbox="${SANDBOX}"></iframe>`;
}
