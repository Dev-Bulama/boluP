const crypto = require('crypto'); const helmet = require('helmet'); const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const db = require('../db'); const config = require('../config'); const { hmac, safeEqual, httpError } = require('../utils');

exports.nonce = (req, res, next) => { res.locals.nonce = crypto.randomBytes(18).toString('base64'); next(); };
exports.headers = helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false, crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, hsts: config.production ? { maxAge: 15552000, includeSubDomains: false } : false });

const EMBEDS = ['https://challenges.cloudflare.com', 'https://open.spotify.com', 'https://embed.music.apple.com', 'https://w.soundcloud.com', 'https://www.youtube-nocookie.com', 'https://player.vimeo.com', 'https://www.openstreetmap.org', 'https://audiomack.com', 'https://bandcamp.com'];
// The policy is assembled per request; approved scripts contribute only the domains written on their record.
exports.policy = (nonce, extra = {}, reportTo) => {
  const add = (k) => (extra[k] || []).join(' ');
  return [`default-src 'self'`, `script-src 'nonce-${nonce}' 'strict-dynamic' 'self' https:`, `style-src 'self' 'unsafe-inline' ${add('style')}`, `img-src 'self' data: blob: ${add('img')}`, `font-src 'self' data: ${add('font')}`, `media-src 'self' blob: data: ${add('media')}`, `connect-src 'self' blob: data: ${add('connect')}`, `frame-src 'self' ${EMBEDS.join(' ')} ${add('frame')}`, `worker-src 'self' blob:`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self' https://checkout.stripe.com https://checkout.paystack.com https://checkout.flutterwave.com`, `frame-ancestors 'self'`, reportTo ? `report-uri ${reportTo}` : ''].filter(Boolean).map((s) => s.trim()).join('; ');
};

const COOKIE = 'bolupona.csrf';
exports.cookies = (req, res, next) => { req.cookies = {}; for (const p of (req.headers.cookie || '').split(';')) { const i = p.indexOf('='); if (i > 0) { try { req.cookies[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } catch { /* malformed cookie */ } } } next(); };
exports.csrf = (req, res, next) => {
  let secret = req.cookies[COOKIE];
  if (!/^[\w-]{24,}$/.test(secret || '')) { secret = crypto.randomBytes(24).toString('base64url'); res.cookie(COOKIE, secret, { httpOnly: true, sameSite: 'lax', secure: config.production && req.secure, path: config.basePath || '/', maxAge: 30 * 864e5 }); }
  res.locals.csrf = hmac(`csrf:${secret}`);
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin; if (origin && origin !== 'null') { let host; try { host = new URL(origin).host; } catch { host = ''; } if (host !== req.get('host')) return next(httpError(403, 'This request came from another website.')); }
  const given = req.headers['x-csrf-token'] || req.body?._csrf || req.query._csrf;
  if (!safeEqual(given, res.locals.csrf)) return next(httpError(403, 'Your page was open for too long. Please reload it and try again.'));
  next();
};

class MySqlStore {
  constructor(prefix) { this.prefix = prefix; }
  init(o) { this.windowMs = o.windowMs; }
  async increment(k) {
    const key = `${this.prefix}:${k}`.slice(0, 190); const now = Date.now(); const reset = now + this.windowMs;
    await db.raw('INSERT INTO rate_limits (`key`, hits, reset_at) VALUES (?, 1, ?) ON DUPLICATE KEY UPDATE hits = IF(reset_at < ?, 1, hits + 1), reset_at = IF(reset_at < ?, ?, reset_at)', [key, reset, now, now, reset]);
    const r = await db('rate_limits').where({ key }).first(); return { totalHits: r.hits, resetTime: new Date(Number(r.reset_at)) };
  }
  async decrement(k) { await db('rate_limits').where({ key: `${this.prefix}:${k}` }).where('hits', '>', 0).decrement('hits', 1); }
  async resetKey(k) { await db('rate_limits').where({ key: `${this.prefix}:${k}` }).del(); }
}
exports.limit = (name, max, minutes, by) => rateLimit({ windowMs: minutes * 60000, limit: () => (process.env.RATE_LIMIT_MULTIPLIER ? max * Number(process.env.RATE_LIMIT_MULTIPLIER) : max), standardHeaders: 'draft-7', legacyHeaders: false, store: new MySqlStore(name), keyGenerator: (req) => (by ? by(req) : ipKeyGenerator(req.ip || '0.0.0.0')), handler: (req, res, next) => next(httpError(429, 'Too many attempts. Please wait a few minutes and try again.')) });

// Hidden field and minimum fill time. Both are invisible to people and cheap for us.
exports.botCheck = (req, res, next) => {
  const t = Number(String(req.body?._ts || '').split('.')[0]); const ok = safeEqual(String(req.body?._ts || '').split('.')[1], hmac(`ts:${t}`));
  if (req.body?.website_url || !ok || Date.now() - t < 1200) return next(httpError(422, 'We could not confirm that form. Please wait a moment and send it again.'));
  delete req.body.website_url; delete req.body._ts; next();
};
exports.stamp = () => { const t = Date.now(); return `${t}.${hmac(`ts:${t}`)}`; };
