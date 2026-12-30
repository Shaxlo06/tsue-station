// Cuts the lettering out of the original logo (public/brand/logo-original.png) as two flat-colour, transparent files:
// public/brand/wordmark-light.webp (white, for blue backgrounds) and wordmark-navy.webp. Run: node scripts/make-wordmark.mjs
import sharp from "sharp";
const { data, info } = await sharp("public/brand/logo-original.png").flatten({ background: "#fff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h, channels: ch } = info;
const [x0, y0, x1, y1] = [640, 250, 1530, 585].map((v, i) => Math.round((v / (i % 2 ? 724 : 2172)) * (i % 2 ? h : w)));
const cw = x1 - x0, chh = y1 - y0;
const mask = Buffer.alloc(cw * chh);
for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) mask[y * cw + x] = Math.max(0, Math.min(255, (215 - data[((y + y0) * w + x + x0) * ch]) * 1.7));
// The rocket's fin and clouds reach into the crop: keep only the blobs that are large letters.
const seen = new Uint8Array(mask.length), keep = Buffer.alloc(mask.length);
for (let s = 0; s < mask.length; s++) {
  if (seen[s] || mask[s] < 8) continue;
  const blob = [s]; seen[s] = 1; let dark = 0;
  for (let i = 0; i < blob.length; i++) { const p = blob[i], x = p % cw; if (mask[p] > 250) dark++; for (const q of [x ? p - 1 : -1, x < cw - 1 ? p + 1 : -1, p - cw, p + cw]) if (q >= 0 && q < mask.length && !seen[q] && mask[q] >= 8) { seen[q] = 1; blob.push(q); } }
  const touches = blob.some((p) => p % cw === 0 || p < cw || p >= mask.length - cw);
  if (dark > 1500 && !touches) for (const p of blob) keep[p] = mask[p];
}
for (const [name, rgb] of [["light", [255, 255, 255]], ["navy", [6, 36, 81]]]) {
  const px = Buffer.alloc(cw * chh * 4);
  for (let i = 0; i < keep.length; i++) { px[i * 4] = rgb[0]; px[i * 4 + 1] = rgb[1]; px[i * 4 + 2] = rgb[2]; px[i * 4 + 3] = keep[i]; }
  const out = await sharp(px, { raw: { width: cw, height: chh, channels: 4 } }).trim({ threshold: 1 }).resize({ width: 330 }).webp({ quality: 90, alphaQuality: 95 }).toFile(`public/brand/wordmark-${name}.webp`);
  console.log(name, out.width, out.height, out.size);
}
