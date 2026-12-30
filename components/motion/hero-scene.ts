import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide, ExtrudeGeometry, Group,
  HemisphereLight, LatheGeometry, LinearFilter, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PointLight, Points, RedFormat, Scene,
  ShaderMaterial, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

/**
 * The hero in WebGL: the Earth with its real coastlines (Natural Earth, see scripts/make-globe.mjs), routes leaving
 * Tashkent, and the rocket of the logo on an elliptical orbit that really passes in front of and behind the globe.
 *
 * Units: the globe has radius 1. Where it stands on the page and how large it is comes from the still picture under the
 * canvas ([data-globe] in hero.tsx, a square of FRAME units), so CSS alone decides the layout.
 */
export const FRAME = 3.8;
const DISTANCE = 7;
const EARTH_TURN = 44; // seconds
const ORBIT_TIME = 13;
const ORBIT = { a: 1.5, b: 1.3 };
const START = { lon: 58, orbit: 0.86 }; // the still picture shows this moment

const rad = Math.PI / 180;
const onGlobe = (lon: number, lat: number, r = 1) => new Vector3(Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)).multiplyScalar(r);

const facingVertex = /* glsl */ `
  varying float vFacing;
  float facing(vec3 p) { vec4 mv = modelViewMatrix * vec4(p, 1.0); return dot(normalize(normalMatrix * p), normalize(-mv.xyz)); }`;

const lineVertex = /* glsl */ `${facingVertex} void main() { vFacing = facing(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const lineFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uFront, uBack, uShow; varying float vFacing;
  void main() {
    float a = uBack > 0.0 ? uBack * smoothstep(0.0, -0.4, vFacing) : uFront * smoothstep(0.0, 0.3, vFacing);
    gl_FragColor = vec4(uColor, a * uShow);
  }`;

