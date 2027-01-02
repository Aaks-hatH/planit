// Mounted behind verifyAdmin in server.js.
const router = require('express').Router();
const risk = require('../services/botRisk');
const { lookupRef } = require('../services/blocked');
const allow = require('../services/allowLink');
const LABELS = ['spam', 'bot', 'probing'];
const h = fn => (req, res, next) => fn(req, res).catch(next);
// Events can be deleted in several places, so hide their entries here. Searching still finds them.
async function deletedEventIds() {
  const ids = (await risk.Signal.distinct('eventId')).filter(id => /^[a-f0-9]{24}$/i.test(id || ''));
  const alive = new Set((await require('../models/Event').distinct('_id', { _id: { $in: ids } })).map(String));
  return ids.filter(id => !alive.has(id));
}
router.get('/', h(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  const view = String(req.query.view || 'flagged');
  const live = { eventId: { $nin: await deletedEventIds() } };
  const filter = q ? { $or: ['ref', 'ip', 'eventId', 'email'].map(f => ({ [f]: q })) }
    : view === 'blocked' ? { ...live, action: 'block' } : view === 'all' ? live : { ...live, flagged: true };
  const day = { at: { $gte: new Date(Date.now() - 86400000) } };
  res.json({
    block: /^PI-[0-9A-F]{8}$/i.test(q) ? await lookupRef(q) : null,
    items: (await risk.Signal.find(filter).sort({ _id: -1 }).limit(200).lean()).map(allow.forAdmin),
    today: { checked: await risk.Signal.countDocuments(day), blocked: await risk.Signal.countDocuments({ ...day, action: 'block' }) },
    waiting: await risk.Signal.countDocuments({ ...live, flagged: true, verdict: null }),
    lessons: await risk.Lesson.countDocuments(), job: risk.status(), scan: risk.scan,
    model: await risk.Model.findOne({}, { data: 0, blob: 0 }).sort({ createdAt: -1 }).lean(),
  });
}));
router.post('/decide', h(async (req, res) => {
  const s = await risk.Signal.findById(String(req.body.id));
  if (!s) return res.status(404).json({ error: 'Not found' });
  const label = String(req.body.label);
  if (LABELS.includes(label)) {
    await risk.Lesson.create({ kind: s.kind, name: s.name, email: s.email, title: s.title, text: s.text, label });
    await risk.tagIp(s.ip, 'confirmed by admin');
    s.flagged = true;
  } else { await risk.untagIp(s.ip); s.flagged = false; }
  s.verdict = label;
  if (label === 'real') s.at = undefined; // never expires, so the scanner does not flag it again
  await s.save();
  if (LABELS.includes(label)) await allow.revoke(s._id); // junk: any link already sent stops working
  // The decision applies to the event itself, not only to this list.
  if (s.kind === 'event' && /^[a-f0-9]{24}$/i.test(s.eventId || '')) {
    const real = label === 'real';
    await require('../models/Event').updateOne({ _id: s.eventId }, { $set: { spamVerdict: real ? 'clean' : 'block', spamCleared: real } });
    require('../middleware/blockedEvents').invalidate();
  }
  res.json({ ok: true });
}));
// Returns the link once. Only its hash is stored, so it cannot be shown again.
router.post('/allow', h(async (req, res) => {
  try { res.json(await allow.issue(String(req.body.id))); }
  catch (e) {
    if (!(e instanceof allow.AllowError)) throw e;
    res.status(e.status).json({ error: e.message });
  }
}));
router.post('/train', h(async (req, res) => { await risk.retrain(); res.json(risk.status()); }));
module.exports = router;
