import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
  type BufferGeometry, type Material, type MeshStandardMaterialParameters,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seeded } from "./city";
import { model, type Look, type Role } from "./people";
import type { V3 } from "./zones";

type Pen = CanvasRenderingContext2D;
export const paint = (w: number, h: number, draw: (c: Pen, rnd: () => number) => void, repeat = false) => {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  draw(canvas.getContext("2d")!, seeded(w * 31 + h));
  const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
};
const grain = (base: string, dark: string, planks: number) => paint(1024, 1024, (c, r) => {
  c.fillStyle = base; c.fillRect(0, 0, 1024, 1024);
  const w = 1024 / planks;
  for (let p = 0; p < planks; p++) {
    c.save(); c.beginPath(); c.rect(p * w, 0, w, 1024); c.clip();
    c.fillStyle = r() > 0.5 ? `rgba(255,235,200,${r() * 0.13})` : `rgba(50,25,5,${r() * 0.13})`; c.fillRect(p * w, 0, w, 1024);
    c.strokeStyle = dark;
    for (let i = 0; i < 90; i++) { const x = p * w + r() * w, a = (r() - 0.5) * 26; c.globalAlpha = 0.04 + r() * 0.13; c.lineWidth = 0.6 + r() * 2.2; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + a, 340, x - a, 680, x + a * 0.4, 1024); c.stroke(); }
    c.globalAlpha = 1; if (planks > 1) { c.fillStyle = "rgba(30,15,5,.5)"; c.fillRect(p * w, 0, 1.6, 1024); c.fillRect(p * w, r() * 1024, w, 1.8); }
    c.restore();
  }
}, true);
const speckle = (base: string, amount: number, size: number) => paint(512, 512, (c, r) => {
  c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) { c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${r() * amount})` : `rgba(0,0,0,${r() * amount})`; c.fillRect(r() * 512, r() * 512, size, size * (0.5 + r())); }
}, true);

/** Mineral fibre tiles of 60 cm in their grid. */
const tiles = () => paint(512, 512, (c, r) => { c.fillStyle = "#d3d3d0"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(70,70,70,${r() * 0.35})`; c.fillRect(r() * 512, r() * 512, 1.6, 1.6); } c.strokeStyle = "#f1f1ef"; c.lineWidth = 12; c.strokeRect(0, 0, 512, 512); c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 2; c.strokeRect(8, 8, 496, 496); }, true);
let shared: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  const m = (o: MeshStandardMaterialParameters) => new MeshStandardMaterial({ roughness: 0.7, ...o });
  return {
    oak: m({ map: grain("#b48a5c", "#5c3a18", 1), roughness: 0.5 }), walnut: m({ map: grain("#6a4530", "#24110a", 1), roughness: 0.38 }), parquet: m({ map: grain("#8f7355", "#4a3220", 7), roughness: 0.42 }),
    slats: m({ map: grain("#94693f", "#3f2410", 1), roughness: 0.55 }), carpet: m({ map: speckle("#5b6673", 0.2, 2), roughness: 1 }), blueCarpet: m({ map: speckle("#1c3f6e", 0.2, 2), roughness: 1 }), rug: m({ map: speckle("#b9b2a5", 0.16, 3), roughness: 1 }),
    vinyl: m({ map: speckle("#7d868c", 0.07, 2), roughness: 0.34 }), wall: m({ map: speckle("#c3beb4", 0.025, 1), roughness: 0.92 }), sage: m({ map: speckle("#9caa9f", 0.025, 1), roughness: 0.92 }), blueWall: m({ color: "#1d4a80", roughness: 0.85 }), darkWall: m({ color: "#20262e", roughness: 0.85 }), ceiling: m({ map: tiles(), roughness: 0.95 }),
    white: m({ color: "#cfd0cf", roughness: 0.42 }), cream: m({ color: "#cdc6b8", roughness: 0.8 }), black: m({ color: "#15171a", roughness: 0.45 }), rubber: m({ color: "#1b1c1e", roughness: 0.9 }), grey: m({ color: "#7b8188", roughness: 0.6 }), steel: m({ color: "#a7abaf", roughness: 0.28, metalness: 0.92 }), alu: m({ color: "#b9bcc0", roughness: 0.34, metalness: 0.85 }), brass: m({ color: "#b48a47", roughness: 0.3, metalness: 0.9 }),
    blue: m({ color: "#1f63b4", roughness: 0.5 }), orange: m({ color: "#d96f22", roughness: 0.5 }), green: m({ color: "#2f7d55", roughness: 0.6 }), red: m({ color: "#b23a35", roughness: 0.5 }), yellow: m({ color: "#dcb63d", roughness: 0.6 }), paper: m({ color: "#ecebe6", roughness: 0.95 }),
    glass: m({ color: "#cfe3ee", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2.2 }), liquid: m({ color: "#2d8fd0", roughness: 0.1, transparent: true, opacity: 0.75 }), amber: m({ color: "#d0893a", roughness: 0.1, transparent: true, opacity: 0.75 }),
    lamp: m({ color: "#ffffff", emissive: "#fff6e8", emissiveIntensity: 3 }), warm: m({ color: "#ffffff", emissive: "#ffcf96", emissiveIntensity: 3 }), led: m({ color: "#0a2036", emissive: "#3aa2ff", emissiveIntensity: 2.4 }), ledGreen: m({ color: "#062a12", emissive: "#48e07f", emissiveIntensity: 2.2 }), ledRed: m({ color: "#2a0606", emissive: "#ff4a3a", emissiveIntensity: 2 }),
  };
}
export type MaterialName = keyof ReturnType<typeof makeMaterials>;
export const materials = () => (shared ??= makeMaterials());

