const fs = require('fs'); const path = require('path'); const ejs = require('ejs'); const { DateTime } = require('luxon');
const config = require('../config'); const settings = require('../services/settings'); const db = require('../db'); const catalog = require('../repositories/catalog'); const icon = require('../utils/icons'); const u = require('../utils'); const { stamp } = require('./security');
const views = path.join(config.root, 'views'); let manifest = {};
const readManifest = () => { try { manifest = JSON.parse(fs.readFileSync(path.join(config.root, 'public/build/manifest.json'), 'utf8')); } catch { manifest = {}; } }; readManifest();
const opts = { cache: config.production, root: views, views: [views], rmWhitespace: false };
const render = (view, data) => new Promise((ok, no) => ejs.renderFile(path.join(views, `${view}.ejs`), data, opts, (e, h) => (e ? no(e) : ok(h))));
let menuCache = null; let menuAt = 0;
const menus = async () => { if (!menuCache || Date.now() - menuAt > 5000) { const rows = await db('menu_items').where('visible', true).orderBy('position'); const [press] = await db('press').where('status', 'published').count('* as n'); const list = press.n ? rows : rows.filter((r) => r.url !== '/press'); menuCache = {}; for (const r of list.filter((x) => !x.parent_id)) (menuCache[r.location] ||= []).push({ ...r, children: list.filter((c) => c.parent_id === r.id) }); menuAt = Date.now(); } return menuCache; };
const currencyFor = (req, s) => { const on = s.currencies?.length ? s.currencies : ['USD', 'NGN']; const c = req.cookies['bolupona.currency']; if (on.includes(c)) return c; if (/-NG\b/i.test(req.headers['accept-language'] || '') && on.includes('NGN')) return 'NGN'; return on.includes(s.default_currency) ? s.default_currency : on[0]; };
exports.render = render; exports.resetMenus = () => { menuCache = null; };
exports.locals = async (req, res, next) => {
  const s = await settings.load(); const base = config.basePath; const L = res.locals; if (!config.production) readManifest();
  const url = (p = '/') => (/^(https?:|mailto:|tel:|#|blob:|data:)/.test(p || '') ? p : `${base}${p?.startsWith('/') ? p : `/${p || ''}`}`);
  const strings = s.strings || {};
  Object.assign(L, {
    base, url, s, icon, strings, path: req.path, year: new Date().getFullYear(), currency: currencyFor(req, s), currencies: s.currencies?.length ? s.currencies : ['USD', 'NGN'], stamp: stamp(), config,
    asset: (n) => url(`/build/${manifest[n] || n}`), preload: () => manifest.__chunks || [],
    t: (key, text, vars) => { const v = strings[key] || text; return vars ? v.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : v; },
    money: u.money, esc: u.escape, strip: u.stripTags, rich: u.richText, sign: u.sign,
    price: (row) => { const p = catalog.pick(row, L.currency); return p ? { ...p, text: u.money(p.amount, p.currency) } : null; },
    allPrices: (row) => JSON.stringify(row.prices || {}),
    date: (d, f = 'd LLLL yyyy', zone = s.studio_timezone || 'Africa/Lagos') => (d ? DateTime.fromJSDate(new Date(d)).setZone(zone).setLocale('en-GB').toFormat(f) : ''),
    day: (d, f = 'd LLLL yyyy') => (d ? DateTime.fromJSDate(new Date(d), { zone: 'utc' }).setLocale('en-GB').toFormat(f) : ''),
    bytes: (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`),
    picture: (m, { sizes = '100vw', cls = '', eager = false, alt } = {}) => {
      if (!m) return ''; const set = (f) => (m.variants?.[f] || []).map(([w, p]) => `${url(m.url.slice(base.length).replace(m.path, p))} ${w}w`).join(', ');
      const src = ['avif', 'webp'].filter((f) => set(f)).map((f) => `<source type="image/${f}" srcset="${set(f)}" sizes="${sizes}">`).join('');
      return `<picture class="${cls}">${src}<img src="${m.url}" alt="${u.escape(alt ?? m.alt)}" ${m.width ? `width="${m.width}" height="${m.height}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="object-position:${m.focal_x}% ${m.focal_y}%"></picture>`;
    },
  });
  L.logo = s.logo_media ? (await require('../services/media').byIds([s.logo_media]))[s.logo_media]?.url || url('/brand/logo.svg') : url('/brand/logo.svg');
  const menu = await menus(); L.menu = menu;
  L.cartCount = 0; if (req.cookies['bolupona.cart']) { const [r] = await db('cart_items').join('carts', 'carts.id', 'cart_items.cart_id').where('carts.token', req.cookies['bolupona.cart']).count('* as n'); L.cartCount = Number(r.n); }
  L.flash = req.session?.flash; if (L.flash) delete req.session.flash;
  // Page body first, then the layout around it, so a page can set the title and head extras.
  res.page = async (view, data = {}) => { const page = { title: '', description: '', schema: [], bodyClass: '', ...data }; const all = { ...req.app.locals, ...L, ...data, page }; const body = await render(view, all); res.type('html').send(await render(`layouts/${data.layout || 'site'}`, { ...all, body })); };
  res.flash = (message, kind = 'ok') => { req.session.flash = { message, kind }; };
  next();
};
