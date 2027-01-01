// Connects the site to its mailbox. Finds the right mail server by itself, tests the sign-in, and sends a message before anything is saved.
//   npm run email
const os = require('os'); const nodemailer = require('nodemailer'); const db = require('../server/db'); const config = require('../server/config'); const settings = require('../server/services/settings'); const mail = require('../server/services/mail'); const jobs = require('../server/services/jobs'); const audit = require('../server/services/audit'); const { until, close } = require('./lib/ask');
const address = (x) => /^[^\s@'"<>]+@[^\s@'"<>]+\.[^\s@'"<>]+$/.test(x);
const attempt = async (host, port, user, pass) => { const t = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000, auth: { user, pass } }); try { await t.verify(); return t; } catch (e) { t.close(); throw e; } };
(async () => {
  const s = await settings.load(); const owner = await db('users').join('roles', 'roles.id', 'users.role_id').where('roles.key', 'owner').first('users.email');
  console.log('\nEmail for BOLUPONA. Press Enter to accept the value in [brackets].\n'); const user = (await until('Mailbox', s.smtp_user || owner?.email || '', address, 'Enter the full address, for example info@bolupona.com')).toLowerCase(); const domain = user.split('@')[1];
  const typed = await until('Mail server (Enter to find it)', 'auto', Boolean, 'Needed.'); const [name, p] = typed.split(':'); const hosts = typed === 'auto' ? [...new Set([`mail.${domain}`, domain, os.hostname()].filter((h) => h.includes('.')))] : [name]; const ports = p ? [Number(p)] : [465, 587];
  let good; for (let n = 0; n < 3 && !good; n++) {
    const pass = await until('Password of this mailbox (hidden while you type)', '', Boolean, 'Needed.', true); let refused; const why = []; console.log('Trying the mail server...');
    for (const host of hosts) { for (const port of ports) { try { good = { host, port, pass, transport: await attempt(host, port, user, pass) }; break; } catch (e) { why.push(`  ${host}:${port} ${e.message.slice(0, 160)}`); if (e.code === 'EAUTH') { refused = true; break; } } } if (good || refused) break; }
    if (!good && !refused) throw new Error(`No mail server answered:\n${why.join('\n')}\nIn cPanel > Email Accounts, press "Connect Devices" beside the mailbox. Run this again and type the Outgoing Server shown there.`);
    if (!good) console.log('  The mail server refused this password. Try again, or set a new one in cPanel > Email Accounts > Manage.');
  }
  if (!good) throw new Error('The password was refused three times.'); console.log(`  Signed in to ${good.host}:${good.port}`);
  const to = await until('Send a test message to', owner?.email || user, address, 'Enter an email address.'); await good.transport.sendMail({ from: `BOLUPONA <${user}>`, to, subject: 'BOLUPONA email is working', text: `This test came from ${config.appUrl}. Booking confirmations, receipts and password links will be sent from ${user}.` }); good.transport.close();
  await settings.set({ smtp_host: good.host, smtp_port: good.port, smtp_user: user, smtp_password: good.pass, mail_from: s.mail_from || `BOLUPONA <${user}>`, notify_email: s.notify_email || user }); await audit(null, 'update', 'settings', null, 'Email server set from the Terminal');
  await db('jobs').where({ kind: 'email', status: 'queued' }).where('error', 'like', 'Email server is not set up%').update({ run_at: new Date() }); const sent = await jobs.drain(60);
  console.log(`\nDONE. The test message went to ${to}. Look in the spam folder too.${sent ? `\n${sent} waiting messages were handled as well.` : ''}\nStudio notices go to ${s.notify_email || user}.`);
})().catch((e) => { console.error(`\nNothing was saved. ${e.message}`); process.exitCode = 1; }).finally(async () => { close(); await db.destroy(); });
