import { BackSide, BoxGeometry, Color, FrontSide, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, Scene, Texture, Vector2, WebGLRenderer, type DirectionalLight, type WebGLRenderTarget } from "three";
import { createAircraft } from "./aircraft";
import { craftSpot } from "./craft-spot";
import { breathe } from "./kit";
import { reflectionsOf, skylight } from "./sky";
import { gallery } from "./studio";
import type { AppWords } from "./screens";
import { SCENES, createExhibition, type Diorama, type Exhibit } from "./scenes";

/**
 * All WebGL of the homepage: one renderer, one loop.
 *
 * The renderer belongs to the transparent canvas that covers the window and shows only the aircraft. Before it does, the
 * same renderer draws the dioramas that are on screen and copies each into the 2D canvas of its section ([data-scene]).
 * So the pictures scroll with the page like any image, stay under text and buttons, and share geometry, materials, light
 * and the graphics context.
 */
type Spot = { name: string; box: HTMLElement; canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D; diorama: Diorama | null; near: boolean; seen: boolean; ready: boolean; drawn: number; w: number; h: number };

export type World = { play(): void; pause(): void; dispose(): void };

/** What the metal and the glass of the miniatures reflect: a bright room with light panels. */
function photoStudio() {
  const scene = new Scene();
  const box = (color: string, power: number, size: [number, number, number], at: [number, number, number], inside = false) => {
    const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: inside ? BackSide : FrontSide }));
    mesh.position.set(...at);
    scene.add(mesh);
  };
  box("#c9d6e6", 0.75, [20, 12, 20], [0, 0, 0], true);
  box("#b8a88f", 0.5, [19.8, 0.2, 19.8], [0, -5.8, 0]);
  box("#ffffff", 9, [7, 0.2, 3.5], [0, 5.7, 1]);
  box("#fff3df", 12, [0.2, 4, 5], [-9.7, 1.5, 3]);
  box("#dcecff", 8, [0.2, 3, 7], [9.7, 2, -2]);
  box("#ffffff", 7, [5, 3, 0.2], [2, 2, 9.7]);
  box("#4a6d99", 0.7, [6, 5, 0.3], [-3, -1, -9.6]);
  return scene;
}

