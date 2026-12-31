import {
  BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, CustomBlending, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, FrontSide, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, ShadowMaterial, Shape, ShapeGeometry, SrcAlphaFactor, SRGBColorSpace, ZeroFactor,
  type Material, type MeshStandardMaterialParameters, type Texture,
} from "three";

/**
 * The photo studio of the product scenes (story.ts, join.ts): light, floor and surfaces. 1 unit is about 10 cm, the floor is y = 0.
 */

/** What polished surfaces reflect: a dark room with long softboxes. Metal lives from the contrast between the two. */
export function gallery() {
  const scene = new Scene();
  const box = (color: string, power: number, size: [number, number, number], at: [number, number, number], inside = false) => {
    const m = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: inside ? BackSide : FrontSide }));
    m.position.set(...at);
    scene.add(m);
  };
  box("#b4bdc9", 0.46, [24, 16, 24], [0, 0, 0], true);
  box("#c9d8ea", 0.42, [23.8, 0.2, 23.8], [0, -7.8, 0]);
  box("#ffffff", 7.5, [9, 0.2, 5], [0, 7.7, 0.5]);
  box("#ffffff", 10, [0.2, 9, 2.6], [-11.7, 1, 4]);
  box("#dcebff", 7, [0.2, 9, 1.5], [11.7, 1, 1.5]);
  box("#fff0da", 5, [4.5, 6, 0.2], [5.5, 2, 11.7]);
  // The wall behind the camera: what surfaces that face the visitor show
  box("#eceff3", 1.1, [23.6, 15.6, 0.2], [0, 0, 11.85]);
  box("#8a94a3", 0.55, [3.4, 15, 0.2], [-4.5, 0, 11.7]);
  box("#d4e6fb", 2.2, [10, 3, 0.2], [-1, 3.5, -11.7]);
  return scene;
}

export type Cut = { uCut: { value: number }; uRim: { value: Color } };
/** Lets an object appear and vanish along a ragged, glowing front that moves up and down. */
export const cut = (from = 99): Cut => ({ uCut: { value: from }, uRim: { value: new Color("#6db8ff") } });
export function dissolves<T extends Material>(material: T, by?: Cut, glass = false): T {
  if (!by && !glass) return material;
  material.onBeforeCompile = (s) => {
    if (by) {
      Object.assign(s.uniforms, by);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
          vAt = (modelMatrix * w).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vAt; uniform float uCut; uniform vec3 uRim;
        float hashAt(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float grainAt(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(hashAt(i), hashAt(i + vec3(1, 0, 0)), f.x), mix(hashAt(i + vec3(0, 1, 0)), hashAt(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hashAt(i + vec3(0, 0, 1)), hashAt(i + vec3(1, 0, 1)), f.x), mix(hashAt(i + vec3(0, 1, 1)), hashAt(i + 1.0), f.x), f.y), f.z); }`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        float front = uCut - abs(vAt.y) - (grainAt(vAt * 5.0) * 0.6 + grainAt(vAt * 17.0) * 0.3) * 0.7; if (front < 0.0) discard;`)
        .replace("#include <opaque_fragment>", "outgoingLight += uRim * 2.6 * exp(-front * 16.0);\n#include <opaque_fragment>");
    }
    // Glass shows its edges and what it reflects, and little of itself in between
    if (glass) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `{ float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6), shine = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); diffuseColor.a = clamp(diffuseColor.a + edge * 0.62 + smoothstep(0.35, 2.2, shine) * 0.6, 0.0, 1.0); }
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `${by ? "cut" : ""}${glass ? "glass" : ""}`;
  return material;
}

const grains = new Map<string, Texture>();
/** Fine unevenness of a surface, read as roughness: brushed metal in one direction, cloth, or grain. */
export function grain(kind: "brushed" | "cloth" | "fine") {
  let t = grains.get(kind);
  if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const p = c.getContext("2d")!; p.fillStyle = "#b8b8b8"; p.fillRect(0, 0, 256, 256);
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (kind === "brushed" ? 2600 : 9000); i++) { const v = r() > 0.5 ? 255 : 60; p.fillStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.13})`; if (kind === "brushed") p.fillRect(r() * 256 - 60, r() * 256, 60 + r() * 200, 1); else p.fillRect(r() * 256, r() * 256, 1.4, 1.4); }
  if (kind === "cloth") for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { p.fillStyle = (x + y) % 8 ? "rgba(0,0,0,.32)" : "rgba(255,255,255,.22)"; p.fillRect(x, y, 3, 3); }
  t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  grains.set(kind, t);
  return t;
}

