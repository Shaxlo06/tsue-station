import {
  BufferGeometry, CanvasTexture, CircleGeometry, ConeGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, type BufferAttribute, type Material, type Texture,
} from "three";

/**
 * The aircraft of the TSUE STATION logo as a real machine. Body, blue nose, chequered band, steel ring and the swept blue
 * fins have the proportions of the artwork (public/brand/logo-symbol.png); two of the fins have grown into delta wings, and
 * it has a canopy, intakes and two engines. 1 unit long, nose at +z, up is +y.
 */
const BLUE = "#0c58ae", NAVY = "#083a7c", WHITE = "#eef2f7", STEEL = "#8b8d90", SEAM = "rgba(40,62,92,.42)";

/** [distance from the nose, radius] */
const BODY: [number, number][] = [
  [0, 0.0004], [0.006, 0.0036], [0.02, 0.0094], [0.045, 0.0204], [0.08, 0.0352], [0.115, 0.0482], [0.15, 0.0588], [0.19, 0.0686], [0.23, 0.0758], [0.27, 0.0808], [0.308, 0.0836], [0.309, 0.0856],
  [0.342, 0.0858], [0.343, 0.0836], [0.45, 0.0818], [0.58, 0.0768], [0.7, 0.0708], [0.8, 0.065], [0.88, 0.0588], [0.93, 0.0535], [0.945, 0.0495], [0.945, 0.0005],
];

type Paint = { map: Texture; surface: Texture };

/** Draws colour and, on a second canvas, roughness (green) and metalness (blue) in one go. */
function painter(width: number, height: number) {
  const [colour, surface] = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = width; c.height = height; return c; });
  const c = colour.getContext("2d")!, s = surface.getContext("2d")!;
  const area = (paint: string, rough: number, metal: number, draw: (pen: CanvasRenderingContext2D) => void) => {
    c.fillStyle = c.strokeStyle = paint;
    s.fillStyle = s.strokeStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
    draw(c); draw(s);
  };
  const finish = (): Paint => {
    const [map, rm] = [colour, surface].map((canvas) => { const t = new CanvasTexture(canvas); t.wrapS = RepeatWrapping; t.anisotropy = 8; return t; });
    map.colorSpace = SRGBColorSpace;
    return { map, surface: rm };
  };
  return { c, area, finish };
}

