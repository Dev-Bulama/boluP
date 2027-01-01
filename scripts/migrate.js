const db = require('../server/db');
(async () => {
  const down = process.argv.includes('--reset');
  if (down) { if (process.env.NODE_ENV === 'production') throw new Error('--reset is refused in production'); await db.migrate.rollback(undefined, true); }
  const [, done] = await db.migrate.latest();
  console.log(done.length ? `Database updated: ${done.join(', ')}` : 'Database is already up to date.');
})().catch((e) => { console.error('Migration failed: ' + e.message); process.exitCode = 1; }).finally(() => db.destroy());
