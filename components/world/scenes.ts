import {
  CatmullRomCurve3, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3,
} from "three";
import { C, Kit, armchair, breathe, chair, cup, desk, laptop, make, monitor, papers, phone, picture, plant, printer3d, roundTable, rug, tree, wallScreen, whiteboard, type V3 } from "./kit";
import { Place, business, idea, incubation, investment, mentorship, networking, pilot, preparation, prototype, ringLight, spark, team, technology, workspace } from "./rooms";

/**
 * Every 3D picture of the page is a Diorama: its own little scene, drawn by the one renderer of world.ts and copied into
 * the place in the page that has the same name in data-scene.
 */
export interface Diorama {
  scene: Scene;
  camera: PerspectiveCamera;
  /** `look` is the pointer, -1…1; `progress` how far the picture has travelled through the window, 0…1. */
  update(time: number, dt: number, look: Vector2, progress: number): void;
  /** Named points of the scene, used by the aircraft and by labels. */
  anchors?: Record<string, Vector3>;
  activate?(key: string | null): void;
  setStage?(position: number): void;
  show?(index: number): void;
  dispose?(): void;
}

type Frame = { target: V3; from: V3; width: number; height: number; fov?: number; light?: number; sway?: number; shade?: number };

/** Camera that always shows `width` × `height` metres around the target, whatever the shape of the picture. */
function stage({ target, from, width, height, fov = 20, light = 1, sway = 0.07, shade = 7 }: Frame) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 1, 200);
  const focus = new Vector3(...target), base = new Vector3(...from).normalize();
  const sun = new DirectionalLight("#ffeed6", 2.15 * light);
  sun.position.copy(focus).add(new Vector3(7, 12, 8));
  sun.target.position.copy(focus);
  sun.castShadow = true;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -shade;
  sun.shadow.camera.right = sun.shadow.camera.top = shade;
  sun.shadow.camera.far = 40;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.intensity = 0.85;
  const fill = new DirectionalLight("#a9cdf5", 0.42 * light);
  fill.position.copy(focus).add(new Vector3(-8, 5, 4));
  scene.add(sun, sun.target, fill, new HemisphereLight("#f3f8ff", "#b9a98f", 0.5 * light));
  const direction = new Vector3(), turn = new Vector3(0, 1, 0);
  const aim = (time: number, look: Vector2, progress = 0.5, zoom = 1) => {
    const half = Math.tan(MathUtils.degToRad(fov / 2));
    const far = Math.max(height / 2 / half, width / 2 / (half * camera.aspect)) * zoom;
    direction.copy(base).applyAxisAngle(turn, Math.sin(time * 0.16) * sway + look.x * 0.12 + (progress - 0.5) * 0.3);
    direction.y += look.y * -0.05 + (0.5 - progress) * 0.12;
    camera.position.copy(focus).addScaledVector(direction.normalize(), far);
    camera.lookAt(focus);
  };
  return { scene, camera, focus, sun, aim };
}

const single = (build: () => Place, frame: Partial<Frame> = {}) => (): Diorama => {
  const s = stage({ target: [0.05, 0.92, -0.1], from: [0.72, 0.62, 1.15], width: 8.4, height: 5.2, ...frame });
  const place = build();
  s.scene.add(place.root);
  return { scene: s.scene, camera: s.camera, update(time, _dt, look, progress) { place.update(time); s.aim(time, look, progress); } };
};

