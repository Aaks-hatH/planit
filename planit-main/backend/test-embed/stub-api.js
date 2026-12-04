// Fake backend for tests: the REAL routes/embed.js + utils, with Mongo models replaced by in-memory fixtures.
const path = require('path');
const Module = require('module');
const ROOT = path.resolve(process.env.PLANIT_ROOT, 'backend');
const express = require('express');
const cors = require('cors');

const future = (d) => new Date(Date.now() + d * 86400000);
const events = [
  { _id: 'a'.repeat(24), subdomain: 'summer-gala-a3f2', title: 'Summer Gala', description: 'A lovely evening under the stars with music and food.', date: future(10), timezone: 'America/New_York', location: 'Pier 17, NYC', status: 'active', eventType: 'standard', themeColor: '#e11d48', maxParticipants: 50, participants: [{ username: 'a' }, { username: 'b' }], tags: ['music', 'party'], coverImage: null, settings: { isPublic: true }, landingPage: { joinMode: 'rsvp', ctaLabel: '' }, rsvpPage: { enabled: true, accessMode: 'open', capacityLimit: 3, enableWaitlist: true, showGuestCount: true } },
  { _id: 'b'.repeat(24), subdomain: 'closed-night-b1b1', title: 'Closed Night', description: 'x', date: future(3), timezone: 'UTC', location: 'Secret', status: 'active', eventType: 'rsvpOnly', maxParticipants: 0, participants: [], tags: ['music'], settings: { isPublic: true }, landingPage: { joinMode: 'rsvp' }, rsvpPage: { enabled: true, accessMode: 'closed' } },
  { _id: 'c'.repeat(24), subdomain: 'locked-down-c2c2', title: 'Locked Down', description: 'x', date: future(5), timezone: 'UTC', location: 'Here', status: 'active', eventType: 'standard', maxParticipants: 2, participants: [{ username: 'a' }, { username: 'b' }], tags: [], embed: { enabled: true, allowedOrigins: ['https://allowed.example.com', 'https://*.partner.org'] }, settings: { isPublic: true }, landingPage: { joinMode: 'space' }, rsvpPage: { enabled: true, accessMode: 'open' } },
  { _id: 'd'.repeat(24), subdomain: 'off-switch-d3d3', title: 'Embedding Off', description: 'x', date: future(6), timezone: 'UTC', location: 'Here', status: 'active', eventType: 'standard', embed: { enabled: false, allowedOrigins: [] }, participants: [], settings: { isPublic: true }, landingPage: { joinMode: 'rsvp' }, rsvpPage: { enabled: true, accessMode: 'open' } },
  { _id: 'e'.repeat(24), subdomain: 'unlisted-e4e4', title: 'Unlisted', description: 'x', date: future(7), timezone: 'UTC', location: 'Here', status: 'active', eventType: 'standard', participants: [], settings: { isPublic: false }, landingPage: { joinMode: 'rsvp' }, rsvpPage: { enabled: true, accessMode: 'open' } },
  { _id: 'f'.repeat(24), subdomain: 'draft-f5f5', title: 'Draft', date: future(7), status: 'draft', participants: [], settings: { isPublic: true } },
];
const yesCounts = { ['a'.repeat(24)]: 3 };   // Summer Gala is at capacity (3/3) → waitlist
const calls = { find: [] };
const ids = (s) => String(s);

const chain = (rows) => { const c = { select: () => c, sort: () => c, limit: () => c, lean: async () => rows }; return c; };
const EventStub = {
  findOne: (q) => chain((() => { const m = events.find((e) => (q._id ? ids(e._id) === q._id : e.subdomain === q.subdomain)); return m ? m : null; })()),
  find: (q) => { calls.find.push(q); let rows = events.filter((e) => e.settings?.isPublic && e.status === 'active' && e.embed?.enabled !== false); if (q.subdomain?.$in) rows = rows.filter((e) => q.subdomain.$in.includes(e.subdomain)); if (q.tags) rows = rows.filter((e) => (e.tags || []).includes(q.tags)); return chain(rows); },
  findByIdAndUpdate: (id, upd) => { const e = events.find((x) => ids(x._id) === ids(id)); for (const [k, v] of Object.entries(upd.$set)) { const [a, b] = k.split('.'); e[a] = e[a] || {}; e[a][b] = v; } return chain(e); },
};
const stubs = {
  'models/Event': EventStub,
  'models/Blocklist': { findOne: () => ({ lean: async () => null }) },
  'models/RSVPSubmission': {
    countDocuments: async (q) => yesCounts[ids(q.eventId)] || 0,
    aggregate: async () => Object.entries(yesCounts).map(([k, n]) => ({ _id: k, n })),
  },
  'middleware/auth': { verifyOrganizer: (req, res, next) => { if (req.headers['x-test-organizer'] !== '1') return res.status(401).json({ error: 'no' }); req.event = events.find((e) => ids(e._id) === req.params.eventId); next(); }, invalidateEventCache: () => {} },
  'middleware/rateLimiter': { availabilityLimiter: (req, res, next) => next() },
};
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (parent && request.startsWith('../') ) {
    const abs = path.resolve(path.dirname(parent.filename), request);
    const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
    if (stubs[rel]) return `stub:${rel}`;
  }
  return origResolve.call(this, request, parent, ...rest);
};
for (const [k, v] of Object.entries(stubs)) { const m = new Module(`stub:${k}`); m.exports = v; m.loaded = true; require.cache[`stub:${k}`] = m; }

