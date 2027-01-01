# Working on BOLUPONA

The full brief is `docs/BRIEF.md`. Read the matching section before changing a feature.

## Rules
- Never invent awards, credits, clients, testimonials, numbers or years of experience. Anything unconfirmed goes in `docs/CONTENT_TO_CONFIRM.md`.
- Sound only starts after a visitor presses something. The site must work fully without 3D and without sound.
- Everything a visitor reads is editable in the admin: pages, content types, or `t('key', 'Default')` in a view (Settings > Wording).
- No secrets in the repository. It must run on shared hosting: no native build steps, no Redis, no background workers.
- Prices, totals and permissions are always worked out on the server.
- Third-party scripts never load on `/admin`, `/account`, `/checkout`, payment or sign-in pages. The rule is `BLOCKED` in `server/services/scripts.js`.

## Where things are
- `app.js` starts the site. `server/routes` has one file per area; `server/services` has the logic.
- `server/cms` describes admin forms, page sections and settings as data. Adding a field there adds it to the admin.
- `views/sections` are the building blocks of pages. `client` is the browser code; run `npm run build` after changing it and commit `public/build`.
- `server/db/migrations`: after launch, add a new numbered file; never edit an old one.
- `server/db/seeds` only adds what is missing, so it is safe to repeat.

## Before finishing a change
`npm run build`, `npm test`, `npm run test:e2e`, then `npm run shots -- --page=<name>` and look at the pictures at all three sizes.
