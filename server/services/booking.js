const { DateTime, Interval } = require('luxon'); const db = require('../db'); const settings = require('./settings'); const catalog = require('../repositories/catalog'); const { httpError, token, ref } = require('../utils');
const OPEN = ['pending', 'confirmed']; const HOLD_MINUTES = 15;
const rules = async () => { const s = await settings.load(); return { zone: s.studio_timezone || 'Africa/Lagos', before: Number(s.buffer_before ?? 15), after: Number(s.buffer_after ?? 15), notice: Number(s.min_notice_hours ?? 24), ahead: Number(s.max_days_ahead ?? 60), daily: Number(s.daily_limit ?? 4), step: Number(s.slot_step ?? 30), deposit: Number(s.booking_deposit_percent ?? 100), cancel: Number(s.cancel_window_hours ?? 24), unpaid: Number(s.unpaid_hours ?? 24) }; };
const serviceBySlug = async (slug) => { const s = await db('services').where({ slug, status: 'published', booking_mode: 'calendar' }).whereNull('deleted_at').first(); if (!s) throw httpError(404, 'That service cannot be booked on the calendar.'); await catalog.prices('service', s); return s; };
const units = (s, n) => Math.min(Math.max(Number(n) || s.min_units, s.min_units), Math.max(s.max_units, s.min_units));
const resourcesFor = (serviceId, trx = db) => trx('booking_resources as r').join('resource_services as rs', 'rs.resource_id', 'r.id').where({ 'rs.service_id': serviceId, 'r.status': 'published' }).orderBy('r.position').select('r.*');
// Candidate starts for one studio-local day, before looking at what is already booked.
const candidates = (day, hours, minutes, step) => {
  const out = [];
  for (const h of hours.filter((x) => Number(x.weekday) === day.weekday)) {
    const [sh, sm] = h.start_time.split(':').map(Number); const [eh, em] = h.end_time.split(':').map(Number);
    const end = day.set({ hour: eh, minute: em });
    for (let m = sh * 60 + sm; m < 1440; m += step) { const at = day.set({ hour: Math.floor(m / 60), minute: m % 60 }); if (at.hour !== Math.floor(m / 60) || at.minute !== m % 60) continue; /* clock change gap */ if (at.plus({ minutes }) > end) break; out.push(at); }
  }
  return out;
};
const busy = async (resourceId, from, to, trx = db, { ignoreHold, ignoreBooking } = {}) => {
  const b = await trx('bookings').where({ resource_id: resourceId }).whereIn('status', OPEN).where('block_start', '<', to).where('block_end', '>', from).modify((q) => ignoreBooking && q.whereNot('id', ignoreBooking)).select('block_start', 'block_end', 'starts_at');
  const h = await trx('booking_holds').where({ resource_id: resourceId }).where('expires_at', '>', new Date()).where('block_start', '<', to).where('block_end', '>', from).modify((q) => ignoreHold && q.whereNot('token', ignoreHold)).select('block_start', 'block_end', 'starts_at');
  const x = await trx('blocked_dates').where((q) => q.whereNull('resource_id').orWhere('resource_id', resourceId)).where('starts_at', '<', to).where('ends_at', '>', from).select('starts_at as block_start', 'ends_at as block_end');
  return { all: [...b, ...h, ...x], count: [...b, ...h] };
};
const freeOn = async (service, resource, day, n, r, trx, ignore) => {
  const minutes = service.minutes * n; const hours = await trx('availability_rules').where({ resource_id: resource.id }); const now = DateTime.utc();
  const from = day.startOf('day').minus({ days: 1 }).toJSDate(); const to = day.endOf('day').plus({ days: 1 }).toJSDate(); const b = await busy(resource.id, from, to, trx, ignore);
  if (r.daily && b.count.filter((x) => DateTime.fromJSDate(x.starts_at, { zone: r.zone }).hasSame(day, 'day')).length >= r.daily) return [];
  return candidates(day, hours, minutes, r.step).filter((at) => { if (at < now.plus({ hours: r.notice }) || at > now.plus({ days: r.ahead })) return false; const s = at.minus({ minutes: r.before }).toMillis(); const e = at.plus({ minutes: minutes + r.after }).toMillis(); return !b.all.some((x) => x.block_start.getTime() < e && x.block_end.getTime() > s); });
};
const slots = async ({ service: slug, from, days = 7, units: u, resource }) => {
  const r = await rules(); const service = await serviceBySlug(slug); const n = units(service, u); let list = await resourcesFor(service.id); if (resource) list = list.filter((x) => x.id === Number(resource));
  const start = DateTime.fromISO(from || '', { zone: r.zone }); const first = (start.isValid ? start : DateTime.now().setZone(r.zone)).startOf('day'); const out = new Map();
  for (let i = 0; i < Math.min(42, Math.max(1, Number(days) || 7)); i++) { const day = first.plus({ days: i }); for (const res of list) for (const at of await freeOn(service, res, day, n, r, db)) { const k = at.toUTC().toISO({ suppressMilliseconds: true }); if (!out.has(k)) out.set(k, res.id); } }
  return { zone: r.zone, minutes: service.minutes * n, slots: [...out].sort(([a], [b]) => a.localeCompare(b)).map(([at, id]) => ({ at, resource: id })) };
};
const hold = async ({ service: slug, at, units: u, resource }) => {
  const r = await rules(); const service = await serviceBySlug(slug); const n = units(service, u); const start = DateTime.fromISO(String(at), { zone: 'utc' }); if (!start.isValid) throw httpError(422, 'Choose a time first.');
  let list = await resourcesFor(service.id); if (resource) list = list.filter((x) => x.id === Number(resource));
  for (const res of list) {
    const made = await db.transaction(async (trx) => {
      // The locked row serialises everyone asking for this person or room.
      await trx('booking_resources').where({ id: res.id }).forUpdate().first();
      const ok = (await freeOn(service, res, start.setZone(r.zone).startOf('day'), n, r, trx)).some((x) => x.toMillis() === start.toMillis()); if (!ok) return null;
      const t = token(); const end = start.plus({ minutes: service.minutes * n }); const expires = new Date(Date.now() + HOLD_MINUTES * 60000);
      await trx('booking_holds').insert({ token: t, resource_id: res.id, service_id: service.id, units: n, starts_at: start.toJSDate(), ends_at: end.toJSDate(), block_start: start.minus({ minutes: r.before }).toJSDate(), block_end: end.plus({ minutes: r.after }).toJSDate(), expires_at: expires });
      return { token: t, expires_at: expires.toISOString(), starts_at: start.toISO(), ends_at: end.toISO() };
    }, { isolationLevel: 'read committed' });
    if (made) return made;
  }
  throw httpError(409, 'Someone has just taken that time. Please choose another.');
};
const release = (t) => db('booking_holds').where({ token: String(t) }).del();
const confirm = async ({ hold: t, details, currency, user, free = false }) => {
  const r = await rules();
  return db.transaction(async (trx) => {
    const h = await trx('booking_holds').where({ token: String(t || '') }).first(); if (!h) throw httpError(410, 'Your reserved time has run out. Please choose a time again.');
    await trx('booking_resources').where({ id: h.resource_id }).forUpdate().first();
    if (new Date(h.expires_at) < new Date() && (await busy(h.resource_id, h.block_start, h.block_end, trx, { ignoreHold: h.token })).all.length) throw httpError(409, 'Your reserved time ran out and someone else has taken it. Please choose another.');
    const service = await trx('services').where({ id: h.service_id }).first(); await catalog.prices('service', service, trx); const p = catalog.pick(service, currency); const total = free || !p ? 0 : p.amount * (service.unit && /hour/i.test(service.unit) ? h.units : 1);
    const due = Math.round(total * r.deposit / 100); const row = { ref: ref('BK'), service_id: h.service_id, resource_id: h.resource_id, user_id: user?.id || null, ...details, starts_at: h.starts_at, ends_at: h.ends_at, block_start: h.block_start, block_end: h.block_end, units: h.units, status: due ? 'pending' : 'confirmed', currency: p?.currency || currency, total, due_now: due };
    const [id] = await trx('bookings').insert(row); await trx('booking_holds').where({ id: h.id }).del(); return { ...row, id, service };
  }, { isolationLevel: 'read committed' });
};
const reschedule = async (booking, at) => {
  const r = await rules(); const service = await db('services').where({ id: booking.service_id }).first(); const start = DateTime.fromISO(String(at), { zone: 'utc' }); if (!start.isValid) throw httpError(422, 'Choose a time first.');
  return db.transaction(async (trx) => {
    const res = await trx('booking_resources').where({ id: booking.resource_id }).forUpdate().first(); const ok = (await freeOn(service, res, start.setZone(r.zone).startOf('day'), booking.units, r, trx, { ignoreBooking: booking.id })).some((x) => x.toMillis() === start.toMillis()); if (!ok) throw httpError(409, 'That time is not free. Please choose another.');
    const end = start.plus({ minutes: service.minutes * booking.units }); await trx('bookings').where({ id: booking.id }).update({ starts_at: start.toJSDate(), ends_at: end.toJSDate(), block_start: start.minus({ minutes: r.before }).toJSDate(), block_end: end.plus({ minutes: r.after }).toJSDate(), sequence: booking.sequence + 1, reminded_24_at: null, reminded_1_at: null, updated_at: new Date() }); return trx('bookings').where({ id: booking.id }).first();
  }, { isolationLevel: 'read committed' });
};
const canChange = async (b) => { const r = await rules(); return OPEN.includes(b.status) && DateTime.fromJSDate(b.starts_at) > DateTime.now().plus({ hours: r.cancel }); };
const icsText = (s) => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const ics = (b, service, { cancelled, url, organiser = 'BOLUPONA' } = {}) => { const f = (d) => DateTime.fromJSDate(new Date(d)).toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'"); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BOLUPONA//Booking//EN', `METHOD:${cancelled ? 'CANCEL' : 'PUBLISH'}`, 'BEGIN:VEVENT', `UID:${b.ref}@bolupona`, `SEQUENCE:${b.sequence || 0}`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(b.starts_at)}`, `DTEND:${f(b.ends_at)}`, `SUMMARY:${icsText(`${service.name} with ${organiser}`)}`, `DESCRIPTION:${icsText(`Booking ${b.ref}`)}`, url ? `URL:${url}` : '', `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n'); };
const googleLink = (b, service) => { const f = (d) => DateTime.fromJSDate(new Date(d)).toUTC().toFormat("yyyyMMdd'T'HHmmss'Z'"); return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${service.name} with BOLUPONA`)}&dates=${f(b.starts_at)}/${f(b.ends_at)}&details=${encodeURIComponent(`Booking ${b.ref}`)}`; };
const when = (b, zone) => DateTime.fromJSDate(new Date(b.starts_at)).setZone(zone || b.timezone || 'Africa/Lagos').setLocale('en-GB').toFormat("cccc d LLLL yyyy 'at' HH:mm (ZZZZ)");
module.exports = { rules, slots, hold, release, confirm, reschedule, canChange, candidates, ics, googleLink, when, serviceBySlug, resourcesFor, units, OPEN };