const SCREEN_INK = "#0c2447";
/** What is on the displays: working surfaces without invented figures. */
const SCREENS = {
  code: (c: Pen, r: () => number) => { c.fillStyle = "#101a2a"; c.fillRect(0, 0, 640, 400); c.fillStyle = "#0b1320"; c.fillRect(0, 0, 118, 400); const tint = ["#7fb4ff", "#8fdcb0", "#e6c07b", "#c9d3e4", "#d49be0"]; for (let y = 0; y < 21; y++) { c.fillStyle = "#34445e"; c.fillRect(10, 18 + y * 18, 40 + r() * 55, 5); let x = 138 + Math.floor(r() * 4) * 22; for (let i = 0; i < 1 + r() * 4; i++) { const w = 22 + r() * 80; c.fillStyle = tint[Math.floor(r() * 5)]; c.fillRect(x, 18 + y * 18, w, 6); x += w + 9; } } },
  chart: (c: Pen, r: () => number) => { c.fillStyle = "#f3f6fa"; c.fillRect(0, 0, 640, 400); c.fillStyle = "#fff"; for (const [x, y, w, h] of [[20, 20, 390, 230], [430, 20, 190, 230], [20, 268, 600, 112]]) c.fillRect(x, y, w, h); c.strokeStyle = "#1f6fd0"; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 9; i++) c.lineTo(45 + i * 42, 215 - i * 13 - r() * 36); c.stroke(); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#8fbdf0" : "#1f6fd0"; const h = 50 + r() * 120; c.fillRect(452 + i * 26, 230 - h, 17, h); } for (let i = 0; i < 4; i++) { c.fillStyle = "#dbe5f1"; c.fillRect(42, 288 + i * 22, 180 + r() * 340, 9); } },
  slide: (c: Pen) => { const g = c.createLinearGradient(0, 0, 640, 400); g.addColorStop(0, "#0b3a78"); g.addColorStop(1, "#0a2450"); c.fillStyle = g; c.fillRect(0, 0, 640, 400); c.fillStyle = "#fff"; c.font = "700 54px Geist, Arial, sans-serif"; c.fillText("TSUE", 48, 118); c.fillText("STATION", 48, 174); c.fillStyle = "#79b8ff"; c.fillRect(50, 204, 110, 6); c.globalAlpha = 0.85; for (let i = 0; i < 3; i++) { c.fillStyle = "#d8e8fb"; c.fillRect(50, 246 + i * 30, 230 - i * 38, 10); } c.globalAlpha = 1; c.strokeStyle = "#79b8ff"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(368, 318); c.bezierCurveTo(440, 306, 512, 226, 584, 96); c.stroke(); for (const [x, y] of [[400, 306], [474, 250], [540, 172], [584, 96]]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } },
  model: (c: Pen) => { c.fillStyle = "#e4e9ef"; c.fillRect(0, 0, 640, 400); c.fillStyle = "#28384e"; c.fillRect(0, 0, 640, 30); c.fillStyle = "#cfd7e1"; c.fillRect(0, 30, 112, 370); c.strokeStyle = "#2a68b2"; c.lineWidth = 2; for (let i = 0; i < 13; i++) { c.beginPath(); c.ellipse(372, 104 + i * 18, 128 - Math.abs(i - 6) * 9, 30, 0, 0, 7); c.stroke(); } for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(372 + Math.cos(a) * 74, 104 + Math.sin(a) * 30); c.quadraticCurveTo(372 + Math.cos(a) * 168, 210, 372 + Math.cos(a) * 74, 320 + Math.sin(a) * 30); c.stroke(); } },
  scope: (c: Pen) => { c.fillStyle = "#06151c"; c.fillRect(0, 0, 640, 400); c.strokeStyle = "#17414c"; c.lineWidth = 1.5; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 400); c.moveTo(0, i * 50); c.lineTo(640, i * 50); c.stroke(); } for (const [k, col, y] of [[0.05, "#f5d64a", 130], [0.024, "#4fe0ff", 270]] as const) { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= 640; x += 4) c.lineTo(x, y + Math.sin(x * k) * 62 * (0.7 + 0.3 * Math.sin(x * 0.01))); c.stroke(); } },
  cells: (c: Pen, r: () => number) => { c.fillStyle = "#e9d9e4"; c.fillRect(0, 0, 640, 400); for (let i = 0; i < 90; i++) { const x = r() * 640, y = r() * 400, s = 14 + r() * 26; c.fillStyle = `rgba(${160 + r() * 40},${90 + r() * 40},${160 + r() * 40},.38)`; c.beginPath(); c.ellipse(x, y, s, s * (0.7 + r() * 0.3), r() * 3, 0, 7); c.fill(); c.fillStyle = "rgba(80,40,120,.75)"; c.beginPath(); c.arc(x + r() * 6, y, s * 0.3, 0, 7); c.fill(); } },
  board: (c: Pen, r: () => number) => { c.fillStyle = "#f6f7f7"; c.fillRect(0, 0, 640, 400); c.lineWidth = 4; c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#1c5fae"; for (const [x, y] of [[60, 60], [250, 60], [440, 60], [155, 210], [345, 210]]) { c.strokeRect(x + r() * 4, y + r() * 4, 128, 74); c.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + 16, y + 20 + i * 17); c.lineTo(x + 40 + r() * 70, y + 20 + i * 17 + r() * 3); c.stroke(); } c.globalAlpha = 1; } c.strokeStyle = "#c2413b"; for (const [a, b, d, e] of [[190, 98, 246, 98], [380, 98, 436, 98], [124, 136, 200, 206], [314, 136, 230, 206], [505, 138, 420, 206]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); c.beginPath(); c.arc(d, e, 5, 0, 7); c.stroke(); } c.strokeStyle = "#2c8a58"; c.beginPath(); c.moveTo(60, 370); for (let i = 1; i < 12; i++) c.lineTo(60 + i * 46, 370 - i * 5 - r() * 24); c.stroke(); },
};
export type ScreenName = keyof typeof SCREENS;
const screens = new Map<ScreenName, MeshStandardMaterial>();
export function screen(name: ScreenName) {
  let m = screens.get(name);
  if (!m) { const map = paint(1280, 800, (c, r) => { c.scale(2, 2); c.fillStyle = SCREEN_INK; SCREENS[name](c, r); }); const lit = name !== "board"; screens.set(name, (m = new MeshStandardMaterial({ map: lit ? null : map, color: lit ? "#050608" : "#ffffff", emissive: lit ? "#ffffff" : "#000000", emissiveMap: lit ? map : null, emissiveIntensity: 0.95, roughness: lit ? 0.62 : 0.4 }))); }
  return m;
}

