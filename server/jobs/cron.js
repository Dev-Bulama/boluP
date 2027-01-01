const db = require('../db'); const { json } = db; const settings = require('../services/settings'); const jobs = require('../services/jobs'); const notices = require('../services/notices'); const pages = require('../services/pages'); const files = require('../services/files');
const H = 3600000;
exports.run = async () => {
  const out = {}; const ran = await jobs.withLock('cron', async () => {
    const now = new Date(); const s = await settings.load();
    for (const [hours, col, label] of [[24, 'reminded_24_at', '24 hours'], [1, 'reminded_1_at', '1 hour']]) { const due = await db('bookings').where({ status: 'confirmed' }).whereNull(col).where('starts_at', '>', now).where('starts_at', '<=', new Date(+now + hours * H)).select('id', 'starts_at'); for (const b of due) { if (await db('bookings').where({ id: b.id }).whereNull(col).update({ [col]: now })) { if (hours === 1 || b.starts_at - now > 2 * H) await notices.bookingReminder(b.id, label); } } out[`reminders_${hours}h`] = due.length; }
    out.holds = await db('booking_holds').where('expires_at', '<', now).del();
    out.expired_bookings = await db('bookings').where({ status: 'pending', is_sample: false }).where('created_at', '<', new Date(now - Number(s.unpaid_hours ?? 24) * H)).whereNotExists(db('invoices').join('payments', 'payments.invoice_id', 'invoices.id').whereRaw('invoices.booking_id = bookings.id').whereNotNull('payments.proof_id')).update({ status: 'expired' });
    out.pages = 0; for (const p of await db('pages').whereNotNull('publish_at').where('publish_at', '<=', now).whereNotNull('draft')) { await pages.publish(p.id, json(p.draft)); out.pages++; }
    out.quotes = await db('quotes').where({ status: 'sent' }).where('expires_on', '<', now.toISOString().slice(0, 10)).update({ status: 'expired' });
    out.jobs = await jobs.drain(60);
    await db('sessions').where('expires_at', '<', now).del(); await db('rate_limits').where('reset_at', '<', Date.now()).del(); await db('tokens').where('expires_at', '<', new Date(now - 30 * 24 * H)).del(); await db('jobs').where({ status: 'done' }).where('updated_at', '<', new Date(now - 14 * 24 * H)).del();
    for (const f of await db('files').where({ status: 'uploading' }).where('created_at', '<', new Date(now - 3 * 24 * H)).limit(50)) await files.remove(f);
    const last = Number(s.last_backup || 0); if (s.backup_enabled !== false && Date.now() - last > 24 * H) { await settings.set({ last_backup: Date.now() }); out.backup = await require('../services/backup').create(); }
  }); return ran ? { ok: true, ...out } : { ok: true, skipped: 'another run is still working' };
};
