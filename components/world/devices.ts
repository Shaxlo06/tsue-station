import {
  BoxGeometry, CatmullRomCurve3, CircleGeometry, Color, Curve, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Object3D, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clear, cut, face, grain, halo, lit, metal, part, slab, surface, type Cut } from "./studio";

/** The objects of the product scenes, all of them original geometry. */

const pulse = (time: { value: number }, power: { value: number }, by: Cut, hot: string, cold: string, waves: number) => new ShaderMaterial({
  toneMapped: false, uniforms: { uTime: time, uPower: power, uCut: by.uCut, uHot: { value: new Color(hot) }, uCold: { value: new Color(cold) }, uWaves: { value: waves } },
  vertexShader: "varying vec2 vUv; varying float vY; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = abs(w.y); gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `varying vec2 vUv; varying float vY; uniform float uTime, uPower, uCut, uWaves; uniform vec3 uHot, uCold;
    void main() { if (vY > uCut) discard; float run = fract(vUv.x * uWaves - uTime * 0.55), spark = pow(run, 14.0) + pow(1.0 - run, 60.0); float glow = clamp(uPower * (0.86 + 0.1 * sin(uTime * 13.0 + vUv.x * 40.0)) + spark * uPower, 0.0, 1.6);
      gl_FragColor = vec4(mix(uCold, uHot, clamp(glow, 0.0, 1.0)) + vec3(1.0) * max(0.0, glow - 0.75), 1.0); }`,
});

class Coil extends Curve<Vector3> {
  constructor(private readonly line: Curve<Vector3>, private readonly turns: number, private readonly r: number) { super(); }
  getPoint(t: number, out = new Vector3()) {
    this.line.getPoint(t, out); const a = t * this.turns * Math.PI * 2;
    return out.add(new Vector3(0, Math.cos(a) * this.r, Math.sin(a) * this.r));
  }
}

/** The glass over a screen: it may shine, but not wash the picture out. */
const cover = (by?: Cut) => clear("#04070c", by, 0);

/** An incandescent lamp: blown glass, glass stem, wires, coiled filament and a brass screw cap. Height 3.3, middle of the glass at the origin. */
export function bulb() {
  const root = new Group(), by = cut(), time = { value: 0 }, power = { value: 0.6 };
  const outline = [[0.02, 1.02], [0.2, 1.0], [0.42, 0.93], [0.63, 0.8], [0.81, 0.62], [0.95, 0.38], [1.02, 0.1], [1.02, -0.18], [0.94, -0.48], [0.8, -0.76], [0.65, -1.02], [0.54, -1.26], [0.48, -1.48], [0.455, -1.62]].map(([x, y]) => new Vector3(x, y, 0));
  const glass = new LatheGeometry(new CatmullRomCurve3(outline).getPoints(60).reverse().map((p) => new Vector2(Math.max(0.001, p.x), p.y)), 72);
  const shell = clear("#a9c8ec", by, 0.045), back = clear("#bfdcff", by, 0.03); back.side = 1;
  part(root, glass, back, [0, 0, 0], [0, 0, 0], false).renderOrder = 2;
  part(root, glass, shell, [0, 0, 0], [0, 0, 0], false).renderOrder = 8;
  // Cap: the thread runs around in one line
  const thread = new CylinderGeometry(1, 1, 0.78, 72, 60, true), p = thread.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), r = 0.452 + 0.034 * Math.sin(a + y * 46) * Math.min(1, (0.39 - Math.abs(y)) * 14); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
  thread.computeVertexNormals();
  const brass = metal("#d9b679", 0.24, by), black = surface({ color: "#10141b", roughness: 0.25 }, by);
  part(root, thread, brass, [0, -2.02, 0]);
  part(root, new LatheGeometry([[0.44, 0.24], [0.475, 0.2], [0.475, 0.02], [0.44, -0.02]].map(([x, y]) => new Vector2(x, y)).reverse(), 60), brass, [0, -1.72, 0]);
  part(root, new CylinderGeometry(0.44, 0.24, 0.17, 48), black, [0, -2.49, 0]);
  part(root, new SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), brass, [0, -2.55, 0]);
  // Inside
  const stem = clear("#d5e8ff", by, 0.1);
  part(root, new LatheGeometry([[0.4, -1.6], [0.2, -1.42], [0.11, -1.15], [0.085, -0.72], [0.13, -0.62], [0.001, -0.56]].map(([x, y]) => new Vector2(x, y)), 32), stem, [0, 0, 0], [0, 0, 0], false).renderOrder = 4;
  const wire = pulse(time, power, by, "#a9d4ff", "#8b8f96", 1.5), glowing = pulse(time, power, by, "#ffc25a", "#8a5a2c", 3);
  for (const s of [-1, 1]) part(root, new TubeGeometry(new CatmullRomCurve3([new Vector3(s * 0.06, -1.5, 0), new Vector3(s * 0.07, -0.7, 0), new Vector3(s * 0.26, -0.2, 0.02), new Vector3(s * 0.46, 0.2, 0)]), 48, 0.014, 6), wire, [0, 0, 0], [0, 0, 0], false);
  for (const s of [-0.5, 0.5]) part(root, new TubeGeometry(new CatmullRomCurve3([new Vector3(0, -0.6, 0), new Vector3(s * 0.2, -0.1, 0.06), new Vector3(s * 0.42, 0.3, 0.03)]), 20, 0.007, 5), metal("#9aa3ad", 0.3, by), [0, 0, 0], [0, 0, 0], false);
  const loop = new CatmullRomCurve3([[-0.46, 0.2], [-0.33, 0.42], [-0.2, 0.34], [0, 0.5], [0.2, 0.34], [0.33, 0.42], [0.46, 0.2]].map(([x, y]) => new Vector3(x, y, Math.sin(x * 5) * 0.05)));
  part(root, new TubeGeometry(new Coil(loop, 74, 0.016), 900, 0.0058, 5), glowing, [0, 0, 0], [0, 0, 0], false);
  const light = halo("#ffcf70", 3); light.position.y = 0.3; // stays inside the glass: the page around it is white
   light.renderOrder = 6; root.add(light);
  return {
    root, by, light, glass,
    update(t: number, strength: number, camera: Object3D) {
      time.value = t; power.value = strength * (0.93 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 31) * Math.max(0, Math.sin(t * 0.9)));
      light.material.uniforms.uPower.value = 0.86 * power.value; light.quaternion.copy(root.getWorldQuaternion(light.quaternion).invert()).multiply(camera.quaternion);
    },
  };
}

const alu = (by?: Cut) => metal("#c6ccd4", 0.36, by, { roughnessMap: grain("fine") });
/** A notebook, 3.3 wide: aluminium body, single keys, glass display. Origin at the middle of the underside. */
export function notebook(screen: Texture, by?: Cut) {
  const root = new Group(), W = 3.3, D = 2.25, body = alu(by), dark = surface({ color: "#0c0f14", roughness: 0.42 }, by), key = surface({ color: "#171b22", roughness: 0.6 }, by);
  part(root, slab(W, D, 0.12, 0.16, 0.035), body, [0, 0.07, 0], [-Math.PI / 2, 0, 0]);
  part(root, face(W * 0.86, 0.98, 0.05), dark, [0, 0.1302, -0.36], [-Math.PI / 2, 0, 0]);
  const rows = [14, 14, 14, 13, 12], at: Matrix4[] = [], width = W * 0.835;
  rows.forEach((n, r) => { const w = width / n; for (let i = 0; i < n; i++) { const wide = (r === 3 && (i === 0 || i === n - 1)) ? 1 : 1; at.push(new Matrix4().makeScale((w - 0.032) / 0.16 * wide, 1, 1).setPosition(-width / 2 + w * (i + 0.5), 0.137, -0.75 + r * 0.172)); } });
  const bottom = [1, 1, 1, 1.25, 5.2, 1.25, 1, 1, 1, 1], total = bottom.reduce((a, b) => a + b, 0); let x = -width / 2;
  for (const b of bottom) { const w = (b / total) * width; at.push(new Matrix4().makeScale((w - 0.032) / 0.16, 1, 1).setPosition(x + w / 2, 0.137, 0.105)); x += w; }
  const keys = new InstancedMesh(new RoundedBoxGeometry(0.16, 0.026, 0.142, 2, 0.011), key, at.length); at.forEach((m, i) => keys.setMatrixAt(i, m)); keys.receiveShadow = true; root.add(keys);
  part(root, face(1.24, 0.72, 0.06), metal("#b9c0c9", 0.26, by), [0, 0.1304, 0.62], [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) part(root, new CylinderGeometry(0.045, 0.045, 0.5, 20), dark, [s * 1.05, 0.12, -D / 2 + 0.02], [0, 0, Math.PI / 2]);
  const lid = new Group(); lid.position.set(0, 0.12, -D / 2 + 0.03); root.add(lid);
  part(lid, slab(W, 2.12, 0.07, 0.16, 0.024), body, [0, 1.07, 0]);
  part(lid, face(W - 0.05, 2.07, 0.14), dark, [0, 1.07, 0.0358]);
  const view = part(lid, face(W - 0.17, 1.92, 0.07), lit(screen, by), [0, 1.085, 0.0372], [0, 0, 0], false);
  part(lid, face(W - 0.05, 2.07, 0.14), cover(by), [0, 1.07, 0.039], [0, 0, 0], false).renderOrder = 7;
  part(lid, new CircleGeometry(0.018, 16), surface({ color: "#1f3a63", roughness: 0.1 }, by), [0, 2.075, 0.0375], [0, 0, 0], false);
  const open = (a: number) => { lid.rotation.x = Math.PI / 2 - a * (Math.PI / 2 + 0.26); };
  open(1);
  return { root, lid, view, open, body, W, D };
}

/** A phone, 1.5 × 3.1. Its layers can stand apart: `apart` 0…1. Middle at the origin, front towards +z. */
export function handset(screen: Texture, by?: Cut) {
  const root = new Group(), W = 1.5, H = 3.1, R = 0.27, layers: [Object3D, number][] = [];
  const layer = (z: number) => { const g = new Group(); root.add(g); layers.push([g, z]); return g; };
  const steel = metal("#aeb8c4", 0.2, by), dark = surface({ color: "#080b10", roughness: 0.18 }, by), blue = surface({ color: "#123f7d", roughness: 0.32, metalness: 0.55 }, by);
  const frame = layer(-0.12), ring = slab(W, H, 0.15, R, 0.04); part(frame, ring, steel);
  for (const [y, h, s] of [[0.62, 0.34, 1], [0.86, 0.26, -1], [0.44, 0.26, -1]] as const) part(frame, slab(0.05, h, 0.035, 0.016, 0.01), steel, [s * (W / 2 + 0.004), y, 0], [0, Math.PI / 2, 0]);
  const rear = layer(-0.95); part(rear, slab(W - 0.05, H - 0.05, 0.02, R - 0.02, 0.008), blue, [0, 0, -0.072]);
  part(rear, slab(0.66, 0.68, 0.06, 0.17, 0.02), blue, [-0.31, 1.06, -0.1]);
  for (const [cx, cy] of [[-0.45, 1.2], [-0.45, 0.92], [-0.17, 1.06]]) { part(rear, new CylinderGeometry(0.115, 0.115, 0.05, 32), steel, [cx, cy, -0.14], [Math.PI / 2, 0, 0]); part(rear, new CircleGeometry(0.09, 32), dark, [cx, cy, -0.1665], [0, Math.PI, 0]); part(rear, new SphereGeometry(0.045, 20, 12), clear("#4f7fc0", by, 0.5), [cx, cy, -0.16], [0, 0, 0], false); }
  // Inside: battery, board and coil, seen only while it is being put together
  const inner = layer(-0.52), board = surface({ color: "#0d3a35", roughness: 0.45, metalness: 0.2 }, by), chip = surface({ color: "#15181d", roughness: 0.35 }, by), gold = metal("#d8b469", 0.3, by);
  part(inner, slab(0.62, 2.0, 0.05, 0.05), surface({ color: "#22272f", roughness: 0.5 }, by), [0.32, -0.32, 0]); part(inner, slab(0.56, 2.5, 0.022, 0.05), board, [-0.36, 0.06, 0]);
  [[-0.36, 0.8, 0.34, 0.34], [-0.36, 0.34, 0.24, 0.24], [-0.45, 0.02, 0.18, 0.22], [-0.24, -0.02, 0.14, 0.14], [-0.36, -0.5, 0.36, 0.2], [-0.36, -0.86, 0.2, 0.2]].forEach(([cx, cy, w, h], i) => { part(inner, slab(w, h, 0.035, 0.012, 0.006), i === 0 ? steel : chip, [cx, cy, 0.026]); for (let j = 0; j < 5; j++) part(inner, new BoxGeometry(0.018, 0.03, 0.008), gold, [cx - w / 2 + (w * (j + 0.5)) / 5, cy - h / 2 - 0.035, 0.014], [0, 0, 0], false); });
  part(inner, new TorusGeometry(0.2, 0.024, 8, 48), metal("#c98a55", 0.35, by), [0.32, 0.98, 0]);
  const front = layer(0.42); part(front, face(W - 0.035, H - 0.035, R - 0.015), dark, [0, 0, 0.0762]);
  const view = part(front, face(W - 0.12, H - 0.12, R - 0.05), lit(screen, by), [0, 0, 0.0775], [0, 0, 0], false);
  part(front, face(0.36, 0.1, 0.05), surface({ color: "#000", roughness: 0.2 }, by), [0, H / 2 - 0.17, 0.0785], [0, 0, 0], false);
  const pane = layer(1.02); part(pane, face(W - 0.035, H - 0.035, R - 0.015), cover(by), [0, 0, 0.0795], [0, 0, 0], false).renderOrder = 7;
  const apart = (a: number) => { for (const [g, z] of layers) g.position.z = z * a * 1.5; };
  return { root, view, front, apart, W, H };
}

/** Metal columns with a bright arrow over them. `grow` and `rise` run from 0 to 1. */
export function columns(heights: number[], step = 0.42, w = 0.27, by?: Cut) {
  const root = new Group(), n = heights.length, steel = new Color("#cfd8e3"), blue = new Color("#2f7fd6"), box = new RoundedBoxGeometry(w, 1, w, 3, 0.022); box.translate(0, 0.5, 0);
  const bars = heights.map((h, i) => { const last = i === n - 1, m = part(root, box, last ? metal("#f2bb55", 0.24, by) : metal(`#${steel.clone().lerp(blue, i / (n - 1)).getHexString()}`, 0.26, by, { roughnessMap: grain("brushed") }), [(i - (n - 1) / 2) * step, 0, 0]); m.userData.h = h; return m; });
  const path = new CatmullRomCurve3(heights.map((h, i) => new Vector3((i - (n - 1) / 2) * step, h + 0.34, 0.02)), false, "centripetal"), tube = new TubeGeometry(path, 180, 0.026, 12), total = tube.index!.count;
  const shine = metal("#ffffff", 0.12, by); const line = part(root, tube, shine);
  const tip = part(root, new CylinderGeometry(0, 0.1, 0.24, 28), shine), up = new Vector3(0, 1, 0), dir = new Vector3();
  const beads = heights.map((h, i) => part(root, new SphereGeometry(0.05, 20, 14), shine, [(i - (n - 1) / 2) * step, h + 0.34, 0.02]));
  return {
    root, bars, path,
    set(grow: number, rise: number, time = 0, wave = 0.008) {
      bars.forEach((b, i) => { const t = Math.min(1, Math.max(0, grow * (1 + (n - 1) * 0.16) - i * 0.16)), e = 1 - (1 - t) ** 3, over = 1 + Math.sin(Math.min(1, t) * Math.PI) * 0.06; b.scale.y = Math.max(0.001, b.userData.h * e * over * (1 + Math.sin(time * (wave > 0.01 ? 1.5 : 0.9) + i) * wave)); b.visible = e > 0.004; });
      const u = Math.min(1, Math.max(0, rise)); line.visible = tip.visible = u > 0.01;
      tube.setDrawRange(0, Math.floor((total * u) / 72) * 72); path.getPointAt(u, tip.position); path.getTangentAt(u, dir); tip.quaternion.setFromUnitVectors(up, dir); tip.position.addScaledVector(dir, 0.08);
      beads.forEach((b, i) => { b.scale.setScalar(Math.max(0.001, Math.min(1, (u * (n - 1) - i + 0.05) * 5))); });
    },
  };
}

/** Coins that fall onto a pile. */
export function coins(count: number, by?: Cut) {
  const root = new Group(), rim = new CylinderGeometry(0.24, 0.24, 0.052, 72, 1), p = rim.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.1) { const f = 1 - (i % 2) * 0.022; p.setX(i, x * f); p.setZ(i, z * f); } }
  rim.computeVertexNormals();
  const gold = metal("#f0ba55", 0.24, by), list = Array.from({ length: count }, (_, i) => { const g = new Group(); part(g, rim, gold); part(g, new TorusGeometry(0.2, 0.009, 8, 48), gold, [0, 0.027, 0], [Math.PI / 2, 0, 0]); part(g, new CylinderGeometry(0.09, 0.09, 0.012, 6), gold, [0, 0.03, 0]); g.userData.x = Math.sin(i * 12.9) * 0.018; g.userData.z = Math.cos(i * 7.7) * 0.018; root.add(g); return g; });
  return { root, set(u: number) { list.forEach((g, i) => { const t = Math.min(1, Math.max(0, u * (1 + count * 0.12) - i * 0.12)); g.visible = t > 0; g.position.set(g.userData.x, 0.027 + i * 0.054 + (1 - t) ** 2 * 1.6, g.userData.z); g.rotation.set((1 - t) * 1.3, i, (1 - t) * 0.8); }); } };
}

