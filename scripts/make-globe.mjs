/**
 * Builds the files of the hero globe from Natural Earth coastlines (public domain).
 *   npm i --prefix <dir> world-atlas topojson-client topojson-simplify
 *   node scripts/make-globe.mjs <dir>
 * public/globe/coast.bin  int16: number of lines, length of every line, then lon/lat pairs × 182
 * public/globe/land.webp  equirectangular land mask (white = land)
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const need = createRequire(path.resolve(process.argv[2], "package.json"));
const { mesh, feature } = need("topojson-client");
const { presimplify, simplify, filter, filterWeight } = need("topojson-simplify");
const world = need("world-atlas/land-50m.json");

mkdirSync("public/globe", { recursive: true });
const weighted = presimplify(world);
const least = 0.018; // square degrees: drops detail finer than a pixel on the globe
const small = filter(simplify(weighted, least), filterWeight(weighted, 0.6));
const edge = ([lon, lat]) => Math.abs(lon) > 179.8 || lat < -84;
const lines = [];
for (const raw of mesh(small, small.objects.land).coordinates) {
  let run = [];
  for (const p of raw) {
    if (edge(p)) { if (run.length > 1) lines.push(run); run = []; } else run.push(p);
  }
  if (run.length > 1) lines.push(run);
}
const out = Int16Array.from([lines.length, ...lines.map((l) => l.length), ...lines.flat().flatMap(([lon, lat]) => [Math.round(lon * 182), Math.round(lat * 182)])]);
writeFileSync("public/globe/coast.bin", Buffer.from(out.buffer));

const land = feature(world, world.objects.land);
const polygons = (land.features ?? [land]).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
// Rings that cross 180° are unrolled and drawn three times; the one around the South Pole is closed along the edge
const ring = (r) => {
  let turn = 0;
  const flat = r.map(([x, y], i) => {
    if (i && Math.abs(x - r[i - 1][0]) > 180) turn += x < r[i - 1][0] ? 360 : -360;
    return [x + turn, y];
  });
  if (Math.abs(turn) > 1) flat.push([flat.at(-1)[0], -90], [flat[0][0], -90]);
  return [-360, 0, 360].map((shift) => "M" + flat.map(([x, y]) => `${((x + shift + 180) * 5.689).toFixed(1)} ${((90 - y) * 5.689).toFixed(1)}`).join("L") + "Z").join("");
};
const d = polygons.map((rings) => rings.map(ring).join("")).join("");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024"><rect width="2048" height="1024"/><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`)).grayscale().resize(1440).webp({ quality: 50 }).toFile("public/globe/land.webp");
console.log("lines", lines.length, "points", lines.flat().length);
