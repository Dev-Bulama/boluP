const crypto = require('crypto'); const sanitize = require('sanitize-html'); const config = require('../config');
const key = crypto.createHash('sha256').update('data:' + config.secret).digest();
const token = (n = 24) => crypto.randomBytes(n).toString('base64url');
const hash = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const hmac = (v) => crypto.createHmac('sha256', config.secret).update(String(v)).digest('base64url');
const safeEqual = (a, b) => { const x = Buffer.from(String(a ?? '')); const y = Buffer.from(String(b ?? '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const encrypt = (text) => { const iv = crypto.randomBytes(12); const c = crypto.createCipheriv('aes-256-gcm', key, iv); const d = Buffer.concat([c.update(String(text), 'utf8'), c.final()]); return [iv, c.getAuthTag(), d].map((b) => b.toString('base64url')).join('.'); };
const decrypt = (v) => { try { const [iv, tag, d] = String(v).split('.').map((s) => Buffer.from(s, 'base64url')); const c = crypto.createDecipheriv('aes-256-gcm', key, iv); c.setAuthTag(tag); return Buffer.concat([c.update(d), c.final()]).toString('utf8'); } catch { return ''; } };
// Signed, expiring links: sign('download:12') -> "exp.sig"
const sign = (subject, minutes = 30) => { const exp = Math.floor(Date.now() / 1000) + Math.round(minutes * 60); return `${exp}.${hmac(`${subject}|${exp}`)}`; };
const verifySigned = (subject, sig) => { const [exp, mac] = String(sig || '').split('.'); return Number(exp) > Date.now() / 1000 && safeEqual(mac, hmac(`${subject}|${exp}`)); };
const ref = (prefix) => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return `${prefix}-${Array.from(crypto.randomBytes(7), (b) => a[b % a.length]).join('')}`; };
const slugify = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 110);
const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stripTags = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const richText = (html) => sanitize(html || '', {
  allowedTags: ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 's', 'u', 'a', 'blockquote', 'code', 'pre', 'hr', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
  allowedAttributes: { a: ['href', 'title', 'target', 'rel'], th: ['scope'] }, allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  transformTags: { a: (tag, at) => ({ tagName: 'a', attribs: /^https?:/.test(at.href || '') ? { ...at, rel: 'noopener' } : at }) },
});
const DECIMALS = { NGN: 2, USD: 2, GBP: 2, EUR: 2 }; const CURRENCIES = Object.keys(DECIMALS);
const money = (minor, currency, locale = 'en-GB') => {
  const v = Number(minor || 0) / 100; const sym = { NGN: '₦', USD: '$', GBP: '£', EUR: '€' }[currency] || `${currency} `;
  return (v < 0 ? '-' : '') + sym + new Intl.NumberFormat(locale, { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).format(Math.abs(v));
};
const toMinor = (v) => Math.round(Number(String(v ?? '').replace(/[,\s]/g, '')) * 100);
const lines = (v) => Array.isArray(v) ? v : String(v || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const httpError = (status, message) => Object.assign(new Error(message), { status, expose: true });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Only ever redirect inside this site
const localPath = (v, fallback = '/') => (typeof v === 'string' && /^\/(?![/\\])[^\r\n]*$/.test(v) ? v : fallback);
module.exports = { token, hash, hmac, safeEqual, encrypt, decrypt, sign, verifySigned, ref, slugify, escape, stripTags, richText, money, toMinor, CURRENCIES, lines, httpError, clamp, localPath };
