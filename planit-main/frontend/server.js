/**
 * frontend/server.js
 *
 * You're on Render, not Vercel — Render's "Static Site" tier serves files
 * straight off disk with no way to run code per request, so there's no
 * equivalent of Vercel's Edge Middleware/serverless functions to hook into.
 * This file replaces that: it's a small Express server that serves the same
 * Vite build (dist/) a static site would, and additionally gives known
 * link-preview bots (WhatsApp, iMessage, Slack, Discord, etc.) a version of
 * index.html with the real per-page title/description/image baked in.
 *
 * THIS MEANS A DEPLOYMENT CHANGE ON RENDER: the frontend needs to be a
 * "Web Service", not a "Static Site" (Static Sites can't run this file at
 * all). In the Render dashboard for the frontend service:
 *   Build Command:  npm install && npm run build
 *   Start Command:  npm run start
 * (package.json's "start" script now runs `node server.js`.) Everything
 * else — env vars, custom domain, auto-deploy on push — carries over
 * unchanged; you're just switching which Render product runs the same repo.
 *
 * Why this is needed at all: index.html is one static file with one fixed
 * title and one fixed set of og/twitter meta tags. React updates
 * document.title and <meta> tags client-side after main.jsx boots (see
 * App.jsx's <PageTitle/>, RSVPPage.jsx's title effect, Blog.jsx's setMeta
 * calls) — that's enough for a real browser tab, but link-preview crawlers
 * fetch the raw HTML ONCE and never run JavaScript, so they only ever saw
 * the one generic "PlanIt — Free Event Planning..." block that was always
 * in index.html, no matter what page the link actually pointed to.
 *
 * Real visitors are unaffected: this only intercepts requests whose
 * User-Agent matches a known bot, and only for paths that have a resolver
 * in shareMeta.js — everyone else gets the exact same static SPA shell as
 * before, at the same speed. PlanIt branding stays; only the title,
 * description and image become page-specific, same as any other website.
 */
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { matchShareRoute } from './shareMeta.js';
import { fetchPost, fetchPosts, buildPostPage, buildIndexPage, buildNotFoundPage } from './blogPrerender.js';
import { fetchJobs, buildCareersIndexPage, buildJobPage } from './careersPrerender.js';
import { loadHelpIndex, resolveHelp, buildHelpArticlePage, buildHelpIndexPage, addHelpToSitemap } from './helpPrerender.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

