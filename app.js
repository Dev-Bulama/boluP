// Startup file for cPanel's "Setup Node.js App" (Phusion Passenger or LiteSpeed) and for local use.
const fs = require('fs'); const path = require('path'); const express = require('express'); const compression = require('compression');
const config = require('./server/config'); const sec = require('./server/middleware/security'); const view = require('./server/middleware/view'); const user = require('./server/middleware/user'); const scripts = require('./server/services/scripts');
const app = express(); app.disable('x-powered-by'); app.set('trust proxy', config.trustProxy); app.set('query parser', 'simple');
const site = express.Router(); const pub = path.join(config.root, 'public');
site.use(compression({ filter: (req, res) => !/^(audio|video|image)\//.test(String(res.getHeader('Content-Type'))) && compression.filter(req, res) }));
site.use(sec.nonce, sec.headers);
site.use('/build', express.static(path.join(pub, 'build'), { maxAge: config.production ? '1y' : 0, immutable: config.production, index: false }));
site.use('/fonts', express.static(path.join(pub, 'fonts'), { maxAge: '1y', immutable: true, index: false }));
site.use('/uploads', express.static(path.join(config.storage, 'uploads'), { maxAge: '30d', index: false, setHeaders: (res) => { res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Content-Security-Policy', "default-src 'none'; media-src 'self'; img-src 'self'"); } }));
site.use(express.static(pub, { maxAge: config.production ? '7d' : 0, index: false, setHeaders: (res, p) => { if (p.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache'); } }));
const system = require('./server/routes/system');
site.use(sec.cookies); site.use(system.before);
site.use('/webhooks', express.json({ limit: '1mb', verify: (req, res, buf) => { req.raw = buf; } }), system.webhooks);
site.use('/csp-report', express.json({ type: () => true, limit: '20kb' }), system.cspReport);
site.use(express.urlencoded({ extended: true, limit: '2mb' }), express.json({ limit: '2mb' }));
site.use(system.setupGuard);
site.use(require('./server/middleware/session'), sec.csrf, user.load, view.locals);
site.use(async (req, res, next) => {
  const active = req.method === 'GET' ? await scripts.activeFor(req.path) : []; res.locals.scripts = active;
  res.setHeader('Content-Security-Policy', sec.policy(res.locals.nonce, scripts.merge(active)));
  if (/^\/(admin|account|checkout|cart|pay|order|invoice|quote|booking|setup)/i.test(req.path)) res.setHeader('Cache-Control', 'no-store'); next();
});
site.use(system.router); site.use('/admin', require('./server/routes/admin')); site.use('/account', require('./server/routes/account')); site.use(require('./server/routes/shop')); site.use(require('./server/routes/site'));
site.use(system.notFound); site.use(system.error);
app.use(config.basePath || '/', site);
const logLine = (e) => { const line = `${new Date().toISOString()} ${e?.stack || e}\n`; console.error(line); fs.appendFile(path.join(config.storage, 'logs/error.log'), line, () => {}); };
app.locals.logLine = logLine; process.on('unhandledRejection', logLine);
// Some hosts load this file and attach the listener themselves. See docs/DEPLOY_CPANEL.md.
if (process.env.APP_EXPORT_ONLY !== 'true' && (require.main === module || !process.env.APP_TEST)) app.listen(config.port, () => console.log(`BOLUPONA is running on ${config.port}`));
module.exports = app;
