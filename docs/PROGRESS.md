# Progress

All ten phases in the brief are built. Results below are from 1 January 2027.

| Check | Result |
|---|---|
| Unit and integration tests | 77 of 77 pass: accounts, roles, bookings with a 20-request race, clock changes, prices, webhooks and repeats, uploads, protected downloads, script rules, CMS |
| Browser tests | 14 of 14 pass: book, buy and download, brief to final delivery, edit a page, add a chatbot, keyboard only, touch, no WebGL |
| Links | 1,056 addresses including the admin, no broken ones |
| Accessibility (axe) | 223 checks on pages and states at two sizes, no remaining issues |
| Sideways scrolling | None at 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560 or phone landscape |
| Screenshots | Every page and admin screen at three sizes, no page errors |
| Release ZIP | Unpacked in a clean folder, production packages only, set up and started |
| cPanel guide | Rehearsed from a fresh clone on Linux, not on a real cPanel account |
| Backup | Restored into an empty database and compared |

## Lighthouse, mobile, production mode
| Page | Performance | Accessibility | Best practices | SEO | CLS |
|---|---:|---:|---:|---:|---:|
| Home, flat keyboard | 100 | 100 | 100 | 100 | 0 |
| Home, 3D drawn by the processor | 70 | 100 | 100 | 100 | 0 |
| Services, a service, rates, journal, contact | 100 | 100 | 100 | 100 | 0 |
| Mix Room, without 3D | 100 | 100 | 100 | 100 | 0.005 |

The test machine has no graphics hardware, so neither home figure shows a real phone drawing 3D. Measure the live site with PageSpeed Insights.

## Not tested
- Live payments. Paystack, Flutterwave and Stripe were tested with signed messages and imitated replies, not real accounts.
- Real email delivery, and a real cPanel server.
- Physical phones, Safari, Firefox, screen readers and MIDI keyboards. Browser checks used Chromium.
- The sound by ear. It was only measured.
- The two reference sites could not be opened from the build environment.
