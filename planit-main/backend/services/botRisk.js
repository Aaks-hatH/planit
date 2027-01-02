'use strict';
// One risk score from every signal, IP tagging, and learning from admin decisions.
const mongoose = require('mongoose');
const { Worker } = require('worker_threads');
const crypto = require('crypto');
const redis = require('./redisClient');
const { botAlert } = require('./botAlert');
const { ban } = require('../middleware/security');
const store = require('./modelStore');
const { setting } = require('./settings');
const { predict } = require('../botmodel/score');
const S = mongoose.Schema, month = 30 * 86400;
const Signal = mongoose.model('BotSignal', new S({ ip: { type: String, index: true }, kind: String, name: String, email: String, title: String, text: String, eventId: String,
  vid: { type: String, index: true }, sid: { type: String, index: true },
  risk: Number, label: String, action: String, flagged: Boolean, verdict: String, ref: { type: String, index: true }, source: String, at: { type: Date, default: Date.now, expires: month },
  // Blocked event creations only, for the "Allow" link (services/allowLink.js). Never holds passwords.
  draft: Object, blockedAt: Date, allowHash: { type: String, index: true, select: false }, allowExpires: Date,
  allowClaim: { type: String, select: false }, allowClaimAt: Date, allowUsedAt: Date, allowedEventId: String }));
// Admin decisions are kept separately and do not expire. Only junk is stored: real people's details are not training data.
const Lesson = mongoose.model('BotLesson', new S({ kind: String, name: String, email: String, title: String, text: String, label: String }, { timestamps: true }));
const { Model } = store;
store.start();

// The exact same submission again (RSVPs to different events have different notes or names).
const sameKey = i => 'risk:same:' + crypto.createHash('sha256').update([i.kind, i.name, i.email, i.title, i.text, i.target].join('|').toLowerCase()).digest('hex').slice(0, 24);
async function assess(ip, input, { toolAgent, noLanguage }) {
  let label = 'normal', bad = 0;
  const model = store.current();
  if (model) try {
    const r = predict(model, input);
    label = r.label; bad = label === 'normal' ? 1 - r.confidence : r.confidence;
  } catch (e) { console.warn('[model]', e.message); }
  // Without MESH_SECRET everyone can look like the router, so nothing is judged or banned by address.
  const byIp = !!process.env.MESH_SECRET;
  const strikes = byIp ? Number(await redis.get(`risk:strikes:${ip}`)) || 0 : 0;
  // Successful submissions only, so fixing a form error and retrying costs nothing.
  const recent = byIp ? Number(await redis.get(`risk:recent:${ip}:${input.kind}`)) || 0 : 0;
  const repeats = Number(await redis.get(sameKey(input))) || 0;
  // Volume: a few events (or a venue's worth of RSVPs) are free, then it climbs fast.
  const volume = Math.max(0, recent + 1 - setting(input.kind === 'event' ? 'bot.freeEvents' : 'bot.freeRsvps')) * (input.kind === 'event' ? 20 : 2);
  const tagged = byIp && !!(await redis.get(`risk:tag:${ip}`));
  // Below BLOCK_AT the model can flag but cannot block by itself; it takes another signal too.
  const fromModel = bad >= setting('bot.blockAt') ? bad * 70 : Math.min(39, bad * 70);
  const risk = Math.min(100, Math.round(fromModel + Math.min(30, strikes * 15) + volume + repeats * 30
    + (toolAgent ? 40 : 0) + (noLanguage ? 10 : 0) + (tagged ? 40 : 0)));
  // Stricter while the whole site is seeing many blocks.
  const limit = setting((Number(await redis.get('risk:wave')) || 0) > setting('bot.waveCount') ? 'bot.waveBlockRisk' : 'bot.blockRisk');
  const action = setting('bot.blocking') && risk >= limit ? 'block' : risk >= setting('bot.flagRisk') ? 'flag' : 'allow';
  if (action === 'block') {
    await redis.incrWithExpiry('risk:wave', 900);
    if (!byIp) return { risk, label, action };
    const n = await redis.incrWithExpiry(`risk:strikes:${ip}`, 3600);
    if (n === setting('bot.strikesToTag')) await tagIp(ip, 'repeated blocked attempts');
    if (n === setting('bot.strikesToBan')) await ban(ip, 'kept submitting after being blocked');
  }
  return { risk, label, action };
}

// A tag raises the risk of everything from this address and flags what it already made. Nothing is deleted.
async function tagIp(ip, reason) {
  if (!ip) return; // scanned events have no address; never match every record without one
  await redis.set(`risk:tag:${ip}`, '1', 7 * 86400);
  await Signal.updateMany({ ip }, { $set: { flagged: true } });
  botAlert(`PlanIt tagged ${ip} as spam: ${reason}`);
}
async function untagIp(ip) {
  if (!ip) return;
  await redis.del(`risk:tag:${ip}`); await redis.del(`risk:strikes:${ip}`);
  await Signal.updateMany({ ip, action: 'allow' }, { $set: { flagged: false } });
}

async function record(ip, input, result, eventId, ids, draft) {
  if (result.action !== 'block') {
    await redis.incrWithExpiry(`risk:recent:${ip}:${input.kind}`, 3600);
    await redis.incrWithExpiry(sameKey(input), 3600);
  }
  if (mongoose.connection.readyState !== 1) return;
  const flagged = result.action !== 'allow' || !!(await redis.get(`risk:tag:${ip}`));
  // Names, emails and text are kept only for flagged submissions.
  const { kind, name, email, title, text } = input;
  await Signal.create({ ip, ...(flagged ? { kind, name, email, title, text } : { kind, title }), ...result, flagged, eventId, ...(ids || {}), ...(draft ? { draft } : {}) });
}

