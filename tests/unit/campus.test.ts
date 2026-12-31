import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { ZONES, place } from "@/components/campus/zones";

type Ring = [number, number][];
const plan = JSON.parse(fs.readFileSync("public/campus/plan.json", "utf8")) as { b: [id: number, height: number, base: number, ring: Ring][]; t: [number, number, number, number][] };
const inside = (r: Ring, x: number, z: number) => r.reduce((hit, [ax, az], i) => { const [bx, bz] = r[(i + r.length - 1) % r.length]; return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !hit : hit; }, false);

describe("virtual campus", () => {
  it("names every place in every language", () => {
    for (const file of fs.readdirSync("messages")) {
      const { zones } = JSON.parse(fs.readFileSync(`messages/${file}`, "utf8")).campus;
      expect(Object.keys(zones).sort(), file).toEqual(ZONES.map((z) => z.key).sort());
      expect(new Set(Object.values(zones)).size, file).toBe(ZONES.length);
    }
  });
  it("keeps the camera of a visit inside its room", () => {
    for (const z of ZONES) {
      if (!z.room) continue;
      const [w, h, d] = z.room, [x, y, depth] = z.tour.eye;
      expect(Math.abs(x), z.key).toBeLessThan(w / 2 - 0.4); expect(y, z.key).toBeLessThan(h - 0.3); expect(depth, z.key).toBeLessThan(1.1); expect(depth, z.key).toBeGreaterThan(-d);
    }
  });
  it("cuts no two rooms into each other", () => {
    const boxes = ZONES.filter((z) => z.room).map((z) => { const [w, h, d] = z.room!, a = place(z, [-w / 2, 0, -d]), b = place(z, [w / 2, h, 0]); return { key: z.key, lo: a.map((v, i) => Math.min(v, b[i])), hi: a.map((v, i) => Math.max(v, b[i])) }; });
    for (const a of boxes) for (const b of boxes) if (a !== b) expect([0, 1, 2].every((i) => a.lo[i] < b.hi[i] && b.lo[i] < a.hi[i]), `${a.key} / ${b.key}`).toBe(false);
  });
  it("plants no tree inside a building", () => {
    const rings = plan.b.map((b) => b[3]);
    expect(plan.t.filter(([x, z]) => rings.some((r) => inside(r, x, z)))).toEqual([]);
  });
});
