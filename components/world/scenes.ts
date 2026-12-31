import {
  DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3,
} from "three";
import { C, Kit, breathe, laptop, make, phone, picture, plant, type V3 } from "./kit";
import { Place, business, idea, incubation, investment, mentorship, networking, pilot, preparation, prototype, ringLight, team, technology, workspace } from "./rooms";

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
  journey, launch,
  mentorship: single(mentorship, { width: 7.7, height: 4.75 }),
  technology: single(technology, { width: 7.7, height: 4.75 }),
  business: single(business, { width: 7.5, height: 4.7 }),
  workspace: single(workspace, { width: 9.6, height: 5.1, target: [0, 0.9, -0.1] }),
  networking: single(networking, { width: 8.1, height: 4.95, target: [0, 1.05, -0.1] }),
  investment: single(preparation, { width: 8.1, height: 4.95 }),
};
export const createExhibition = exhibition;