// What the model alone thinks of some input. junk = sure enough to block with no other signal.
function judge(input) {
  const model = store.current();
  if (!model) return { label: 'normal', bad: 0, junk: false };
  const r = predict(model, input, undefined, false), bad = r.label === 'normal' ? 1 - r.confidence : r.confidence;
  return { label: r.label, bad, junk: bad >= setting('bot.blockAt') };
}
const eventInput = e => ({ kind: 'event', name: e.organizerName || '', email: e.organizerEmail || '', title: e.title || '', text: e.description || '' });

// Blocks an event that already exists. Returns true if it is blocked afterwards.
// Needs e loaded with +spamVerdict +spamCleared. Nothing is deleted; "clear" in the admin panel undoes it.
async function enforceEvent(e) {
  if (e.spamCleared) return false;
  if (e.spamVerdict === 'block') return true;
  if (!setting('bot.blocking') || !judge(eventInput(e)).junk) return false;
  const eventId = String(e._id);
  // Events real people are already using are only flagged, for an admin to decide.
  if (await require('../models/RSVPSubmission').exists({ eventId: e._id })) return false;
  if (await require('../models/EventParticipant').exists({ eventId: e._id, role: { $nin: ['organizer', 'staff'] } })) return false;
  if (await Signal.exists({ eventId, verdict: 'real' })) return false;
  await require('../models/Event').updateOne({ _id: e._id, spamCleared: { $ne: true } }, { $set: { spamVerdict: 'block' } });
  await Signal.updateMany({ eventId, verdict: null }, { $set: { action: 'block', flagged: true } });
  require('../middleware/blockedEvents').invalidate();
  return true;
}

let job = { state: 'idle' };
async function retrain() {
  if (job.state === 'running') return;
  job = { state: 'running' };
  const lessons = await Lesson.find({}, { _id: 0, kind: 1, name: 1, email: 1, title: 1, text: 1, label: 1 }).sort({ createdAt: -1 }).limit(3000).lean();
  await store.reload();
  const current = store.current();
  if (!current) { job = { state: 'error', error: 'Import a model before training.' }; return; }
  const w = new Worker(require.resolve('./botTrainWorker'), { workerData: { lessons, current } });
  w.on('message', async r => {
    // A new model must do at least as well on the fixed exam, so bad lessons cannot poison it.
    const ok = !r.blocksMorePeople && r.missed <= r.before.missed + 8 && r.wrong <= r.before.wrong + 3; // out of 1500
    try {
      if (ok) { await store.save(JSON.parse(r.data), { source: 'training', missed: r.missed, wrong: r.wrong, lessons: lessons.length }); await store.reload(); }
    } catch (e) { job = { state: 'error', error: e.message }; return; }
    job = { state: 'done', accepted: ok, missed: r.missed, wrong: r.wrong, lessons: lessons.length };
  });
  w.on('error', e => { job = { state: 'error', error: e.message }; });
  w.on('exit', c => { if (c && job.state === 'running') job = { state: 'error', error: 'Training ran out of memory or stopped.' }; });
}
// Walks every existing event, 50 a minute, then starts again. Obvious junk with no guests is blocked, the rest only flagged.
const scan = { checked: 0, flagged: 0, blocked: 0, rounds: 0, lastRun: null, error: null };
let cursor = null;
async function scanStep() {
  const model = store.current();
  if (!model || mongoose.connection.readyState !== 1) return;
  if ((await redis.incrWithExpiry('risk:scanlock', 55)) !== 1) return; // one backend at a time
  const Event = require('../models/Event');
  const events = await Event.find(cursor ? { _id: { $gt: cursor } } : {}, { title: 1, description: 1, organizerName: 1, organizerEmail: 1, spamVerdict: 1, spamCleared: 1 }).sort({ _id: 1 }).limit(50).lean();
  for (const e of events) {
    const input = eventInput(e), r = judge(input), bad = r.bad;
    scan.checked++;
    // An admin already said a cleared event is real, so do not list it as spam again.
    if (bad < 0.5 || e.spamCleared) continue;
    const eventId = String(e._id);
    // Enforce first: events flagged by earlier rounds must still get blocked.
    const blocked = await enforceEvent(e);
    if (blocked && e.spamVerdict !== 'block') scan.blocked++;
    if (await Signal.exists({ eventId })) continue; // already listed or already reviewed
    await Signal.create({ ...input, eventId, label: r.label, risk: Math.round(bad * 100), action: blocked ? 'block' : 'flag', flagged: true, source: 'scan' });
    scan.flagged++;
  }
  if (events.length) cursor = events[events.length - 1]._id;
  if (events.length < 50) { cursor = null; scan.rounds++; }
  scan.lastRun = new Date(); scan.error = null;
}
setInterval(() => scanStep().catch(e => { scan.error = e.message; }), 60000).unref();

// Retrains by itself once a day when an admin has added lessons. One backend does it.
setInterval(async () => {
  try {
    const last = await Model.findOne({}, { createdAt: 1 }).sort({ createdAt: -1 });
    if (!(await Lesson.exists(last ? { createdAt: { $gt: last.createdAt } } : {}))) return;
    if ((await redis.incrWithExpiry('risk:trainlock', 82800)) === 1) await retrain();
  } catch (e) { console.warn('[risk] auto-train', e.message); }
}, 3600000).unref();

module.exports = { judge, eventInput, enforceEvent, assess, record, tagIp, untagIp, retrain, status: () => job, scan, Signal, Lesson, Model };
