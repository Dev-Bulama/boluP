const { z } = require('zod');
const text = (max, msg = 'Please fill this in.') => z.string({ error: msg }).trim().min(1, msg).max(max, `Keep this under ${max} characters.`); const opt = (max) => z.string().trim().max(max, `Keep this under ${max} characters.`).optional().default('');
const email = z.string({ error: 'Enter your email address.' }).trim().toLowerCase().max(190).pipe(z.email('Enter an email address like name@example.com.'));
const phone = z.string().trim().max(40).regex(/^[+()\d\s.-]{6,40}$/, 'Enter the number with its country code, for example +234 801 234 5678.').or(z.literal('')).optional().default('');
const consent = z.any().refine((v) => v === true || v === 'on' || v === '1' || v === 'true', 'Please tick this to continue.');
const song = z.object({ title: text(190, 'Give this song a name, even a working title.'), length: opt(12), tracks: opt(8), bpm: opt(8), key: opt(20) });
module.exports = { z, text, opt, email, phone, consent,
  contact: z.object({ name: text(160, 'Tell us your name.'), email, phone, subject: opt(190), body: text(5000, 'Write a short message.') }),
  booking: z.object({ name: text(160, 'Tell us your name.'), email, phone, notes: opt(2000), timezone: z.string().max(60), consent }),
  briefSteps: {
    1: z.object({ first_name: text(80, 'Enter your first name.'), last_name: text(80, 'Enter your last name.'), email, phone, country: z.string().regex(/^[A-Z]{2}$/, 'Choose your country.') }),
    2: z.object({ artist: text(190, 'Enter the artist or project name.'), producer: opt(190), label: opt(190), genre: opt(80), references: opt(1000), release_date: opt(10) }),
    3: z.object({ songs: z.array(song).min(1, 'Add at least one song.').max(50) }),
    4: z.object({ service: text(120, 'Choose the main service.'), addons: z.array(z.string().max(120)).max(20).optional().default([]), deadline: opt(10), rush: z.boolean().optional().default(false) }),
    5: z.object({ link: z.string().trim().max(500).regex(/^https?:\/\/\S+$/i, 'Enter a full link that starts with https://').or(z.literal('')).optional().default(''), message: opt(5000), consent }),
  },
  checkout: z.object({ name: text(160, 'Tell us your name.'), email, country: z.string().max(2).optional().default(''), consent }),
};
