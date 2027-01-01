const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const db = require('../db'); const { json } = db; const config = require('../config'); const { httpError, slugify } = require('../utils');
let sharp = null; try { sharp = require('sharp'); } catch { /* optional on shared hosts; uploads still work without resizing */ }
const WIDTHS = [480, 960, 1600];
const TYPES = { 'image/png': ['png', 'image'], 'image/jpeg': ['jpg', 'image'], 'image/webp': ['webp', 'image'], 'image/avif': ['avif', 'image'], 'image/gif': ['gif', 'image'], 'audio/mpeg': ['mp3', 'audio'], 'audio/wav': ['wav', 'audio'], 'audio/vnd.wave': ['wav', 'audio'], 'audio/x-m4a': ['m4a', 'audio'], 'audio/mp4': ['m4a', 'audio'], 'audio/flac': ['flac', 'audio'], 'audio/x-flac': ['flac', 'audio'], 'audio/ogg': ['ogg', 'audio'], 'video/mp4': ['mp4', 'video'], 'video/webm': ['webm', 'video'], 'application/pdf': ['pdf', 'document'], 'application/zip': ['zip', 'download'] };
const dir = (disk) => (disk === 'public' ? path.join(config.root, 'public') : path.join(config.storage, disk === 'private' ? 'private' : 'uploads'));
const filePath = (m) => { const base = dir(m.disk); const full = path.resolve(base, m.path); if (!full.startsWith(base + path.sep)) throw httpError(400, 'Invalid file path'); return full; };
const urlFor = (m, p) => (m.disk === 'private' ? null : `${config.basePath}/${m.disk === 'public' ? '' : 'uploads/'}${p || m.path}`);
const detect = async (file) => { const { fileTypeFromFile } = await import('file-type'); const t = await fileTypeFromFile(file); return t && TYPES[t.mime] ? { mime: t.mime, ext: TYPES[t.mime][0], kind: TYPES[t.mime][1] } : null; };
const variants = async (source, name, folder) => {
  if (!sharp) return { variants: {} };
  const meta = await sharp(source).metadata(); const out = { webp: [], avif: [] };
  for (const w of WIDTHS.filter((x, i) => i === 0 || x <= meta.width)) for (const f of ['webp', 'avif']) {
    const file = `${name}-${w}.${f}`; await sharp(source).rotate().resize({ width: w, withoutEnlargement: true })[f]({ quality: f === 'avif' ? 52 : 78 }).toFile(path.join(folder, file)); out[f].push([w, file]);
  }
  return { variants: out, width: meta.width, height: meta.height };
};
const importFile = async (tmp, original, { folder = 'General', alt = '', disk = 'uploads', allow } = {}) => {
  const type = await detect(tmp); if (!type || (allow && !allow.includes(type.kind))) { fs.rmSync(tmp, { force: true }); throw httpError(422, 'That file type is not accepted. Use an image, audio, video, PDF or ZIP file.'); }
  const sub = new Date().toISOString().slice(0, 7); const target = path.join(dir(disk), sub); fs.mkdirSync(target, { recursive: true });
  const name = `${slugify(path.parse(original).name) || 'file'}-${crypto.randomBytes(4).toString('hex')}`; const dest = path.join(target, `${name}.${type.ext}`);
  fs.copyFileSync(tmp, dest); fs.rmSync(tmp, { force: true });
  let extra = {}; if (type.kind === 'image' && type.ext !== 'gif') { try { const v = await variants(dest, name, target); extra = { ...v, variants: JSON.stringify(Object.fromEntries(Object.entries(v.variants).map(([k, a]) => [k, a.map(([w, f]) => [w, `${sub}/${f}`])]))) }; } catch { extra = {}; } }
  const [id] = await db('media').insert({ disk, path: `${sub}/${name}.${type.ext}`, filename: original.slice(0, 190), mime: type.mime, kind: type.kind, size: fs.statSync(dest).size, folder, alt, ...extra });
  return db('media').where({ id }).first();
};
const USES = { demos: ['rough_id', 'finished_id'], demo_stems: ['media_id'], services: ['image_id'], work: ['cover_id', 'audio_id'], testimonials: ['image_id'], press: ['file_id'], team: ['image_id'], gallery: ['image_id'], articles: ['cover_id', 'audio_id'], workshops: ['cover_id', 'replay_id'], products: ['file_id', 'preview_id', 'cover_id'], pages: ['seo_image_id'] };
const whereUsed = async (id) => {
  const out = [];
  for (const [table, cols] of Object.entries(USES)) for (const c of cols) for (const r of await db(table).where(c, id).select('id')) out.push({ table, id: r.id });
  for (const s of await db('sections').join('pages', 'pages.id', 'sections.page_id').where('sections.data', 'like', `%_media":${Number(id)}%`).select('pages.title', 'pages.id')) out.push({ table: 'pages', id: s.id, label: s.title });
  return out;
};
const remove = async (m) => { const files = [m.path, ...Object.values(json(m.variants, {}) || {}).flat().map((v) => v[1])]; if (m.disk !== 'public') for (const p of files) fs.rmSync(filePath({ ...m, path: p }), { force: true }); await db('media').where({ id: m.id }).del(); };
const byIds = async (ids) => { const u = [...new Set(ids.filter(Boolean).map(Number))]; if (!u.length) return {}; const rows = await db('media').whereIn('id', u); return Object.fromEntries(rows.map((r) => [r.id, hydrate(r)])); };
const hydrate = (r) => r && ({ ...r, variants: json(r.variants, {}) || {}, peaks: json(r.peaks, null), url: urlFor(r) });
// Replaces *_id media columns with hydrated objects: cover_id -> cover
const attach = async (rows, cols) => { const list = Array.isArray(rows) ? rows : [rows]; const map = await byIds(list.flatMap((r) => cols.map((c) => r?.[c]))); for (const r of list) if (r) for (const c of cols) r[c.replace(/_id$/, '')] = map[r[c]] || null; return rows; };
module.exports = { importFile, detect, filePath, urlFor, hydrate, attach, byIds, whereUsed, remove, hasSharp: () => !!sharp, TYPES, dir };
