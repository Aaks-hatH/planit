/**
 * scripts/buildHelpIndex.mjs   (runs after `vite build`, see package.json)
 *
 * Help articles live as data inside src/pages/Help.jsx. Crawlers and link-preview bots never run
 * that React code, so for /help/<slug> server.js has to send them the article already in the HTML.
 * This script bundles Help.jsx once at build time, pulls the final ARTICLES list out of it, and writes
 * dist/help-index.json (id, slug, title, category, tags, description, content blocks) for helpPrerender.js.
 *
 * It never fails the deploy: if anything goes wrong it logs a warning and exits 0. server.js then simply
 * skips the help pre-render and every visitor still gets the normal app.
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildSlugMaps } from '../src/utils/helpSlug.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const helpFile = path.join(root, 'src/pages/Help.jsx');
const outDir = path.join(root, 'dist');
const tmpDir = path.join(root, 'node_modules/.cache/help-index');

const STUB = `export default function Stub() { return null; }\nexport const bugReportAPI = {};`;

const plugin = {
  name: 'help-index',
  setup(b) {
    // The page chrome and API client are irrelevant to the article data; keep them out of the bundle.
    b.onResolve({ filter: /(components\/ui\/Public(Nav|Footer)|services\/api)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: STUB, loader: 'js' }));
    // Expose the data without touching the source file.
    b.onLoad({ filter: /pages[\\/]Help\.jsx$/ }, async (a) => ({
      contents: `${await fs.promises.readFile(a.path, 'utf8')}\nexport { ARTICLES as __HELP_ARTICLES };\n`,
      loader: 'jsx',
      resolveDir: path.dirname(a.path),
    }));
  },
};

function clean(block) {
  // Only plain data survives into JSON (icons / functions are dropped).
  return JSON.parse(JSON.stringify(block));
}

async function main() {
  fs.mkdirSync(tmpDir, { recursive: true });
  const bundle = path.join(tmpDir, 'help.bundle.mjs');
  await build({
    entryPoints: [helpFile],
    outfile: bundle,
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    logLevel: 'error',
    external: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
    // Node has no import.meta.env, which made the whole index get skipped.
    define: { 'import.meta.env': JSON.stringify({ VITE_MAC_DMG_URL: process.env.VITE_MAC_DMG_URL || '' }) },
    plugins: [plugin],
  });
  const mod = await import(`${pathToFileURL(bundle).href}?t=${Date.now()}`);
  const articles = mod.__HELP_ARTICLES;
  if (!Array.isArray(articles) || articles.length < 10) throw new Error(`unexpected article list (${articles?.length})`);

  const { idToSlug } = buildSlugMaps(articles);
  const out = articles.map((a) => {
    const content = clean(a.content || []);
    const intro = content.find((b) => b.type === 'intro')?.text || '';
    return {
      id: a.id,
      slug: idToSlug.get(a.id),
      title: a.title,
      category: a.category,
      tags: a.tags || [],
      description: intro,
      content,
    };
  });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'help-index.json'), JSON.stringify({ generatedAt: new Date().toISOString(), articles: out }));
  console.log(`[help-index] wrote ${out.length} articles to dist/help-index.json`);
}

main().catch((err) => {
  console.warn(`[help-index] skipped (${err.message}). Help pages still work; crawlers just get the normal app shell.`);
  process.exit(0);
});