// ------------------------------------------------------------------ the innovation campus
/** The main building of the university after its photograph: stone frame, blue glass between ribs, brown portal and stairs. */
function tower(k: Kit) {
  const stone = "#d9d0c0", ribs = "#cfc6b6";
  k.box(4.6, 0.3, 3.4, [0, 0.15, 0], "#b9b2a5", { soft: 0.04 }).box(3.5, 6.6, 2.3, [0, 3.55, 0], "#2f7fc4", { soft: 0.02 });
  for (const x of [-1, 1]) k.box(0.55, 7.1, 2.6, [x * 1.72, 3.7, 0], stone, { soft: 0.03 });
  k.box(3.99, 0.5, 2.6, [0, 7.15, 0], stone, { soft: 0.03 });
  for (let i = 0; i < 6; i++) k.box(0.075, 5.6, 0.09, [-1.15 + i * 0.46, 4.05, 1.18], ribs);
  for (let r = 0; r < 11; r++) for (let i = 0; i < 7; i++) k.box(0.37, 0.4, 0.02, [-1.38 + i * 0.46, 1.62 + r * 0.5, 1.155], ["#3f94da", "#2a72b8", "#5fb0ec", "#2f7fc4", "#1f63a6"][(r * 3 + i * 5) % 5], { skin: (r * 7 + i * 3) % 11 ? "metal" : "glow" });
  k.box(2.9, 0.42, 1.1, [0, 1.42, 1.55], "#8a4f36", { soft: 0.03 }).box(1.5, 0.12, 0.03, [0, 1.42, 2.12], "#e0b458", { skin: "metal" });
  for (const x of [-1, 1]) k.box(0.32, 1.3, 1, [x * 1.28, 0.75, 1.55], "#8a4f36", { soft: 0.02 });
  k.box(2.1, 0.95, 0.04, [0, 0.75, 1.2], "#21405f", { skin: "metal" });
  for (let i = 0; i < 5; i++) k.box(2.9, 0.075, 0.24, [0, 0.33 - i * 0.075, 2.05 + i * 0.24], "#a4644a");
}

/** A roofless pavilion: floor, back wall, glass sides. The furniture inside is seen from above. */
function pavilion(k: Kit, w: number, d: number, floor: string, wall: string) {
  k.box(w, 0.2, d, [0, 0.1, 0], "#dfe5ea", { soft: 0.05 }).box(w - 0.24, 0.03, d - 0.24, [0, 0.205, 0], floor);
  k.box(w - 0.1, 1.5, 0.09, [0, 0.95, -d / 2 + 0.09], wall, { soft: 0.02 }).box(0.09, 1.5, d - 0.14, [-w / 2 + 0.09, 0.95, 0], wall, { soft: 0.02 });
  k.box(0.04, 0.85, d - 0.2, [w / 2 - 0.09, 0.62, 0], C.glass, { skin: "glass" }).box(0.05, 0.04, d - 0.2, [w / 2 - 0.09, 1.06, 0], C.white);
}

