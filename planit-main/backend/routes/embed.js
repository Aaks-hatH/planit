'use strict';

/**
 * routes/embed.js — /api/embed
 * ────────────────────────────
 * Backs the website-embed feature (see docs/embedding.html).
 *
 * Public (no auth):
 *   GET /api/embed/status/:key    small live status for the RSVP / Join buttons and for the
 *                                 frontend server's frame-ancestors lookup. `key` = subdomain or id.
 *   GET /api/embed/events         event list for the listing ("discover") widget.
 *
 * Organizer only:
 *   GET   /api/embed/:eventId/settings
 *   PATCH /api/embed/:eventId/settings    { enabled, allowedOrigins }
 *
 * Nothing here returns anything the public RSVP page (/api/rsvp/:slug/page) or the public
 * landing page (/api/events/public/landing/:key) did not already return. The one new thing is
 * which sites may put an event in an iframe, and that is enforced by the browser through the
 * `frame-ancestors` header the frontend server derives from `frameAncestors` below.
 */

const express = require('express');
const router  = express.Router();

const Event          = require('../models/Event');
const Blocklist      = require('../models/Blocklist');
const RSVPSubmission = require('../models/RSVPSubmission');
const { verifyOrganizer, invalidateEventCache } = require('../middleware/auth');
const { availabilityLimiter } = require('../middleware/rateLimiter');
const { resolveJoinTarget, withJoinTarget, JOIN_TARGET_SELECT } = require('../utils/joinTarget');
const {
  sanitizeOrigins, normalizeOrigin, embedEnabled, embedAllowedFor, frameAncestorsFor, MAX_ORIGINS,
} = require('../utils/embed');

const KEY_RE  = /^[A-Za-z0-9_-]{2,100}$/;
const ID_RE   = /^[a-f0-9]{24}$/i;
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,99}$/;
const HEX_RE  = /^#[0-9a-f]{3,8}$/i;

const safeHex = (c) => (typeof c === 'string' && HEX_RE.test(c) ? c : null);

// The RSVP button state, computed exactly the way GET /api/rsvp/:slug/page decides it
// (capacity counts "yes" submissions, deadline and access mode are the organizer's RSVP settings).
function rsvpStateOf(ev, yesCount) {
  const rp  = ev.rsvpPage || {};
  const cap = rp.capacityLimit || 0;
  const waitlist     = rp.enableWaitlist !== false;
  const isFull       = cap > 0 && yesCount >= cap;
  const deadlinePast = !!(rp.deadline && new Date() > new Date(rp.deadline));
  let state = 'open';
  if (ev.status === 'cancelled' || ev.status === 'completed') state = 'ended';
  else if (!rp.enabled)                                        state = 'unavailable';
  else if (rp.accessMode === 'closed' || deadlinePast)         state = 'closed';
  else if (isFull)                                             state = waitlist ? 'waitlist' : 'full';
  return { state, waitlist, spotsLeft: cap > 0 ? Math.max(0, cap - yesCount) : null };
}

