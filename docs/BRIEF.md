# BUILD BRIEF: BOLUPONA, a playable music studio website

You are the lead product engineer, 3D/audio developer and brand designer for this project. Build a complete, production-ready website, booking system and CMS for **BOLUPONA**, a music mixing, production and audio services brand. Work through the phases in section 15 until everything in section 16 passes.

**Before you write code**

1. Save this brief as `docs/BRIEF.md` and re-read the relevant section at the start of each phase.
2. Create `CLAUDE.md` with the stack, commands, conventions and the hard rules in section 1.
3. Create `docs/PROGRESS.md` and tick off each page, module and screenshot as you finish it, so work can resume after a context reset.
4. Find the logo at `./brand/bolupona-logo.png`. Open it and look at it. If it is missing, ask me for it before designing anything.

Do not stop to ask for approval between phases. Make sensible decisions, record them in `docs/DECISIONS.md`, and continue. Stop only if the logo is missing or something cannot be undone.

---

## 1. Hard rules

- **Everything works.** No dead links, no "coming soon", no buttons without behaviour, no lorem ipsum, no TODOs in shipped code.
- **Everything is editable.** Every public heading, paragraph, image, price, menu item, SEO field and section order comes from the database and can be changed in the admin. No content is hardcoded in templates.
- **No false claims.** Never invent awards, GRAMMY credits, chart positions, client names, testimonials, statistics or years of experience for BOLUPONA. The reference engineers' credits belong to them. Empty sections hide themselves.
- **The references are inspiration, not source material.** Do not copy their text, photos, discography, artwork, course names or layouts.
- **Sound never plays without a user gesture.** A visible mute control is always available once audio has started.
- **Fully usable without 3D.** Every 3D feature has a working 2D equivalent, and all content is readable with WebGL unavailable.
- **No secrets in the code or the repo.** Everything sensitive lives in `.env`; ship `.env.example`.
- **Must run on cPanel shared hosting** (section 13). Reject any dependency or design that will not.

---

## 2. What the reference sites do, and how BOLUPONA goes further

Visit these for context: `https://www.craigbauer.com/` and `https://www.jonblass.com/`.

| Reference feature | Where | BOLUPONA version |
|---|---|---|
| Bold hero, short credential line, one main action | Both | Playable 3D piano hero, short line, two actions |
| About / biography | Craig Bauer | Full About page with story, approach, gear and FAQ |
| "Book a Mix" contact form; rates discussed on a call | Craig Bauer | Guided project brief with a live estimate, then a quote |
| 1:1 consultation, 90 minutes, paid, calendar booking through a third party | Craig Bauer | Our own booking engine with timezone support and payment |
| Workshops sold as on-demand video | Craig Bauer | Workshops: live seats and replays, with protected playback |
| Presets with cart | Craig Bauer | Store with cart, checkout, licence and secure downloads |
| Mix tips (password-protected page) | Craig Bauer | Open journal, plus members-only articles |
| Login link (goes nowhere) | Craig Bauer | Real client portal |
| Newsletter signup | Craig Bauer | Newsletter with double opt-in, and export |
| Selected discography grid | Both | Filterable work library with audio, video and before/after |
| Stereo and Dolby Atmos mixing | Jon Blass | Both, as separate service pages |
| Streaming playlist embeds | Jon Blass | Click-to-load embeds managed in the CMS |
| Project form: artist, producer, label, song titles and lengths, deadline, extras (performance stems, lead vocal tuning, Atmos mix), rough mix upload | Jon Blass | All of these fields, in a 5-step form with autosave |
| Accordion: process, turnaround, sending files | Jon Blass | The same topics, expanded into a full "How it works" guide |
| Awards list | Jon Blass | Awards module, empty and hidden until real entries are added |
| Press, interviews and mixing course | Jon Blass | Press module, plus Learn |
| Separate studio site | Jon Blass | Studio page with a virtual room and studio booking |

---

## 3. Brand and design system

### 3.1 Read the logo properly

The logo is a circle holding the name **BOLUPONA in eight tall, condensed letters drawn as piano keys**. Thin black slits divide the letters, and heavy black blocks sit like black keys. `B` and `O` are filled with a gold gradient; the remaining six are white keys. The outer ring is charcoal on the left and amber on the right.

**This is the idea behind the whole site: eight letters, eight white keys, one octave (C D E F G A B C).** Every major design choice should trace back to it.

**Important logo facts**

- The file is only 240 × 240 px, and the "white" keys are **transparent**. Placed directly on black, the letters disappear. Always place it on a white circular backplate that fills the ring.
- Trace it faithfully into `brand/logo.svg` with an explicit white fill behind the keys, then compare the trace side by side with the original at 960 px. Do not redesign it. Until the trace matches, use the PNG at no more than 120 px wide.
- Generate from it: favicon set, 180 px touch icon, 192/512 px maskable icons, 1200 × 630 social image and an email header.

