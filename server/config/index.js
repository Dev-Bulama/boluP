const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '../..');
const envFile = process.env.ENV_FILE || path.join(root, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const env = process.env;
const production = env.NODE_ENV === 'production';
const basePath = (env.BASE_PATH || '').replace(/\/+$/, '').replace(/^(?=[^/])/, '/');
const config = {
  root, production, env: env.NODE_ENV || 'development',
  port: env.PORT || 3000,
  basePath: basePath === '/' ? '' : basePath,
  appUrl: (env.APP_URL || `http://localhost:${env.PORT || 3000}`).replace(/\/+$/, ''),
  trustProxy: Number(env.TRUST_PROXY ?? 1),
  secret: env.APP_SECRET || '',
  storage: path.resolve(root, env.STORAGE_DIR || 'storage'),
  db: { socket: env.DB_SOCKET || '', host: env.DB_HOST || '127.0.0.1', port: Number(env.DB_PORT || 3306), database: env.DB_NAME || '', user: env.DB_USER || '', password: env.DB_PASSWORD || '', pool: Number(env.DB_POOL || 5) },
  admin: { email: env.ADMIN_EMAIL || '', password: env.ADMIN_PASSWORD || '' },
  setupToken: env.SETUP_TOKEN || '', cronToken: env.CRON_TOKEN || '',
  smtp: { host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 465), user: env.SMTP_USER, password: env.SMTP_PASSWORD, from: env.MAIL_FROM },
};
if (production && config.secret.length < 32) throw new Error('APP_SECRET must be at least 32 characters. Set it in .env or in the cPanel Node.js app variables.');
if (!config.secret) config.secret = 'development-only-secret-do-not-use-live';
for (const d of ['uploads', 'private', 'backups', 'logs', 'tmp']) { try { fs.mkdirSync(path.join(config.storage, d), { recursive: true }); } catch (e) { console.error(`Storage folder problem: ${e.message}`); } }
module.exports = config;