type Area = { key: string; at: V3; turn?: number; top: number; build: (k: Kit, p: Place) => void; size: [number, number] };
const up = 0.22;
const AREAS: Area[] = [
  { key: "university", at: [0, 0, -4.4], top: 7.7, size: [5, 5.4], build: (k, p) => { tower(k); const w = p.someone(0, "walk", "walk", [0, 0, 3.6], 0); p.moving(new Group(), (t) => { const u = (t * 0.07) % 1; w.group.position.z = 3.4 + (u < 0.5 ? u : 1 - u) * 3; w.group.rotation.y = u < 0.5 ? 0 : Math.PI; }); } },
  { key: "students", at: [-1.1, 0, 3.7], top: 2, size: [5.2, 3.4], build: (k, p) => {
    k.box(5, 0.1, 3.2, [0, 0.05, 0], "#cbb48f", { soft: 0.05 });
    for (const x of [-1.25, 1.2]) { roundTable(k, [x, 0.1, 0.1], 0.62, 0.74, C.oak); laptop(k, x < 0 ? "design" : "code", [x, 0.85, 0.2], 0.2); cup(k, [x + 0.3, 0.85, -0.1], C.orange); }
    p.seated(k, 2, "type", [-1.25, 0.1, 1], Math.PI, C.emerald); p.seated(k, 1, "talk", [-2.15, 0.1, 0], Math.PI / 2, C.emerald); p.seated(k, 5, "listen", [-0.4, 0.1, -0.2], -Math.PI / 2 - 0.2, C.emerald);
    p.seated(k, 7, "type", [1.2, 0.1, 1], Math.PI, C.amber); p.someone(3, "stand", "talk", [2.05, 0.1, -0.35], -1.9); p.someone(0, "stand", "hold", [0.75, 0.1, -0.75], 0.5);
    k.tube(1.15, 0.05, 0.4, [-1.25, 2.35, 0.1], "#e9b24c", { sides: 8 }).tube(0.03, 0.03, 2.3, [-1.25, 1.2, 0.1], C.white);
  } },
  { key: "research", at: [-7, 0, -3.3], top: 2.2, size: [4.4, 3.6], build: (k, p) => {
    pavilion(k, 4.4, 3.6, "#d8dfe6", "#d5e4f1");
    desk(k, [0, up, -1.05], 0, 3.2, 0.7, C.white); monitor(k, "chart", [-1, up + 0.76, -1.15]);
    for (let i = 0; i < 5; i++) k.tube(0.05, 0.07, 0.2, [-0.2 + i * 0.22, up + 0.86, -1.05], [C.emerald, C.amber, C.violet, C.sky, C.red][i], { skin: "glass" }).tube(0.045, 0.065, 0.1, [-0.2 + i * 0.22, up + 0.81, -1.05], [C.emerald, C.amber, C.violet, C.sky, C.red][i]);
    k.tube(0.07, 0.1, 0.05, [1.3, up + 0.79, -1], C.dark).tube(0.03, 0.03, 0.3, [1.3, up + 0.95, -1.05], C.silver, { skin: "metal" }).tube(0.04, 0.05, 0.25, [1.3, up + 1.05, -0.97], C.dark, { turn: [0.5, 0, 0] });
    p.someone(6, "stand", "write", [0.35, up, -0.25], Math.PI); desk(k, [0.4, up, 0.9], 0, 2, 0.8, C.white); printer3d(k, [0.95, up + 0.76, 0.85]); p.someone(5, "stand", "hold", [-1, up, 0.75], Math.PI / 2); plant(k, [-1.75, up, 1.3], 0.9);
  } },
  { key: "programs", at: [7, 0, -3.3], top: 2.2, size: [4.8, 3.6], build: (k, p) => {
    pavilion(k, 4.8, 3.6, "#d9bd92", "#dbe7da");
    for (const x of [-1.05, 1.05]) { desk(k, [x, up, -0.15], 0, 1.7, 0.95, C.oakLight); p.seated(k, x < 0 ? 2 : 3, "type", [x, up, -0.95], 0, C.amber); laptop(k, "code", [x, up + 0.76, -0.35], Math.PI); p.seated(k, x < 0 ? 7 : 4, "type", [x + 0.25, up, 0.65], Math.PI, C.blue); monitor(k, x < 0 ? "design" : "app", [x + 0.25, up + 0.76, 0.05]); }
    plant(k, [2, up, -1.35], 1.1); plant(k, [-2, up, 1.35], 0.8, C.terracotta);
  } },
  { key: "mentors", at: [7.3, 0, 1.4], top: 2.1, size: [4.2, 3.4], build: (k, p) => {
    pavilion(k, 4.2, 3.4, "#c99f6f", "#ecdcc6"); rug(k, [0.1, up, 0.2], 2.6, 1.8, "#3f6f9f");
    armchair(k, [-0.95, up, 0.1], Math.PI / 2, "#d08a4a"); p.someone(4, "sit", "talk", [-0.92, up + 0.02, 0.1], Math.PI / 2); armchair(k, [1.1, up, 0.1], -Math.PI / 2, "#4f8f74"); p.someone(1, "sit", "write", [1.07, up + 0.02, 0.1], -Math.PI / 2);
    roundTable(k, [0.08, up, 0.25], 0.42, 0.45, C.walnut); papers(k, [0.05, up + 0.475, 0.2], 0.4, 2); whiteboard(k, [0.2, up + 1.05, -1.5], 0, 1.5, 0.8); plant(k, [1.6, up, -1.2], 0.95);
  } },
  { key: "competitions", at: [3.9, 0, 5.1], top: 2.6, size: [4.8, 3.4], build: (k, p) => {
    k.box(4.8, 0.2, 3.4, [0, 0.1, 0], "#dfe5ea", { soft: 0.05 }).box(3.1, 0.25, 1.1, [0, 0.3, -1], C.walnut, { soft: 0.03 });
    k.box(0.08, 2.1, 0.08, [-1.2, 1.35, -1.45], C.dark).box(0.08, 2.1, 0.08, [1.2, 1.35, -1.45], C.dark); wallScreen(k, "deck", [0, 1.6, -1.42], 0, 2.2, 1.2);
    p.someone(3, "stand", "point", [-0.85, 0.42, -0.8], 0.3);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const at: V3 = [-1.2 + i * 0.8 + r * 0.12, 0.2, 0.45 + r * 0.8]; if ((r + i) % 3) p.seated(k, (r * 3 + i * 2 + 1) % 8, r ? "clap" : "listen", at, Math.PI, C.blue); else chair(k, at, Math.PI, C.blue); }
  } },
  { key: "partners", at: [-7.3, 0, 1.4], top: 2.2, size: [4.2, 3.4], build: (k, p) => {
    pavilion(k, 4.2, 3.4, "#c3cbd4", "#e3dccd");
    k.box(1.9, 0.8, 0.7, [0.1, up + 0.4, -0.2], "#5d6c7c", { soft: 0.02 }).box(2.05, 0.07, 0.85, [0.1, up + 0.83, -0.2], C.oak, { soft: 0.02 }); phone(k, "app", [0.5, up + 0.86, -0.25], 0.2, 0.7); printer3d(k, [-0.5, up + 0.86, -0.25]);
    p.someone(7, "stand", "point", [1.45, up, 0], -Math.PI / 2); p.someone(2, "stand", "hold", [-1.25, up, 0.35], Math.PI / 2 - 0.3); p.someone(0, "stand", "talk", [0.3, up, 1], Math.PI - 0.2); k.box(1.6, 0.05, 0.25, [0.2, up + 1.15, -1.48], C.oak); for (let i = 0; i < 4; i++) k.box(0.2, 0.22, 0.18, [-0.35 + i * 0.36, up + 1.28, -1.48], [C.orange, C.sky, C.emerald, C.violet][i], { soft: 0.02 });
  } },
  { key: "investors", at: [-6.1, 0, 5.4], top: 2.2, size: [4.6, 3.2], build: (k, p) => {
    pavilion(k, 4.6, 3.2, "#9c7650", "#cfdeee"); wallScreen(k, "chart", [0.3, up + 1, -1.44], 0, 1.7, 0.85); desk(k, [0.2, up, 0.05], 0, 2.7, 0.95, C.walnut);
    p.someone(5, "stand", "point", [-1.35, up, -0.85], 0.4); [[6, "listen"], [4, "write"], [3, "hold"]].forEach(([l, a], i) => p.seated(k, l as number, a as "listen", [-0.6 + i * 0.8, up, 0.9], Math.PI, C.dark)); papers(k, [0.1, up + 0.76, 0.2], 3, 3); laptop(k, "deck", [0.9, up + 0.76, 0.1], 0);
  } },
];

