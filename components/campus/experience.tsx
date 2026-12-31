"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CameraControls } from "@react-three/drei/core/CameraControls";
import {
  ACESFilmicToneMapping, BackSide, Box3, CubeCamera, DirectionalLight, EquirectangularReflectionMapping, FogExp2, Group, HalfFloatType, MathUtils, Matrix4, Mesh, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, Ray, Raycaster,
  Scene, ShaderMaterial, SphereGeometry, SpotLight, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLCubeRenderTarget, type MeshStandardMaterial, type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { craftSpot } from "@/components/world/craft-spot";
import { buildCity, markers, type City } from "./city";
import { Finish } from "./finish";
import { Kit } from "./furniture";
import { cast, type Person, type Role } from "./people";
import { INTERIORS } from "./rooms";
import { SUN, shell } from "./shell";
import { ZONES, facing, place, type V3, type Zone, type ZoneKey } from "./zones";

export type Mode = { zone: ZoneKey | null; tour: boolean };
export type Remote = { hover(zone: ZoneKey | null): void; enter(zone: ZoneKey): void; leave(): void; turn(x: number, y: number): void; zoom(by: number): void };
type Props = { small: boolean; still: boolean; running: boolean; onReady: () => void; onWeak: () => void; onMode: (m: Mode) => void; remote: (r: Remote) => void };
type Room = { root: Group; people: Person[]; kit: Kit; env: WebGLRenderTarget | null };

const SKY_TURN = -3.196;
const OVERVIEW: { eye: V3; look: V3 } = { eye: [16, 88, -398], look: [-28, 13, -160] };

/** The sky of the photograph, turned so that its sun is where our light comes from. */
const skyMaterial = (map: Texture) => new ShaderMaterial({
  side: BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { uMap: { value: map }, uSun: { value: SUN } },
  vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",
  fragmentShader: /* glsl */ `uniform sampler2D uMap; uniform vec3 uSun; varying vec3 vDir;
    void main() { vec3 d = normalize(vDir); float a = atan(d.z, d.x) - (${SKY_TURN.toFixed(3)}); vec2 uv = vec2(fract(a / 6.2831853 + 0.5), 1.0 - (acos(clamp(d.y, -1.0, 1.0)) / 3.14159265) / 0.5156);
      vec3 c = textureLod(uMap, vec2(uv.x, clamp(uv.y, 0.002, 0.998)), 0.0).rgb; c = pow(c, vec3(1.12)) * vec3(1.75, 1.95, 2.2); c = mix(vec3(0.395, 0.546, 0.730), c, smoothstep(-0.02, 0.2, d.y)); c += vec3(1.0, 0.86, 0.65) * pow(max(dot(d, uSun), 0.0), 700.0) * 5.0; gl_FragColor = vec4(c, 1.0); }`,
});

function outdoors(): Role[] {
  const zone = ZONES[0], at = (x: number, z: number) => { const p = place(zone, [x, 0, z]); return [p[0], p[2]] as [number, number]; };
  const way = (...points: [number, number][]) => points.map(([x, z]) => at(x, z));
  const spot = (x: number, z: number) => { const p = at(x, z); return [p[0], 0.02, p[1]] as V3; };
  const flat: V3 = [0, 0.02, 0], turn = 180 + 2;
  return [
    { who: "male-adult-07", does: "walk", at: flat, turn: 0, way: way([-4, 40], [-3.4, 24], [-2.4, 12], [-2.4, 12.1]).slice(0, 3), start: 0.2 },
    { who: "female-adult-02", does: "walk", at: flat, turn: 0, way: way([3.4, 11], [4.6, 22], [5, 40]), start: 0.15 },
    { who: "business-female-04", does: "walk", at: flat, turn: 0, way: way([1.2, 42], [1, 26], [0.4, 12]), start: 0.55 },
    { who: "male-adult-02", does: "walk", at: flat, turn: 0, way: way([-6.4, 11.5], [-6.2, 25], [-6.8, 40]), start: 0.4 },
    { who: "business-male-06", does: "walk", at: flat, turn: 0, way: way([-14, 32], [0, 31], [15, 33]), start: 0.3 },
    { who: "male-adult-08", does: "talk", at: spot(4.4, 15.4), turn: turn + 62, talks: true, sees: [0, 1.6, 0] },
    { who: "female-adult-14", does: "listen", at: spot(5.7, 14.5), turn: turn - 78, sees: [0, 1.6, 0] },
    { who: "business-male-02", does: "listen", at: spot(5.9, 16.3), turn: turn - 125, sees: [0, 1.6, 0] },
    { who: "business-female-01", does: "talk", at: spot(-4.4, 17), turn: turn + 40, talks: true, sees: [0, 1.6, 0] },
    { who: "business-male-04", does: "listen", at: spot(-3.3, 18.1), turn: turn - 140, sees: [0, 1.6, 0] },
    { who: "female-adult-02", does: "walk", at: flat, turn: 0, way: [[-34, -105], [-37, -70], [-39, -20], [-37, 2]], start: 0.3 },
    { who: "male-adult-07", does: "walk", at: flat, turn: 0, way: [[-36, 0], [-38, -40], [-35, -104]], start: 0.7 },
  ].map((r) => ({ ...r, sees: undefined })) as Role[];
}

/** Everything that is not React: the scene, what is open, who moves. */
class Campus {
  readonly scene = new Scene();
  readonly view = new PerspectiveCamera(36, 1, 0.3, 6000);
  readonly finish: Finish;
  private city: City | null = null;
  private readonly rooms = new Map<ZoneKey, Promise<Room>>();
  private readonly ready = new Map<ZoneKey, Room>();
  /** Rooms that are being furnished: the frames of that time say nothing about the device. */
  busy = 0;
  private beat = 0;
  private people: Person[] = [];
  private readonly sun = new DirectionalLight("#ffe6c4", 5.2);
  private readonly lamp = new SpotLight("#ffffff", 0, 0, 1.25, 1, 1.6);
  private readonly fill = [new PointLight("#ffffff", 0, 14, 1.7), new PointLight("#dbe9ff", 0, 13, 1.7)];
  private readonly rings: Sprite[] = [];
  private env: WebGLRenderTarget | null = null;
  private pmrem: PMREMGenerator | null = null;
  private sunAt = "";
  private readonly grips = ZONES.map((z) => ({ zone: z, to: new Matrix4().makeRotationY(facing(z.out)).setPosition(...z.at).invert(), box: new Box3(new Vector3(...z.grip.at).sub(new Vector3(...z.grip.half)), new Vector3(...z.grip.at).add(new Vector3(...z.grip.half))) }));
  private readonly caster = new Raycaster();
  open = 0;
  shown: Zone | null = null;
  time = 0;
  gone = false;
  constructor(readonly small: boolean, readonly still: boolean) {
    this.finish = new Finish(2);
    this.scene.fog = new FogExp2("#a9c3de", 0.00088);
    const { sun, lamp } = this;
    sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.autoUpdate = false;
    lamp.castShadow = true; lamp.shadow.mapSize.setScalar(small ? 1024 : 2048); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.015; lamp.shadow.radius = 5; lamp.shadow.autoUpdate = false; lamp.shadow.camera.near = 0.2;
    this.scene.add(sun, sun.target, lamp, lamp.target, ...this.fill);
  }

  async load(renderer: WebGLRenderer) {
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
    renderer.autoClear = false;
    const [hdr, sky, city] = await Promise.all([new HDRLoader().loadAsync("/campus/sky.hdr"), new TextureLoader().loadAsync("/campus/sky.webp"), buildCity(this.small)]);
    if (this.gone) return city.dispose();
    this.city = city;
    this.pmrem = new PMREMGenerator(renderer);
    hdr.mapping = EquirectangularReflectionMapping;
    this.env = this.pmrem.fromEquirectangular(hdr); hdr.dispose();
    this.scene.environment = this.env.texture; this.scene.environmentRotation.y = -SKY_TURN; this.scene.environmentIntensity = 1;
    sky.colorSpace = SRGBColorSpace; sky.generateMipmaps = false; sky.minFilter = sky.magFilter;
    const dome = new Mesh(new SphereGeometry(1, 48, 32), skyMaterial(sky)); dome.frustumCulled = false; dome.renderOrder = 5; dome.name = "sky";
    this.scene.add(dome, city.root);
    const ring = markers();
    for (const z of ZONES) {
      const s = new Sprite(new SpriteMaterial({ map: ring, sizeAttenuation: false, depthTest: false, transparent: true, fog: false, toneMapped: false }));
      s.position.set(...place(z, [0, z.room ? z.room[1] / 2 : 11, z.room ? 1 : 6])); s.renderOrder = 9; s.userData.key = z.key; this.rings.push(s); this.scene.add(s);
    }
    this.light("all");
    await renderer.compileAsync(this.scene, this.view).catch(() => undefined);
    void cast(outdoors()).then((list) => { if (this.gone) return; this.people = list; for (const p of list) this.scene.add(p.root); this.tick(0.001, true); this.sun.shadow.needsUpdate = true; }).catch(() => undefined);
  }

  /** The sun draws one shadow map: of the whole campus, or of the square when somebody stands there. */
  private light(where: "all" | "square") {
    if (this.sunAt === where) return;
    this.sunAt = where;
    const { sun } = this, c = sun.shadow.camera, half = where === "all" ? 285 : 40;
    sun.target.position.set(...(where === "all" ? [-20, 0, -60] as V3 : [-30, 0, -252] as V3)); sun.position.copy(sun.target.position).addScaledVector(SUN, 520);
    c.left = c.bottom = -half; c.right = c.top = half; c.near = 60; c.far = 1050; c.updateProjectionMatrix();
    sun.shadow.normalBias = where === "all" ? 0.28 : 0.04; sun.target.updateMatrixWorld(); sun.shadow.needsUpdate = true;
  }

  /** Once somebody points at the campus the furniture is fetched quietly, one file after the other, so that the rooms open without a wait. */
  async fetchAhead(signal: AbortSignal) {
    for (const file of FURNITURE) { if (signal.aborted) return; await fetch(`/campus/${file}.glb`, { priority: "low", signal }).then((f) => f.arrayBuffer()).catch(() => undefined); }
  }
  isReady(zone: Zone) { return !zone.room || this.ready.has(zone.key); }
  prepare(zone: Zone, renderer: WebGLRenderer, done?: () => void) {
    if (!zone.room) return;
    let room = this.rooms.get(zone.key);
    if (!room) this.rooms.set(zone.key, (room = this.furnish(zone, renderer).catch((e) => { this.rooms.delete(zone.key); throw e; })));
    room.then(done, () => undefined);
  }
  private async furnish(zone: Zone, renderer: WebGLRenderer): Promise<Room> {
    const inner = INTERIORS[zone.key as keyof typeof INTERIORS], kit = new Kit(...zone.room!), root = new Group();
    this.busy++;
    try { inner.build(kit); return await this.move(zone, renderer, kit, root); } finally { this.busy--; }
  }
  private async move(zone: Zone, renderer: WebGLRenderer, kit: Kit, root: Group): Promise<Room> {
    root.position.set(...zone.at); root.rotation.y = facing(zone.out);
    const [people] = await Promise.all([cast(kit.roles), kit.finish()]);
    root.add(kit.root); for (const p of people) root.add(p.root);
    root.visible = false; this.scene.add(root); root.updateMatrixWorld(true);
    const room: Room = { root, people, kit, env: null };
    if (this.gone) return room;
    for (const p of people) p.update(0.001, this.time);
    // Compile while the camera is still on its way
    const before = this.shown; root.visible = true; await renderer.compileAsync(root, this.view, this.scene).catch(() => undefined); root.visible = this.shown === zone && before === zone;
    this.ready.set(zone.key, room);
    return room;
  }

  /** Lamps, reflections and the opening belong to one room at a time. */
  private show(zone: Zone | null, renderer: WebGLRenderer) {
    if (this.shown === zone) return;
    if (this.shown) { const old = this.ready.get(this.shown.key); if (old) old.root.visible = false; }
    this.shown = zone;
    const room = zone && this.ready.get(zone.key), { lamp, fill } = this;
    if (!zone?.room || !room) { lamp.intensity = 0; for (const f of fill) f.intensity = 0; return; }
    const [w, h, d] = zone.room, inner = INTERIORS[zone.key as keyof typeof INTERIORS];
    room.root.visible = true;
    lamp.color.set(inner.tone); lamp.intensity = 36 * inner.power * (h / 3.3) ** 1.5; lamp.angle = Math.min(1.35, Math.atan((Math.hypot(w, d) * 0.62) / h));
    lamp.position.set(...place(zone, [0.4, h - 0.08, -d * 0.46])); lamp.target.position.set(...place(zone, [0, 0, -d * 0.52])); lamp.target.updateMatrixWorld(); lamp.shadow.camera.far = h * 5;
    fill[0].color.set(inner.tone); fill[0].intensity = 5 * inner.power * (h / 3.3); fill[0].position.set(...place(zone, [-w * 0.28, h - 0.7, -d * 0.72]));
    fill[1].intensity = 8 * inner.power; fill[1].position.set(...place(zone, [w * 0.2, h * 0.75, 0.6]));
    fill[0].distance = fill[1].distance = Math.max(12, d * 1.6);
    shell.uCut.value.copy(room.root.matrixWorld).invert(); shell.uCutSize.value.set(w, h, d);
    lamp.shadow.needsUpdate = true;
    if (!room.env && this.pmrem) {
      // What the walls throw back: the room photographed from its middle, used as the light of the room
      const cube = new WebGLCubeRenderTarget(64, { type: HalfFloatType, generateMipmaps: false }), eye = new CubeCamera(0.1, 60, cube);
      eye.position.set(...place(zone, [0, h * 0.5, -d * 0.5])); this.scene.add(eye);
      const hidden = [this.city!.root, ...this.people.map((p) => p.root), ...room.people.map((p) => p.root), ...this.rings].filter((o) => o.visible); for (const o of hidden) o.visible = false;
      const tone = renderer.toneMapping, strength = this.scene.environmentIntensity; renderer.toneMapping = 0; this.scene.environmentIntensity = 0.42;
      eye.update(renderer, this.scene);
      renderer.toneMapping = tone; this.scene.environmentIntensity = strength; for (const o of hidden) o.visible = true;
      this.scene.remove(eye); room.env = this.pmrem.fromCubemap(cube.texture); cube.dispose();
    }
    if (room.env) room.root.traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial) { m.envMap = room.env!.texture; m.envMapRotation.set(0, 0, 0); m.envMapIntensity = 0.95; } });
  }

  /** Which zone lies under a point of the picture (-1…1)? */
  pick(x: number, y: number): Zone | null {
    this.caster.setFromCamera(new Vector2(x, y), this.view);
    let best = Infinity, found: Zone | null = null; const ray = new Ray(), hit = new Vector3();
    for (const g of this.grips) { ray.copy(this.caster.ray).applyMatrix4(g.to); if (ray.intersectBox(g.box, hit)) { const d = hit.distanceTo(ray.origin); if (d < best) { best = d; found = g.zone; } } }
    return found;
  }
  /** Is the pointer still at what is being looked at? */
  holds(zone: Zone, x: number, y: number) {
    if (Math.abs(x) > 0.97 || Math.abs(y) > 0.97) return false;
    const p = new Vector3(), r = zone.room ?? [26, 14, 1]; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const a of [-0.5, 0.5]) for (const b of [0, 1]) { p.set(...place(zone, [a * r[0], b * r[1], 0])).project(this.view); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    return x > x0 - 0.16 && x < x1 + 0.16 && y > y0 - 0.2 && y < y1 + 0.2;
  }

  private tick(dt: number, all: boolean) {
    for (const p of this.people) if (all || !this.still) p.update(dt, this.time);
  }
  frame(renderer: WebGLRenderer, dt: number, o: { zone: Zone | null; close: number; tour: boolean; focus: number }) {
    if (!this.city) return;
    const move = this.still ? 0 : dt, { zone } = o;
    this.time += move;
    shell.uTime.value = this.time;
    // The wall opens once the room is there and the camera has come near; the last room closes first
    const target = zone?.room && this.ready.has(zone.key) && o.close > 0.55 ? zone : null;
    if (this.shown && this.shown !== target) { this.open = this.still ? 0 : Math.max(0, this.open - dt * 2.6); if (this.open === 0) this.show(null, renderer); }
    else if (target) { this.show(target, renderer); this.open = this.still ? 1 : Math.min(1, this.open + dt * 1.15); }
    const e = this.open * this.open * (3 - 2 * this.open); shell.uOpen.value = this.open >= 1 ? 1.02 : e;
    const inside = this.shown ? this.ready.get(this.shown.key) : undefined;
    if (inside) { for (const p of inside.people) p.update(move, this.time); for (const m of inside.kit.moving) m(this.time, move); }
    // Moving shadows are drawn anew in every second picture, that is enough for people
    const turn = this.beat++ % 2 === 0; if (inside && (turn || this.open < 1)) this.lamp.shadow.needsUpdate = true;
    const square = zone?.key === "university" && o.close > 0.6;
    this.light(square ? "square" : "all");
    if (square && !this.still && turn) this.sun.shadow.needsUpdate = true;
    const outside = !inside || this.open < 0.98; for (const p of this.people) p.root.visible = outside;
    if (outside && (square || turn)) this.tick(square ? move : move * 2, false);
    // The building that is pointed at
    shell.uPicked.value = zone ? (zone.key === "university" || zone.key === "investment" ? 94 : zone.building % 100000) : shell.uPicked.value;
    shell.uGlow.value += ((zone && o.close < 0.75 ? 1 : 0) - shell.uGlow.value) * Math.min(1, dt * 5);
    for (const s of this.rings) { const m = s.material, on = zone ? 0 : 1; m.opacity += (on - m.opacity) * Math.min(1, dt * 6); s.visible = m.opacity > 0.02 && document.documentElement.dataset.bare === undefined; s.scale.setScalar((this.small ? 0.05 : 0.034) * (1 + 0.1 * Math.sin(this.time * 2 + s.position.x))); }
    // The aircraft of the page leaves its shadow on the ground
    const plane = shell.uPlane.value;
    if (craftSpot.on && !this.still && o.close < 0.5) {
      const box = renderer.domElement.getBoundingClientRect(); this.caster.setFromCamera(new Vector2(((craftSpot.x - box.left) / box.width) * 2 - 1, 1 - ((craftSpot.y - box.top) / box.height) * 2), this.view);
      const { origin, direction } = this.caster.ray;
      if (direction.y < -0.05) { const t = (92 - origin.y) / direction.y, x = origin.x + direction.x * Math.max(t, 20) - (SUN.x / SUN.y) * 92, z = origin.z + direction.z * Math.max(t, 20) - (SUN.z / SUN.y) * 92; plane.set(x, z, Math.min(0.42, plane.z + dt)); } else plane.z = Math.max(0, plane.z - dt * 2);
    } else plane.z = Math.max(0, plane.z - dt * 2);
    const s = this.finish.settings, near = MathUtils.smoothstep(o.close, 0.4, 1);
    s.radius = MathUtils.lerp(7, zone?.room ? 0.55 : 1.4, near); s.focus = o.focus; s.blur = near * (zone?.room ? (o.tour ? 0.35 : 0.5) : 0.22);
    s.sky = this.shown && o.tour && this.open > 0.98 ? 0 : 1;
    this.view.near = near > 0.5 ? 0.08 : 1.5; this.view.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.92 - (inside ? 0.1 * e : 0);
    this.finish.render(renderer, this.scene, this.view);
  }
  dispose() {
    this.gone = true;
    for (const [, r] of this.ready) { r.env?.dispose(); for (const p of r.people) p.dispose(); r.kit.root.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose(); }); }
    for (const p of this.people) p.dispose();
    this.city?.dispose(); this.env?.dispose(); this.pmrem?.dispose(); this.finish.dispose(); this.sun.shadow.map?.dispose(); this.lamp.shadow.map?.dispose();
    this.rings[0]?.material.map?.dispose();
  }
}

