import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Pilot, Track } from "@/components/world/flight";

const ring = (cx: number, cy: number, r: number, turn = 1) => new Track(Array.from({ length: 10 }, (_, i) => new Vector3(cx + Math.cos((turn * i * Math.PI) / 5) * r, cy + Math.sin(i * 1.26) * 60, Math.sin((turn * i * Math.PI) / 5) * r * 0.9)));

/** Flies for `seconds` at 60 frames a second and records what a passenger would complain about. */
function fly(pilot: Pilot, seconds: number, each?: (t: number) => void) {
  const nose = new Vector3(), before = pilot.position.clone(), moved = new Vector3(), way = pilot.direction.clone();
  const worst = { jump: 0, slip: 0, turn: 0, jerk: 0, slow: Infinity, back: 1, roll: 0 };
  let speed = pilot.speed, push = 0;
  for (let i = 0; i < seconds * 60; i++) {
    each?.(i / 60);
    const was = pilot.attitude.clone();
    pilot.update(1 / 60);
    moved.copy(pilot.position).sub(before);
    before.copy(pilot.position);
    nose.set(0, 0, 1).applyQuaternion(pilot.attitude);
    worst.jump = Math.max(worst.jump, moved.length());
    worst.back = Math.min(worst.back, moved.clone().normalize().dot(nose));
    worst.slip = Math.max(worst.slip, nose.angleTo(moved));
    worst.turn = Math.max(worst.turn, way.angleTo(pilot.direction) * 60);
    worst.roll = Math.max(worst.roll, was.angleTo(pilot.attitude) * 60);
    way.copy(pilot.direction);
    const a = (pilot.speed - speed) * 60;
    worst.jerk = Math.max(worst.jerk, Math.abs(a - push));
    worst.slow = Math.min(worst.slow, pilot.speed);
    speed = pilot.speed; push = a;
  }
  return worst;
}

describe("flight", () => {
  it("circles without a visible reset, nose first", () => {
    const p = new Pilot({ cruise: 420, agility: 1.3 });
    p.enter(ring(0, 0, 520));
    const w = fly(p, 60);
    expect(w.jump).toBeLessThan(12);
    expect(w.slip).toBeLessThan(0.16);
    expect(w.turn).toBeLessThan(1.35);
    expect(w.slow).toBeGreaterThan(180);
    expect(p.position.length()).toBeLessThan(720);
  });

  it("flies over to another track, also one behind it, without jumping, stopping or flying backwards", () => {
    const p = new Pilot({ cruise: 420, agility: 1.3 }), tracks = [ring(0, 0, 500), ring(300, -500, 420, -1), ring(-400, 200, 460)];
    p.enter(tracks[0]);
    let k = 0;
    const w = fly(p, 90, (t) => { const n = Math.floor(t / 1.7) % 3; if (n !== k) p.follow(tracks[(k = n)]); p.shift.y = Math.sin(t * 1.3) * 200; p.boost = t % 3 > 1.5 ? 1 : 0; });
    expect(w.jump).toBeLessThan(40);
    expect(w.back).toBeGreaterThan(0.95);
    expect(w.turn).toBeLessThan(1.35);
    expect(w.jerk).toBeLessThan(140);
    expect(w.roll).toBeLessThan(5);
    expect(w.slow).toBeGreaterThan(180);
  });

  it("banks into the turn", () => {
    const right = new Pilot({ cruise: 420, agility: 1.3 }), left = new Pilot({ cruise: 420, agility: 1.3 });
    right.rough = left.rough = 0;
    right.enter(ring(0, 0, 480)); left.enter(ring(0, 0, 480, -1));
    fly(right, 6); fly(left, 6);
    expect(Math.abs(right.bank)).toBeGreaterThan(0.35);
    expect(Math.sign(right.bank)).toBe(-Math.sign(left.bank));
  });

  it("never gets far out of the window, and never flies backwards, wherever the track leads", () => {
    const p = new Pilot({ cruise: 420, agility: 1.35 }), tracks = [ring(0, 0, 420), ring(700, 350, 300), ring(-600, -350, 350)];
    p.sight = { side: 640, top: 340, bottom: 400, eye: 1500 };
    p.enter(tracks[0]);
    let out = 0;
    const w = fly(p, 90, (t) => { p.follow(tracks[Math.floor(t / 4) % 3]); const f = 1500 / (1500 - p.position.z); out = Math.max(out, Math.abs(p.position.x * f) - 640, p.position.y * f - 340, -p.position.y * f - 400); });
    expect(out).toBeLessThan(250);
    expect(w.turn).toBeLessThan(1.4);
    expect(w.back).toBeGreaterThan(0.5);
  });

  it("does not care about the frame rate", () => {
    const run = (hz: number) => { const p = new Pilot({ cruise: 420, agility: 1.3 }); p.enter(ring(0, 0, 500)); for (let i = 0; i < hz * 8; i++) p.update(1 / hz); return p.position; };
    expect(run(30).distanceTo(run(120))).toBeLessThan(12);
  });
});
