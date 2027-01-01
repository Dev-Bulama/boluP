const db = require('../db'); const { json } = db; const settings = require('./settings'); const mail = require('./mail'); const { adapters, takes } = require('../payments'); const { ref, token, money, httpError } = require('../utils');
const createInvoice = async (data, trx = db) => { const row = { ref: ref('INV'), token: token(), ...data, due_now: data.due_now ?? data.total, status: data.total ? 'unpaid' : 'paid' }; const [id] = await trx('invoices').insert(row); return { ...row, id, paid: 0 }; };
const dueNow = (i) => { const left = Number(i.total) - Number(i.paid); return Math.max(0, Number(i.paid) < Number(i.due_now) ? Number(i.due_now) - Number(i.paid) : left); };
const start = async (invoice, provider, { back, base }) => {
  const s = await settings.load(); const a = adapters[provider]; const amount = dueNow(invoice); if (!a || !a.ready(s) || !takes(provider, s, invoice.currency)) throw httpError(422, 'That payment method is not available.'); if (!amount) throw httpError(409, 'This invoice is already paid.');
  const payment = { ref: ref('PAY'), invoice_id: invoice.id, provider, currency: invoice.currency, amount }; const [id] = await db('payments').insert(payment); if (a.manual) return { payment: { ...payment, id } };
  const r = await a.start({ payment, invoice, back, base, s }); if (r.providerRef) await db('payments').where({ id }).update({ provider_ref: r.providerRef }); return { payment: { ...payment, id }, url: r.url };
};
// Everything that should happen once, when money arrives.
const onPaid = async (trx, inv, after) => {
  if (inv.booking_id) { const b = await trx('bookings').where({ id: inv.booking_id }).first(); if (b.status === 'pending') { await trx('bookings').where({ id: b.id }).update({ status: 'confirmed', updated_at: new Date() }); after.push(() => require('./notices').bookingConfirmed(b.id)); } else if (['expired', 'cancelled'].includes(b.status)) after.push(() => mail.notify('studio_notice', { title: 'Payment for a closed booking', message: `${inv.name} paid for ${b.ref}, which is ${b.status}. Offer a new time, or refund the payment.`, link: mail.url(`/admin/bookings/${b.id}`) })); }
  if (inv.order_id) {
    const o = await trx('orders').where({ id: inv.order_id }).first();
    if (o.status === 'pending') { await trx('orders').where({ id: o.id }).update({ status: 'paid', updated_at: new Date() }); for (const i of await trx('order_items').where({ order_id: o.id, item_type: 'workshop' })) await trx('workshop_access').insert({ workshop_id: i.item_id, order_id: o.id, email: o.email }).onConflict(['workshop_id', 'email']).ignore(); after.push(() => mail.queue(o.email, 'order_paid', { name: o.name, ref: o.ref, link: mail.url(`/order/${o.ref}?key=${o.token}`) })); }
  }
};
// Safe to call any number of times for the same payment: the row lock and status check make repeats harmless.
const settle = async (paymentRef, { amount, currency, reference, note }) => {
  const after = [];
  const result = await db.transaction(async (trx) => {
    const p = await trx('payments').where({ ref: paymentRef }).forUpdate().first(); if (!p) throw httpError(404, 'Payment not found'); if (p.status === 'paid') return { repeated: true, payment: p };
    if (Number(amount) !== Number(p.amount) || currency !== p.currency) { await trx('payments').where({ id: p.id }).update({ status: 'mismatch', note: `Provider reported ${money(amount, currency)}, expected ${money(p.amount, p.currency)}` }); return { mismatch: true, payment: p }; }
    const inv = await trx('invoices').where({ id: p.invoice_id }).forUpdate().first(); const paid = Number(inv.paid) + Number(p.amount);
    await trx('payments').where({ id: p.id }).update({ status: 'paid', provider_ref: reference || p.provider_ref, verified_at: new Date(), note: note || null });
    await trx('invoices').where({ id: inv.id }).update({ paid, status: paid >= Number(inv.total) ? 'paid' : 'part', updated_at: new Date() });
    await onPaid(trx, inv, after); after.push(() => mail.queue(inv.email, 'receipt', { name: inv.name, amount: money(p.amount, p.currency), ref: inv.ref, link: mail.url(`/invoice/${inv.ref}?key=${inv.token}`) }));
    after.push(() => mail.notify('studio_notice', { title: 'Payment received', message: `${money(p.amount, p.currency)} from ${inv.name} for ${inv.ref}.`, link: mail.url('/admin/finance/invoices') }));
    return { payment: { ...p, status: 'paid' }, invoice: { ...inv, paid } };
  });
  for (const f of after) await f(); return result;
};
const verify = async (payment) => { const a = adapters[payment.provider]; if (!a?.verify || payment.status === 'paid') return payment.status === 'paid'; const r = await a.verify(payment, await settings.load()); if (!r.paid) return false; const out = await settle(payment.ref, r); return !out.mismatch; };
const webhook = async (provider, request) => {
  const s = await settings.load(); const a = adapters[provider]; if (!a?.webhook || !a.ready(s)) throw httpError(404, 'Unknown provider'); const e = a.webhook(request, s);
  try { await db('webhook_events').insert({ provider, event_id: String(e.id).slice(0, 190) }); } catch (x) { if (x.code === 'ER_DUP_ENTRY') return 'repeat'; throw x; }
  const done = async (result) => { await db('webhook_events').where({ provider, event_id: String(e.id).slice(0, 190) }).update({ result }); return result; };
  const p = e.ref ? await db('payments').where({ ref: e.ref, provider }).first() : null; if (!p) return done('ignored');
  try { return done((await verify(p)) ? 'paid' : 'not paid'); } catch (x) { await db('webhook_events').where({ provider, event_id: String(e.id).slice(0, 190) }).del(); throw x; } // let the provider retry
};
const refund = async (paymentId, amount, reason, userId) => db.transaction(async (trx) => { const p = await trx('payments').where({ id: paymentId }).forUpdate().first(); if (!p || p.status !== 'paid') throw httpError(422, 'Only a paid payment can be refunded.'); const [{ total }] = await trx('refunds').where({ payment_id: p.id }).sum('amount as total'); if (!(amount > 0) || Number(total || 0) + amount > Number(p.amount)) throw httpError(422, 'The refund is more than what was paid.'); await trx('refunds').insert({ payment_id: p.id, amount, reason, user_id: userId }); await trx('invoices').where({ id: p.invoice_id }).increment('refunded', amount); const inv = await trx('invoices').where({ id: p.invoice_id }).first(); if (Number(inv.refunded) >= Number(inv.paid)) { await trx('invoices').where({ id: inv.id }).update({ status: 'refunded' }); if (inv.order_id) await trx('orders').where({ id: inv.order_id }).update({ status: 'refunded' }); } return p; });
const publicInvoice = async (reference, key) => { const i = await db('invoices').where({ ref: reference }).first(); if (!i) throw httpError(404, 'Invoice not found'); return i; };
module.exports = { createInvoice, dueNow, start, settle, verify, webhook, refund, publicInvoice, json };
