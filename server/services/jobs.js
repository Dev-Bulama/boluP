const db = require('../db');
const claim = async () => { const row = await db('jobs').where({ status: 'queued' }).where('run_at', '<=', new Date()).orderBy('id').first(); if (!row) return null; const n = await db('jobs').where({ id: row.id, status: 'queued' }).update({ status: 'running', attempts: row.attempts + 1, updated_at: new Date() }); return n ? row : claim(); };
// Work is claimed with a conditional update, so two processes never run the same job.
const drain = async (max = 25) => {
  let done = 0;
  for (; done < max; done++) {
    const job = await claim(); if (!job) break;
    try { if (job.kind === 'email') await require('./mail').send(JSON.parse(job.payload)); await db('jobs').where({ id: job.id }).update({ status: 'done', error: null }); } catch (e) {
      const last = !e.hold && job.attempts + 1 >= 5;
      await db('jobs').where({ id: job.id }).update({ status: last ? 'failed' : 'queued', attempts: e.hold ? 0 : job.attempts + 1, error: e.message.slice(0, 500), run_at: new Date(Date.now() + (e.hold ? 30 : 5 * 2 ** job.attempts) * 60000) });
      if (last && job.kind === 'email') { const p = JSON.parse(job.payload); await db('email_log').insert({ to_email: p.to, subject: p.template || 'message', template: p.template || null, status: 'failed', error: e.message.slice(0, 500) }); }
    }
  }
  return done;
};
const withLock = async (name, fn) => { const c = await db.client.acquireConnection(); try { const [r] = await c.promise().query('SELECT GET_LOCK(?, 0) AS ok', [`bolupona_${name}`]); if (!r[0].ok) return false; try { await fn(); } finally { await c.promise().query('SELECT RELEASE_LOCK(?)', [`bolupona_${name}`]); } return true; } finally { db.client.releaseConnection(c); } };
module.exports = { drain, withLock };
