import { BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, Matrix4, Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, type Object3D, type WebGLRenderer } from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { gsap } from "gsap";
import { craftSpot } from "./craft-spot";
import { breathe } from "./kit";
import { bulb, coins, columns, handset, notebook } from "./devices";
import { application, candles, loadEmblem, plate, workbench, type AppWords } from "./screens";
import { cut, face, lamps, lit, part, slab, surface, veil } from "./studio";
import type { Diorama } from "./scenes";

/**
 * From an idea to a real product: a lamp gathers from light, becomes a notebook, that becomes a phone, the phone lies down
 * and carries the columns of a growing business, and the aircraft of the page flies through. One place, one camera, and
 * nothing is swapped: each object dissolves into the grains from which the next one is made.
 *
 * `at` 0…5 is the position in the story, and 5 is 0 again: the growth falls apart and its light becomes the next lamp. One GSAP
 * timeline holds every movement (story.tsx keeps the time).
 */
const SCENES = 5;
const smooth = (x: number, a: number, b: number) => MathUtils.smoothstep(x, a, b);

/** Grains of light: every one knows its place in the cloud and on the surface of each object. */
function grains(count: number) {
  const g = new BufferGeometry(), rnd = new Float32Array(count * 4), cloud = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random();
    const a = Math.random() * Math.PI * 2, r = 1.6 + Math.random() ** 0.6 * 5.2; cloud.set([Math.cos(a) * r, 0.1 + Math.random() * 4.6, Math.sin(a) * r * 0.62], i * 3);
  }
  g.setAttribute("position", new Float32BufferAttribute(cloud, 3));
  g.setAttribute("aRnd", new Float32BufferAttribute(rnd, 4));
  const at = [0, 1, 2, 3].map(() => new Matrix4());
  const u = { uM: { value: at }, uAt: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uShow: { value: 1 }, uDay: { value: 0 }, uUp: { value: 0 }, uWake: { value: new Vector3(99, 99, 99) } };
  const points = new Points(g, new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...u, uNight: { value: new Color("#bfe0ff") }, uInk: { value: new Color("#1668c9") } },
    vertexShader: /* glsl */ `
      attribute vec3 a0, a1, a2, a3; attribute vec4 aRnd; uniform mat4 uM[4]; uniform float uAt, uTime, uSize, uShow, uDay, uUp; uniform vec3 uWake; varying float vA; varying float vHot;
      vec3 flow(vec3 p) { return vec3(sin(p.y * 1.7 + uTime * 0.6) + cos(p.z * 2.1), sin(p.z * 1.5 - uTime * 0.5) + cos(p.x * 1.9), sin(p.x * 1.6 + uTime * 0.4) + cos(p.y * 2.3)); }
      void main() {
        vec3 to[5]; to[0] = position + 0.16 * flow(position * 0.6 + aRnd.xyz * 6.0); to[1] = (uM[0] * vec4(a0, 1.0)).xyz; to[2] = (uM[1] * vec4(a1, 1.0)).xyz; to[3] = (uM[2] * vec4(a2, 1.0)).xyz; to[4] = (uM[3] * vec4(a3, 1.0)).xyz;
        float k = clamp(uAt, 0.0, 4.9999), way = fract(k), own = smoothstep(aRnd.x * 0.42, aRnd.x * 0.42 + 0.58, way), mid = sin(own * 3.14159);
        vec3 a = to[0], b = to[1]; if (k >= 1.0) { a = to[1]; b = to[2]; } if (k >= 2.0) { a = to[2]; b = to[3]; } if (k >= 3.0) { a = to[3]; b = to[4]; } if (k >= 4.0) { a = to[4]; b = to[1]; }
        vec3 p = mix(a, b, own); float turn = mid * (0.7 + aRnd.y * 1.3), c = cos(turn), s = sin(turn);
        p.xz = mix(p.xz, mat2(c, -s, s, c) * p.xz * (1.0 + mid * 0.35 * aRnd.z), step(1.0, k) * 0.85); p += flow(p * 0.8 + aRnd.xyz * 3.0) * mid * 0.24;
        // dust that never becomes anything, and the wind of the start
        float dust = step(0.9, aRnd.w); p = mix(p, to[0], dust); p.y += uUp * (0.6 + aRnd.y * 3.4) * fract(aRnd.z + uTime * 0.22); p.x += uUp * aRnd.y * 1.7 * fract(aRnd.z + uTime * 0.22);
        vec3 off = p - uWake; p += normalize(off + 0.001) * 0.9 * exp(-dot(off, off) * 1.1);
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float wink = 0.55 + 0.45 * sin(uTime * (1.0 + aRnd.y * 3.0) + aRnd.x * 40.0);
        vA = (dust > 0.5 ? 0.5 * wink : max(uShow * (0.35 + 0.65 * wink), uUp * 0.6 * step(0.55, aRnd.x))) * smoothstep(-0.02, 0.12, p.y) * mix(1.0, 0.7, uDay); vHot = aRnd.y;
        gl_PointSize = min(26.0, uSize * (0.5 + aRnd.z * aRnd.z * 1.7) * (1.0 + mid * 0.5) / -mv.z);
      }`,
    fragmentShader: "uniform vec3 uNight, uInk; uniform float uDay; varying float vA, vHot; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.0, d); a = a * a * 0.75 + smoothstep(0.42, 0.18, d) * 0.6; vec3 c = mix(mix(uNight, vec3(1.0, 0.86, 0.6), step(0.86, vHot)), mix(uInk, vec3(0.86, 0.6, 0.2), step(0.9, vHot)), uDay); gl_FragColor = vec4(c, min(1.0, a) * vA); }",
  }));
  points.frustumCulled = false; points.renderOrder = 6;
  return {
    points, at, u,
    /** Spreads the grains over the surface of an object as it stands now. */
    settle(slot: 0 | 1 | 2 | 3, root: Object3D) {
      root.updateMatrixWorld(true);
      const home = root.matrixWorld.clone().invert(), out = new Float32Array(count * 3), p = new Vector3(), list: { s: MeshSurfaceSampler; m: Matrix4; w: number }[] = [];
      root.traverse((o) => { const m = o as Mesh; if (!m.isMesh || (m as { isInstancedMesh?: boolean }).isInstancedMesh || !(m.material as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial) return; m.geometry.computeBoundingSphere(); list.push({ s: new MeshSurfaceSampler(m).build(), m: home.clone().multiply(m.matrixWorld), w: m.geometry.boundingSphere!.radius ** 1.5 }); });
      const all = list.reduce((n, l) => n + l.w, 0); let i = 0;
      for (const [k, l] of list.entries()) { const until = k === list.length - 1 ? count : Math.min(count, i + Math.round((l.w / all) * count)); for (; i < until; i++) { l.s.sample(p); p.applyMatrix4(l.m).toArray(out, i * 3); } }
      // Neighbours in the list must not be neighbours in the picture
      for (let k = count - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); for (let c = 0; c < 3; c++) { const t = out[k * 3 + c]; out[k * 3 + c] = out[j * 3 + c]; out[j * 3 + c] = t; } }
      g.setAttribute(`a${slot}`, new Float32BufferAttribute(out, 3));
    },
  };
}

