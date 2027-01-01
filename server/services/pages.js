const db = require('../db'); const { json } = db; const catalog = require('../repositories/catalog'); const media = require('./media'); const settings = require('./settings'); const types = require('../cms/section-types');
const first = (v, n) => (Number(n) ? v.slice(0, Number(n)) : v);
// Live data for sections that show database records. Returning null hides the section.
const loaders = {
  compare: async (d) => { const demos = await catalog.demos(d.demo || undefined); return demos.length ? { demos } : null; },
  'service-list': async () => ({ groups: await catalog.groups() }), 'service-finder': async () => ({ services: await catalog.services() }),
  'work-grid': async (d, c) => { const all = await catalog.work({ featured: !d.filters && !!d.featured }); if (!all.length && !d.filters) return null; const demos = await catalog.demos(); return { work: first(all, d.limit), demos, query: c.query }; },
  picks: async () => { const [w, p] = await Promise.all([catalog.workshops(), catalog.products({ limit: 3 })]); return w.length || p.length ? { workshops: w.slice(0, 2), products: p } : null; },
  articles: async (d, c) => { const q = d.filters ? { q: c.query.q, category: c.query.category, tag: c.query.tag } : {}; const articles = await catalog.articles({ ...q, limit: Number(d.limit) || undefined }); if (!articles.length && !d.filters) return null; return { articles, query: c.query, categories: d.filters ? await db('article_categories').orderBy('position') : [] }; },
  'workshop-list': async () => { const workshops = await catalog.workshops(); return workshops.length ? { workshops } : null; },
  'product-grid': async (d, c) => { const products = first(await catalog.products(), d.limit); return products.length ? { products, query: c.query } : null; },
  consultations: async (d) => { const want = String(d.services || '').split(',').map((s) => s.trim()).filter(Boolean); const all = (await catalog.services()).filter((s) => s.booking_mode === 'calendar' && (!want.length || want.includes(s.slug))); return all.length ? { services: all } : null; },
  rates: async () => ({ groups: await catalog.groups(), addons: await catalog.addons(), rush: await settings.get('rush_percent', 30) }),
  packages: async () => { const [packages, addons] = await Promise.all([catalog.packages(), catalog.addons()]); return packages.length || addons.length ? { packages, addons } : null; },
  faq: async (d) => { const faqs = await catalog.faqs({ category: d.category || undefined, limit: Number(d.limit) || undefined }); return faqs.length ? { faqs } : null; },
  map: async () => { const s = await settings.load(); return s.map_lat && s.map_lng ? {} : null; },
  embed: async (d) => (d.url ? {} : null),
  'hero-console': async () => { const demo = (await catalog.demos())[0]; const stems = demo ? await catalog.stems(demo.id) : []; return stems.length >= 2 && demo.finished ? { demo, stems } : { demo: null, stems: [] }; },
  interactive: async (d) => { if (d.feature !== 'mixroom' && d.feature !== 'room') return {}; const demos = await catalog.demos(); const demo = demos[0]; return demo ? { demo, demos, stems: await catalog.stems(demo.id) } : null; },
};
for (const k of ['equipment', 'gallery', 'team', 'testimonials', 'awards', 'press']) loaders[k] = async () => { const rows = await catalog[k](); return rows.length ? { rows } : null; };
const prepare = async (sections, context = { query: {} }) => {
  const ids = sections.flatMap((s) => (types[s.type]?.fields || []).filter((f) => f.kind === 'media').map((f) => s.data[f.key])); const images = await media.byIds(ids);
  const out = await Promise.all(sections.filter((s) => types[s.type] && s.visible !== false && s.visible !== 0).map(async (s) => { const d = { ...s.data }; for (const f of types[s.type].fields) if (f.kind === 'media') d[f.key.replace(/_media$/, '')] = images[d[f.key]] || null; const live = loaders[s.type] ? await loaders[s.type](d, context) : {}; return live ? { type: s.type, d: { ...d, ...live } } : null; }));
  return out.filter(Boolean);
};
const sectionsOf = async (pageId) => (await db('sections').where({ page_id: pageId }).orderBy('position')).map((s) => ({ type: s.type, visible: !!s.visible, data: json(s.data, {}) }));
const bySlug = async (slug, { includeHidden } = {}) => { const p = await db('pages').where({ slug }).whereNull('deleted_at').first(); return p && (includeHidden || p.status === 'published') ? p : null; };
const documentOf = async (page) => json(page.draft) || { title: page.title, seo_title: page.seo_title, seo_description: page.seo_description, sections: await sectionsOf(page.id) };
// Publishing replaces live sections in one transaction and keeps the previous version for restore.
const publish = async (pageId, doc, userId) => db.transaction(async (trx) => {
  const page = await trx('pages').where({ id: pageId }).forUpdate().first(); const old = (await trx('sections').where({ page_id: pageId }).orderBy('position')).map((s) => ({ type: s.type, visible: !!s.visible, data: json(s.data, {}) }));
  if (old.length) await trx('revisions').insert({ entity: 'pages', entity_id: pageId, user_id: userId || null, data: JSON.stringify({ title: page.title, seo_title: page.seo_title, seo_description: page.seo_description, sections: old }) });
  await trx('sections').where({ page_id: pageId }).del(); if (doc.sections.length) await trx('sections').insert(doc.sections.map((s, i) => ({ page_id: pageId, type: s.type, position: i, visible: s.visible !== false, data: JSON.stringify(s.data || {}) })));
  await trx('pages').where({ id: pageId }).update({ title: doc.title, seo_title: doc.seo_title || null, seo_description: doc.seo_description || null, status: 'published', draft: null, publish_at: null, updated_at: new Date() });
});
module.exports = { prepare, sectionsOf, bySlug, documentOf, publish, loaders };
