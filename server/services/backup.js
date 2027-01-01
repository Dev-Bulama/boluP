const fs = require('fs'); const path = require('path'); const zlib = require('zlib'); const { once } = require('events'); const db = require('../db'); const config = require('../config'); const settings = require('./settings');
const dir = path.join(config.storage, 'backups'); const SKIP = new Set(['sessions', 'rate_limits', 'csp_reports', 'booking_holds']);
const plain = (v) => (v instanceof Date ? v.toISOString().slice(0, 19).replace('T', ' ') : v && typeof v === 'object' ? JSON.stringify(v) : v);
// Streams a plain SQL file, so it restores through phpMyAdmin without any special tool.
exports.create = async () => {
  const name = `bolupona-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.sql.gz`; const gz = zlib.createGzip(); const file = fs.createWriteStream(path.join(dir, name), { mode: 0o600 }); gz.pipe(file); const write = async (s) => { if (!gz.write(s)) await once(gz, 'drain'); };
  await write('SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\n'); const [tables] = await db.raw('SHOW TABLES');
  for (const row of tables) { const t = Object.values(row)[0]; const [[c]] = await db.raw('SHOW CREATE TABLE ??', [t]); await write(`DROP TABLE IF EXISTS \`${t}\`;\n${c['Create Table']};\n`); if (SKIP.has(t)) continue; for (let o = 0; ; o += 200) { const rows = await db(t).limit(200).offset(o).modify((q) => { if (/`id` int/.test(c['Create Table'])) q.orderBy('id'); }); if (!rows.length) break; await write(`${db(t).insert(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, plain(v)])))).toString()};\n`); if (rows.length < 200) break; } }
  await write('SET FOREIGN_KEY_CHECKS=1;\n'); gz.end(); await once(file, 'close'); const keep = Number(await settings.get('backup_keep', 7)); for (const old of exports.list().slice(keep)) fs.rmSync(path.join(dir, old.name), { force: true }); return name;
};
exports.list = () => fs.readdirSync(dir).filter((f) => f.endsWith('.sql.gz')).sort().reverse().map((name) => ({ name, size: fs.statSync(path.join(dir, name)).size }));
exports.path = (name) => (exports.list().some((f) => f.name === name) ? path.join(dir, name) : null);
