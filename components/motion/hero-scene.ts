import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, EdgesGeometry, ExtrudeGeometry, Group,
  HemisphereLight, IcosahedronGeometry, LatheGeometry, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PointLight,
  Points, Scene, ShaderMaterial, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

/**
 * The hero's story in WebGL: thousands of lights are first the TSUE tower (sampled from the real photograph), come apart,
 * and gather as a network of ideas, while the rocket of the logo circles them and leaves the frame when the page scrolls.
 *
 * World units: the camera sees FRAME units of height at z = 0, so the tower lines up with the photograph under the canvas
 * (hero.tsx places it with the same two numbers: x of the centre and share of the height).
 */
const DISTANCE = 10;
const FOV = 35;
const FRAME = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
const PHOTO = 5.5; // height of the photograph in scene units
const SPHERE = 1.72;

const ROTATE = /* glsl */ `
  vec3 turn(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
    float tc = cos(0.38), ts = sin(0.38);
    return vec3(tc * p.x - ts * p.y, ts * p.x + tc * p.y, p.z);
  }`;

const pointsVertex = /* glsl */ `
  uniform float uTime, uMorph, uLaunch, uShow, uPixel;
  uniform vec3 uPointer;
  attribute vec3 aTower;
  attribute vec4 aSeed; // delay, size, phase, brightness
  varying float vLight, vAlpha;
  ${ROTATE}
  void main() {
    float m = smoothstep(aSeed.x * 0.55, aSeed.x * 0.55 + 0.45, uMorph);
    vec3 ball = turn(position, uTime * 0.12);
    ball *= 1.0 + 0.035 * sin(uTime * 0.9 + aSeed.z);
    vec3 p = mix(ball, aTower, m);
    float loose = sin(m * 3.14159);
    float a = loose * (1.1 + aSeed.y);
    p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
    p += loose * 0.55 * vec3(sin(aSeed.z * 3.0 + uTime), cos(aSeed.z * 5.0 + uTime * 0.7), sin(aSeed.z * 7.0));
    p += 0.014 * vec3(sin(uTime + aSeed.z), cos(uTime * 1.3 + aSeed.z * 2.0), 0.0);
    vec2 away = p.xy - uPointer.xy;
    float push = uPointer.z * exp(-dot(away, away) * 3.2);
    p.xy += normalize(away + 0.0001) * push * 0.3;
    p.z += push * 0.6;
    p.y += uLaunch * uLaunch * (1.0 + aSeed.y * 5.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * mix(0.009 + 0.024 * pow(aSeed.y, 5.0), 0.014 + 0.016 * aSeed.y * aSeed.y, m) * (1.0 + push) / -mv.z;
    float facing = mix(smoothstep(-1.9, 1.4, ball.z), 1.0, m);
    vLight = mix(0.35 + 0.65 * aSeed.y, aSeed.w, m);
    float twinkle = 0.82 + 0.18 * sin(uTime * 2.2 + aSeed.z * 9.0);
    vAlpha = uShow * (0.25 + 0.75 * facing) * mix(0.6, 0.3 + 0.7 * aSeed.w, m) * twinkle * (1.0 - smoothstep(0.35, 1.0, uLaunch));
  }`;
