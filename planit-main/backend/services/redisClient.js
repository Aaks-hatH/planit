'use strict';

/**
 * services/redisClient.js
 *
 * Thin wrapper around the Upstash Redis REST API.
 * Falls back to an in-memory store if env vars are absent so the application
 * runs on every backend with zero Redis dependency.
 *
 * Upstash free tier (no credit card, forever free):
 *   https://console.upstash.com  ->  Create Database  ->  type: Redis
 *   Copy REST URL and REST Token into the router env vars (or backend env if
 *   you want each backend to have its own connection — router is simpler).
 *
 * Env vars (set on the router; backends share the same values via mesh if needed,
 * but for per-backend counters just set them on each backend too):
 *   UPSTASH_REDIS_URL    https://us1-xxxx.upstash.io
 *   UPSTASH_REDIS_TOKEN  AXxxxx==
 *
 * Interface (all async, never throw):
 *   get(key)                         -> string | null
 *   set(key, value, ttlSeconds?)     -> 'OK'
 *   incr(key)                        -> number
 *   expire(key, ttlSeconds)          -> 1 | 0
 *   del(key)                         -> number
 *   incrWithExpiry(key, ttlSeconds)  -> number   (INCR + EXPIRE on first call only)
 *   isRedis                          -> boolean
 */

const https = require('https');
const urlMod = require('url');

// ─── Lazy config ─────────────────────────────────────────────────────────────
// Env vars are read on FIRST USE rather than at module load time.
// This allows configSync.js to fetch UPSTASH_REDIS_URL / UPSTASH_REDIS_TOKEN
// from the router during startup and write them into process.env before any
// Redis operation is attempted. No circular dependency, no timing issues.
let _cfg = null;
function cfg() {
  if (!_cfg) {
    const url   = (process.env.UPSTASH_REDIS_URL   || '').replace(/\/$/, '');
    const token =  process.env.UPSTASH_REDIS_TOKEN  || '';
    const use   = !!(url && token);
    _cfg = { url, token, use };
    if (use) {
      console.log('[redis] Upstash REST mode enabled');
    } else {
      console.log('[redis] No Upstash config — in-memory fallback active (non-persistent, per-instance)');
    }
  }
  return _cfg;
}

// ─── In-memory fallback ───────────────────────────────────────────────────────
const _mem = new Map(); // key -> { value: string, expiresAt?: number }

function _memGet(key) {
  const e = _mem.get(key);
  if (!e) return null;
  if (e.expiresAt && Date.now() > e.expiresAt) { _mem.delete(key); return null; }
  return e;
}

// Evict expired keys every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of _mem) if (v.expiresAt && now > v.expiresAt) _mem.delete(k);
}, 5 * 60 * 1000).unref?.();

