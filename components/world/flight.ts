import { CatmullRomCurve3, MathUtils, Matrix4, Quaternion, Vector3 } from "three";

/**
 * How the aircraft flies. Nothing here knows about the page or about WebGL (tests/unit/flight.test.ts flies it blind).
 *
 * The aircraft is never placed on a path. It has a position, a direction and a speed, and a pilot who steers it towards a
 * point running ahead of it on the track. It can only do what an aircraft can: turn with a limited rate that builds up and
 * fades, speed up and slow down gradually, and always move where its nose points. Changing the track therefore never
 * moves it: it flies over.
 */

/** Up, seen from a camera that looks down on the scene a little: level flight shows the top of the wings. */
export const UP = new Vector3(0, 0.89, 0.456).normalize();

/** A smooth way through space, measured by its length. */
export class Track {
  readonly curve: CatmullRomCurve3;
  readonly length: number;
  constructor(points: Vector3[], readonly closed = true) {
    this.curve = new CatmullRomCurve3(points, closed, "centripetal");
    this.curve.arcLengthDivisions = 260;
    this.length = this.curve.getLength();
  }
  at(way: number, out: Vector3) {
    const u = way / this.length;
    return this.curve.getPointAt(this.closed ? ((u % 1) + 1) % 1 : MathUtils.clamp(u, 0, 1), out);
  }
  /** Where to join: close by, ahead, and running in the direction of flight. */
  join(from: Vector3, dir: Vector3, shift: Vector3) {
    const n = 90, p = new Vector3(), q = new Vector3();
    let best = Infinity, way = 0;
    for (let i = 0; i < n; i++) {
      const w = (i / n) * this.length;
      this.at(w, p);
      this.at(w + this.length / n, q).sub(p).normalize();
      p.add(shift).sub(from);
      const far = p.length(), ahead = far > 1 ? p.dot(dir) / far : 1;
      const cost = far + 420 * (1 - ahead) + 380 * (1 - q.dot(dir));
      if (cost < best) { best = cost; way = w; }
    }
    return way;
  }
}

/** `cruise` in units a second, `agility` in radians a second. */
export type Handling = { cruise: number; agility: number };
/** What the visitor sees, from the middle of the window in the plane z = 0; `eye` is the distance they see it from. */
export type Sight = { side: number; top: number; bottom: number; eye: number };

const STEP = 1 / 120, GRAVITY = 330;

export class Pilot {
  readonly position = new Vector3();
  /** Direction of flight, always of length 1: the nose. */
  readonly direction = new Vector3(1, 0, 0);
  readonly attitude = new Quaternion();
  /** Added to every point of the track: the section it belongs to moves with the scrolling. */
  readonly shift = new Vector3();
  speed: number;
  /** -1…1, how hard it banks. */
  bank = 0;
  /** Change of speed, units / s²: the engines show it. */
  thrust = 0;
  /** 0…1, extra speed while the visitor scrolls. */
  boost = 0;
  /** The pilot turns back before leaving this. */
  sight: Sight | null = null;
  /** 0…1, how rough the air is. */
  rough = 1;
  private track: Track | null = null;
  private way = 0;
  private pace = 1;
  private left = 0;
  private time = 0;
  private round = 0;
  private readonly spin = new Vector3();
  private readonly swing = new Vector3();
  private readonly lift = UP.clone();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly c = new Vector3();
  private readonly basis = new Matrix4();
  private readonly turn = new Quaternion();

  constructor(public handling: Handling) { this.speed = handling.cruise; }

  get turnRate() { return this.spin.length(); }

  /** Puts it at the beginning of a track. Only for the first moment of the page. */
  enter(track: Track, way = 0) {
    this.follow(track);
    this.way = way;
    track.at(way, this.position).add(this.shift);
    track.at(way + track.length * 0.01, this.direction).add(this.shift).sub(this.position).normalize();
    this.spin.set(0, 0, 0);
    this.lift.copy(UP);
    this.orient(this.attitude);
  }

  follow(track: Track, pace = 1) {
    this.pace = pace;
    if (track === this.track) return;
    this.track = track;
    this.way = track.join(this.position, this.direction, this.shift);
  }

  update(dt: number) {
    this.left = Math.min(0.1, this.left + dt);
    while (this.left >= STEP) { this.step(); this.left -= STEP; }
  }

  private orient(out: Quaternion) {
    const side = this.a.crossVectors(this.lift, this.direction);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    return out.setFromRotationMatrix(this.basis.makeBasis(side, this.b.crossVectors(this.direction, side), this.direction));
  }

  /** Bends the wanted direction inwards when the flight would leave the window within the next moment. */
  private stay({ side, top, bottom, eye }: Sight, wanted: Vector3) {
    const p = this.b.copy(this.position).addScaledVector(this.direction, (this.speed / this.handling.agility) * 1);
    const f = eye / Math.max(eye * 0.3, eye - p.z), x = p.x * f, y = p.y * f, margin = Math.min(side, top) * 0.3;
    const out = (d: number) => MathUtils.clamp(d / margin + 0.35, 0, 1);
    const x1 = out(Math.abs(x) - side), y1 = out(y - top), y2 = out(-y - bottom), z1 = out(p.z - eye * 0.3); // nor into the visitor's face
    const edge = Math.min(1, x1 + y1 + y2 + z1);
    wanted.multiplyScalar(1 - 0.8 * edge);
    wanted.x -= Math.sign(x) * x1;
    wanted.y += y2 - y1;
    wanted.z -= z1;
    if (wanted.lengthSq() < 1e-4) wanted.copy(this.direction);
    wanted.normalize();
    return edge;
  }

