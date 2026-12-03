/**
 * frontend/helpPrerender.js
 *
 * Crawler-ready HTML for /help and /help/<slug>, plus sitemap entries for every article.
 * Same idea as blogPrerender.js / careersPrerender.js: search engines, AI crawlers and link-preview
 * bots get the article already in the HTML (real title, description, canonical URL, structured data,
 * the full text), while visitors get the normal app shell and React renders the page.
 *
 * Data: dist/help-index.json, written at build time by scripts/buildHelpIndex.mjs from the same ARTICLES
 * list the Help page itself renders, so the text a crawler sees is the text a visitor sees. If that file
 * is missing (e.g. the index step failed), loadHelpIndex() returns null and every caller falls back to the
 * plain SPA shell: nothing here can break a page.
 */
import fs from 'node:fs';
import path from 'node:path';
import { esc, truncate, jsonLd, setRoot, addToHead, stripGenericJsonLd, siteNav, SITE_URL, DEFAULT_IMAGE } from './blogPrerender.js';

const ROBOTS = 'index, follow, max-snippet:-1, max-image-preview:large';

let cachedIndex; // undefined = not tried yet, null = unavailable

export function loadHelpIndex(distDir) {
  if (cachedIndex !== undefined) return cachedIndex;
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(distDir, 'help-index.json'), 'utf8'));
    const articles = Array.isArray(raw.articles) ? raw.articles : [];
    if (!articles.length) throw new Error('empty index');
    const bySlug = new Map(articles.map((a) => [a.slug, a]));
    const byId = new Map(articles.map((a) => [a.id, a]));
    const categories = [...new Set(articles.map((a) => a.category))];
    cachedIndex = { articles, bySlug, byId, categories, generatedAt: raw.generatedAt };
  } catch (err) {
    console.warn(`[help-prerender] no help index (${err.message}); /help/<slug> is served as the plain app shell.`);
    cachedIndex = null;
  }
  return cachedIndex;
}

/**
 * Same lookup order as resolveArticleKey() in src/pages/Help.jsx: slug, article id, "<key>-integration", tag.
 * Returns { article, canonical } or null. canonical=false means "valid alias, redirect to the slug URL".
 */
export function resolveHelp(index, rawKey) {
  let key = String(rawKey || '');
  try { key = decodeURIComponent(key); } catch { /* keep raw */ }
  key = key.trim();
  if (!key) return null;
  const lower = key.toLowerCase();
  const bySlug = index.bySlug.get(lower);
  if (bySlug) return { article: bySlug, canonical: key === bySlug.slug };
  const alias = index.byId.get(key) || index.byId.get(lower) || index.byId.get(`${lower}-integration`)
    || index.articles.find((a) => (a.tags || []).includes(lower));
  return alias ? { article: alias, canonical: false } : null;
}

