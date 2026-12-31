import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DataTexture, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh,
  MeshStandardMaterial, Object3D, PlaneGeometry, Quaternion, RepeatWrapping, ShapeUtils, SphereGeometry, SRGBColorSpace, TextureLoader, Vector2, Vector3, type Material, type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { facadeMaterial, groundMaterial, roofMaterial, shellMaterial, treeMaterials } from "./shell";

type Ring = [number, number][];
/** b: buildings [id, storeys, height, outline], g lawns, w groves, r roads [width, line], p paths, f sports grounds, q fountains, o boundary, t trees [x, z, height, kind] (scripts/plan-campus.mjs). */
export type Plan = { b: [number, number, number, Ring][]; g: Ring[]; w: Ring[]; r: [number, Ring][]; p: Ring[]; f: Ring[]; q: Ring[]; o: Ring[]; t: [number, number, number, number][] };

const SIZE = 720, TOWER: Ring = [[-40.2, -237.9], [-21, -236.9], [-23.2, -195.7], [-32.7, -197.8], [-42.4, -196.7]];
const TWIN = 1154740266, ARENA = 636288920;
export const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const inside = (x: number, z: number, ring: Ring) => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) is = !is; }
  return is;
};
const gap = (x: number, z: number, line: Ring, closed = false) => {
  let best = Infinity;
  for (let i = closed ? 0 : 1; i < line.length; i++) {
    const [ax, az] = line[(i + line.length - 1) % line.length], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

/** The town around the plan, only as the pattern it makes from afar: trees, streets, roofs. Nothing in it stands for a real place. */
function beyond() {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, r = seeded(9); c.width = c.height = 1024;
  g.fillStyle = "#59663f"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 260; i++) { g.fillStyle = ["#8f887a", "#a09a8d", "#7e7a72", "#8b7464"][i % 4]; const l = 16 + r() * 44; if (r() > 0.5) g.fillRect(r() * 1024, r() * 1024, l, 13); else g.fillRect(r() * 1024, r() * 1024, 13, l); }
  g.fillStyle = "#77787a"; for (const x of [90, 380, 700]) { g.fillRect(x, 0, 14, 1024); g.fillRect(0, x + 60, 1024, 14); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${34 + r() * 34},${52 + r() * 34},${26 + r() * 14},.8)`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 2.5 + r() * 5, 0, 7); g.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(12, 12); t.anisotropy = 8;
  return t;
}
/** Walls and roof of an outline, with everything the façade shader wants to know. */
function extrude(ring: Ring, from: number, to: number, kind: number, seed: number, storey: number, id: number, walls: BufferGeometry[], roofs: BufferGeometry[]) {
  const line = ShapeUtils.isClockWise(ring.map(([x, z]) => new Vector2(x, z))) ? [...ring].reverse() : ring;
  const p: number[] = [], n: number[] = [], w: number[] = [], k: number[] = [], a: number[] = [], index: number[] = [];
  line.forEach(([x, z], i) => {
    const [x2, z2] = line[(i + 1) % line.length], len = Math.hypot(x2 - x, z2 - z);
    if (len < 0.05) return;
    const ux = (x2 - x) / len, uz = (z2 - z) / len, o = p.length / 3;
    p.push(x, from, z, x2, from, z2, x2, to, z2, x, to, z);
    for (const [u, v] of [[0, 0], [len, 0], [len, 1], [0, 1]]) { n.push(uz, 0, -ux); w.push(u, v * (to - from), len, to - from); k.push(kind, seed, storey, id); a.push(ux, 0, uz); }
    index.push(o, o + 2, o + 1, o, o + 3, o + 2);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
  g.setAttribute("aWall", new BufferAttribute(new Float32Array(w), 4));
  g.setAttribute("aKind", new BufferAttribute(new Float32Array(k), 4));
  g.setAttribute("aAlong", new BufferAttribute(new Float32Array(a), 3));
  g.setIndex(index);
  walls.push(g);
  // The roof lies behind a parapet
  const flat = line.map(([x, z]) => new Vector2(x, z)), top = new BufferGeometry(), at: number[] = [], up: number[] = [], kk: number[] = [];
  for (const v of flat) { at.push(v.x, to - 0.55, v.y); up.push(0, 1, 0); kk.push(kind, seed, storey, id); }
  top.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  top.setAttribute("normal", new BufferAttribute(new Float32Array(up), 3));
  top.setAttribute("aKind", new BufferAttribute(new Float32Array(kk), 4));
  top.setIndex(ShapeUtils.triangulateShape(flat, []).flatMap(([i, j, l]) => { const c = (flat[j].x - flat[i].x) * (flat[l].y - flat[i].y) - (flat[j].y - flat[i].y) * (flat[l].x - flat[i].x); return c < 0 ? [i, j, l] : [i, l, j]; }));
  roofs.push(top);
}

/** The plan as a picture: red lawn, green paving, blue asphalt; low alpha marks the lines on the road. */
function drawPlan(plan: Plan, small: boolean) {
  const px = small ? 1024 : 2048, k = px / SIZE, c = document.createElement("canvas"), lines = document.createElement("canvas");
  c.width = c.height = lines.width = lines.height = px;
  const pen = c.getContext("2d", { willReadFrequently: true })!, mark = lines.getContext("2d", { willReadFrequently: true })!;
  const X = (x: number) => (x + SIZE / 2) * k;
  const trace = (p: CanvasRenderingContext2D, r: Ring, close = true) => { p.beginPath(); r.forEach(([x, z], i) => (i ? p.lineTo(X(x), X(z)) : p.moveTo(X(x), X(z)))); if (close) p.closePath(); };
  const fill = (r: Ring, color: string) => { trace(pen, r); pen.fillStyle = color; pen.fill(); };
  const draw = (r: Ring, width: number, color: string, close = false, p = pen) => { trace(p, r, close); p.strokeStyle = color; p.lineWidth = width * k; p.stroke(); };
  const GRASS = "#f00", STONE = "#0f0", ROAD = "#00f";
  pen.lineJoin = pen.lineCap = "round";
  pen.fillStyle = "#700"; pen.fillRect(0, 0, px, px);
  for (const r of plan.o) if (r.length > 20) fill(r, "#c00");
  fill([[-88, -264], [27, -260], [22, -108], [-90, -112]], "#e00");
  for (const r of [...plan.g, ...plan.w]) fill(r, GRASS);
  for (const [, , , r] of plan.b) draw(r, 5, STONE, true);
  for (const [w, r] of plan.r) draw(r, w + 3, STONE);
  for (const [w, r] of plan.r) draw(r, w, ROAD);
  for (const r of plan.p) draw(r, 3.4, STONE);
  for (const r of plan.f) { fill(r, "#a30"); draw(r, 0.6, STONE, true); }
  // The square in front of the tower, as in the photograph
  fill([[-43, -270], [-17, -269], [-18, -236], [-43, -237]], STONE);
  mark.fillStyle = "#fff"; mark.fillRect(0, 0, px, px);
  mark.setLineDash([3 * k, 5 * k]);
  for (const [w, r] of plan.r) if (w > 11) draw(r, 0.28, "#000", false, mark);
  const a = pen.getImageData(0, 0, px, px), b = mark.getImageData(0, 0, px, px);
  const data = new Uint8Array(px * px * 4);
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const i = (y * px + x) * 4, o = ((px - 1 - y) * px + x) * 4; data[o] = a.data[i]; data[o + 1] = a.data[i + 1]; data[o + 2] = a.data[i + 2]; data[o + 3] = b.data[i]; }
  const t = new DataTexture(data, px, px);
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const load = (url: string, color = true) => new TextureLoader().loadAsync(url).then((t) => { if (color) t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t; });

/** The main building, after the photograph of its front: a stone portal, blue glass between nine ribs, the entrance under a curved canopy. */
function tower(id: number) {
  const g = new Group(), H = 66, W = 19.2, D = 41;
  const [ax, az] = TOWER[0], [bx, bz] = TOWER[1];
  g.position.set((ax + bx) / 2, 0, (az + bz) / 2);
  g.rotation.y = Math.atan2(0.052, -0.9986);
  const panels = document.createElement("canvas");
  panels.width = panels.height = 512;
  const c = panels.getContext("2d")!, rnd = seeded(7);
  c.fillStyle = "#c9c1b2"; c.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "255,250,240" : "70,60,45"},${rnd() * 0.09})`; c.fillRect(x * 128, y * 64, 128, 64); }
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "40,30,20"},.05)`; c.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
  c.fillStyle = "rgba(60,50,40,.55)"; for (let y = 0; y < 8; y++) c.fillRect(0, y * 64, 512, 1.5); for (let x = 0; x < 4; x++) c.fillRect(x * 128, 0, 1.5, 512);
  const stoneMap = new CanvasTexture(panels); stoneMap.colorSpace = SRGBColorSpace; stoneMap.wrapS = stoneMap.wrapT = RepeatWrapping; stoneMap.anisotropy = 8;
  const picked = { head: "uniform float uPicked; uniform float uGlow;", surface: `if (abs(${id.toFixed(1)} - uPicked) < 0.5) shine += vec3(0.05, 0.15, 0.31) * uGlow * 0.35;` };
  const stone = shellMaterial({ map: stoneMap, roughness: 0.62 }, picked);
  const granite = new MeshStandardMaterial({ color: "#633d33", roughness: 0.34, envMapIntensity: 1.1 }), dark = shellMaterial({ color: "#23282e", roughness: 0.5, metalness: 0.4 });
  const metal = shellMaterial({ color: "#b9bcbd", roughness: 0.35, metalness: 0.75 }, picked), yellow = new MeshStandardMaterial({ color: "#bba985", roughness: 0.85 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: Material, map = 0) => {
    const b = new BoxGeometry(w, h, d);
    if (map) { const p = b.getAttribute("position"), n = b.getAttribute("normal"), uv = b.getAttribute("uv"); for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) + z : p.getX(i) + x) / map, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) + z : p.getY(i) + y) / map); }
    const mesh = new Mesh(b, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return mesh;
  };
  const side = 2.35, front = 0, base = 9.6, inner = W - side * 2;
  // Portal and body; the glass lies 90 cm behind the frame
  for (const s of [-1, 1]) box(side, H, D, s * (W / 2 - side / 2), H / 2, front - D / 2, stone, 6.4);
  box(W, 3.2, D, 0, H - 1.6, front - D / 2, stone, 6.4);
  box(W + 0.3, 0.35, D + 0.3, 0, H + 0.1, front - D / 2, metal);
  box(inner, H - 3, 0.5, 0, (H - 3) / 2, front - D + 0.3, stone, 6.4);
  for (let i = 0; i < 9; i++) box(0.9, 1.7, 0.4, -inner / 2 + (i + 0.5) * (inner / 9), H - 4.15, front - 0.75, stone, 6.4);
  box(inner, 0.3, 0.7, 0, H - 5.2, front - 0.65, metal);
  // Glass: every pane is set at a slightly different angle, which is what makes real curtain walls shimmer
  const glass = shellMaterial({ color: "#286d9f", roughness: 0.06, metalness: 0.86, envMapIntensity: 1.25 }, {
    vertexHead: "attribute vec2 aPane; varying vec2 vPane; varying vec2 vSheet;", vertex: "vPane = aPane; vSheet = uv;",
    head: "varying vec2 vPane; varying vec2 vSheet; uniform float uPicked; uniform float uGlow;",
    surface: /* glsl */ `{ vec2 e = min(vSheet, 1.0 - vSheet); float f = min(e.x * 1.05, e.y * 1.75), line = smoothstep(0.02, 0.02 + max(fwidth(f), 0.012), f);
      float spandrel = step(vPane.y, 0.5);
      diffuseColor.rgb *= mix(vec3(0.62), vec3(1.0 + vPane.x * 0.25), 1.0 - spandrel * 0.75); diffuseColor.rgb = mix(vec3(0.05, 0.06, 0.07), diffuseColor.rgb, line);
      roughnessFactor = mix(0.4, 0.05 + 0.03 * vPane.x, line);
      shine += vec3(0.01, 0.05, 0.10) * line + step(0.93, vPane.x) * vec3(0.5, 0.36, 0.17) * 0.3 * line * (1.0 - spandrel);
      if (abs(${id.toFixed(1)} - uPicked) < 0.5) shine += vec3(0.05, 0.2, 0.42) * uGlow * 0.5; }`,
  });
  const panes: BufferGeometry[] = [], rows = 34, cols = 20, ph = (H - 5.4 - base) / rows, pw = inner / cols, tilt = new Matrix4(), q = new Quaternion(), e = new Vector3();
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const pane = new PlaneGeometry(pw, ph);
    q.setFromAxisAngle(e.set(rnd() - 0.5, rnd() - 0.5, 0).normalize(), (rnd() - 0.5) * 0.018);
    pane.applyMatrix4(tilt.compose(e.set(-inner / 2 + (i + 0.5) * pw, base + (r + 0.5) * ph, front - 0.9), q, new Vector3(1, 1, 1)));
    pane.setAttribute("aPane", new BufferAttribute(new Float32Array(Array.from({ length: 4 }, () => 0).flatMap(() => [0, 0])), 2));
    const a = pane.getAttribute("aPane"), v = rnd(); for (let j = 0; j < 4; j++) a.setXY(j, v, r % 2);
    panes.push(pane);
  }
  const sheet = new Mesh(mergeGeometries(panes), glass); sheet.receiveShadow = true; g.add(sheet);
  box(inner, H - 6, 0.1, 0, (H - 6) / 2 + 3, front - 1.05, dark);
  for (let i = 0; i <= 8; i++) box(0.24, H - 5.4 - base, 0.62, -inner / 2 + (i + 0.5) * (inner / 9), base + (H - 5.4 - base) / 2, front - 0.6, metal);
  // Entrance: granite pillars, the curved golden canopy with the name, glass doors, the wide stairs
  const floor = 2.4, plain = new MeshStandardMaterial({ color: "#7a5247", roughness: 0.5 });
  for (const s of [-1, 1]) box(1.25, base - 0.6, 4.4, s * 8.1, (base - 0.6) / 2, 2.6, granite);
  const sign = document.createElement("canvas"); sign.width = 2048; sign.height = 220;
  const s = sign.getContext("2d")!; const gold = s.createLinearGradient(0, 0, 0, 220); gold.addColorStop(0, "#d9b978"); gold.addColorStop(0.5, "#b28f4c"); gold.addColorStop(1, "#8d6d36");
  s.fillStyle = gold; s.fillRect(0, 0, 2048, 220); s.fillStyle = "#fff6e0"; s.textAlign = "center"; s.font = "600 84px Geist, Arial, sans-serif"; s.fillText("TOSHKENT DAVLAT IQTISODIYOT UNIVERSITETI", 1024, 140, 1900);
  const name = new CanvasTexture(sign); name.colorSpace = SRGBColorSpace; name.anisotropy = 8;
  const arc = new CylinderGeometry(15, 15, 1.7, 48, 1, true, -0.545, 1.09); arc.translate(0, 0, -15 * Math.cos(0.545));
  const band = new Mesh(arc, new MeshStandardMaterial({ map: name, roughness: 0.35, metalness: 0.55, emissive: "#ffffff", emissiveMap: name, emissiveIntensity: 0.1 })); band.position.set(0, base - 0.95, 4.6); band.castShadow = true; g.add(band);
  const lid = new CircleGeometry(15, 48, Math.PI / 2 - 0.545, 1.09); lid.rotateX(-Math.PI / 2); // a segment of the same circle
  for (const y of [base - 0.12, base - 1.78]) { const l = new Mesh(lid, new MeshStandardMaterial({ color: "#a98d5c", roughness: 0.6, side: 2 })); l.position.set(0, y, 4.6 - 15 * Math.cos(0.545)); l.castShadow = true; g.add(l); }
  box(16.2, 1.6, 5.4, 0, base - 0.95, 1.95, yellow);
  const lamp = new MeshStandardMaterial({ color: "#fff", emissive: "#ffdca2", emissiveIntensity: 3.2 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const l = new Mesh(new CylinderGeometry(0.17, 0.17, 0.05, 16), lamp); l.position.set(-5.4 + i * 2.7, base - 1.8, 1.4 + j * 2.6); g.add(l); }
  const door = new MeshStandardMaterial({ color: "#31536b", roughness: 0.05, metalness: 0.7, envMapIntensity: 1.2 }), warm = new MeshStandardMaterial({ color: "#5d4a34", emissive: "#d9a35c", emissiveIntensity: 0.22 });
  box(14.6, base - floor - 1.8, 0.1, 0, floor + (base - floor - 1.8) / 2, -1.5, warm);
  for (let i = 0; i < 9; i++) { box(1.42, 2.7, 0.06, -6.2 + i * 1.55, floor + 1.4, -0.25, door); box(1.42, base - floor - 4.8, 0.06, -6.2 + i * 1.55, floor + 2.9 + (base - floor - 4.8) / 2, -0.25, door); box(0.09, base - floor - 1.8, 0.16, -6.98 + i * 1.55, floor + (base - floor - 1.8) / 2, -0.22, metal); }
  box(0.09, base - floor - 1.8, 0.16, 6.97, floor + (base - floor - 1.8) / 2, -0.22, metal);
  box(17.6, floor, 5.4, 0, floor / 2, 2.2, plain);
  for (let i = 0; i < 15; i++) box(14.6, floor * (1 - (i + 1) / 16), 0.36, 0, (floor * (1 - (i + 1) / 16)) / 2, 5.05 + i * 0.35, plain);
  for (const sd of [-1, 1]) {
    const wall = box(0.75, 1.5, 6.4, sd * 7.7, 1.25, 7.5, granite); wall.rotation.x = 0.36;
    box(6.5, 3.4, 1.2, sd * 12.4, 1.7, 0.9, yellow);
    box(6.7, 0.22, 1.5, sd * 12.4, 3.5, 0.95, granite);
    const rail = box(0.06, 0.06, 6.6, sd * 7.3, 2.55, 7.4, metal); rail.rotation.x = 0.36;
  }
  // Planters in front, flag poles
  const tub = new MeshStandardMaterial({ color: "#9a948a", roughness: 0.8 }), soil = new MeshStandardMaterial({ color: "#33421f", roughness: 1 }), blooms = ["#c9374a", "#e0a03a", "#b85a9d", "#e8e2d5"].map((x) => new MeshStandardMaterial({ color: x, roughness: 0.8 }));
  const leafy = new SphereGeometry(0.62, 18, 12), petal = new SphereGeometry(0.055, 6, 5);
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) {
    const x = sd * (8.8 + (i % 2) * 0.2), z = 12 + i * 4.6;
    const t = new Mesh(new CylinderGeometry(0.72, 0.52, 0.85, 4, 1).rotateY(Math.PI / 4), tub); t.position.set(x, 0.42, z); t.castShadow = t.receiveShadow = true; g.add(t);
    const b = new Mesh(leafy, soil); b.scale.set(0.85, 0.5, 0.85); b.position.set(x, 0.9, z); b.castShadow = true; g.add(b);
    const many = new InstancedMesh(petal, blooms[(i + (sd > 0 ? 2 : 0)) % 4], 70), o = new Object3D();
    for (let j = 0; j < 70; j++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.52; o.position.set(x + Math.cos(a) * r, 0.9 + 0.31 * Math.sqrt(Math.max(0, 1 - (r / 0.53) ** 2)) + rnd() * 0.05, z + Math.sin(a) * r); o.scale.setScalar(0.7 + rnd() * 0.8); o.updateMatrix(); many.setMatrixAt(j, o.matrix); }
    g.add(many);
  }
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const p = new Mesh(new CylinderGeometry(0.04, 0.06, 9, 10), metal); p.position.set(sd * (11 + i * 1.5), 4.5, 7); p.castShadow = true; g.add(p); }
  return g;
}

export type City = { root: Group; plan: Plan; trees: InstancedMesh[]; dispose(): void };

export async function buildCity(small: boolean): Promise<City> {
  const [plan, ta, tan, tb, tbn] = await Promise.all([
    fetch("/campus/plan.json").then((r) => r.json() as Promise<Plan>),
    load("/campus/tree-a.webp"), load("/campus/tree-a-normal.webp", false), load("/campus/tree-b.webp"), load("/campus/tree-b-normal.webp", false),
  ]);
  const root = new Group(), rnd = seeded(42), walls: BufferGeometry[] = [], roofs: BufferGeometry[] = [], clutter: Matrix4[] = [], o = new Object3D();
  for (const [id, levels, height, ring] of plan.b) {
    const seed = ((id * 7919) % 997) / 997, storey = id === 149530194 ? 3.95 : 3.6, n = levels || 2 + Math.floor(seed * 2), h = id === ARENA ? 24 : height || n * storey + 1.1, kind = id === TWIN || id === ARENA || height > 40 ? 1 : 0.3;
    extrude(ring, 0, h, kind, seed, storey, id % 100000, walls, roofs);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let i = 0; i < Math.min(16, ((x1 - x0) * (z1 - z0)) / 90) && id !== ARENA; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (!inside(x, z, ring) || gap(x, z, ring, true) < 2) continue;
      const sy = 0.7 + rnd() * 1.1; o.position.set(x, h - 0.55 + sy / 2, z); o.rotation.y = seed; o.scale.set(0.9 + rnd() * 2.2, sy, 0.9 + rnd() * 1.6); o.updateMatrix(); clutter.push(o.matrix.clone());
    }
  }
  const wall = new Mesh(mergeGeometries(walls), facadeMaterial()), roof = new Mesh(mergeGeometries(roofs), roofMaterial());
  wall.castShadow = wall.receiveShadow = roof.castShadow = roof.receiveShadow = true;
  const units = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: "#a9aaa8", roughness: 0.7, metalness: 0.3 }), clutter.length);
  clutter.forEach((m, i) => units.setMatrixAt(i, m)); units.castShadow = units.receiveShadow = true;
  root.add(wall, roof, units, tower(94));

  const mask = drawPlan(plan, small), ground = new Mesh(new PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), groundMaterial(mask, SIZE));
  ground.receiveShadow = true;
  const around = new Mesh(new CircleGeometry(4200, 48).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: beyond(), roughness: 1 })); around.position.y = -0.35;
  root.add(ground, around);

  const spots = plan.t.slice(0, small ? 620 : plan.t.length);
  const trees = [[ta, tan, 6.19, 3.297, -0.21], [tb, tbn, 3.41, 3.271, 0]].map(([map, normals, tall, half, low], kind) => {
    const list = spots.filter((s) => s[3] === kind), { lit, shade } = treeMaterials(map as Texture, normals as Texture), g = new PlaneGeometry(1, 1), data = new Float32Array(list.length * 4);
    const mesh = new InstancedMesh(g, lit, list.length), t = tall as number, unit = 1 / t;
    list.forEach((s, i) => {
      const size = kind ? s[2] * 0.62 : s[2];
      o.position.set(s[0], -0.05, s[1]); o.rotation.set(0, 0, 0); o.scale.setScalar(size); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      data.set([rnd() * 6.28, ((low as number) + t / 2) * unit, (half as number) * 2 * unit, rnd()], i * 4);
    });
    g.setAttribute("aTree", new InstancedBufferAttribute(data, 4));
    mesh.customDepthMaterial = shade; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  });

  return {
    root, plan, trees,
    dispose() {
      root.traverse((x) => { const m = x as Mesh; m.geometry?.dispose(); for (const k of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { (k as MeshStandardMaterial).map?.dispose(); k.dispose(); } });
      for (const t of [mask, ta, tan, tb, tbn]) t.dispose();
    },
  };
}

/** The points a visitor can enter: a quiet ring that always keeps its size on the screen. */
export function markers() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const p = c.getContext("2d")!; const halo = p.createRadialGradient(64, 64, 20, 64, 64, 62); halo.addColorStop(0, "rgba(10,60,130,.42)"); halo.addColorStop(1, "rgba(10,60,130,0)");
  p.fillStyle = halo; p.fillRect(0, 0, 128, 128); p.strokeStyle = "#fff"; p.lineWidth = 7; p.beginPath(); p.arc(64, 64, 30, 0, 7); p.stroke(); p.fillStyle = "#fff"; p.beginPath(); p.arc(64, 64, 13, 0, 7); p.fill();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  return t;
}
