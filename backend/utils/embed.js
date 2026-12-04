'use strict';

/**
 * utils/embed.js
 * ──────────────
 * Shared rules for website embeds (RSVP button, join button, event card,
 * listing widget). Used by routes/embed.js, and mirrored by the frontend
 * server (frontend/server.js) when it builds the Content-Security-Policy
 * `frame-ancestors` header for /embed/* pages.
 *
 * An event's embed settings are:
 *   embed.enabled         false → nobody may frame this event's embeds
 *   embed.allowedOrigins  []    → any site may frame them
 *                         [...] → only these sites may
 *
 * Origins are stored normalised so they can be dropped straight into a CSP
 * header: "https://example.com", "https://example.com:8443" or
 * "https://*.example.com" (any subdomain, not the apex).
 */

const MAX_ORIGINS = 20;

// What a stored/normalised origin must look like. This is also what keeps the
// value safe to put in a response header (no spaces, ';' or ',').
const ORIGIN_RE = /^https?:\/\/(\*\.)?[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/;

/**
 * Turns whatever an organizer typed into a normalised origin, or null.
 *   "Example.com"                 → "https://example.com"
 *   "https://example.com/events"  → "https://example.com"   (path ignored)
 *   "*.example.com"               → "https://*.example.com"
 *   "http://localhost:3000"       → "http://localhost:3000"
 */
function normalizeOrigin(input) {
  if (typeof input !== 'string') return null;
  let s = input.trim().toLowerCase();
  if (!s || s.length > 200) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(s)) s = `https://${s}`;

  let wildcard = false;
  const wc = s.match(/^(https?):\/\/\*\.(.+)$/);
  if (wc) { wildcard = true; s = `${wc[1]}://${wc[2]}`; }

  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (u.username || u.password) return null;

  const host = u.hostname;
  // Wildcards need a real domain behind them: "*.com" or "*.localhost" are refused.
  if (wildcard && host.split('.').length < 2) return null;
  if (!wildcard && !host.includes('.') && host !== 'localhost') return null;

  const out = `${u.protocol}//${wildcard ? '*.' : ''}${u.host}`;
  return ORIGIN_RE.test(out) ? out : null;
}

/** Cleans an organizer-supplied list: normalises, de-duplicates, caps. Returns { origins, rejected }. */
function sanitizeOrigins(list) {
  const arr = Array.isArray(list) ? list : (typeof list === 'string' ? list.split(/[\s,]+/) : []);
  const origins = [];
  const rejected = [];
  for (const raw of arr) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const o = normalizeOrigin(raw);
    if (!o) { rejected.push(String(raw).slice(0, 80)); continue; }
    if (!origins.includes(o)) origins.push(o);
  }
  return { origins: origins.slice(0, MAX_ORIGINS), rejected, truncated: origins.length > MAX_ORIGINS };
}

/** Does `origin` (e.g. "https://blog.example.com") match one allow-list entry? */
function originMatches(entry, origin) {
  if (!entry || !origin) return false;
  if (entry === origin) return true;
  const m = entry.match(/^(https?:\/\/)\*\.(.+)$/);
  if (!m) return false;
  // "https://*.example.com" matches "https://a.example.com" and "https://a.b.example.com", never the apex.
  return origin.startsWith(m[1]) && origin.endsWith(`.${m[2]}`) && origin.length > m[1].length + m[2].length + 1;
}

const embedEnabled = (ev) => ev?.embed?.enabled !== false;

/**
 * Is a page on `origin` allowed to embed this event?
 * With no `origin` we can only answer "is embedding switched on at all".
 */
function embedAllowedFor(ev, origin) {
  if (!embedEnabled(ev)) return false;
  const list = ev?.embed?.allowedOrigins || [];
  if (!list.length || !origin) return true;
  const o = normalizeOrigin(origin);
  return !!o && list.some((entry) => originMatches(entry, o));
}

/**
 * CSP `frame-ancestors` sources for this event's /embed/* pages.
 * 'self' is always present so the organizer's own live preview keeps working.
 */
function frameAncestorsFor(ev) {
  if (!embedEnabled(ev)) return ["'self'"];
  const list = ev?.embed?.allowedOrigins || [];
  return list.length ? ["'self'", ...list] : ['*'];
}

module.exports = {
  MAX_ORIGINS, normalizeOrigin, sanitizeOrigins, originMatches,
  embedEnabled, embedAllowedFor, frameAncestorsFor,
};
