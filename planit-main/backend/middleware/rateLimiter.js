const rateLimit = require('express-rate-limit');
const { realIp: resolveRealIp, isPrivate } = require('./realIp');
const { limitHandler } = require('../services/blocked');
const { setting } = require('../services/settings');

// ── Real-IP resolver ──────────────────────────────────────────────────────────
// Delegates to the shared realIp module (CF-Connecting-IP → XFF → req.ip)
// which correctly skips all private/internal ranges (10.x, 172.16-31.x, etc.).
// If the resolved IP is private/unknown (internal Render hop without Cloudflare),
// return a per-request unique key so we never rate-limit one user as all users.
function realIp(req) {
  const ip = resolveRealIp(req);
  // If we can't determine a real public IP, derive a key from the Authorization
  // token or a unique request ID so limits don't collapse all traffic onto one key.
  if (isPrivate(ip) || ip === 'unknown') {
    const authHeader = req.headers['authorization'] || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7, 47) : null;
    if (token) return `tok:${token}`;
    // Absolute last resort: let it through ungrouped
    // V-08 FIX: Use a FIXED internal bucket instead of random — random keys bypass rate limiting entirely
    return 'internal:unknown';
  }
  return ip;
}

// ── Skip helpers ──────────────────────────────────────────────────────────────
// Health-check and internal mesh routes must NEVER be rate-limited.
// The router pings /api/mesh/health and /api/mesh/seen every 4 minutes.
// The watchdog pings /api/health on every backend every 30 s.
// Counting these against quotas causes false "backend down" alerts.
// Two path forms are checked because req.path is mount-relative:
//   globally-mounted middleware → sees '/api/health'
//   mounted at '/api/'          → sees '/health'
const skipInternal = (req) => {
  const p = req.path;
  return (
    p === '/health'         || p === '/api/health'      ||
    p === '/ping'           || p === '/api/ping'        ||
    p === '/status'         || p === '/api/status'      ||
    p === '/uptime/ping'    || p === '/api/uptime/ping' ||
    p.startsWith('/mesh')   || p.startsWith('/api/mesh')
  );
};

// General API rate limiter — applied to all /api/* except internal paths above.
// V-08 FIX: Skip ALL internal/private traffic (watchdog pings, mesh calls, Render-to-Render
// hops) so they never count against any shared bucket. This mirrors the logic in security.js
// step 4 — internal RFC-1918 IPs are let through without rate counting.
const apiLimiter = rateLimit({
  windowMs: (process.env.RATE_LIMIT_WINDOW || 15) * 60 * 1000,
  max:      () => setting('rate.api'),
  standardHeaders: true,
  legacyHeaders:   false,
  skip: (req) => {
    if (skipInternal(req)) return true;
    const ip = resolveRealIp(req);
    // All private/unknown IPs are internal Render mesh hops — never rate-limit them.
    // Previously these collapsed into a single 'internal:unknown' bucket which caused
    // the watchdog to receive 429s and log healthy backends as down.
    return isPrivate(ip) || ip === 'unknown';
  },
  keyGenerator:    realIp,
  handler:         limitHandler('api_limit', 'Too many requests', 'You sent too many requests in a short time.'),
});

// Stricter limiter for authentication endpoints
// FIX: Removed skipSuccessfulRequests — it caused successful logins to not count
// toward the limit, allowing unlimited successful logins. All attempts (successful
// or not) must be counted to prevent credential-stuffing and session-farming attacks.
const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             () => setting('rate.auth'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    realIp,
  handler:         limitHandler('auth_limit', 'Too many authentication attempts, please try again in 15 minutes.', 'Too many sign-in attempts from your network.'),
});

// File upload limiter
const uploadLimiter = rateLimit({
  windowMs:        60 * 60 * 1000,
  max:             () => setting('rate.upload'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    realIp,
  handler:         limitHandler('upload_limit', 'Too many file uploads, please try again later.', 'Too many file uploads from your network.', false),
});

// Event creation limiter
const createEventLimiter = rateLimit({
  windowMs:        60 * 60 * 1000,
  max:             () => setting('rate.createEvent'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    realIp,
  handler:         limitHandler('create_limit', 'Too many events created, please try again later.', 'Too many events were created from your network.'),
});

// Chat message limiter
const chatLimiter = rateLimit({
  windowMs:        60 * 1000,
  max:             () => setting('rate.chat'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator: (req) => {
    const ip      = realIp(req);
    const eventId = req.params.eventId || req.body?.eventId || 'none';
    return `${ip}-${eventId}`.toLowerCase();
  },
  handler:         limitHandler('chat_limit', 'Too many messages, please slow down.', 'You are sending messages too quickly.', false),
});

// Join endpoint limiter
const joinLimiter = rateLimit({
  windowMs:        10 * 60 * 1000,
  max:             () => setting('rate.join'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator: (req) => {
    const ip      = realIp(req);
    const eventId = req.params.eventId || 'none';
    return `join:${ip}:${eventId}`.toLowerCase();
  },
  handler:         limitHandler('join_limit', 'Too many join attempts from this network. Please try again later.', 'Too many join attempts from your network.'),
});

// Honeypot middleware
function honeypotCheck(req, res, next) {
  if (req.body && req.body._confirm !== undefined) {
    return res.status(200).json({ message: 'Joined successfully', token: null, event: {} });
  }
  next();
}

// Public reservation limiter
const reservationLimiter = rateLimit({
  windowMs:        60 * 60 * 1000,
  max:             () => setting('rate.reserve'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator: (req) => {
    const ip        = realIp(req);
    const subdomain = req.params.subdomain || 'none';
    return `reserve:${ip}:${subdomain}`.toLowerCase();
  },
  handler:         limitHandler('reserve_limit', 'Too many reservation attempts from this connection. Please try again in an hour.', 'Too many reservation attempts from your network.'),
});

// Reservation availability check limiter
const availabilityLimiter = rateLimit({
  windowMs:        60 * 1000,
  max:             () => setting('rate.availability'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    realIp,
  handler:         limitHandler('availability_limit', 'Too many availability requests, please slow down.', 'Too many availability checks.', false),
});

// SEC FIX: Invite codes are public lookup keys (guest name/email/phone behind
// them). Without a limiter here, an attacker can brute-force the code space
// from a single IP. Tight per-IP cap; codes are also now high-entropy (see
// events.js) so guessing within this budget is infeasible either way.
const inviteLookupLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             () => setting('rate.inviteLookup'),
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    realIp,
  handler:         limitHandler('invite_limit', 'Too many invite lookups, please slow down.', 'Too many invite lookups.', false),
});

module.exports = {
  apiLimiter,
  authLimiter,
  uploadLimiter,      // Apply to: POST /api/files/:eventId/upload
  createEventLimiter,
  chatLimiter,
  joinLimiter,        // Apply to: POST /api/events/join/:eventId
  honeypotCheck,
  reservationLimiter,
  availabilityLimiter,
  inviteLookupLimiter,
};
