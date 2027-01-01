'use strict';
// Mounted behind verifyAdmin + requireSuperAdminRole in server.js.
// Locked by default: every read or write also needs a 10-minute unlock, earned by re-entering the password (and 2FA).
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { secrets } = require('../keys');
const redis = require('../services/redisClient');
const failLimiter = require('../middleware/failLimiter');
const settings = require('../services/settings');
const store = require('../services/modelStore');
const { audit } = require('../models/AuditLog');
const { verifyTotpCode } = require('./admin');

const h = fn => (req, res, next) => fn(req, res).catch(e => (e.status ? res.status(e.status).json({ error: e.message }) : next(e)));
const who = req => req.admin.employeeId || `root:${req.admin.username}`;
const same = (a, b) => crypto.timingSafeEqual(...[a, b].map(s => crypto.createHash('sha256').update(String(s)).digest()));

async function credentialsOk(req) {
  const { password = '', totpCode = '' } = req.body || {};
  const code = String(totpCode).replace(/\s/g, '');
  if (req.admin.employeeId) {
    const emp = await require('../models/Employee').findById(req.admin.employeeId).select('+totpSecret');
    if (!emp?.passwordHash || !(await bcrypt.compare(String(password), emp.passwordHash))) return false;
    return !emp.totpEnabled || verifyTotpCode(emp.totpSecret, code);
  }
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected || !same(password, expected)) return false;
  const secret = await redis.getStrict('totp:root:secret');
  return !secret || verifyTotpCode(secret, code);
}

// 403, not 401: the frontend signs the admin out on any 401.
router.post('/unlock', failLimiter(req => `unlock:${who(req)}`, 5, res => res.statusCode === 403), h(async (req, res) => {
  const ok = await credentialsOk(req);
  audit('settings_unlock', { req, actor: req.admin, status: ok ? 'success' : 'failure' });
  if (!ok) return res.status(403).json({ error: 'Wrong password or authenticator code.' });
  res.json({ unlock: jwt.sign({ type: 'settings_unlock', sub: who(req) }, secrets.jwt, { expiresIn: '10m' }) });
}));

router.use((req, res, next) => {
  try {
    const t = jwt.verify(req.headers['x-settings-unlock'] || '', secrets.jwt);
    if (t.type === 'settings_unlock' && t.sub === who(req)) return next();
  } catch { /* missing or expired */ }
  res.status(423).json({ error: 'Locked. Enter your password to unlock.' });
});

const view = async () => ({
  defs: settings.DEFS.map(({ env, ...d }) => d),
  values: settings.all(), version: settings.version(), model: await store.info(),
});
router.get('/', h(async (req, res) => { await settings.load(); await store.reload(); res.json(await view()); }));

router.put('/settings', h(async (req, res) => {
  // [key, value] pairs: the app-wide sanitizer drops object keys that contain dots.
  const { changes: pairs, version } = req.body || {};
  if (!Array.isArray(pairs) || !pairs.length) return res.status(400).json({ error: 'Nothing to save.' });
  const changes = Object.fromEntries(pairs);
  const before = settings.all();
  await settings.save(changes, who(req), version);
  audit('settings_changed', { req, actor: req.admin, details: Object.fromEntries(Object.keys(changes).map(k => [k, [before[k], changes[k]]])) });
  res.json(await view());
}));

// Raw bytes on purpose: the JSON sanitizer would delete model keys that contain dots or "$".
router.post('/model', express.raw({ type: 'application/octet-stream', limit: '12mb' }), h(async (req, res) => {
  let model;
  try { model = JSON.parse(req.body.toString('utf8')); store.validate(model); }
  catch { return res.status(400).json({ error: 'That file is not a valid format 2 bot model.' }); }
  const { realBlocked } = require('../botmodel/realCheck');
  await store.reload();
  const now = store.current(), blocked = realBlocked(model);
  if (now && blocked > realBlocked(now)) {
    return res.status(400).json({ error: `Rejected: it blocks more ordinary sample people (${blocked}) than the current model.` });
  }
  await store.save(model, { source: 'upload', by: who(req) });
  await store.reload();
  audit('model_replaced', { req, actor: req.admin });
  res.json(await view());
}));
module.exports = router;
