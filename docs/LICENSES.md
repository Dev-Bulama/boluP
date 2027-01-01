# Licences

## Typefaces
| Font | Licence | Where |
|---|---|---|
| League Gothic | SIL Open Font Licence 1.1 | `public/fonts/league-*.woff2` |
| Hanken Grotesk | SIL Open Font Licence 1.1 | `public/fonts/hanken-*.woff2` |
| Naira Display, Naira Text | SIL Open Font Licence 1.1. One ₦ glyph each, built from the two fonts above by `scripts/build-naira-font.py` and renamed | `public/fonts/naira-*.woff2` |

## Sound
Every demo song, store sound and preview is generated from mathematics by `scripts/generate-demo-audio.js`, `scripts/generate-store-files.js` and `scripts/lib`. No recordings or sample packs were used. The instruments on the site are synthesised live with Web Audio.

## Pictures
Every picture in `public/media/art` is rendered by `scripts/generate-art.js` from 3D models written for this project. No stock photographs and no AI image generator.

## Logo
Supplied by BOLUPONA (`brand/bolupona-logo.png`). `brand/logo.svg` and the icons are drawn from it. All rights belong to BOLUPONA.

## Software on the server
| Package | Licence |
|---|---|
| archiver, compression, express, express-rate-limit, express-session, file-type, helmet, knex, luxon, multer, mysql2, otplib, pdfkit, qrcode, sanitize-html, zod | MIT |
| nodemailer | MIT-0 |
| bcryptjs | BSD-3-Clause |
| ejs, sharp (optional) | Apache-2.0 |

## In the browser bundle
three (MIT), TipTap (MIT, admin only).

## Only for building and testing
esbuild (MIT), subset-font (BSD-3-Clause), lighthouse (Apache-2.0), @axe-core/playwright (MPL-2.0), Playwright (Apache-2.0).

## Names
Dolby Atmos is a trademark of Dolby Laboratories. The names of payment companies, chat tools and music software belong to their owners. The site uses them only to say what it works with.