const PORT = process.env.PORT || 3000;
const API_BASE = (process.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

// VITE_API_URL is normally a Vite *build-time* variable baked into the
// client bundle via import.meta.env — but this file is a Node server
// reading it at RUNTIME via process.env, which only works if it's also set
// as a regular environment variable on whatever is running this process
// (e.g. the Render dashboard's Environment tab for this Web Service, not
// just a build arg). If it's missing here, every bot-preview resolve in
// shareMeta.js silently fails (getJSON catches the fetch error and returns
// null) and every page — including RSVP links — quietly falls back to the
// generic homepage tags baked into index.html. That failure was otherwise
// invisible outside of a per-request console.warn, so surface it loudly
// once at boot instead.
if (API_BASE.includes('localhost')) {
  console.warn(
    `[frontend] WARNING: API_BASE resolved to "${API_BASE}" — VITE_API_URL is not set in this ` +
    'process\'s runtime environment. Bot-preview meta injection (shareMeta.js) will fail for ' +
    'every request until VITE_API_URL is set on this service (not just at build time).'
  );
}

// Known link-preview / unfurl bots. If a platform's preview isn't picking up
// the new tags, check the request's User-Agent in Render's logs and add it
// here. Intentionally doesn't try to catch generic search crawlers
// (Googlebot etc.) — those already get index.html's default SEO tags.
const BOT_UA_RE = /(facebookexternalhit|WhatsApp|Twitterbot|Slackbot|TelegramBot|Discordbot|LinkedInBot|SkypeUriPreview|Pinterest|redditbot|Applebot|iMessage|vkShare|Embedly|Iframely|SnapchatAds|Bitrix)/i;

// Search-engine and AI crawlers. Unlike the link-preview bots above, these
// don't just need a title: they need the page content itself in the HTML, because
// many of them never run JavaScript (and Google runs it late). Blog pages get a
// fully pre-rendered version for these (see blogPrerender.js). Add new crawlers here.
const SEARCH_CRAWLER_RE = /(Googlebot|Google-InspectionTool|GoogleOther|AdsBot-Google|Storebot-Google|bingbot|BingPreview|msnbot|DuckDuckBot|YandexBot|Baiduspider|Slurp|Sogou|Qwantify|SeznamBot|GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Bytespider|Amazonbot|cohere-ai|meta-externalagent)/i;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function setMetaTag(html, attr, key, content) {
  const re = new RegExp(`<meta[^>]*${attr}=["']${key}["'][^>]*>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  // Function replacers: '$&' / '$1' inside an event title must not be treated as replacement patterns.
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`);
}

function injectMeta(html, { title, description, image, url, type }) {
  let out = html;
  if (title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(title)}</title>`);
    out = setMetaTag(out, 'property', 'og:title', title);
    out = setMetaTag(out, 'name', 'twitter:title', title);
  }
  if (description) {
    out = setMetaTag(out, 'name', 'description', description);
    out = setMetaTag(out, 'property', 'og:description', description);
    out = setMetaTag(out, 'name', 'twitter:description', description);
  }
  if (image) {
    out = setMetaTag(out, 'property', 'og:image', image);
    out = setMetaTag(out, 'name', 'twitter:image', image);
  }
  if (type) out = setMetaTag(out, 'property', 'og:type', type);
  if (url) {
    out = setMetaTag(out, 'property', 'og:url', url);
    const canonRe = /<link[^>]*rel=["']canonical["'][^>]*>/i;
    const canonTag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
    out = canonRe.test(out) ? out.replace(canonRe, () => canonTag) : out.replace('</head>', () => `    ${canonTag}\n  </head>`);
  }
  return out;
}

// Bakes the branded title + event brand into the HTML for real visitors so the
// browser tab and the loading screen show the event's name from the first paint
// (read back by src/utils/eventBrand.js via window.__PLANIT_PRELOAD__).
function injectPreload(html, preload) {
  const json = JSON.stringify(preload)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const tag = `    <script>window.__PLANIT_PRELOAD__=${json};</script>\n  </head>`;
  return html.replace('</head>', () => tag); // function form: '$' in event names must not be treated as a replacement pattern
}

const HUMAN_RESOLVE_TIMEOUT_MS = 1500; // never make a real visitor wait long for a title

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true); // Render sits behind its own proxy/TLS terminator

// /sitemap.xml — live, not the static file in public/. The static copy only listed
// the blog posts that existed when it was written, so every new post was invisible
// to search engines. This proxies the backend's dynamic sitemap (static pages + every
// non-deleted blog post) with a 1-hour cache, and falls back to the static file if the
// backend is unreachable. Registered BEFORE express.static so the static file can't win.
let sitemapCache = { xml: null, expiresAt: 0 };
app.get('/sitemap.xml', async (req, res) => {
  try {
    if (sitemapCache.xml && sitemapCache.expiresAt > Date.now()) {
      res.set('Cache-Control', 'public, max-age=3600');
      return res.type('application/xml').send(sitemapCache.xml);
    }
    const r = await fetch(`${API_BASE}/sitemap.xml`, {
      headers: { 'User-Agent': 'PlanIt-Sitemap/1.0 (+https://planitapp.onrender.com)' },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const xml = addHelpToSitemap(await r.text(), loadHelpIndex(DIST_DIR)); // + every /help/<slug> article
    if (!xml.includes('<urlset')) throw new Error('response was not a sitemap');
    sitemapCache = { xml, expiresAt: Date.now() + 60 * 60 * 1000 };
    res.set('Cache-Control', 'public, max-age=3600');
    return res.type('application/xml').send(xml);
  } catch (err) {
    console.warn('[sitemap] live sitemap failed, serving static fallback:', err.message);
    try {
      const fallback = addHelpToSitemap(fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8'), loadHelpIndex(DIST_DIR));
      return res.type('application/xml').send(fallback);
    } catch { return res.status(502).send('Sitemap unavailable'); }
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Website embeds  (docs/embedding.html · public/embed.js · src/utils/embed.js)
//
// Three jobs, all here because this is the only layer that sees every document request:
//
//  1. GET /embed/status/:slug — a CORS-open copy of the backend's /api/embed/status/:slug. The
//     loader on a customer's site calls THIS (same origin as embed.js) instead of the API, so the
//     API's own CORS allow-list stays closed to the world and the loader never needs the API URL.
//
//  2. Content-Security-Policy `frame-ancestors` for /embed/{rsvp,event}/:slug, built from the event's
//     own settings (embedding on/off, allowed sites). The browser enforces it; a site that isn't
//     allowed gets an empty frame, whatever HTML it writes. /embed/discover is public data → any site.
//
//  3. Every OTHER page is now `frame-ancestors 'self'`. Without this, someone could frame /rsvp/:slug or
//     /e/:slug directly and sidestep the embed pages (and an event's allowed-sites list) entirely.
//
// Backend calls are cached and coalesced: the backend's traffic guard treats many identical requests
// from one IP as abuse, and this server is that one IP for every embed on the internet.
// ─────────────────────────────────────────────────────────────────────────────
const EMBED_SLUG_RE   = /^[A-Za-z0-9_-]{2,100}$/;
const EMBED_SOURCE_RE = /^(\*|'self'|'none'|https?:\/\/(\*\.)?[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?)$/;
const EMBED_TTL_MS    = 30 * 1000;
const EMBED_FAIL_MS   = 10 * 1000;
const embedCache      = new Map();   // "slug|origin" → { value, expiresAt }
const embedInflight   = new Map();

// ── Mesh signing ─────────────────────────────────────────────────────────────
// The lookup goes to the backend's mesh route (/api/mesh/embed/status), which is exempt from the
// backend's IP ban / tarpit / global limiter — so this server's single IP can't be banned for relaying
// every embed on the internet. The visitor's IP is signed into X-Mesh-Client-IP[-Sig] and the backend
// re-applies rate limiting + warn/ban records to THAT IP. Needs MESH_SECRET (same value as backend).
const MESH_SECRET = process.env.MESH_SECRET || '';
const MESH_CALLER = 'frontend-embed';
if (!MESH_SECRET) {
  console.warn('[embed] WARNING: MESH_SECRET is not set on the frontend service — embed lookups fall back to the public ' +
    '/api/embed/status endpoint (shared-IP rate limit / ban applies, expect 502s under load).');
}
const hmac = (payload) => crypto.createHmac('sha256', MESH_SECRET).update(payload).digest('hex');

function meshHeaders(visitorIp) {
  const ts = Date.now().toString();
  const h = {
    'X-Mesh-Token':   `${ts}:${MESH_CALLER}:${hmac(`${ts}:${MESH_CALLER}`)}`,
    'X-Mesh-Caller':  MESH_CALLER,
    'X-Mesh-Version': '1',
  };
  if (visitorIp) {
    h['X-Mesh-Client-IP']     = visitorIp;
    h['X-Mesh-Client-IP-Sig'] = `${ts}:${hmac(`${ts}:${visitorIp}`)}`;
  }
  return h;
}

// Visitor IP: this service sits directly behind Render's Cloudflare edge.
function visitorIpOf(req) {
  const ip = req.headers['cf-connecting-ip']
    || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || req.socket?.remoteAddress || '';
  return String(ip).replace(/^::ffff:/, '').slice(0, 64);
}

// ── Per-visitor limiter for /embed/status (in front of the cache, which hides repeat hits from the backend)
const EMBED_RL_MAX = parseInt(process.env.EMBED_VISITOR_LIMIT || '60', 10);
const EMBED_RL_WIN = 60 * 1000;
const embedRl = new Map();   // ip → { count, resetAt }
setInterval(() => { const n = Date.now(); for (const [k, v] of embedRl) if (v.resetAt < n) embedRl.delete(k); }, 60_000).unref?.();

function embedRateCheck(ip) {
  const now = Date.now();
  let e = embedRl.get(ip);
  if (!e || e.resetAt < now) { e = { count: 0, resetAt: now + EMBED_RL_WIN }; embedRl.set(ip, e); }
  e.count++;
  return { limited: e.count > EMBED_RL_MAX, first: e.count === EMBED_RL_MAX + 1, retryAfter: Math.ceil((e.resetAt - now) / 1000) };
}

// Tell the backend so the abuse record / tarpit / ban list stay in one place. Fire-and-forget.
function reportEmbedAbuse(ip, reason) {
  if (!MESH_SECRET || !ip) return;
  fetch(`${API_BASE}/mesh/embed/abuse`, {
    method: 'POST',
    headers: { ...meshHeaders(ip), 'Content-Type': 'application/json', 'User-Agent': 'PlanIt-Embed/1.0' },
    body: JSON.stringify({ reason }),
    signal: AbortSignal.timeout(8000),
  }).then((r) => { if (!r.ok) console.warn(`[embed] abuse report for ${ip} → HTTP ${r.status}`); })
    .catch((e) => console.warn(`[embed] abuse report for ${ip} failed: ${e.message}`));
}

async function fetchStatusFromBackend(slug, origin, ip) {
  const qs = origin ? `?origin=${encodeURIComponent(origin)}` : '';
  const enc = encodeURIComponent(slug);
  const base = { 'User-Agent': 'PlanIt-Embed/1.0 (+https://planitapp.onrender.com)', Accept: 'application/json' };
  const attempt = (url, headers) => fetch(url, { headers: { ...base, ...headers }, signal: AbortSignal.timeout(15000) });

  if (MESH_SECRET) {
    const r = await attempt(`${API_BASE}/mesh/embed/status/${enc}${qs}`, meshHeaders(ip));
    // 401 = secret mismatch, 403 = caller not allowed, 404 with no JSON = backend not deployed with the mesh route yet.
    if (r.status !== 401 && r.status !== 403 && !(r.status === 404 && !(r.headers.get('content-type') || '').includes('json'))) return r;
    console.warn(`[embed] mesh lookup for "${slug}" got HTTP ${r.status} (${(await r.text().catch(() => '')).slice(0, 160)}) — ` +
      'check MESH_SECRET matches on frontend + backend and the backend is deployed with /api/mesh/embed/status; falling back to public endpoint');
  }
  return attempt(`${API_BASE}/embed/status/${enc}${qs}`, {});
}

async function getEmbedStatus(slug, origin = '', ip = '') {
  const key = `${slug.toLowerCase()}|${origin}`;
  const hit = embedCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value;
  if (embedInflight.has(key)) return embedInflight.get(key);

  const job = (async () => {
    try {
      const r = await fetchStatusFromBackend(slug, origin, ip);
      let value;
      if (r.status === 404) value = { notFound: true };
      else if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text().catch(() => '')).slice(0, 160)}`);
      else value = await r.json();
      if (embedCache.size > 2000) embedCache.clear();
      embedCache.set(key, { value, expiresAt: Date.now() + EMBED_TTL_MS });
      return value;
    } catch (err) {
      console.warn(`[embed] status lookup failed for "${slug}" via ${API_BASE} (${MESH_SECRET ? 'mesh' : 'public'}): ${err && err.message}${err?.cause ? ` [${err.cause.code || err.cause.message}]` : ''}`);
      // Backend down or waking up: keep serving the last good answer rather than flipping every embed to "blocked".
      if (hit) { embedCache.set(key, { value: hit.value, expiresAt: Date.now() + EMBED_FAIL_MS }); return hit.value; }
      embedCache.set(key, { value: null, expiresAt: Date.now() + EMBED_FAIL_MS });
      return null;
    } finally { embedInflight.delete(key); }
  })();
  embedInflight.set(key, job);
  return job;
}

