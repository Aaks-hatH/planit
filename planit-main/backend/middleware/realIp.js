'use strict';

const crypto      = require('crypto');
const MESH_SECRET = process.env.MESH_SECRET || '';
// Match the TTL used by the router mesh token (30 s) plus a 2 s clock-skew buffer.
const MESH_IP_TTL_MS = 30_000;

// IS_EDGE_SERVICE=true  → this service sits directly behind Cloudflare (the router).
//                         CF-Connecting-IP is set by Cloudflare to the real client IP.
// IS_EDGE_SERVICE=false → this is a backend behind the router.
//                         CF-Connecting-IP is set by Cloudflare to the *router's* IP,
//                         NOT the real client. Trusting it here would ban the router.
//
// Set IS_EDGE_SERVICE=true ONLY on the router service in Render env vars.
// Leave it unset (or false) on all backend services.
const IS_EDGE_SERVICE = process.env.IS_EDGE_SERVICE === 'true';

/**
 * Verify the HMAC signature stamped on X-Planit-Client-IP-Sig by the router.
 * Format: "<timestamp>:<ip>:<sha256-hex>"
 * Returns true only when the signature is valid and the timestamp is fresh.
 */
function verifyClientIpSig(ip, sigHeader) {
  if (!MESH_SECRET || !sigHeader) return false;
  try {
    // Format is <timestamp>:<ip>:<hmac>. IPv6 addresses contain ':' themselves,
    // so cut at the first and last colon only.
    const first = sigHeader.indexOf(':'), last = sigHeader.lastIndexOf(':');
    if (first < 1 || last <= first) return false;
    const sig     = sigHeader.slice(last + 1);
    const payload = sigHeader.slice(0, last);
    const sigIp   = sigHeader.slice(first + 1, last);
    const ts      = parseInt(sigHeader.slice(0, first), 10);
    const age     = Date.now() - ts;
    if (isNaN(age) || age < -2000 || age > MESH_IP_TTL_MS) return false;
    const expected = crypto.createHmac('sha256', MESH_SECRET).update(payload).digest('hex');
    const b1 = Buffer.from(expected, 'hex');
    const b2 = Buffer.from(sig,      'hex');
    if (b1.length !== b2.length) return false;
    if (!crypto.timingSafeEqual(b1, b2)) return false;
    // Ensure the IP in the signature matches the header value
    return sigIp === ip.trim();
  } catch {
    return false;
  }
}

/**
 * middleware/realIp.js
 *
 * Single source of truth for resolving the real client IP address.
 *
 * Priority order (backend services, IS_EDGE_SERVICE=false):
 *  0a. X-Planit-Client-IP + HMAC sig  — stamped and signed by the router.
 *                                        Requires MESH_SECRET to be set on this
 *                                        service. This is the authoritative path.
 *  0b. X-Planit-Client-IP (unsigned)  — fallback when MESH_SECRET is missing,
 *                                        only trusted when the socket is private
 *                                        (Render internal hop = came from our router).
 *  1.  x-forwarded-for                — Leftmost public IP, skipping private ranges.
 *  2.  req.ip                         — Express trust-proxy resolved value.
 *  3.  socket address                 — Last resort (dev/direct connections only).
 *
 * Priority order (router / edge service, IS_EDGE_SERVICE=true):
 *  0a/0b. Same as above (not usually reached on the router itself).
 *  1.  CF-Connecting-IP               — Cloudflare sets this to the real client IP
 *                                        on the edge service. Safe to trust here.
 *  2-3. Same fallback chain.
 *
 * WHY CF-Connecting-IP is SKIPPED on backends
 * ────────────────────────────────────────────
 * Every *.onrender.com URL is proxied through Render's built-in Cloudflare CDN.
 * When the router makes an internal HTTP call to a backend URL, Cloudflare sees
 * the router as the connecting client and sets CF-Connecting-IP = router's IP.
 *
 * If a backend trusts CF-Connecting-IP, every ban targets the router instead of
 * the actual attacker — blocking ALL legitimate users simultaneously.
 *
 * CF-Connecting-IP is only trustworthy on the outermost edge service (the router),
 * where Cloudflare truly sees the end user's IP as the connecting client.
 * IS_EDGE_SERVICE=true gates this behaviour to the router only.
 *
 * WHY MESH_SECRET MUST BE SET ON ALL SERVICES
 * ─────────────────────────────────────────────
 * Without MESH_SECRET, step 0a is skipped. Step 0b then falls through when the
 * socket is private but X-Planit-Client-IP is absent, and the code reaches the
 * XFF/req.ip fallbacks — which may resolve to the router IP, not the real client.
 * Set MESH_SECRET to the same value on every service in Render env vars.
 *
 * Usage:
 *   const { realIp } = require('../middleware/realIp');   // from routes/
 *   const { realIp } = require('./realIp');               // from middleware/
 *
 *   const ip = realIp(req);   // always returns a non-empty string
 */

