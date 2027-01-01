const db = require('../db'); const { encrypt, decrypt } = require('../utils');
// Every process keeps a short-lived copy, so a change in the admin reaches all of them within seconds.
let cache = null; let loaded = 0; const TTL = 5000;
const SECRET = new Set(['smtp_password', 'paystack_secret', 'flutterwave_secret', 'flutterwave_hash', 'stripe_secret', 'stripe_webhook_secret', 'turnstile_secret']);
const load = async (force) => {
  if (!force && cache && Date.now() - loaded < TTL) return cache;
  const rows = await db('settings'); const next = {};
  for (const r of rows) { if (r.encrypted) { next[r.key] = decrypt(r.value); } else { try { next[r.key] = JSON.parse(r.value); } catch { next[r.key] = r.value; } } }
  cache = next; loaded = Date.now(); return cache;
};
const get = async (key, fallback = null) => { const s = await load(); return s[key] === undefined || s[key] === '' || s[key] === null ? fallback : s[key]; };
const set = async (values) => {
  for (const [key, value] of Object.entries(values)) {
    const encrypted = SECRET.has(key); const v = encrypted ? (value ? encrypt(value) : '') : JSON.stringify(value ?? null);
    await db('settings').insert({ key, value: v, encrypted }).onConflict('key').merge({ value: v, encrypted, updated_at: new Date() });
  }
  return load(true);
};
module.exports = { load, get, set, SECRET };
