const path = require('path'); const fs = require('fs'); const PDF = require('pdfkit'); const config = require('../config'); const { money } = require('../utils');
// The built-in PDF fonts have no Naira sign, so NGN amounts are written with the currency code.
const cash = (v, c) => money(v, c).replace('₦', 'NGN ').replace('€', 'EUR '); const INK = '#222324';
exports.invoice = (res, { invoice, items, payments, s, date }) => {
  const d = new PDF({ size: 'A4', margin: 50, info: { Title: `Invoice ${invoice.ref}`, Author: s.brand_name } }); res.type('application/pdf').set('Content-Disposition', `inline; filename="${invoice.ref}.pdf"`); d.pipe(res);
  d.rect(0, 0, 596, 110).fill('#0B0B0C'); const logo = path.join(config.root, 'public/brand/icon-192.png'); if (fs.existsSync(logo)) d.image(logo, 45, 18, { width: 74 }); d.rect(0, 110, 596, 5).fill('#FCCB0B');
  d.fill('#FFFFFF').font('Helvetica-Bold').fontSize(22).text(invoice.status === 'paid' ? 'Invoice and receipt' : 'Invoice', 300, 32, { width: 245, align: 'right' }).font('Helvetica').fontSize(11).text(invoice.ref, 300, 62, { width: 245, align: 'right' });
  d.fill(INK).fontSize(10).text(`Issued ${date(invoice.created_at)}`, 50, 145).text(`Status: ${invoice.status}`); d.font('Helvetica-Bold').text('Billed to', 50, 185).font('Helvetica').text(invoice.name).text(invoice.email);
  d.font('Helvetica-Bold').text('From', 330, 185).font('Helvetica').text(s.brand_name, 330).text(s.contact_email || '', 330).text(s.address || '', 330, undefined, { width: 215 });
  let y = 270; const row = (a, b, c, bold) => { d.font(bold ? 'Helvetica-Bold' : 'Helvetica').text(a, 50, y, { width: 300 }); const h = d.heightOfString(a, { width: 300 }); d.text(b, 360, y, { width: 50, align: 'right' }).text(c, 420, y, { width: 125, align: 'right' }); y += Math.max(20, h + 8); if (y > 740) { d.addPage(); y = 60; } };
  row('Description', 'Qty', 'Amount', true); d.moveTo(50, y - 5).lineTo(545, y - 5).stroke(INK); for (const i of items) row(i.description, i.quantity ? String(i.quantity) : '', cash(i.total, invoice.currency)); d.moveTo(50, y).lineTo(545, y).stroke('#A9A9AD'); y += 10;
  row('Total', '', cash(invoice.total, invoice.currency), true); for (const p of payments) row(`Paid ${date(p.verified_at)} by ${p.provider}, ${p.ref}`, '', `-${cash(p.amount, invoice.currency)}`); if (Number(invoice.refunded)) row('Refunded', '', cash(invoice.refunded, invoice.currency)); row('Balance', '', cash(Math.max(0, invoice.total - invoice.paid), invoice.currency), true);
  if (s.invoice_note) d.font('Helvetica').fontSize(9).text(s.invoice_note, 50, y + 25, { width: 495 }); d.end();
};
