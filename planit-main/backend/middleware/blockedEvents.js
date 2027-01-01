'use strict';
// A blocked event is switched off for the public. Admins can still open it.
const mongoose = require('mongoose');

let ids = new Set(), slugs = new Set(), loadedAt = 0, loading = null;
const SLUG = /^\/(?:events\/(?:subdomain|public\/(?:brand|landing|wait|reserve))|rsvp|embed\/status)\/([^/]+)/i;

async function refresh() {
  const rows = await require('../models/Event').find({ spamVerdict: 'block' }, { subdomain: 1 }).lean();
  ids = new Set(rows.map(e => String(e._id)));
  slugs = new Set(rows.map(e => String(e.subdomain).toLowerCase()));
  loadedAt = Date.now();
}
// Other backends pick a change up within 30 seconds.
async function fresh() {
  if (Date.now() - loadedAt < 30000 || mongoose.connection.readyState !== 1) return;
  loading ||= refresh().catch(e => console.warn('[blockedEvents]', e.message)).finally(() => { loading = null; });
  await loading;
}
const invalidate = () => { loadedAt = 0; };
async function isBlocked(key) {
  await fresh();
  const k = String(key || '').toLowerCase();
  return ids.has(k) || slugs.has(k);
}

async function blockedEvents(req, res, next) {
  if (req.isBotExempt || req.method === 'OPTIONS' || !/^\/(events|rsvp|chat|polls|files|embed)\//i.test(req.path)) return next();
  await fresh();
  let path = req.path;
  try { path = decodeURIComponent(path); } catch { /* keep raw */ }
  const slug = path.match(SLUG)?.[1].toLowerCase();
  if ((slug && (slugs.has(slug) || ids.has(slug))) || path.toLowerCase().split('/').some(s => ids.has(s))) {
    return res.status(403).json({ error: 'This event was removed by our spam protection. If this is a mistake, email planit.userhelp@gmail.com.' });
  }
  next();
}
module.exports = { blockedEvents, isBlocked, invalidate };