const PATHS: V3[][] = [
  [[0, 0, -1.2], [-0.4, 0, 0.8], [-1, 0, 2.2]], [[0, 0, 0.2], [-3, 0, -0.4], [-6.6, 0, -1.2]], [[0, 0, 0.2], [3, 0, -0.4], [6.6, 0, -1.2]], [[1, 0, 0.6], [3.4, 0, 1.5], [5.2, 0, 1.4]],
  [[0, 0, 0.6], [2.4, 0, 1.6], [3.7, 0, 3.4]], [[-1, 0, 0.6], [-3.4, 0, 1.5], [-5.2, 0, 1.4]], [[-0.8, 0, 0.8], [-3.6, 0, 2.6], [-5.8, 0, 3.8]],
];

async function campus(): Promise<Diorama> {
  const s = stage({ target: [0, 1.75, 0.35], from: [0.12, 0.66, 1], width: 25.4, height: 15.2, fov: 18, sway: 0.09, shade: 14, light: 1.02 });
  s.sun.position.set(12, 21, 14);
  s.sun.shadow.camera.far = 60;
  const ground = new Kit();
  ground.box(21, 0.5, 16.4, [0, -0.29, 0.6], "#b7a88f", { soft: 0.22 }).box(20.6, 0.16, 16, [0, -0.06, 0.6], C.grass, { soft: 0.07 });
  ground.box(6.4, 0.03, 4.6, [0, 0.03, -0.2], "#e3dccf");
  const curves = PATHS.map((points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p))));
  for (const curve of curves) for (let i = 0, n = Math.round(curve.getLength() / 0.42); i <= n; i++) { const p = curve.getPointAt(i / n), q = curve.getTangentAt(i / n); ground.box(1.05, 0.035, 0.38, [p.x, 0.035, p.z], i % 2 ? "#e9e2d5" : "#ddd5c6", { turn: [0, Math.atan2(q.x, q.z), 0] }); }
  const trees: [number, number, number, boolean?][] = [[-3.3, -5.6, 1.15], [3.3, -5.6, 1.15], [-3.6, -3.2, 0.85, true], [3.7, -3.1, 0.85, true], [-9.6, -6, 1], [9.7, -6.1, 1], [-9.6, 3.8, 0.9], [9.6, 4, 1], [8, 6.6, 0.85, true], [-2.9, 6.9, 0.8], [1.1, 7.4, 0.8, true], [-9.5, 7.3, 0.8, true], [-4.4, -0.9, 0.62], [4.7, -1, 0.62], [6.7, 7.6, 0.7]];
  for (const [x, z, size, tall] of trees) tree(ground, [x, 0, z], size, tall);
  for (const [x, z] of [[-1.9, 0.9], [1.9, 0.9]]) ground.box(1.2, 0.07, 0.36, [x, 0.4, z], C.oak).box(0.08, 0.38, 0.32, [x - 0.45, 0.2, z], C.steel).box(0.08, 0.38, 0.32, [x + 0.45, 0.2, z], C.steel);
  for (const [x, z] of [[-2.6, -1.2], [2.6, -1.2], [-2.6, 1.9], [4.7, 2.6]]) ground.tube(0.03, 0.04, 1.7, [x, 0.85, z], C.dark, { sides: 8 }).ball(0.11, [x, 1.75, z], "#fff3d6", { skin: "glow" });
  await breathe();
  s.scene.add(ground.build());

  const anchors: Record<string, Vector3> = {};
  const areas: { key: string; place: Place; glow: Mesh<PlaneGeometry, MeshBasicMaterial>; on: number }[] = [];
  for (const a of AREAS) {
    await breathe();
    const place = new Place((k, p) => a.build(k, p));
    const glow = new Mesh(new PlaneGeometry(a.size[0] + 0.7, a.size[1] + 0.7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#2589ff", transparent: true, opacity: 0 }));
    glow.position.set(a.at[0], 0.055, a.at[2] + (a.key === "university" ? 0.6 : 0));
    place.root.position.set(...a.at);
    s.scene.add(place.root, glow);
    anchors[a.key] = new Vector3(a.at[0], a.top, a.at[2]);
    areas.push({ key: a.key, place, glow, on: 0 });
  }
  const lights = curves.map((curve, i) => { const dot = spark(i % 2 ? "#2589ff" : "#ffb84d", 0.1); s.scene.add(dot); return { curve, dot, shift: i * 0.37 }; });
  let active: string | null = null;
  return {
    scene: s.scene, camera: s.camera, anchors,
    activate(key) { active = key; },
    update(time, dt, look, progress) {
      for (const a of areas) {
        a.on += ((a.key === active ? 1 : 0) - a.on) * Math.min(1, dt * 5);
        a.place.root.position.y = a.on * 0.34;
        a.glow.material.opacity = a.on * 0.5;
        a.place.update(time);
      }
      for (const { curve, dot, shift } of lights) { const u = (time * 0.11 + shift) % 2; curve.getPointAt(u > 1 ? 2 - u : u, dot.position); dot.position.y = 0.17; }
      s.aim(time, look, progress);
    },
  };
}

// ------------------------------------------------------------------ the journey: six rooms on one line, one camera
export const STEP = 9.4;
async function journey(): Promise<Diorama> {
  const s = stage({ target: [0, 1, 0], from: [0.66, 0.6, 1.2], width: 9, height: 5.95, light: 1.06, sway: 0.05 });
  const places: Place[] = [];
  for (const build of [idea, team, prototype, incubation, pilot, investment]) {
    await breathe();
    const p = build();
    p.root.position.x = places.length * STEP;
    s.scene.add(p.root);
    places.push(p);
  }
  const bridge = new Kit();
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) bridge.box(0.4, 0.07, 1, [i * STEP + 3.75 + j * 0.5, -0.1, 0.9], j % 2 ? "#c9d9ea" : "#dbe7f3", { soft: 0.03 });
  s.scene.add(bridge.build());
  const anchors = Object.fromEntries(places.map((_, i) => [String(i), new Vector3(i * STEP, 2.4, 0)]));
  const home = s.focus.clone(), sun = s.sun.position.clone();
  let wanted = 0, at = 0;
  return {
    scene: s.scene, camera: s.camera, anchors,
    setStage(position) { wanted = position; },
    update(time, dt, look) {
      at += (wanted - at) * Math.min(1, dt * 6);
      const from = Math.floor(at), part = at - from;
      const x = (from + MathUtils.smootherstep(part, 0.12, 0.88)) * STEP;
      s.focus.set(home.x + x, home.y, home.z);
      s.sun.position.set(sun.x + x, sun.y, sun.z);
      s.sun.target.position.copy(s.focus);
      places.forEach((p, i) => { p.root.visible = Math.abs(i - x / STEP) < 1.25; if (p.root.visible) p.update(time); });
      s.aim(time, look, 0.5 + Math.sin(part * Math.PI) * 0.35, 1 + Math.sin(part * Math.PI) * 0.16);
    },
  };
}