/** An academic cap, 2 wide: stiff board, crown, button and a silk tassel. */
export function mortarboard() {
  const root = new Group(), cloth = surface({ color: "#12305f", roughness: 0.92, roughnessMap: grain("cloth"), bumpMap: grain("cloth"), bumpScale: 0.6 }), silk = surface({ color: "#e3aa3c", roughness: 0.42, metalness: 0.25 });
  const top = slab(2, 2, 0.055, 0.03, 0.018), uv = top.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2);
  part(root, top, cloth, [0, 0.42, 0], [-Math.PI / 2, 0, 0]);
  part(root, new LatheGeometry([[0.02, 0.4], [0.5, 0.39], [0.61, 0.3], [0.655, 0.1], [0.665, -0.12], [0.64, -0.13], [0.62, 0.08]].map(([x, y]) => new Vector2(x, y)).reverse(), 56), surface({ color: "#12305f", roughness: 0.92 }));
  part(root, new TorusGeometry(0.653, 0.016, 8, 72), silk, [0, -0.1, 0], [Math.PI / 2, 0, 0]);
  part(root, new SphereGeometry(0.075, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), silk, [0, 0.445, 0]);
  const cord = new CatmullRomCurve3([[0, 0.47, 0], [0.4, 0.468, 0.34], [0.82, 0.465, 0.76], [0.985, 0.44, 0.93], [1.0, 0.3, 0.96], [1.0, 0.12, 0.965]].map((q) => new Vector3(...(q as [number, number, number]))));
  part(root, new TubeGeometry(cord, 60, 0.02, 8), silk);
  const tassel = new Group(); tassel.position.set(1, 0.14, 0.965); root.add(tassel);
  part(tassel, new SphereGeometry(0.06, 20, 14), silk); part(tassel, new CylinderGeometry(0.052, 0.045, 0.08, 20), silk, [0, -0.07, 0]);
  const threads = new InstancedMesh(new CylinderGeometry(0.0075, 0.0075, 0.52, 5), silk, 70), o = new Object3D();
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = Math.sqrt(i / 70); o.position.set(Math.cos(a) * r * 0.062, -0.36, Math.sin(a) * r * 0.062); o.rotation.set(Math.sin(a) * r * -0.1, 0, Math.cos(a) * r * 0.1); o.updateMatrix(); threads.setMatrixAt(i, o.matrix); }
  threads.castShadow = true; tassel.add(threads);
  return { root, tassel };
}