const pictures = new Map<number, MeshStandardMaterial>();
/** Quiet prints for the walls: the colours of the station, no words. */
function picture(kind: number) {
  let m = pictures.get(kind);
  if (!m) pictures.set(kind, (m = new MeshStandardMaterial({ roughness: 0.5, map: paint(500, 360, (c, r) => {
    c.fillStyle = ["#e9e4d9", "#123a70", "#dfe6ec", "#efe9dd"][kind % 4]; c.fillRect(0, 0, 500, 360);
    for (let i = 0; i < 40; i++) r();
    if (kind % 4 === 0) for (let i = 0; i < 9; i++) { c.strokeStyle = ["#123a70", "#2f7fc4", "#b48a5c"][i % 3]; c.lineWidth = 9; c.beginPath(); c.arc(250, 330, 70 + i * 26, Math.PI, 0); c.stroke(); }
    else if (kind % 4 === 1) { for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(190,220,255,${0.2 + r() * 0.6})`; c.beginPath(); c.arc(r() * 500, r() * 260, 0.8 + r() * 1.8, 0, 7); c.fill(); } c.strokeStyle = "#dcecff"; c.lineWidth = 4; c.beginPath(); c.moveTo(30, 330); c.bezierCurveTo(190, 310, 330, 210, 450, 50); c.stroke(); }
    else if (kind % 4 === 2) for (let i = 0; i < 14; i++) { const h = 60 + r() * 200; c.fillStyle = ["#9fb6cc", "#6f90b3", "#31598a", "#c8d5e1"][i % 4]; c.fillRect(20 + i * 33, 360 - h, 28 + r() * 14, h); }
    else for (let i = 0; i < 6; i++) { c.fillStyle = ["#c98f5a", "#1f63b4", "#d8b98e", "#123a70", "#8fb2d4", "#a5573c"][i]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(90 + r() * 320, 80 + r() * 200, 40 + r() * 70, 40 + r() * 70, r() * 3, 0, 7); c.fill(); }
  }) })));
  return m;
}

/** Builds one room: collects plain parts by material (one draw call each), models from files and the people in it. */
export class Kit {
  readonly root = new Group();
  readonly roles: Role[] = [];
  readonly moving: ((time: number, dt: number) => void)[] = [];
  private parts = new Map<Material, BufferGeometry[]>();
  private frame = new Object3D();
  private waiting: Promise<unknown>[] = [];
  constructor(readonly w: number, readonly h: number, readonly d: number, readonly rnd = seeded(Math.round(w * 97 + d * 13))) {}

  /** Everything inside `make` is placed relative to a spot in the room. */
  at(x: number, y: number, z: number, turn: number, make: () => void) {
    const old = this.frame, f = new Object3D();
    f.position.set(x, y, z); f.rotation.y = (turn * Math.PI) / 180;
    old.updateMatrixWorld(true); f.updateMatrix(); f.matrixWorld.multiplyMatrices(old.matrixWorld, f.matrix); f.matrixAutoUpdate = false; f.matrixWorldAutoUpdate = false;
    this.frame = f; make(); this.frame = old;
  }
  private spot(x: number, y: number, z: number) { return new Vector3(x, y, z).applyMatrix4(this.frame.matrixWorld); }
  private heading() { const v = new Vector3(0, 0, 1).transformDirection(this.frame.matrixWorld); return (Math.atan2(v.x, v.z) * 180) / Math.PI; }
  add(g: BufferGeometry, name: MaterialName | Material, x: number, y: number, z: number, scale = 1) {
    const k = typeof name === "string" ? materials()[name] : name, geometry = g.index ? g.toNonIndexed() : g;
    geometry.translate(x, y, z);
    if (typeof name === "string" && (k as MeshStandardMaterial).map) {
      // Pictures of materials keep their size, whatever the part measures
      const p = geometry.getAttribute("position"), n = geometry.getAttribute("normal"), uv = geometry.getAttribute("uv"), s = (name === "parquet" ? 0.75 : name === "oak" || name === "walnut" || name === "slats" ? 0.9 : name === "ceiling" ? 1 / 0.6 : 1.1) / scale;
      for (let i = 0; i < p.count; i++) {
        const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), a = ny > 0.5 ? p.getZ(i) : p.getY(i), b = nx > 0.5 ? p.getZ(i) : p.getX(i);
        if (name === "oak" || name === "walnut") uv.setXY(i, a * s, b * s * 0.5); else uv.setXY(i, b * s, a * s * (name === "parquet" || name === "slats" ? 0.5 : 1));
      }
    }
    geometry.applyMatrix4(this.frame.matrixWorld);
    this.parts.set(k, [...(this.parts.get(k) ?? []), geometry]);
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, m: MaterialName | Material, round = 0) { this.add(round ? new RoundedBoxGeometry(w, h, d, 3, round) : new BoxGeometry(w, h, d), m, x, y, z); }
  rod(r: number, h: number, x: number, y: number, z: number, m: MaterialName | Material, r2 = r, sides = 20) { this.add(new CylinderGeometry(r, r2, h, sides), m, x, y, z); }
  bar(from: V3, to: V3, r: number, m: MaterialName) {
    const a = new Vector3(...from), b = new Vector3(...to), g = new CylinderGeometry(r, r, a.distanceTo(b), 12), o = new Object3D();
    o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.position.copy(a).lerp(b, 0.5); o.updateMatrix(); g.applyMatrix4(o.matrix); this.add(g, m, 0, 0, 0);
  }
  turned(profile: [number, number][], x: number, y: number, z: number, m: MaterialName) { this.add(new LatheGeometry(profile.map(([a, b]) => new Vector2(a, b)), 28), m, x, y, z); }
  /** A model from public/campus/props. */
  prop(name: string, x: number, y: number, z: number, turn = 0, size = 1) {
    const p = this.spot(x, y, z), h = this.heading();
    this.waiting.push(model(`props/${name}`).then(({ scene }) => {
      const o = scene.clone(); o.position.add(p); o.rotation.y = ((h + turn) * Math.PI) / 180; o.scale.multiplyScalar(size);
      o.traverse((c) => { if ((c as Mesh).isMesh) c.castShadow = c.receiveShadow = true; });
      this.root.add(o);
    }));
  }
  person(who: Look, does: Role["does"], x: number, z: number, turn = 0, more: Partial<Role> = {}, y = 0) { const p = this.spot(x, y, z); this.roles.push({ who, does, at: [p.x, p.y, p.z], turn: this.heading() + turn, ...more }); }
  /** Something that moves by itself. */
  live(make: () => Object3D, x: number, y: number, z: number, move: (o: Object3D, time: number, dt: number) => void) { const o = make(), p = this.spot(x, y, z); o.position.copy(p); o.rotation.y = (this.heading() * Math.PI) / 180; this.root.add(o); this.moving.push((t, dt) => move(o, t, dt)); }

  // ---- the shell of the room
  shell(floor: MaterialName, sides: MaterialName = "wall", back: MaterialName = "wall") {
    const { w, h, d } = this;
    this.box(w, 0.12, d + 0.3, 0, -0.06, -d / 2, floor);
    this.box(w, 0.1, d + 0.3, 0, h + 0.05, -d / 2, "ceiling");
    this.box(0.14, h, d + 0.3, -w / 2 + 0.07, h / 2, -d / 2, sides); this.box(0.14, h, d + 0.3, w / 2 - 0.07, h / 2, -d / 2, sides);
    this.box(w, h, 0.14, 0, h / 2, -d + 0.07, back);
    for (const s of [-1, 1]) this.box(0.03, 0.09, d, s * (w / 2 - 0.15), 0.045, -d / 2, "white");
    this.box(w - 0.3, 0.09, 0.03, 0, 0.045, -d + 0.15, "white");
    // The cut edge of the wall
    for (const s of [-1, 1]) this.box(0.1, h, 0.34, s * (w / 2 - 0.05), h / 2, 0.06, "white");
    this.box(w, 0.09, 0.34, 0, h - 0.045, 0.06, "white"); this.box(w, 0.05, 0.34, 0, -0.005, 0.06, "alu");
  }
  /** What every used room has: a door, pictures, sockets, vents, a clock. `side` is the wall with the door. */
  dress(side: 1 | -1, door: number, art: [z: number, w: number, kind: number][], other: [z: number, w: number, kind: number][] = []) {
    const x = side * (this.w / 2 - 0.145), turn = side * -90;
    this.at(x, 0, door, turn, () => { for (const s of [-1, 1]) this.box(0.07, 2.2, 0.06, s * 0.5, 1.1, 0.01, "black"); this.box(1.07, 0.07, 0.06, 0, 2.2, 0.01, "black"); this.box(0.93, 2.14, 0.035, 0, 1.08, 0.005, "oak"); this.box(0.2, 1.5, 0.045, 0.24, 1.2, 0.005, "glass"); this.box(0.024, 0.32, 0.05, -0.38, 1.05, 0.05, "steel", 0.006); this.box(0.085, 0.13, 0.012, -0.72, 1.15, 0.01, "white", 0.004); });
    const hang = (at: number, face: number, list: typeof art) => { for (const [z, w, kind] of list) this.at(at, 1.68, z, face, () => { this.box(w + 0.07, w * 0.72 + 0.07, 0.03, 0, 0, 0.012, kind % 2 ? "black" : "oak", 0.004); this.add(new PlaneGeometry(w, w * 0.72), picture(kind), 0, 0, 0.0285); }); };
    hang(x, turn, art); hang(-x, -turn, other);
    for (let i = 0; i < 3; i++) { const z = -this.d * (0.3 + i * 0.25); this.box(0.012, 0.085, 0.15, x, 0.32, z, "white", 0.004); this.box(0.012, 0.085, 0.15, -x, 0.32, z, "white", 0.004); }
    for (const [vx, vz] of [[-0.3, -0.35], [0.3, -0.72]]) this.at(this.w * vx, this.h - 0.006, this.d * vz, 0, () => { this.box(0.56, 0.02, 0.56, 0, 0, 0, "white"); for (let i = 0; i < 7; i++) this.box(0.5, 0.012, 0.022, 0, -0.014, -0.21 + i * 0.07, "grey"); });
    for (const fx of [-0.18, 0.2]) this.rod(0.045, 0.03, this.w * fx, this.h - 0.015, -this.d * 0.52, "white");
  }
  panels(nx: number, nz: number, w = 1.2, d = 0.3) {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = ((i + 0.5) / nx - 0.5) * (this.w - 0.6), z = -((j + 0.5) / nz) * this.d; this.box(w, 0.035, d, x, this.h - 0.012, z, "lamp"); this.box(w + 0.06, 0.03, d + 0.06, x, this.h - 0.006, z, "alu"); }
  }
  slatWall(x0: number, x1: number, y0: number, y1: number, z: number) { this.box(x1 - x0, y1 - y0, 0.02, (x0 + x1) / 2, (y0 + y1) / 2, z, "black"); for (let x = x0 + 0.04; x < x1; x += 0.085) this.box(0.045, y1 - y0, 0.04, x, (y0 + y1) / 2, z + 0.025, "slats"); }

  // ---- furniture
  desk(w: number, d: number, top: MaterialName = "oak", h = 0.74) {
    this.box(w, 0.032, d, 0, h - 0.016, 0, top, 0.006);
    for (const s of [-1, 1]) { this.box(0.05, 0.03, d - 0.14, s * (w / 2 - 0.12), h - 0.05, 0, "black"); for (const t of [-1, 1]) this.box(0.045, h - 0.05, 0.045, s * (w / 2 - 0.12), (h - 0.05) / 2, t * (d / 2 - 0.1), "black", 0.006); }
    this.box(w - 0.24, 0.05, 0.03, 0, h - 0.06, 0, "black");
  }
  laptop(x: number, y: number, z: number, turn = 0, show: ScreenName = "code") {
    this.at(x, y, z, turn, () => { // open towards +z, where the user sits
      this.box(0.32, 0.013, 0.225, 0, 0.0085, 0, "alu", 0.005); this.box(0.275, 0.002, 0.1, 0, 0.0158, -0.035, "black"); this.box(0.1, 0.001, 0.06, 0, 0.0158, 0.066, "grey");
      const lid = new RoundedBoxGeometry(0.32, 0.212, 0.007, 2, 0.003), pane = new PlaneGeometry(0.302, 0.19); pane.translate(0, 0, 0.0042);
      for (const g of [lid, pane]) { g.translate(0, 0.106, 0); g.rotateX(-0.32); g.translate(0, 0.012, -0.112); }
      this.add(lid, "alu", 0, 0, 0); this.add(pane, screen(show), 0, 0, 0);
    });
  }
  monitor(x: number, y: number, z: number, turn = 0, show: ScreenName = "code", size = 0.6) {
    this.at(x, y, z, turn, () => {
      const h = size * 0.59; this.box(0.22, 0.012, 0.18, 0, 0.006, 0, "alu", 0.004); this.box(0.045, 0.22, 0.02, 0, 0.11, -0.04, "alu"); this.box(size, h, 0.026, 0, 0.14 + h / 2, 0, "black", 0.006);
      const p = new PlaneGeometry(size - 0.02, h - 0.022); this.add(p, screen(show), 0, 0.142 + h / 2, 0.0135);
    });
  }
  keyboard(x: number, y: number, z: number) { this.box(0.42, 0.016, 0.13, x, y + 0.008, z, "white", 0.005); for (let r = 0; r < 4; r++) this.box(0.395, 0.006, 0.022, x, y + 0.018, z - 0.042 + r * 0.028, "grey"); this.box(0.06, 0.026, 0.1, x + 0.3, y + 0.013, z, "white", 0.012); }
  display(w: number, x: number, y: number, z: number, turn: number, show: ScreenName) { this.at(x, y, z, turn, () => { const h = w * 0.625; this.box(w + 0.03, h + 0.03, 0.05, 0, 0, 0, "black", 0.01); this.add(new PlaneGeometry(w, h), screen(show), 0, 0, 0.0262); }); }
  whiteboard(w: number, x: number, y: number, z: number, turn = 0) { this.at(x, y, z, turn, () => { const h = w * 0.55; this.box(w + 0.05, h + 0.05, 0.02, 0, 0, 0, "alu", 0.006); this.add(new PlaneGeometry(w, h), screen("board"), 0, 0, 0.0112); this.box(w * 0.6, 0.02, 0.07, 0, -h / 2 - 0.03, 0.04, "alu"); for (const [i, m] of (["blue", "red", "green"] as const).entries()) { const g = new CylinderGeometry(0.008, 0.008, 0.13, 10); g.rotateZ(Math.PI / 2); this.add(g, m, -0.2 + i * 0.17, -h / 2 - 0.012, 0.045); } }); }
  notes(x: number, y: number, z: number, n: number) { const c = ["yellow", "blue", "orange", "green"] as const; for (let i = 0; i < n; i++) this.box(0.076, 0.076, 0.002, x + (i % 6) * 0.1 + this.rnd() * 0.02, y - Math.floor(i / 6) * 0.1 + this.rnd() * 0.02, z, c[Math.floor(this.rnd() * 4)]); }
  mug(x: number, y: number, z: number, m: MaterialName = "white") { this.turned([[0, 0.004], [0.036, 0], [0.04, 0.09], [0.036, 0.09], [0.033, 0.012], [0, 0.012]], x, y, z, m); const g = new TorusGeometry(0.024, 0.0055, 8, 18, Math.PI); g.rotateZ(-Math.PI / 2); this.add(g, m, x + 0.038, y + 0.047, z); }
  papers(x: number, y: number, z: number, n = 3) { for (let i = 0; i < n; i++) this.at(x + this.rnd() * 0.03, y + i * 0.0012, z + this.rnd() * 0.02, (this.rnd() - 0.5) * 22, () => { this.box(0.21, 0.001, 0.297, 0, 0.001, 0, "paper"); for (let l = 0; l < 9; l++) this.box(0.1 + this.rnd() * 0.06, 0.0003, 0.004, -0.02, 0.0018, -0.11 + l * 0.024, "grey"); }); }
  books(x: number, y: number, z: number, w: number) { const c = ["blue", "red", "cream", "green", "black", "grey", "white"] as const; for (let at = 0; at < w;) { const t = 0.018 + this.rnd() * 0.03, h = 0.19 + this.rnd() * 0.09; if (this.rnd() > 0.1) this.box(t - 0.002, h, 0.15 + this.rnd() * 0.03, x + at + t / 2, y + h / 2, z, c[Math.floor(this.rnd() * 7)]); at += t; } }
  shelf(w: number, h: number, x: number, z: number, turn = 0, rows = 5) { this.at(x, 0, z, turn, () => { for (const s of [-1, 1]) this.box(0.03, h, 0.3, s * (w / 2), h / 2, 0, "oak"); for (let i = 0; i <= rows; i++) { const y = 0.06 + (i * (h - 0.08)) / rows; this.box(w, 0.025, 0.3, 0, y, 0, "oak"); if (i < rows) { this.books(-w / 2 + 0.04, y + 0.012, 0, w * (0.35 + this.rnd() * 0.5)); if (this.rnd() > 0.5) this.rod(0.05, 0.16, w / 2 - 0.13, y + 0.09, 0, "cream", 0.07); } } }); }
  pendant(x: number, z: number, y: number, r = 0.2) { this.rod(0.004, this.h - y, x, (this.h + y) / 2, z, "black"); this.turned([[0.03, 0.17], [0.05, 0.16], [r * 0.75, 0.1], [r, 0], [r - 0.008, 0], [r * 0.72, 0.092], [0.02, 0.15]], x, y - 0.02, z, "black"); this.add(new SphereGeometry(0.045, 16, 12), "warm", x, y + 0.03, z); }
  stool(x: number, z: number) { this.rod(0.17, 0.05, x, 0.64, z, "black"); this.rod(0.02, 0.58, x, 0.33, z, "steel"); this.rod(0.2, 0.02, x, 0.02, z, "steel"); }

  async finish() {
    for (const [m, list] of this.parts) { const plain = list.map((g) => { for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); return g; }); const mesh = new Mesh(mergeGeometries(plain), m); mesh.castShadow = m !== materials().glass && m !== materials().lamp; mesh.receiveShadow = true; this.root.add(mesh); for (const g of list) g.dispose(); }
    this.parts.clear();
    await Promise.all(this.waiting);
  }
}
