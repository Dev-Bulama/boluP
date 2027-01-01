// Reads a submitted form into clean values using the same field definitions that drew it.
const { DateTime } = require('luxon'); const { richText, lines, toMinor, CURRENCIES, slugify } = require('../utils');
const truthy = (v) => v === true || v === 'on' || v === '1' || v === 'true' || v === 1;
const num = (v) => (v === '' || v === undefined || v === null || Number.isNaN(Number(v)) ? null : Number(v));
const safeUrl = (v) => (/^\s*(javascript|data|vbscript):/i.test(v) ? '' : v);
const read = (f, v, zone) => {
  switch (f.kind) {
    case 'rich': return richText(v); case 'number': return num(v); case 'bool': return truthy(v); case 'media': case 'relation': return num(v);
    case 'money': return v === '' || v == null ? null : toMinor(v); case 'lines': return lines(v).slice(0, 60); case 'date': return v || null;
    case 'datetime': { if (!v) return null; const d = DateTime.fromISO(v, { zone }); return d.isValid ? d.toJSDate() : null; }
    case 'select': return f.options.some(([k]) => k === String(v ?? '')) ? String(v) || null : f.options[0][0] || null; case 'slug': return slugify(v);
    case 'rows': { let rows = v; if (typeof v === 'string') { try { rows = JSON.parse(v || '[]'); } catch { rows = []; } } return (Array.isArray(rows) ? rows : []).slice(0, 60).map((r) => Object.fromEntries(f.fields.map((x) => [x.key, read(x, r?.[x.key], zone)]))).filter((r) => Object.values(r).some((x) => x !== '' && x !== null)); }
    default: { const s = String(v ?? '').trim().slice(0, f.max || (f.kind === 'textarea' ? 20000 : 300)); return /url/.test(f.key) ? safeUrl(s) : s; }
  }
};
const readForm = (fields, body, zone = 'Africa/Lagos') => { const values = {}; const errors = {}; for (const f of fields) { if (f.key.startsWith('_')) continue; const v = read(f, body[f.key], zone); if (f.required && (v === null || v === '' || (Array.isArray(v) && !v.length) || (f.kind === 'rich' && !String(v).replace(/<[^>]+>/g, '').trim()))) errors[f.key] = `${f.label.replace(/ \(.*/, '')} is needed.`; values[f.key] = v; } return { values, errors }; };
const readPrices = (body) => CURRENCIES.map((c) => ({ currency: c, raw: body[`price_${c}`], confirmed: truthy(body[`price_${c}_confirmed`]) })).filter((p) => p.raw !== undefined && String(p.raw).trim() !== '').map((p) => ({ currency: p.currency, amount: Math.max(0, toMinor(p.raw)), confirmed: p.confirmed })).filter((p) => Number.isFinite(p.amount));
module.exports = { readForm, readPrices, read, truthy };
