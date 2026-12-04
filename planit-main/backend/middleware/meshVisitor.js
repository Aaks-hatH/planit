'use strict';

/**
 * middleware/meshVisitor.js
 * ─────────────────────────
 * Per-visitor protection for mesh routes that the frontend server calls on behalf of
 * anonymous website visitors (the embed status lookup).
 *
 * Problem: every embed on the internet reaches the backend from the frontend server's IP.
 * Counting those requests against that one IP got it rate-limited / banned (→ 502 on
 * /embed/status). /api/mesh/* is therefore exempt from trafficGuard, tarpit and the global
 * limiter, and this module puts the same protections back, keyed on the *visitor*:
 *
 *   X-Mesh-Client-IP      the visitor's IP as seen by the frontend server
 *   X-Mesh-Client-IP-Sig  "<ts>:<hmac-sha256(MESH_SECRET, '<ts>:<ip>')>"  (30 s freshness)
 *
 * (Separate from X-Planit-Client-IP, which the router overwrites with the frontend's IP.)
 * Without a valid signature the request is counted under one shared "unattributed" bucket
 * that is rate-limited but never warned/banned, so the frontend server itself can't be banned.
 *
 * Env (optional): EMBED_VISITOR_LIMIT (default 60) per EMBED_VISITOR_WINDOW_S (default 60).
 */

const crypto = require('crypto');
const redis  = require('../services/redisClient');
const { isPrivate } = require('./realIp');
const { isBanned, addWarn } = require('./security');

const MESH_SECRET = process.env.MESH_SECRET || '';
const SIG_TTL_MS  = 30_000;
const LIMIT       = parseInt(process.env.EMBED_VISITOR_LIMIT    || '60', 10);
const WINDOW_S    = parseInt(process.env.EMBED_VISITOR_WINDOW_S || '60', 10);
const UNATTRIBUTED_LIMIT = LIMIT * 20;   // shared bucket for everyone we cannot attribute
const ALLOWED_CALLERS = new Set(
  (process.env.EMBED_MESH_CALLERS || 'frontend-embed').split(',').map(s => s.trim()).filter(Boolean)
);

function visitorFrom(req) {
  const ip  = String(req.headers['x-mesh-client-ip'] || '').trim().slice(0, 64);
  const sig = String(req.headers['x-mesh-client-ip-sig'] || '');
  if (!MESH_SECRET || !ip || !sig || isPrivate(ip)) return null;
  const i = sig.indexOf(':');
  if (i < 1) return null;
  const ts  = sig.slice(0, i);
  const mac = sig.slice(i + 1);
  const age = Date.now() - parseInt(ts, 10);
  if (isNaN(age) || age < -2000 || age > SIG_TTL_MS) return null;
  const expected = crypto.createHmac('sha256', MESH_SECRET).update(`${ts}:${ip}`).digest();
  let got; try { got = Buffer.from(mac, 'hex'); } catch { return null; }
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) return null;
  return ip;
}

async function embedVisitorGuard(req, res, next) {
  try {
    if (!ALLOWED_CALLERS.has(req.meshCaller)) {
      console.warn(`[embed-mesh] caller "${req.meshCaller}" not allowed for ${req.path}`);
      return res.status(403).json({ error: 'Forbidden' });
    }
    const ip = visitorFrom(req);

    if (!ip) {
      const n = await redis.incrWithExpiry('embed:rl:unattributed', WINDOW_S);
      if (n > UNATTRIBUTED_LIMIT) {
        if (n === UNATTRIBUTED_LIMIT + 1) console.warn('[embed-mesh] RATE-LIMIT unattributed bucket exceeded (visitor IP header missing/invalid — check MESH_SECRET matches on frontend + backend)');
        res.set('Retry-After', String(WINDOW_S));
        return res.status(429).json({ error: 'Too many requests' });
      }
      return next();
    }

    if (await isBanned(ip)) {
      res.set('Retry-After', '60');
      return res.status(429).json({ error: 'Too many requests', message: 'This IP has been temporarily blocked.' });
    }

    const n = await redis.incrWithExpiry(`embed:rl:${ip}`, WINDOW_S);
    if (n > LIMIT) {
      // One warn per window per visitor (warn → tarpit; BAN_THRESHOLD warns → ban + AbuseIPDB report).
      if (n === LIMIT + 1) await addWarn(ip, `embed status flood (${LIMIT}/${WINDOW_S}s via mesh)`);
      res.set('Retry-After', String(WINDOW_S));
      return res.status(429).json({ error: 'Too many requests' });
    }
    req.embedVisitorIp = ip;
    next();
  } catch (err) { next(err); }
}

// POST /api/mesh/embed/abuse  { reason }   (visitor IP comes from the signed headers)
async function embedAbuseReport(req, res) {
  if (!ALLOWED_CALLERS.has(req.meshCaller)) return res.status(403).json({ error: 'Forbidden' });
  const ip = visitorFrom(req);
  if (!ip) return res.status(400).json({ error: 'Missing or invalid visitor signature' });
  const reason = String(req.body?.reason || 'embed abuse').replace(/[^\w .:/()-]/g, '').slice(0, 120);
  const banned = await addWarn(ip, `frontend-reported: ${reason}`);
  res.json({ ok: true, banned: !!banned });
}

module.exports = { embedVisitorGuard, embedAbuseReport };
