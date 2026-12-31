import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, LatheGeometry, MathUtils, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Shape, TorusGeometry, Vector2, Vector3,
} from "three";

/**
 * The aircraft of the TSUE STATION logo: one object that lives as long as the page. Where it is depends only on the scroll
 * position (a smooth curve through points that belong to elements of the page), so it flies on, and back again, without
 * ever being made anew. Over the hero it circles by itself, around and behind the letters of the headline.
 *
 * Space: 1 unit = 1 CSS pixel in the plane z = 0, origin in the middle of the window, y up.
 */
const DISTANCE = 1500;

const flameVertex = /* glsl */ `varying vec2 vUv; uniform float uTime; void main() { vUv = uv; vec3 p = position; p.xz *= 1.0 + 0.1 * sin(uTime * 31.0 + p.y * 40.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const flameFragment = /* glsl */ `
  varying vec2 vUv; uniform float uTime, uPower;
  void main() {
    float y = 1.0 - vUv.y;
    vec3 c = mix(vec3(1.0, 0.98, 0.93), vec3(1.0, 0.63, 0.27), smoothstep(0.08, 0.75, y));
    float a = uPower * (0.9 + 0.1 * sin(uTime * 24.0 + y * 18.0)) * pow(1.0 - y, 1.35);
    gl_FragColor = vec4(c, a);
  }`;
const trailVertex = /* glsl */ `attribute vec2 aPlace; varying vec2 vPlace; void main() { vPlace = aPlace; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const trailFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uPower; varying vec2 vPlace;
  void main() {
    float edge = 1.0 - abs(vPlace.y), core = smoothstep(0.45, 1.0, edge);
    float a = pow(1.0 - vPlace.x, 1.7) * smoothstep(0.0, 0.7, edge) * uPower;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.45 * (1.0 - vPlace.x)), a * 0.8);
  }`;

/** Proportions measured on the artwork (public/brand/logo-symbol.png); 1 unit from the nose to the nozzles, nose at +y. */
function buildAircraft(flames: ShaderMaterial) {
  const craft = new Group();
  const white = new MeshStandardMaterial({ color: "#eef3f9", roughness: 0.24, metalness: 0.28 });
  const blue = new MeshStandardMaterial({ color: "#0c5cb4", roughness: 0.18, metalness: 0.55 });
  const navy = new MeshStandardMaterial({ color: "#0a4790", roughness: 0.24, metalness: 0.5, side: DoubleSide });
  const metal = new MeshStandardMaterial({ color: "#8d8a86", roughness: 0.22, metalness: 0.92 });
  const seam = new MeshStandardMaterial({ color: "#9aa7b5", roughness: 0.5, metalness: 0.4 });
  const lathe = (points: [number, number][], material: MeshStandardMaterial) => craft.add(new Mesh(new LatheGeometry(points.map(([d, r]) => new Vector2(r, 0.5 - d)).reverse(), 56), material));
  // [distance from the nose, radius]
  lathe([[0, 0], [0.012, 0.0062], [0.03, 0.0135], [0.06, 0.0272], [0.1, 0.044], [0.14, 0.058]], blue);
  lathe([[0.14, 0.058], [0.18, 0.069]], white);
  lathe([[0.18, 0.069], [0.21, 0.0755], [0.245, 0.081]], blue);
  lathe([[0.245, 0.081], [0.31, 0.0855]], white);
  lathe([[0.31, 0.087], [0.342, 0.0875]], metal);
  lathe([[0.342, 0.086], [0.45, 0.082], [0.6, 0.0755], [0.78, 0.069], [0.93, 0.063]], white);
  lathe([[0.93, 0.06], [0.955, 0.052]], metal);
  for (const [d, r] of [[0.44, 0.0826], [0.66, 0.0735], [0.785, 0.0692]]) craft.add(new Mesh(new TorusGeometry(r, 0.0011, 5, 56).rotateX(Math.PI / 2).translate(0, 0.5 - d, 0), seam));
  for (let i = 0; i < 3; i++) {
    const start = (i * 2 * Math.PI) / 3 + 0.4;
    craft.add(new Mesh(new CylinderGeometry(0.0705, 0.0815, 0.062, 10, 1, true, start, 0.5).translate(0, 0.5 - 0.2125, 0), white));
    craft.add(new Mesh(new CylinderGeometry(0.0702, 0.0668, 0.07, 10, 1, true, start + 0.8, 0.9).translate(0, 0.5 - 0.835, 0), blue));
  }
  const fin = new Shape();
  fin.moveTo(0, 0).lineTo(0.118, -0.165).lineTo(0.112, -0.37).quadraticCurveTo(0.085, -0.285, 0, -0.262).closePath();
  const blade = new ExtrudeGeometry(fin, { depth: 0.009, bevelEnabled: true, bevelSize: 0.0035, bevelThickness: 0.0035, bevelSegments: 2 });
  for (let i = 0; i < 4; i++) {
    const arm = new Group(), mesh = new Mesh(blade, i % 2 ? navy : blue);
    mesh.position.set(0.058, 0.5 - 0.665, -0.0045);
    arm.add(mesh);
    arm.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    craft.add(arm);
  }
  const plumes: Mesh[] = [];
  for (const x of [-0.026, 0.026]) {
    const engine = new Mesh(new CylinderGeometry(0.018, 0.027, 0.05, 20), metal);
    engine.position.set(x, -0.475, 0);
    const plume = new Mesh(new ConeGeometry(0.03, 0.36, 20, 6, true).rotateX(Math.PI).translate(0, -0.18, 0), flames);
    plume.position.set(x, -0.497, 0);
    plume.renderOrder = 3;
    plumes.push(plume);
    craft.add(engine, plume);
  }
  return { craft, plumes };
}

/** A point of the flight: at scroll position s the aircraft is at x, y of the window. */
type Knot = { s: number; x: number; y: number; z: number; size: number; dark: number };
/** Somewhere the aircraft has to hold itself in a certain way: upright over the launch pad, like the logo at the end. */
type Pose = { s: number; reach: number; x: number; y: number; rest: boolean };
type Flight = { knots: Knot[]; poses: Pose[]; heroEnd: number };

const smooth = (x: number) => MathUtils.smoothstep(x, 0, 1);

/** Reads the page: every section offers the aircraft places over its picture, beside the text. */
function plan(vw: number, vh: number): Flight {
  const top = window.scrollY, small = vw < 768;
  const last = Math.max(1, document.documentElement.scrollHeight - vh);
  const knots: Knot[] = [], poses: Pose[] = [];
  const base = small ? Math.max(78, vw * 0.22) : MathUtils.clamp(vw * 0.092, 96, 150);
  const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
  /** The point u, v of an element, when it is at the height `at` of the window. */
  const over = (selector: string, u: number, v: number, at: number, more: Partial<Knot> = {}) => {
    const r = box(selector);
    if (!r || !r.width) return 0;
    const s = r.top + top + v * r.height - at * vh;
    knots.push({ s, x: r.left + u * r.width, y: at * vh, z: 0, size: base, dark: 0, ...more });
    return s;
  };
  const hero = box("[data-hero]");
  const heroEnd = hero ? hero.bottom + top : vh;

  if (small) {
    over("[data-scene=campus]", 0.86, 0.1, 0.55); over("[data-scene=campus]", 0.2, 0.55, 0.52); over("[data-scene=campus]", 0.75, 0.8, 0.42);
  } else {
    over("[data-scene=campus]", 0.9, 0.06, 0.5, { z: 60 }); over("[data-scene=campus]", 0.68, 0.32, 0.5); over("[data-scene=campus]", 0.2, 0.42, 0.46, { z: 40 }); over("[data-scene=campus]", 0.42, 0.78, 0.45);
  }
  const pad = over("[data-scene=launch]", 0.5, small ? 0.5 : 0.52, 0.52, { size: base * 0.92 });
  if (pad) poses.push({ s: pad, reach: vh * 0.42, x: 0, y: 1, rest: false });
  if (box("[data-scene=exhibit]")) { over("[data-scene=exhibit]", 0.08, 0.16, 0.5); over("[data-scene=exhibit]", 0.9, 0.2, 0.4, { z: 50 }); }

  const journey = box("[data-journey]"), view = box("[data-scene=journey]"), panel = box("[data-journey-panel]");
  if (journey && view && panel) {
    const from = journey.top + top, travel = Math.max(1, journey.height - panel.height), pinned = travel > vh * 0.5;
    const high = view.top - panel.top;
    if (pinned) for (let i = 0; i < 6; i++) knots.push({ s: from + (travel * i) / 5, x: view.left + view.width * (i % 2 ? 0.2 : 0.82), y: high + view.height * (i % 2 ? 0.1 : 0.17), z: i % 2 ? -60 : 40, size: base * 0.86, dark: 1 });
    else over("[data-scene=journey]", 0.8, 0.2, 0.5, { dark: 1 });
  }
  const cards = document.querySelectorAll<HTMLElement>("[data-tone] [data-scene]");
  cards.forEach((card, i) => {
    if (small ? i % 2 : ![0, 1, 2, 3, 5].includes(i)) return;
    const r = card.getBoundingClientRect();
    const right = r.left + r.width / 2 > vw / 2;
    knots.push({ s: r.top + top + r.height * 0.16 - vh * (right ? 0.44 : 0.5), x: r.left + r.width * (right ? 0.86 : 0.14), y: vh * (right ? 0.44 : 0.5), z: right ? 30 : -40, size: base * 0.8, dark: 0 });
  });
  over("[data-cta]", small ? 0.86 : 0.26, small ? 0.1 : 0.72, 0.55, { dark: 1, size: base * 0.9 });
  over("[data-orgs]", small ? 0.88 : 0.8, 0.13, 0.45, { size: base * 0.75 });
  over("[data-orgs]", small ? 0.9 : 0.95, 0.99, 0.62, { size: base * 0.75 });
  const mark = box("[data-landing]");
  if (mark) {
    // It arrives from the open side of the footer and becomes the rocket of the logo
    const y = mark.top + top + mark.height * 0.3 - last;
    knots.push({ s: last - Math.min(vh * 0.42, (box("footer")?.height ?? vh) * 0.62), x: vw * (small ? 0.8 : 0.62), y: vh * 0.6, z: 80, size: base, dark: 1 });
    knots.push({ s: last, x: mark.left + mark.width * 0.765, y, z: 0, size: mark.width * 0.76, dark: 1 });
    poses.push({ s: last, reach: Math.min(vh * 0.3, 260), x: 0.617, y: 0.787, rest: true });
  }
  knots.sort((a, b) => a.s - b.s);
  const kept: Knot[] = [];
  for (const k of knots) {
    if (kept.length && k.s - kept[kept.length - 1].s < vh * 0.09) { if (k.s >= last - 1) kept.pop(); else continue; }
    if (k.s > heroEnd * 0.3) kept.push(k);
  }
  return { knots: kept, poses, heroEnd };
}

/** Hermite curve through the points; the tangents follow the neighbours, so nothing ever turns with a jerk. */
function fly({ knots }: Flight, s: number, out: Knot) {
  if (!knots.length) return;
  let i = 0;
  while (i < knots.length - 2 && s > knots[i + 1].s) i++;
  const a = knots[i], b = knots[Math.min(i + 1, knots.length - 1)], span = Math.max(1, b.s - a.s), u = MathUtils.clamp((s - a.s) / span, 0, 1);
  const p = knots[Math.max(0, i - 1)], q = knots[Math.min(knots.length - 1, i + 2)];
  const h1 = u * u * u - 2 * u * u + u, h2 = u * u * (3 - 2 * u), h3 = u * u * u - u * u;
  for (const key of ["x", "y", "z", "size", "dark"] as const) {
    const m1 = i ? (b[key] - p[key]) / Math.max(1, b.s - p.s) : 0, m2 = i + 2 < knots.length ? (q[key] - a[key]) / Math.max(1, q.s - a.s) : 0;
    out[key] = a[key] * (1 - h2) + b[key] * h2 + (m1 * h1 + m2 * h3) * span * (key === "x" || key === "y" ? 0.8 : 0.4);
  }
}

/** The endless figure over the hero: above the headline to the right, then back to the left behind its letters. */
function heroLoop(vw: number, vh: number, text: DOMRect | undefined, small: boolean) {
  const r = text ?? new DOMRect(vw * 0.25, vh * 0.35, vw * 0.5, vh * 0.2);
  const y = r.top + window.scrollY, h = r.height, x0 = r.left, w = r.width, edge = small ? 26 : 0;
  const points = small
    ? [[vw * 0.2, y - 64, 40], [vw * 0.55, y - 84, 20], [vw - edge, y - 40, 30], [vw * 0.93, y + h * 0.55, -60], [x0 + w * 0.66, y + h * 0.72, -190], [x0 + w * 0.36, y + h * 0.36, -190], [vw * 0.07, y + h * 0.05, -40]]
    : [[vw * 0.23, y - 78, 60], [vw * 0.5, y - 104, 10], [vw * 0.8, y - 48, 60], [vw * 0.9, vh * 0.52, 150], [vw * 0.85, vh * 0.77, 90], [vw * 0.735, y + h * 0.96, -60], [x0 + w * 0.8, y + h * 0.74, -230], [x0 + w * 0.5, y + h * 0.5, -260], [x0 + w * 0.2, y + h * 0.25, -230], [vw * 0.17, y + h * 0.3, -40], [vw * 0.115, y + h * 0.02, 90], [vw * 0.125, y - 44, 90]];
  const n = points.length, at = (u: number, out: Vector3) => {
    const f = (((u % 1) + 1) % 1) * n, i = Math.floor(f), t = f - i;
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    const v = [0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t));
    return out.set(v[0], v[1], v[2]);
  };
  // Even speed: look the parameter up by the length of the way
  const table = [0], here = new Vector3(), before = at(0, new Vector3());
  for (let i = 1; i <= 240; i++) { at(i / 240, here); table.push(table[i - 1] + here.distanceTo(before)); before.copy(here); }
  const total = table[240];
  return { length: total, at(way: number, out: Vector3) {
    const d = ((way % total) + total) % total;
    let lo = 0, hi = 240;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid] > d) hi = mid; else lo = mid; }
    return at((lo + (d - table[lo]) / Math.max(0.001, table[hi] - table[lo])) / 240, out);
  } };
}

const TAIL = 40;

export function createAircraft(small: boolean) {
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 100, 5000);
  camera.position.z = DISTANCE;
  const clock = { value: 0 }, power = { value: 0.8 }, light = { value: 1 }, tint = new Color("#2589ff"), onDark = new Color("#9fd6ff"), onLight = new Color("#1f7be0");
  const flames = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, vertexShader: flameVertex, fragmentShader: flameFragment, uniforms: { uTime: clock, uPower: power } });
  const { craft, plumes } = buildAircraft(flames);
  scene.add(craft);
  const key = new DirectionalLight("#fff6e6", 2.3), rim = new DirectionalLight("#8cc7ff", 1.5);
  key.position.set(-500, 900, 900);
  rim.position.set(700, -300, 200);
  scene.add(key, rim, new HemisphereLight("#eaf4ff", "#2c5a94", 0.8));

  // Luminous trail: a ribbon whose points run after one another
  const tail = Array.from({ length: TAIL }, () => new Vector3());
  const shape = new BufferGeometry(), positions = new BufferAttribute(new Float32Array(TAIL * 6), 3), place = new Float32Array(TAIL * 4), index: number[] = [];
  for (let i = 0; i < TAIL; i++) {
    place.set([i / (TAIL - 1), -1, i / (TAIL - 1), 1], i * 4);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  shape.setAttribute("position", positions);
  shape.setAttribute("aPlace", new BufferAttribute(place, 2));
  shape.setIndex(index);
  const ribbon = new Mesh(shape, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, vertexShader: trailVertex, fragmentShader: trailFragment, uniforms: { uColor: { value: tint }, uPower: light } }));
  ribbon.frustumCulled = false;
  ribbon.renderOrder = 2;
  scene.add(ribbon);

  // The letters of the headline as an invisible wall: what flies behind it can only be seen between them
  const wall = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ colorWrite: false, alphaTest: 0.5 }));
  wall.renderOrder = -1;
  wall.visible = false;
  scene.add(wall);
  const words = document.createElement("canvas");
  const readLetters = () => {
    const block = document.querySelector<HTMLElement>("[data-letters]");
    if (!block) return void (wall.visible = false);
    const frame = block.getBoundingClientRect(), pad = 8, sharp = small ? 1.5 : 1.25;
    words.width = Math.ceil((frame.width + pad * 2) * sharp);
    words.height = Math.ceil((frame.height + pad * 2) * sharp);
    const c = words.getContext("2d")!;
    c.scale(sharp, sharp);
    c.textBaseline = "alphabetic";
    for (const ch of block.querySelectorAll<HTMLElement>("[data-ch]")) {
      const r = ch.getBoundingClientRect(), style = getComputedStyle(ch);
      c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const m = c.measureText("H"), rise = m.fontBoundingBoxAscent, fall = m.fontBoundingBoxDescent;
      const text = style.textTransform === "uppercase" ? ch.textContent!.toLocaleUpperCase(document.documentElement.lang) : ch.textContent!;
      c.fillText(text, r.left - frame.left + pad, r.top - frame.top + pad + (r.height - rise - fall) / 2 + rise);
    }
    const material = wall.material as MeshBasicMaterial;
    material.alphaMap?.dispose();
    material.map?.dispose();
    material.map = new CanvasTexture(words);
    material.needsUpdate = true;
    wall.scale.set(frame.width + pad * 2, frame.height + pad * 2, 1);
    letters = { x: frame.left + frame.width / 2, y: frame.top + window.scrollY + frame.height / 2, bottom: frame.bottom + window.scrollY };
    wall.visible = true;
  };
  let letters = { x: 0, y: 0, bottom: 0 };

  let vw = 1, vh = 1, flight: Flight = { knots: [], poses: [], heroEnd: 1 }, loop: ReturnType<typeof heroLoop> | null = null, heroSize = 180;
  const measure = () => {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    camera.aspect = vw / vh;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(vh / 2 / DISTANCE));
    camera.updateProjectionMatrix();
    flight = plan(vw, vh);
    readLetters();
    loop = document.querySelector("[data-hero]") ? heroLoop(vw, vh, document.querySelector("[data-letters]")?.getBoundingClientRect(), vw < 768) : null;
    heroSize = vw < 768 ? vw * 0.27 : MathUtils.clamp(vw * 0.125, 130, 215);
  };

  const spot = new Vector3(), at = new Vector3(), before = new Vector3(), speed = new Vector3(), heading = new Vector3(0.62, 0.78, 0).normalize(), wanted = new Vector3(), side = new Vector3(), out = new Vector3(), up = new Vector3(0, 0, 1);
  const basis = new Matrix4(), turn = new Quaternion(), aim = new Vector2(), now: Knot = { s: 0, x: 0, y: 0, z: 0, size: 100, dark: 1 };
  let way = 0, first = true, roll = 0, size = 150, scroll = 0;
  return {
    scene, camera, measure,
    /** Where it is, in pixels of the window. */
    get position() { return { x: at.x + vw / 2, y: vh / 2 - at.y, size }; },
    point(x: number, y: number) { aim.set(x, y); },
    update(time: number, dt: number) {
      clock.value = time;
      const top = window.scrollY;
      scroll = first ? top : scroll + (top - scroll) * Math.min(1, dt * 7);
      fly(flight, scroll, now);
      // Leaving the hero: the circle melts into the flight along the page
      const free = loop ? 1 - smooth((scroll - flight.heroEnd * 0.12) / (flight.heroEnd * 0.5)) : 0;
      let x = now.x, y = now.y + (scroll - top) * 0, z = now.z, dark = now.dark;
      size = now.size;
      if (loop && free > 0) {
        way += dt * (loop.length / 17) * (0.35 + 0.65 * free);
        loop.at(way, spot);
        x += (spot.x - x) * free;
        y += (spot.y - top - y) * free;
        z += (spot.z - z) * free;
        size += (heroSize - size) * free;
        dark += (1 - dark) * free;
      }
      let calm = 0;
      let pose: Pose | null = null;
      for (const p of flight.poses) { const near = smooth(1 - Math.abs(scroll - p.s) / p.reach); if (near > calm) { calm = near; pose = p; } }
      const rest = pose?.rest ? calm : 0;
      x += (Math.sin(time * 0.9) * 9 + aim.x * 16) * (1 - rest) * (1 - free * 0.5);
      y += (Math.sin(time * 1.3 + 1) * 11 + aim.y * 10) * (1 - rest) * (1 - free * 0.5);
      at.set(x - vw / 2, vh / 2 - y, z);
      if (first) { before.copy(at); tail.forEach((p) => p.copy(at)); first = false; }

      // It points where it flies; standing still it keeps its nose where it was
      speed.lerp(wanted.copy(at).sub(before).divideScalar(Math.max(dt, 0.001)), Math.min(1, dt * 9));
      before.copy(at);
      const pace = speed.length();
      if (pace > 30) heading.lerp(wanted.copy(speed).divideScalar(pace), Math.min(1, dt * Math.min(5, pace / 45)) * (1 - calm)).normalize();
      if (pose && calm > 0) heading.lerp(wanted.set(pose.x, pose.y, 0).normalize(), Math.min(1, dt * 7 * calm + (rest > 0.96 ? 1 : 0))).normalize();
      side.crossVectors(heading, up);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize();
      out.crossVectors(side, heading);
      turn.setFromRotationMatrix(basis.makeBasis(side, heading, out));
      if (craft.quaternion.lengthSq() < 0.5) craft.quaternion.copy(turn);
      const bank = MathUtils.clamp(speed.x / 620, -1.1, 1.1);
      roll += (bank - roll) * Math.min(1, dt * 3);
      craft.quaternion.copy(turn);
      craft.rotateY((0.5 + roll + Math.sin(time * 0.6) * 0.22) * (1 - rest) + rest * 0.22);
      craft.position.copy(at);
      craft.scale.setScalar(size);
      const push = MathUtils.clamp(0.55 + pace / 700, 0.55, 1.5) * (1 - rest);
      power.value = 0.95 * (1 - rest);
      for (const p of plumes) { p.visible = push > 0.02; p.scale.set(1, push * (0.93 + 0.07 * Math.sin(time * 23)), 1); }

      light.value = (0.35 + Math.min(0.65, pace / 420)) * (1 - rest);
      tint.lerpColors(onLight, onDark, MathUtils.clamp(dark, 0, 1));
      tail[0].copy(at).addScaledVector(heading, -size * 0.52);
      const follow = 1 - Math.exp(-dt * 46);
      for (let i = 1; i < TAIL; i++) tail[i].lerp(tail[i - 1], follow);
      for (let i = 0; i < TAIL; i++) {
        const p = tail[i], q = tail[Math.min(TAIL - 1, i + 1)], r = tail[Math.max(0, i - 1)];
        let nx = -(r.y - q.y), ny = r.x - q.x;
        const l = Math.hypot(nx, ny) || 1, wide = size * 0.062 * (1 - (i / TAIL) * 0.7);
        nx = (nx / l) * wide; ny = (ny / l) * wide;
        positions.setXYZ(i * 2, p.x + nx, p.y + ny, p.z);
        positions.setXYZ(i * 2 + 1, p.x - nx, p.y - ny, p.z);
      }
      positions.needsUpdate = true;
      if (wall.visible) wall.position.set(letters.x - vw / 2, vh / 2 - (letters.y - top), 0);
    },
    dispose() {
      scene.traverse((o) => {
        const { geometry, material } = o as Partial<Mesh>;
        geometry?.dispose();
        for (const m of Array.isArray(material) ? material : material ? [material] : []) m.dispose();
      });
      (wall.material as MeshBasicMaterial).map?.dispose();
    },
  };
}