### 3.2 Colour tokens (sampled from the logo)

```css
:root{
  --key-gold:#FCCB0B;      /* primary */
  --key-gold-hi:#FCD302;   /* gradient centre */
  --key-amber:#F3AB15;     /* gradient edge */
  --ring-amber:#ECAD4B;    /* fine lines, ring */
  --ebony:#0B0B0C;         /* darkest field */
  --charcoal:#222324;      /* logo charcoal, raised dark surfaces */
  --ivory:#F6F4EE;         /* key white, light field */
  --white:#FFFFFF;
  --ink-gold:#7A5200;      /* gold for TEXT on light fields */
  --mute-dark:#A9A9AD;     /* secondary text on dark */
  --mute-light:#5C5C61;    /* secondary text on light */
  --error-light:#B3261E; --error-dark:#FF8A80;
  --gold-grad:linear-gradient(160deg,#F3AB15 0%,#FCD302 48%,#FCCB0B 68%,#F3AB15 100%);
}
```

Contrast is already checked: gold on ebony 12.8:1, charcoal on gold 10.3:1, ink-gold on ivory 6.3:1. **Gold on white is 1.5:1, so never use gold for text, icons or focus rings on light fields.** Buttons on gold use charcoal text, never white. Recheck contrast for any new pair.

### 3.3 Typography

- **Display:** League Gothic (`@fontsource-variable/league-gothic`), uppercase, tight leading (0.86 to 0.95). Its tall condensed shapes echo the logo. Use it large and sparingly.
- **Text and interface:** Hanken Grotesk (`@fontsource-variable/hanken-grotesk`), 17 to 18 px body, 1.6 line height, maximum 68 characters per line. Tabular numerals for prices, timers and BPM.
- Self-host as WOFF2, subset, preload the two used above the fold, `font-display:swap`, with metric-matched fallbacks.
- Confirm that ₦, £, € and Yorùbá diacritics (ẹ, ọ, ṣ and tone marks) render correctly, and include the needed subsets.

### 3.4 Composition

- **Layout comes from the keyboard.** Use an 8-column desktop grid, one column per key, with hairline slits as structural dividers only where they separate real content. Large panels may drop or rise like pressed keys.
- **Sections alternate like keys:** ebony, ivory, and an occasional full gold field. Not an all-black site with yellow buttons.
- Vary the rhythm: full-bleed audio moments, then quiet editorial pages. Avoid rows of identical rounded cards, generic gradients, glass effects, emoji as icons, and small uppercase labels above every heading.
- Corners are square to 4 px, like keys. Circles are reserved for the logo, knobs and play buttons.
- One line-icon set, inline SVG, consistent stroke.
- Create real visual material rather than using random stock: renders of your own 3D models, macro close-ups of the key bed, waveforms drawn from the actual demo audio, and generated cover art. Every image slot is replaceable in the CMS, and shows its recommended size.

### 3.5 Motion

- One signature movement: **the key press**. A fast 40 to 70 ms drop, then a soft 220 ms return. Use it for buttons, menu items and page transitions.
- Otherwise restrained. Animate `transform` and `opacity` only. Nothing may hide content if JavaScript fails.
- Honour `prefers-reduced-motion`: no scroll-driven camera, no parallax, instant transitions. The piano still plays.

---

## 4. Signature features

Build these to a very high standard. **4.1 matters most**: if time is short, perfect it before starting the rest.

### 4.1 The BOLUPONA Octave: a playable 3D piano (home hero)

A beautifully lit, close-up key bed in Three.js. Eight white keys carry the letters **B O L U P O N A**, and the five black keys sit in their correct positions between them.