export async function story(words: AppWords, small: boolean): Promise<Diorama> {
  let box: HTMLElement | null = null;
  await loadEmblem();
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 60), stage = new Group(), light = lamps(5.5);
  scene.add(light.root, stage);
  const lamp = bulb(), bench = workbench(), byNote = cut(-1), byPhone = cut(-1), byGrow = cut(99);
  await breathe();
  const note = notebook(bench.map, byNote), app = application(words), phone = handset(app.base, byPhone);
  await breathe();
  const growth = columns([0.42, 0.62, 0.55, 0.86, 1.12, 1.48, 1.98], 0.4, 0.26, byGrow), piles = [5, 8, 3].map((n) => coins(n, byGrow));
  stage.add(lamp.root, note.root, phone.root, growth.root, ...piles.map((p) => p.root));
  // The pieces of the application hang in front of the phone before they find their places on its display
  const pieces = app.pieces.map((p) => { const g = new Group(); part(g, slab(p.w, p.h, 0.03, p.r, 0.01), surface({ color: "#dfe8f3", roughness: 0.3 }, byPhone)); part(g, face(p.w - 0.012, p.h - 0.012, p.r - 0.005), lit(p.map, byPhone), [0, 0, 0.0156], [0, 0, 0], false); phone.front.add(g); return { g, p }; });
  const base = part(phone.front, face(1.38, 2.98, 0.22), lit(plate(), byPhone), [0, 0, 0.0782], [0, 0, 0], false); base.material.transparent = true;
  const glass = [0, 1].map((i) => { const m = part(stage, face(2.3, 1.18, 0.09), lit(candles(), undefined, "#ffffff", 0.9), [0, 0, 0], [0, 0, 0], false); m.renderOrder = 5 + i; m.material.depthWrite = false; m.material.side = 2; return m; });
  glass[1].visible = false;
  const mist = grains(small ? 3200 : 8500); scene.add(mist.points);
  await breathe();

  // ---- the score
  const s = {
    bulbY: 2.62, bulbTurn: 0, bulbCut: 5, power: 1, note: -1, noteY: 1.0, noteTurn: -0.75, noteTilt: 0.1, open: 0.02, phone: -1, phoneY: 2.05, phoneTurn: 1.25, tip: 0, roll: 0, apart: 1, pieces: 0, plate: 0, size: 1,
    grow: 0, growCut: 99, rise: 0, coins: 0, candle: 0, grain: 1, show: 0, up: 0, day: 0, camA: 0.0, camY: 2.25, look: 2.05, far: 1, env: 0.9,
  };
  const score = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
  score.set({}, {}, SCENES)
    // 1 → 2: the lamp comes down and falls apart; the notebook is laid out of its light and opens
    .to(s, { bulbY: 2.2, bulbTurn: 0.7, duration: 0.45 }, 0.2).to(s, { bulbCut: -0.6, duration: 0.4, ease: "power1.in" }, 0.26).to(s, { power: 0.2, duration: 0.3 }, 0.4)
    .to(s, { show: 1, duration: 0.14 }, 0.24).to(s, { grain: 2, duration: 0.56, ease: "none" }, 0.27).to(s, { note: 5, duration: 0.34, ease: "power1.out" }, 0.62).to(s, { show: 0, duration: 0.16 }, 0.82)
    .to(s, { open: 1, duration: 0.36, ease: "power2.out" }, 0.66).to(s, { noteTurn: -0.34, noteY: 0.72, duration: 0.5, ease: "power2.out" }, 0.6).to(s, { camA: 0.16, camY: 2.7, look: 1.55, duration: 0.7 }, 0.3)
    .to(s, { day: 0.14, duration: 0.6 }, 0.4)
    // 2 → 3: the display leaves the notebook as a phone that is still in its layers
    .to(s, { noteTurn: 0.3, noteY: 1.0, duration: 0.7 }, 1.12).to(s, { note: -0.6, duration: 0.42, ease: "power1.in" }, 1.28).to(s, { show: 1, duration: 0.12 }, 1.26).to(s, { grain: 3, duration: 0.54, ease: "none" }, 1.3)
    .to(s, { phone: 5, duration: 0.36, ease: "power1.out" }, 1.56).to(s, { show: 0, duration: 0.16 }, 1.82).to(s, { apart: 0, duration: 0.44, ease: "power3.inOut" }, 1.62).to(s, { phoneTurn: 0.36, duration: 0.6, ease: "power2.out" }, 1.56)
    .to(s, { pieces: 1, duration: 0.36, ease: "none" }, 1.6).to(s, { camA: -0.12, camY: 2.2, look: 1.95, duration: 0.7 }, 1.3).to(s, { day: 1, duration: 0.55 }, 1.3).to(s, { phoneTurn: 0.12, duration: 0.34 }, 2.12)
    // 3 → 4: the phone lies down and becomes the ground on which the business grows
    .to(s, { tip: 1, roll: 1, phoneY: 0.32, duration: 0.42, ease: "power2.inOut" }, 2.2).to(s, { phoneTurn: 0.42, duration: 0.5 }, 2.36).to(s, { plate: 1, duration: 0.2 }, 2.3).to(s, { size: 1.12, duration: 0.5 }, 2.36)
    .to(s, { grow: 1, duration: 0.4, ease: "none" }, 2.52).to(s, { rise: 1, duration: 0.34, ease: "power1.inOut" }, 2.62).to(s, { coins: 1, duration: 0.36, ease: "none" }, 2.6).to(s, { candle: 1, duration: 0.3, ease: "power2.out" }, 2.6)
    .to(s, { camA: 0.1, camY: 2.35, look: 1.5, far: 1.02, duration: 0.7 }, 2.35)
    // 4 → 5: the wind of the start
    .to(s, { up: 1, duration: 0.4 }, 3.4).to(s, { camA: -0.2, camY: 1.2, look: 1.95, far: 1.1, duration: 0.75 }, 3.25).to(s, { phoneTurn: 0.68, duration: 0.75 }, 3.25).to(s, { grain: 4, duration: 0.3, ease: "none" }, 3.2)
    // 5 → 1: the growth falls apart from the top, night comes back, and the light gathers to the next idea
    .set(s, { growCut: 3.6, bulbY: 2.62, bulbTurn: 0 }, 4.12).to(s, { growCut: -0.6, duration: 0.42, ease: "power1.in" }, 4.14).to(s, { candle: 0, duration: 0.3 }, 4.12).to(s, { up: 0, duration: 0.4 }, 4.1)
    .set(s, { phone: 1.4 }, 4.38).to(s, { phone: -0.6, duration: 0.26, ease: "power1.in" }, 4.4).to(s, { show: 1, duration: 0.14 }, 4.18).to(s, { grain: 5, duration: 0.58, ease: "none" }, 4.24)
    .to(s, { bulbCut: 5, duration: 0.34, ease: "power1.out" }, 4.6).to(s, { power: 1, duration: 0.24 }, 4.74).to(s, { show: 0, duration: 0.16 }, 4.82)
    .to(s, { camA: 0, camY: 2.25, look: 2.05, far: 1, duration: 0.72 }, 4.24).to(s, { day: 0, duration: 0.55 }, 4.25);

  /** Puts every object where the score says. */
  const pose = (time: number) => {
    const bob = Math.sin(time * 0.9) * 0.045, slow = Math.sin(time * 0.43);
    lamp.root.visible = s.bulbCut > 0; lamp.root.position.set(0, s.bulbY + bob, 0); lamp.root.rotation.set(0.05 + 0.03 * slow, s.bulbTurn + time * 0.1, -0.07 + 0.035 * Math.sin(time * 0.57)); lamp.by.uCut.value = s.bulbCut;
    note.root.visible = s.note > 0; note.root.position.set(0, s.noteY - 0.55 + bob * 0.7 * Math.min(1, s.noteY), 0.25); note.root.rotation.set(s.noteTilt + 0.012 * slow, s.noteTurn + 0.03 * slow, 0); note.open(s.open); byNote.uCut.value = s.note;
    phone.root.visible = s.phone > 0; phone.root.position.set(0, s.phoneY + bob * (1 - s.tip * 0.75), 0); phone.root.scale.setScalar(s.size); phone.root.rotation.set(0, s.phoneTurn + 0.05 * slow * (1 - s.tip * 0.6), 0); phone.root.rotateX(-Math.PI / 2 * s.tip - 0.05 * (1 - s.tip)); phone.root.rotateZ(-Math.PI / 2 * s.roll);
    phone.apart(s.apart); byPhone.uCut.value = s.phone; (base.material as { opacity: number }).opacity = s.plate; base.visible = s.plate > 0.01;
    pieces.forEach(({ g, p }, i) => {
      const t = MathUtils.clamp(s.pieces * 1.75 - i * 0.18, 0, 1), e = 1 - (1 - t) ** 3, away = 1 - e, side = i % 2 ? 1 : -1;
      g.position.set(p.at[0] + side * away * (0.75 + i * 0.12), p.at[1] + away * (0.25 - i * 0.14) + Math.sin(time * 1.1 + i) * 0.05 * away, 0.095 + away * (0.75 + i * 0.16));
      g.rotation.set(0.12 * away * side, -0.5 * away * side, 0.06 * away); g.visible = s.phone > 2.5 && s.plate < 0.96; g.scale.setScalar((1 - s.plate * 0.96) * smooth(s.phone, 2.5, 4));
    });
    growth.root.position.set(0, s.phoneY + 0.09 * s.size + bob * 0.25, 0); growth.root.rotation.y = s.phoneTurn + 0.02 * slow; byGrow.uCut.value = s.growCut; growth.root.scale.setScalar(s.size); growth.set(s.grow, s.rise, time, 0.03); growth.root.visible = s.grow > 0.001 && s.growCut > 0;
    const a = growth.root.rotation.y, spot = (x: number, z: number) => [Math.cos(a) * x + Math.sin(a) * z, Math.cos(a) * z - Math.sin(a) * x] as const;
    piles.forEach((p, i) => { const [x, z] = spot([-1.36, -0.88, -0.4][i], [1.16, 1.3, 1.12][i]); p.root.position.set(x, 0, z); p.set(s.coins); p.root.visible = s.coins > 0 && s.growCut > 0; });
    const [gx, gz] = spot(-0.55, -0.85); glass[0].position.set(gx, 1.35 + s.candle * 0.75 + bob, gz); glass[0].rotation.y = a + 0.12; glass[0].material.opacity = s.candle * 0.95; glass[0].visible = s.candle > 0.01;
  };

  // Where the grains land: every object in the pose in which it appears
  const sampled = (at: number, slot: 0 | 1 | 2 | 3, root: Object3D) => { score.time(at); s.bulbCut = 5; pose(0); mist.settle(slot, root); };
  sampled(0, 0, lamp.root); await breathe();
  sampled(1, 1, note.root); await breathe();
  sampled(2, 2, phone.root); await breathe();
  sampled(3, 3, growth.root); await breathe();
  score.time(0);

  let wanted = 0, at = 0, write = 0, born = -1, seen = 0.5; const wake = new Vector3(), ray = new Vector3(), sway = new Vector3();
  const mirror = small ? null : veil(0.3), over = new Scene(); if (mirror) over.add(mirror);
  const eye = new Vector3(), home = new Vector3();
  scene.environmentIntensity = 0.9;
  return {
    scene, camera, studio: true, steady: true,
    setStage(position) { wanted = position; },
    update(time, dt, look, progress) {
      seen = progress;
      // The shorter way round: 5 is 0 again
      const gap = MathUtils.euclideanModulo(wanted - at + SCENES / 2, SCENES) - SCENES / 2; at = MathUtils.euclideanModulo(at + gap * (1 - Math.exp(-dt * 5.5)), SCENES);
      // Already in view: the still shows a finished lamp, so it stays one
      if (born < 0) born = seen > 0.3 && seen < 0.9 ? 1 : 0;
      // The lamp gathers while the section comes into view, never faster than the eye can follow
      const wish = at > 0.15 || seen > 0.3 ? 1 : 0; born = MathUtils.clamp(born + Math.sign(wish - born) * dt * 0.42, 0, 1);
      if (at > 0.3) born = 1; // also after a full round: the lamp is already lit
      score.time(at);
      const early = at < 0.24;
      if (early) { s.grain = smooth(born, 0, 0.72); s.show = 1 - smooth(born, 0.66, 1); s.bulbCut = -0.6 + 5.6 * smooth(born, 0.34, 0.86); s.power = smooth(born, 0.72, 1); }
      pose(time);
      lamp.update(time, s.power, camera); 
      // Somebody works on the notebook: first the code, then the design
      if (at < 0.6 || at > 1.75) write = 0; else if (at > 0.72) write = Math.min(2, write + dt * 0.5);
      bench.draw(write);
      const day = s.day; light.sun.intensity = 1.1 + day * 1.25; light.fill.intensity = 0.22 + day * 0.5; light.rim.intensity = 2.3 - day * 0.8; light.floor.material.opacity = 0.42 - day * 0.18; scene.environmentIntensity = 0.7 + day * 0.35;
      light.sun.position.set(-4 + look.x * 2.2, 9, 6 + look.y * 1.5);
      // Camera: keeps the object in its part of the picture, whatever the shape
      const wide = camera.aspect > 1.12, half = Math.tan(MathUtils.degToRad(camera.fov / 2)), far = Math.max(4.7 / 2 / half, (wide ? 7.3 : 4.35) / 2 / (half * camera.aspect)) * s.far;
      const angle = s.camA + Math.sin(time * 0.21) * 0.035 + look.x * 0.13; home.set(0, s.look, 0); eye.set(Math.sin(angle) * far, s.camY + look.y * -0.45 + Math.sin(time * 0.33) * 0.04, Math.cos(angle) * far);
      camera.position.copy(eye); camera.lookAt(home); if (at > 3.3) camera.rotateZ(-0.03 * smooth(at, 3.3, 3.9) * (1 - smooth(at, 4.2, 4.8)));
      const a = camera.aspect * 1000; if (wide) camera.setViewOffset(a, 1000, -a * 0.155, 10, a, 1000); else camera.setViewOffset(a, 1000, 0, -30, a, 1000);
      camera.updateMatrixWorld();
      // Grains
      const u = mist.u; u.uTime.value = time; u.uAt.value = s.grain; u.uShow.value = s.show; u.uUp.value = s.up; u.uDay.value = smooth(day, 0.25, 0.8); u.uSize.value = small ? 62 : 74;
      for (const [i, r] of [lamp.root, note.root, phone.root, growth.root].entries()) { r.updateMatrix(); mist.at[i].copy(r.matrix); }
      if (craftSpot.on && at > 3 && box) { const r = box.getBoundingClientRect(); ray.set(((craftSpot.x - r.left) / r.width) * 2 - 1, 1 - ((craftSpot.y - r.top) / r.height) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); wake.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z); sway.lerp(wake, Math.min(1, dt * 12)); u.uWake.value.copy(sway); } else u.uWake.value.set(99, 99, 99);
    },
    place(el) { box = el; },
    draw(renderer: WebGLRenderer) {
      const auto = renderer.shadowMap.autoUpdate;
      if (mirror) {
        // A polished floor: the scene upside down first, faded towards the bottom, then the scene itself
        renderer.shadowMap.autoUpdate = false; stage.scale.y = -1; light.floor.visible = mist.points.visible = false;
        renderer.render(scene, camera); renderer.render(over, camera); renderer.clearDepth();
        stage.scale.y = 1; light.floor.visible = mist.points.visible = true; renderer.shadowMap.autoUpdate = auto;
      }
      renderer.render(scene, camera);
    },
    dispose() { score.kill(); mist.points.geometry.dispose(); },
  };
}
