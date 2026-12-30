import type { Stage } from "./use-canvas";

/**
 * The journey as a climb through space, drawn with a small perspective camera on a 2D canvas (no WebGL needed).
 * Six platforms rise along a path; the camera flies from one to the next as `progress` goes from 0 to 5, and each of them
 * builds its own figure while the camera arrives.
 */
type P3 = [number, number, number];
type Spot = [x: number, y: number, k: number];
type Lens = (p: P3) => Spot;
type Pen = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const ice = (a: number) => `rgba(207,234,255,${Math.max(0, a).toFixed(3)})`;
const sky = (a: number) => `rgba(131,201,244,${Math.max(0, a).toFixed(3)})`;
const electric = (a: number) => `rgba(37,137,255,${Math.max(0, a).toFixed(3)})`;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: P3, b: P3, t: number): P3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** The same "random" numbers on every visit, so the figures never jump between frames. */
const noise = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const line = (pen: Pen, a: Spot, b: Spot, color: string, width = 1) => {
  pen.beginPath();
  pen.moveTo(a[0], a[1]);
  pen.lineTo(b[0], b[1]);
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
};
const trace = (pen: Pen, lens: Lens, points: P3[], color: string, width = 1, close = false) => {
  pen.beginPath();
  points.forEach((p, i) => { const s = lens(p); pen[i ? "lineTo" : "moveTo"](s[0], s[1]); });
  if (close) pen.closePath();
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
};
const dot = (pen: Pen, s: Spot, r: number, color: string) => {
  pen.beginPath();
  pen.arc(s[0], s[1], Math.max(0.3, r * s[2]), 0, TAU);
  pen.fillStyle = color;
  pen.fill();
};
const ring = (r: number, y: number, n = 48, turn = 0): P3[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU + turn) * r, y, Math.sin((i / n) * TAU + turn) * r]);
const box = (pen: Pen, lens: Lens, [x, y, z]: P3, [w, h, d]: P3, a: number, fill = 0.16) => {
  const v = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(([i, j, k]) => lens([x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2]));
  for (const f of [[0, 1, 2, 3], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 6, 7], [0, 4, 7, 3]]) {
    pen.beginPath();
    f.forEach((i, n) => pen[n ? "lineTo" : "moveTo"](v[i][0], v[i][1]));
    pen.closePath();
    pen.fillStyle = electric(fill * a * 0.6);
    pen.fill();
    pen.strokeStyle = sky(0.75 * a);
    pen.lineWidth = 1.1;
    pen.stroke();
  }
};

type Figure = (pen: Pen, lens: Lens, time: number, a: number) => void;

