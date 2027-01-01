// Builds brand/logo.svg from measured geometry, then every icon that derives from it.
// Coordinates are in a 960-unit space: exactly 4x the original 240px file.
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const out = path.join(root, 'public/brand');
fs.mkdirSync(out, { recursive: true });
const K = '#0B0B0C';
const r = (x1, x2, y1, y2, f = K) => `<rect x="${x1}" y="${y1}" width="${+(x2 - x1).toFixed(1)}" height="${y2 - y1}" fill="${f}"/>`;
const marks = [
  r(119.5, 125, 333, 474), r(119.5, 125, 511, 654), r(187, 198, 60, 940), `<path d="M168 500l22-20v40z" fill="${K}"/>`,
  r(250, 257, 363, 629), r(308, 320, 60, 940),
  r(401, 439.5, 60, 735, 'url(#block)'), r(432, 440, 730, 940),
  r(488, 493, 60, 763), r(539.5, 548, 60, 940),
  r(605.5, 611, 158, 612), r(631, 671, 656, 940), r(661, 671, 60, 940),
  r(711.5, 716.5, 248, 703), r(757, 767, 60, 940), r(793.5, 799, 388, 940),
  r(826, 834.5, 60, 940), r(855, 860, 460, 503), r(855, 860, 547, 940),
].join('');
const svg = ({ plate = true, ring = true } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ring ? '22 46 906 908' : '58 84 832 832'}" role="img" aria-label="BOLUPONA"><defs><linearGradient id="gold" x1=".42" y1="0" x2=".58" y2="1"><stop offset=".08" stop-color="#F3AB15"/><stop offset=".3" stop-color="#F8B618"/><stop offset=".56" stop-color="#FCD302"/><stop offset=".72" stop-color="#FCCB0B"/><stop offset=".92" stop-color="#F3AB15"/></linearGradient><linearGradient id="block" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#101011"/><stop offset=".72" stop-color="#2b2c2f"/><stop offset=".95" stop-color="#141415"/></linearGradient><linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#222324"/><stop offset=".6" stop-color="#4c4d50"/><stop offset=".85" stop-color="#222324"/></linearGradient><linearGradient id="amber" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#ECAD4B"/><stop offset=".42" stop-color="#F6CB52"/><stop offset=".62" stop-color="#F0AE45"/></linearGradient><clipPath id="c"><circle cx="474" cy="499.5" r="406"/></clipPath><clipPath id="l"><rect x="0" y="0" width="320" height="960"/></clipPath><clipPath id="r"><rect x="320" y="0" width="640" height="960"/></clipPath></defs>${plate && ring ? '<circle cx="475" cy="500" r="444" fill="#fff"/>' : ''}${ring ? '<circle cx="475" cy="500" r="443" fill="none" stroke="url(#dark)" stroke-width="16" clip-path="url(#l)"/><circle cx="475" cy="500" r="443" fill="none" stroke="url(#amber)" stroke-width="18" clip-path="url(#r)"/>' : ''}<circle cx="474" cy="499.5" r="406" fill="#fff"/><g clip-path="url(#c)"><rect x="60" y="88" width="252" height="824" fill="url(#gold)"/>${marks}</g><circle cx="474" cy="499.5" r="406" fill="none" stroke="${K}" stroke-width="12"/></svg>`;

(async () => {
  const full = svg(); const mark = svg({ ring: false });
  fs.writeFileSync(path.join(root, 'brand/logo.svg'), full);
  fs.writeFileSync(path.join(out, 'logo.svg'), full);
  fs.writeFileSync(path.join(out, 'favicon.svg'), mark);
  const render = (s, size) => sharp(Buffer.from(s), { density: 300 }).resize(size, size).png().toBuffer();
  for (const s of [16, 32, 48]) await sharp(await render(mark, s)).toFile(path.join(out, `favicon-${s}.png`));
  // .ico containers may hold PNG data directly
  const pngs = await Promise.all([16, 32, 48].map((s) => render(mark, s)));
  const head = Buffer.alloc(6 + 16 * 3); head.writeUInt16LE(1, 2); head.writeUInt16LE(3, 4);
  let off = head.length; [16, 32, 48].forEach((s, i) => { const o = 6 + i * 16; head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(off, o + 12); off += pngs[i].length; });
  fs.writeFileSync(path.join(root, 'public/favicon.ico'), Buffer.concat([head, ...pngs]));
  const plate = async (w, h, size, bg, file, extra = []) => sharp({ create: { width: w, height: h, channels: 4, background: bg } })
    .composite([{ input: await render(full, size), gravity: extra.length ? undefined : 'centre', ...(extra.length ? { left: 90, top: Math.round((h - size) / 2) } : {}) }, ...extra]).png({ compressionLevel: 9 }).toFile(path.join(out, file));
  await plate(180, 180, 156, '#0B0B0C', 'touch-180.png');
  await plate(192, 192, 148, '#0B0B0C', 'icon-192.png');
  await plate(512, 512, 396, '#0B0B0C', 'icon-512.png');
  await plate(600, 160, 128, '#0B0B0C', 'email-header.png');
  const keys = [0.72, 0.84, 0.5, 0.64, 0.9, 0.42, 0.58, 0.76].map((v, i) => { const x = 612 + i * 72; const y = 560 - v * 470; return `<rect x="${x}" y="0" width="68" height="630" fill="#232427"/><rect x="${x + 22}" y="50" width="7" height="530" fill="#050506"/>${Array.from({ length: 20 }, (_, k) => `<rect x="${x + 48}" y="${562 - k * 26}" width="11" height="18" fill="${k < v * 19 ? (k > 15 ? '#ff6a4a' : '#F3AB15') : '#3a3b3f'}"/>`).join('')}<rect x="${x + 6}" y="${y - 34}" width="38" height="68" rx="5" fill="${i < 2 ? 'url(#g)' : '#8b8d93'}"/><rect x="${x + 6}" y="${y - 3}" width="38" height="6" fill="${i < 2 ? '#222324' : '#FCCB0B'}"/>`; }).join('');
  await plate(1200, 630, 420, '#0B0B0C', 'social.png', [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#F3AB15"/><stop offset=".5" stop-color="#FCD302"/><stop offset="1" stop-color="#F3AB15"/></linearGradient></defs>${keys}</svg>`), left: 0, top: 0 }]);
  // Side-by-side proof at 960px
  const orig = await sharp(path.join(root, 'brand/bolupona-logo.png')).resize(960, 960).flatten({ background: '#fff' }).png().toBuffer();
  const mine = await sharp(Buffer.from(full.replace('22 46 906 908', '0 0 960 960').replace('<svg ', '<svg width="960" height="960" '))).flatten({ background: '#fff' }).png().toBuffer();
  await sharp({ create: { width: 1920, height: 960, channels: 3, background: '#fff' } }).composite([{ input: orig, left: 0, top: 0 }, { input: mine, left: 960, top: 0 }]).png({ palette: true }).toFile(path.join(root, 'docs/screenshots/logo-trace-comparison.png'));
  const g = (b) => sharp(b).greyscale().resize(240, 240).raw().toBuffer(); const [a, b] = [await g(orig), await g(mine)];
  let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); console.log('mean difference from original: ' + (d / a.length / 2.55).toFixed(2) + '%');
})();
