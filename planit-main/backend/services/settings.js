'use strict';
// Non-secret limits. Stored encrypted in MongoDB and edited from /admin/secure.
// On first boot the record is seeded from the old env vars / defaults; after that the database wins.
// Secrets (keys, passwords, tokens, connection strings) stay in env vars and never go here.
const mongoose = require('mongoose');
const { seal, open } = require('./secureStore');

const DEFS = [];
const add = (group, key, label, def, min, max, env) => DEFS.push({ group, key, label, def, min, max, env });

add('Bot defense', 'bot.blocking', 'Block high-risk submissions (off = only flag them)', true);
add('Bot defense', 'bot.blockAt', 'Model confidence needed to block on its own', 0.97, 0.8, 1);
add('Bot defense', 'bot.blockRisk', 'Risk score that blocks', 50, 20, 100);
add('Bot defense', 'bot.waveBlockRisk', 'Risk score that blocks during an attack wave', 40, 20, 100);
add('Bot defense', 'bot.waveCount', 'Blocks in 15 min that count as a wave', 20, 1, 10000);
add('Bot defense', 'bot.flagRisk', 'Risk score that flags for review', 30, 1, 100);
add('Bot defense', 'bot.freeEvents', 'Events per hour per IP before risk rises', 3, 1, 1000);
add('Bot defense', 'bot.freeRsvps', 'RSVPs per hour per IP before risk rises', 30, 1, 10000);
add('Bot defense', 'bot.strikesToTag', 'Blocked attempts before an IP is tagged', 3, 1, 100);
add('Bot defense', 'bot.strikesToBan', 'Blocked attempts before an IP is banned', 6, 2, 200);

add('Public forms', 'form.createPerHour', 'Create-event submissions per IP per hour', 10, 1, 1000);
add('Public forms', 'form.rsvpPer10Min', 'RSVP submissions per IP per 10 minutes', 60, 1, 10000);
add('Public forms', 'form.eventSpike', 'Site-wide new events per hour before pausing', 40, 5, 100000, 'EVENT_SPIKE_PER_HOUR');
add('Public forms', 'form.newAnnouncements', 'Announcements per day for a new event', 10, 1, 1000);
add('Public forms', 'form.newInvites', 'Invites per day for a new event', 200, 1, 100000);
add('Public forms', 'form.newImports', 'CSV imports per day for a new event', 2, 1, 100);

add('Traffic guard', 'guard.banMinutes', 'First ban length (minutes)', 30, 1, 10080, 'SECURITY_BAN_MINUTES');
add('Traffic guard', 'guard.rapidWindow', 'Rapid-request window (seconds)', 10, 1, 3600, 'SECURITY_WARN_WINDOW_S');
add('Traffic guard', 'guard.rapidCount', 'Identical requests in the window before a warning', 25, 5, 10000, 'SECURITY_WARN_THRESHOLD');
add('Traffic guard', 'guard.warnsToBan', 'Warnings before a ban', 5, 2, 1000, 'SECURITY_BAN_THRESHOLD');
add('Traffic guard', 'guard.tarpitMaxSeconds', 'Longest tarpit delay (seconds)', 120, 0, 300, 'TARPIT_MAX_DELAY_S');
add('Traffic guard', 'guard.abuseScore', 'AbuseIPDB score that pre-bans', 75, 25, 100, 'ABUSEIPDB_BLOCK_SCORE');

add('Rate limits', 'rate.api', 'API requests per IP per window', 10000, 100, 1000000, 'RATE_LIMIT_MAX');
add('Rate limits', 'rate.auth', 'Sign-in attempts per 15 min', 20, 3, 1000);
add('Rate limits', 'rate.upload', 'File uploads per hour', 20, 1, 1000);
add('Rate limits', 'rate.createEvent', 'Events created per hour (strict limiter)', 3, 1, 1000);
add('Rate limits', 'rate.chat', 'Chat requests per minute', 30, 5, 1000);
add('Rate limits', 'rate.join', 'Event joins per 10 min', 30, 3, 10000);
add('Rate limits', 'rate.reserve', 'Reservations per hour', 10, 1, 1000);
add('Rate limits', 'rate.availability', 'Availability checks per minute', 60, 5, 10000);
add('Rate limits', 'rate.inviteLookup', 'Invite code lookups per 15 min', 30, 3, 1000);
add('Rate limits', 'rate.eventPassword', 'Event password tries per 15 min', 10, 3, 100);
add('Rate limits', 'rate.clonePerHour', 'Clone requests per hour', 10, 1, 1000);
add('Rate limits', 'rate.bugReport', 'Bug reports per hour', 5, 1, 1000);
add('Rate limits', 'rate.careerApply', 'Job applications per hour', 6, 1, 1000);
add('Rate limits', 'rate.uptimeReport', 'Outage reports per hour', 3, 1, 1000);
add('Rate limits', 'rate.payment', 'Support payment attempts per hour', 12, 1, 1000);
add('Rate limits', 'rate.wlSetup', 'White-label setup attempts per hour', 8, 1, 1000);
add('Rate limits', 'rate.mcpCreate', 'MCP event creations per hour', 10, 1, 1000);
add('Rate limits', 'rate.embedVisitor', 'Embed requests per visitor window', 60, 5, 100000, 'EMBED_VISITOR_LIMIT');

