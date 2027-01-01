// A new one-time password for someone who can no longer sign in to the studio. Only a person with access to this server can run it.
//   npm run admin:password                       the Owner
//   npm run admin:password -- name@example.com   another member of staff
//   add --no-2fa when the phone with the sign-in codes is lost
const crypto = require('crypto'); const db = require('../server/db'); const config = require('../server/config'); const auth = require('../server/services/auth'); const audit = require('../server/services/audit');
(async () => {
  const email = process.argv.slice(2).find((a) => a.includes('@')); const q = db('users').join('roles', 'roles.id', 'users.role_id').whereNull('users.deleted_at').select('users.id', 'users.email', 'users.status', 'users.totp_enabled'); const u = await (email ? q.where('users.email', email.toLowerCase()) : q.where('roles.key', 'owner')).orderBy('users.id').first();
  if (!u) throw new Error(email ? `${email} is not a member of staff.` : 'There is no Owner yet. Run: npm run setup'); if (u.status !== 'active') throw new Error(`${u.email} is switched off.`);
  let password; do password = crypto.randomBytes(12).toString('base64url'); while (auth.weak(password)); const off = process.argv.includes('--no-2fa');
  await db('users').where({ id: u.id }).update({ password_hash: await auth.hashPassword(password), must_change_password: true, failed_logins: 0, locked_until: null, ...(off ? { totp_enabled: false, totp_secret: null, recovery_codes: null } : {}) }); await db('sessions').where({ user_id: u.id }).del(); await db('rate_limits').where('key', 'like', '%admin-%').del();
  await audit(null, 'update', 'users', u.id, `One-time password made from the Terminal${off ? ', sign-in codes switched off' : ''}`);
  console.log(`\nSign in at ${config.appUrl}${config.basePath}/admin/login\n\n  Email:    ${u.email}\n  Password: ${password}\n\nYou choose your own password straight away. Do not share this one.${u.totp_enabled && !off ? '\nYou will also need the code from your phone. If the phone is lost, run this again with: -- --no-2fa' : ''}`);
})().catch((e) => { console.error(`\n${e.message}`); process.exitCode = 1; }).finally(() => db.destroy());
