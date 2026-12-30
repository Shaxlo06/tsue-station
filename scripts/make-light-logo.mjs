/**
 * Builds the light rocket symbol for blue backgrounds from the original logo symbol:
 * the blue swoosh becomes white (flood fill from its left edge) and the blue rocket parts become sky blue.
 */
import sharp from "sharp";

const { data, info } = await sharp("public/brand/logo-symbol.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const blue = (i) => data[i + 3] > 0 && data[i + 2] - data[i] > 60 && data[i] < 95;
const swoosh = new Uint8Array(w * h);
const start = Math.round(h * 0.73) * w + Math.round(w * 0.05);
const stack = [start];
while (stack.length) {
  const p = stack.pop();
  if (swoosh[p] || !blue(p * 4)) continue;
  swoosh[p] = 1;
  const x = p % w;
  if (x > 0) stack.push(p - 1);
  if (x < w - 1) stack.push(p + 1);
  if (p >= w) stack.push(p - w);
  if (p < w * (h - 1)) stack.push(p + w);
}
// Semi-transparent edge pixels of the swoosh join it, so no dark outline remains.
for (let pass = 0; pass < 3; pass++) {
  const grow = [];
  for (let p = w; p < w * (h - 1); p++) if (!swoosh[p] && data[p * 4 + 3] > 0 && data[p * 4 + 2] - data[p * 4] > 25 && (swoosh[p - 1] || swoosh[p + 1] || swoosh[p - w] || swoosh[p + w])) grow.push(p);
  for (const p of grow) swoosh[p] = 1;
}
for (let p = 0; p < w * h; p++) {
  const i = p * 4;
  if (swoosh[p]) data[i] = data[i + 1] = data[i + 2] = 255;
  else if (data[i + 2] - data[i] > 40) for (const [c, v] of [[0, 131], [1, 201], [2, 244]]) data[i + c] = Math.round(data[i + c] * 0.35 + v * 0.65);
}
const raw = { raw: { width: w, height: h, channels: 4 } };
await sharp(data, raw).resize(192, 192, { fit: "contain", background: "#0000" }).webp({ quality: 90 }).toFile("public/brand/logo-light.webp");
console.log("filled", swoosh.reduce((a, b) => a + b, 0), "of", w * h);
