const bcrypt = require('bcryptjs'); const { generateSecret, generateURI, verifySync } = require('otplib'); const db = require('../db'); const { json } = db; const { token, hash, encrypt, decrypt, httpError } = require('../utils');
const COMMON = /password|bolupona|123456|qwerty|letmein|welcome|admin/i;
const weak = (p) => (String(p || '').length < 10 ? 'Use at least 10 characters.' : new Set(p).size < 5 || COMMON.test(p) ? 'That password is too easy to guess.' : null);
const hashPassword = (p) => bcrypt.hash(p, 11); const DUMMY = bcrypt.hashSync(token(), 11);
const WRONG = 'That email and password do not match.';
const login = async (email, password, { staff } = {}) => {
  const u = await db('users').where({ email: String(email || '').toLowerCase().trim(), status: 'active' }).whereNull('deleted_at').first(); const ok = await bcrypt.compare(String(password || ''), u?.password_hash || DUMMY);
  if (u?.locked_until && new Date(u.locked_until) > new Date()) throw httpError(429, 'Too many attempts. Wait 15 minutes or reset your password.');
  if (!u || !ok || (staff && !u.role_id)) { if (u) { const n = u.failed_logins + 1; await db('users').where({ id: u.id }).update({ failed_logins: n >= 6 ? 0 : n, locked_until: n >= 6 ? new Date(Date.now() + 15 * 60000) : null }); } throw httpError(401, WRONG); }
  await db('users').where({ id: u.id }).update({ failed_logins: 0, locked_until: null }); return u;
};
// A new session ID at sign-in stops session fixation.
const begin = (req, user) => new Promise((ok, no) => { const keep = { currency: req.session.currency, cart: req.session.cart }; req.session.regenerate((e) => { if (e) return no(e); Object.assign(req.session, keep, { userId: user.id, ip: req.ip, agent: req.get('user-agent') }); db('users').where({ id: user.id }).update({ last_login_at: new Date() }).then(() => req.session.save((x) => (x ? no(x) : ok()))).catch(no); }); });
const totp = { create: (email) => { const secret = generateSecret(); return { secret, uri: generateURI({ issuer: 'BOLUPONA', label: email, secret }) }; }, check: (secret, code) => { try { return !!verifySync({ token: String(code || '').replace(/\s/g, ''), secret, epochTolerance: 30 }).valid; } catch { return false; } } };
const second = async (u, code) => { if (totp.check(decrypt(u.totp_secret), code)) return true; const codes = json(u.recovery_codes, []) || []; const h = hash(String(code || '').trim().toLowerCase()); if (!codes.includes(h)) return false; await db('users').where({ id: u.id }).update({ recovery_codes: JSON.stringify(codes.filter((c) => c !== h)) }); return true; };
const enableTotp = async (u, secret, code) => { if (!totp.check(secret, code)) throw httpError(422, 'That code is not right. Check the time on your phone and try the next code.'); const codes = Array.from({ length: 8 }, () => token(6).toLowerCase().replace(/[^a-z0-9]/g, '0')); await db('users').where({ id: u.id }).update({ totp_secret: encrypt(secret), totp_enabled: true, recovery_codes: JSON.stringify(codes.map(hash)) }); return codes; };
const issue = async (userId, kind, minutes) => { const t = token(32); await db('tokens').where({ user_id: userId, kind }).whereNull('used_at').del(); await db('tokens').insert({ kind, hash: hash(t), user_id: userId, expires_at: new Date(Date.now() + minutes * 60000) }); return t; };
const peek = (kind, t) => db('tokens').where({ kind, hash: hash(t || '') }).whereNull('used_at').where('expires_at', '>', new Date()).first();
const consume = async (kind, t) => { const row = await peek(kind, t); if (!row || !(await db('tokens').where({ id: row.id }).whereNull('used_at').update({ used_at: new Date() }))) throw httpError(410, 'That link has expired or was already used. Ask for a new one.'); return db('users').where({ id: row.user_id }).first(); };
// Work done before an account existed is joined to it once the email address is proven.
const adopt = async (u) => { for (const t of ['bookings', 'briefs', 'quotes', 'orders', 'invoices']) await db(t).where({ email: u.email }).whereNull('user_id').update({ user_id: u.id }); await db('projects').whereNull('user_id').whereIn('brief_id', db('briefs').where({ user_id: u.id }).select('id')).update({ user_id: u.id }); };
module.exports = { login, begin, weak, hashPassword, totp, second, enableTotp, issue, peek, consume, adopt, compare: bcrypt.compare };
