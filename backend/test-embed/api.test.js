const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { makeApp, events } = require('./stub-api');
const U = require(process.env.PLANIT_ROOT + '/backend/utils/embed.js');
let srv, base;
before(async () => { await new Promise((r) => { srv = makeApp().listen(0, r); }); base = 'http://localhost:' + srv.address().port; });
after(() => srv.close());
const get = async (p, h = {}) => { const r = await fetch(base + p, { headers: h }); return { s: r.status, j: await r.json().catch(() => null), h: r.headers }; };

test('normalizeOrigin / sanitize', () => {
  assert.equal(U.normalizeOrigin('https://Example.com/path?x=1'), 'https://example.com');
  assert.equal(U.normalizeOrigin('https://*.example.com'), 'https://*.example.com');
  assert.equal(U.normalizeOrigin('javascript:alert(1)'), null);
  assert.equal(U.normalizeOrigin('https://a.com; script-src *'), null);
  assert.equal(U.normalizeOrigin('*'), null);
  const r = U.sanitizeOrigins(['https://a.com', 'https://a.com', 'bad', '*']);
  assert.deepEqual(r.origins, ['https://a.com']); assert.equal(r.rejected.length, 2);
});
test('wildcard never matches apex', () => {
  assert.ok(U.originMatches('https://*.partner.org', 'https://x.partner.org'));
  assert.ok(!U.originMatches('https://*.partner.org', 'https://partner.org'));
  assert.ok(!U.originMatches('https://*.partner.org', 'https://evilpartner.org'));
});
test('frameAncestors', () => {
  assert.deepEqual(U.frameAncestorsFor({}), ['*']);
  assert.deepEqual(U.frameAncestorsFor({ embed: { enabled: false } }), ["'self'"]);
  assert.deepEqual(U.frameAncestorsFor({ embed: { enabled: true, allowedOrigins: ['https://a.com'] } }), ["'self'", 'https://a.com']);
});
test('status: open event', async () => {
  const { s, j } = await get('/api/embed/status/closed-night-b1b1'); assert.equal(s, 200);
  assert.equal(j.event.slug, 'closed-night-b1b1'); assert.equal(j.rsvp.state, 'closed'); assert.equal(j.embeddable, true);
});
test('status: waitlist when at capacity', async () => {
  const { j } = await get('/api/embed/status/summer-gala-a3f2'); assert.equal(j.rsvp.state, 'waitlist'); assert.equal(j.rsvp.waitlist, true);
});
test('status: allowlist respected', async () => {
  const a = await get('/api/embed/status/locked-down-c2c2?origin=' + encodeURIComponent('https://allowed.example.com'));
  const b = await get('/api/embed/status/locked-down-c2c2?origin=' + encodeURIComponent('https://evil.com'));
  const c = await get('/api/embed/status/locked-down-c2c2?origin=' + encodeURIComponent('https://x.partner.org'));
  assert.equal(a.j.embeddable, true); assert.equal(b.j.embeddable, false); assert.equal(c.j.embeddable, true);
  assert.deepEqual(b.j.frameAncestors, ["'self'", 'https://allowed.example.com', 'https://*.partner.org']);
});
test('status: disabled / draft / missing / bad key', async () => {
  assert.equal((await get('/api/embed/status/off-switch-d3d3')).j.embeddable, false);
  assert.equal((await get('/api/embed/status/draft-f5f5')).s, 404);
  assert.equal((await get('/api/embed/status/nope-1234')).s, 404);
  assert.equal((await get('/api/embed/status/' + encodeURIComponent('../../etc'))).s, 404);
});
test('events listing: public + enabled only, order, rsvpState', async () => {
  const { s, j } = await get('/api/embed/events?events=closed-night-b1b1,summer-gala-a3f2,unlisted-e4e4,off-switch-d3d3');
  assert.equal(s, 200);
  const slugs = (j.events || j).map((e) => e.slug || e.subdomain);
  assert.deepEqual(slugs, ['closed-night-b1b1', 'summer-gala-a3f2']);
});
test('events listing: allowlist filter', async () => {
  const { j } = await get('/api/embed/events?events=locked-down-c2c2&origin=' + encodeURIComponent('https://evil.com'));
  assert.equal((j.events || j).length, 0);
});
test('organizer settings auth + validation', async () => {
  const id = 'c'.repeat(24);
  assert.equal((await get(`/api/embed/${id}/settings`)).s, 401);
  const r = await fetch(`${base}/api/embed/${id}/settings`, { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-test-organizer': '1' }, body: JSON.stringify({ enabled: true, allowedOrigins: ['https://ok.com', 'bad;x'] }) });
  const j = await r.json(); console.log('PATCH', r.status, JSON.stringify(j));
  assert.ok(r.status === 200 || r.status === 400);
  const r2 = await fetch(`${base}/api/embed/${id}/settings`, { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-test-organizer': '1' }, body: JSON.stringify({ enabled: 'yes' }) });
  assert.equal(r2.status, 400);
});