// ---- 1. Idea: loose energy gathers into a light bulb
const BULB = Array.from({ length: 330 }, (_, i): { to: P3; from: P3; size: number } => {
  const v = i / 330, t = noise(i) * TAU;
  let r = 0, y = 0;
  if (v < 0.72) { const q = Math.acos(1 - 1.78 * (v / 0.72)); r = 0.98 * Math.sin(q); y = 0.62 + 0.98 * Math.cos(q); }
  else if (v < 0.84) { const q = (v - 0.72) / 0.12; r = mix(0.58, 0.36, smooth(q)); y = mix(-0.15, -0.5, q); }
  else { const q = Math.floor(((v - 0.84) / 0.16) * 4); r = [0.37, 0.37, 0.33, 0.2][q]; y = -0.6 - q * 0.13; }
  const far = 1.6 + noise(i + 900) * 2.2, b = noise(i + 400) * TAU;
  return { to: [Math.cos(t) * r, y, Math.sin(t) * r], from: [Math.cos(b) * far, (noise(i + 70) - 0.35) * 3.4, Math.sin(b) * far], size: 0.011 + noise(i + 33) * 0.017 };
});
const FILAMENT: P3[] = Array.from({ length: 31 }, (_, i) => { const u = i / 30; return [mix(-0.3, 0.3, u), -0.42 + Math.sin(u * Math.PI) * 0.95 + Math.sin(u * Math.PI * 7) * 0.1, 0]; });
const idea: Figure = (pen, lens, time, a) => {
  const spin = time * 0.35 + (1 - a) * 3, c = Math.cos(spin), s = Math.sin(spin);
  if (a > 0.6) {
    const [x, y, k] = lens([0, 0.62, 0]), glow = pen.createRadialGradient(x, y, 0, x, y, 2 * k), g = (a - 0.6) * 2.5 * (0.85 + 0.15 * Math.sin(time * 3));
    glow.addColorStop(0, sky(0.34 * g));
    glow.addColorStop(1, sky(0));
    pen.fillStyle = glow;
    pen.fillRect(x - 2 * k, y - 2 * k, 4 * k, 4 * k);
    for (let i = 0; i < 9; i++) {
      const v = (i / 9) * TAU + 0.2, q = 1.25 + 0.12 * Math.sin(time * 2 + i * 2), e = q + 0.26 * g;
      if (Math.sin(v) > -0.75) line(pen, lens([Math.cos(v) * q, 0.62 + Math.sin(v) * q, 0]), lens([Math.cos(v) * e, 0.62 + Math.sin(v) * e, 0]), ice(0.75 * g), 2);
    }
  }
  BULB.forEach(({ to, from, size }, i) => {
    const p = blend(from, to, smooth(a * 1.5 - noise(i + 5) * 0.5));
    const z = -p[0] * s + p[2] * c;
    dot(pen, lens([p[0] * c + p[2] * s, p[1] + 0.02 * Math.sin(time * 2 + i), z]), size, z > 0.1 ? ice(0.95 * (0.3 + 0.7 * a)) : sky(0.55 * (0.3 + 0.7 * a)));
  });
  trace(pen, lens, FILAMENT.slice(0, Math.ceil(smooth(a * 2 - 1) * 30) + 1), ice(0.95 * a), 2.2);
};

// ---- 2. Team: separate people find each other
const PEOPLE: P3[] = [[0, 0.55, 0], [-1.15, 0.15, 0.4], [1.1, 0.05, 0.5], [-0.65, -0.75, 0.9], [0.7, -0.8, 0.85], [-0.8, 1.2, -0.5], [0.85, 1.25, -0.4]];
const TIES = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 3], [2, 4], [1, 5], [2, 6], [3, 4], [5, 6]];
const team: Figure = (pen, lens, time, a) => {
  const c = Math.cos(Math.sin(time * 0.3) * 0.35), s = Math.sin(Math.sin(time * 0.3) * 0.35);
  const at = PEOPLE.map((p, i): P3 => { const q = blend([p[0] * 2.3, p[1] * 1.9 + 0.3, p[2] * 2.6], p, smooth(a * 1.25 - i * 0.03)); return [q[0] * c + q[2] * s, q[1] + 0.05 * Math.sin(time * 1.2 + i * 2), -q[0] * s + q[2] * c]; });
  TIES.forEach(([i, j], n) => {
    const grown = smooth(a * 2.6 - 0.9 - n * 0.07);
    if (grown <= 0) return;
    line(pen, lens(at[i]), lens(blend(at[i], at[j], grown)), sky(0.6 * a), 1.5);
    if (grown === 1) dot(pen, lens(blend(at[i], at[j], (time * 0.35 + n * 0.31) % 1)), 0.035, ice(0.95));
  });
  at.map((p, i) => ({ p, i })).sort((m, n) => m.p[2] - n.p[2]).forEach(({ p, i }) => {
    const [x, y, k] = lens(p), r = (i ? 0.25 : 0.34) * k;
    pen.beginPath();
    pen.arc(x, y, r, 0, TAU);
    pen.fillStyle = i ? "#0a3a75" : "#2589ff";
    pen.fill();
    pen.strokeStyle = ice(0.5 + 0.45 * a);
    pen.lineWidth = 1.5;
    pen.stroke();
    pen.save();
    pen.clip();
    pen.fillStyle = ice(0.95);
    pen.beginPath();
    pen.arc(x, y - r * 0.22, r * 0.33, 0, TAU);
    pen.fill();
    pen.beginPath();
    pen.ellipse(x, y + r * 0.82, r * 0.62, r * 0.6, 0, 0, TAU);
    pen.fill();
    pen.restore();
  });
};

