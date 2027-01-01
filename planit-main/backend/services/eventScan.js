'use strict';
// Read-only sweep of one event, its organizer and every browser (vid/sid) tied to it.
const Event = require('../models/Event');
const Message = require('../models/Message');
const Poll = require('../models/Poll');
const File = require('../models/File');
const Invite = require('../models/Invite');
const RSVP = require('../models/RSVPSubmission');
const Participant = require('../models/EventParticipant');
const { getModel, decryptPayload } = require('../models/PlatformAnalytics');
const { Signal } = require('./botRisk');
const store = require('./modelStore');
const redis = require('./redisClient');
const { predict } = require('../botmodel/score');
const { emailProblem } = require('./emailCheck');

const RULES = [
  ['high', 'Attack string', /<script\b|<(svg|img|iframe)\b[^>]{0,200}\bon(load|error)\s*=|javascript:|union\s+(all\s+)?select\b|'\s*or\s*'1'\s*=\s*'1|\.\.\/\.\.\/|\/etc\/passwd|\$where\b/i],
  ['high', 'Possible phishing', /(verify|confirm|unlock|suspended).{0,40}(account|password|wallet)|seed phrase|gift ?card.{0,30}(send|buy|code)/i],
  ['medium', 'Scam wording', /free (crypto|money|bitcoin)|click here to (win|claim)|guaranteed (profit|returns?)|casino|viagra/i],
  ['medium', 'Suspicious link', /https?:\/\/(bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly|\d{1,3}(\.\d{1,3}){3}|[^\s/]*xn--)[^\s]*/i],
];
const RISKY_FILE = /\.(exe|scr|bat|cmd|com|msi|js|vbs|ps1|jar|apk|html?|svg|docm|xlsm|iso)$/i;
const rx = s => new RegExp(`^${String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
const LIMIT = 2000;

async function scanEvent(id) {
  const event = await Event.findById(id).select('+creatorIp +spamVerdict').lean();
  if (!event) return null;
  const eventId = String(event._id), findings = [], counts = {}, notes = [];
  const add = (severity, type, where, detail) => findings.push({ severity, type, where, detail: String(detail || '').slice(0, 200) });
  const model = store.current();
  if (!model) notes.push('No bot model loaded: only the rule checks ran.');

  const check = (where, text, ml) => {
    const t = String(text || '');
    if (!t.trim()) return;
    for (const [sev, type, re] of RULES) if (re.test(t)) add(sev, type, where, t);
    if (!model || !ml) return;
    const r = predict(model, { name: '', email: '', title: '', ...ml });
    const bad = r.label === 'normal' ? 1 - r.confidence : r.confidence;
    if (bad >= 0.9) add('medium', `Model says ${r.label === 'normal' ? 'junk' : r.label} (${Math.round(bad * 100)}%)`, where, t);
  };
  const load = async (name, Model) => {
    const rows = await Model.find({ eventId: event._id }).limit(LIMIT).lean();
    counts[name] = rows.length;
    if (rows.length === LIMIT) notes.push(`Only the first ${LIMIT} ${name} were scanned.`);
    return rows;
  };

  check('Event', `${event.title}\n${event.description || ''}`, { kind: 'event', name: event.organizerName || '', email: event.organizerEmail || '', title: event.title || '', text: event.description || '' });
  // Every other piece of text on the event, including pages, links and announcements.
  const walk = (v, path, depth = 0) => {
    if (typeof v === 'string') check(path, v);
    else if (v && typeof v === 'object' && depth < 6) for (const [k, x] of Object.entries(v)) {
      if (!/password|secret|hash|token|^_id$|^title$|^description$/i.test(k)) walk(x, `${path}.${k}`, depth + 1);
    }
  };
  for (const k of ['announcements', 'agenda', 'tasks', 'notes', 'expenses', 'rsvpPage', 'landingPage', 'hostBio', 'location', 'organizerName', 'participants', 'webhooks']) {
    if (event[k]) walk(JSON.parse(JSON.stringify(event[k])), k);
  }

  const [messages, polls, files, invites, rsvps, people] = await Promise.all([
    load('messages', Message), load('polls', Poll), load('files', File), load('invites', Invite), load('rsvps', RSVP), load('participants', Participant)]);
  messages.forEach(m => check(`Message by ${m.username}`, `${m.content}\n${m.metadata?.fileUrl || ''}`));
  polls.forEach(p => check('Poll', [p.question, ...(p.options || []).map(o => o.text)].join('\n')));
  files.forEach(f => {
    if (RISKY_FILE.test(f.originalName || f.filename || '')) add('high', 'Risky file type', `File by ${f.uploadedBy}`, f.originalName || f.filename);
    check('File name', f.originalName);
  });
  invites.forEach(i => check(`Invite ${i.guestEmail || i.guestName || ''}`, `${i.guestName || ''}\n${i.notes || ''}`));
  rsvps.forEach(r => {
    const name = `${r.firstName || ''} ${r.lastName || ''}`.trim();
    check(`RSVP by ${name}`, [name, r.guestNote, ...(r.customAnswers || []).map(a => a.answer)].join('\n'), r.guestNote ? { kind: 'rsvp', name, email: r.email || '', text: r.guestNote } : null);
  });
  people.forEach(p => check('Participant name', p.username));

  const emails = [...new Set([event.organizerEmail, ...rsvps.map(r => r.email)].filter(Boolean))];
  for (const e of emails.slice(0, 200)) {
    const problem = await emailProblem(e).catch(() => null);
    if (problem) add('medium', 'Bad email', e, problem);
  }

  // Browsers (vid) and their sessions (sid) seen on this event.
  const visitors = [], linked = new Set(), Analytics = getModel();
  if (!Analytics) notes.push('Analytics database unavailable: vid/sid tracing was skipped.');
  else {
    const vids = (await Analytics.distinct('visitorId', { linkedEventId: eventId })).filter(Boolean);
    if (vids.length > 100) notes.push(`Traced 100 of ${vids.length} visitors.`);
    for (const vid of vids.slice(0, 100)) {
      const rows = await Analytics.find({ visitorId: vid }).select('sessionId linkedEventId pii page payload').sort({ ts: -1 }).limit(500).lean();
      const identities = new Set(), sids = new Set(), others = new Set();
      for (const r of rows) {
        sids.add(r.sessionId);
        if (r.linkedEventId && r.linkedEventId !== eventId) { others.add(r.linkedEventId); linked.add(r.linkedEventId); }
        const p = r.pii && decryptPayload(r.pii);
        if (p) identities.add([p.name, p.email].filter(Boolean).join(' '));
        check(`Activity of visitor ${vid}`, `${r.page || ''}\n${r.payload ? JSON.stringify(r.payload) : ''}`);
      }
      identities.delete('');
      if (identities.size > 3) add('medium', 'Many identities on one browser', vid, [...identities].join(', '));
      if (others.size > 10) add('medium', 'Browser active across many events', vid, `${others.size} other events`);
      visitors.push({ vid, sids: [...sids], identities: [...identities], otherEvents: [...others] });
    }
  }

  // The organizer's other events, plus events those browsers touched.
  const or = [{ _id: { $in: [...linked].filter(x => /^[a-f0-9]{24}$/i.test(x)) } }];
  if (event.organizerEmail) or.push({ organizerEmail: rx(event.organizerEmail) });
  if (event.creatorIp) or.push({ creatorIp: event.creatorIp });
  if (['review', 'block'].includes(event.spamVerdict)) add('medium', 'Event has a spam verdict', 'Event', event.spamVerdict);
  const related = await Event.find({ _id: { $ne: event._id }, $or: or }).select('title description organizerEmail +spamVerdict').limit(200).lean();
  related.forEach(e => {
    check(`Related event ${e._id}`, `${e.title}\n${e.description || ''}`);
    if (['review', 'block'].includes(e.spamVerdict)) add('medium', 'Related event has a spam verdict', String(e._id), `${e.title}: ${e.spamVerdict}`);
  });

  const who = [{ eventId }];
  if (event.organizerEmail) who.push({ email: event.organizerEmail });
  if (event.creatorIp) who.push({ ip: event.creatorIp });
  (await Signal.find({ flagged: true, verdict: { $ne: 'real' }, $or: who }).limit(100).lean())
    .forEach(s => add(s.action === 'block' ? 'high' : 'medium', `Bot Defense ${s.action} (risk ${s.risk})`, s.ref || s.ip || 'scan', s.title || s.text || s.label));
  if (event.creatorIp && await redis.get(`risk:tag:${event.creatorIp}`)) add('high', 'Organizer IP is tagged as spam', event.creatorIp, '');

  const order = { high: 0, medium: 1 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  return {
    scannedAt: new Date(), event: { id: eventId, title: event.title, organizer: event.organizerEmail, ip: event.creatorIp },
    counts: { ...counts, visitors: visitors.length, relatedEvents: related.length },
    notes, total: findings.length, findings: findings.slice(0, 500), visitors,
  };
}
module.exports = { scanEvent };