// ─── Upstash REST caller ──────────────────────────────────────────────────────
// Uses Node built-in https — no extra dependency required.
function _upstash(cmd, ...args) {
  return new Promise((resolve) => {
    try {
      const { url, token } = cfg();
      const parsed = urlMod.parse(url);
      const body   = JSON.stringify([cmd.toUpperCase(), ...args.map(String)]);
      const req = https.request({
        hostname: parsed.hostname,
        path:     '/',
        method:   'POST',
        headers: {
          Authorization:    `Bearer ${token}`,
          'Content-Type':   'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
        timeout: 4000,
      }, (res) => {
        let raw = '';
        res.on('data', d => (raw += d));
        res.on('end', () => {
          try   { resolve({ ok: true, result: JSON.parse(raw).result }); }
          catch { resolve({ ok: false }); }
        });
      });
      req.on('error',   () => resolve({ ok: false }));
      req.on('timeout', () => { req.destroy(); resolve({ ok: false }); });
      req.write(body);
      req.end();
    } catch { resolve({ ok: false }); }
  });
}

// ─── Public API ───────────────────────────────────────────────────────────────
const redis = {
  get isRedis() { return cfg().use; },

  // Called by configSync after writing UPSTASH_REDIS_URL/TOKEN into process.env.
  // Resets the lazy config cache so the next Redis operation re-reads credentials.
  _resetCfg() {
    _cfg = null;
    console.log('[redis] Config cache reset — will re-initialize on next operation');
  },

  // For security decisions: throws when Redis cannot answer, so "unreachable" never reads as "not set".
  async getStrict(key) {
    if (cfg().use) {
      const r = await _upstash('GET', key);
      if (!r.ok) throw new Error('Security store unavailable. Try again shortly.');
      return r.result != null ? String(r.result) : null;
    }
    return this.get(key);
  },

  async get(key) {
    if (cfg().use) {
      const r = await _upstash('GET', key);
      return (r.ok && r.result != null) ? String(r.result) : null;
    }
    const e = _memGet(key);
    return e ? e.value : null;
  },

  async set(key, value, ttlSeconds) {
    if (cfg().use) {
      const r = ttlSeconds
        ? await _upstash('SET', key, String(value), 'EX', ttlSeconds)
        : await _upstash('SET', key, String(value));
      return r.ok ? 'OK' : 'ERR';
    }
    const entry = { value: String(value) };
    if (ttlSeconds) entry.expiresAt = Date.now() + ttlSeconds * 1000;
    _mem.set(key, entry);
    return 'OK';
  },

  async incr(key) {
    if (cfg().use) {
      const r = await _upstash('INCR', key);
      return r.ok ? (Number(r.result) || 0) : 0;
    }
    const e    = _memGet(key);
    const next = ((e ? parseInt(e.value, 10) : 0) || 0) + 1;
    _mem.set(key, { ...(e || {}), value: String(next) });
    return next;
  },

  async decr(key) {
    if (cfg().use) {
      const r = await _upstash('DECR', key);
      const n = r.ok ? Number(r.result) : 0;
      if (r.ok && n <= 0) await _upstash('DEL', key); // never leave a key with no expiry
      return n;
    }
    const e = _memGet(key);
    if (!e) return 0;
    const n = (parseInt(e.value, 10) || 0) - 1;
    if (n <= 0) _mem.delete(key); else _mem.set(key, { ...e, value: String(n) });
    return n;
  },

  async expire(key, ttlSeconds) {
    if (cfg().use) {
      const r = await _upstash('EXPIRE', key, ttlSeconds);
      return r.ok ? (r.result || 0) : 0;
    }
    const e = _mem.get(key);
    if (e) { e.expiresAt = Date.now() + ttlSeconds * 1000; return 1; }
    return 0;
  },

  async del(key) {
    if (cfg().use) {
      const r = await _upstash('DEL', key);
      return r.ok ? (r.result || 0) : 0;
    }
    return _mem.delete(key) ? 1 : 0;
  },

  // SCAN — returns all keys matching a glob pattern.
  // Iterates via cursor until exhausted. Returns string[].
  // Falls back to filtering the in-memory store when Redis is unavailable.
  async scan(pattern) {
    if (cfg().use) {
      const keys = [];
      let cursor = '0';
      do {
        const r = await _upstash('SCAN', cursor, 'MATCH', pattern, 'COUNT', '200');
        if (!r.ok || !Array.isArray(r.result)) break;
        cursor = String(r.result[0]);
        const batch = r.result[1];
        if (Array.isArray(batch)) keys.push(...batch);
      } while (cursor !== '0');
      return keys;
    }
    // In-memory fallback: convert glob pattern to regex
    const rx = new RegExp('^' + pattern.replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
    const now = Date.now();
    return [..._mem.entries()]
      .filter(([k, v]) => rx.test(k) && !(v.expiresAt && now > v.expiresAt))
      .map(([k]) => k);
  },

  // TTL — returns seconds remaining, -1 (no expiry), or -2 (missing). 
  async ttl(key) {
    if (cfg().use) {
      const r = await _upstash('TTL', key);
      return r.ok ? (r.result ?? -2) : -2;
    }
    const e = _mem.get(key);
    if (!e) return -2;
    if (!e.expiresAt) return -1;
    return Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 1000));
  },

  // Atomic: increment and set expiry only on the very first call (value === 1).
  // This is the pattern used for per-day counters that reset at midnight via TTL.
  async incrWithExpiry(key, ttlSeconds) {
    const val = await this.incr(key);
    if (val === 1) await this.expire(key, ttlSeconds);
    return val;
  },
};

module.exports = redis;