const FURNITURE = ["modern-arm-chair-01", "modern-coffee-table-01", "sofa-02", "potted-plant-01", "potted-plant-02", "modern-wooden-cabinet", "dining-chair-02", "schoolchair-01", "mid-century-lounge-chair", "desk-lamp-arm-01", "drawer-cabinet", "circuit-board", "retro-multimeter", "industrial-microscope"].map((f) => `props/${f}`).concat("people/medical-female-02", "people/medical-male-03");

type Handlers = Pick<Props, "onReady" | "onWeak" | "onMode" | "remote">;
/** The visit: where the camera is, what the pointer means, how much quality the device can carry. */
class Visit {
  private readonly campus: Campus;
  private zone: Zone | null = null;
  private tour = false;
  private loaded = false;
  private clock = 0; private since = 0; private away = 0; private close = 0; private fov = 36;
  private over: Zone | null = null; private overSince = 0;
  private x = 0; private y = 0; private px = 0; private py = 0; private inside = false; private keep = false;
  private slow = 0; private warm = 0; private lag = 0; private moved = 0; private arrived = true; private ahead = false; private dpr = Math.min(window.devicePixelRatio, 1.5);
  private down: { x: number; y: number; t: number } | null = null;
  private readonly goal = new Vector3(); private readonly from = new Vector3(); private readonly to = new Vector3(); private readonly local = new Vector3();
  private readonly quit = new AbortController();
  private aspect = 1;
  constructor(private readonly gl: WebGLRenderer, private readonly controls: () => CameraControls | null, private readonly setDpr: (v: number) => void, private readonly small: boolean, private readonly still: boolean, private readonly on: () => Handlers) {
    this.campus = new Campus(small, still);
    void this.campus.load(gl).then(() => { if (this.quit.signal.aborted) return; this.loaded = true; on().onReady(); }, () => { if (!this.quit.signal.aborted) on().onWeak(); });
    const find = (key: ZoneKey | null) => ZONES.find((z) => z.key === key) ?? null;
    on().remote({
      hover: (k) => { if (!this.tour) { this.go(find(k), false); this.keep = k !== null; } }, enter: (k) => this.go(find(k), true), leave: () => { this.go(null, false); this.over = null; this.overSince = this.clock + 0.9; },
      turn: (x, y) => { if (this.tour) void controls()?.rotate(x, y, !still); }, zoom: (by) => { if (this.tour) void controls()?.dolly(by, !still); },
    });
    const el = gl.domElement, o = { signal: this.quit.signal };
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); this.x = ((e.clientX - r.left) / r.width) * 2 - 1; this.y = 1 - ((e.clientY - r.top) / r.height) * 2; };
    el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { at(e); this.inside = true; this.keep = false; this.moved = 0; if (!this.ahead && this.loaded) { this.ahead = true; void this.campus.fetchAhead(this.quit.signal); } } }, o);
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") this.inside = false; }, o);
    el.addEventListener("pointerdown", (e) => { at(e); this.down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, o);
    el.addEventListener("pointerup", (e) => {
      const d = this.down; this.down = null;
      if (!d || this.tour || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || e.timeStamp - d.t > 600) return;
      at(e); const hit = this.zone ?? this.campus.pick(this.x, this.y); if (hit) this.go(hit, true);
    }, o);
    el.addEventListener("wheel", (e) => { if (this.tour) e.preventDefault(); }, { ...o, passive: false });
  }
  /** The camera flies to where the visit is now. */
  fly(smooth: boolean) {
    const c = this.controls(); if (!c) return;
    const { zone, tour } = this, shot = zone && (tour ? zone.tour : zone.near), wide = this.aspect < 0.9 ? { eye: [4, 116, -400] as V3, look: [-28, 22, -190] as V3 } : OVERVIEW;
    const goal = shot ? place(zone, shot.eye) : wide.eye, look = shot ? place(zone, shot.look) : wide.look;
    // While a room is still being furnished the camera waits in front of the building, not in front of a closed wall
    const ready = !zone || this.campus.isReady(zone), eye = ready ? goal : place(zone, [shot!.eye[0] * 4, 9, 34]);
    this.goal.set(...goal); this.arrived = ready;
    c.enabled = tour && ready; c.smoothTime = tour ? 0.55 : zone ? 0.62 : 0.72; c.draggingSmoothTime = 0.12;
    c.minDistance = tour ? 1.1 : 0; c.maxDistance = tour && ready ? (zone!.room ? zone!.room[2] * 0.95 : 26) : Infinity; c.minPolarAngle = tour ? 0.9 : 0; c.maxPolarAngle = tour ? 1.72 : Math.PI;
    void c.setLookAt(...eye, ...look, smooth && !this.still);
  }
  private go(zone: Zone | null, tour: boolean) {
    if (this.zone === zone && this.tour === tour) return;
    this.zone = zone; this.tour = tour; this.away = this.moved = 0; this.since = this.clock; this.keep = false;
    this.fly(true);
    if (zone && !this.arrived) this.campus.prepare(zone, this.gl, () => { if (this.zone === zone && !this.arrived && !this.quit.signal.aborted) { this.since = this.clock; this.fly(true); } }); this.on().onMode({ zone: zone?.key ?? null, tour });
  }
  frame(delta: number, width: number, height: number) {
    const { campus, gl, still, small } = this, c = this.controls(); if (!this.loaded || !c) return;
    this.quality(delta);
    // Seen from above and left alone the campus hardly changes: half the pictures are enough and the device stays cool
    this.lag += delta; this.moved += delta;
    if (this.lag < (!this.zone && !this.tour && this.close === 0 && this.moved > 1.5 ? 0.03 : 0.0125)) return;
    const dt = Math.min(0.05, this.lag), aspect = width / height; this.lag = 0; this.clock += dt;
    if (aspect !== this.aspect) { this.aspect = aspect; if (!this.zone) this.fly(false); }
    // Pointing at a place for a moment brings the camera there; leaving it brings the campus back
    if (!this.tour && !small) {
      if (!this.zone) {
        const over = this.inside && this.close < 0.35 ? campus.pick(this.x, this.y) : null;
        if (over !== this.over) { this.over = over; this.overSince = Math.max(this.overSince, this.clock); }
        gl.domElement.style.cursor = over ? "pointer" : "";
        if (over && this.clock - this.overSince > 0.22) this.go(over, false);
      } else if (!this.keep && this.clock - this.since > 0.9) {
        this.away = this.inside && (this.close < 0.8 || campus.holds(this.zone, this.x, this.y)) ? 0 : this.away + dt;
        if (this.away > 0.32) { this.go(null, false); this.over = null; this.overSince = this.clock + 0.5; }
      }
    }
    const { from, to, local, zone, tour } = this, v = campus.view;
    c.getPosition(from); c.getTarget(to);
    // How far the approach has come, 0 above the campus, 1 at the place
    if (zone) { const d = from.distanceTo(this.goal); this.close = Math.max(this.close * 0.9, MathUtils.clamp(1.12 - Math.log10(1 + d) / 2.1, 0, 1)); if (tour && d < 14) this.close = 1; } else this.close = Math.max(0, this.close - dt * 0.9);
    v.position.copy(from);
    if (tour && zone) {
      // Never through a wall
      const m = new Matrix4().makeRotationY(facing(zone.out)).setPosition(...zone.at); local.copy(from).applyMatrix4(m.clone().invert());
      if (!zone.room) local.set(MathUtils.clamp(local.x, -17, 17), Math.max(1.1, local.y), MathUtils.clamp(local.z, 17.5, 40));
      else if (this.arrived && this.clock - this.since > 1.6) { const [w, h, d] = zone.room; local.set(MathUtils.clamp(local.x, -w / 2 + 0.45, w / 2 - 0.45), MathUtils.clamp(local.y, 0.5, h - 0.35), MathUtils.clamp(local.z, -d + 0.6, 1.1)); }
      v.position.copy(local.applyMatrix4(m));
    } else if (!still) {
      // The hand that holds the camera, and a little parallax with the pointer
      const k = from.distanceTo(to) * 0.018, t = this.clock; this.px += ((this.inside ? this.x : 0) - this.px) * Math.min(1, dt * 2); this.py += ((this.inside ? this.y : 0) - this.py) * Math.min(1, dt * 2);
      v.position.x += (Math.sin(t * 0.13) * 1.7 - this.px * 1.6) * k; v.position.y += (Math.sin(t * 0.17 + 1) * 0.35 + this.py * 0.5) * k * 0.7;
    }
    v.lookAt(to);
    const wide = zone ? (tour ? 58 : zone.room ? 46 : 44) : 36, want = aspect < 1 ? Math.min(tour ? 74 : 66, 2 * MathUtils.radToDeg(Math.atan(Math.tan(MathUtils.degToRad(wide) / 2) * Math.min(1.9, 1 / aspect ** 0.8)))) : wide;
    this.fov += (want - this.fov) * (still ? 1 : Math.min(1, dt * 2.6)); v.fov = this.fov; v.aspect = aspect; v.updateProjectionMatrix(); v.updateMatrixWorld();
    campus.frame(gl, dt, { zone, close: this.close, tour, focus: v.position.distanceTo(to) });
  }
  /** Fewer pixels, then no contact shadows, before the picture starts to stutter. Counted in seconds, so that a slow device is helped first. */
  private quality(delta: number) {
    if (this.campus.busy || document.hidden || delta > 0.5) { this.warm = this.slow = 0; return; }
    if ((this.warm += delta) < 0.7) return;
    this.slow = delta > (this.dpr > 0.9 ? 0.0215 : 0.027) ? this.slow + delta : Math.max(0, this.slow - delta * 0.5);
    const { settings } = this.campus.finish, floor = this.dpr <= 0.6 && settings.contact === 0;
    if (this.slow < (floor ? 4 : 0.8)) return;
    this.slow = this.warm = 0;
    if (floor) { if (delta > 0.2) this.on().onWeak(); }
    else if (this.dpr > 0.6) this.setDpr((this.dpr = Math.max(0.6, this.dpr - (this.dpr > 1 || delta > 0.045 ? 0.25 : 0.15))));
    else settings.contact = 0;
  }
  dispose() { this.quit.abort(); this.campus.dispose(); }
}