function bodyPaint(small: boolean, wordmark: HTMLImageElement | null): Paint {
  const W = small ? 512 : 1024, H = W * 2, { c, area, finish } = painter(W, H), y = (d: number) => d * H, x = (u: number) => u * W;
  const band = (from: number, to: number) => (p: CanvasRenderingContext2D) => p.fillRect(0, y(from), W, y(to - from));
  area(WHITE, 0.3, 0.42, band(0, 1));
  area(BLUE, 0.24, 0.72, band(0, 0.142));
  area(BLUE, 0.24, 0.72, band(0.186, 0.247));
  area(WHITE, 0.36, 0.22, (p) => { for (let i = 0; i < 4; i++) p.fillRect(x(i / 4 + 0.07), y(0.186), x(0.11), y(0.061)); });
  area(STEEL, 0.24, 1, band(0.309, 0.343));
  area(BLUE, 0.24, 0.72, (p) => { for (let i = 0; i < 4; i++) p.fillRect(x(i / 4 + 0.03), y(0.795), x(0.13), y(0.062)); });
  area(STEEL, 0.3, 1, band(0.9, 1));
  // Panel joints, rivets, a hatch: what tells the eye how large it is
  const line = W / 512;
  area(SEAM, 0.7, 0.2, (p) => {
    p.lineWidth = line;
    for (const d of [0.142, 0.186, 0.247, 0.39, 0.47, 0.56, 0.65, 0.735, 0.795, 0.857]) p.strokeRect(-2, y(d), W + 4, 0.01);
    for (const u of [0.06, 0.19, 0.31, 0.44, 0.56, 0.69, 0.81, 0.94]) { p.beginPath(); p.moveTo(x(u), y(0.343)); p.lineTo(x(u), y(0.9)); p.stroke(); }
    for (const d of [0.396, 0.476, 0.566, 0.656, 0.741]) for (let i = 0; i < 64; i++) p.fillRect(x(i / 64), y(d), line * 1.3, line * 1.3);
    for (const u of [0.2, 0.8]) p.strokeRect(x(u) - x(0.03), y(0.262), x(0.06), y(0.034));
  });
  // Soot towards the engines
  const soot = c.createLinearGradient(0, y(0.8), 0, y(0.95));
  soot.addColorStop(0, "rgba(40,40,48,0)"); soot.addColorStop(1, "rgba(40,40,48,.35)");
  c.fillStyle = soot;
  c.fillRect(0, y(0.8), W, y(0.2));
  // The official lettering on both sides, reading from the nose on one and towards it on the other
  if (wordmark) for (const side of [0.3, 0.7]) {
    const long = y(0.18), high = (long * wordmark.naturalHeight) / wordmark.naturalWidth;
    c.save();
    c.translate(x(side), y(0.475));
    c.rotate(side < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    c.drawImage(wordmark, -long / 2, -high / 2, long, high);
    c.restore();
  }
  return finish();
}

function wingPaint(small: boolean): Paint {
  const N = small ? 256 : 512, { area, finish } = painter(N, N), x = (s: number) => s * N, y = (v: number) => (1 - v) * N;
  // Across: root to tip. Up and down: the lower half is the underside, chord from the leading edge (0 and 1) to the trailing edge (0.5)
  area(BLUE, 0.25, 0.7, (p) => p.fillRect(0, 0, N, N));
  area(NAVY, 0.3, 0.65, (p) => p.fillRect(0, y(0.5), N, y(0) - y(0.5)));
  area(WHITE, 0.34, 0.25, (p) => p.fillRect(x(0.8), 0, x(0.06), N));
  area("#aeb6c0", 0.22, 1, (p) => { p.fillRect(0, y(1), N, N * 0.022); p.fillRect(0, y(0.022), N, N * 0.022); });
  area("rgba(4,24,58,.55)", 0.6, 0.4, (p) => {
    p.lineWidth = N / 300;
    for (const v of [0.86, 0.64, 0.14, 0.36]) { p.beginPath(); p.moveTo(0, y(v)); p.lineTo(N, y(v)); p.stroke(); }
    for (const s of [0.1, 0.44, 0.78]) { p.beginPath(); p.moveTo(x(s), 0); p.lineTo(x(s), N); p.stroke(); }
  });
  return finish();
}

/**
 * A wing with a real profile (NACA four-digit thickness), from the root at x = 0 to the tip at x = span. `front` and `back`
 * give the edges along the span.
 */
function wing(span: number, front: (s: number) => number, back: (s: number) => number, thickness: number, rise = 0) {
  const across = 16, round = 20, position: number[] = [], uv: number[] = [], index: number[] = [];
  const profile = (x: number) => 5 * thickness * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  for (let i = 0; i <= across; i++) {
    const s = i / across, le = front(s), chord = le - back(s), thin = 1 - 0.45 * s - 0.4 * MathUtils.smoothstep(s, 0.93, 1);
    for (let j = 0; j <= round * 2; j++) {
      // From the leading edge along the underside to the trailing edge, and back over the top
      const w = j / round, c = w <= 1 ? w : 2 - w, x = (1 - Math.cos(c * Math.PI)) / 2;
      position.push(s * span, rise * s * span + (w <= 1 ? -1 : 1) * profile(x) * chord * thin, le - x * chord);
      uv.push(s, w <= 1 ? x / 2 : 1 - x / 2);
    }
  }
  const row = round * 2 + 1;
  for (let i = 0; i < across; i++) for (let j = 0; j < row - 1; j++) { const a = i * row + j, b = a + row; index.push(a, b, a + 1, b, b + 1, a + 1); }
  for (let j = 1; j < row - 2; j++) index.push(across * row, across * row + j, across * row + j + 1);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Turned shape along z from [distance from the nose, radius]; v of the texture is the distance. */
function turned(points: [number, number][], segments: number) {
  const fine: Vector2[] = [];
  points.forEach(([d, r], i) => {
    const next = points[i + 1];
    fine.push(new Vector2(r, 0.5 - d));
    if (next && next[0] - d > 0.03) fine.push(new Vector2((r + next[1]) / 2 + (next[0] < 0.3 ? 0.0006 : 0), 0.5 - (d + next[0]) / 2));
  });
  const g = new LatheGeometry(fine.reverse(), segments), p = g.getAttribute("position") as BufferAttribute, uv = g.getAttribute("uv") as BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) + 0.5);
  return g.rotateX(Math.PI / 2);
}

