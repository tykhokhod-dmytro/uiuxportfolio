// Silpo card cover: the phone screen from tools/shots/silpo.json on a warm backdrop.
//   node tools/covers/silpo.mjs .
import sharp from 'sharp';
const W = 1844, H = 1336;
const root = process.argv[2];
const phoneW = 640, radius = 64;
// The phone runs off the bottom edge, so only its top part is drawn.
const top = 110;
const full = await sharp(`${root}/src/assets/projects/silpo/mobile.webp`).resize({ width: phoneW }).toBuffer();
const meta = { height: H - top };
const shot = await sharp(full).extract({ left: 0, top: 0, width: phoneW, height: meta.height }).toBuffer();
const mask = Buffer.from(`<svg width="${phoneW}" height="${meta.height}"><rect width="${phoneW}" height="${meta.height + radius * 2}" rx="${radius}" ry="${radius}"/></svg>`);
const phone = await sharp(shot).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
const bezel = 14;
const frame = Buffer.from(`<svg width="${phoneW + bezel * 2}" height="${meta.height + bezel}"><rect width="${phoneW + bezel * 2}" height="${meta.height + bezel + radius * 2}" rx="${radius + bezel}" fill="#1b1b1f"/></svg>`);
const shadow = await sharp(Buffer.from(`<svg width="${W}" height="${H}"><rect x="${(W - phoneW) / 2}" y="150" width="${phoneW}" height="${meta.height}" rx="80" fill="rgba(90,50,10,.35)"/></svg>`)).blur(40).png().toBuffer();
const bg = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbf3e6"/><stop offset="1" stop-color="#f5d9b4"/></linearGradient>
<radialGradient id="r" cx=".5" cy=".35" r=".6"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/></svg>`);
const tile = async (file, size, angle) => {
  const m = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.16}"/></svg>`);
  const img = await sharp(`${root}/public/gamification/silpo-mcp/${file}`).resize(size, size).composite([{ input: m, blend: 'dest-in' }]).png().toBuffer();
  return sharp(img).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
};
const left = await tile('cooklist-square-v1.webp', 360, -8);
const right = await tile('gather-square-v1.webp', 340, 7);
const x = (W - phoneW) / 2;
await sharp(bg).composite([
  { input: shadow, left: 0, top: 0 },
  { input: left, left: 170, top: 520 },
  { input: right, left: W - 170 - 380, top: 300 },
  { input: frame, left: x - bezel, top: top - bezel },
  { input: phone, left: x, top },
]).webp({ quality: 90 }).toFile(`${root}/src/assets/projects/silpo/cover.webp`);
console.log('ok');