- **Mapping:** B=C4, O=D4, L=E4, U=F4, P=G4, O=A4, N=B4, A=C5. Black keys: C#4, D#4, F#4, G#4, A#4.
- **Materials:** B and O in satin gold using the logo gradient, the others in warm ivory, black keys in ebony with a soft edge highlight. Letters are inlaid, tall and condensed, and readable from the default camera angle.
- **Input:** mouse, touch with true multi-touch chords and glissando (Pointer Events), computer keyboard (`A S D F G H J K` white, `W E T Y U` black, `Z`/`X` octave) and MIDI keyboards through Web MIDI, requested only when the visitor clicks "Connect MIDI".
- **Physics:** each key rotates from its back edge with a spring. Velocity affects volume, tone and depth.
- **Sound:** Web Audio with at least 16-voice polyphony, voice stealing, a limiter, gentle reverb and no clicks. Provide Grand, Electric Piano, Organ, Synth Lead and Log Drum (amapiano-style). Synthesise them, or use samples whose licence allows commercial use, recorded in `docs/LICENSES.md`.
- **Visual response:** light spills from the slit beneath a pressed key, and a thin waveform above the keys is driven by a real `AnalyserNode`.
- **Hidden signature:** playing the eight letters in order triggers a short original audio logo, a gold light sweep across the keys, and an optional reward code set in the admin (off by default, with expiry and usage limit).
- **Guidance:** a quiet "Play the name" prompt that fades after the first note, and key labels that can be toggled.
- **Accessibility:** a parallel set of 13 real `<button>` elements, focusable, labelled ("B, note C4") and playable with Enter or Space. Keyboard shortcuts are ignored while typing in a field, and can be turned off.
- **Fallback:** the server renders a static image first, then a playable 2D SVG keyboard if WebGL is unavailable or the device is weak. On phones in portrait, show the full octave legibly with touch targets that work, and never block vertical page scrolling.

### 4.2 The Playroom (`/playroom`)

- Full two-octave 3D piano with the same sound engine, plus sustain, octave shift, volume and metronome.
- **Record** up to 60 seconds, play back, overdub up to 4 layers, clear and undo.
- **8-pad drum grid** with a 16-step sequencer, tempo 60 to 180 BPM, swing, and starter patterns: Afrobeats, Amapiano, Gospel, Hip-hop, Highlife.
- **Learn mode:** falling-note guides for three original melodies composed for the site.
- **Share:** save as a short link (`/playroom/s/:id`) with note data stored as JSON, not audio. Visitors can download a WAV rendered in the browser. Rate-limited, with profanity filtering on titles.
- A "Turn this idea into a record" button opens the project form with the sketch attached.

### 4.3 Hear the Difference: before and after player

- Instant switch between rough and finished versions, sample-synchronised, with a 15 ms crossfade.
- **Loudness-matched** so "louder" is not mistaken for "better", with a visible "Level matched" switch.
- Waveform scrubbing, keyboard control (space, arrows, `X` to swap) and short notes that appear at timestamps explaining what changed.
- Used on the home page, service pages and work pages. Only one player on the site plays at a time.

### 4.4 Mix It Yourself: 3D console (`/mix-room`)

- A 3D mixing desk with six channels (drums, bass, keys, guitar, lead vocal, backing vocals) controlled by draggable faders, pan, mute and solo.
- Real meters, one simple "warmth" control, and a reverb send.
- After playing, press **"Hear the BOLUPONA mix"** to switch to the finished balance and watch the faders glide to their positions.
- On phones and for assistive technology, use a native 2D version built with range inputs.

### 4.5 Immersive Room (on the immersive mixing page)

- A top-down and 3D view of a listener inside a speaker layout. Drag vocals, drums and keys around the room and hear the position change through headphones, using `PannerNode` in HRTF mode.
- Add a "Put your headphones on" prompt and a stereo comparison switch. State that it is a browser demonstration, not a Dolby Atmos render.

### 4.6 Supporting touches

- A persistent mini-player that continues across page navigation.
- Command palette (`Ctrl/Cmd + K`) searching services, work, articles and products.
- Page transitions where eight key-shaped panels drop and lift, under 500 ms, skipped with reduced motion.

### 4.7 Demo audio

Write `scripts/generate-demo-audio.js` to compose and render **original** material: three 20 to 30 second pieces (Afrobeats, gospel, R&B), each with six stems, a deliberately rough mix and a finished mix. For vocal channels use a synthesised lead line, and label them "Lead" honestly. Export compressed audio for the web. Label everything "Studio demo". The admin can replace every file.

### 4.8 Performance budget

- Three.js loads only on pages that use it, after first paint. Initial JavaScript is at most 120 KB gzipped, and the 3D bundle at most 250 KB gzipped plus models.
- Model in code where possible; otherwise compressed GLB under 500 KB. Bake lighting, share materials, and cap device pixel ratio at 2, or 1.5 on mobile.
- Render on demand. Pause when off-screen or the tab is hidden. Dispose of everything on exit. Drop quality automatically below 45 fps.
- Target 60 fps on a mid-range laptop and at least 30 fps on a mid-range Android phone. Key-to-sound delay under 30 ms on desktop.

---

## 5. Services

Create a page for each at `/services/:slug`, grouped as below. Each page has: an outcome-led headline, who it is for, what is included, what you need to send, process, turnaround, revisions, price, add-ons, relevant demo, 4 to 6 FAQs, related services and a booking action.

