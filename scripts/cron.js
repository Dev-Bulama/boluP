require('../server/jobs/cron').run().then((r) => console.log(JSON.stringify(r))).catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => require('../server/db').destroy());