function Rig({ small, still, onReady, onWeak, onMode, remote }: Omit<Props, "running">) {
  const gl = useThree((s) => s.gl), setDpr = useThree((s) => s.setDpr), controls = useRef<CameraControls>(null), visit = useRef<Visit | null>(null), handlers = useRef<Handlers>({ onReady, onWeak, onMode, remote });
  useEffect(() => { handlers.current = { onReady, onWeak, onMode, remote }; });
  useEffect(() => {
    const made = (visit.current = new Visit(gl, () => controls.current, setDpr, small, still, () => handlers.current));
    made.fly(false);
    return () => { visit.current = null; made.dispose(); };
  }, [gl, setDpr, small, still]);
  useFrame(({ size }, delta) => visit.current?.frame(delta, size.width, size.height), 1);
  return <CameraControls ref={controls} makeDefault enabled={false} />;
}

export default function Experience({ running, ...rest }: Props) {
  return (
    <Canvas frameloop={running ? "always" : "never"} dpr={[1, 1.5]} gl={{ antialias: false, alpha: true, stencil: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }} camera={{ fov: 36, near: 0.3, far: 6000, position: [...OVERVIEW.eye] }} style={{ touchAction: "pan-y" }} onCreated={({ gl }) => gl.setClearColor(0, 0)}>
      <Rig {...rest} />
    </Canvas>
  );
}