**Prices are starter values, not confirmed rates.** Store NGN and USD separately and allow GBP and EUR. Do not convert automatically. Each price has a `confirmed` flag, and the admin Launch Checklist lists every unconfirmed one.

### Mix and master
| Service | From (USD / NGN) | Turnaround | How it is booked |
|---|---|---|---|
| Stereo Mixing | $150 / ₦150,000 per song | 5 to 7 days | Project form |
| Immersive Mixing (Dolby Atmos) | $250 / ₦250,000 per song | 7 to 10 days | Project form |
| Mastering (streaming, CD, vinyl pre-master) | $50 / ₦50,000 per song | 2 to 3 days | Project form |
| Stem Mixing and Mastering | $90 / ₦90,000 per song | 3 to 5 days | Project form |
| Lead Vocal Tuning and Editing | $40 / ₦40,000 per song | 2 to 3 days | Project form or add-on |
| Vocal Rescue and Audio Restoration | $45 / ₦45,000 per track | 2 to 4 days | Project form |
| Performance Stems and Alternate Versions | $35 / ₦35,000 per song | 2 days | Add-on |

### Produce and record
| Service | From (USD / NGN) | Turnaround | How it is booked |
|---|---|---|---|
| Music Production and Beatmaking | $250 / ₦250,000 per song | 7 to 14 days | Project form |
| Studio Recording Session | $30 / ₦30,000 per hour, 2-hour minimum | Scheduled | Calendar |
| Arrangement, Keys and Session Musicians | $80 / ₦80,000 per song | 3 to 7 days | Project form |
| Songwriting and Topline | $120 / ₦120,000 per song | 5 to 10 days | Project form |
| Choir, Worship and Live Album Recording | By quote | Scheduled | Quote |

### Sound for brands and screen
| Service | From (USD / NGN) | Turnaround | How it is booked |
|---|---|---|---|
| Film, Series and Advert Scoring | By quote | By scope | Quote |
| Jingles and Sonic Branding | $200 / ₦200,000 | 7 to 10 days | Project form |
| Sound Design and Audio Post | By quote | By scope | Quote |
| Podcast and Voice-over Production | $60 / ₦60,000 per episode | 2 to 4 days | Project form |

### Live and technical
| Service | From (USD / NGN) | Turnaround | How it is booked |
|---|---|---|---|
| Live Sound Engineering | $200 / ₦200,000 per event | Scheduled | Quote |
| Keyboardist or Band for Events | By quote | Scheduled | Quote |
| Studio Setup and Acoustic Consultation | $100 / ₦100,000 | Scheduled | Calendar |

### Learn
| Service | From (USD / NGN) | Length | How it is booked |
|---|---|---|---|
| 1:1 Mix Consultation | $90 / ₦90,000 | 90 minutes | Calendar |
| Written or Video Mix Feedback | $35 / ₦35,000 per song | 3 days | Project form |
| Piano and Music Production Lessons | $25 / ₦25,000 | 60 minutes | Calendar |
| Workshops and Masterclasses | See Workshops | Live or replay | Checkout |
| Artist Development and Release Guidance | $120 / ₦120,000 | 90 minutes | Calendar |

---

## 6. Public pages

Server-rendered, with real finished copy on every one.

1. **Home** `/`: piano hero; brand statement; Hear the Difference; services presented as eight playable keys; how it works in four steps; selected work; Mix Room teaser; workshops and store picks; latest articles; newsletter; closing call to action.
2. **About** `/about`: story, approach, values, equipment and software, FAQ.
3. **Services** `/services` and each `/services/:slug`, with a three-question "Which service do I need?" finder.
4. **Work** `/work` and `/work/:slug`: filter by role, genre, format and year; cover, credits, player, streaming links, video and case notes.
5. **Studio** `/studio`: room, equipment list, gallery, rates, house rules, map that loads on click, and a booking button.
6. **Book** `/book`: choose between calendar booking, project brief and quote.
7. **Start a Project** `/start-a-project`: five-step brief.
8. **How It Works** `/how-it-works`: process, turnaround, revisions, file preparation by DAW (Pro Tools, Logic, Ableton, FL Studio, Cubase), naming, sample rate, delivery.
9. **Rates** `/rates`: currency switch, packages (Single, EP, Album), add-ons and a live estimator.
10. **Consultations** `/consultations`.
11. **Workshops** `/workshops` and `/workshops/:slug`.
12. **Store** `/store`, `/store/:slug`, `/cart`, `/checkout`, `/order/:ref`.
13. **Journal** `/journal` and `/journal/:slug`: categories, tags, search, reading time, inline audio players, members-only flag.
14. **Press** `/press`: videos, podcasts, articles, downloadable press kit. Hidden from menus while empty.
15. **Playroom**, **Mix Room** (section 4).
16. **Contact** `/contact`: form, email, phone, WhatsApp, hours, social links.
17. **FAQ**, **Privacy**, **Terms**, **Refunds and Revisions**, **Cookies**, **Digital Licence**. Mark the legal pages as drafts for a lawyer to review in the admin, not on the public page.
18. **Account** `/account/*` (section 8).
19. Designed **404**, **500**, **maintenance** and **offline** pages. The 404 has a one-octave playable keyboard.