const surfaceVertex = /* glsl */ `varying vec3 vPoint, vNormal, vView; void main() { vPoint = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vNormal = normalize(normalMatrix * position); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const surfaceFragment = /* glsl */ `
  uniform sampler2D uLand; uniform float uShow;
  varying vec3 vPoint, vNormal, vView;
  void main() {
    vec3 p = normalize(vPoint);
    float lon = atan(p.x, p.z), lat = asin(clamp(p.y, -1.0, 1.0));
    float land = smoothstep(0.35, 0.65, texture2D(uLand, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).r);
    vec3 n = normalize(vNormal);
    float light = clamp(dot(n, normalize(vec3(-0.55, 0.6, 0.75))), 0.0, 1.0);
    float rim = pow(1.0 - clamp(dot(n, normalize(vView)), 0.0, 1.0), 2.6);
    vec3 ocean = mix(vec3(0.008, 0.075, 0.2), vec3(0.01, 0.2, 0.46), light);
    vec3 ground = mix(vec3(0.03, 0.26, 0.56), vec3(0.3, 0.66, 0.95), light * light);
    vec3 c = mix(ocean, ground, land) + rim * vec3(0.2, 0.5, 0.85);
    gl_FragColor = vec4(c, uShow * mix(0.46 + 0.44 * rim, 0.84, land));
    #include <colorspace_fragment>
  }`;

const airFragment = /* glsl */ `
  uniform float uShow; varying vec3 vPoint, vNormal, vView;
  void main() { float d = clamp(-dot(normalize(vNormal), normalize(vView)), 0.0, 1.0); gl_FragColor = vec4(0.32, 0.66, 1.0, uShow * 0.75 * pow(smoothstep(0.0, 0.62, d), 2.2)); }`;

const routeVertex = /* glsl */ `attribute vec2 aRoute; varying vec2 vRoute; void main() { vRoute = aRoute; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const routeFragment = /* glsl */ `
  uniform float uTime, uShow; varying vec2 vRoute;
  void main() {
    float head = fract(uTime * 0.16 + vRoute.y) * 1.5;
    float behind = head - vRoute.x;
    float pulse = behind > 0.0 ? exp(-behind * 9.0) : 0.0;
    gl_FragColor = vec4(mix(vec3(0.5, 0.79, 0.96), vec3(1.0), pulse), uShow * (0.2 + 0.8 * pulse));
  }`;

const cityVertex = /* glsl */ `
  uniform float uPixel, uTime; attribute vec2 aCity; varying float vFacing, vBeat;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = smoothstep(0.02, 0.3, dot(normalize(normalMatrix * position), normalize(-mv.xyz)));
    vBeat = fract(uTime * 0.42 + aCity.y);
    gl_Position = projectionMatrix * mv; gl_PointSize = uPixel * aCity.x / -mv.z;
  }`;
const cityFragment = /* glsl */ `
  uniform float uShow; varying float vFacing, vBeat;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.26, 0.16, d), wave = smoothstep(0.1, 0.0, abs(d - (0.2 + 0.78 * vBeat))) * (1.0 - vBeat);
    gl_FragColor = vec4(0.93, 0.975, 1.0, uShow * vFacing * max(core, 0.7 * wave));
  }`;

const trailVertex = /* glsl */ `varying float vA; void main() { vA = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const trailFragment = /* glsl */ `
  uniform float uHead, uShow; varying float vA;
  void main() { float tail = pow(1.0 - fract(uHead - vA), 4.0); gl_FragColor = vec4(mix(vec3(0.32, 0.66, 1.0), vec3(0.95, 0.985, 1.0), tail), uShow * (0.16 + 0.84 * tail)); }`;

const flameVertex = /* glsl */ `varying vec2 vUv; uniform float uTime; void main() { vUv = uv; vec3 p = position; p.xz *= 1.0 + 0.1 * sin(uTime * 31.0 + p.y * 40.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const flameFragment = /* glsl */ `
  varying vec2 vUv; uniform float uTime, uShow;
  void main() { float y = 1.0 - vUv.y; vec3 c = mix(vec3(1.0), vec3(0.42, 0.76, 1.0), smoothstep(0.0, 0.5, y)); gl_FragColor = vec4(c, uShow * (0.88 + 0.12 * sin(uTime * 24.0 + y * 18.0)) * pow(1.0 - y, 1.6)); }`;

const sparkVertex = /* glsl */ `uniform float uPixel; attribute float aAge; varying float vAge; void main() { vAge = aAge; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPixel * mix(0.05, 0.018, aAge) / -mv.z; }`;
const sparkFragment = /* glsl */ `uniform float uShow; varying float vAge; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.35, 0.7, 1.0), vAge), uShow * smoothstep(0.5, 0.05, d) * 0.75 * (1.0 - vAge) * (1.0 - vAge)); }`;

/**
 * The rocket of the TSUE STATION logo in three dimensions, 1 unit from nose to nozzles. Proportions were measured on the
 * artwork (public/brand/logo-symbol.png): widest at 28% of the length, chequered band, metal ring, swept fins with a
 * hollow trailing edge, two engines.
 */
function buildRocket(flames: ShaderMaterial) {
  const rocket = new Group();
  const solid = { transparent: true } as const; // drawn after the glass of the globe, still hidden behind it
  const white = new MeshStandardMaterial({ ...solid, color: "#f3f7fc", roughness: 0.32, metalness: 0.1 });
  const blue = new MeshStandardMaterial({ ...solid, color: "#0b57a8", roughness: 0.26, metalness: 0.25 });
  const navy = new MeshStandardMaterial({ ...solid, color: "#0a4488", roughness: 0.34, metalness: 0.2, side: DoubleSide });
  const metal = new MeshStandardMaterial({ ...solid, color: "#8b8782", roughness: 0.28, metalness: 0.55 });
  const lathe = (points: [number, number][], material: MeshStandardMaterial) => rocket.add(new Mesh(new LatheGeometry(points.map(([d, r]) => new Vector2(r, 0.5 - d)).reverse(), 48), material));
  // [distance from the nose, radius]
  lathe([[0, 0], [0.03, 0.013], [0.06, 0.027], [0.1, 0.044], [0.14, 0.058]], blue);
  lathe([[0.14, 0.058], [0.18, 0.069]], white);
  lathe([[0.18, 0.069], [0.21, 0.0755], [0.245, 0.081]], blue);
  lathe([[0.245, 0.081], [0.31, 0.0855]], white);
  lathe([[0.31, 0.087], [0.342, 0.0875]], metal);
  lathe([[0.342, 0.086], [0.45, 0.082], [0.6, 0.0755], [0.78, 0.069], [0.93, 0.063]], white);
  lathe([[0.93, 0.06], [0.955, 0.052]], metal);
  for (let i = 0; i < 3; i++) {
    const part = { start: (i * 2 * Math.PI) / 3 + 0.4, size: 0.5 };
    rocket.add(new Mesh(new CylinderGeometry(0.0705, 0.0815, 0.062, 10, 1, true, part.start, part.size).translate(0, 0.5 - 0.2125, 0), white));
    rocket.add(new Mesh(new CylinderGeometry(0.0702, 0.0668, 0.07, 10, 1, true, part.start + 0.8, part.size + 0.4).translate(0, 0.5 - 0.835, 0), blue));
  }
  const fin = new Shape();
  fin.moveTo(0, 0).lineTo(0.118, -0.165).lineTo(0.112, -0.37).quadraticCurveTo(0.085, -0.285, 0, -0.262).closePath();
  const blade = new ExtrudeGeometry(fin, { depth: 0.009, bevelEnabled: true, bevelSize: 0.0035, bevelThickness: 0.0035, bevelSegments: 2 });
  for (let i = 0; i < 4; i++) {
    const arm = new Group();
    const mesh = new Mesh(blade, i % 2 ? navy : blue);
    mesh.position.set(0.058, 0.5 - 0.665, -0.0045);
    arm.add(mesh);
    arm.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    rocket.add(arm);
  }
  const plumes: Mesh[] = [];
  for (const x of [-0.026, 0.026]) {
    const engine = new Mesh(new CylinderGeometry(0.018, 0.027, 0.05, 20), metal);
    engine.position.set(x, -0.475, 0);
    const plume = new Mesh(new ConeGeometry(0.027, 0.34, 20, 6, true).rotateX(Math.PI).translate(0, -0.17, 0), flames);
    plume.position.set(x, -0.497, 0);
    plumes.push(plume);
    rocket.add(engine, plume);
  }
  rocket.traverse((o) => { o.renderOrder = 6; });
  return { rocket, plumes };
}

async function readCoast() {
  const answer = await fetch("/globe/coast.bin");
  if (!answer.ok) throw new Error("coastlines");
  const data = new Int16Array(await answer.arrayBuffer());
  const lines = data[0], points: number[] = [];
  let at = 1 + lines;
  for (let i = 0; i < lines; i++) {
    const n = data[1 + i];
    let last: Vector3 | null = null;
    for (let k = 0; k < n; k++, at += 2) {
      const p = onGlobe(data[at] / 182, data[at + 1] / 182, 1.002);
      if (last) points.push(last.x, last.y, last.z, p.x, p.y, p.z);
      last = p;
    }
  }
  return new Float32Array(points);
}

async function readLand() {
  const image = new Image();
  image.src = "/globe/land.webp";
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
  const mask = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) mask[(height - 1 - y) * width + x] = data[(y * width + x) * 4];
  const texture = new DataTexture(mask, width, height, RedFormat);
  texture.magFilter = texture.minFilter = LinearFilter; // no mipmaps: they would draw a seam at 180°
  texture.needsUpdate = true;
  return texture;
}

/** Longitude, latitude. The first one is Tashkent. */
const CITIES: [number, number][] = [[69.24, 41.3], [-0.13, 51.5], [13.4, 52.5], [28.97, 41], [55.27, 25.2], [77.2, 28.6], [116.4, 39.9], [127, 37.6], [139.7, 35.7], [103.8, 1.35], [-74, 40.7], [-122.4, 37.8], [151.2, -33.9], [-46.6, -23.5], [36.8, -1.3], [2.35, 48.9]];
const ROUTES = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 9], [0, 15], [8, 7], [9, 12], [1, 10], [10, 11], [10, 13], [4, 14], [11, 8], [5, 9]] as const;

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export type HeroScene = { play: () => void; pause: () => void; setScroll: (p: number) => void; dispose: () => void };

