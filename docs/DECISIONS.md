# Decisions

| Decision | Why |
|---|---|
| Own CSRF token (HMAC, double submit) | The usual package is no longer maintained, and this is a few lines that are easy to test. |
| Sessions and rate limits in MySQL | Shared hosting has no Redis, and the app may run as several processes. |
| No dotenv package | Node 22 reads `.env` itself. |
| A mixing desk, not a piano, on the home page | The owner is a sound engineer and wants to be seen as one. Musician pictures and wording were replaced in migration 002. |
| Real HTML controls under the 3D desk | The desk works for touch, mouse, computer keys and screen readers even when 3D is not available. |
| 3D is skipped without graphics hardware, or on low-memory and data-saving devices | It would stutter. Those visitors get the flat keyboard, which plays the same. Add `?3d=1` to force it. |
| All instrument sounds are synthesised in the browser | No sample licences and almost nothing to download. |
| Animation without GSAP | The movements needed are short; CSS and a small spring do them for a fraction of the size. |
| In-page navigation | The mini-player keeps playing while people browse. Moving between areas with different third-party scripts does a full page load, so scripts never leak into private pages. |
| One `prices` table for services, packages, add-ons, products and workshops | One place to edit currencies. It has no foreign key, because the owner can be one of five tables. |
| Songs and add-ons of a brief are stored as JSON in `briefs.data` | A brief is a letter from a client. Nothing searches inside it. |
| The ₦ sign comes from two tiny derived fonts | Neither brand typeface includes it. They are separate families at the end of the font stack. |
| The logo is redrawn as geometry | The supplied picture is a bitmap. The redrawn version differs by 2.9% mean grey level. Compare them in `docs/screenshots/logo-trace-comparison.png`. |
| Store downloads are generated on the server during setup | The repository is public, so committing paid files would give them away. |
| Demo songs and pictures are generated and committed | They are original, and labelled as studio demos on the site. |
| Email confirmation asks for the password | A link alone would let someone open an account in another person's name and have that person activate it. |
| The browser coming back from a payment proves nothing | Only a signed webhook or a direct question to the provider marks an invoice as paid, and amount and currency must match. |
| Bookings lock their resource row while checking the time | Twenty people can press the same time and exactly one gets it. |
| Playroom shows one octave on phones | Two would make keys narrower than a fingertip. Buttons move up and down. |
| Screenshots at 1x with a reduced palette | Full captures at 2x would add more than 100 MB to the repository. |
| Reference sites were not visited | The build environment blocked them. The brief's own description was used instead, and nothing was copied. |