// ---- 3. Prototype: a product puts itself together from blocks
const PARTS: { at: P3; size: P3; from: P3 }[] = [
  { at: [0, 0.3, 0], size: [1.5, 2.5, 0.16], from: [0, -2.2, 0] },
  { at: [0, 1.28, 0.16], size: [1.24, 0.26, 0.08], from: [-2.6, 1.6, 1.2] },
  { at: [0, 0.66, 0.18], size: [1.24, 0.74, 0.1], from: [2.8, 1.4, 1.4] },
  { at: [-0.33, 0.0, 0.18], size: [0.58, 0.36, 0.12], from: [-2.7, -0.4, 1.5] },
  { at: [0.33, 0.0, 0.18], size: [0.58, 0.36, 0.12], from: [2.5, -0.7, 2] },
  { at: [0, -0.48, 0.18], size: [1.24, 0.3, 0.14], from: [0.4, 2.8, 2] },
];
const prototype: Figure = (pen, lens, time, a) => {
  const turn = -0.42 + 0.22 * Math.sin(time * 0.5) + (1 - a) * 1.1, c = Math.cos(turn), s = Math.sin(turn);
  const own: Lens = ([x, y, z]) => lens([x * c + z * s, y, -x * s + z * c]);
  PARTS.forEach(({ at, size, from }, i) => {
    const t = smooth(a * 1.8 - i * 0.14);
    const lift = i ? 0.05 * Math.sin(time * 1.4 + i) * t : 0;
    box(pen, own, [mix(from[0], at[0], t), mix(from[1], at[1], t), mix(from[2], at[2], t) + lift], size, 0.35 + 0.65 * t, i ? 0.5 : 0.22);
  });
  if (a > 0.8) {
    const g = (a - 0.8) * 5, y = 0.3 + 1.2 * Math.sin(time * 1.1);
    trace(pen, own, [[-0.78, y, 0.3], [0.78, y, 0.3]], ice(0.9 * g), 2);
    trace(pen, own, [[-0.5, 0.45, 0.26], [-0.2, 0.7, 0.26], [0.1, 0.58, 0.26], [0.48, 0.92, 0.26]], ice(g), 2.4);
  }
};

// ---- 4. Incubation: a structure that grows storey by storey
const incubation: Figure = (pen, lens, time, a) => {
  const floors = 6;
  for (let i = 0; i < floors; i++) {
    const g = smooth(a * floors * 1.15 - i);
    if (g <= 0) continue;
    const y = -1.15 + i * 0.52, r = (0.42 + i * 0.17) * g * (1 + 0.03 * Math.sin(time * 1.6 - i)), turn = time * 0.22 + i * 0.26;
    const low = ring(r, y, 6, turn);
    trace(pen, lens, low, ice((0.4 + i * 0.1) * g), 1.8, true);
    if (i < floors - 1) {
      const next = smooth(a * floors * 1.15 - i - 1);
      if (next > 0) {
        const up = ring((0.42 + (i + 1) * 0.17) * next, y + 0.52 * next, 6, turn + 0.26);
        low.forEach((p, k) => { line(pen, lens(p), lens(up[k]), sky(0.5 * next), 1.1); line(pen, lens(p), lens(up[(k + 5) % 6]), electric(0.6 * next), 1); });
      }
    }
    low.forEach((p, k) => dot(pen, lens(p), 0.035 + 0.02 * Math.max(0, Math.sin(time * 2.4 - i + k)), ice(0.9 * g)));
  }
  line(pen, lens([0, -1.4, 0]), lens([0, -1.4 + 3.1 * a, 0]), electric(0.8 * a), 3);
  for (let i = 0; i < 5; i++) dot(pen, lens([0, -1.4 + ((time * 0.5 + i / 5) % 1) * 3.1 * a, 0]), 0.045, ice(0.9 * a));
};