add('Lockouts', 'lock.adminAttempts', 'Failed admin logins before lockout', 5, 3, 50);
add('Lockouts', 'lock.wlAttempts', 'Failed partner-portal logins before lockout', 5, 3, 50);
add('Lockouts', 'lock.rsvpPasswordIp', 'Wrong RSVP passwords per IP per 15 min', 20, 3, 1000);
add('Lockouts', 'lock.rsvpPasswordAll', 'Wrong RSVP passwords per event per 15 min', 300, 10, 100000);
add('Lockouts', 'lock.rsvpEdit', 'Wrong RSVP edit passwords per 15 min', 100, 5, 10000);
add('Lockouts', 'lock.eventPassword', 'Wrong event passwords per event per 15 min', 100, 5, 10000);
add('Lockouts', 'lock.staffPinUser', 'Wrong staff PINs per account per 15 min', 10, 3, 100);
add('Lockouts', 'lock.staffPinEvent', 'Wrong staff PINs per event per 15 min', 50, 5, 1000);
add('Lockouts', 'lock.override', 'Wrong manager overrides per 15 min', 5, 3, 100);

add('Events and chat', 'event.clones', 'Clones allowed per event', 2, 1, 100, 'EVENT_CLONE_LIMIT');
add('Events and chat', 'chat.socketPerMinute', 'Live chat messages per connection per minute', 30, 6, 1000);

add('Spam scoring', 'spam.review', 'Spam score sent to review', 30, 1, 100);
add('Spam scoring', 'spam.block', 'Spam score blocked', 60, 20, 100);
add('Spam scoring', 'spam.ipEventSoft', 'Events per IP per day: soft limit', 3, 1, 1000);
add('Spam scoring', 'spam.ipEventHard', 'Events per IP per day: hard limit', 8, 2, 1000);
add('Spam scoring', 'spam.fpEventSoft', 'Events per fingerprint (3 days): soft limit', 5, 1, 1000);
add('Spam scoring', 'spam.fpEventHard', 'Events per fingerprint (3 days): hard limit', 12, 2, 1000);
add('Spam scoring', 'spam.rsvpSoft', 'RSVPs per IP per hour: soft limit', 3, 1, 10000);
add('Spam scoring', 'spam.rsvpHard', 'RSVPs per IP per hour: hard limit', 8, 2, 10000);

const byKey = new Map(DEFS.map(d => [d.key, d]));
function fallback(d) {
  if (d.key === 'bot.blocking') return process.env.MODEL_MODE !== 'log';
  const n = d.env ? Number(process.env[d.env] || NaN) : NaN;
  return Number.isFinite(n) ? n : d.def;
}
function valid(d, v) {
  if (typeof d.def === 'boolean') return typeof v === 'boolean';
  return typeof v === 'number' && Number.isFinite(v) && v >= d.min && v <= d.max
    && (!Number.isInteger(d.def) || Number.isInteger(v));
}

const Settings = mongoose.model('SecureSettings', new mongoose.Schema({ _id: String, blob: Buffer, v: Number, by: String }, { timestamps: true }));
let values = {}, version = 0;

// Synchronous and always answers, so limiters work before the database is connected.
const setting = key => (key in values ? values[key] : fallback(byKey.get(key)));
const all = () => Object.fromEntries(DEFS.map(d => [d.key, setting(d.key)]));

async function load() {
  if (mongoose.connection.readyState !== 1) return;
  const head = await Settings.findById('limits', { v: 1 }).lean();
  if (!head) {
    await Settings.updateOne({ _id: 'limits' }, { $setOnInsert: { blob: seal('settings', all()), v: 1, by: 'first boot' } }, { upsert: true });
    return load();
  }
  if (head.v === version) return;
  const doc = await Settings.findById('limits').lean();
  values = open('settings', doc.blob); // throws if tampered with; the last good values stay in use
  version = doc.v;
}

async function save(changes, by, expectedVersion) {
  await load();
  for (const [k, v] of Object.entries(changes)) {
    const d = byKey.get(k);
    if (!d || !valid(d, v)) throw Object.assign(new Error(`Invalid value for ${d ? d.label : k}.`), { status: 400 });
  }
  const next = { ...all(), ...changes };
  for (const [soft, hard] of [['bot.flagRisk', 'bot.waveBlockRisk'], ['bot.waveBlockRisk', 'bot.blockRisk'], ['bot.strikesToTag', 'bot.strikesToBan'],
    ['spam.review', 'spam.block'], ['spam.ipEventSoft', 'spam.ipEventHard'], ['spam.fpEventSoft', 'spam.fpEventHard'], ['spam.rsvpSoft', 'spam.rsvpHard']]) {
    // Checked only when one of the pair is being changed, so an odd old env value cannot block every save.
    if ((soft in changes || hard in changes) && next[soft] > next[hard]) {
      throw Object.assign(new Error(`"${byKey.get(soft).label}" cannot be higher than "${byKey.get(hard).label}".`), { status: 400 });
    }
  }
  const r = await Settings.updateOne({ _id: 'limits', v: expectedVersion }, { $set: { blob: seal('settings', next), by }, $inc: { v: 1 } });
  if (!r.modifiedCount) throw Object.assign(new Error('Settings changed elsewhere. Reload and try again.'), { status: 409 });
  await load();
}

function start() {
  const run = () => load().catch(e => console.error('[settings] load failed:', e.message));
  if (mongoose.connection.readyState === 1) run(); else mongoose.connection.once('connected', run);
  setInterval(run, 15000).unref(); // every backend picks up a change within 15 s
}

module.exports = { DEFS, setting, all, load, save, start, version: () => version };
