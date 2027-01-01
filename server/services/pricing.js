const db = require('../db'); const catalog = require('../repositories/catalog'); const settings = require('./settings'); const { httpError } = require('../utils');
const perSong = (unit) => /song|track|episode/i.test(unit || '');
// The same function prices the public estimator, the project form and the draft quote.
const estimate = async ({ service, songs = 1, addons = [], currency = 'USD', rush = false }) => {
  const s = await db('services').where({ slug: String(service || ''), status: 'published' }).whereNull('deleted_at').first(); const qty = Math.min(50, Math.max(1, Number(songs) || 1)); const items = []; let partial = false;
  const add = (row, label) => { const amount = row.prices[currency]; if (amount === undefined) { partial = true; return; } const n = perSong(row.unit) ? qty : 1; items.push({ description: label, quantity: n, unit_amount: amount, total: amount * n }); };
  if (s) { await catalog.prices('service', s); add(s, s.name); }
  if (addons.length) { const rows = await db('addons').whereIn('slug', addons.map(String).slice(0, 20)).where('status', 'published'); await catalog.prices('addon', rows); rows.forEach((r) => add(r, r.name)); }
  let subtotal = items.reduce((a, i) => a + i.total, 0);
  if (rush && subtotal) { const pc = Number(await settings.get('rush_percent', 30)); const fee = Math.round(subtotal * pc / 100); items.push({ description: `Rush fee (${pc}%)`, quantity: 1, unit_amount: fee, total: fee }); subtotal += fee; }
  return { currency, items, total: subtotal, partial };
};
const totals = ({ subtotal, discount = 0, taxPercent = 0 }) => { const d = Math.min(subtotal, Math.max(0, Math.round(discount))); const tax = Math.round((subtotal - d) * Number(taxPercent || 0) / 100); return { subtotal, discount: d, tax, total: subtotal - d + tax }; };
const coupon = async (code, currency, subtotal, trx = db) => {
  const c = await trx('coupons').where({ code: String(code || '').trim().toUpperCase() }).first();
  if (!c || !c.active) throw httpError(422, 'That code is not valid.');
  if (c.expires_at && new Date(c.expires_at) < new Date()) throw httpError(422, 'That code has expired.');
  if (c.max_uses && c.uses >= c.max_uses) throw httpError(422, 'That code has already been used.');
  if (c.currency && c.currency !== currency) throw httpError(422, `That code only works in ${c.currency}.`);
  const discount = c.kind === 'percent' ? Math.round(subtotal * Math.min(100, c.percent || 0) / 100) : Math.min(subtotal, Number(c.kind === 'voucher' ? c.balance : c.amount) || 0);
  return { ...c, discount };
};
const useCoupon = async (trx, code, currency, subtotal) => {
  const row = await trx('coupons').where({ code: String(code).trim().toUpperCase() }).forUpdate().first(); if (!row) throw httpError(422, 'That code is not valid.');
  const c = await coupon(code, currency, subtotal, trx); await trx('coupons').where({ id: c.id }).update({ uses: c.uses + 1, ...(c.kind === 'voucher' ? { balance: Number(c.balance) - c.discount } : {}) }); return c;
};
module.exports = { estimate, totals, coupon, useCoupon, perSong };