export async function createHeroScene(canvas: HTMLCanvasElement, { small, place, onWeak }: { small: boolean; place: HTMLElement; onWeak: () => void }): Promise<HeroScene> {
  const [coast, land] = await Promise.all([readCoast(), readLand()]);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.z = DISTANCE;
  const world = new Group();
  scene.add(world);
  const show = { value: 0 }, clock = { value: 0 }, pixel = { value: 1 };
  const glow = { transparent: true, depthWrite: false, blending: AdditiveBlending };

  // ---- Earth
  const axis = new Group();
  axis.rotation.set(0.42, 0, -0.2);
  const earth = new Group();
  axis.add(earth);
  world.add(axis);
  const ball = new SphereGeometry(1, small ? 64 : 96, small ? 40 : 64);
  const solid = new Mesh(ball, new MeshBasicMaterial({ colorWrite: false }));
  solid.scale.setScalar(0.992);
  solid.renderOrder = -1;
  const surface = new Mesh(ball, new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: surfaceVertex, fragmentShader: surfaceFragment, uniforms: { uLand: { value: land }, uShow: show } }));
  surface.renderOrder = 2;
  const air = new Mesh(ball, new ShaderMaterial({ ...glow, side: BackSide, vertexShader: surfaceVertex, fragmentShader: airFragment, uniforms: { uShow: show } }));
  air.scale.setScalar(1.13);
  air.renderOrder = 1;
  earth.add(solid, surface);
  world.add(air);

  const coastShape = new BufferGeometry();
  coastShape.setAttribute("position", new BufferAttribute(coast, 3));
  const grid: number[] = [];
  const arc = (from: [number, number], to: [number, number]) => { const p = onGlobe(...from, 1.001), q = onGlobe(...to, 1.001); grid.push(p.x, p.y, p.z, q.x, q.y, q.z); };
  for (let lon = -180; lon < 180; lon += 15) for (let lat = -75; lat < 75; lat += 5) arc([lon, lat], [lon, lat + 5]);
  for (let lat = -75; lat <= 75; lat += 15) for (let lon = -180; lon < 180; lon += 5) arc([lon, lat], [lon + 5, lat]);
  const gridShape = new BufferGeometry();
  gridShape.setAttribute("position", new BufferAttribute(new Float32Array(grid), 3));
  const lines = (shape: BufferGeometry, color: [number, number, number], front: number, back: number) => {
    const mesh = new LineSegments(shape, new ShaderMaterial({ ...glow, depthTest: !back, vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: { uColor: { value: new Vector3(...color) }, uFront: { value: front }, uBack: { value: back }, uShow: show } }));
    mesh.renderOrder = back ? 0 : 3;
    earth.add(mesh);
  };
  lines(coastShape, [0.55, 0.82, 1], 0, 0.2); // the far side, seen through the ocean
  lines(gridShape, [0.42, 0.72, 0.98], 0.26, 0);
  lines(coastShape, [0.86, 0.95, 1], 0.95, 0);

  // ---- routes and cities
  const along: number[] = [], info: number[] = [];
  const steps = small ? 28 : 44;
  ROUTES.forEach(([i, j], k) => {
    const p = onGlobe(...CITIES[i]), q = onGlobe(...CITIES[j]), angle = p.angleTo(q);
    const at = (t: number) => p.clone().multiplyScalar(Math.sin((1 - t) * angle)).add(q.clone().multiplyScalar(Math.sin(t * angle))).normalize().multiplyScalar(1.004 + Math.sin(t * Math.PI) * 0.17 * Math.min(1.4, angle));
    for (let s = 0; s < steps; s++) {
      const u = at(s / steps), v = at((s + 1) / steps);
      along.push(u.x, u.y, u.z, v.x, v.y, v.z);
      info.push(s / steps, k * 0.37, (s + 1) / steps, k * 0.37);
    }
  });
  const routes = new BufferGeometry();
  routes.setAttribute("position", new BufferAttribute(new Float32Array(along), 3));
  routes.setAttribute("aRoute", new BufferAttribute(new Float32Array(info), 2));
  const routeMesh = new LineSegments(routes, new ShaderMaterial({ ...glow, vertexShader: routeVertex, fragmentShader: routeFragment, uniforms: { uTime: clock, uShow: show } }));
  routeMesh.renderOrder = 4;
  const cities = new BufferGeometry().setFromPoints(CITIES.map(([lon, lat]) => onGlobe(lon, lat, 1.006)));
  cities.setAttribute("aCity", new BufferAttribute(new Float32Array(CITIES.flatMap((_, i) => [i ? 0.085 : 0.19, i * 0.23])), 2));
  const cityMesh = new Points(cities, new ShaderMaterial({ ...glow, vertexShader: cityVertex, fragmentShader: cityFragment, uniforms: { uTime: clock, uPixel: pixel, uShow: show } }));
  cityMesh.renderOrder = 4;
  earth.add(routeMesh, cityMesh);

  // ---- orbit, trail and rocket
  const plane = new Group();
  plane.rotation.set(-1.2, -0.34, 0);
  world.add(plane);
  const ring = new TorusGeometry(1, 0.0052, 6, small ? 160 : 260);
  ring.scale(ORBIT.a, ORBIT.b, 1);
  const head = { value: 0 };
  const trail = new Mesh(ring, new ShaderMaterial({ ...glow, vertexShader: trailVertex, fragmentShader: trailFragment, uniforms: { uHead: head, uShow: show } }));
  trail.renderOrder = 5;
  plane.add(trail);

  const sparks = small ? 34 : 70;
  const sparkAt = new Float32Array(sparks * 3), sparkAge = new Float32Array(sparks);
  const drift = Array.from({ length: sparks }, () => new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.2));
  const smoke = new BufferGeometry();
  smoke.setAttribute("position", new BufferAttribute(sparkAt, 3));
  smoke.setAttribute("aAge", new BufferAttribute(sparkAge, 1));
  const smokeMesh = new Points(smoke, new ShaderMaterial({ ...glow, vertexShader: sparkVertex, fragmentShader: sparkFragment, uniforms: { uPixel: pixel, uShow: show } }));
  smokeMesh.frustumCulled = false;
  smokeMesh.renderOrder = 5;
  plane.add(smokeMesh);

  const flames = new ShaderMaterial({ ...glow, side: DoubleSide, vertexShader: flameVertex, fragmentShader: flameFragment, uniforms: { uTime: clock, uShow: show } });
  const { rocket, plumes } = buildRocket(flames);
  rocket.scale.setScalar(small ? 0.8 : 0.72);
  rocket.matrixAutoUpdate = true;
  plane.add(rocket);
  const key = new DirectionalLight("#ffffff", 2.7);
  key.position.set(-4, 5, 6);
  const rim = new DirectionalLight("#6db9ff", 2);
  rim.position.set(5, -3, -2);
  const engine = new PointLight("#8fd0ff", 0.5, 1.2);
  engine.position.y = -0.66;
  rocket.add(engine);
  scene.add(new HemisphereLight("#e4f0ff", "#0b3c7c", 1.6), key, rim);

  /** Angle on the ellipse; the rocket hurries past the viewer and takes its time behind the Earth. No reset: it is periodic. */
  const angle = (u: number) => u * Math.PI * 2 + 0.34 * Math.sin(u * Math.PI * 2 + 0.6);
  const orbit = (u: number, out: Vector3) => { const a = angle(u); return out.set(Math.cos(a) * ORBIT.a, Math.sin(a) * ORBIT.b, 0); };

  // ---- layout
  let ratio = Math.min(window.devicePixelRatio, small ? 1.6 : 1.75);
  const resize = () => {
    const box = canvas.getBoundingClientRect(), spot = place.getBoundingClientRect();
    if (!box.width || !box.height || !spot.width) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(box.width, box.height, false);
    // As many pixels per unit as the still picture has; the view is shifted, not turned, so the globe stays round
    const unit = spot.width / FRAME;
    camera.fov = (2 * Math.atan(box.height / unit / 2 / DISTANCE)) / rad;
    camera.aspect = box.width / box.height;
    camera.setViewOffset(box.width, box.height, box.left + box.width / 2 - (spot.left + spot.width / 2), box.top + box.height / 2 - (spot.top + spot.height / 2), box.width, box.height);
    pixel.value = unit * DISTANCE * ratio;
  };
  resize();
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  watcher.observe(place);

  // ---- pointer (mouse only; a finger is scrolling)
  const aim = new Vector2(), look = new Vector2();
  const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") aim.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); };
  window.addEventListener("pointermove", onMove, { passive: true });

  // ---- frame
  const spot = new Vector3(), next = new Vector3(), side = new Vector3(), out = new Vector3(), basis = new Matrix4();
  let time = 0, last = 0, raf = 0, scroll = 0, target = 0, slow = 0, shown = 0, lean = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    // Give up resolution first, then the scene itself, when the device cannot keep up
    slow = now - last > 24 ? slow + 1 : Math.max(0, slow - 0.5);
    last = now;
    if (slow > 50) {
      slow = 0;
      if (ratio <= 0.8) return onWeak();
      ratio = Math.max(0.8, ratio - 0.4);
      resize();
    }
    time += dt;
    shown = Math.min(1, shown + dt / 0.9);
    show.value = smooth(shown);
    clock.value = time;
    scroll += (target - scroll) * Math.min(1, dt * 7);
    look.lerp(aim, Math.min(1, dt * 2.4));

    camera.position.set(look.x * 0.42, -look.y * 0.3 + scroll * 1.1, DISTANCE - scroll * 0.9);
    camera.lookAt(0, 0, 0);
    earth.rotation.y = -START.lon * rad + (time * Math.PI * 2) / EARTH_TURN;

    const u = START.orbit + time / ORBIT_TIME;
    orbit(u, spot);
    orbit(u + 0.002, next);
    const forward = next.sub(spot), speed = forward.length();
    forward.normalize();
    out.copy(spot).normalize();
    side.crossVectors(forward, out).normalize();
    out.crossVectors(side, forward);
    rocket.quaternion.setFromRotationMatrix(basis.makeBasis(side, forward, out));
    lean += ((speed - 0.0186) * 60 - lean) * Math.min(1, dt * 3); // banks harder where it flies faster
    rocket.rotateY(0.5 + lean + 0.16 * Math.sin(time * 0.9));
    rocket.position.copy(spot);
    head.value = angle(u) / (Math.PI * 2);
    const push = 0.75 + speed * 16;
    for (const plume of plumes) plume.scale.set(1, push * (0.94 + 0.06 * Math.sin(time * 21)), 1);
    for (let i = 0; i < sparks; i++) {
      const age = (i / sparks + time * 0.55) % 1;
      orbit(u - 0.028 - age * 0.085, next).addScaledVector(drift[i], 0.12 + age);
      next.toArray(sparkAt, i * 3);
      sparkAge[i] = age;
    }
    smoke.attributes.position.needsUpdate = smoke.attributes.aAge.needsUpdate = true;
    renderer.render(scene, camera);
  };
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
      land.dispose();
      renderer.dispose();
    },
  };
}
