const session = require('express-session'); const db = require('../db'); const config = require('../config');
class Store extends session.Store {
  get(sid, cb) { db('sessions').where({ sid }).where('expires_at', '>', new Date()).first().then((r) => cb(null, r ? JSON.parse(r.data) : null)).catch(cb); }
  set(sid, s, cb = () => {}) { const row = { data: JSON.stringify(s), user_id: s.userId || null, expires_at: new Date(s.cookie.expires || Date.now() + 864e5), seen_at: new Date(), ip: s.ip || null, agent: (s.agent || '').slice(0, 255) }; db('sessions').insert({ sid, ...row }).onConflict('sid').merge(row).then(() => cb()).catch(cb); }
  destroy(sid, cb = () => {}) { db('sessions').where({ sid }).del().then(() => cb()).catch(cb); }
  touch(sid, s, cb = () => {}) { db('sessions').where({ sid }).update({ expires_at: new Date(s.cookie.expires || Date.now() + 864e5), seen_at: new Date() }).then(() => cb()).catch(cb); }
}
module.exports = session({ name: 'bolupona.sid', secret: config.secret, store: new Store(), resave: false, saveUninitialized: false, rolling: false, proxy: true, cookie: { httpOnly: true, sameSite: 'lax', secure: config.production ? 'auto' : false, maxAge: 14 * 864e5, path: config.basePath || '/' } });
