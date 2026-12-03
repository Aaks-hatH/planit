/**
 * Help-center URL slugs: /help/<slug>
 *
 * Plain JS with no imports on purpose: the React page (src/pages/Help.jsx) and the
 * build-time index script (scripts/buildHelpIndex.mjs, which feeds the crawler pre-render
 * in server.js) both import this file, so a slug is always the same in both places.
 *
 * A slug is the article title in URL form ("How to create your first event" ->
 * "how-to-create-your-first-event"). Article ids ("gs-create") stay valid forever and
 * redirect to the slug, so old links never break even if a title is reworded.
 */

export function slugify(text) {
  const s = String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')      // strip accents
    .replace(/&/g, ' and ')
    .replace(/['\u2018\u2019`]/g, '')       // don't -> dont
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (s.length <= 80) return s;
  // Cut long titles at a word boundary.
  const cut = s.slice(0, 80);
  const at = cut.lastIndexOf('-');
  return (at > 40 ? cut.slice(0, at) : cut).replace(/-+$/, '');
}

/**
 * Builds the id <-> slug lookup for a list of articles ({ id, title }).
 * Titles are unique in practice; if two ever collide, the later one gets its id
 * appended so every URL stays unique and stable.
 */
export function buildSlugMaps(articles) {
  const idToSlug = new Map();
  const slugToId = new Map();
  for (const a of articles) {
    let slug = slugify(a.title) || slugify(a.id) || a.id;
    if (slugToId.has(slug)) slug = `${slug}-${slugify(a.id) || a.id}`;
    idToSlug.set(a.id, slug);
    slugToId.set(slug, a.id);
  }
  return { idToSlug, slugToId };
}
