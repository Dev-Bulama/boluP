const db = require('../db');
const HIDE = /password|secret|token|hash|totp|recovery/i;
const clean = (o) => (o ? JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, HIDE.test(k) && v ? '[hidden]' : v]))).slice(0, 200000) : null);
module.exports = (req, action, entity, id, summary, before, after) => db('audit_log').insert({ user_id: req?.user?.id || null, action, entity, entity_id: id ? String(id) : null, summary: String(summary || '').slice(0, 300), before: clean(before), after: clean(after), ip: req?.ip || null });