Header: logo, Services, Work, Studio, Learn (Workshops, Journal, Consultations), Store, **Book** button, plus cart, account and currency. On mobile, a full-screen menu with items as tall keys, fully keyboard- and screen-reader-operable.

---

## 7. Booking, projects and payments

### 7.1 Calendar booking

- Choose service, staff member (optional), date and time, details, pay, confirmation.
- Show times in the visitor's timezone with a selector. Store UTC. The studio timezone is a setting, default `Africa/Lagos`.
- The admin controls weekly hours, blocked dates, holidays, length, buffers, minimum notice, maximum days ahead, daily limits, deposit percentage and cancellation window.
- **Prevent double booking:** create a 15-minute hold inside a database transaction with a locked resource row, re-check for overlap including buffers, and expire holds. Write a test that fires 20 simultaneous requests for one slot and confirms exactly one succeeds.
- Confirmation page, email with `.ics`, Google Calendar link, and reminders at 24 hours and 1 hour. Reschedule and cancel through a signed link, following the admin's rules.

### 7.2 Project brief (five steps, autosaved, resumable by emailed link)

1. **You:** first name, last name, email, phone with country code, country.
2. **The record:** artist, producer, label (optional), genre, references, release date.
3. **The songs:** repeatable rows with title, length, track count, BPM, key.
4. **Services:** main service, plus add-ons including performance stems, lead vocal tuning, immersive mix, mastering, instrumental and clean versions. Live estimate. Mix deadline with optional rush fee.
5. **Files:** rough mix upload, or a link (Google Drive, Dropbox, WeTransfer); message; consent.

Uploads: chunked and resumable, WAV/AIFF/MP3/FLAC/M4A/ZIP, size limit set in the admin, content type checked by file signature, stored outside the web root, downloaded only through signed, expiring links. Encourage cloud links for large multitracks because shared hosting has limited space.

### 7.3 Quotes, invoices and payment

- The admin turns a brief into a quote with line items, tax, discount, deposit and expiry. The client accepts online, pays and receives a PDF invoice and receipt.
- Use a payment adapter interface. Ship **Paystack**, **Flutterwave**, **Stripe** and **manual bank transfer** with proof upload. Each can be switched on in the admin; default to manual transfer until keys exist.
- Confirm every payment on the server by webhook signature **and** by verifying reference, amount and currency with the provider. Make webhook handling idempotent. Never trust the browser redirect or store card details.
- Coupons, gift vouchers and refunds recorded. Store money as integer minor units.
- With no keys, show a clear sandbox flow in development only.

---

## 8. Client portal

Email and password with verification, password reset, optional emailed sign-in link and optional two-factor.

- Dashboard of bookings, projects, quotes, invoices, orders, downloads and workshop access.
- **Project room:** status line (Received, Files checked, In progress, First mix, Revisions, Approved, Delivered), messages, file exchange and version history.
- **Timestamped feedback:** play a mix in the browser, click the waveform to comment at that moment, mark comments resolved, count revisions used, compare versions and approve.
- Final delivery unlocks when the balance is paid, with an admin override.
- Profile, notification preferences, data export and account deletion request.

---

## 9. Admin CMS (`/admin`)

A fast, calm, fully responsive dashboard in the brand system. Plain language throughout.

**Access:** the seed script creates the first administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, refuses weak or missing values, and forces a password change at first login. Do not show credentials on the login page. Two-factor by authenticator app with recovery codes, lockout after repeated failures, active session list, and roles: **Owner, Manager, Editor, Engineer, Support** with per-module permissions enforced on the server.

**Modules**

