const path = require('path'); const knex = require('knex'); const config = require('../config');
const db = knex({
  client: 'mysql2',
  connection: { ...(config.db.socket ? { socketPath: config.db.socket } : { host: config.db.host, port: config.db.port }), database: config.db.database, user: config.db.user, password: config.db.password, charset: 'utf8mb4', timezone: 'Z', decimalNumbers: true },
  pool: { min: 0, max: config.db.pool },
  acquireConnectionTimeout: 15000,
  migrations: { directory: path.join(__dirname, 'migrations'), tableName: 'migrations' },
});
// MariaDB returns JSON columns as text, MySQL 8 returns objects. This normalises both.
const json = (v, fallback = null) => { if (v === null || v === undefined || v === '') return fallback; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return fallback; } };
module.exports = db; module.exports.json = json;