const flameVertex = /* glsl */ `
  varying vec2 vUv; varying float vFace; uniform float uTime;
  void main() {
    vUv = uv; vec3 p = position;
    p.xy *= 1.0 + 0.05 * sin(uTime * 61.0 + p.z * 90.0) + 0.04 * sin(uTime * 37.0 + p.z * 40.0);
    vec4 m = modelViewMatrix * vec4(p, 1.0);
    vFace = abs(dot(normalize(normalMatrix * normal), normalize(-m.xyz)));
    gl_Position = projectionMatrix * m;
  }`;
const flameFragment = /* glsl */ `
  varying vec2 vUv; varying float vFace; uniform float uTime, uPower;
  void main() {
    float y = 1.0 - vUv.y;
    float shock = 0.5 + 0.5 * cos(y * 34.0 - 0.6);
    vec3 hot = mix(vec3(2.6, 2.4, 2.3), vec3(1.9, 0.78, 0.26), smoothstep(0.02, 0.5, y));
    vec3 c = mix(hot, vec3(0.55, 0.62, 1.2), smoothstep(0.5, 1.0, y) * 0.6);
    float a = uPower * pow(1.0 - y, 1.8) * smoothstep(0.0, 0.75, vFace) * (0.62 + 0.38 * shock * (1.0 - y)) * (0.92 + 0.08 * sin(uTime * 47.0));
    gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
  }`;

export type AircraftModel = { root: Group; dress(wordmark: HTMLImageElement): void; update(time: number, thrust: number): void; dispose(): void };

