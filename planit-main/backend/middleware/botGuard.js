'use strict';
// Judges what a request does, not what it claims to be. Feeds the existing
// warn -> tarpit -> temporary ban system in security.js.
const redis = require('../services/redisClient');
const { addWarn, ban } = require('./security');
const { realIp } = require('./realIp');
const { isAdminRequest } = require('../services/adminBypass');
const { emailProblem } = require('../services/emailCheck');
const { botAlert } = require('../services/botAlert');
const { assess, record, judge } = require('../services/botRisk');
const { readIds } = require('../services/identityService');
const { block } = require('../services/blocked');
const { setting } = require('../services/settings');
const { draftFrom } = require('../services/allowLink');

const ATTACK = /<script\b|<(svg|img|iframe)\b[^>]{0,200}\bon(load|error)\s*=|union\s+(all\s+)?select\b|'\s*or\s*'1'\s*=\s*'1|\.\.\/\.\.\/|\/etc\/passwd|\$where\b/i;
const TOOL_UA = /headlesschrome|playwright|puppeteer|python-requests|python-httpx|aiohttp|scrapy|curl\/|wget\/|go-http-client|strix/i;
const LIMITS = [ // [name, path under /api, max-per-IP setting, seconds]
  ['create', /^\/events\/?$/i, 'form.createPerHour', 3600], // i: Express routes ignore case
  ['rsvp', /^\/rsvp\/[^/]+\/submit\/?$/i, 'form.rsvpPer10Min', 600],
];

const count = (key, ttl) => redis.incrWithExpiry(key, ttl);
const warn = (ip, why) => addWarn(ip, why).catch(() => {});

// Events under 24 hours old (the id carries its creation time) can only do so much.
const NEW_LIMITS = [['announcements', 'form.newAnnouncements'], ['invites', 'form.newInvites'], ['invites/import-csv', 'form.newImports']];
const used = async key => Number(await redis.get(key)) || 0;
// Counted only when the request succeeds, so junk cannot use up someone's quota.
const countSuccess = (res, key, ttl) => res.on('finish', () => {
  if (res.statusCode < 300) count(key, ttl).catch(() => {});
});

const REJECTED = 'Our automated security measures flagged this action as spam or bot activity, so it was not completed. If you are a real person, email planit.userhelp@gmail.com';
const formInput = (kind, b = {}) => {
  const str = v => typeof v === 'string' ? v : '';
  return kind === 'create'
    ? { kind: 'event', name: str(b.organizerName), email: str(b.organizerEmail), title: str(b.title), text: str(b.description) }
    : { kind: 'rsvp', name: `${str(b.firstName)} ${str(b.lastName)}`.trim(), email: str(b.email), title: '', text: str(b.guestNote) };
};

