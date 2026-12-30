/**
 * Cuts the rocket + orbital swoosh out of the original TSUE STATION logo and writes all brand assets.
 * Usage: node scripts/extract-logo.mjs <path-to-original-logo.png>
 * Pixels of the symbol are never redrawn: only the wordmark and the white background are removed.
 */
import sharp from "sharp";
import fs from "node:fs";

const source = process.argv[2] ?? "public/brand/logo-original.png";
fs.mkdirSync("public/brand", { recursive: true });
const { data, info } = await sharp(source).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const k = W / 2172; // coordinates below were measured on the 2172 px wide original
const isText = (x, y) => (x > 672 * k && y > 418 * k && y < 584 * k) || (x > 716 * k && y > 250 * k && y < 420 * k) || x > 860 * k;

const px = (i) => Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
const outside = new Uint8Array(W * H);
const stack = [];
const push = (x, y) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x;
  if (outside[i] || !(isText(x, y) || px(i) >= 250)) return;
  outside[i] = 1;
  stack.push(i);
};
for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
while (stack.length) {
  const i = stack.pop(), x = i % W, y = (i / W) | 0;
  push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
}

// Pixels within R of the background are blended with white in the source: recover their alpha.
const R = 2;
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x;
  if (outside[i]) continue;
  let edge = false;
  for (let dy = -R; dy <= R && !edge; dy++) for (let dx = -R; dx <= R; dx++) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < W && ny < H && outside[ny * W + nx]) { edge = true; break; }
  }
  const c = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  let a = 1;
  if (edge) {
    a = Math.min(1, (255 - Math.min(...c)) / 110);
    if (a > 0) for (let j = 0; j < 3; j++) c[j] = Math.max(0, Math.min(255, Math.round((c[j] - 255 * (1 - a)) / a)));
  }
  out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = Math.round(a * 255);
}

const cut = await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
const trimmed = await sharp(cut).trim({ threshold: 1 }).png().toBuffer();
const square = (size, pad = 0, background = { r: 0, g: 0, b: 0, alpha: 0 }) => {
  const inner = Math.round(size * (1 - pad * 2));
  return sharp(trimmed).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer()
    .then((b) => sharp({ create: { width: size, height: size, channels: 4, background } }).composite([{ input: b, gravity: "centre" }]).png({ compressionLevel: 9 }).toBuffer());
};
if (source !== "public/brand/logo-original.png") await sharp(source).png({ compressionLevel: 9 }).toFile("public/brand/logo-original.png");
fs.writeFileSync("public/brand/logo-symbol.png", await square(640));
fs.writeFileSync("public/brand/logo-header.png", await square(160));
const p16 = await square(16), p32 = await square(32), p48 = await square(48);
fs.writeFileSync("public/favicon-16x16.png", p16);
fs.writeFileSync("public/favicon-32x32.png", p32);
fs.writeFileSync("public/icon-192.png", await square(192, 0.04));
fs.writeFileSync("public/icon-512.png", await square(512, 0.04));
// iOS renders transparent icons on black, so the touch icon gets a white plate.
fs.writeFileSync("public/apple-touch-icon.png", await square(180, 0.1, { r: 255, g: 255, b: 255, alpha: 1 }));
// ICO container with embedded PNGs
const imgs = [[16, p16], [32, p32], [48, p48]];
const head = Buffer.alloc(6 + 16 * imgs.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
let offset = head.length;
imgs.forEach(([s, b], n) => {
  const o = 6 + 16 * n;
  head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(offset, o + 12); offset += b.length;
});
fs.writeFileSync("public/favicon.ico", Buffer.concat([head, ...imgs.map(([, b]) => b)]));