async function isBanned(slug) {
  return Blocklist.findOne({
    type: 'event', value: slug,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  }).lean();
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/embed/status/:key[?origin=https://their-site.com]
// ─────────────────────────────────────────────────────────────────────────────
async function embedStatusHandler(req, res, next) {
  try {
    const key = String(req.params.key || '');
    if (!KEY_RE.test(key)) return res.status(404).json({ error: 'Not found' });
    const isId = ID_RE.test(key);
    const slug = key.toLowerCase();

    if (!isId && await isBanned(slug)) return res.status(404).json({ error: 'Not found' });

    const ev = await Event.findOne(isId ? { _id: key } : { subdomain: slug })
      .select([
        'subdomain title date timezone location status eventType isTableServiceMode isEnterpriseMode isPasswordProtected',
        'themeColor maxParticipants participants.username embed',
        'settings.isPublic',
        'landingPage.joinMode landingPage.ctaLabel',
        'rsvpPage.enabled rsvpPage.accessMode rsvpPage.deadline rsvpPage.capacityLimit',
        'rsvpPage.enableWaitlist rsvpPage.showGuestCount rsvpPage.accentColor',
        'rsvpPageConfig.accentColor',
      ].join(' '))
      .lean();

    // Drafts and table-service venues (which take reservations, not RSVPs) are not embeddable.
    if (!ev || ev.status === 'draft' || ev.isTableServiceMode) return res.status(404).json({ error: 'Not found' });

    const rp = ev.rsvpPage || {};
    const origin = req.query.origin ? normalizeOrigin(String(req.query.origin).slice(0, 200)) : null;

    const ended    = ev.status === 'cancelled' || ev.status === 'completed';
    const rsvpOnly = ev.eventType === 'rsvpOnly';

    const yesCount = (rp.capacityLimit || 0) > 0 || rp.showGuestCount !== false
      ? await RSVPSubmission.countDocuments({
          eventId: ev._id, deletedAt: null, status: { $in: ['confirmed', 'pending'] }, response: 'yes',
        })
      : 0;
    const rsvp = rsvpStateOf(ev, yesCount);

    // ── Join (event space) button state ──────────────────────────────────────
    const participantCount = (ev.participants || []).length;
    let joinState = 'open';
    if (rsvpOnly)                       joinState = 'unavailable';   // RSVP-only events have no guest-facing space
    else if (ended)                     joinState = 'ended';
    else if (ev.maxParticipants && participantCount >= ev.maxParticipants) joinState = 'full';

    res.set('Cache-Control', 'public, max-age=15');
    res.json({
      embeddable:     embedAllowedFor(ev, origin),
      frameAncestors: frameAncestorsFor(ev),
      event: {
        id: ev._id, slug: ev.subdomain, title: ev.title, date: ev.date,
        timezone: ev.timezone || 'UTC', location: ev.isPasswordProtected ? '' : ev.location || '',
        status: ev.status, eventType: ev.eventType || 'standard',
        isPublic: ev.settings?.isPublic === true,
        accent: safeHex(ev.themeColor) || safeHex(ev.rsvpPageConfig?.accentColor) || safeHex(rp.accentColor) || '#6366f1',
      },
      rsvp: {
        state:            rsvp.state,
        requiresPassword: rp.accessMode === 'password',
        waitlist:         rsvp.waitlist,
        spotsLeft:        rsvp.spotsLeft,
        count:            rp.showGuestCount !== false ? yesCount : null,
      },
      join: {
        state: joinState,
        count: participantCount,
        max:   ev.maxParticipants || null,
      },
      joinTarget: resolveJoinTarget(ev),   // what the organizer picked for "the" public button
      ctaLabel:   ev.landingPage?.ctaLabel || '',
    });
  } catch (err) { next(err); }
}
router.get('/status/:key', availabilityLimiter, embedStatusHandler);
// Reused by the mesh-signed route (routes/mesh.js → GET /api/mesh/embed/status/:key).
router.embedStatusHandler = embedStatusHandler;

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/embed/events?events=slug-a,slug-b&tag=music&limit=6&origin=https://their-site.com
//
// Upcoming PUBLIC events for the listing widget.
//   events  curated list of slugs, returned in the order given (max 24). Without it: every
//           upcoming public event on the platform, soonest first (same as /discover).
//   tag     only events carrying this tag
//   limit   1–24, default 6
//   origin  the embedding site. Events that locked embedding to other sites are left out, so a
//           listing never advertises an event that refuses to be framed there.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/events', availabilityLimiter, async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 24);
    const origin = req.query.origin ? normalizeOrigin(String(req.query.origin).slice(0, 200)) : null;
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().slice(0, 30) : '';

    const slugs = typeof req.query.events === 'string'
      ? [...new Set(req.query.events.split(',').map((s) => s.trim().toLowerCase()).filter((s) => SLUG_RE.test(s)))].slice(0, 24)
      : [];
    if (typeof req.query.events === 'string' && req.query.events.trim() && !slugs.length) {
      return res.json({ events: [], total: 0 });
    }

    const filter = {
      'settings.isPublic': true, spamVerdict: { $ne: 'block' },
      status: 'active',
      isTableServiceMode: { $ne: true },
      'embed.enabled': { $ne: false },   // also matches older events that have no `embed` at all
      date: { $gte: new Date() },
    };
    if (slugs.length) filter.subdomain = { $in: slugs };
    if (tag) filter.tags = tag;

    // Over-fetch a little so events dropped by the origin filter don't leave the list short.
    const rows = await Event.find(filter)
      .select(`subdomain title description date timezone location participants.username maxParticipants coverImage themeColor tags status isPasswordProtected embed.allowedOrigins settings.rsvpShowCount rsvpPage.capacityLimit rsvpPage.enableWaitlist rsvpPage.deadline ${JOIN_TARGET_SELECT}`)
      .sort({ date: 1 })
      .limit(slugs.length ? slugs.length : limit * 2)
      .lean();

    let events = rows.filter((ev) => embedAllowedFor({ embed: { enabled: true, allowedOrigins: ev.embed?.allowedOrigins } }, origin));

    if (slugs.length) {
      const rank = new Map(slugs.map((s, i) => [s, i]));
      events.sort((a, b) => rank.get(a.subdomain) - rank.get(b.subdomain));
    }
    events = events.slice(0, limit);

    // One query for every event's "yes" count, so each card can say "Join waitlist" / "Event full" like the button does.
    const yes = new Map();
    if (events.length) {
      const rows2 = await RSVPSubmission.aggregate([
        { $match: { eventId: { $in: events.map((e) => e._id) }, deletedAt: null, status: { $in: ['confirmed', 'pending'] }, response: 'yes' } },
        { $group: { _id: '$eventId', n: { $sum: 1 } } },
      ]);
      rows2.forEach((r) => yes.set(String(r._id), r.n));
    }

    res.set('Cache-Control', 'public, max-age=30');
    res.json({
      events: events.map((ev) => {
        const joined = (ev.participants || []).length;
        const rsvp = rsvpStateOf(ev, yes.get(String(ev._id)) || 0);
        return {
          ...withJoinTarget(ev),
          rsvpState: rsvp.state,
          spotsLeft: rsvp.spotsLeft,
          embed: undefined,
          description: (ev.description || '').slice(0, 220),
          participants: undefined,
          participantCount: ev.settings?.rsvpShowCount === false ? null : joined,
          settings: undefined,
          themeColor: safeHex(ev.themeColor),
          ...(ev.isPasswordProtected && { description: '', location: '' }),
        };
      }),
      total: events.length,
    });
  } catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────
// Organizer settings
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:eventId/settings', verifyOrganizer, (req, res) => {
  const ev = req.event;
  res.json({
    enabled:        embedEnabled(ev),
    allowedOrigins: ev.embed?.allowedOrigins || [],
    maxOrigins:     MAX_ORIGINS,
  });
});