export function buildAircraft(small: boolean): AircraftModel {
  const root = new Group(), trash: { dispose(): void }[] = [], around = small ? 40 : 72;
  const keep = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const add = (g: BufferGeometry, m: Material, parent: Group = root) => { const mesh = new Mesh(keep(g), m); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const painted = (p: Paint) => { keep(p.map); keep(p.surface); return keep(new MeshPhysicalMaterial({ map: p.map, roughnessMap: p.surface, metalnessMap: p.surface, metalness: 1, roughness: 1, clearcoat: 0.85, clearcoatRoughness: 0.12 })); };
  const skin = painted(bodyPaint(small, null)), blades = painted(wingPaint(small));
  const plain = keep(new MeshPhysicalMaterial({ color: WHITE, roughness: 0.36, metalness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12 }));
  const steel = keep(new MeshStandardMaterial({ color: "#77797d", roughness: 0.3, metalness: 1, side: DoubleSide }));
  const glass = keep(new MeshPhysicalMaterial({ color: "#0a1a30", roughness: 0.05, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 }));
  const dark = keep(new MeshBasicMaterial({ color: "#0a0f18" }));

  add(turned(BODY, around), skin);

  // Canopy with its frame, and the spine that runs from it into the fin
  add(new SphereGeometry(1, 28, 18).scale(0.031, 0.034, 0.078).rotateX(0.12).translate(0, 0.064, 0.262), glass);
  add(new SphereGeometry(1, 24, 14).scale(0.0325, 0.02, 0.084).rotateX(0.12).translate(0, 0.0605, 0.259), steel);
  add(new SphereGeometry(1, 24, 14).scale(0.026, 0.032, 0.3).translate(0, 0.066, -0.03), plain);

  // Delta wings: the fin of the logo, larger. The trailing edge is hollow, the tip sweeps back
  const span = 0.315, hollow = (depth: number, from: number, to: number) => (s: number) => from + (to - from) * s + depth * Math.sin(Math.min(1, s * 1.08) * Math.PI) ** 0.9;
  const lead = (root0: number, tip: number) => (s: number) => root0 + (tip - root0) * (s < 0.9 ? s : 0.9 + (s - 0.9) * 1.9);
  const right = wing(span, lead(0.1, -0.31), hollow(0.05, -0.4, -0.5), 0.05, 0.06);
  for (const side of [1, -1]) {
    const arm = new Group();
    arm.position.set(0.045 * side, -0.022, 0);
    arm.scale.x = side; // mirrored; three turns the faces round by itself
    add(right, blades, arm);
    root.add(arm);
  }
  // Upright fin, and two small ones below as on the logo
  const fin = wing(0.2, lead(-0.13, -0.375), hollow(0.036, -0.435, -0.525), 0.055);
  const keel = wing(0.1, lead(-0.24, -0.39), hollow(0.02, -0.43, -0.49), 0.06);
  for (const [g, angle, at] of [[fin, Math.PI / 2, 0.05], [keel, -0.95, 0.05], [keel, Math.PI + 0.95, 0.05]] as const) {
    const arm = new Group();
    arm.rotation.z = angle;
    add(g, blades, arm).position.x = at;
    root.add(arm);
  }

  // Engines: intakes under the wing roots, nozzles of two rings, a glowing chamber, the flame
  const clock = { value: 0 }, power = { value: 0.8 };
  const flame = keep(new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, vertexShader: flameVertex, fragmentShader: flameFragment, uniforms: { uTime: clock, uPower: power } }));
  const heat = keep(new MeshBasicMaterial({ color: "#ffb070" }));
  const plumes: Mesh[] = [];
  for (const x of [-0.031, 0.031]) {
    const pod = add(turned([[0.46, 0.0275], [0.468, 0.0305], [0.52, 0.0335], [0.68, 0.034], [0.84, 0.031], [0.93, 0.028]], 28), plain);
    pod.position.set(x * 1.85, -0.047, 0);
    pod.rotation.y = -Math.sign(x) * 0.055;
    const mouth = add(new CircleGeometry(0.0275, 24), dark);
    mouth.position.set(x * 1.85, -0.047, 0.0385);
    add(turned([[0.925, 0.03], [0.955, 0.0315], [0.957, 0.029], [1.0, 0.0245], [0.998, 0.0225], [0.955, 0.026]], 30), steel).position.set(x, -0.012, 0);
    const chamber = add(new CircleGeometry(0.0255, 24).rotateY(Math.PI), heat);
    chamber.position.set(x, -0.012, -0.457);
    chamber.castShadow = false;
    const plume = new Mesh(keep(new ConeGeometry(0.0225, 0.3, 24, 14, true).translate(0, 0.15, 0).rotateX(-Math.PI / 2)), flame);
    plume.position.set(x, -0.012, -0.49);
    plume.renderOrder = 3;
    plumes.push(plume);
    root.add(plume);
  }

  return {
    root,
    dress(wordmark) {
      const next = bodyPaint(small, wordmark);
      skin.map?.dispose(); skin.roughnessMap?.dispose();
      skin.map = keep(next.map); skin.roughnessMap = skin.metalnessMap = keep(next.surface);
    },
    update(time, thrust) {
      clock.value = time;
      power.value = 0.55 + thrust * 0.45;
      heat.color.setRGB(2.4 + thrust, 1.05 + thrust * 0.7, 0.38 + thrust * 0.5);
      for (const p of plumes) p.scale.set(1, 1, (0.5 + thrust * 0.75) * (0.96 + 0.04 * Math.sin(time * 53 + p.position.x * 90)));
    },
    dispose() { for (const t of trash) t.dispose(); },
  };
}
