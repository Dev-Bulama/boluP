# BOLUPONA

A playable music-studio website with booking, projects, payments, a store and its own admin. Node.js 22, Express, EJS, MySQL or MariaDB, Three.js and Web Audio. Made for cPanel shared hosting.

**Putting it online:** follow [docs/DEPLOY_CPANEL.md](docs/DEPLOY_CPANEL.md).

## Run it on your computer

You need Node.js 22 or newer and MySQL 8 or MariaDB 10.5 or newer, with an empty database.

```bash
npm install
```

```bash
npm run configure
```

`configure` writes a production `.env`. For development, change `NODE_ENV` to `development` and `APP_URL` to `http://localhost:3000`. That also turns on the sandbox payment.

```bash
npm run setup
```

```bash
npm run dev
```

Open http://localhost:3000. The admin is at `/admin/login`, with the email and one-time password that `configure` printed. You choose a new password the first time.

`npm run seed:demo` adds sample clients, bookings, projects and orders. `npm run seed:demo:clear` removes them. It refuses to run in production.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Bundles the scripts and styles into `public/build`. Commit the result: the server never builds. |
| `npm test` | Unit and integration tests. |
| `npm run test:e2e` | Main journeys in a real browser. |
| `npm run crawl` | Follows every internal link. Add `ADMIN_EMAIL` and `CRAWL_PASSWORD` to include the admin. |
| `npm run a11y` | axe on every page and state. |
| `npm run fit` | Every page at eight more sizes, looking for sideways scrolling. |
| `npm run shots -- --page=home` | Screenshots of one page. `npm run shots:all` takes them all. |
| `npm run package` | Makes `release/bolupona-cpanel.zip` and proves that it starts. |
| `npm run cron` | Reminders, email queue, expired holds, scheduled pages, backups. |

Tests erase their database, so they use `bolupona_test` and refuse any name without "test" in it. Change it with `TEST_DB_NAME`, `TEST_DB_USER` and `TEST_DB_PASSWORD`. `npm run a11y`, `fit` and `shots` need the site running, sample data, and the variables listed at the top of `scripts/shots.js`. Browser checks need Playwright: `npm install --no-save playwright && npx playwright install chromium`.

## More

[Design decisions](docs/DECISIONS.md) · [Database](docs/DATABASE.md) · [Things to confirm before launch](docs/CONTENT_TO_CONFIRM.md) · [Licences](docs/LICENSES.md) · [Progress and test results](docs/PROGRESS.md) · [Design review](docs/DESIGN_REVIEW.md) · [Screenshots](docs/screenshots/index.html)