// ---- 5. Pilot: signals go out, answers come back confirmed
const pilot: Figure = (pen, lens, time, a) => {
  for (let k = 0; k < 4; k++) {
    const age = (time * 0.22 + k / 4) % 1;
    trace(pen, lens, ring(0.35 + age * 1.75, -0.75, 56), sky(0.85 * (1 - age) * a), 2.4 * (1 - age) + 0.6, true);
  }
  const wave = Array.from({ length: 73 }, (_, i): P3 => { const v = (i / 72) * TAU, q = 0.17 * a * Math.sin(v * 9 + time * 4) * (0.5 + 0.5 * Math.sin(v * 2 + time)); return [Math.cos(v) * 0.98, 0.42 + q, Math.sin(v) * 0.98]; });
  trace(pen, lens, wave, ice(0.9 * a), 2);
  box(pen, lens, [0, -0.35 + 0.05 * Math.sin(time * 1.5), 0], [0.62, 0.62, 0.62], 0.4 + 0.6 * a, 0.75);
  for (let i = 0; i < 6; i++) {
    const v = (i / 6) * TAU + 0.35, g = smooth(a * 2 - 0.5 - i * 0.08), beat = Math.max(0, Math.sin(time * 1.38 - 1.4 + i * 0.5));
    if (g <= 0) continue;
    const foot: P3 = [Math.cos(v) * 1.75, -0.75, Math.sin(v) * 1.75], top: P3 = [foot[0], 0.05 + 0.75 * g, foot[2]];
    line(pen, lens(foot), lens(top), sky(0.55 * g), 1.4);
    const [x, y, k] = lens(top), r = 0.2 * k * g;
    pen.beginPath();
    pen.arc(x, y, r, 0, TAU);
    pen.fillStyle = beat > 0.35 ? "#2589ff" : "#0a3a75";
    pen.fill();
    pen.strokeStyle = ice(0.8 * g);
    pen.lineWidth = 1.4;
    pen.stroke();
    pen.beginPath();
    pen.moveTo(x - r * 0.42, y + r * 0.02);
    pen.lineTo(x - r * 0.08, y + r * 0.36);
    pen.lineTo(x + r * 0.46, y - r * 0.32);
    pen.strokeStyle = ice(g * (0.35 + 0.65 * beat));
    pen.lineWidth = Math.max(1, r * 0.2);
    pen.stroke();
  }
};

// ---- 6. Investment: growth that opens new directions
const investment: Figure = (pen, lens, time, a) => {
  for (let i = 0; i < 7; i++) {
    const g = smooth(a * 2.2 - i * 0.16), h = (0.35 + i * i * 0.045 + i * 0.08) * g * (1 + 0.03 * Math.sin(time * 1.5 + i));
    if (h > 0.02) box(pen, lens, [-1.35 + i * 0.44, -1.2 + h / 2, 0.55], [0.27, h, 0.27], 0.35 + 0.65 * g, 0.35 + i * 0.09);
  }
  for (let k = 0; k < 5; k++) {
    const g = smooth(a * 2 - 0.6 - k * 0.1);
    if (g <= 0) continue;
    const to = (u: number): P3 => [-1.5 + u * (2.6 + 0.24 * k), -1.05 + Math.pow(u, 1.9 + k * 0.12) * (3.1 - k * 0.46), 0.3 - u * (k - 1.2) * 0.75];
    trace(pen, lens, Array.from({ length: 29 }, (_, i) => to((i / 28) * g)), k ? sky(0.62 * a) : ice(a), k ? 1.4 : 3.2);
    dot(pen, lens(to(g)), k ? 0.06 : 0.1, ice(0.95));
    if (g === 1) dot(pen, lens(to((time * 0.28 + k * 0.23) % 1)), 0.045, ice(0.9));
  }
};

const FIGURES = [idea, team, prototype, incubation, pilot, investment];
const DROP = [0, 0, 0, 0, 0.8, 0.35]; // how far a figure sinks to stand on its platform
const LAST = FIGURES.length - 1;
/** Where the path runs: forward and up, swinging from side to side. */
const path = (s: number): P3 => [s * 5.4, s * 1.75, Math.sin(s * 1.75) * 1.5];