const ATOMS: Record<string, [string, number]> = { C: ["#2b3440", 0.2], N: ["#2a74d6", 0.195], O: ["#d9443c", 0.19], H: ["#eef2f6", 0.125] };
/** Caffeine, C8H10N4O2: a molecule everybody at a university knows. Places of the atoms in ångström. */
const CAFFEINE: [string, number, number, number][] = [
  ["N", 1.05, 0.02, 0], ["C", 0.68, 1.36, 0], ["N", -0.62, 1.8, 0], ["C", -1.65, 0.93, 0], ["C", -1.2, -0.39, 0], ["C", 0.12, -1.01, 0], ["N", -2.4, -1.05, 0], ["C", -3.38, -0.13, 0], ["N", -3.0, 1.12, 0], ["O", 1.55, 2.23, 0], ["O", 0.52, -2.17, 0],
  ["C", 2.46, -0.36, 0], ["C", -0.95, 3.23, 0], ["C", -2.58, -2.49, 0], ["H", -4.43, -0.38, 0],
  ["H", 3.02, 0.12, 0.8], ["H", 2.96, -0.08, -0.92], ["H", 2.5, -1.45, 0.1], ["H", -0.02, 3.8, 0], ["H", -1.52, 3.47, 0.89], ["H", -1.52, 3.47, -0.89], ["H", -3.64, -2.72, 0], ["H", -2.12, -2.92, 0.89], ["H", -2.12, -2.92, -0.89],
];
export function molecule(scale = 0.3) {
  const root = new Group(), up = new Vector3(0, 1, 0), mid = new Vector3(-0.7, 0.2, 0), at = CAFFEINE.map(([, x, y, z]) => new Vector3(x, y, z).sub(mid).multiplyScalar(scale)), bond = metal("#c4ccd6", 0.3);
  for (const e of Object.keys(ATOMS)) { const own = CAFFEINE.flatMap(([s], i) => (s === e ? [i] : [])), m = new InstancedMesh(new SphereGeometry(ATOMS[e][1] * scale * 2.3, 28, 20), surface({ color: ATOMS[e][0], roughness: 0.16 }), own.length); own.forEach((k, i) => m.setMatrixAt(i, new Matrix4().setPosition(at[k]))); m.castShadow = true; root.add(m); }
  for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) { const h = CAFFEINE[i][0] === "H" || CAFFEINE[j][0] === "H", d = at[i].distanceTo(at[j]) / scale; if (d > (h ? 1.2 : 1.62) || (CAFFEINE[i][0] === "H" && CAFFEINE[j][0] === "H")) continue; const b = part(root, new CylinderGeometry(0.028, 0.028, d * scale, 12), bond); b.position.lerpVectors(at[i], at[j], 0.5); b.quaternion.setFromUnitVectors(up, at[i].clone().sub(at[j]).normalize()); }
  return root;
}