// Help articles link to each other as /help#<id>; crawlers need the real /help/<slug> URL.
function fixHref(index, href) {
  const m = typeof href === 'string' && href.match(/^\/help#(.+)$/);
  if (!m) return href;
  const hit = resolveHelp(index, m[1]);
  return hit ? `/help/${hit.article.slug}` : href;
}

function renderBlock(index, b) {
  switch (b.type) {
    case 'intro':
      return `<p>${esc(b.text)}</p>`;
    case 'callout':
      return `<p><strong>${b.variant === 'warning' ? 'Important' : 'Note'}:</strong> ${esc(b.text)}</p>`;
    case 'steps':
      return `<ol>${(b.items || []).map((i) => `<li><strong>${esc(i.title)}</strong> ${esc(i.body)}${
        (i.links || []).length ? ` ${i.links.map((l) => `<a href="${esc(fixHref(index, l.href))}">${esc(l.label)}</a>`).join(' · ')}` : ''
      }</li>`).join('')}</ol>`;
    case 'compare':
      return (b.items || []).map((i) => `<h2>${esc(i.label)}</h2>${i.desc ? `<p>${esc(i.desc)}</p>` : ''}${
        (i.features || []).length ? `<ul>${i.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''
      }${i.best ? `<p>Best for: ${esc(i.best)}</p>` : ''}`).join('');
    case 'faq':
      return (b.items || []).map((i) => `<h2>${esc(i.q)}</h2><p>${esc(i.a)}</p>`).join('');
    case 'links':
      return `<ul>${(b.items || []).map((l) => `<li><a href="${esc(fixHref(index, l.href))}">${esc(l.label)}</a></li>`).join('')}</ul>`;
    default:
      return '';
  }
}

function articleLinks(list) {
  return `<ul>${list.map((a) => `<li><a href="/help/${esc(a.slug)}">${esc(a.title)}</a></li>`).join('')}</ul>`;
}

export function buildHelpArticlePage({ html, article, index, injectMeta }) {
  const url = `${SITE_URL}/help/${article.slug}`;
  const title = `${article.title} · PlanIt Help`;
  const description = truncate(article.description || article.title, 200);

  let out = stripGenericJsonLd(html);
  out = injectMeta(out, { title, description, image: DEFAULT_IMAGE, url, type: 'article' });
  out = addToHead(out, [
    `<meta name="robots" content="${ROBOTS}" />`,
    `<meta property="article:section" content="${esc(article.category)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: truncate(article.title, 110),
      description,
      image: [DEFAULT_IMAGE],
      articleSection: article.category,
      keywords: (article.tags || []).join(', ') || undefined,
      author: { '@type': 'Organization', name: 'PlanIt', url: SITE_URL },
      publisher: { '@type': 'Organization', name: 'PlanIt', logo: { '@type': 'ImageObject', url: `${SITE_URL}/pwa-512x512.png` } },
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    }),
    jsonLd({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'PlanIt', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Help Center', item: `${SITE_URL}/help` },
        { '@type': 'ListItem', position: 3, name: article.title, item: url },
      ],
    }),
  ].join('\n    '));

  const related = index.articles.filter((a) => a.category === article.category && a.id !== article.id).slice(0, 8);
  return setRoot(out, `
    ${siteNav()}
    <article>
      <p><a href="/help">Help Center</a> › ${esc(article.category)}</p>
      <h1>${esc(article.title)}</h1>
      ${(article.content || []).map((b) => renderBlock(index, b)).join('\n      ')}
    </article>
    ${related.length ? `<aside><h2>More in ${esc(article.category)}</h2>${articleLinks(related)}</aside>` : ''}
    <footer><a href="/help">← All help articles</a> · <a href="/support">Contact support</a> · <a href="/">PlanIt</a></footer>`);
}

export function buildHelpIndexPage({ html, index, injectMeta }) {
  const url = `${SITE_URL}/help`;
  const title = 'Help Center and Frequently Asked Questions · PlanIt';
  const description = `${index.articles.length} step-by-step guides and troubleshooting articles for PlanIt: events, check-in, RSVP pages, table service, payments and more.`;

  let out = stripGenericJsonLd(html);
  out = injectMeta(out, { title, description, image: DEFAULT_IMAGE, url, type: 'website' });
  out = addToHead(out, [
    `<meta name="robots" content="${ROBOTS}" />`,
    jsonLd({
      '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url, description,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: index.articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/help/${a.slug}`, name: a.title })),
      },
    }),
  ].join('\n    '));

  return setRoot(out, `
    ${siteNav()}
    <h1>PlanIt Help Center</h1>
    <p>${esc(description)}</p>
    ${index.categories.map((c) => `<h2>${esc(c)}</h2>${articleLinks(index.articles.filter((a) => a.category === c))}`).join('\n    ')}`);
}

/** Adds every help article to a sitemap XML string (skips URLs it already lists). */
export function addHelpToSitemap(xml, index) {
  if (!index || typeof xml !== 'string' || !xml.includes('</urlset>')) return xml;
  const missing = index.articles.filter((a) => !xml.includes(`<loc>${SITE_URL}/help/${a.slug}</loc>`));
  if (!missing.length) return xml;
  const day = (index.generatedAt || new Date().toISOString()).slice(0, 10);
  const entries = missing.map((a) => `  <url>\n    <loc>${SITE_URL}/help/${esc(a.slug)}</loc>\n    <lastmod>${day}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`).join('\n');
  return xml.replace('</urlset>', () => `${entries}\n</urlset>`);
}