// Private / non-routable CIDR ranges that must never be used as a "client" IP.
// Checked as simple string prefixes — good enough for these well-known ranges
// and avoids pulling in a CIDR library.
const PRIVATE_PREFIXES = [
  '10.',
  '172.16.', '172.17.', '172.18.', '172.19.',
  '172.20.', '172.21.', '172.22.', '172.23.',
  '172.24.', '172.25.', '172.26.', '172.27.',
  '172.28.', '172.29.', '172.30.', '172.31.',
  '192.168.',
  '127.',
  '::1',
  '::ffff:10.',
  '::ffff:192.168.',
  '::ffff:127.',
  'fc', 'fd',   // ULA IPv6 (fc00::/7)
];

/**
 * Returns true if the address looks like a private / internal address that
 * should NOT be used as the real client IP.
 *
 * @param {string} addr
 * @returns {boolean}
 */
function isPrivate(addr) {
  if (!addr || typeof addr !== 'string') return true;
  const a = addr.trim().toLowerCase();
  if (!a || a === 'unknown') return true;
  return PRIVATE_PREFIXES.some(prefix => a.startsWith(prefix));
}

/**
 * Extract the first public IP from an X-Forwarded-For header value.
 * XFF is a comma-separated list; the leftmost entry is the original client.
 * We skip any entries that are private/internal.
 *
 * @param {string|undefined} xff
 * @returns {string|null}
 */
function firstPublicFromXff(xff) {
  if (!xff || typeof xff !== 'string') return null;
  const parts = xff.split(',');
  for (const part of parts) {
    const candidate = part.trim();
    if (candidate && !isPrivate(candidate)) return candidate;
  }
  return null;
}

/**
 * Resolve the real client IP from an Express request object.
 *
 * Never returns an empty string — falls back to 'unknown' if nothing
 * usable can be found (which should not happen in practice).
 *
 * @param {import('express').Request} req
 * @returns {string}
 */
// Never trust a header a client can type. Only two sources are believed:
//   1. the router's HMAC-signed X-Planit-Client-IP (needs MESH_SECRET everywhere)
//   2. CF-Connecting-IP, which the edge in front of Render overwrites
// then the address Express saw. X-Forwarded-For and unsigned IP headers are ignored.
function realIp(req) {
  if (!req) return 'unknown';

  const sig = req.headers?.['x-planit-client-ip-sig'];
  const claimed = req.headers?.['x-planit-client-ip']?.trim();
  if (sig && claimed && !isPrivate(claimed) && verifyClientIpSig(claimed, sig)) return claimed;

  const cf = req.headers?.['cf-connecting-ip']?.trim();
  if (cf && !isPrivate(cf)) return cf;

  return req.ip || req.socket?.remoteAddress || 'unknown';
}

module.exports = { realIp, isPrivate };