/** Laboratory glass with a liquid inside. */
export function flask(kind: "cone" | "tube", color: string) {
  const root = new Group(), P = (l: number[][]) => l.map(([x, y]) => new Vector2(x, y));
  const wall = kind === "cone" ? [[0.001, 0], [0.5, 0], [0.56, 0.05], [0.53, 0.16], [0.2, 0.92], [0.17, 1.05], [0.17, 1.36], [0.22, 1.42], [0.2, 1.44]] : [[0.001, 0], [0.07, 0.02], [0.115, 0.08], [0.125, 0.16], [0.125, 1.25], [0.155, 1.3], [0.14, 1.31]];
  const fill = kind === "cone" ? [[0.001, 0.02], [0.48, 0.02], [0.53, 0.07], [0.505, 0.16], [0.36, 0.5], [0.001, 0.5]] : [[0.001, 0.02], [0.06, 0.035], [0.105, 0.09], [0.113, 0.16], [0.113, 0.72], [0.001, 0.72]];
  const g = clear("#dff0ff", undefined, 0.05); g.side = 2;
  part(root, new LatheGeometry(P(fill), 40), surface({ color, roughness: 0.08, transparent: true, opacity: 0.82 })).renderOrder = 1;
  part(root, new LatheGeometry(P(wall), 48), g).renderOrder = 5;
  return root;
}