export function paintJourney({ pen, w, h, time }: Stage, progress: number) {
  const wide = w >= 1024;
  const s = Math.min(LAST, Math.max(0, progress));
  const eye = path(s), yaw = -0.5 + 0.2 * Math.sin(s * 1.3), tilt = 0.27, away = 7.4 + 1.5 * Math.sin((s % 1) * Math.PI); // steps back between two platforms
  const cx = wide ? w * 0.685 : w / 2, cy = wide ? h * 0.53 : h * 0.7;
  const zoom = Math.min(wide ? h * 1.32 : h * 0.86, (wide ? w * 0.92 : w * 1.62)) * (wide ? 1 : 0.98);
  const cosY = Math.cos(yaw), sinY = Math.sin(yaw), cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  const lens: Lens = ([x, y, z]) => {
    const dx = x - eye[0], dy = y - eye[1], dz = z - eye[2];
    const px = dx * cosY + dz * sinY, pz = -dx * sinY + dz * cosY;
    const py = dy * cosT - pz * sinT, depth = away - (dy * sinT + pz * cosT);
    const k = zoom / Math.max(1.2, depth);
    return [cx + px * k, cy - py * k, k];
  };
  pen.lineCap = pen.lineJoin = "round";

  // The path: two rails with sleepers; lit as far as the startup has come
  const step = 0.05;
  for (let v = Math.max(-0.4, s - 1.5); v < Math.min(LAST + 0.4, s + 2.1); v += step) {
    const p = path(v), q = path(v + step), near = clamp(1 - Math.abs(v - s) / 2.1), done = v < s;
    const a = near * (done ? 0.95 : 0.3);
    const down = (m: P3, side: number): Spot => lens([m[0] - side * 0.1, m[1] - 1.62, m[2] + side]);
    line(pen, down(p, -0.2), down(q, -0.2), done ? electric(a) : sky(a), done ? 2.6 : 1.2);
    line(pen, down(p, 0.2), down(q, 0.2), done ? electric(a) : sky(a), done ? 2.6 : 1.2);
    if (Math.round(v / step) % 2 === 0) line(pen, down(p, -0.2), down(p, 0.2), sky(a * 0.5), 1);
  }
  for (let i = 0; i < 6; i++) {
    const v = s - ((time * 0.5 + i / 6) % 1) * -1.7 - 0.9, p = path(v);
    if (v > -0.4 && v < LAST) dot(pen, lens([p[0], p[1] - 1.62, p[2]]), 0.05, ice(clamp(1 - Math.abs(v - s) / 1.2)));
  }

  FIGURES.map((figure, i) => ({ figure, i, off: Math.abs(i - s) })).filter(({ off }) => off < 1.9).sort((m, n) => n.off - m.off).forEach(({ figure, i, off }) => {
    const o = path(i), a = smooth(1.15 - off * 1.15), own: Lens = ([x, y, z]) => lens([o[0] + x, o[1] + y, o[2] + z]);
    // On a wide screen figures dissolve before they reach the text on the left
    const seen = clamp(1.25 - off * 0.72) * (wide ? smooth((own([0, 0, 0])[0] / w - 0.4) / 0.14) : 1);
    if (seen < 0.01) return;
    pen.globalAlpha = seen;
    const plate = ring(1.55, -1.62, 60).map(own);
    pen.beginPath();
    plate.forEach((p, n) => pen[n ? "lineTo" : "moveTo"](p[0], p[1]));
    pen.closePath();
    pen.fillStyle = `rgba(10,58,117,${(0.45 + 0.35 * a).toFixed(2)})`;
    pen.fill();
    pen.strokeStyle = sky(0.35 + 0.6 * a);
    pen.lineWidth = 1.6;
    pen.stroke();
    trace(pen, own, ring(1.2, -1.62, 60).slice(0, Math.ceil(60 * a) + 1), electric(0.9 * a), 2.2);
    figure(pen, ([x, y, z]) => own([x, y - DROP[i], z]), time, a);
    pen.globalAlpha = 1;
  });
}