export async function createWorld(canvas: HTMLCanvasElement, { small, onWeak }: { small: boolean; onWeak: () => void }): Promise<World> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // asking would wait for the graphics driver
  await breathe();
  const studio = photoStudio(), surroundings = reflectionsOf(renderer, studio, 64);
  studio.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });
  await breathe();
  const sky = skylight(renderer, small ? 128 : 256);
  await breathe();
  const aircraft = createAircraft(small, sky.texture);

  let ratio = Math.min(window.devicePixelRatio, small ? 1.6 : 1.75), gone = false;
  const floor = small ? 0.9 : 1;

  // ---- the pictures of the page
  const spots: Spot[] = [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((box) => {
    const picture = box.querySelector("canvas")!;
    return { name: box.dataset.scene!, box, canvas: picture, pen: picture.getContext("2d")!, diorama: null, near: false, seen: false, ready: false, drawn: 0, w: 0, h: 0 };
  });
  let shadows: WebGLRenderTarget | null = null, building = false, little: WebGLRenderTarget | null = null;
  let softboxes: WebGLRenderTarget | null = null;
  const softbox = () => {
    if (softboxes) return softboxes;
    const hall = gallery();
    softboxes = reflectionsOf(renderer, hall, small ? 128 : 256);
    hall.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });
    return softboxes;
  };
  // Below the hero nothing is built until the visitor moves: the stills are there, and the page has better things to do while it loads
  let awake = window.scrollY > 0;
  const wake = () => { awake = true; };
  const signs = ["scroll", "pointermove", "touchstart", "keydown"];
  for (const e of signs) window.addEventListener(e, wake, { once: true, passive: true });
  const build = async (spot: Spot) => {
    building = true;
    const made = spot.name === "exhibit" ? createExhibition(JSON.parse(spot.box.dataset.items ?? "[]") as Exhibit[]) : await SCENES[spot.name]?.(JSON.parse(spot.box.dataset.words ?? '{"steps":[],"cta":""}') as AppWords, small);
    if (!made) return void (building = false);
    made.place?.(spot.box);
    made.scene.environment = made.studio ? softbox().texture : surroundings.texture;
    if (!made.studio) made.scene.environmentIntensity = 0.45;
    made.scene.traverse((o) => {
      const sun = o as DirectionalLight;
      // Every scene draws its shadows right before itself, so all of them can use the same map
      if (sun.isDirectionalLight && sun.castShadow) { const card = spot.name.startsWith("join"); sun.shadow.mapSize.setScalar(small || card ? 1024 : 2048); const map = card ? little : shadows; if (map) sun.shadow.map = map; }
    });
    await breathe();
    if (gone) return;
    await renderer.compileAsync(made.scene, made.camera).catch(() => undefined);
    // Its pictures go to the graphics card one by one, not all in the frame that shows it first
    const pictures = new Set<Texture>();
    made.scene.traverse((o) => { for (const m of [(o as Mesh).material ?? []].flat()) for (const v of Object.values(m)) if (v instanceof Texture && !v.isRenderTargetTexture && v.image) pictures.add(v); });
    for (const t of pictures) { if (gone) return; renderer.initTexture(t); await breathe(); }
    building = false;
    if (gone) return;
    spot.diorama = made;
    spot.ready = true;
  };
  const near = new IntersectionObserver((list) => { for (const e of list) { const s = spots.find((x) => x.box === e.target); if (s) s.near = e.isIntersecting; } }, { rootMargin: "90% 0px" });
  const seen = new IntersectionObserver((list) => { for (const e of list) { const s = spots.find((x) => x.box === e.target); if (s) s.seen = e.isIntersecting; } }, { rootMargin: "40px 0px" });
  for (const s of spots) { near.observe(s.box); seen.observe(s.box); }

  let seenW = 0, seenH = 0;
  const size = () => {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    [seenW, seenH] = [w, h];
    for (const s of spots) {
      const r = s.box.getBoundingClientRect(), fit = Math.min(1, w / r.width, h / r.height); // the picture has to fit into the window
      s.w = Math.floor(r.width * fit);
      s.h = Math.floor(r.height * fit);
      s.canvas.width = Math.floor(s.w * ratio);
      s.canvas.height = Math.floor(s.h * ratio);
      s.drawn = 0;
      if (s.diorama && s.h) { s.diorama.camera.aspect = s.w / s.h; s.diorama.camera.updateProjectionMatrix(); }
    }
    aircraft.measure();
  };

  const look = new Vector2(), aim = new Vector2(), hand = new Vector2(-1, -1);
  const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { aim.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); hand.set(e.clientX, e.clientY); } };
  window.addEventListener("pointermove", onMove, { passive: true });
  const onStage = (e: Event) => { const { scene, value } = (e as CustomEvent<{ scene: string; value: number }>).detail; wishes.set(scene, value); if (scene === "story") aircraft.turn(value); };
  const wishes = new Map<string, number>();
  for (const s of spots) if (s.box.dataset.value) wishes.set(s.name, Number(s.box.dataset.value));
  window.addEventListener("ts-scene", onStage);

  const paint = (s: Spot, now: number, time: number) => {
    const d = s.diorama!, dt = s.drawn ? Math.min(0.1, (now - s.drawn) / 1000) : 0.016;
    const r = s.box.getBoundingClientRect(), wish = wishes.get(s.name);
    if (wish !== undefined) { d.setStage?.(wish); d.show?.(wish); }
    if (d.point) { const x = ((hand.x - r.left) / r.width) * 2 - 1, y = ((hand.y - r.top) / r.height) * 2 - 1; d.point(x, y, hand.x >= 0 && s.box.parentElement!.matches(":hover")); }
    d.update(time, dt, look, Math.min(1, Math.max(0, 1 - (r.top + r.height / 2) / window.innerHeight)));
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, s.w, s.h);
    renderer.setScissor(0, 0, s.w, s.h);
    renderer.clear();
    if (d.draw) d.draw(renderer); else renderer.render(d.scene, d.camera);
    aircraft.mask(renderer, s.name, s.box, s.canvas.width, s.canvas.height);
    const card = s.name.startsWith("join");
    if (!(card ? little : shadows)) d.scene.traverse((o) => { const sun = o as DirectionalLight; if (sun.isDirectionalLight && sun.castShadow) { if (card) little = sun.shadow.map as WebGLRenderTarget; else shadows = sun.shadow.map as WebGLRenderTarget; } });
    const { width, height } = s.canvas;
    s.pen.globalCompositeOperation = "copy";
    s.pen.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    if (!s.drawn) s.box.dataset.live = "";
    s.drawn = now;
  };

  // ---- frame
  let raf = 0, last = 0, time = 0, slow = 0, frames = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const gap = now - last, dt = Math.min(0.05, gap / 1000 || 0.016);
    last = now;
    // Building a scene takes a moment and says nothing about the device
    // (and a display that runs at a steady 30 is no reason to give up: at the lowest quality only less than 21 counts)
    if (!building && frames++ > 30) slow = gap > (ratio > floor ? 26 : 48) ? slow + 1 : Math.max(0, slow - 0.6);
    if (slow > 45) {
      slow = 0;
      frames = 0;
      if (ratio <= floor) return onWeak();
      ratio = Math.max(floor, ratio - 0.35);
      size();
    }
    time += dt;
    look.lerp(aim, Math.min(1, dt * 2.4));
    aircraft.point(look.x, look.y);
    // The ones that have waited longest, until about a window full of pixels is drawn. Thirty times a second is enough for
    // them; only a picture whose camera follows the scrolling, and the aircraft, are drawn in every frame.
    let room = seenW * seenH * 0.62, turns = 2;
    for (const s of spots.filter((s) => s.ready && s.seen && s.w && (s.diorama!.steady || now - s.drawn > 30)).sort((a, b) => a.drawn - b.drawn)) {
      paint(s, now, time);
      if ((room -= s.w * s.h) <= 0 || !--turns) break;
    }
    if (!building && awake) {
      const spot = spots.find((s) => s.near && !s.ready);
      if (spot) {
        frames = 0;
        void build(spot).then(() => {
          if (!gone && spot.diorama && spot.h) { spot.diorama.camera.aspect = spot.w / spot.h; spot.diorama.camera.updateProjectionMatrix(); }
          frames = 0;
        });
      }
    }
    aircraft.update(dt);
    Object.assign(craftSpot, aircraft.position, { on: true });
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
    renderer.clear();
    aircraft.render(renderer, ratio);
  };

  await document.fonts.ready;
  await breathe();
  size();
  await breathe();
  await aircraft.prepare(renderer);
  let queued = 0;
  const later = () => { window.clearTimeout(queued); queued = window.setTimeout(size, 160); };
  // The address bar of a phone comes and goes: not a new size
  const onResize = () => { if (!small || window.innerWidth !== seenW || Math.abs(window.innerHeight - seenH) > 130) later(); };
  window.addEventListener("resize", onResize);
  const settled = window.setTimeout(size, 1600); // the headline has finished its entrance
  let height = document.documentElement.scrollHeight;
  const watcher = new ResizeObserver(() => { const h = document.documentElement.scrollHeight; if (Math.abs(h - height) > 4) { height = h; later(); } });
  watcher.observe(document.body);

  return {
    play() {
      if (raf || gone) return;
      last = performance.now();
      frames = 0;
      raf = requestAnimationFrame(frame);
    },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    dispose() {
      gone = true;
      craftSpot.on = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(queued);
      watcher.disconnect();
      near.disconnect();
      seen.disconnect();
      window.removeEventListener("resize", onResize);
      window.clearTimeout(settled);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("ts-scene", onStage);
      aircraft.dispose();
      for (const s of spots) {
        delete s.box.dataset.live;
        s.diorama?.dispose?.();
        s.diorama?.scene.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); });
      }
      surroundings.dispose();
      softboxes?.dispose();
      for (const e of signs) window.removeEventListener(e, wake);
      sky.dispose();
      renderer.dispose();
    },
  };
}