const embedRouter = require(path.join(ROOT, 'routes/embed.js'));

function makeApp({ corsOrigins = [] } = {}) {
  const app = express();
  app.use(cors({ origin: (o, cb) => (!o || corsOrigins.includes(o) ? cb(null, true) : cb(new Error('Not allowed by CORS'))), credentials: true }));
  app.use(express.json());
  app.use('/api/embed', embedRouter);
  // minimal copies of the public pages the embed iframes read
  app.get('/api/events/public/landing/:key', (req, res) => {
    const e = events.find((x) => x.subdomain === req.params.key && x.settings?.isPublic);
    if (!e) return res.status(404).json({ error: 'Not found' });
    res.json({ event: { id: e._id, subdomain: e.subdomain, title: e.title, description: e.description, date: e.date, timezone: e.timezone, location: e.location, organizerName: 'Alex Host', coverImage: null, themeColor: e.themeColor || null, tags: e.tags || [], maxParticipants: e.maxParticipants, participantCount: (e.participants || []).length, status: e.status, eventType: e.eventType, joinTarget: e.landingPage?.joinMode === 'space' ? 'space' : (e.rsvpPage?.accessMode === 'closed' ? 'closed' : 'rsvp'), hideBranding: false,
      landing: { tagline: 'An evening to remember', ctaLabel: '', hostBio: 'Alex has hosted 40 events.', contactEmail: 'alex@example.com', highlights: [{ icon: 'music', title: 'Live band', text: 'Three sets' }, { icon: 'utensils', title: 'Dinner', text: 'Included' }], sections: [{ title: 'Dress code', body: 'Smart casual.' }], faqs: [{ q: 'Is parking available?', a: 'Yes, on site.' }], links: [{ label: 'Venue', url: 'https://example.com/venue' }, { label: 'bad', url: 'javascript:alert(1)' }] },
      agenda: [{ id: '1', time: '6:00 PM', title: 'Doors open', description: '' }, { id: '2', time: '7:00 PM', title: 'Dinner', description: 'Three courses' }] } });
  });
  app.get('/api/rsvp/:slug/page', (req, res) => {
    const e = events.find((x) => x.subdomain === req.params.slug);
    if (!e) return res.status(404).json({ error: 'nf' });
    res.json({ eventId: e._id, subdomain: e.subdomain, title: e.title, rawTitle: e.title, description: e.description, date: e.date, timezone: e.timezone, location: e.location, rsvpPage: { enabled: true, accessMode: 'open', backgroundStyle: 'dark', fontStyle: 'modern', accentColor: '#6366f1', allowYes: true, allowMaybe: true, allowNo: true, maxPlusOnes: 2 }, rsvpPageConfig: { accentColor: '#6366f1', sections: [{ id: 's1', type: 'rsvpForm' }] }, coverUrlsById: {}, requiresPassword: false });
  });
  app.post('/api/rsvp/:slug/track-view', (req, res) => res.json({ ok: true }));
  app.post('/api/rsvp/:slug/submit', (req, res) => res.status(201).json({ success: true, status: 'confirmed', editToken: 'tok123', message: 'Your RSVP has been confirmed.', ticket: null }));
  app.use((err, req, res, next) => res.status(500).json({ error: err.message }));
  return app;
}
module.exports = { makeApp, events, calls };
if (require.main === module) { const port = process.env.PORT || 5000; makeApp({ corsOrigins: (process.env.CORS || '').split(',') }).listen(port, () => console.log('stub api on', port)); }