app.get('/embed/status/:slug', async (req, res) => {
  const slug = String(req.params.slug || '');
  res.set({ 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=15', 'X-Robots-Tag': 'noindex' });
  if (!EMBED_SLUG_RE.test(slug)) return res.status(404).json({ notFound: true });
  const ip = visitorIpOf(req);
  const rl = embedRateCheck(ip);
  if (rl.limited) {
    if (rl.first) { console.warn(`[embed] RATE-LIMIT ${ip} exceeded ${EMBED_RL_MAX}/min on /embed/status`); reportEmbedAbuse(ip, `embed status flood (${EMBED_RL_MAX}/min at frontend)`); }
    res.set({ 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' });
    return res.status(429).json({ error: 'rate_limited' });
  }
  const origin = typeof req.query.origin === 'string' ? req.query.origin.slice(0, 200) : '';
  const status = await getEmbedStatus(slug, origin, ip);
  if (!status) { res.set('Cache-Control', 'no-store'); return res.status(502).json({ error: 'unavailable' }); }
  if (status.notFound) return res.status(404).json({ notFound: true });
  return res.json(status);
});

app.use(async (req, res, next) => {
  try {
    // Documents only — scripts, styles and images carry no framing policy.
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (/\.[a-z0-9]{2,5}$/i.test(req.path) || req.path.startsWith('/assets/')) return next();

    const m = req.path.match(/^\/embed\/(rsvp|event)\/([^/]+)\/?$/);
    const isDiscover = /^\/embed\/discover\/?$/.test(req.path);

    if (m || isDiscover) {
      let ancestors = ["'self'"];                       // fail closed: unknown event / backend unreachable
      if (isDiscover) ancestors = ['*'];
      else if (EMBED_SLUG_RE.test(decodeURIComponent(m[2]))) {
        const status = await getEmbedStatus(decodeURIComponent(m[2]), '', visitorIpOf(req));
        const list = Array.isArray(status?.frameAncestors) ? status.frameAncestors.filter((x) => EMBED_SOURCE_RE.test(x)) : [];
        if (list.length) ancestors = list;
      }
      res.set('Content-Security-Policy', `frame-ancestors ${ancestors.join(' ')}`);
      res.set('X-Robots-Tag', 'noindex');
      res.set('Cache-Control', 'no-cache');
      return next();
    }

    res.set('Content-Security-Policy', "frame-ancestors 'self'");
    res.set('X-Frame-Options', 'SAMEORIGIN');
    next();
  } catch (err) { next(err); }
});

// ── Admin-only homepage tests ──
// The test pages are static files, and a browser cannot attach the admin token to an iframe or script
// request. So the app trades its token for a short-lived signed cookie, and the files require that cookie.
const HPT_SECRET = crypto.randomBytes(32);
const HPT_TTL_S = 60 * 60;
const signHpt = (exp) => crypto.createHmac('sha256', HPT_SECRET).update(String(exp)).digest('hex');

function hasHptCookie(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)hpt=(\d+)\.([a-f0-9]{64})(?:;|$)/);
  if (!m || Number(m[1]) < Date.now()) return false;
  return crypto.timingSafeEqual(Buffer.from(m[2]), Buffer.from(signHpt(m[1])));
}

app.post('/homepage-tests-session', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const authorization = req.headers.authorization;
  if (!authorization) return res.sendStatus(401);
  try {
    // The backend decides who is an admin.
    const r = await fetch(`${API_BASE}/admin/me`, { headers: { authorization }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.sendStatus(r.status === 401 || r.status === 403 ? r.status : 502);
    const exp = Date.now() + HPT_TTL_S * 1000;
    res.set('Set-Cookie', `hpt=${exp}.${signHpt(exp)}; Path=/; Max-Age=${HPT_TTL_S}; HttpOnly; Secure; SameSite=Strict`);
    return res.sendStatus(204);
  } catch {
    return res.sendStatus(502);
  }
});

app.use((req, res, next) => {
  // Decode and normalise first, the way express.static will, so encoded or doubled slashes cannot slip past.
  let p;
  try { p = path.posix.normalize(decodeURIComponent(req.path)).toLowerCase(); } catch { return res.sendStatus(400); }
  if (p !== '/homepage-tests' && !p.startsWith('/homepage-tests/')) return next();
  res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
  if (!hasHptCookie(req)) return res.status(401).type('text').send('Admin sign-in required.');
  return next();
});

// Hashed JS/CSS/image assets under dist/assets, etc. — served as-is, long
// cache, exactly like a static site would (Vite fingerprints these
// filenames, so caching them aggressively is always safe).
app.use(express.static(DIST_DIR, {
  index: false,
  setHeaders(res, filePath) {
    // The embed loader is a plain <script src> on other people's sites: let it be fetched cross-origin
    // (crossorigin / SRI setups) and cached for an hour so fixes reach every site within the hour.
    if (filePath.endsWith(`${path.sep}embed.js`)) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=3600');
    }
  },
}));

// Everything else falls through to the SPA shell — this is the same
// "rewrite everything to index.html" behavior a static site's rewrite rule
// gives you, plus the bot-only title/description/image swap.
app.get('*', async (req, res, next) => {
  try {
    let html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

    const ua = req.headers['user-agent'] || '';
    const isBotUA = BOT_UA_RE.test(ua);
    const isSearchCrawler = SEARCH_CRAWLER_RE.test(ua);

    // ── Help center: every article has its own page, /help/<slug> ──
    // Everyone: ids and old aliases 301 to the slug URL, and an unknown article is a real 404 (the app
    // shell still loads and shows its friendly "article not found" message). Crawlers: the article is
    // pre-rendered into the HTML. Visitors otherwise fall through to the normal app shell below.
    const helpIndex = loadHelpIndex(DIST_DIR);
    if (helpIndex) {
      const helpPath = req.path.replace(/\/+$/, '') || '/';
      const helpMatch = helpPath.match(/^\/help\/([^/]+)$/i);
      if (helpMatch) {
        const hit = resolveHelp(helpIndex, helpMatch[1]);
        if (!hit) {
          res.set('Cache-Control', 'no-cache');
          return res.status(404).type('html').send(buildNotFoundPage({ html }));
        }
        if (!hit.canonical) {
          const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
          return res.redirect(301, `/help/${hit.article.slug}${qs}`);
        }
        if (isBotUA || isSearchCrawler) {
          res.set('Cache-Control', 'public, max-age=300');
          return res.type('html').send(buildHelpArticlePage({ html, article: hit.article, index: helpIndex, injectMeta }));
        }
      } else if (helpPath === '/help' && (isBotUA || isSearchCrawler)) {
        res.set('Cache-Control', 'public, max-age=300');
        return res.type('html').send(buildHelpIndexPage({ html, index: helpIndex, injectMeta }));
      }
    }

    // ── Blog pre-rendering for crawlers (Google, Bing, AI bots, link-preview bots) ──
    // Visitors skip this entirely and get the normal SPA shell below.
    if (isBotUA || isSearchCrawler) {
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
      const postMatch = cleanPath.match(/^\/blog\/([a-z0-9-]+)$/i);
      if (cleanPath === '/blog' || postMatch) {
        let page = null;
        let status = 200;
        if (postMatch) {
          const result = await fetchPost(API_BASE, postMatch[1].toLowerCase());
          if (result.post) {
            const list = await fetchPosts(API_BASE);
            const sameCategory = (list.posts || []).filter((p) => p.category === result.post.category);
            page = buildPostPage({ html, post: result.post, relatedPosts: sameCategory.length > 1 ? sameCategory : list.posts, injectMeta });
          } else if (result.notFound) {
            page = buildNotFoundPage({ html });
            status = 404;
          }
        } else {
          const list = await fetchPosts(API_BASE);
          if (list.posts?.length) page = buildIndexPage({ html, posts: list.posts, injectMeta });
        }
        if (page) {
          res.set('Cache-Control', 'public, max-age=300');
          return res.status(status).type('html').send(page);
        }
        // Backend hiccup: fall through to the normal flow rather than serve a broken page.
      }

      // ── Careers: every role as its own crawlable page with JobPosting markup (Google for Jobs) ──
      const jobMatch = cleanPath.match(/^\/careers\/([a-z0-9-]+)$/i);
      if (cleanPath === '/careers' || jobMatch) {
        let page = null;
        let status = 200;
        const list = await fetchJobs(API_BASE);
        if (list.jobs) {
          const slug = jobMatch ? jobMatch[1].toLowerCase() : null;
          if (!slug || slug === 'general') {
            page = buildCareersIndexPage({ html, jobs: list.jobs, injectMeta });
          } else {
            const job = list.jobs.find((j) => j.slug === slug);
            if (job) page = buildJobPage({ html, job, jobs: list.jobs, injectMeta });
            else { page = buildNotFoundPage({ html }); status = 404; }
          }
        }
        if (page) {
          res.set('Cache-Control', 'public, max-age=300');
          return res.status(status).type('html').send(page);
        }
        // Backend hiccup: fall through to the normal SPA shell.
      }
    }

    const routeMatch = matchShareRoute(req.path);
    if (isBotUA) {
      console.log('[share-preview debug]', JSON.stringify({
        path: req.path, ua, isBotUA, hasRouteForPath: !!routeMatch, apiBase: API_BASE,
      }));
    }
    // Bots get full share tags for every resolvable route. Real visitors only
    // get the branded <title> + preload blob, and only on routes that opt in.
    const route = routeMatch && (isBotUA || routeMatch.humans) ? routeMatch : null;

    if (route) {
      let meta = null;
      try {
        meta = isBotUA
          ? await route.resolve(API_BASE)
          : await Promise.race([
              route.resolve(API_BASE),
              new Promise((resolve) => setTimeout(() => resolve(null), HUMAN_RESOLVE_TIMEOUT_MS)),
            ]);
        if (isBotUA) console.log('[share-preview debug] resolve result:', JSON.stringify(meta));
      } catch (err) {
        console.error('[share-preview] resolve failed for', req.path, err.message);
      }
      if (meta?.title) {
        const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
        if (isBotUA) {
          html = injectMeta(html, { ...meta, url });
        } else {
          const tab = meta.tabTitle || meta.title;
          html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeHtml(tab)}</title>`);
        }
        html = injectPreload(html, { path: req.path, title: meta.tabTitle || meta.title, brand: meta.brand || null });
        if (isBotUA) {
          // Short cache — event/RSVP data changes, but a pasted link is often
          // unfurled by more than one app within seconds of the same paste.
          res.set('Cache-Control', 'public, max-age=60');
        } else {
          res.set('Cache-Control', 'no-cache');
        }
        return res.type('html').send(html);
      }
    }

    // Real visitors (and bots on pages with no resolver) get the plain
    // build output — identical to what the static site served before.
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  } catch (err) { next(err); }
});

app.listen(PORT, () => {
  console.log(`[frontend] serving ${DIST_DIR} on :${PORT}`);
});
