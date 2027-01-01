'use strict';
// One shape for every "you are blocked" reply, with a reference ID support can look up.
const crypto = require('crypto');
const redis = require('./redisClient');
const { realIp } = require('../middleware/realIp');

const KEEP_S = 8 * 86400; // longest automatic ban is 7 days

// detail is for staff only. reason is shown to the visitor, so it never says which check fired.
async function saveRef({ detail, ...record }) {
  const ref = 'PI-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  console.warn(`[blocked] ${ref} ${record.code} ip=${record.ip} ${detail || record.path || ''}`);
  await redis.set(`sec:ref:${ref}`, JSON.stringify({ ref, at: new Date().toISOString(), detail, ...record }), KEEP_S).catch(() => {});
  return ref;
}

async function lookupRef(ref) {
  const raw = await redis.get(`sec:ref:${String(ref).trim().toUpperCase()}`).catch(() => null);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

// page: true tells the frontend to open /429. false leaves it as an inline message.
function send(res, { ref, code, reason, retryAfter, page = true, error = 'Too many requests' }) {
  if (retryAfter) res.set('Retry-After', String(retryAfter));
  return res.status(429).json({
    error, message: reason, blocked: true, page, code, reason, ref,
    retryAfter: retryAfter || null,
    unblocksAt: retryAfter ? new Date(Date.now() + retryAfter * 1000).toISOString() : null,
  });
}

// Rate limits: one reference per visitor per block, not one per rejected request.
async function block(req, res, opts) {
  let ref;
  try {
    const ip = realIp(req);
    const key = `sec:refkey:${opts.code}:${ip}`;
    ref = await redis.get(key);
    if (!ref) {
      ref = await saveRef({ ip, code: opts.code, reason: opts.reason, retryAfter: opts.retryAfter,
        path: `${req.method} ${req.originalUrl.split('?')[0]}` });
      await redis.set(key, ref, opts.retryAfter || 3600);
    }
  } catch (err) { console.warn('[blocked]', err.message); }
  return send(res, { ...opts, ref });
}

// express-rate-limit handler
const limitHandler = (code, error, reason, page = true) => (req, res, _next, options) => {
  const until = req.rateLimit?.resetTime?.getTime() || Date.now() + options.windowMs;
  block(req, res, { code, error, reason, page, retryAfter: Math.max(1, Math.ceil((until - Date.now()) / 1000)) });
};

module.exports = { saveRef, lookupRef, send, block, limitHandler };