router.patch('/:eventId/settings', verifyOrganizer, async (req, res, next) => {
  try {
    const ev = req.event;
    const update = {};

    if (req.body.enabled !== undefined) {
      if (typeof req.body.enabled !== 'boolean') return res.status(400).json({ error: '`enabled` must be true or false.' });
      update['embed.enabled'] = req.body.enabled;
    }

    if (req.body.allowedOrigins !== undefined) {
      if (!Array.isArray(req.body.allowedOrigins) && typeof req.body.allowedOrigins !== 'string') {
        return res.status(400).json({ error: '`allowedOrigins` must be a list of site addresses.' });
      }
      const { origins, rejected, truncated } = sanitizeOrigins(req.body.allowedOrigins);
      if (rejected.length) {
        return res.status(400).json({
          error: `These don't look like site addresses: ${rejected.join(', ')}. Use something like https://example.com or https://*.example.com.`,
          rejected,
        });
      }
      if (truncated) return res.status(400).json({ error: `You can allow at most ${MAX_ORIGINS} sites.` });
      update['embed.allowedOrigins'] = origins;
    }

    if (!Object.keys(update).length) return res.status(400).json({ error: 'Nothing to update.' });

    const saved = await Event.findByIdAndUpdate(ev._id, { $set: update }, { new: true }).select('embed').lean();
    invalidateEventCache(ev._id);

    res.json({
      enabled:        embedEnabled(saved),
      allowedOrigins: saved.embed?.allowedOrigins || [],
      maxOrigins:     MAX_ORIGINS,
    });
  } catch (err) { next(err); }
});

module.exports = router;
