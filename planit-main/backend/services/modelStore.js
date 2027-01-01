'use strict';
// The bot model lives only in MongoDB, encrypted. The newest record is the one in use.
// There is deliberately no function or route that hands the model back to a client.
const mongoose = require('mongoose');
const { seal, open } = require('./secureStore');
const { H1, H2, LABELS } = require('../botmodel/score');

const Model = mongoose.model('BotModel', new mongoose.Schema({
  blob: Buffer,
  data: String, // plaintext records from older versions; encrypted by migrate()
  source: String, by: String, missed: Number, wrong: Number, lessons: Number,
}, { timestamps: true }));

const nums = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);
function validate(m) {
  const ok = m && m.format === 2 && String(m.labels) === String(LABELS) && m.f && typeof m.f === 'object'
    && Object.keys(m.f).length > 0 && Object.values(m.f).every(w => nums(w, H1))
    && nums(m.b1, H1) && nums(m.w2, H1 * H2) && nums(m.b2, H2) && nums(m.w3, H2 * LABELS.length) && nums(m.b3, LABELS.length);
  if (!ok) throw new Error('That file is not a valid format 2 bot model.');
}
async function save(model, meta = {}) {
  validate(model);
  const blob = seal('botmodel', model);
  if (blob.length > 15 * 1024 * 1024) throw new Error('Model is too large for one MongoDB document.');
  return Model.create({ ...meta, blob });
}

async function migrate() {
  for (const { _id } of await Model.find({ data: { $type: 'string' } }, { _id: 1 }).lean()) {
    const doc = await Model.findById(_id);
    if (!doc?.data) continue; // another backend got there first
    await Model.updateOne({ _id }, { $set: { blob: seal('botmodel', JSON.parse(doc.data)) }, $unset: { data: 1 } });
  }
}

let cached = null, cachedId = null;
// Decrypts only when a newer record exists, so calling this often is cheap.
async function reload() {
  if (mongoose.connection.readyState !== 1) return;
  const head = await Model.findOne({ blob: { $exists: true } }, { _id: 1 }).sort({ createdAt: -1 }).lean();
  if (!head) { cached = cachedId = null; return; }
  if (String(head._id) === cachedId) return;
  const doc = await Model.findById(head._id, { blob: 1 }).lean();
  cached = open('botmodel', doc.blob);
  cachedId = String(head._id);
  console.log('[model] loaded from database');
}
const current = () => cached;
const info = async () => ({
  loaded: !!cached,
  latest: await Model.findOne({}, { blob: 0, data: 0 }).sort({ createdAt: -1 }).lean(),
});

function start() {
  const boot = () => migrate().then(reload)
    .then(() => { if (!cached) console.warn('[model] none in the database: run scripts/importModel.js or upload it in /admin/secure'); })
    .catch(e => console.error('[model] load failed:', e.message));
  if (mongoose.connection.readyState === 1) boot(); else mongoose.connection.once('connected', boot);
  setInterval(() => reload().catch(e => console.error('[model] reload failed:', e.message)), 60000).unref();
}

module.exports = { Model, validate, save, migrate, reload, current, info, start };