/** A display on a stand, 3.3 wide. */
export function display(screen: Texture) {
  const root = new Group(), a = alu(), dark = surface({ color: "#0b0e13", roughness: 0.3 });
  part(root, slab(1.0, 0.72, 0.045, 0.06), a, [0, 0.024, -0.1], [-Math.PI / 2, 0, 0]);
  part(root, slab(0.62, 1.5, 0.06, 0.03), a, [0, 0.72, -0.28], [-0.12, 0, 0]);
  part(root, slab(3.3, 2.0, 0.1, 0.08, 0.03), a, [0, 1.72, -0.12]);
  part(root, face(3.25, 1.95, 0.06), dark, [0, 1.72, -0.069]);
  const view = part(root, face(3.14, 1.84, 0.03), lit(screen), [0, 1.72, -0.068], [0, 0, 0], false);
  part(root, face(3.25, 1.95, 0.06), cover(undefined), [0, 1.72, -0.066], [0, 0, 0], false).renderOrder = 7;
  return { root, view };
}
export function keyboard() {
  const root = new Group(), at: Matrix4[] = [];
  part(root, slab(1.9, 0.62, 0.05, 0.06), alu(), [0, 0.028, 0], [-Math.PI / 2, 0, 0]);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) if (r < 3 || i < 4 || i > 9) at.push(new Matrix4().setPosition(-0.84 + i * 0.129, 0.062, -0.21 + r * 0.14));
  at.push(new Matrix4().makeScale(6.1, 1, 1).setPosition(-0.0, 0.062, 0.21));
  const m = new InstancedMesh(new RoundedBoxGeometry(0.108, 0.022, 0.118, 2, 0.01), surface({ color: "#eef1f4", roughness: 0.55 }), at.length); at.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; root.add(m);
  return root;
}
export function tablet(screen: Texture) {
  const root = new Group();
  part(root, slab(1.3, 1.75, 0.06, 0.1, 0.02), alu()); part(root, face(1.26, 1.71, 0.085), surface({ color: "#0a0d12", roughness: 0.2 }), [0, 0, 0.0306]);
  part(root, face(1.14, 1.59, 0.04), lit(screen), [0, 0, 0.0315], [0, 0, 0], false); part(root, face(1.26, 1.71, 0.085), cover(undefined), [0, 0, 0.033], [0, 0, 0], false).renderOrder = 7;
  return root;
}
export function stylus() {
  const root = new Group(); part(root, new CylinderGeometry(0.026, 0.026, 1, 20), surface({ color: "#f4f6f8", roughness: 0.35 })); part(root, new CylinderGeometry(0.026, 0.006, 0.1, 20), surface({ color: "#d5dbe2", roughness: 0.4 }), [0, -0.55, 0]);
  return root;
}
export type Notebook = ReturnType<typeof notebook>;