- **Dashboard:** today's bookings, new enquiries, projects awaiting action, revenue by currency, unread messages, storage used, Launch Checklist.
- **Pages:** section builder with reorder, duplicate, hide, live preview at mobile/tablet/desktop sizes, draft/publish, scheduling, revision history and restore.
- **Services, packages, add-ons, work, awards, testimonials, press, workshops, products, journal, FAQs, team, equipment, studio gallery.**
- **Media library:** drag and drop, folders, alt text required for images, focal point, automatic WebP/AVIF sizes, audio waveforms and loudness, a "where used" list, and a warning before deleting something in use.
- **Bookings:** day, week, month and list views, manual booking, availability rules, CSV export.
- **Projects:** board and list, assignment, due dates, internal notes, messages, files, versions.
- **Quotes, invoices, payments, orders, coupons, refunds.**
- **Customers:** history, notes, tags, export and deletion tools.
- **Messages and newsletter:** inbox with replies, subscribers, double opt-in, export.
- **Interactive studio:** piano sounds, key labels, secret melody reward, drum patterns, Mix Room stems and target balance, before/after pairs, shared sketches moderation.
- **Scripts and Chatbot:** section 10.
- **Appearance:** logo versions, colours with a live contrast warning, menus, footer, announcement bar, social links.
- **Settings:** brand details, contact, WhatsApp, hours, currencies, tax, timezone, email server with "send test email", payment keys (encrypted at rest and masked), analytics, cookie text, maintenance mode.
- **SEO:** titles, descriptions, social images, redirects, sitemap and robots settings.
- **Email templates:** editable with variables, preview and test send.
- **Users and roles, audit log** (who changed what, before and after), **backup** (database and media export).

Every list has search, filters, sorting, pagination, bulk actions and a helpful empty state. Every form has inline validation, an unsaved-changes warning and undo or confirm for destructive actions.

---

## 10. Chatbot script manager

Any chatbot or widget can be added **without touching code**.

- Admin screen **Scripts and Chatbot** with "Add script": name, type (chatbot, analytics, pixel, other), code box, position (head, body start, body end), pages (all, include list, exclude list), device, consent category, active switch and order.
- **Quick setup** presets for Tawk.to, Crisp, Tidio, Intercom, Chatbase, Botpress, Voiceflow and a **custom script** option for my own chatbot. Presets ask only for the ID.
- Preview on a test page before publishing, one-click disable, version history, and a global "Disable all third-party scripts" safety switch.
- **Security:** Owner role only, password re-entry required to save, every change logged. Never load custom scripts on `/admin`, `/account`, `/checkout` or login pages.
- **Content Security Policy:** use per-request nonces with `strict-dynamic` and attach the nonce to approved scripts. Each script record lists the extra domains it needs for connections, frames, images, styles, fonts and media; the policy is built from active scripts. Detect blocked requests during preview and show the admin which domain to allow.
- Respect cookie consent by category. Load after the page is interactive.
- Position chat, mini-player, cookie notice and WhatsApp button so they never overlap at 360 px, including the phone safe area.
- Include a small local sample widget so the feature can be tested without an account.

---

## 11. Content to seed

Write complete, specific, natural copy in International English with a confident, warm, musical voice. Short sentences, concrete details, no hype words.

**Direction for the home page** (improve it if you can, keep the idea):

- Headline: **Play the name. Hear the difference.**
- Intro: *BOLUPONA mixes, produces and records music for artists, churches, labels and brands, in the room or online from anywhere in the world.*
- Buttons: **Start a project** and **Hear the difference**
- Closing line: *Your song already has it. Let's bring it out.*

**Two seed profiles**

- `npm run seed` is **safe to launch**: all pages, 24 services, packages, add-ons, FAQs (at least 30), 8 full articles (700+ words each), 4 workshops, 8 store products with real downloadable files, studio demos, legal pages, menus, email templates, settings and availability. No testimonials, awards, press or client credits.
- `npm run seed:demo` adds clearly badged **"Sample"** entries for bookings, clients, projects, testimonials, press and work, so every layout and admin screen can be reviewed. `npm run seed:demo:clear` removes all of it. Demo seeding refuses to run when `NODE_ENV=production`.

**Articles:** How to prepare your session for mixing; What a mix engineer actually does; Stereo or immersive: which does your song need; Gain staging without the headache; Recording clean vocals at home in a noisy city; Mixing Afrobeats low end: kick, log drum and bass; Capturing a choir that sounds like a room, not a wall; Mastering loudness for streaming in plain English.

**Workshops:** Drums That Move; Clean Vocals, Kept Human; The Mix Bus Explained; From Rough to Release. Until real videos are uploaded, offer them as "Register interest" and never sell empty content.

**Store:** generate real, original, usable files, such as a drum one-shot pack, log drum pack, chord MIDI pack, drum loop pack, gospel progression MIDI pack, file-prep checklist PDF, release planner spreadsheet and mix notes template. Include a licence in each download.

Unknown facts such as address, phone, founder's name, founding year, equipment and social links are **settings**. Hide the public element while blank, and list each one in the Launch Checklist. Also create `docs/CONTENT_TO_CONFIRM.md`, including whether BOLUPONA offers immersive mixing and every other listed service.

---

## 12. Technical build

**Stack**

