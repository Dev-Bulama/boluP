// Starts the real app on a free port against the test database. Nothing here touches the development data.
const path = require('path'); const fs = require('fs'); const os = require('os');
Object.assign(process.env, { ENV_FILE: '/nonexistent', NODE_ENV: 'test', APP_TEST: '1', DB_HOST: process.env.TEST_DB_HOST || '127.0.0.1', DB_PORT: process.env.TEST_DB_PORT || '3306', DB_NAME: process.env.TEST_DB_NAME || 'bolupona_test', DB_USER: process.env.TEST_DB_USER || 'bolupona', DB_PASSWORD: process.env.TEST_DB_PASSWORD || 'devpass', DB_POOL: '12', APP_SECRET: 'test-secret-test-secret-test-secret-1', APP_URL: 'http://127.0.0.1', STORAGE_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'bolupona-test-')), CRON_TOKEN: 'cron-token-for-tests-1', SETUP_TOKEN: 'setup-token-for-tests-1', RATE_LIMIT_MULTIPLIER: process.env.RATE_LIMIT_MULTIPLIER || '200', TRUST_PROXY: '1' });
if (!/test/.test(process.env.DB_NAME)) throw new Error('The test database name must contain "test".');
const config = require('../server/config'); const db = require('../server/db'); const settings = require('../server/services/settings'); const auth = require('../server/services/auth');
process.on('exit', () => fs.rmSync(config.storage, { recursive: true, force: true })); for (const d of ['uploads', 'private/store', 'logs', 'tmp', 'backups']) fs.mkdirSync(path.join(config.storage, d), { recursive: true });
const OWNER = { email: 'owner@example.test', password: 'First-Keys-2027' }; const PASSWORD = 'Another-Keys-2027'; const realFetch = globalThis.fetch;
let server = null;
const start = async () => {
  await db.raw('SET FOREIGN_KEY_CHECKS=0'); await db.migrate.rollback(undefined, true); await db.migrate.latest(); await require('../server/db/seeds').run({ ...OWNER, log: () => {} });
  const app = require('../app'); server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); }); const base = `http://127.0.0.1:${server.address().port}`; return base;
};
const stop = async () => { globalThis.fetch = realFetch; await new Promise((ok) => { server.closeAllConnections(); server.close(ok); }); await db.destroy(); fs.rmSync(config.storage, { recursive: true, force: true }); };
// A tiny browser: keeps cookies and sends the form token.
class Client {
  constructor(base) { this.base = base; this.jar = {}; this.csrf = ''; }
  async req(method, url, { form, json, raw, headers = {}, csrf = true } = {}) {
    const h = { cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers }; let body; if (form) { h['content-type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(csrf ? { _csrf: this.csrf, ...form } : form).toString(); } else if (json !== undefined) { h['content-type'] = 'application/json'; h.accept = 'application/json'; if (csrf) h['x-csrf-token'] = this.csrf; body = JSON.stringify(json); } else if (raw) { if (csrf) h['x-csrf-token'] = this.csrf; body = raw; }
    const r = await realFetch(url.startsWith('http') ? url : this.base + url, { method, headers: h, body, redirect: 'manual' }); for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); this.jar[kv.slice(0, i)] = kv.slice(i + 1); }
    const type = r.headers.get('content-type') || ''; const buf = Buffer.from(await r.arrayBuffer()); const text = /text|json|xml|javascript|calendar/.test(type) ? buf.toString() : ''; const m = text.match(/name="_csrf" value="([^"]+)"/) || text.match(/<meta name="csrf" content="([^"]+)"/); if (m) this.csrf = m[1];
    return { status: r.status, headers: r.headers, text, buf, json: /json/.test(type) ? JSON.parse(text) : null, to: r.headers.get('location') };
  }
  get(u, o) { return this.req('GET', u, o); } post(u, form, o) { return this.req('POST', u, { form, ...o }); } send(u, json, o) { return this.req('POST', u, { json, ...o }); } put(u, json, o) { return this.req('PUT', u, { json, ...o }); }
  async signIn(email, password, admin) { await this.get(admin ? '/admin/login' : '/account/login'); return this.post(admin ? '/admin/login' : '/account/login', { email, password }); }
}
const makeUser = async (role, email, over = {}) => { const r = role ? await db('roles').where({ key: role }).first() : null; const [id] = await db('users').insert({ email, password_hash: await auth.hashPassword(PASSWORD), first_name: 'Test', last_name: role || 'Client', role_id: r?.id || null, email_verified_at: new Date(), ...over }); return { id, email }; };
const fakeFetch = (routes) => { const calls = []; globalThis.fetch = async (url, o) => { calls.push({ url: String(url), o }); for (const [k, v] of Object.entries(routes)) if (String(url).includes(k)) { const d = typeof v === 'function' ? v(String(url), o) : v; return { ok: true, status: 200, json: async () => d }; } throw new Error(`Unexpected outside request: ${url}`); }; return calls; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { start, stop, Client, makeUser, fakeFetch, sleep, db, settings, config, OWNER, PASSWORD };