  /** The camera swings along when the aircraft nears the edge of the picture; slower than it flies, so it never seems to go backwards. */
  private pan({ side, top, bottom, eye }: Sight) {
    const p = this.position, depth = Math.max(eye * 0.3, eye - p.z) / eye, x = p.x / depth, y = p.y / depth;
    const over = (d: number) => Math.max(0, d) * 3.4 * depth;
    this.a.set(-Math.sign(x) * over(Math.abs(x) - side), over(-y - bottom) - over(y - top), -Math.max(0, p.z - eye * 0.36) * 3);
    this.a.clampLength(0, this.speed * 0.8);
    this.swing.lerp(this.a, 1 - Math.exp(-STEP * 7));
    p.addScaledVector(this.swing, STEP);
  }

  private step() {
    const { track, position, direction, spin, handling, a, b, c } = this;
    if (!track) return;
    this.time += STEP;
    const agility = handling.agility;

    // The point ahead waits until the aircraft is near enough, but never so near that it would have to circle around it
    const sight = Math.max(handling.cruise * 0.7, (this.speed / agility) * 1.12);
    track.at(this.way, a).add(this.shift);
    for (let i = 0; i < 24 && a.distanceTo(position) < sight; i++) {
      if (!track.closed && this.way >= track.length) break;
      this.way += sight * 0.04;
      track.at(this.way, a).add(this.shift);
    }
    const wanted = a.sub(position), far = wanted.length();
    wanted.divideScalar(Math.max(far, 1));
    const edge = this.sight ? this.stay(this.sight, wanted) : 0;
    // No vertical climbs or dives
    const climb = wanted.dot(UP), steep = MathUtils.clamp(climb, -0.78, 0.78);
    if (climb !== steep) {
      wanted.addScaledVector(UP, -climb);
      if (wanted.lengthSq() < 1e-4) wanted.copy(direction).addScaledVector(UP, -direction.dot(UP));
      wanted.normalize().multiplyScalar(Math.sqrt(1 - steep * steep)).addScaledVector(UP, steep);
    }

    // Steering: the rate of turn follows the error, and itself changes only gradually
    const error = direction.angleTo(wanted);
    b.crossVectors(direction, wanted);
    // Turning round is a level turn. Its side is chosen once, through the space with more room, and kept
    if (error > 1.75 && !this.round) this.round = Math.sign(c.crossVectors(UP, direction).z * -(position.z + 60)) || 1;
    else if (error < 1.3) this.round = 0;
    if (this.round) b.copy(UP).multiplyScalar(this.round).addScaledVector(c.crossVectors(direction, UP).normalize(), (wanted.dot(UP) - direction.dot(UP)) * 1.2);
    if (b.lengthSq() < 1e-6) b.copy(error > 1 ? UP : c.set(0, 0, 0));
    if (b.lengthSq() > 0) b.normalize().multiplyScalar(Math.min(agility, error * 1.9));
    spin.lerp(b, 1 - Math.exp(-STEP * 4.6));
    const rate = spin.length();
    if (rate > 1e-5) direction.applyAxisAngle(c.copy(spin).divideScalar(rate), rate * STEP).normalize();

    // Speed: faster to catch up and downhill, slower uphill and in tight turns
    const goal = handling.cruise * this.pace * (1 + MathUtils.clamp((far - sight) / (handling.cruise * 2.4), 0, 2.6) * (1 - edge)) * (1 + this.boost * 0.55) * (1 - 0.2 * direction.dot(UP)) * (1 - 0.16 * Math.min(1, rate / agility));
    const push = MathUtils.clamp((goal - this.speed) * 1.5, -handling.cruise * 1.1, handling.cruise * 1.9);
    this.thrust += (push - this.thrust) * (1 - Math.exp(-STEP * 5));
    this.speed = Math.max(handling.cruise * 0.45, this.speed + this.thrust * STEP);
    position.addScaledVector(direction, this.speed * STEP);
    if (this.sight) this.pan(this.sight);

    // Banking: the wings carry the weight and the turn. It rolls in as soon as the pilot wants to turn, before the nose moves
    const g = GRAVITY * (handling.cruise / 420);
    c.crossVectors(b, direction).multiplyScalar(this.speed * 0.75).add(this.a.crossVectors(spin, direction).multiplyScalar(this.speed * 0.35));
    c.addScaledVector(UP, g);
    const t = this.time, air = this.rough;
    c.addScaledVector(this.a.crossVectors(direction, UP), g * air * (0.05 * Math.sin(t * 1.7) + 0.035 * Math.sin(t * 2.9 + 1) + 0.012 * Math.sin(t * 7.3)));
    // ... never upside down, and no faster than ailerons can roll
    c.addScaledVector(direction, -c.dot(direction));
    const upright = this.a.copy(UP).addScaledVector(direction, -direction.dot(UP)).normalize(), level = c.dot(upright);
    c.addScaledVector(upright, Math.max(g * 0.45, level) - level).normalize();
    this.lift.addScaledVector(direction, -this.lift.dot(direction)).normalize();
    const roll = this.lift.angleTo(c);
    if (roll > 1e-4) this.lift.applyAxisAngle(this.b.crossVectors(this.lift, c).normalize(), Math.min(roll * (1 - Math.exp(-STEP * 3.4)), 2.4 * STEP)).normalize();
    this.orient(this.turn);
    this.attitude.slerp(this.turn, 1 - Math.exp(-STEP * 16));
    this.bank = MathUtils.clamp(this.a.crossVectors(this.lift, UP).dot(direction), -1, 1);
  }
}