- Node.js 22 LTS, Express 5, EJS server-rendered views, MySQL 8 or MariaDB 10.6+.
- `mysql2` with `knex` for migrations and queries; parameterised queries only.
- Front end: modern CSS with custom properties, vanilla JavaScript modules, Three.js, GSAP for the few timelines that need it, bundled with esbuild.
- `express-session` with a MySQL store, `bcryptjs`, `helmet`, `csrf-csrf`, `express-rate-limit`, `zod`, `multer`, `file-type`, `sanitize-html`, `nodemailer`, `luxon`, `pdfkit`, `otplib`. TipTap for the editor.
- `sharp` for images, loaded optionally: if it fails on the host, uploads still work and the admin sees a notice.
- Current releases of `helmet`, `sanitize-html` and `file-type` need Node 22. If my host only offers Node 20, pin the newest compatible versions and record it.
- Do not use Redis, Docker, WebSockets, a permanently running worker, or any service that needs root access. Use short polling for messages and a database-backed job queue.

**Structure**

```
app.js  server/{config,db/{migrations,seeds},routes,controllers,services,repositories,middleware,jobs,validators,payments,utils}
views/{layouts,partials,sections,pages,account,admin,emails}
client/{styles,scripts,three,audio,admin}   public/build   storage/{uploads,private,backups,logs}
tests/{unit,integration,e2e}   scripts   docs/screenshots   brand
```

Keep routes thin, business logic in services and SQL in repositories. Comment only where the reason is not obvious.

**Database:** design normalised InnoDB tables (`utf8mb4_unicode_ci`) with foreign keys, indexes, timestamps and soft deletes where useful, covering users, roles, sessions, settings, pages, sections, revisions, media, menus, services, packages, prices, work, demos, stems, testimonials, awards, press, articles, workshops, products, carts, orders, bookings, holds, availability, project briefs, projects, versions, comments, messages, quotes, invoices, payments, webhook events, coupons, subscribers, scripts, sketches, redirects, email log, jobs and audit log. Put the ER diagram in `docs/DATABASE.md` using Mermaid.

**Security:** strict CSP with nonces, CSRF protection, secure/httpOnly/sameSite cookies, session rotation at login, rate limits stored in MySQL because several processes may run, honeypot and timing checks on forms with optional Turnstile, output escaping, sanitised rich text, ownership checks on every account and download route, protection against SSRF, path traversal and mass assignment, and generic login errors. Run `npm audit` and resolve high and critical issues.

**SEO:** semantic HTML, canonical URLs, sitemap, robots, social cards, breadcrumbs, RSS, and JSON-LD for the organisation, services, products, articles, events, FAQs and audio where the content is genuinely present.

**Accessibility:** WCAG 2.2 AA. Skip link, visible focus, full keyboard use, correct labels, live regions for player and form status, 44 px touch targets, 200% zoom with no loss, captions and transcripts where there is speech.

**International:** currency switch, locale-aware dates and numbers, international phone input, flexible address fields, right-to-left-safe CSS, and text stored in a structure ready for translation. Launch in English.

**Responsive:** test at 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920 and 2560 px, plus phone landscape. No horizontal scrolling. Admin tables become readable stacked rows on phones.

**App features:** installable, offline page, cached static assets. Never cache account, admin or checkout pages.

---

## 13. cPanel deployment

Assume cPanel's **Setup Node.js App** running on Phusion Passenger or LiteSpeed with CloudLinux limits.

- `app.js` is the startup file in the project root. It listens on `process.env.PORT` with a local default, never a fixed port, and also exports the app. Some hosts require exporting the app without listening, so support `APP_EXPORT_ONLY=true` and document when to use it.
- **Build locally, upload the result.** Ship `public/build` ready-made. The server must need only `npm install --omit=dev`, then migrate and start. Keep build and test tools in `devDependencies`.
- The host keeps `node_modules` in a virtual environment and links it: never upload that folder.
- Work within about 1 GB of memory: database pool of 5, streamed uploads and downloads, no heavy audio or video processing during requests.
- Support `BASE_PATH` for installing in a subfolder. Trust the proxy correctly so HTTPS and visitor IPs are detected.
- Keep uploads, private files and logs in a configurable `STORAGE_DIR` outside the release folder, so updates never erase them.
- **Scheduled work through cPanel Cron Jobs:** `node scripts/cron.js` every 5 minutes for reminders, email queue, expired holds, scheduled publishing and backups, with a lock so runs never overlap. Provide a token-protected URL as an alternative for hosts without command-line cron.
- If there is no terminal access, migrations and seeding must also run through a one-time `/setup` wizard protected by `SETUP_TOKEN`, which checks the environment, tests the database, migrates, seeds, creates the Owner and permanently locks itself.
- `/healthz` reports app, database, storage and mail status without leaking details.
- `npm run package` creates `release/bolupona-cpanel.zip`, excluding development files and secrets, and verifies it by unpacking into a clean folder, installing production dependencies and starting.
- Write `docs/DEPLOY_CPANEL.md` for a non-developer: create the MySQL database and user, upload and extract, create the Node.js app, set environment variables, install, run setup, cron, SSL, email records, payment webhooks, updating, rollback, backup, restore and fixes for 503 errors, blank pages and database refusals.

