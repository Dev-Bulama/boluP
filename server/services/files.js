// Private, resumable uploads. Chunks append to one file, so memory use stays flat on shared hosting.
const fs = require('fs'); const path = require('path'); const crypto = require('crypto'); const { pipeline } = require('stream/promises');
const db = require('../db'); const config = require('../config'); const settings = require('./settings'); const { httpError, sign } = require('../utils');
const AUDIO = { 'audio/wav': 1, 'audio/vnd.wave': 1, 'audio/aiff': 1, 'audio/mpeg': 1, 'audio/flac': 1, 'audio/x-flac': 1, 'audio/x-m4a': 1, 'audio/mp4': 1, 'video/mp4': 1, 'application/zip': 1 }; const PROOF = { 'image/png': 1, 'image/jpeg': 1, 'image/webp': 1, 'application/pdf': 1 };
const EXT = { project: /\.(wav|aiff?|mp3|flac|m4a|zip)$/i, proof: /\.(png|jpe?g|webp|pdf)$/i }; const CHUNK = 2 * 1024 * 1024;
const abs = (f) => { const base = path.join(config.storage, 'private'); const p = path.resolve(base, f.path || ''); if (!f.path || !p.startsWith(base + path.sep)) throw httpError(404, 'File not found'); return p; };
const create = async ({ owner_type, owner_id, user_id, filename, size }) => {
  const kind = owner_type === 'payment' ? 'proof' : 'project'; const max = Number(await settings.get('upload_limit_mb', 500)) * 1048576; if (!EXT[kind].test(filename || '')) throw httpError(422, kind === 'proof' ? 'Use a PDF, PNG, JPG or WEBP file.' : 'Use WAV, AIFF, MP3, FLAC, M4A or ZIP.'); if (!(size > 0) || size > (kind === 'proof' ? 10 * 1048576 : max)) throw httpError(422, `Files can be up to ${kind === 'proof' ? 10 : Math.round(max / 1048576)} MB. For larger sessions, share a cloud link instead.`);
  const uuid = crypto.randomUUID(); const dir = new Date().toISOString().slice(0, 7); fs.mkdirSync(path.join(config.storage, 'private', dir), { recursive: true }); const row = { uuid, owner_type, owner_id, user_id: user_id || null, filename: path.basename(filename).slice(0, 190), size, path: `${dir}/${uuid}${path.extname(filename).toLowerCase()}` }; const [id] = await db('files').insert(row); return { ...row, id, received: 0, chunk: CHUNK };
};
const append = async (uuid, offset, stream, check) => {
  const f = await db('files').where({ uuid }).first(); if (!f || !(await check(f))) throw httpError(404, 'Upload not found'); if (f.status === 'ready') return f; const p = abs(f); const have = fs.existsSync(p) ? fs.statSync(p).size : 0; if (Number(offset) !== have) return { ...f, received: have };
  let n = 0; await pipeline(stream, async function* limit(src) { for await (const c of src) { n += c.length; if (n > CHUNK * 2 || have + n > Number(f.size)) throw httpError(413, 'That piece is too large'); yield c; } }, fs.createWriteStream(p, { flags: 'a' })).catch((e) => { fs.truncateSync(p, have); throw e; });
  const received = have + n; if (received < Number(f.size)) { await db('files').where({ id: f.id }).update({ received }); return { ...f, received }; }
  const { fileTypeFromFile } = await import('file-type'); const t = await fileTypeFromFile(p); const ok = t && (f.owner_type === 'payment' ? PROOF : AUDIO)[t.mime]; if (!ok) { fs.rmSync(p, { force: true }); await db('files').where({ id: f.id }).del(); throw httpError(422, 'The content of that file does not match its type, so it was not saved.'); }
  await db('files').where({ id: f.id }).update({ received, status: 'ready', mime: t.mime }); return { ...f, received, status: 'ready', mime: t.mime };
};
const link = (f, minutes = 30) => `/files/${f.uuid}?sig=${sign(`file:${f.uuid}`, minutes)}`;
const remove = async (f) => { try { fs.rmSync(abs(f), { force: true }); } catch { /* already gone */ } await db('files').where({ id: f.id }).del(); };
module.exports = { create, append, link, abs, remove, CHUNK };
