'use strict';

/**
 * services/organizerMagicLink.js
 *
 * Issue / inspect / redeem the admin-issued organizer links.
 *
 * Security properties:
 *   - 256-bit random token, only its SHA-256 is stored
 *   - single use (atomic consume) and short lived
 *   - issuing a new link for the same event+purpose revokes the previous one
 *   - the token lives in the URL fragment (#...), so it never reaches server logs or Referer headers
 *   - the plaintext token is only ever returned to the caller of issue() so it can be emailed;
 *     no admin API response contains it
 */

const crypto = require('crypto');
const OrganizerMagicLink = require('../models/OrganizerMagicLink');

const TTL_MINUTES = { event_password: 60, account_recovery: 60 };
const COOLDOWN_MS = 60 * 1000;       // one new link per event+purpose per minute
const PURPOSES = Object.keys(TTL_MINUTES);

class MagicLinkError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function maskEmail(email) {
  const [user = '', domain = ''] = String(email || '').split('@');
  if (!domain) return '';
  const head = user.slice(0, 1);
  return `${head}${'*'.repeat(Math.max(1, Math.min(user.length - 1, 6)))}@${domain}`;
}

function buildUrl(token) {
  const base = (process.env.FRONTEND_URL || '').split(',')[0].trim().replace(/\/$/, '');
  return `${base}/organizer-link#${token}`;
}

/** Create a link (revoking any outstanding one of the same kind). Returns the plaintext token. */
async function issue({ eventId, username, purpose, issuedBy = '', sentTo = '' }) {
  if (!PURPOSES.includes(purpose)) throw new MagicLinkError(400, 'Unknown link purpose.');

  const recent = await OrganizerMagicLink.findOne({
    eventId, purpose, createdAt: { $gt: new Date(Date.now() - COOLDOWN_MS) },
  }).select('_id').lean();
  if (recent) throw new MagicLinkError(429, 'A link was just sent for this event. Wait a minute before sending another.');

  await OrganizerMagicLink.updateMany(
    { eventId, purpose, usedAt: null, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + TTL_MINUTES[purpose] * 60 * 1000);
  const doc = await OrganizerMagicLink.create({
    eventId, username, purpose, tokenHash: sha256(token), expiresAt,
    issuedBy: String(issuedBy).slice(0, 120), sentTo: maskEmail(sentTo),
  });
  return { token, expiresAt, linkId: doc._id, ttlMinutes: TTL_MINUTES[purpose] };
}

/** Throw it away (e.g. the email could not be delivered). */
async function revoke(linkId) {
  await OrganizerMagicLink.updateOne({ _id: linkId }, { $set: { revokedAt: new Date() } });
}

/** Look a token up WITHOUT consuming it. Returns the link doc, or null if unusable. */
async function peek(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  return OrganizerMagicLink.findOne({
    tokenHash: sha256(token), usedAt: null, revokedAt: null, expiresAt: { $gt: new Date() },
  }).lean();
}

/** Atomically consume a token. Exactly one concurrent caller can win. */
async function consume(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) return null;
  return OrganizerMagicLink.findOneAndUpdate(
    { tokenHash: sha256(token), usedAt: null, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { usedAt: new Date() } },
    { new: true },
  ).lean();
}

module.exports = { issue, revoke, peek, consume, buildUrl, maskEmail, MagicLinkError, PURPOSES };
