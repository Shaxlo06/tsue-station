import { DoubleSide, Matrix4, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector3, type IUniform, type MeshStandardMaterialParameters } from "three";

/** Towards the sun: morning, from the north-east of the picture. */
export const SUN = new Vector3(-0.75, 0.66, -0.45).normalize();

/** Shared by every outer surface: the opening that is cut into a façade, and the light on the building that is pointed at. */
export const shell = {
  uCut: { value: new Matrix4() } as IUniform<Matrix4>,
  uCutSize: { value: new Vector3(1, 1, 1) } as IUniform<Vector3>,
  uOpen: { value: 0 },
  uTime: { value: 0 },
  uPicked: { value: -1 },
  uGlow: { value: 0 },
  uPlane: { value: new Vector3(0, 0, 0) } as IUniform<Vector3>, // x, z of the aircraft's shadow and how strong it is
};

const cutHead = /* glsl */ `
  uniform mat4 uCut; uniform vec3 uCutSize; uniform float uOpen; uniform float uTime; varying vec3 vPlace;
  // The wall opens from the middle outwards like a sliding front
  void openWall() {
    if (uOpen <= 0.0) return;
    vec3 p = (uCut * vec4(vPlace, 1.0)).xyz;
    if (p.z > 14.0 || p.z < -uCutSize.z - 0.4) return;
    float across = abs(p.x) / (uCutSize.x * 0.5), up = p.y / uCutSize.y;
    if (across < uOpen && up > -0.004 && up < 1.004) discard;
  }`;

