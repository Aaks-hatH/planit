'use strict';
// "Allow" links: an admin lets someone create the exact event that botGuard blocked.
// The link's token is random, only its hash is stored, it works once and lasts 7 days.
// It lives on the blocked BotSignal record, and the event is built from that record alone.
const crypto = require('crypto');
const { Signal } = require('./botRisk');

const LIFETIME = 7 * 86400000;
const RECORD_TTL = 30 * 86400000; // must match the TTL on BotSignal.at
const CLAIM_LEASE = 2 * 60000;    // a claim left behind by a crash frees itself
const GONE = 'This link has expired or was replaced. Email planit.userhelp@gmail.com for a new one.';
const USED = 'This link has already been used to create the event.';

class AllowError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const yes = v => v === true || v === 'true';

// What botGuard keeps from a blocked creation. A fixed list, so passwords can never get in.
function draftFrom(req) {
  const b = req.body || {};
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  // The white-label site it came from, if the browser's origin agrees. Checked again when used.
  let wlDomain = '';
  const claimed = str(req.get('x-wl-domain'), 253).toLowerCase().trim();
  try { if (claimed && new URL(req.get('origin')).hostname === claimed) wlDomain = claimed; } catch { /* no origin */ }
  return {
    date: str(b.date, 40), timezone: str(b.timezone, 64), location: str(b.location, 600), subdomain: str(b.subdomain, 60),
    eventType: b.eventType === 'rsvpOnly' ? 'rsvpOnly' : 'standard',
    isEnterpriseMode: yes(b.isEnterpriseMode), isTableServiceMode: yes(b.isTableServiceMode),
    ...(Number.isInteger(b.maxParticipants) && b.maxParticipants > 0 ? { maxParticipants: b.maxParticipants } : {}),
    wlDomain,
  };
}

// The creation request, rebuilt from the saved record.
function detailsOf(s) {
  const d = s.draft || {};
  return {
    title: s.title || '', description: s.text || '', organizerName: s.name || '', organizerEmail: s.email || '',
    subdomain: d.subdomain, date: d.date || undefined, timezone: d.timezone || undefined, location: d.location || '',
    eventType: d.eventType, isEnterpriseMode: !!d.isEnterpriseMode, isTableServiceMode: !!d.isTableServiceMode,
    maxParticipants: d.maxParticipants,
  };
}

// Reasons a link could never succeed, whatever passwords are typed.
async function unavailable(details) {
  if (details.date && new Date(details.date) <= new Date()) return 'The event date has already passed.';
  const subdomain = String(details.subdomain || '').trim().toLowerCase();
  if (subdomain && await require('../models/Event').exists({ subdomain })) return `The link /e/${subdomain} is already taken.`;
  return null;
}

const isBlockedCreation = s => s.kind === 'event' && s.action === 'block' && !s.eventId && s.source !== 'scan';
function cannotAllow(s) {
  if (!isBlockedCreation(s)) return 'Only blocked event creations can be allowed.';
  if (s.allowUsedAt) return 'Already used: the event was created from an Allow link.';
  if (!s.draft) return 'Blocked before PlanIt saved the date, address and event type, so it can’t be recreated. If they submit it again and it’s blocked, allow that new record.';
  if (s.verdict && s.verdict !== 'real') return `You marked this as ${s.verdict}. Mark it as a real person first.`;
  return null;
}
const forAdmin = s => (isBlockedCreation(s) ? { ...s, allow: { why: cannotAllow(s) } } : s);

// Makes a new link and drops any earlier one for this record.
async function issue(id) {
  const s = await Signal.findById(id).lean(); // lean: no schema default may invent an "at"
  if (!s) throw new AllowError(404, 'Not found');
  const why = cannotAllow(s) || await unavailable(detailsOf(s));
  if (why) throw new AllowError(409, why);

  const token = crypto.randomBytes(16).toString('base64url');
  const expiresAt = new Date(Date.now() + LIFETIME);
  const set = { allowHash: sha256(token), allowExpires: expiresAt };
  // Keep the record at least as long as its link. Records marked real have no "at" and never expire.
  if (s.at && s.at.getTime() + RECORD_TTL < expiresAt.getTime()) {
    set.blockedAt = s.blockedAt || s.at;
    set.at = new Date(expiresAt.getTime() - RECORD_TTL);
  }
  await Signal.updateOne({ _id: s._id, allowUsedAt: null }, { $set: set, $unset: { allowClaim: 1, allowClaimAt: 1 } });

  const base = (process.env.FRONTEND_URL || '').split(',')[0].trim().replace(/\/$/, '');
  return { url: `${base}/allow-event#${token}`, expiresAt };
}

const revoke = id => Signal.updateOne({ _id: id, allowUsedAt: null }, { $unset: { allowHash: 1, allowExpires: 1 } });

// The record behind a token, without using it up.
async function find(token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(token)) throw new AllowError(410, GONE);
  const s = await Signal.findOne({ allowHash: sha256(token), allowExpires: { $gt: new Date() } }).lean();
  if (!s) throw new AllowError(410, GONE);
  if (s.allowUsedAt) throw new AllowError(410, USED);
  return s;
}

// Atomic: of two requests with the same token, only one gets a claim.
async function claim(token) {
  const mine = crypto.randomBytes(8).toString('hex');
  const s = await Signal.findOneAndUpdate({
    allowHash: sha256(token), allowUsedAt: null, allowExpires: { $gt: new Date() },
    $or: [{ allowClaimAt: null }, { allowClaimAt: { $lt: new Date(Date.now() - CLAIM_LEASE) } }],
  }, { $set: { allowClaim: mine, allowClaimAt: new Date() } }, { new: true, projection: { _id: 1 } }).lean();
  return s ? mine : null;
}
// Creation failed: the link is still good.
const release = (id, mine) => Signal.updateOne({ _id: id, allowClaim: mine }, { $unset: { allowClaim: 1, allowClaimAt: 1 } });
// Creation worked: use up the link. The event now holds the details, so the record drops its copy.
// The new event goes in allowedEventId, not eventId, so spam clean-up in Bot Defense never offers to delete it.
const finish = (id, eventId) => Signal.updateOne({ _id: id }, {
  $set: { allowUsedAt: new Date(), allowedEventId: eventId },
  $unset: { allowClaim: 1, allowClaimAt: 1, draft: 1 },
});

module.exports = { AllowError, draftFrom, detailsOf, unavailable, forAdmin, issue, revoke, find, claim, release, finish };
