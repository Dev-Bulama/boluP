// Plain-language drafts. Each page carries an admin-only note asking for a lawyer's review.
const NOTE = 'Draft: ask a lawyer to review this page before launch';
const P = (slug, title, intro, body) => ({ slug, title, review_note: NOTE, seo_description: intro, sections: [{ type: 'page-header', data: { tone: 'ivory', heading: title, intro } }, { type: 'richtext', data: { tone: 'white', heading: '', body } }] });
const h = (t, ...p) => `<h2>${t}</h2>${p.map((x) => (Array.isArray(x) ? `<ul>${x.map((i) => `<li>${i}</li>`).join('')}</ul>` : `<p>${x}</p>`)).join('')}`;
module.exports = [
  P('privacy', 'Privacy', 'What we collect, why, and what you can ask us to do with it.', [
    h('The short version', 'We collect what we need to answer you, do the work and keep accounts. We do not sell your information. Your music stays private.'),
    h('What we collect', ['Contact details you give us: name, email, phone and country.', 'Project details: briefs, files, comments, messages and bookings.', 'Payment records: amount, currency, reference and result. Card details go straight to the payment company and never reach us.', 'Technical records needed to run the site safely, such as internet address, browser type and sign-in times.', 'Sketches you choose to share from the Playroom. They contain notes, not recordings.']),
    h('Why we use it', 'To do work you asked for, to send messages about that work, to protect accounts and payments, to meet legal and tax duties, and, only if you sign up, to send our newsletter.'),
    h('Who else sees it', 'Companies that help us run the service: our web host, our email provider and the payment provider you choose. They may only use your information to provide that service. We may also share information if the law requires it.'),
    h('Where it is kept', 'Our suppliers may store information outside your country. We choose suppliers that protect it properly.'),
    h('How long we keep it', ['Project files: at least 90 days after delivery.', 'Invoices and payment records: as long as tax law requires.', 'Messages and accounts: until you ask us to delete them or they are no longer needed.', 'Unfinished briefs: up to 90 days.']),
    h('Your choices', 'You can see, correct, export or delete your information. If you have an account, export and deletion are in your account settings. Otherwise, write to us through the <a href="/contact">contact page</a>. You can leave the newsletter with one click in any issue. You may also complain to the data protection authority where you live.'),
    h('Children', 'Lessons for people under 18 are booked by a parent or guardian, and their details are the ones we keep.'),
    h('Changes', 'If we change this page in a way that matters, we will say so here and, where it affects you directly, by email.')].join('')),
  P('terms', 'Terms', 'The agreement between you and us, in language you can read.', [
    h('Who this covers', 'These terms apply when you use this website, book time, buy from the store or hire us for a project. If your quote says something different, the quote wins.'),
    h('Quotes and prices', 'Prices marked “from” are starting points. Your quote gives the exact price, what is included and the date. It stays open until the date written on it.'),
    h('Payment', 'Projects start when the deposit arrives. Final files are released when the balance is paid, unless we agree otherwise in writing. Bookings and store items are paid in full or by the deposit shown at checkout.'),
    h('Your material', 'You promise that you own what you send us, or have permission to use it, including samples, lyrics and performances. You keep a backup. We take good care of files but cannot replace your only copy.'),
    h('Who owns what', 'You own your recordings and songs. Paying us to mix, master, edit or record does not give us a share in them. For production, songwriting, scoring and jingles, ownership, splits and usage are written in your quote. Rights pass to you when you have paid in full.'),
    h('Changes and approval', 'Your quote says how many rounds of changes are included. One round is one complete list. Extra rounds are charged at the rate shown in your quote. If we hear nothing for 30 days after sending a version, we may treat it as approved.'),
    h('Sessions', 'Please arrive on time and treat the room and the people in it with respect. You are responsible for your guests and for damage they cause.'),
    h('Store items', 'Downloads come with the <a href="/licence-terms">Digital Licence</a>.'),
    h('Credit and promotion', 'A credit for our role is appreciated. We will only use your released music to show our work if you agree.'),
    h('When things go wrong', 'If we make a mistake, tell us and we will put it right. Except where the law says otherwise, the most we can be responsible for is the amount you paid for the work in question. Neither of us is responsible for events outside our control.'),
    h('Accounts', 'Keep your password safe. We may close accounts that are used to harm others or the service.'),
    h('Disputes', 'Please talk to us first. Most things are solved in one conversation. If not, the law and courts of the country where BOLUPONA is registered apply, without taking away rights the law gives you where you live.')].join('')),
  P('refunds', 'Refunds and Revisions', 'What happens when plans change or something is not right.', [
    h('Revisions', 'Your quote lists the rounds of changes that are included. One round is one complete list. If a change corrects our own mistake, it does not count as a round.'),
    h('Cancelling a project', ['Before we start: your deposit is returned in full, less any payment charges we cannot recover.', 'After we start, before the first version: we keep the part of the deposit that covers work already done.', 'After the first version: the deposit is not refundable, and the balance is only due if you want the final files.']),
    h('Bookings', ['You can move or cancel online until the change window closes. The time is shown on your booking page.', 'If you cancel before that, we return what you paid.', 'If you cancel after that, or do not arrive, the amount paid for that session is kept, because we cannot offer the time to someone else.', 'If we cancel, you choose a new time or a full refund.']),
    h('Store downloads', 'Because downloads are delivered at once, we cannot take them back. If a file is broken or is not what we described, write to us within 14 days. We will fix it or refund you. Nothing here limits rights you have under consumer law.'),
    h('Workshops', 'You can cancel a live seat up to 48 hours before it starts for a full refund. If we move the date and you cannot make it, you get a full refund.'),
    h('How refunds are paid', 'We refund to the method you used, usually within 10 working days. Your bank may take a little longer to show it.'),
    h('Ask', 'Write to us through the <a href="/contact">contact page</a> with your reference number.')].join('')),
  P('cookies', 'Cookies', 'The small files this site saves, and the ones it only saves if you agree.', [
    h('Needed', 'These keep you signed in, protect forms, remember your currency and hold your basket. The site cannot work without them.', ['bolupona.sid: your session', 'bolupona.csrf: protects forms from misuse', 'bolupona.currency: the currency you chose', 'bolupona.cart: your basket', 'bolupona.consent: your answer to the cookie notice']),
    h('Your browser’s storage', 'The Playroom and the project form save your work on your own device so you do not lose it. Nothing is sent until you press a button.'),
    h('Optional', 'If we use chat, statistics or advertising tools, they load only after you agree to that category. You can agree to one and refuse another.'),
    h('Changing your mind', 'Use “Cookie choices” at the bottom of any page, at any time.')].join('')),
  P('licence-terms', 'Digital Licence', 'What you can do with sounds, loops, MIDI files and documents from our store.', [
    h('You can', ['Use them in as many songs, beats, films, adverts, games and shows as you like.', 'Release and sell that work anywhere in the world, with no royalties and no credit owed to us.', 'Change, layer, chop and process everything.', 'Keep copies on your own computers and backups.']),
    h('You cannot', ['Resell, share or give away the files, or changed versions of them, by themselves or inside another sample pack, template or sound library.', 'Register a single sound or loop on its own, unchanged, with a content recognition service.', 'Share your download link or account.']),
    h('Who it covers', 'One person or one studio. If a label or a school needs more, <a href="/contact">ask us</a>.'),
    h('Where the sounds come from', 'Everything in the store was made by BOLUPONA. Nothing was sampled from anyone else’s recording.'),
    h('How long it lasts', 'For ever, as long as you keep to it. If it is broken, the right to use the files in new work ends. Music you have already released properly is not affected.')].join('')),
];