/** A standard material whose surface can be opened; `head` and the marked places take further shader code. */
export function shellMaterial(o: MeshStandardMaterialParameters, code: { vertexHead?: string; vertex?: string; head?: string; surface?: string; light?: string; uniforms?: Record<string, IUniform> } = {}) {
  const m = new MeshStandardMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shell, code.uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPlace;\n${code.vertexHead ?? ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        { vec4 at = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            at = instanceMatrix * at;
          #endif
          vPlace = (modelMatrix * at).xyz; }
        ${code.vertex ?? ""}`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${cutHead}\n${code.head ?? ""}`)
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nopenWall();")
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\nvec3 shine = vec3(0.0);\n${code.surface ?? ""}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine;\n${code.light ?? ""}`);
  };
  m.customProgramCacheKey = () => JSON.stringify([code.vertexHead, code.vertex, code.head, code.surface, code.light]);
  return m;
}

const noise = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }
  float fbm(vec2 p) { float a = 0.0, w = 0.5; for (int i = 0; i < 4; i++) { a += vn(p) * w; p = p * 2.03 + 17.1; w *= 0.5; } return a; }`;

/**
 * Façades drawn by the shader: bays and storeys, frames, sills, and behind every pane a room with depth of its own, so
 * that the windows shift like real ones when the camera moves.
 */
export function facadeMaterial() {
  return shellMaterial({ color: "#ffffff", roughness: 0.86, metalness: 0 }, {
    vertexHead: /* glsl */ `attribute vec4 aWall; attribute vec4 aKind; attribute vec3 aAlong; varying vec4 vWall; varying vec4 vKind; varying vec3 vAlong;`,
    vertex: /* glsl */ `vWall = aWall; vKind = aKind; vAlong = aAlong;`,
    head: /* glsl */ `${noise}
      varying vec4 vWall; varying vec4 vKind; varying vec3 vAlong; uniform float uPicked; uniform float uGlow;
      float box(vec2 p, vec2 c, vec2 h, vec2 aa) { vec2 d = smoothstep(-aa, aa, h - abs(p - c)); return d.x * d.y; }
      vec3 behind(vec2 at, vec2 room, float deep, vec3 ray, float seed) {
        // ray: x along the wall, y up, z inwards
        vec3 inv = 1.0 / (abs(ray) + 1e-4) * sign(ray + 1e-6);
        float tx = ((ray.x > 0.0 ? room.x : 0.0) - at.x) * inv.x, ty = ((ray.y > 0.0 ? room.y : 0.0) - at.y) * inv.y, tz = deep * inv.z;
        float t = min(min(tx, ty), tz); vec3 p = vec3(at, 0.0) + ray * t;
        float lit = step(0.72, seed), away = clamp(p.z / deep, 0.0, 1.0);
        vec3 wall = mix(vec3(0.50, 0.49, 0.46), vec3(0.40, 0.45, 0.50), fract(seed * 7.0));
        vec3 c = wall * (t == ty ? (ray.y > 0.0 ? 0.95 : 0.42) : 0.7);
        if (t == ty && ray.y > 0.0) c += lit * 1.6 * step(abs(fract(p.x / room.x * 2.0) - 0.5), 0.12) * step(0.5, fract(p.z * 0.7));
        if (t == tz) c *= 0.75 + 0.35 * step(0.35, fract(p.x * 0.9 + seed)) * step(p.y, room.y * 0.65);
        return c * mix(0.34, 0.95, lit) * (1.0 - away * (1.0 - lit * 0.6) * 0.85);
      }`,
    surface: /* glsl */ `
      {
        float along = vWall.x, up = vWall.y, len = vWall.z, tall = vWall.w, kind = vKind.x, seed = vKind.y, storey = vKind.z;
        vec2 aa = vec2(max(fwidth(along), 1e-4), max(fwidth(up), 1e-4));
        float bay = len / max(1.0, floor(len / (kind > 0.5 ? 1.6 : 3.3) + 0.5));
        float cell = floor(along / bay), level = floor(up / storey);
        vec2 q = vec2(fract(along / bay) * bay, fract(up / storey) * storey);
        vec3 n = normalize(cross(vAlong, vec3(0.0, 1.0, 0.0)));
        vec3 ray = normalize(vPlace - cameraPosition); ray = vec3(dot(ray, vAlong), ray.y, abs(dot(ray, n)) + 0.02);
        float id = h21(vec2(cell + seed * 91.0, level * 3.7 + seed * 13.0));
        float inside = step(level * storey + storey, tall - 0.35);
        float streak = fbm(vec2(along * 0.6, up * 0.09) + seed * 40.0), grain = fbm(vec2(along, up) * 2.3 + seed * 9.0);
        vec3 plaster = mix(mix(vec3(0.62, 0.52, 0.38), vec3(0.66, 0.61, 0.52), fract(seed * 5.3)), vec3(0.50, 0.40, 0.33), step(0.78, fract(seed * 3.1)));
        plaster *= 0.86 + 0.2 * streak + 0.1 * grain;
        plaster *= 1.0 - 0.28 * smoothstep(1.1, 0.0, up);
        if (up < 0.9) plaster = vec3(0.33, 0.31, 0.29) * (0.85 + 0.3 * grain);
        float rough = 0.88, metal = 0.0; vec3 c = plaster;
        if (kind < 0.5) {
          vec2 mid = vec2(bay * 0.5, storey * 0.54), half_ = vec2(min(bay * 0.31, 1.05), min(storey * 0.26, 0.95));
          if (level < 0.5 && kind < 0.2) half_.y *= 0.94;
          float hole = box(q, mid, half_, aa) * inside;
          float edge = box(q, mid, half_ - 0.075, aa) * (1.0 - box(q, mid, vec2(0.035, half_.y), aa)) * inside;
          float reveal = smoothstep(0.32, 0.0, mid.y + half_.y - q.y) * hole; // shade of the lintel
          float sill = box(q, vec2(mid.x, mid.y - half_.y - 0.07), vec2(half_.x + 0.12, 0.06), aa) * inside;
          float band = smoothstep(aa.y, -aa.y, abs(q.y - 0.05) - 0.07) * step(0.5, level);
          c *= 1.0 - 0.16 * band; c = mix(c, plaster * 1.12, sill);
          c *= 1.0 - 0.3 * box(q, vec2(mid.x, mid.y - half_.y - 0.26), vec2(half_.x + 0.05, 0.13), aa + 0.1) * inside;
          c = mix(c, vec3(0.62, 0.63, 0.64), hole); rough = mix(rough, 0.45, hole);
          vec3 room = behind(q, vec2(bay, storey), 4.2, ray, id);
          float blind = step(0.55, fract(id * 17.0)) * step(mid.y + half_.y - q.y, half_.y * 2.0 * fract(id * 31.0) * 0.8);
          room = mix(room, vec3(0.60, 0.58, 0.54) * 0.55, blind);
          room *= 1.0 - 0.55 * reveal;
          float ac = box(q, vec2(bay * 0.5 + half_.x + 0.3, mid.y - half_.y + 0.2), vec2(0.27, 0.27), aa) * step(0.83, fract(id * 53.0)) * inside;
          c = mix(c, vec3(0.70) * (0.75 + 0.25 * step(0.0, sin(q.y * 70.0))), ac);
          c = mix(c, vec3(0.015), edge); shine = room * 0.55 * edge; rough = mix(rough, 0.05, edge);
        } else {
          // Curtain wall
          float pane = box(q, vec2(bay, storey) * 0.5, vec2(bay, storey) * 0.5 - 0.045, aa) * step(up, tall - 0.5);
          float spandrel = smoothstep(aa.y, -aa.y, q.y - 0.8);
          vec3 room = behind(q, vec2(bay * 1.0, storey), 5.0, ray, id);
          c = mix(vec3(0.36, 0.38, 0.40), mix(vec3(0.10, 0.27, 0.43), vec3(0.06, 0.14, 0.22), spandrel * 0.6) * (0.9 + 0.25 * id), pane);
          metal = 0.82 * pane; rough = mix(0.5, 0.07 + 0.05 * id, pane); shine = room * vec3(0.10, 0.2, 0.3) * pane * (1.0 - spandrel);
        }
        diffuseColor.rgb = c; roughnessFactor = rough; metalnessFactor = metal;
        if (abs(vKind.w - uPicked) < 0.5) shine += vec3(0.10, 0.30, 0.62) * uGlow * (0.22 + 0.5 * pow(1.0 - clamp(ray.z, 0.0, 1.0), 2.0));
      }`,
  });
}

export function roofMaterial() {
  return shellMaterial({ color: "#8d8a85", roughness: 0.95 }, {
    vertexHead: "attribute vec4 aKind; varying vec4 vKind;", vertex: "vKind = aKind;",
    head: `${noise} varying vec4 vKind; uniform float uPicked; uniform float uGlow;`,
    surface: /* glsl */ `
      { float f = fbm(vPlace.xz * 0.35 + vKind.y * 30.0), g = fbm(vPlace.xz * 2.7), seam = smoothstep(0.05, 0.0, abs(fract(vPlace.x) - 0.5) * 1.0);
        diffuseColor.rgb = mix(vec3(0.30, 0.29, 0.28), vec3(0.46, 0.44, 0.41), fract(vKind.y * 3.7)) * (0.7 + 0.45 * f + 0.2 * g) * (1.0 - 0.12 * seam);
        if (abs(vKind.w - uPicked) < 0.5) shine += vec3(0.05, 0.15, 0.32) * uGlow * 0.3; }`,
  });
}

/** Lawns, paving, asphalt: the plan is a mask (r lawn, g paving, b road), the surfaces are made up close by the shader. */
export function groundMaterial(mask: MeshStandardMaterialParameters["map"], size: number) {
  return shellMaterial({ color: "#ffffff", roughness: 0.95 }, {
    uniforms: { uMask: { value: mask }, uSize: { value: size } },
    head: `${noise} uniform sampler2D uMask; uniform float uSize; uniform vec3 uPlane;`,
    surface: /* glsl */ `
      {
        vec2 p = vPlace.xz; vec4 m = texture2D(uMask, vec2(p.x / uSize + 0.5, 0.5 - p.y / uSize));
        float far = length(vPlace - cameraPosition), near = smoothstep(90.0, 12.0, far);
        float big = fbm(p * 0.045), mid = fbm(p * 0.6), fine = mix(0.5, fbm(p * 9.0), near);
        vec3 grass = mix(vec3(0.085, 0.150, 0.030), vec3(0.165, 0.215, 0.055), big * 0.75 + mid * 0.35);
        grass *= 0.72 + 0.62 * mix(0.45, h21(floor(p * vec2(70.0, 26.0))) , near * smoothstep(26.0, 6.0, far)) * (0.6 + fine * 0.8);
        // Slabs of 60 cm, laid half and half
        vec2 s = p / 0.6; s.x += 0.5 * mod(floor(s.y), 2.0); vec2 g = abs(fract(s) - 0.5); vec2 w = fwidth(s) + 0.012;
        float joint = max(smoothstep(0.5 - w.x, 0.5, g.x), smoothstep(0.5 - w.y, 0.5, g.y)) * smoothstep(60.0, 14.0, far);
        vec3 slab = mix(vec3(0.44, 0.41, 0.37), vec3(0.52, 0.49, 0.45), h21(floor(s)) * smoothstep(80.0, 20.0, far) + 0.3 * mid) * (0.85 + 0.22 * fine) * (1.0 - 0.42 * joint);
        vec3 earth = mix(vec3(0.27, 0.25, 0.20), vec3(0.36, 0.33, 0.27), mid) * (0.8 + 0.4 * big);
        vec3 road = vec3(0.115, 0.118, 0.125) * (0.8 + 0.35 * mid + 0.25 * fine) + 0.02 * big;
        vec3 c = mix(earth, grass, m.r); c = mix(c, slab, m.g); c = mix(c, road, m.b);
        c = mix(c, vec3(0.62), (1.0 - m.a) * 0.75);
        diffuseColor.rgb = c; roughnessFactor = mix(0.97, 0.78, max(m.g, m.b));
        // The aircraft above the campus
        diffuseColor.rgb *= 1.0 - uPlane.z * exp(-dot(p - uPlane.xy, p - uPlane.xy) / 70.0);
      }`,
  });
}

/**
 * Trees: photographs of real tree models from eight sides and two heights on one sheet that always faces the viewer,
 * lit by their normals. In the shadow pass the same sheet faces the sun.
 */
const treeVertex = /* glsl */ `
  attribute vec4 aTree; varying vec2 vA; varying vec2 vB; varying vec2 vMix; varying vec3 vRight; varying vec3 vUp; varying vec3 vTo; varying float vTint;
  vec2 cellOf(float i) { return vec2(mod(i, 8.0), 0.0); }`;
const treeBody = (light: boolean) => /* glsl */ `
  vec3 root = instanceMatrix[3].xyz; float size = length(instanceMatrix[0].xyz);
  vec3 middle = root + vec3(0.0, aTree.y * size, 0.0);
  ${light ? "vec3 to = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);" : "vec3 to = normalize(cameraPosition - middle);"}
  float el = clamp((asin(clamp(to.y, -1.0, 1.0)) - 0.14) / 0.6, 0.0, 1.0);
  vec3 flatTo = normalize(vec3(to.x, max(0.02, min(to.y, 0.8)), to.z));
  vec3 right = normalize(vec3(to.z, 0.0, -to.x)), upward = normalize(cross(flatTo, right));
  float turn = (atan(to.x, to.z) + aTree.x) / 6.2831853 * 8.0; turn = mod(turn, 8.0);
  float i0 = floor(turn), i1 = mod(i0 + 1.0, 8.0); vec2 corner = position.xy + 0.5;
  vA = vec2((i0 + corner.x) / 8.0, corner.y); vB = vec2((i1 + corner.x) / 8.0, corner.y);
  vMix = vec2(smoothstep(0.25, 0.75, turn - i0), smoothstep(0.3, 0.7, el));
  vRight = right; vUp = upward; vTo = flatTo; vTint = aTree.w;
  vec3 spot = middle + (right * position.x + upward * position.y) * size * aTree.z;`;
const treeRead = /* glsl */ `
  vec4 leaf(sampler2D m) { vec2 lo = vec2(1.0, 0.5), hi = vec2(0.0, 0.5);
    vec4 a = mix(texture2D(m, vA * lo + hi), texture2D(m, vA * lo), vMix.y), b = mix(texture2D(m, vB * lo + hi), texture2D(m, vB * lo), vMix.y);
    return mix(a, b, vMix.x); }`;

export function treeMaterials(map: MeshStandardMaterialParameters["map"], normals: MeshStandardMaterialParameters["map"]) {
  const lit = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide, alphaToCoverage: true });
  lit.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLeaf: { value: map }, uLeafN: { value: normals } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${treeVertex}`)
      .replace("#include <project_vertex>", `${treeBody(false)}\nvec4 mvPosition = viewMatrix * vec4(spot, 1.0); gl_Position = projectionMatrix * mvPosition;`)
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(spot + vTo * size * 1.2, 1.0);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uLeaf; uniform sampler2D uLeafN; varying vec2 vA; varying vec2 vB; varying vec2 vMix; varying vec3 vRight; varying vec3 vUp; varying vec3 vTo; varying float vTint;\n${treeRead}`)
      .replace("#include <map_fragment>", `vec4 l = leaf(uLeaf); float keep = clamp((l.a - 0.38) / max(fwidth(l.a), 1e-4) + 0.5, 0.0, 1.0); if (keep < 0.02) discard;
        diffuseColor = vec4(l.rgb * mix(vec3(0.82, 1.0, 0.72), vec3(1.2, 1.2, 0.8), vTint * vTint), keep);`)
      .replace("#include <normal_fragment_begin>", `vec3 ln = leaf(uLeafN).xyz * 2.0 - 1.0; vec3 wn = normalize(vRight * ln.x + vUp * ln.y + vTo * max(ln.z, 0.15) + vec3(0.0, 0.35, 0.0));
        vec3 normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); vec3 nonPerturbedNormal = normal;`)
      .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance += diffuseColor.rgb * (vec3(0.07, 0.1, 0.03) + vec3(0.75, 0.95, 0.2) * smoothstep(-0.25, 0.85, -dot(normalize(vTo), vec3(${SUN.toArray().map((v) => v.toFixed(3)).join(", ")}))) * (0.45 + 0.55 * smoothstep(-0.4, 0.8, ln.y)));`); // light that comes through the leaves
  };
  const shade = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  shade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLeaf: { value: map } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${treeVertex}`)
      .replace("#include <project_vertex>", `${treeBody(true)}\nvec4 mvPosition = viewMatrix * vec4(spot, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D uLeaf; varying vec2 vA; varying vec2 vB; varying vec2 vMix;\n${treeRead}`)
      .replace("#include <map_fragment>", "if (leaf(uLeaf).a < 0.45) discard;");
  };
  return { lit, shade };
}
