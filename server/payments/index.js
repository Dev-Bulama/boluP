// Adapter interface:
//   ready(settings)                      -> boolean
//   start({payment, invoice, back, s})   -> { url }
//   verify(payment, s, hint)             -> { paid, amount (minor units), currency, reference }
//   check(settings)                      -> { live, currencies } after asking the provider whether the saved key works
//   webhook({raw, headers, body}, s)     -> { id, ref } after checking the signature, or throws
const crypto = require('crypto'); const config = require('../config'); const { safeEqual, httpError } = require('../utils');
const call = async (url, { method = 'GET', key, json, form, timeout = 15000 } = {}) => { const r = await fetch(url, { method, signal: AbortSignal.timeout(timeout), headers: { Authorization: `Bearer ${key}`, ...(json ? { 'Content-Type': 'application/json' } : form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: json ? JSON.stringify(json) : form ? new URLSearchParams(form).toString() : undefined }); const d = await r.json().catch(() => ({})); if (!r.ok) throw httpError(502, `The payment provider replied with an error: ${d.message || d.error?.message || r.status}`); return d; };
const bad = () => { throw httpError(401, 'Webhook signature does not match'); };
const paystack = {
  label: 'Card, bank or USSD (Paystack)', currencies: ['NGN', 'USD'], ready: (s) => !!s.paystack_secret,
  async start({ payment, invoice, back, s }) { const d = await call('https://api.paystack.co/transaction/initialize', { method: 'POST', key: s.paystack_secret, json: { email: invoice.email, amount: Number(payment.amount), currency: payment.currency, reference: payment.ref, callback_url: back } }); return { url: d.data.authorization_url }; },
  async check(s) { const d = await call('https://api.paystack.co/balance', { key: s.paystack_secret }); return { live: /^sk_live_/.test(s.paystack_secret), currencies: (d.data || []).map((x) => x.currency) }; },
  async verify(payment, s) { const { data } = await call(`https://api.paystack.co/transaction/verify/${encodeURIComponent(payment.ref)}`, { key: s.paystack_secret }); return { paid: data.status === 'success' && data.reference === payment.ref, amount: data.amount, currency: data.currency, reference: String(data.id) }; },
  webhook({ raw, headers, body }, s) { const mac = crypto.createHmac('sha512', s.paystack_secret).update(raw).digest('hex'); if (!safeEqual(mac, headers['x-paystack-signature'])) bad(); return { id: `${body.event}:${body.data?.id}`, ref: body.data?.reference }; },
};
const flutterwave = {
  label: 'Card, transfer or mobile money (Flutterwave)', currencies: ['NGN', 'USD', 'GBP', 'EUR'], ready: (s) => !!s.flutterwave_secret && !!s.flutterwave_hash,
  async start({ payment, invoice, back, s }) { const d = await call('https://api.flutterwave.com/v3/payments', { method: 'POST', key: s.flutterwave_secret, json: { tx_ref: payment.ref, amount: Number(payment.amount) / 100, currency: payment.currency, redirect_url: back, customer: { email: invoice.email, name: invoice.name }, customizations: { title: 'BOLUPONA' } } }); return { url: d.data.link }; },
  async check(s) { const d = await call('https://api.flutterwave.com/v3/balances', { key: s.flutterwave_secret }); return { live: !/TEST/.test(s.flutterwave_secret), currencies: [].concat(d.data || []).map((x) => x.currency) }; },
  async verify(payment, s) { const { data } = await call(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(payment.ref)}`, { key: s.flutterwave_secret }); return { paid: data.status === 'successful' && data.tx_ref === payment.ref, amount: Math.round(data.amount * 100), currency: data.currency, reference: String(data.id) }; },
  webhook({ headers, body }, s) { if (!safeEqual(headers['verif-hash'], s.flutterwave_hash)) bad(); const d = body.data || body; return { id: `${body.event || 'charge'}:${d.id}`, ref: d.tx_ref || d.txRef }; },
};
const stripe = {
  label: 'Card, Apple Pay or Google Pay (Stripe)', currencies: ['USD', 'GBP', 'EUR', 'NGN'], ready: (s) => !!s.stripe_secret && !!s.stripe_webhook_secret,
  async start({ payment, invoice, back, s }) { const d = await call('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', key: s.stripe_secret, form: { mode: 'payment', client_reference_id: payment.ref, customer_email: invoice.email, success_url: back, cancel_url: back, 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': payment.currency.toLowerCase(), 'line_items[0][price_data][unit_amount]': String(payment.amount), 'line_items[0][price_data][product_data][name]': invoice.description || invoice.ref } }); return { url: d.url, providerRef: d.id }; },
  async check(s) { const d = await call('https://api.stripe.com/v1/balance', { key: s.stripe_secret }); return { live: !!d.livemode, currencies: (d.available || []).map((x) => x.currency.toUpperCase()) }; },
  async verify(payment, s) { if (!payment.provider_ref) return { paid: false }; const d = await call(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(payment.provider_ref)}`, { key: s.stripe_secret }); return { paid: d.payment_status === 'paid' && d.client_reference_id === payment.ref, amount: d.amount_total, currency: String(d.currency).toUpperCase(), reference: d.id }; },
  webhook({ raw, headers, body }, s) { const parts = String(headers['stripe-signature'] || '').split(',').map((p) => p.split('=')); const t = parts.find(([k]) => k === 't')?.[1]; if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) bad(); const mac = crypto.createHmac('sha256', s.stripe_webhook_secret).update(`${t}.${raw}`).digest('hex'); if (!parts.some(([k, v]) => k === 'v1' && safeEqual(mac, v))) bad(); return { id: body.id, ref: body.data?.object?.client_reference_id }; },
};
const manual = { label: 'Bank transfer', currencies: ['NGN', 'USD', 'GBP', 'EUR'], manual: true, ready: () => true };
const sandbox = { label: 'Sandbox payment (development only)', currencies: ['NGN', 'USD', 'GBP', 'EUR'], ready: () => !config.production, async start({ payment, base }) { return { url: `${base}/pay/sandbox/${payment.ref}` }; } };
// Most Nigerian Paystack accounts take naira only, so dollars are offered only once the Owner says the account has them.
const takes = (key, s, currency) => adapters[key].currencies.includes(currency) && !(key === 'paystack' && currency === 'USD' && !s.paystack_usd);
const adapters = { paystack, flutterwave, stripe, manual, sandbox };
const available = (s, currency) => Object.entries(adapters).filter(([k, a]) => (k === 'sandbox' ? !config.production : s[`pay_${k}`] ?? k === 'manual') && a.ready(s) && takes(k, s, currency)).map(([key, a]) => ({ key, label: a.label, manual: !!a.manual })).sort((a, b) => a.manual - b.manual); // the quickest way to pay comes first
module.exports = { adapters, available, takes, call };