const pointsFragment = /* glsl */ `
  varying float vLight, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.18, d) * vAlpha;
    vec3 c = mix(vec3(0.145, 0.537, 1.0), vec3(0.514, 0.788, 0.957), smoothstep(0.25, 0.6, vLight));
    c = mix(c, vec3(0.93, 0.97, 1.0), smoothstep(0.6, 0.95, vLight));
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

const linksVertex = /* glsl */ `
  uniform float uTime;
  attribute vec2 aLink; // position along the link, seed
  varying vec2 vLink;
  varying float vFacing;
  ${ROTATE}
  void main() {
    vec3 p = turn(position, uTime * 0.12);
    vLink = aLink;
    vFacing = smoothstep(-1.6, 1.4, p.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const linksFragment = /* glsl */ `
  uniform float uTime, uShow;
  varying vec2 vLink;
  varying float vFacing;
  void main() {
    float head = fract(uTime * 0.28 + vLink.y);
    float pulse = smoothstep(0.16, 0.0, abs(vLink.x - head * 1.4 + 0.2));
    gl_FragColor = vec4(mix(vec3(0.514, 0.788, 0.957), vec3(1.0), pulse), uShow * (0.12 + 0.6 * vFacing + 0.7 * pulse * vFacing));
  }`;

const ringVertex = /* glsl */ `varying float vA; void main() { vA = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ringFragment = /* glsl */ `
  uniform float uHead, uShow, uTail;
  varying float vA;
  void main() {
    float behind = fract(uHead - vA);
    float tail = pow(1.0 - behind, uTail);
    gl_FragColor = vec4(mix(vec3(0.514, 0.788, 0.957), vec3(1.0), tail), uShow * (0.2 + 0.8 * tail));
  }`;

const flameVertex = /* glsl */ `varying vec2 vUv; uniform float uTime; void main() { vUv = uv; vec3 p = position; p.xz *= 1.0 + 0.12 * sin(uTime * 31.0 + p.y * 14.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const flameFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime, uShow;
  void main() {
    float y = 1.0 - vUv.y;
    float flick = 0.86 + 0.14 * sin(uTime * 24.0 + y * 18.0);
    vec3 c = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.62, 0.24), smoothstep(0.0, 0.55, y));
    c = mix(c, vec3(0.15, 0.54, 1.0), smoothstep(0.55, 1.0, y));
    gl_FragColor = vec4(c, uShow * flick * pow(1.0 - y, 1.4));
  }`;

/** The rocket of the TSUE STATION logo: white body, blue nose, checked band, metal ring, blue fins, two engines. */
function buildRocket(flames: ShaderMaterial) {
  const rocket = new Group();
  const white = new MeshStandardMaterial({ color: "#f4f8fd", roughness: 0.34, metalness: 0.12 });
  const blue = new MeshStandardMaterial({ color: "#0a5cb8", roughness: 0.3, metalness: 0.25 });
  const navy = new MeshStandardMaterial({ color: "#063a80", roughness: 0.4, metalness: 0.2, side: DoubleSide });
  const metal = new MeshStandardMaterial({ color: "#7d8794", roughness: 0.25, metalness: 0.6 });
  const lathe = (points: [number, number][], material: MeshStandardMaterial) => rocket.add(new Mesh(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40), material));
  lathe([[0.1, -0.62], [0.135, -0.5], [0.15, -0.3], [0.155, 0], [0.15, 0.24]], white);
  lathe([[0.153, 0.24], [0.153, 0.275]], metal);
  lathe([[0.15, 0.275], [0.144, 0.36]], white);
  lathe([[0.144, 0.36], [0.132, 0.45]], blue);
  lathe([[0.132, 0.45], [0.122, 0.5]], white);
  lathe([[0.122, 0.5], [0.095, 0.6], [0.055, 0.71], [0.018, 0.79], [0, 0.82]], blue);
  lathe([[0.138, -0.48], [0.146, -0.4]], blue);
  const fin = new Shape();
  fin.moveTo(0, 0.24).quadraticCurveTo(0.17, 0.1, 0.24, -0.1).lineTo(0.25, -0.34).quadraticCurveTo(0.14, -0.2, 0, -0.17);
  const finShape = new ExtrudeGeometry(fin, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
  for (let i = 0; i < 4; i++) {
    const arm = new Group();
    const blade = new Mesh(finShape, i % 2 ? navy : blue);
    blade.position.set(0.125, -0.42, -0.011);
    arm.add(blade);
    arm.rotation.y = (i * Math.PI) / 2;
    rocket.add(arm);
  }
  const plumes: Mesh[] = [];
  for (const x of [-0.05, 0.05]) {
    const engine = new Mesh(new CylinderGeometry(0.036, 0.052, 0.09, 20), metal);
    engine.position.set(x, -0.66, 0);
    const plume = new Mesh(new ConeGeometry(0.05, 0.62, 20, 6, true).rotateX(Math.PI).translate(0, -0.31, 0), flames);
    plume.position.set(x, -0.7, 0);
    plumes.push(plume);
    rocket.add(engine, plume);
  }
  return { rocket, plumes };
}

async function readTower(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 1 = tower, 0 = network. Starts as the tower, so it takes over from the photograph without a jump. */
const CYCLE = 19;
const morphAt = (time: number) => {
  const t = time % CYCLE;
  return t < 9 ? 1 - smooth(2.2, 5.4, t) : smooth(12.5, 16.4, t);
};

export type HeroScene = { play: () => void; pause: () => void; setScroll: (p: number) => void; dispose: () => void };

export async function createHeroScene(canvas: HTMLCanvasElement, { tower, small, onTower, onWeak }: { tower: string | null; small: boolean; onTower: (m: number) => void; onWeak: () => void }): Promise<HeroScene> {
  const map = tower ? await readTower(tower) : null;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 40);
  camera.position.z = DISTANCE;
  const world = new Group();
  scene.add(world);

  // ---- particles
  const count = small ? 5200 : 15000;
  const ball = new Float32Array(count * 3), place = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  const pixels: number[] = [];
  if (map) for (let i = 0; i < map.width * map.height; i++) if (map.data[i * 4] > 12) pixels.push(i);
  for (let i = 0; i < count; i++) {
    // Most on the shell, the rest inside: a globe with a glowing core
    const y = 1 - 2 * Math.random(), a = Math.random() * Math.PI * 2, flat = Math.sqrt(1 - y * y);
    const r = SPHERE * (Math.random() < 0.8 ? 0.98 + Math.random() * 0.03 : Math.pow(Math.random(), 0.5));
    ball.set([Math.cos(a) * flat * r, y * r, Math.sin(a) * flat * r], i * 3);
    let level = Math.random(), up = 0;
    if (map) {
      let pick = 0;
      do pick = pixels[(Math.random() * pixels.length) | 0]; while (Math.random() > Math.pow(map.data[pick * 4] / 255, 1.25));
      const px = (pick % map.width) + Math.random(), py = Math.floor(pick / map.width) + Math.random();
      level = map.data[pick * 4] / 255;
      up = 1 - py / map.height;
      place.set([(px / map.width - 0.5) * PHOTO * 1.5, (0.5 - py / map.height) * PHOTO, (Math.random() - 0.5) * 0.28], i * 3);
    }
    seed.set([0.62 * up + 0.38 * Math.random(), Math.random(), Math.random() * Math.PI * 2, level], i * 4); // the tower is built from the ground up
  }
  const cloud = new BufferGeometry();
  cloud.setAttribute("position", new BufferAttribute(ball, 3));
  cloud.setAttribute("aTower", new BufferAttribute(place, 3));
  cloud.setAttribute("aSeed", new BufferAttribute(seed, 4));
  const glow = { transparent: true, depthWrite: false, blending: AdditiveBlending };
  const pointsMaterial = new ShaderMaterial({ ...glow, vertexShader: pointsVertex, fragmentShader: pointsFragment, uniforms: { uTime: { value: 0 }, uMorph: { value: map ? 1 : 0 }, uLaunch: { value: 0 }, uShow: { value: 0 }, uPixel: { value: 1 }, uPointer: { value: new Vector3(9, 9, 0) } } });
  const points = new Points(cloud, pointsMaterial);
  points.frustumCulled = false;
  world.add(points);

  // ---- network of ideas: every node is linked to its nearest neighbours
  const nodes = Array.from({ length: small ? 46 : 84 }, (_, i, all = small ? 46 : 84) => {
    const y = 1 - ((i + 0.5) / all) * 2, a = i * 2.39996, flat = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(a) * flat, y, Math.sin(a) * flat).multiplyScalar(SPHERE * (0.94 + 0.12 * Math.random()));
  });
  const ends: number[] = [], along: number[] = [], linked = new Set<string>();
  nodes.forEach((n, i) => {
    const near = nodes.map((o, j) => [j, n.distanceTo(o)]).sort((a, b) => a[1] - b[1]).slice(1, 4);
    for (const [j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (linked.has(key)) continue;
      linked.add(key);
      const s = Math.random();
      ends.push(n.x, n.y, n.z, nodes[j].x, nodes[j].y, nodes[j].z);
      along.push(0, s, 1, s);
    }
  });
  const web = new BufferGeometry();
  web.setAttribute("position", new BufferAttribute(new Float32Array(ends), 3));
  web.setAttribute("aLink", new BufferAttribute(new Float32Array(along), 2));
  const linksMaterial = new ShaderMaterial({ ...glow, vertexShader: linksVertex, fragmentShader: linksFragment, uniforms: { uTime: { value: 0 }, uShow: { value: 0 } } });
  world.add(new LineSegments(web, linksMaterial));
  const hubs = new BufferGeometry().setFromPoints(nodes);
  const hubsMaterial = new ShaderMaterial({ ...glow, uniforms: { uTime: linksMaterial.uniforms.uTime, uShow: linksMaterial.uniforms.uShow, uPixel: pointsMaterial.uniforms.uPixel },
    vertexShader: `uniform float uTime, uPixel; varying float vFacing; ${ROTATE} void main() { vec4 mv = modelViewMatrix * vec4(turn(position, uTime * 0.12), 1.0); vFacing = smoothstep(-11.5, -8.6, mv.z); gl_Position = projectionMatrix * mv; gl_PointSize = uPixel * 0.075 / -mv.z; }`,
    fragmentShader: `uniform float uShow; varying float vFacing; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.93, 0.97, 1.0, uShow * vFacing * (smoothstep(0.2, 0.14, d) + 0.35 * smoothstep(0.5, 0.1, d))); }` });
  world.add(new Points(hubs, hubsMaterial));

  // ---- orbits; the first one carries the rocket and glows behind it
  const orbits = [
    { r: 2.62, tilt: [-1.13, 0.3], speed: 0.062, tail: 5, w: 0.009 },
    { r: 2.18, tilt: [-1.3, -0.5], speed: -0.045, tail: 9, w: 0.006 },
    { r: 3.05, tilt: [-1.36, 0.1], speed: 0.03, tail: 14, w: 0.005 },
  ].map((o) => {
    if (small) o.r *= 0.8; // a phone is narrow: keep the rocket in the frame
    const material = new ShaderMaterial({ ...glow, vertexShader: ringVertex, fragmentShader: ringFragment, uniforms: { uHead: { value: 0 }, uShow: { value: 0 }, uTail: { value: o.tail } } });
    const ring = new Mesh(new TorusGeometry(o.r, o.w, 5, small ? 120 : 200), material);
    ring.rotation.set(o.tilt[0], o.tilt[1], 0);
    ring.updateMatrix();
    world.add(ring);
    return { ...o, material, ring, moon: null as Mesh | null };
  });
  const moonMaterial = new MeshStandardMaterial({ color: "#83c9f4", emissive: "#2589ff", emissiveIntensity: 0.6, roughness: 0.4 });
  for (const o of orbits.slice(1)) {
    o.moon = new Mesh(new SphereGeometry(o.r > 3 ? 0.05 : 0.07, 16, 12), moonMaterial);
    world.add(o.moon);
  }

  // ---- drifting wireframe solids
  const wire = new LineBasicMaterial({ color: new Color("#83c9f4"), transparent: true, opacity: 0.4 });
  const solids = ([[new IcosahedronGeometry(0.2), -2.75, 1.5, -1], [new OctahedronGeometry(0.17), 2.7, -1.15, 0.6], [new IcosahedronGeometry(0.11), 2.2, 1.95, -0.6]] as const).map(([shape, x, y, z]) => {
    const solid = new LineSegments(new EdgesGeometry(shape), wire);
    solid.position.set(x, y, z);
    shape.dispose();
    world.add(solid);
    return { solid, y };
  });

  // ---- rocket and light
  const flames = new ShaderMaterial({ ...glow, side: DoubleSide, vertexShader: flameVertex, fragmentShader: flameFragment, uniforms: { uTime: { value: 0 }, uShow: { value: 0.95 } } });
  const { rocket, plumes } = buildRocket(flames);
  world.add(rocket);
  const key = new DirectionalLight("#ffffff", 2.6);
  key.position.set(-4, 5, 6);
  const rim = new DirectionalLight("#5fb2ff", 1.8);
  rim.position.set(5, -2, -3);
  const engineLight = new PointLight("#ffb46a", 1.4, 3);
  engineLight.position.y = -0.95;
  rocket.add(engineLight);
  scene.add(new HemisphereLight("#dcecff", "#0a3a7a", 1.5), key, rim);

  // ---- layout
  let unit = 1;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = window.innerWidth >= 1024;
    const share = wide ? 0.872 : 0.5; // same numbers as .hero-photo in globals.css
    unit = (share * FRAME) / PHOTO;
    world.scale.setScalar(unit);
    world.position.set(wide ? 0.23 * FRAME * camera.aspect : 0, -FRAME / 2 + (PHOTO / 2) * unit, 0);
    pointsMaterial.uniforms.uPixel.value = (renderer.domElement.height / (2 * Math.tan((FOV * Math.PI) / 360))) * (wide ? 1 : 1.15);
  };
  let ratio = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  // ---- pointer (mouse only; a finger is scrolling)
  const aim = new Vector2(), tilt = new Vector2(), hit = new Vector3(9, 9, 0);
  let near = 0;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    aim.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    hit.set(((aim.x * FRAME * camera.aspect) / 2 - world.position.x) / unit, ((aim.y * FRAME) / 2 - world.position.y) / unit, 0);
    near = e.clientY < box.bottom ? 1 : 0;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  // ---- frame
  const spot = new Vector3(), ahead = new Vector3(), up = new Vector3(0, 1, 0), exit = new Vector3();
  const onOrbit = (o: (typeof orbits)[number], turns: number, out: Vector3) => {
    const a = turns * Math.PI * 2;
    return out.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0).applyEuler(o.ring.rotation);
  };
  let time = 0, last = 0, raf = 0, scroll = 0, target = 0, slow = 0, shown = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    // Give up resolution first, then particles, then the scene itself, when the device cannot keep up
    slow = now - last > 24 ? slow + 1 : Math.max(0, slow - 0.5);
    last = now;
    if (slow > 45) {
      slow = 0;
      if (ratio > 1) {
        ratio = Math.max(1, ratio - 0.4);
        renderer.setPixelRatio(ratio);
        resize();
      } else if (cloud.drawRange.count > 2500) cloud.setDrawRange(0, Math.max(2500, Math.min(cloud.drawRange.count, count) >> 1));
      else return onWeak();
    }
    time += dt;
    shown = Math.min(1, shown + dt / 1.2);
    scroll += (target - scroll) * Math.min(1, dt * 7);
    tilt.lerp(aim, Math.min(1, dt * 3));
    const m = map ? morphAt(time) : 0;
    const launch = smooth(0.05, 0.95, scroll);

    const u = pointsMaterial.uniforms;
    u.uTime.value = linksMaterial.uniforms.uTime.value = flames.uniforms.uTime.value = time;
    u.uMorph.value = m;
    u.uLaunch.value = launch;
    u.uShow.value = shown;
    const p = u.uPointer.value as Vector3;
    p.x += (hit.x - p.x) * Math.min(1, dt * 9);
    p.y += (hit.y - p.y) * Math.min(1, dt * 9);
    p.z += (near - p.z) * Math.min(1, dt * 4);
    linksMaterial.uniforms.uShow.value = shown * (1 - smooth(0, 0.35, m)) * (1 - launch);
    onTower(m * (1 - launch));

    // While it is the tower the scene faces the viewer, so it stays on the photograph
    world.rotation.set(-tilt.y * (0.07 + 0.1 * (1 - m)), tilt.x * (0.1 + 0.16 * (1 - m)) + Math.sin(time * 0.25) * 0.1 * (1 - m), 0);

    for (const o of orbits) {
      const turns = 0.62 + time * o.speed;
      o.material.uniforms.uHead.value = o.speed > 0 ? turns : -turns;
      o.material.uniforms.uShow.value = shown * (1 - launch);
      if (o.moon) onOrbit(o, turns, o.moon.position);
    }
    const lead = orbits[0], turns = 0.62 + time * lead.speed;
    onOrbit(lead, turns, spot);
    onOrbit(lead, turns + 0.004, ahead).sub(spot).normalize();
    exit.set(1.1, 1.2 + launch * 4.2, 1.6);
    spot.lerp(exit, launch);
    ahead.setZ(ahead.z * 0.3).normalize(); // shows its side, not its nose, where the orbit turns
    ahead.lerp(up, smooth(0, 0.5, launch)).normalize();
    rocket.position.copy(spot);
    rocket.quaternion.setFromUnitVectors(up, ahead);
    rocket.rotateY(time * 0.5);
    rocket.scale.setScalar((0.2 + 0.8 * smooth(0, 1, shown)) * (1.02 + launch * 0.35));
    for (const plume of plumes) plume.scale.set(1 + launch * 0.6, 0.85 + 0.12 * Math.sin(time * 19) + launch * 1.8, 1 + launch * 0.6);
    solids.forEach(({ solid, y }, i) => {
      solid.rotation.set(time * 0.2 + i, time * 0.27, 0);
      solid.position.y = y + Math.sin(time * 0.5 + i * 2) * 0.16;
    });
    wire.opacity = 0.42 * shown * (1 - launch);
    renderer.render(scene, camera);
  };

  // Rings run against their direction when the speed is negative: mirror the uv so the tail stays behind
  for (const o of orbits) if (o.speed < 0) {
    const uv = o.ring.geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  }
  await renderer.compileAsync(scene, camera);

  return {
    play() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    setScroll(p) {
      target = p;
    },
    dispose() {
      cancelAnimationFrame(raf);
      watcher.disconnect();
      window.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        const { geometry, material } = o as Partial<Mesh>;
        geometry?.dispose();
        for (const x of Array.isArray(material) ? material : material ? [material] : []) x.dispose();
      });
      renderer.dispose();
    },
  };
}