export const surface = (o: MeshStandardMaterialParameters, by?: Cut) => dissolves(new MeshStandardMaterial({ roughness: 0.5, ...o }), by);
export const metal = (color: string, roughness = 0.3, by?: Cut, more: MeshStandardMaterialParameters = {}) => surface({ color, metalness: 1, roughness, ...more }, by);
export const clear = (color = "#dbeaf8", by?: Cut, opacity = 0.05) => dissolves(new MeshStandardMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity, depthWrite: false, envMapIntensity: 1.5 }), by, true);
/** Something that shines by itself, exactly as drawn. */
export const lit = (map: Texture | null, by?: Cut, color = "#ffffff", opacity = 1) => dissolves(new MeshBasicMaterial({ map, color, toneMapped: false, transparent: opacity < 1 || Boolean(map), opacity }), by);

export const round = (w: number, h: number, r: number) => {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};
/** A plate with rounded corners and softened edges, lying in the xy plane, `t` thick, middle at the origin. */
export function slab(w: number, h: number, t: number, r: number, edge = Math.min(t * 0.32, 0.03)) {
  const g = new ExtrudeGeometry(round(w - edge * 2, h - edge * 2, Math.max(0.001, r - edge)), { depth: t - edge * 2, bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 9 });
  g.translate(0, 0, -t / 2 + edge);
  return g;
}
/** A flat face with rounded corners that shows a whole picture. */
export function face(w: number, h: number, r: number) {
  const g = new ShapeGeometry(round(w, h, r), 9), p = g.attributes.position, uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return g;
}
export function part<G extends BufferGeometry, M extends Material>(parent: Object3D, geometry: G, material: M, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0], shadow = true) {
  const m = new Mesh(geometry, material);
  m.position.set(...at); m.rotation.set(...turn);
  m.castShadow = shadow; m.receiveShadow = shadow;
  parent.add(m);
  return m;
}

export type Pen = CanvasRenderingContext2D;
/** `live`: drawn again and again; kept in main memory, because fetching it back from the graphics card costs a frame each time. */
export function sheet(w: number, h: number, draw: (c: Pen) => void, live = false) {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  const pen = canvas.getContext("2d", { willReadFrequently: live })!; draw(pen);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  return { map, pen, canvas };
}

/** A soft light that hangs in the air, always turned to the camera by its owner. */
export function halo(color: string, size: number) {
  const m = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { uColor: { value: new Color(color) }, uPower: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vUv; uniform vec3 uColor; uniform float uPower; void main() { float d = length(vUv), a = pow(max(0.0, 1.0 - d), 2.4) * 0.8 + pow(max(0.0, 1.0 - d * 2.6), 2.0) * 0.5; gl_FragColor = vec4(mix(uColor, vec3(1.0), smoothstep(0.75, 0.1, d) * 0.5), clamp(a * uPower, 0.0, 1.0)); }",
  }));
  m.scale.setScalar(size);
  return m;
}

/** Lamps and floor of a product picture. The floor only takes shadows, the page shines through it. */
export function lamps(shade: number, strength = 1) {
  const root = new Group(), sun = new DirectionalLight("#fff4e4", 2.1 * strength), rim = new DirectionalLight("#8fc4ff", 1.5 * strength), fill = new HemisphereLight("#eef5ff", "#8fa6c4", 0.5 * strength);
  sun.position.set(-4, 9, 6); rim.position.set(5, 5, -6);
  sun.castShadow = true;
  const c = sun.shadow.camera; c.left = c.bottom = -shade; c.right = c.top = shade; c.near = 1; c.far = 26;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 5;
  const floor = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: "#0a2450", opacity: 0.26 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(sun, sun.target, rim, fill, floor);
  return { root, sun, rim, fill, floor };
}

/** Turns what has been drawn so far into a reflection that fades away from the floor: multiplies it, page and all, by `keep`. */
export function veil(keep: number) {
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: SrcAlphaFactor,
    uniforms: { uKeep: { value: keep } }, vertexShader: "varying float vY; void main() { vY = uv.y; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying float vY; uniform float uKeep; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uKeep * smoothstep(0.02, 0.36, vY)); }",
  }));
  m.frustumCulled = false; m.renderOrder = 99;
  return m;
}
