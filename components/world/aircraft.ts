import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, FramebufferTexture, HalfFloatType, HemisphereLight, LinearFilter, MathUtils, Mesh, MeshBasicMaterial,
  NoToneMapping, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Texture, type WebGLRenderer,
} from "three";
import { buildAircraft } from "./aircraft-model";
import { Pilot } from "./flight";
import { DISTANCE, Route } from "./routes";

/**
 * The picture of the flight. One aircraft lives as long as the page; flight.ts moves it, routes.ts knows the way.
 *
 * It is rendered lit and with its own shadow into a small texture (`hangar`), as large as it appears. That texture stands in
 * the layer over the page (`scene`) at the true depth of the aircraft, blurred along its movement and tinted by the air
 * between. Invisible walls in the plane of the page, one with the letters of the headline and one for every 3D picture on
 * screen, hide what is behind them.
 */

const quadVertex = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const craftFragment = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uScale, uBlur; uniform vec3 uAir; uniform float uFog, uFade; varying vec2 vUv;
  void main() {
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 9; i++) sum += texture2D(uMap, clamp(vUv + uBlur * (float(i) / 8.0 - 0.5), 0.002, 0.996) * uScale);
    sum /= 9.0;
    vec3 c = sum.rgb / max(sum.a, 0.0001);
    gl_FragColor = vec4(mix(c, uAir, uFog), sum.a * uFade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const shadowFragment = /* glsl */ `
  uniform sampler2D uMap; uniform vec2 uScale; uniform float uSoft, uFade; varying vec2 vUv;
  void main() {
    float a = 0.0;
    for (int i = 0; i < 20; i++) {
      float t = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 20.0) * uSoft;
      vec2 p = vUv + vec2(cos(t), sin(t)) * r;
      a += texture2D(uMap, clamp(p, 0.002, 0.996) * uScale).a;
    }
    gl_FragColor = vec4(0.05, 0.16, 0.34, a / 20.0 * uFade);
  }`;
const glowFragment = /* glsl */ `
  uniform float uPower; varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0, core = exp(-d * d * 26.0), halo = exp(-d * d * 5.0) * (1.0 - smoothstep(0.7, 1.0, d));
    gl_FragColor = vec4(mix(vec3(1.0, 0.58, 0.26), vec3(1.0, 0.95, 0.86), core), (core * 0.85 + halo * 0.34) * uPower);
  }`;
const vapourVertex = /* glsl */ `attribute vec4 aData; varying vec4 vData; void main() { vData = aData; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const vapourFragment = /* glsl */ `
  uniform vec3 uColor; uniform float uWisp; varying vec4 vData;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  void main() {
    // x: across, y: age 0…1, z: length of the way, w: strength
    float across = vData.x, age = vData.y;
    float n = noise(vec2(vData.z * 0.021, across * 1.6)) * 0.6 + noise(vec2(vData.z * 0.055, across * 3.4 + 7.0)) * 0.4;
    float body = exp(-across * across * 3.6) * (1.0 - smoothstep(0.75, 1.0, abs(across)));
    body *= mix(1.0, smoothstep(0.22, 0.72, n + 0.12), uWisp * smoothstep(0.04, 0.5, age));
    float a = body * smoothstep(0.0, 0.05, age) * pow(1.0 - age, 1.6) * vData.w;
    gl_FragColor = vec4(uColor, a);
  }`;

/** Vapour that hangs in the air where the aircraft has been, spreads and dissolves. */
class Trail {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly points: { p: Vector3; age: number; way: number; force: number }[];
  private wait = 0;
  private way = 0;
  constructor(private readonly count: number, private readonly life: number, private readonly from: number, private readonly to: number, wisp: number, color: Color) {
    this.points = Array.from({ length: count }, () => ({ p: new Vector3(), age: 1, way: 0, force: 0 }));
    const g = new BufferGeometry(), index: number[] = [];
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 6), 3));
    g.setAttribute("aData", new BufferAttribute(new Float32Array(count * 8), 4));
    for (let i = 1; i < count; i++) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    g.setIndex(index);
    this.mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, vertexShader: vapourVertex, fragmentShader: vapourFragment, uniforms: { uColor: { value: color }, uWisp: { value: wisp } } }));
    this.mesh.frustumCulled = false;
  }
  reset(at: Vector3) { for (const q of this.points) { q.p.copy(at); q.age = 1; q.force = 0; } }
  update(at: Vector3, force: number, dt: number, drift: number, size: number, eye: Vector3) {
    const { points, count } = this;
    this.way += points[0].p.distanceTo(at);
    this.wait += dt;
    if (this.wait > (this.life / count) * 1.04) {
      this.wait = 0;
      const old = points.pop()!;
      old.p.copy(at); old.age = 0;
      points.unshift(old);
    }
    const head = points[0];
    head.p.copy(at); head.age = 0; head.way = this.way; head.force = force;
    const position = this.mesh.geometry.getAttribute("position") as BufferAttribute, data = this.mesh.geometry.getAttribute("aData") as BufferAttribute;
    for (let i = 0; i < count; i++) {
      const q = points[i];
      if (i) { q.age = Math.min(1, q.age + dt / this.life); q.p.y += drift; }
      const a = points[Math.max(0, i - 1)].p, b = points[Math.min(count - 1, i + 1)].p;
      along.subVectors(a, b);
      across.crossVectors(along, view.subVectors(eye, q.p));
      const l = across.length();
      if (l > 0.001) across.multiplyScalar((size * (this.from + (this.to - this.from) * Math.sqrt(q.age))) / l);
      position.setXYZ(i * 2, q.p.x + across.x, q.p.y + across.y, q.p.z + across.z);
      position.setXYZ(i * 2 + 1, q.p.x - across.x, q.p.y - across.y, q.p.z - across.z);
      data.setXYZW(i * 2, 1, q.age, q.way, q.force);
      data.setXYZW(i * 2 + 1, -1, q.age, q.way, q.force);
    }
    position.needsUpdate = data.needsUpdate = true;
  }
}
const along = new Vector3(), across = new Vector3(), view = new Vector3();

/** An element of the page as an invisible wall at z = 0. */
export type Wall = { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; texture: FramebufferTexture | null };

export function createAircraft(small: boolean, sky: Texture) {
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 60, 9000), eye = camera.position;
  const hangar = new Scene(), close = new PerspectiveCamera(30, 1, 60, 9000);
  camera.matrixAutoUpdate = close.matrixAutoUpdate = false;
  hangar.environment = sky;
  hangar.environmentIntensity = 0.95;
  const model = buildAircraft(small), craft = model.root;
  hangar.add(craft);
  const sun = new DirectionalLight("#fff1da", 2.7), away = new Vector3(-0.5, 0.72, 0.62).normalize();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 512 : 1024);
  sun.shadow.bias = -0.0008;
  hangar.add(sun, sun.target, new HemisphereLight("#dcebff", "#3c5a86", 0.35));

  // The aircraft as it appears, only as many pixels as it needs
  const LIMIT = small ? 640 : 1024, REACH = 0.74;
  const photo = new WebGLRenderTarget(LIMIT, LIMIT, { type: HalfFloatType, samples: 4, generateMipmaps: false, minFilter: LinearFilter });
  photo.scissorTest = true;
  const scale = new Vector2(1, 1), air = new Color("#5b86b8"), airGoal = new Color();
  const sheet = new PlaneGeometry(2, 2);
  const card = new Mesh(sheet, new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: quadVertex, fragmentShader: craftFragment, uniforms: { uMap: { value: photo.texture }, uScale: { value: scale }, uBlur: { value: new Vector2() }, uAir: { value: air }, uFog: { value: 0 }, uFade: { value: 1 } } }));
  const ground = new Mesh(sheet, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: quadVertex, fragmentShader: shadowFragment, uniforms: { uMap: { value: photo.texture }, uScale: { value: scale }, uSoft: { value: 0.05 }, uFade: { value: 0 } } }));
  const glow = new Mesh(sheet, new ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: quadVertex, fragmentShader: glowFragment, uniforms: { uPower: { value: 0 } } }));
  card.renderOrder = 4; ground.renderOrder = 1; glow.renderOrder = 5;
  card.frustumCulled = ground.frustumCulled = glow.frustumCulled = false;
  scene.add(ground, card, glow);

  const vapour = new Color("#ffffff"), onDark = new Color("#e9f3ff"), onLight = new Color("#6f9ccb");
  const exhaust = new Trail(small ? 48 : 80, small ? 2 : 2.6, 0.022, 0.15, 1, vapour);
  const tips = [1, -1].map(() => new Trail(small ? 22 : 34, 0.85, 0.004, 0.014, 0.35, vapour));
  for (const t of [exhaust, ...tips]) { t.mesh.renderOrder = 3; scene.add(t.mesh); }

  // ---- walls
  const walls = new Map<string, Wall>();
  const makeWall = (map: Texture | null) => {
    const mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ colorWrite: false, alphaTest: 0.5, map, toneMapped: false }));
    mesh.renderOrder = -1;
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const headline = makeWall(new CanvasTexture(document.createElement("canvas")));
  let letters: { block: HTMLElement; pad: number } | null = null;
  const readLetters = () => {
    const block = document.querySelector<HTMLElement>("[data-letters]");
    letters = null;
    headline.visible = false;
    if (!block) return;
    const frame = block.getBoundingClientRect(), pad = 8, sharp = small ? 1.5 : 1.25, words = document.createElement("canvas");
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
    headline.material.map?.dispose();
    headline.material.map = new CanvasTexture(words);
    letters = { block, pad };
  };

  // ---- flight
  const route = new Route(), pilot = new Pilot({ cruise: 420, agility: 1.35 });
  let vw = 1, vh = 1, length = 180, begun = false, last = 0, time = 0, bright = 0, shade = 0, fade = 1, force = 0.6, calm = 0, shift = 0;
  const look = new Vector2(), before = new Vector2(), move = new Vector2(), tail = new Vector3(), tip = new Vector3(), centre = new Vector3();
  const measure = () => {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    length = vw < 768 ? MathUtils.clamp(vw * 0.3, 104, 150) : MathUtils.clamp(vw * 0.135, 140, 220);
    pilot.handling = vw < 768 ? { cruise: 235, agility: 1.55 } : { cruise: MathUtils.clamp(vw * 0.29, 300, 460), agility: 1.35 };
    pilot.sight = { side: vw / 2 - length * 0.36, top: vh / 2 - 60 - length * 0.3, bottom: vh / 2 - length * 0.28, eye: DISTANCE };
    route.read(vw, vh);
    readLetters();
    if (!begun && route.track) {
      begun = true;
      last = window.scrollY;
      shift = pilot.shift.y = route.offset(vh);
      // Over the hero it comes in from far away
      pilot.enter(route.track, route.leg.name === "hero" ? route.track.length * 0.76 : 0);
      for (const t of [exhaust, ...tips]) t.reset(pilot.position);
      const { mood } = route; air.set(mood.air); bright = mood.dark; shade = mood.shadow;
    }
  };

  /** A window into the space behind the page: whatever the eye does, the plane z = 0 stays exactly on the page. */
  const frustum = (c: PerspectiveCamera, x: number, y: number, halfX: number, halfY: number) => {
    const n = c.near / DISTANCE;
    c.matrix.makeTranslation(eye.x, eye.y, eye.z);
    c.matrixWorld.copy(c.matrix);
    c.matrixWorldInverse.copy(c.matrix).invert();
    c.projectionMatrix.makePerspective((x - halfX - eye.x) * n, (x + halfX - eye.x) * n, (y + halfY - eye.y) * n, (y - halfY - eye.y) * n, c.near, c.far);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  };
  /** Where a point in space appears in the plane of the page. */
  const seen = (p: Vector3, out: Vector2) => { const f = DISTANCE / (DISTANCE - p.z); return out.set(eye.x + (p.x - eye.x) * f, eye.y + (p.y - eye.y) * f); };
  const spot = new Vector2(), size = new Vector4();

  return {
    scene, camera, measure,
    /** Where it is, in pixels of the window. */
    get position() { seen(pilot.position, spot); return { x: spot.x + vw / 2, y: vh / 2 - spot.y }; },
    point(x: number, y: number) { look.set(x, y); },
    turn(position: number) { route.turn(position); },

    /** Lets a 3D picture hide the aircraft: copies what the renderer has just drawn, on the graphics card. */
    mask(renderer: WebGLRenderer, name: string, box: HTMLElement, w: number, h: number) {
      if (small) return;
      let wall = walls.get(name);
      if (wall?.texture && (wall.texture.image.width !== w || wall.texture.image.height !== h)) { wall.texture.dispose(); wall.texture = null; }
      if (!wall) walls.set(name, (wall = { mesh: makeWall(null), texture: null }));
      if (!wall.texture) {
        wall.texture = new FramebufferTexture(w, h);
        wall.texture.minFilter = wall.texture.magFilter = LinearFilter;
        wall.mesh.material.map = wall.texture;
        wall.mesh.material.needsUpdate = true;
        wall.mesh.userData.box = box;
      }
      renderer.copyFramebufferToTexture(wall.texture);
    },

    update(dt: number) {
      if (!begun) return;
      time += dt;
      const top = window.scrollY, moved = top - last;
      last = top;
      const { mood } = route, ease = (rate: number) => 1 - Math.exp(-dt * rate);
      // The section carries its track along; the pilot sees that as a target that moves
      shift += (route.offset(vh) - shift) * ease(7);
      pilot.shift.y = shift;
      pilot.boost += (MathUtils.clamp(Math.abs(route.velocity) / 2600, 0, 1) - pilot.boost) * ease(3);
      pilot.follow(route.track, route.pace);
      pilot.update(dt);

      // The eye drifts a little, follows the pointer and gives way when the page is scrolled
      eye.set(look.x * 70 + Math.sin(time * 0.23) * 26, -look.y * 44 + Math.sin(time * 0.31 + 2) * 16 - MathUtils.clamp(route.velocity / 40, -50, 50) * pilot.boost, DISTANCE);

      craft.position.copy(pilot.position);
      craft.quaternion.copy(pilot.attitude);
      craft.scale.setScalar(length);
      // Engines: a fine tremble, more under load
      force += (MathUtils.clamp(0.42 + pilot.thrust / (pilot.handling.cruise * 1.6) + (pilot.speed / pilot.handling.cruise - 1) * 0.4, 0.15, 1.15) - force) * ease(4);
      const shake = length * 0.0011 * (0.5 + force);
      craft.position.x += Math.sin(time * 71) * shake;
      craft.position.y += Math.sin(time * 83 + 1) * shake;
      craft.rotateZ(Math.sin(time * 59) * 0.0022);
      model.update(time, force);
      craft.updateMatrixWorld(true);

      bright += (mood.dark - bright) * ease(2.6);
      shade += (mood.shadow - shade) * ease(2.6);
      air.lerp(airGoal.set(mood.air), ease(2.6));
      vapour.lerpColors(onLight, onDark, bright);
      const depth = Math.max(0, -pilot.position.z);
      fade = 1 - 0.55 * MathUtils.smoothstep(depth, 2600, 5600);

      // The engines shine brightest from behind
      const behind = Math.max(0, pilot.direction.dot(tip.copy(pilot.position).sub(eye).normalize()));
      glow.position.copy(pilot.position).addScaledVector(pilot.direction, -0.52 * length);
      glow.scale.setScalar(length * (0.13 + 0.1 * force) * (1 + depth / 2600));
      glow.material.uniforms.uPower.value = (0.18 + 0.82 * behind) * (0.45 + 0.5 * force) * (0.96 + 0.04 * Math.sin(time * 47));

      const drift = MathUtils.clamp(moved * 0.35, -9, 9); // the air stays behind a little with the page
      calm += ((Math.abs(pilot.bank) > 0.3 ? 1 : 0) - calm) * ease(2);
      tail.set(0, -0.01, -0.56).applyMatrix4(craft.matrixWorld);
      exhaust.update(tail, (0.34 + 0.2 * force) * (0.62 + 0.38 * bright) * fade, dt, drift, length, eye);
      tips.forEach((t, i) => t.update(tip.set(i ? -0.355 : 0.355, -0.002, -0.4).applyMatrix4(craft.matrixWorld), calm * (0.3 + 0.35 * bright) * fade, dt, drift, length, eye));
    },

    render(renderer: WebGLRenderer, ratio: number) {
      if (!begun) return;
      const at = pilot.position;
      // Its place on the page and the square around it
      centre.copy(at).addScaledVector(pilot.direction, -0.1 * length);
      seen(centre, spot);
      const near = Math.max(120, DISTANCE - centre.z), half = (length * REACH * DISTANCE) / near * (1 + (length * 0.35) / near);
      const pixels = MathUtils.clamp(Math.ceil(half * 2 * ratio), 24, LIMIT);
      if (Math.abs(spot.x) - half < vw / 2 + 40 && Math.abs(spot.y) - half < vh / 2 + 40) {
        card.visible = true;
        frustum(close, spot.x, spot.y, half, half);
        sun.position.copy(at).addScaledVector(away, length * 2);
        sun.target.position.copy(at);
        const s = sun.shadow.camera;
        if (s.right !== length * 0.62) {
          s.left = s.bottom = -(s.right = s.top = length * 0.62);
          s.near = length; s.far = length * 3;
          sun.shadow.normalBias = length * 0.0035;
          s.updateProjectionMatrix();
        }
        size.set(0, 0, pixels, pixels);
        photo.viewport.copy(size);
        photo.scissor.copy(size);
        scale.setScalar(pixels / LIMIT);
        const tone = renderer.toneMapping;
        renderer.toneMapping = NoToneMapping;
        renderer.setRenderTarget(photo);
        renderer.clear();
        renderer.render(hangar, close);
        renderer.setRenderTarget(null);
        renderer.toneMapping = tone;
      } else card.visible = false;

      // The square stands where the aircraft is, parallel to the page
      const real = (half * near) / DISTANCE;
      card.position.copy(centre);
      card.scale.set(real, real, 1);
      const uniforms = card.material.uniforms, depth = Math.max(0, -at.z);
      // Shutter of 1/60 s
      move.copy(spot).sub(before);
      before.copy(spot);
      move.multiplyScalar(0.62);
      if (move.length() > 26) move.setLength(26);
      uniforms.uBlur.value.set(move.x / (half * 2), move.y / (half * 2));
      uniforms.uFog.value = (0.42 + 0.36 * bright) * (1 - Math.exp(-Math.max(0, depth - 120) / 2300));
      uniforms.uFade.value = fade;

      // Shadow on the page: the higher it flies, the further away and the softer
      const height = MathUtils.clamp(at.z + 1050, 120, 2000), strength = shade * 0.26 * MathUtils.clamp(1.25 - height / 2100, 0.25, 1);
      ground.visible = card.visible && strength > 0.01 && at.z > -1000;
      const lower = (DISTANCE - centre.z) / DISTANCE;
      ground.position.set(centre.x + height * 0.1 * lower, centre.y - height * 0.17 * lower, centre.z);
      ground.scale.copy(card.scale).multiplyScalar(0.94);
      ground.material.uniforms.uSoft.value = 0.02 + height / 16000;
      ground.material.uniforms.uFade.value = strength * MathUtils.smoothstep(at.z, -1000, -500);

      const stand = (mesh: Mesh, r: DOMRect, pad = 0) => {
        mesh.visible = r.bottom > 0 && r.top < vh && at.z < 60;
        mesh.position.set(r.left + r.width / 2 - vw / 2, vh / 2 - r.top - r.height / 2, 0);
        mesh.scale.set(r.width + pad * 2, r.height + pad * 2, 1);
      };
      if (letters) stand(headline, letters.block.getBoundingClientRect(), letters.pad);
      for (const w of walls.values()) stand(w.mesh, (w.mesh.userData.box as HTMLElement).getBoundingClientRect());

      frustum(camera, 0, 0, vw / 2, vh / 2);
      renderer.render(scene, camera);
    },

    async prepare(renderer: WebGLRenderer) {
      const image = new Image();
      image.src = "/brand/wordmark-navy.webp";
      await image.decode().then(() => model.dress(image)).catch(() => undefined);
      renderer.setRenderTarget(photo);
      const ready = renderer.compileAsync(hangar, close);
      renderer.setRenderTarget(null);
      await Promise.all([ready, renderer.compileAsync(scene, camera)]);
    },

    dispose() {
      route.dispose();
      model.dispose();
      photo.dispose();
      sun.shadow.map?.dispose();
      scene.traverse((o) => {
        const { geometry, material } = o as Partial<Mesh>;
        geometry?.dispose();
        for (const m of Array.isArray(material) ? material : material ? [material] : []) { (m as MeshBasicMaterial).map?.dispose(); m.dispose(); }
      });
    },
  };
}
