// Counts only failed attempts, so real users are never slowed down. (Findings 24, 27)
// Counted in Redis so the limit is shared by all backends, with a local count in case Redis is down.
const redis = require('../services/redisClient');
const store = new Map();
const WINDOW_S = 15 * 60;

module.exports = (keyFor, max, failed) => async (req, res, next) => {
  // Lowercased: an ID typed in a different case is the same target, not a fresh set of guesses.
  const key = String(keyFor(req)).toLowerCase(), now = Date.now();
  let e = store.get(key);
  if (!e || now > e.until) store.set(key, e = { n: 0, until: now + WINDOW_S * 1000 });
  const cap = typeof max === 'function' ? max() : max;
  const tooMany = () => res.status(429).json({ error: 'Too many wrong attempts. Try again in 15 minutes.' });
  if (e.n >= cap) return tooMany();
  e.n++; // counted up front so parallel guesses cannot slip through
  let shared = 0;
  try { shared = await redis.incrWithExpiry(`fail:${key}`, WINDOW_S); } catch { /* local count still applies */ }
  res.on('finish', () => {
    if (failed(res)) return;
    e.n--;
    redis.decr(`fail:${key}`).catch(() => {});
  });
  if (shared > cap) return tooMany();
  next();
};
