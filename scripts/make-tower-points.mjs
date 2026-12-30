// Turns the photograph of the TSUE tower into the small brightness map the hero reads its particles from.
// Black = no particle (the sky and the pavement). Run: node scripts/make-tower-points.mjs
import sharp from "sharp";
const W = 300, H = 200;
const { data } = await sharp("public/images/tsue-building.webp").resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const at = (x, y, c) => data[(y * W + Math.max(0, Math.min(W - 1, x))) * 3 + c];
const out = Buffer.alloc(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const [r, g, b] = [at(x, y, 0), at(x, y, 1), at(x, y, 2)];
  const light = (r * 0.3 + g * 0.59 + b * 0.11) / 255, u = x / W, v = y / H;
  const t = (v - 0.04) / 0.76; // outline of the tower, measured on the photograph
  const tower = v > 0.04 && v < 0.84 && u > 0.425 - 0.06 * t && u < 0.585 + 0.055 * t;
  const sky = !tower && (light > 0.72 || (b > g && b > r && light > 0.45 && v < 0.5));
  const edge = Math.min(1, Math.abs(at(x - 1, y, 1) - at(x + 1, y, 1)) / 90);
  out[y * W + x] = sky || v > 0.92 ? 0 : tower ? 95 + 160 * Math.max(edge * 0.9, light) : 20 + 60 * light;
}
const info = await sharp(out, { raw: { width: W, height: H, channels: 1 } }).webp({ quality: 82 }).toFile("public/images/tower-points.webp");
console.log(info.size, "bytes");