---

## 14. Screenshots while you build

I want to **see every page as it is finished**, not only at the end.

1. Set up Playwright at the start, with `scripts/shots.js` supporting `npm run shots -- --page=home` and `npm run shots:all`.
2. After finishing each page, capture it at **390 × 844, 768 × 1024 and 1440 × 900**, full page plus first screen, using the demo data.
3. Save as `docs/screenshots/{phase}/{nn}-{page}--{width}.png`. Also capture important states: menu open, form errors, each booking step, confirmation, cart, empty state, piano keys pressed, Mix Room, chatbot active, and every admin module.
4. Make 3D capture reliable: launch Chromium with software WebGL (`--use-angle=swiftshader --enable-unsafe-swiftshader`), and wait for `document.documentElement.dataset.sceneReady === "true"`. Scroll through the page first so lazy content loads. A blank canvas is a failed screenshot.
5. **Open and inspect every screenshot yourself.** Look for overflow, clipped text, overlaps, weak contrast, poor spacing, missing images, and anything generic or unfinished. Fix it and capture again. Record what you changed in `docs/DESIGN_REVIEW.md`.
6. After each phase, tell me which pages are done and give the screenshot paths.
7. Keep `docs/screenshots/index.html` updated as a gallery, grouped by page with the three sizes side by side.
8. Record short videos of the hero piano, Mix Room and booking flow.

---

## 15. Build phases

Finish each phase fully: code, seed content, tests, screenshots, self-review, then commit.

1. **Foundation:** repository, configuration, database, migrations, authentication, roles, design tokens, traced logo, base layout, error pages, Playwright. Also prove that the packaged app starts from a clean folder now, not at the end.
2. **The piano:** feature 4.1 with sound engine, fallback, accessibility and tests. Then the home page around it.
3. **Core pages:** About, Services and details, Work, Studio, How It Works, Rates, Contact, FAQ, legal.
4. **CMS:** page builder, media library and all content modules, connected to the pages built so far.
5. **Booking and projects:** calendar, brief, quotes, payments, emails, client portal and timestamped feedback.
6. **Learn and store:** Journal, Workshops, Consultations, products, cart, checkout, downloads, newsletter.
7. **Interactive studio:** Playroom, Mix Room, before/after player, Immersive Room, mini-player.
8. **Scripts and Chatbot,** consent, analytics, SEO, app features.
9. **Hardening:** security, accessibility, performance, all screen sizes, full test run.
10. **Delivery:** release package, documentation, final gallery.

---

## 16. Definition of done

Check each item by running it, and report the real result.

- [ ] Fresh install works from the README: install, configure, migrate, seed, start.
- [ ] `release/bolupona-cpanel.zip` starts in a clean folder with production dependencies only.
- [ ] Automated tests pass: authentication, permissions, booking overlap and the 20-request race, timezone and daylight-saving changes, price calculation, webhook verification and repeats, upload checks, protected downloads and the script manager's page exclusions.
- [ ] End-to-end tests pass: book a consultation; submit a project brief; quote, accept, pay and deliver; buy a product and download it; edit a page in the admin and see it live; add a chatbot and see it on public pages only.
- [ ] A crawler finds no broken links, no missing images and no browser console errors.
- [ ] Automated accessibility checks show no serious or critical issues, and keyboard-only use has been tested for navigation, piano, booking and checkout.
- [ ] Lighthouse mobile on a production build: Performance 85+ on home and 90+ on content pages; Accessibility, Best Practices and SEO 95+. Layout shift under 0.1.
- [ ] No horizontal scrolling at any listed width.
- [ ] The piano plays by mouse, touch, keyboard and assistive buttons, and the fallback works with WebGL disabled.
- [ ] No lorem ipsum, invented credits, or content copied from the reference sites.
- [ ] Every page and admin module has three inspected screenshots in the gallery.

**Finish with a short report:** what was built, how to log in for the first time, real test and Lighthouse results, screenshot gallery path, deployment guide path, items I need to confirm or supply, and any known limitations. If something was not completed or could not be tested, such as live payments or a physical phone, say so plainly.

Start now with Phase 1.
