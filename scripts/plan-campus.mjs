/**
 * Sets the trees of the virtual campus and writes them into public/campus/plan.json (field t). Groves, lawns and paths come
 * from OpenStreetMap; where a single tree stands is not recorded there, so the places inside them are made up.
 *   node scripts/plan-campus.mjs
 */
import fs from "node:fs";
import { ZONES, place } from "../components/campus/zones.ts";

const file = "public/campus/plan.json", plan = JSON.parse(fs.readFileSync(file, "utf8")), SIZE = 720;
let seed = 42;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const inside = (x, z, ring) => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is; }
  return is;
};
const gap = (x, z, line, closed = false) => {
  let best = Infinity;
  for (let i = closed ? 0 : 1; i < line.length; i++) {
    const [ax, az] = line[(i + line.length - 1) % line.length], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

// Trees: in the groves, on the lawns and along the paths; never in front of an opening
const spots = [];
const views = ZONES.map((z) => ({ from: place(z, [z.near.eye[0] * 1.2, 0, z.near.eye[2] + 7]), to: place(z, [0, 0, -1]), wide: z.room ? 9 : 12 }));
const free = (x, z, room) => {
  if (Math.abs(x) > SIZE / 2 - 8 || Math.abs(z) > SIZE / 2 - 8) return false;
  for (const v of views) if (gap(x, z, [[v.from[0], v.from[2]], [v.to[0], v.to[2]]]) < v.wide) return false;
  for (const [, , , r] of plan.b) if (inside(x, z, r) || gap(x, z, r, true) < room) return false;
  for (const [w, r] of plan.r) if (gap(x, z, r) < w / 2 + 1.2) return false;
  for (const r of plan.f) if (inside(x, z, r)) return false;
  return spots.every((s) => Math.hypot(s.x - x, s.z - z) > (s.s + room) * 0.62);
};
const most = 1700;
const plant = (r, per, kind, least, big) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let i = 0; i < Math.min(3200, ((x1 - x0) * (z1 - z0)) / per) && spots.length < most; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), s = least + rnd() * big;
    if (inside(x, z, r) && free(x, z, 3.4)) spots.push({ x, z, s, kind: rnd() < kind ? 1 : 0 });
  }
};
// The avenue to the entrance, as in the photograph
for (const side of [-1, 1]) for (let i = 0; i < 4; i++) spots.push({ x: -30.6 + side * (15.5 + (i % 2) * 2.4), z: -249 - i * 6.2, s: 8.4 + rnd() * 3, kind: 0 });
for (const line of plan.p) for (let i = 1; i < line.length; i++) {
  const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
  for (let d = 4; d < l; d += 8.5) for (const s of [-1, 1]) { const x = ax + ((bx - ax) * d) / l + ((bz - az) / l) * 3.9 * s, z = az + ((bz - az) * d) / l - ((bx - ax) / l) * 3.9 * s; if (spots.length < most * 0.4 && free(x, z, 3.2) && plan.p.every((q) => gap(x, z, q) > 2.4)) spots.push({ x, z, s: 6 + rnd() * 3.6, kind: 0 }); }
}
for (const r of plan.w) plant(r, 20, 0.12, 7, 6);
for (const r of plan.g) plant(r, 48, 0.3, 5, 5);
plant([[-88, -264], [27, -260], [22, -108], [-90, -112]], 40, 0.25, 6, 5);
for (const r of plan.o) if (r.length > 20) plant(r, 42, 0.2, 6, 6.5);
plant([[-350, -350], [350, -350], [350, 350], [-350, 350]], 150, 0.2, 5, 6);
plan.t = spots.map((s, i) => [i, s]).sort((a, b) => ((a[0] * 7919) % 1709) - ((b[0] * 7919) % 1709)).map(([, s]) => [+s.x.toFixed(1), +s.z.toFixed(1), +s.s.toFixed(1), s.kind]);
fs.writeFileSync(file, JSON.stringify(plan));
console.log(plan.t.length, "trees");