// ------------------------------------------------------------------ startups
/** Nothing is published yet: an empty stage with devices that wait for their first product, and a pad for the aircraft. */
function launch(): Diorama {
  const s = stage({ target: [0, 1.25, 0], from: [0.15, 0.42, 1], width: 9.4, height: 5.3, sway: 0.12 });
  const k = new Kit();
  k.tube(4.5, 4.6, 0.22, [0, -0.11, 0], "#dbe5ee", { sides: 72 }).tube(3.9, 4, 0.16, [0, 0.08, 0], "#f3f6f9", { sides: 72 });
  k.tube(1.3, 1.45, 0.24, [0, 0.28, 0.2], "#2d3b4b", { sides: 48 }).tube(1.18, 1.18, 0.02, [0, 0.41, 0.2], "#e9eef3", { sides: 48 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.box(0.3, 0.012, 0.09, [Math.sin(a) * 1.02, 0.425, 0.2 + Math.cos(a) * 1.02], i % 2 ? C.blue : C.amber, { turn: [0, a, 0] }); }
  // gantry
  k.box(0.09, 3.5, 0.09, [-1.75, 1.9, -0.6], C.orange).box(0.09, 3.5, 0.09, [-1.25, 1.9, -0.6], C.orange).box(0.09, 3.5, 0.09, [-1.5, 1.9, -1], C.orange);
  for (let i = 0; i < 6; i++) k.box(0.55, 0.05, 0.05, [-1.5, 0.55 + i * 0.6, -0.6], C.orange, { turn: [0, 0, i % 2 ? 0.7 : -0.7] }).box(0.5, 0.05, 0.05, [-1.5, 0.35 + i * 0.6, -0.6], C.orange);
  k.box(0.75, 0.07, 0.16, [-0.95, 2.6, -0.45], C.steel, { skin: "metal" });
  // empty exhibits
  const stand = (x: number, z: number, h: number, w = 1) => k.box(w, h, 0.8, [x, h / 2 + 0.16, z], C.white, { soft: 0.03 }).box(w + 0.06, 0.05, 0.86, [x, h + 0.17, z], C.oakLight, { soft: 0.015 });
  stand(2.35, -0.35, 0.75, 1.5); laptop(k, "wait", [2.35, 0.94, -0.2], -0.35, 2.9);
  stand(2.7, 1.55, 0.45); phone(k, "wait", [2.7, 0.65, 1.55], -0.35, 1.25);
  stand(-2.85, 0.95, 0.5, 1.2); laptop(k, "wait", [-2.85, 0.69, 1.05], 0.4, 2.1);
  k.box(1.3, 0.05, 0.05, [3.2, 3, -1.5], C.dark).box(0.05, 3, 0.05, [3.75, 1.6, -1.5], C.dark).box(0.05, 3, 0.05, [2.65, 1.6, -1.5], C.dark); picture(k, 1.05, 1.5, "wait", [3.2, 2.15, -1.47]);
  plant(k, [-3.55, 0.16, -0.7], 1.15); plant(k, [1.35, 0.16, -1.9], 1);
  s.scene.add(k.build());
  const p = new Place((_, q) => { q.someone(0, "stand", "point", [-2.1, 0.16, 1.75], 1.9); q.someone(1, "stand", "hold", [1.35, 0.16, 2.05], -2.3); q.someone(5, "stand", "listen", [-1.4, 0.16, 2.4], 2.2); });
  s.scene.add(p.root);
  const rings = [0, 1, 2].map(() => { const r = ringLight(1.25, "#2589ff"); r.rotation.x = Math.PI / 2; s.scene.add(r); return r; });
  return {
    scene: s.scene, camera: s.camera, anchors: { pad: new Vector3(0, 1.55, 0.2) },
    update(time, _dt, look, progress) {
      p.update(time);
      rings.forEach((r, i) => { const u = (time * 0.24 + i / 3) % 1; r.position.set(0, 0.45 + u * 2.3, 0.2); r.scale.setScalar(1 - u * 0.35); r.material.opacity = Math.sin(u * Math.PI) * 0.55; });
      s.aim(time, look, progress);
    },
  };
}

/** Real startups on a turning floor: each has its own stand with a laptop and a phone that show its own pictures. */
export type Exhibit = { screen: string | null; logo: string | null; name: string };
async function read(loader: TextureLoader, src: string) {
  const texture = await loader.loadAsync(src);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
/** The startup's logo and name on a plain ground, when it has no picture of its own. */
async function card(e: Exhibit, w: number, h: number): Promise<Texture> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, w, h);
  let image: HTMLImageElement | null = null;
  if (e.logo) { image = new Image(); image.src = e.logo; await image.decode().catch(() => { image = null; }); }
  if (image) { const f = Math.min((w * 0.6) / image.naturalWidth, (h * 0.5) / image.naturalHeight); c.drawImage(image, (w - image.naturalWidth * f) / 2, h * 0.42 - (image.naturalHeight * f) / 2, image.naturalWidth * f, image.naturalHeight * f); }
  c.fillStyle = "#062451";
  c.textAlign = "center";
  let size = w * 0.1;
  do { c.font = `700 ${size}px ${getComputedStyle(document.body).fontFamily}`; size *= 0.9; } while (c.measureText(e.name).width > w * 0.84 && size > 12);
  c.fillText(e.name, w / 2, image ? h * 0.84 : h * 0.54);
  const texture = new Texture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function exhibition(items: Exhibit[]): Diorama {
  const s = stage({ target: [0, 1.22, 2.9], from: [0, 0.3, 1], width: 5, height: 3.35, sway: 0.1, shade: 6 });
  const R = 3.4, n = Math.max(items.length, 3);
  const floor = make((k) => {
    k.tube(5, 5.1, 0.2, [0, -0.1, 0], "#dfe7ee", { sides: 80 }).tube(1.25, 1.25, 2.6, [0, 1.3, 0], "#e8eef4", { sides: 48 });
    for (let i = 0; i < n; i++) k.at([0, 0, 0], ((i + 0.5) / n) * Math.PI * 2, () => { k.box(0.06, 1.9, 2.1, [0, 0.95, 2.4], "#d3dfea", { soft: 0.02 }); plant(k, [0.3, 0, 3.75], 0.75, C.white); });
  });
  const wheel = new Group();
  wheel.add(floor);
  s.scene.add(wheel);
  const loader = new TextureLoader(), made: Texture[] = [];
  let gone = false;
  items.forEach((item, i) => {
    const arm = new Group(), devices = new Group();
    arm.rotation.y = (i / n) * Math.PI * 2;
    arm.add(make((k) => k.box(2, 0.7, 1, [0, 0.35, R], C.white, { soft: 0.04 }).box(2.08, 0.06, 1.08, [0, 0.72, R], C.oakLight, { soft: 0.02 })));
    devices.position.set(0, 0.75, R);
    const shell = make((k) => { laptop(k, "wait", [-0.22, 0, 0.05], 0.12, 3.3); phone(k, "wait", [0.72, 0, 0.25], -0.3, 0.98, -0.12); });
    devices.add(shell);
    arm.add(devices);
    wheel.add(arm);
    const wide = new Mesh(new PlaneGeometry(0.33 * 3.3, 0.21 * 3.3), new MeshBasicMaterial({ color: "#ffffff" }));
    const q = new Group(); q.position.set(-0.22, 0, 0.05); q.rotation.y = 0.12; wide.position.set(0, 0.13 * 3.3, -0.146 * 3.3 + 0.03); wide.rotation.x = -0.24; q.add(wide);
    const tall = new Mesh(new PlaneGeometry(0.32 * 0.98, 0.68 * 0.98), new MeshBasicMaterial({ color: "#ffffff" }));
    const r = new Group(); r.position.set(0.72, 0, 0.25); r.rotation.y = -0.3; tall.position.set(0, 0.37 * 0.98, 0.024 * 0.98 + 0.012); tall.rotation.x = -0.12; r.add(tall);
    devices.add(q, r);
    const put = async (mesh: typeof wide, w: number, h: number, picture: string | null) => {
      const texture = await (picture ? read(loader, picture).catch(() => card(item, w, h)) : card(item, w, h));
      if (gone) return texture.dispose();
      const image = texture.image as { width: number; height: number }, shape = image.width / image.height / (w / h); // like object-fit: cover
      if (shape > 1) { texture.repeat.x = 1 / shape; texture.offset.x = (1 - 1 / shape) / 2; } else { texture.repeat.y = shape; texture.offset.y = 1 - shape; }
      made.push(texture);
      mesh.material.map = texture;
      mesh.material.needsUpdate = true;
    };
    void put(wide, 660, 420, item.screen);
    void put(tall, 320, 680, null);
  });
  let wanted = 0, turn = 0;
  return {
    scene: s.scene, camera: s.camera, anchors: { front: new Vector3(0, 2.2, R) },
    show(index) { const full = Math.PI * 2, to = (-index / n) * full; wanted = to + Math.round((turn - to) / full) * full; },
    update(time, dt, look, progress) {
      turn += (wanted - turn) * Math.min(1, dt * 3.2);
      wheel.rotation.y = turn;
      wheel.children.slice(1).forEach((arm, i) => { const d = arm.children[1]; d.rotation.y = Math.sin(time * 0.5 + i) * 0.13; });
      s.aim(time, look, progress, 1 + Math.min(0.12, Math.abs(wanted - turn) * 0.12));
    },
    dispose() { gone = true; made.forEach((t) => t.dispose()); },
  };
}

export const SCENES: Record<string, () => Diorama | Promise<Diorama>> = {
  campus, journey, launch,
  mentorship: single(mentorship, { width: 7.7, height: 4.75 }),
  technology: single(technology, { width: 7.7, height: 4.75 }),
  business: single(business, { width: 7.5, height: 4.7 }),
  workspace: single(workspace, { width: 9.6, height: 5.1, target: [0, 0.9, -0.1] }),
  networking: single(networking, { width: 8.1, height: 4.95, target: [0, 1.05, -0.1] }),
  investment: single(preparation, { width: 8.1, height: 4.95 }),
};
export const createExhibition = exhibition;