async function botGuard(req, res, next) {
  const form = req.method === 'POST' && LIMITS.find(l => l[1].test(req.path));
  if (await isAdminRequest(req)) {
    req.isBotExempt = true;
    // Admins skip limits and bans, but junk typed into a public form is still junk.
    // (The site attaches a logged-in admin's token to these forms.)
    if (form && setting('bot.blocking') && judge(formInput(form[0], req.body)).junk) return res.status(400).json({ error: REJECTED + '.' });
    return next();
  }
  const ids = readIds(req);
  // A browser an admin flagged cannot submit forms, whatever address it uses.
  if (form && ids && await redis.get(`sec:vid:${ids.vid}`)) return res.status(403).json({ error: REJECTED + '.' });
  // The model judges what was typed, so it does not depend on knowing the IP.
  if (form) {
    const b = req.body || {};
    const input = formInput(form[0], b);
    // The first request only asks for the human check, so score the one that carries it.
    input.target = req.path; // the same guest may RSVP to several events
    if (b.turnstileToken || process.env.TURNSTILE_ENABLED === 'false') try {
      const ip = realIp(req);
      const result = await assess(ip, input, { toolAgent: TOOL_UA.test(req.get('user-agent') || ''), noLanguage: !req.get('accept-language') });
      let eventId;
      if (result.action === 'block') result.ref = 'PI-' + require('crypto').randomBytes(4).toString('hex').toUpperCase();
      const json = res.json.bind(res);
      res.json = body => { eventId = body?.event?.id || body?.event?._id; return json(body); };
      res.on('finish', () => {
        // A blocked creation also keeps its other details, so an admin can allow it later.
        const draft = result.action === 'block' && input.kind === 'event' ? draftFrom(req) : undefined;
        if (result.action === 'block' || res.statusCode < 300) record(ip, input, result, eventId && String(eventId), ids, draft).catch(() => {});
      });
      if (result.action === 'block') {
        return res.status(400).json({ error: REJECTED + ' and quote ' + result.ref + '.' });
      }
    } catch (err) { console.warn('[risk]', err.message); }
  }
  // Without MESH_SECRET every user looks like the router, so do not ban anyone.
  if (!process.env.MESH_SECRET) return next();
  if (req.method === 'OPTIONS' || /^\/(mesh|health|uptime)/.test(req.path)) return next();
  try {
    const ip = realIp(req);
    const limit = req.method === 'POST' && LIMITS.find(l => l[1].test(req.path));

    // The first "please verify" reply is normal, so it is not a strike.
    const firstPrompt = limit && !req.body?.turnstileToken;
    res.on('finish', async () => {
      try {
        if ((res.statusCode === 401 || res.statusCode === 403) && !firstPrompt) {
          if ((await count(`bg:deny:${ip}`, 600)) % 15 === 0) warn(ip, 'repeated access denials');
        } else if (res.statusCode === 429) {
          if ((await count(`bg:429:${ip}`, 600)) % 5 === 0) warn(ip, 'keeps hitting rate limits');
        }
      } catch { /* never break a request */ }
    });

    let url = req.originalUrl;
    try { url = decodeURIComponent(url); } catch { /* keep raw */ }
    if (ATTACK.test(url) || ATTACK.test(JSON.stringify(req.body || {}))) {
      warn(ip, `attack string on ${req.path.slice(0, 80)}`);
      return res.status(400).json({ error: 'Request rejected.' });
    }
    if (req.method === 'POST') {
      const m = req.path.match(/^\/events\/([a-f0-9]{24})\/(announcements|invites|invites\/import-csv)\/?$/i);
      if (m && Date.now() - parseInt(m[1].slice(0, 8), 16) * 1000 < 86400000) {
        const [kind, max] = NEW_LIMITS.find(l => l[0] === m[2].toLowerCase()), key = `bg:new:${m[1]}:${kind}`;
        if (await used(key) >= setting(max)) return res.status(429).json({ error: 'New events have a daily limit for this. Try again tomorrow.' });
        countSuccess(res, key, 86400);
      }
    }
    if (limit) {
      const email = limit[0] === 'create' ? req.body?.organizerEmail : req.body?.email;
      const problem = email && await emailProblem(email);
      if (problem) return res.status(400).json({ error: problem });
      if (limit[0] === 'create') {
        if (await used('bg:spike') >= setting('form.eventSpike')) {
          if ((await count('bg:spike:alert', 3600)) === 1) botAlert('PlanIt paused new events: unusual creation spike.');
          return res.status(429).json({ error: 'Event creation is busy. Try again in an hour.' });
        }
        countSuccess(res, 'bg:spike', 3600);
      }
      if (TOOL_UA.test(req.get('user-agent') || '')) {
        await ban(ip, 'automation tool submitting a public form');
        return res.status(403).json({ error: 'Automated requests are not allowed.' });
      }
      if ((await count(`bg:${limit[0]}:${ip}`, limit[3])) > setting(limit[2])) {
        const left = await redis.ttl(`bg:${limit[0]}:${ip}`);
        return block(req, res, { code: 'form_limit', error: 'Too many attempts. Try again later.',
          reason: 'This form was submitted too many times.', retryAfter: left > 0 ? left : limit[3] });
      }
    }
  } catch (err) { console.warn('[botGuard]', err.message); }
  next();
}
// Express 4 does not catch a rejected async middleware: the request would never be
// answered. Log it and let the request through, as the inner catch already does.
const safeBotGuard = (req, res, next) => botGuard(req, res, next).catch(err => {
  console.error('[botGuard] crashed:', err.stack || err);
  if (!res.headersSent) next();
});

module.exports = { botGuard: safeBotGuard };
