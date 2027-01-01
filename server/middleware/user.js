const db = require('../db'); const { json } = db; const { can } = require('../services/permissions'); const { httpError } = require('../utils');
exports.load = async (req, res, next) => {
  req.user = null;
  if (req.session?.userId) {
    const u = await db('users').leftJoin('roles', 'roles.id', 'users.role_id').where('users.id', req.session.userId).whereNull('users.deleted_at').select('users.*', 'roles.key as role', 'roles.name as role_name', 'roles.permissions').first();
    if (u && u.status === 'active') { u.permissions = json(u.permissions, null); u.prefs = json(u.prefs, {}) || {}; req.user = u; }
  }
  res.locals.user = req.user; res.locals.can = (m) => can(req.user, m); next();
};
exports.requireUser = (req, res, next) => (req.user ? next() : req.method === 'GET' ? res.redirect(`${res.locals.base}/account/login?next=${encodeURIComponent(req.originalUrl.slice(res.locals.base.length))}`) : next(httpError(401, 'Please sign in first.')));
exports.requireStaff = (req, res, next) => {
  if (!req.user) return req.method === 'GET' ? res.redirect(`${res.locals.base}/admin/login`) : next(httpError(401, 'Please sign in again.'));
  if (!req.user.role) return next(httpError(403, 'This area is for the studio team.'));
  if (req.user.must_change_password && !req.path.startsWith('/password')) return res.redirect(`${res.locals.base}/admin/password`);
  next();
};
exports.allow = (mod) => (req, res, next) => (can(req.user, mod) ? next() : next(httpError(403, 'Your role does not include this area. Ask the Owner for access.')));
