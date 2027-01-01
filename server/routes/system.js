const fs = require('fs'); const path = require('path'); const express = require('express'); const { DateTime } = require('luxon');
const config = require('../config'); const db = require('../db'); const sec = require('../middleware/security'); const view = require('../middleware/view'); const settings = require('../services/settings'); const mail = require('../services/mail'); const billing = require('../services/billing'); const { safeEqual, escape, hmac, localPath } = require('../utils'); const { PRESETS } = require('../services/scripts');
const lockFile = path.join(config.storage, 'setup.lock');
let ready = false;
const installed = async () => { if (ready) return true; try { ready = (await db.schema.hasTable('pages')) && !!(await db('pages').first('id')); } catch { ready = false; } return ready; };
const plain = (res, status, title, text) => res.status(status).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title><body style="margin:0;background:#0B0B0C;color:#F6F4EE;font:18px/1.6 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh"><main style="max-width:36rem;padding:2rem"><h1 style="color:#FCCB0B">${escape(title)}</h1><p>${escape(text)}</p></main>`);
exports.before = async (req, res, next) => {
  if (req.path === '/healthz') {
    const out = { app: 'ok' }; try { await db.raw('SELECT 1'); out.database = 'ok'; } catch { out.database = 'down'; } try { fs.accessSync(config.storage, fs.constants.W_OK); out.storage = 'ok'; } catch { out.storage = 'down'; } try { out.mail = (await mail.smtp()) ? 'configured' : 'not configured'; } catch { out.mail = 'unknown'; }
    return res.status(out.database === 'ok' && out.storage === 'ok' ? 200 : 503).json(out);
  }
  next();
};
exports.webhooks = async (req, res, next) => { if (req.method !== 'POST') return res.sendStatus(405); try { const result = await billing.webhook(req.path.slice(1), { raw: req.raw, headers: req.headers, body: req.body }); res.json({ ok: true, result }); } catch (e) { if (e.expose) return res.status(e.status).json({ error: e.message }); next(e); } };
exports.cspReport = [sec.limit('csp', 200, 10), async (req, res) => {
  const r = req.body?.['csp-report'] || {}; const id = Number(req.query.script) || 0; res.sendStatus(204); if (!id || !safeEqual(req.query.sig, hmac(`csp:${id}`).slice(0, 24))) return;
  let blocked = String(r['blocked-uri'] || ''); try { blocked = new URL(blocked).origin; } catch { /* inline, eval and similar */ } const directive = String(r['effective-directive'] || r['violated-directive'] || '').slice(0, 60); if (!blocked || !directive) return;
  const row = await db('csp_reports').where({ script_id: id, directive, blocked: blocked.slice(0, 300) }).first(); if (row) await db('csp_reports').where({ id: row.id }).increment('hits', 1); else await db('csp_reports').insert({ script_id: id, directive, blocked: blocked.slice(0, 300) });
}];
exports.setupGuard = async (req, res, next) => {
  if (req.path === '/setup') return setup(req, res);
  if (await installed()) return next();
  if (!config.db.database) return plain(res, 503, 'Almost there', 'The database details are missing. Add DB_NAME, DB_USER and DB_PASSWORD, then restart the app.');
  let message = 'The database is connected but empty. Run "npm run setup" in the terminal, or open /setup with your setup token.'; try { await db.raw('SELECT 1'); } catch (e) { req.app.locals.logLine(e); message = 'The database refused the connection. Check DB_HOST, DB_NAME, DB_USER and DB_PASSWORD, and that the user is added to the database. Details are in the error log.'; }
  plain(res, 503, 'Setting up', message);
};
// One-time browser setup for hosts without a terminal. Locks itself with a file and by the existence of an Owner.
const setup = async (req, res) => {
  const owner = async () => { try { return !!(await db('users').join('roles', 'roles.id', 'users.role_id').where('roles.key', 'owner').first('users.id')); } catch { return false; } };
  if (fs.existsSync(lockFile) || !config.setupToken || config.setupToken.length < 16 || (await owner())) return plain(res, 404, 'Nothing to set up', 'Setup has already finished, or SETUP_TOKEN (16 or more characters) is not set.');
  const form = (msg = '', log = []) => res.status(msg ? 422 : 200).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>BOLUPONA setup</title><body style="margin:0;background:#F6F4EE;color:#222324;font:17px/1.6 system-ui,sans-serif"><main style="max-width:38rem;margin:auto;padding:2rem"><h1>BOLUPONA setup</h1><p>This checks the server, creates the database tables, adds the starting content and creates your Owner account. It can only be used once.</p>${msg ? `<p role="alert" style="background:#fff;border-left:6px solid #B3261E;padding:1rem">${escape(msg)}</p>` : ''}<ul>${log.map((l) => `<li>${escape(l)}</li>`).join('')}</ul><form method="post"><p><label>Setup token<br><input name="token" type="password" required style="width:100%;padding:.8rem;font:inherit"></label></p><p><label>Owner email<br><input name="email" type="email" required value="${escape(config.admin.email)}" style="width:100%;padding:.8rem;font:inherit"></label></p><p><label>Owner password (12 or more characters)<br><input name="password" type="password" minlength="12" required autocomplete="new-password" style="width:100%;padding:.8rem;font:inherit"></label></p><button style="background:#FCCB0B;border:0;padding:1rem 1.5rem;font:inherit;font-weight:700">Check and install</button></form></main>`);
  if (req.method !== 'POST') return form();
  const origin = req.headers.origin; if (origin && origin !== 'null' && new URL(origin).host !== req.get('host')) return form('This request came from another website.');
  if (!safeEqual(req.body?.token, config.setupToken)) { await new Promise((r) => setTimeout(r, 1500)); return form('The setup token is not right. It is the SETUP_TOKEN value in your app settings.'); }
  const log = []; try {
    log.push(`Node ${process.version}`); await db.raw('SELECT 1'); log.push('Database connected'); fs.accessSync(config.storage, fs.constants.W_OK); log.push('Storage folder is writable');
    await db.migrate.latest(); log.push('Tables created'); await require('../db/seeds').run({ email: req.body.email, password: req.body.password }); fs.writeFileSync(lockFile, new Date().toISOString()); ready = false; res.redirect(`${config.basePath}/admin/login`);
  } catch (e) { req.app.locals.logLine(e); form(e.message, log); }
};
const r = express.Router(); exports.router = r;
r.get('/cron/run', sec.limit('cron', 30, 10), async (req, res) => { if (config.cronToken.length < 16 || !safeEqual(req.query.token, config.cronToken)) return res.sendStatus(404); res.json(await require('../jobs/cron').run()); });
r.use(async (req, res, next) => {
  if (req.method === 'GET') { const hit = await db('redirects').where({ source: req.path }).first(); if (hit) return res.redirect(hit.code, res.locals.url(hit.target)); }
  if (res.locals.s.maintenance && !req.user?.role && !/^\/(admin|webhooks|manifest|sitemap|robots)/.test(req.path)) { res.status(503).set('Retry-After', '3600'); return res.page('pages/message', { title: res.locals.t('maintenance.title', 'We are tuning up'), heading: res.locals.t('maintenance.title', 'We are tuning up'), text: res.locals.t('maintenance.text', 'The site is having a short rest while we make changes. Please come back in a little while.'), noindex: true }); }
  next();
});
r.get('/manifest.webmanifest', (req, res) => { const { s, url } = res.locals; res.type('application/manifest+json').send(JSON.stringify({ name: s.brand_name, short_name: s.brand_name, description: s.seo_description, start_url: url('/'), scope: url('/'), display: 'standalone', background_color: '#0B0B0C', theme_color: '#0B0B0C', icons: [192, 512].map((n) => ({ src: url(`/brand/icon-${n}.png`), sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) })); });
r.get('/robots.txt', (req, res) => { const { s, base } = res.locals; res.type('text/plain').send(s.seo_hide_site ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\n${['admin', 'account', 'cart', 'checkout', 'order', 'invoice', 'quote', 'booking', 'pay'].map((p) => `Disallow: ${base}/${p}`).join('\n')}\n${s.robots_extra ? `${s.robots_extra}\n` : ''}Sitemap: ${mail.url('/sitemap.xml')}\n`); });
r.get('/sitemap.xml', async (req, res) => {
  const c = require('../repositories/catalog'); const rows = []; const add = (p, d) => rows.push(`<url><loc>${escape(mail.url(p))}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`);
  const press = await c.press(); for (const p of await db('pages').where({ status: 'published', noindex: false }).whereNull('deleted_at')) if (p.slug !== 'press' || press.length) add(p.slug === 'home' ? '/' : `/${p.slug}`, p.updated_at);
  for (const x of await c.services()) add(`/services/${x.slug}`, x.updated_at); for (const x of await c.work()) add(`/work/${x.slug}`, x.updated_at); for (const x of await c.articles()) add(`/journal/${x.slug}`, x.updated_at); for (const x of await c.workshops()) add(`/workshops/${x.slug}`, x.updated_at); for (const x of await c.products()) add(`/store/${x.slug}`, x.updated_at);
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows.join('')}</urlset>`);
});
r.get('/feed.xml', async (req, res) => { const list = await require('../repositories/catalog').articles({ limit: 20 }); const { s } = res.locals; res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(s.brand_name)} Journal</title><link>${mail.url('/journal')}</link><description>${escape(s.seo_description)}</description>${list.map((a) => `<item><title>${escape(a.title)}</title><link>${mail.url(`/journal/${a.slug}`)}</link><guid>${mail.url(`/journal/${a.slug}`)}</guid><pubDate>${DateTime.fromJSDate(new Date(a.publish_at || a.created_at)).toRFC2822()}</pubDate><description>${escape(a.excerpt)}</description></item>`).join('')}</channel></rss>`); });
r.get('/offline', (req, res) => res.page('pages/message', { title: res.locals.t('offline.title', 'You are offline'), heading: res.locals.t('offline.title', 'You are offline'), text: res.locals.t('offline.text', 'Your connection has dropped. Anything you were filling in is still here when it returns.'), quiet: true, noindex: true }));
r.get('/script-preview/:id', async (req, res, next) => {
  const u = require('../utils'); if (!u.verifySigned(`script:${req.params.id}`, req.query.sig)) return next(); const row = await db('scripts').where({ id: req.params.id }).first(); if (!row) return next(); const sc = require('../services/scripts');
  res.locals.scripts = [{ ...row, consent: 'necessary', device: 'all' }]; res.setHeader('Content-Security-Policy', sec.policy(res.locals.nonce, sc.merge([row]), `${res.locals.base}/csp-report?script=${row.id}&sig=${hmac(`csp:${row.id}`).slice(0, 24)}`));
  res.page('pages/message', { title: 'Script test page', heading: 'Script test page', text: `“${row.name}” is running on this page only. Open it, send a message, then return to the admin to see whether anything was blocked.`, noindex: true });
});
r.post('/preferences/currency', (req, res) => { const c = req.body.currency; if (res.locals.currencies.includes(c)) res.cookie('bolupona.currency', c, { maxAge: 365 * 864e5, sameSite: 'lax', path: config.basePath || '/' }); res.redirect(res.locals.url(localPath(req.body.next))); });
exports.notFound = (req, res, next) => next(Object.assign(new Error('Page not found'), { status: 404, expose: true }));
exports.error = async (e, req, res, next) => {
  if (res.headersSent) return next(e);
  const zod = e.name === 'ZodError'; const status = zod ? 422 : e.status || e.statusCode || 500; const shown = zod ? 'Please check the highlighted fields.' : e.expose ? e.message : 'Something went wrong on our side. Nothing you entered was charged. Please try again.'; if (status >= 500) req.app.locals.logLine(e);
  const fields = zod ? Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.message])) : undefined; res.status(status);
  if (req.xhr || /json/.test(req.headers.accept || '') || req.headers['x-csrf-token']) return res.json({ error: shown, fields });
  if (!res.page) return plain(res, status, status === 404 ? 'Not found' : 'Something went wrong', shown);
  try { const { t } = res.locals; const title = status === 404 ? t('error.404.title', 'That channel is not on this desk') : status === 403 ? t('error.403.title', 'This door is closed') : status < 500 ? t('error.form.title', 'One thing to fix') : t('error.500.title', 'Something clipped on our side'); const text = status === 404 ? t('error.404.text', 'The page has moved or never existed. Head back and we will find the right fader.') : shown; await (res.show || res.page)('pages/message', { title, heading: title, text, quiet: status === 404, code: status, noindex: true, layout: req.path.startsWith('/admin') && req.user?.role ? 'admin' : 'site' }); } catch (x) { req.app.locals.logLine(x); plain(res, status, 'Something went wrong', shown); }
};
exports.PRESETS = PRESETS;
