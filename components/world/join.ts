import { BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, PerspectiveCamera, Points, PointsMaterial, Scene, Vector3 } from "three";
import { columns, display, flask, handset, keyboard, molecule, mortarboard, notebook, stylus, tablet } from "./devices";
import { Partner, fitted, model } from "./models";
import { application, loadEmblem, plan, widget, workbench, type AppWords } from "./screens";
import { face, halo, lamps, lit, part, sheet, slab, surface } from "./studio";
import type { Diorama } from "./scenes";

/** The four pictures of "Join TSUE STATION": one for everybody who can apply. */
type Set = { root: Group; move(time: number, hover: number, dt: number): void; target?: [number, number, number]; from?: [number, number, number]; view?: number };

const ease = (x: number) => { const t = MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t); };
/** 0 → 1, a pause, and gently back again, once in `period` seconds. */
const breath = (t: number, period: number) => { const u = (t % period) / period; return u < 0.3 ? ease(u / 0.3) : u < 0.86 ? 1 : 1 - ease((u - 0.86) / 0.14); };

function product({ root, move, target = [0, 1.55, 0], from = [0.3, 0.3, 1], view = 4.7 }: Set): Diorama {
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 0.5, 60), light = lamps(3.6), focus = new Vector3(...target), base = new Vector3(...from).normalize(), eye = new Vector3(), up = new Vector3(0, 1, 0);
  scene.add(light.root, root); scene.environmentIntensity = 0.95; light.floor.material.opacity = 0.2;
  const gleam = halo("#9fd0ff", 5.6); gleam.position.set(0, target[1], -2.6); gleam.renderOrder = -1; scene.add(gleam);
  const aim = { x: 0, y: 0, on: 0 }, now = { x: 0, y: 0, on: 0 };
  return {
    scene, camera, studio: true,
    point(x, y, on) { aim.x = on ? x : 0; aim.y = on ? y : 0; aim.on = on ? 1 : 0; },
    update(time, dt, look, progress) {
      const k = 1 - Math.exp(-dt * 5); now.x += (aim.x - now.x) * k; now.y += (aim.y - now.y) * k; now.on += (aim.on - now.on) * k;
      move(time, now.on, dt);
      // Pointed at, the object comes closer and the lamps follow the hand
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2)), far = (view / 2 / half) * Math.max(1, 1 / camera.aspect) * (1 - now.on * 0.13);
      eye.copy(base).applyAxisAngle(up, Math.sin(time * 0.35) * 0.05 + now.x * 0.26 + look.x * 0.04); eye.y += (0.5 - progress) * 0.1 - now.y * 0.14;
      camera.position.copy(focus).addScaledVector(eye.normalize(), far); camera.lookAt(focus); camera.updateMatrixWorld();
      light.sun.position.set(-4 + now.x * 7, 9, 6 - now.y * 3); light.rim.intensity = 1.4 + now.on * 1.6; light.rim.position.x = 5 - now.x * 8; scene.environmentIntensity = 0.95 + now.on * 0.2;
      gleam.quaternion.copy(camera.quaternion); gleam.material.uniforms.uPower.value = 0.18 + now.on * 0.3;
    },
  };
}

async function student(words: AppWords) {
  await loadEmblem();
  const root = new Group(), bench = workbench(), note = notebook(bench.map), cap = mortarboard(), app = application(words), phone = handset(app.base);
  note.root.position.set(-0.12, 0, -0.15); note.root.rotation.y = 0.16; root.add(note.root, cap.root, phone.root);
  app.pieces.forEach((p) => part(phone.front, face(p.w, p.h, p.r), lit(p.map), [p.at[0], p.at[1], 0.079], [0, 0, 0], false));
  phone.root.scale.setScalar(0.5); cap.root.scale.setScalar(0.92);
  let typed = 0.35;
  return product({
    root, target: [0, 1.62, 0], from: [0.24, 0.27, 1], view: 5.0,
    move(t, hover, dt) {
      typed = (typed + dt * (0.09 + hover * 0.2)) % 2.25; bench.draw(Math.min(2, typed)); note.open(0.94 + 0.06 * hover);
      cap.root.position.set(-0.2, 2.72 + Math.sin(t * 1.05) * 0.09 + hover * 0.16, 0.1); cap.root.rotation.set(0.24 + Math.sin(t * 0.8) * 0.05, 0.72 + Math.sin(t * 0.5) * 0.16 + hover * 0.35, -0.1 + Math.sin(t * 0.65) * 0.04);
      cap.tassel.rotation.z = Math.sin(t * 1.5) * 0.12 - 0.02; cap.tassel.rotation.x = Math.sin(t * 1.2 + 1) * 0.1;
      phone.root.position.set(1.42, 0.98 + Math.sin(t * 0.9 + 1) * 0.05 + hover * 0.08, 0.95); phone.root.rotation.set(-0.06, -0.42 + Math.sin(t * 0.6) * 0.08, 0.05); phone.apart(0.3 * (1 - breath(t, 9)) + 0.02 + hover * 0.1);
    },
  });
}

async function researcher() {
  const root = new Group(), tool = fitted(await model("microscope"), 2.75), mol = molecule(0.235), cone = flask("cone", "#1f7fd6"), tubes = ["#e2a63a", "#1f9d6b", "#7a63c9"].map((c) => flask("tube", c));
  tool.position.set(-0.62, 0, -0.15); tool.rotation.y = 0.7;
  cone.position.set(1.05, 0, 0.75); cone.scale.setScalar(0.72); root.add(tool, mol, cone);
  const rack = surface({ color: "#dfe7ef", roughness: 0.35 }); part(root, slab(1.0, 0.36, 0.06, 0.05), rack, [1.12, 0.42, -0.35], [-Math.PI / 2, 0, 0]); part(root, slab(1.0, 0.36, 0.06, 0.05), rack, [1.12, 0.05, -0.35], [-Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) part(root, slab(0.06, 0.4, 0.3, 0.02), rack, [1.12 + s * 0.46, 0.24, -0.35]);
  tubes.forEach((f, i) => { f.position.set(0.82 + i * 0.3, 0.08, -0.35); f.scale.setScalar(0.84); root.add(f); });
  const n = 90, at = new Float32Array(n * 3), seed = Array.from({ length: n }, () => [Math.random() * 6.28, 0.5 + Math.random() * 1.5, Math.random() * 3.6, 0.3 + Math.random()]);
  const dust = new Points(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(at, 3)), new PointsMaterial({ map: sheet(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }).map, color: new Color("#2d86dc"), size: 0.075, transparent: true, depthWrite: false })); dust.frustumCulled = false; root.add(dust);
  let turn = 0, flow = 0;
  return product({
    root, target: [0.1, 1.5, 0], from: [0.18, 0.24, 1], view: 4.5,
    move(t, hover, dt) {
      turn += dt * (0.32 + hover * 0.9); flow += dt * (0.4 + hover); mol.position.set(0.98, 2.42 + Math.sin(t * 0.9) * 0.06, 0.1); mol.rotation.set(0.35 + Math.sin(t * 0.4) * 0.2, turn, 0.2);
      const p = dust.geometry.attributes.position as Float32BufferAttribute; seed.forEach(([a, r, y, v], i) => { const u = a + flow * v * 0.5; p.setXYZ(i, 0.98 + Math.cos(u) * r, 0.7 + ((y + flow * v * 0.22) % 3.2), Math.sin(u) * r * 0.8); }); p.needsUpdate = true;
    },
  });
}

async function staff() {
  await loadEmblem();
  const root = new Group(), screen = display(plan()), keys = keyboard(), pad = tablet(widget(2)), pen = stylus();
  screen.root.position.set(-0.05, 0, -0.5); keys.position.set(-0.45, 0, 0.85); pad.position.set(1.32, 0.62, 0.8); pad.rotation.set(-0.42, -0.42, 0, "YXZ"); pad.scale.setScalar(0.72); pen.scale.setScalar(0.8); root.add(screen.root, keys, pad, pen);
  const pieces = ([[0, -0.95, 1.95, 0.16, 1.02], [1, 0.12, 2.28, 0.34, 0.98], [2, 0.92, 1.55, 0.22, 0.94]] as const).map(([kind, x, y, z, s], i) => { const g = new Group(); part(g, slab(1.2, 0.8, 0.045, 0.09, 0.014), surface({ color: "#eef3f9", roughness: 0.3 })); part(g, face(1.17, 0.77, 0.08), lit(widget(kind)), [0, 0, 0.0235], [0, 0, 0], false); g.scale.setScalar(s * 0.86); root.add(g); return { g, x, y, z, i, far: new Vector3([-0.55, 0.3, 0.6][i], [1.1, 1.5, 0.9][i], [1.5, 1.1, 1.3][i]) }; });
  return product({
    root, target: [0, 1.5, 0], from: [0.26, 0.25, 1], view: 5.0,
    move(t, hover) {
      pieces.forEach(({ g, x, y, z, i, far }) => { const u = ease(MathUtils.clamp(breath(t, 10) * 1.5 - i * 0.25, 0, 1)), away = (1 - u) * 0.62; g.position.set(x + far.x * away, y + far.y * away * 0.45 + Math.sin(t * 0.9 + i * 2) * 0.035, z + far.z * away + hover * (0.22 + i * 0.08)); g.rotation.set(0.25 * away, (i - 1) * -0.12 - away * far.x * 0.35, 0.1 * away * (i - 1)); });
      pen.position.set(1.52 + Math.sin(t * 1.7) * 0.09, 1.12 + Math.sin(t * 3.1) * 0.012, 1.12 + Math.cos(t * 1.3) * 0.05); pen.rotation.set(0.5, 0, -0.55);
    },
  });
}

async function partner() {
  const root = new Group(), [one, two] = await Promise.all([model("partner-a"), model("partner-b")]), people = [new Partner(one, 1), new Partner(two, -1)], K = 2.9;
  const pair = new Group(); pair.scale.setScalar(K); pair.position.y = -1.36; pair.add(...people.map((p) => p.root)); root.add(pair);
  const chart = columns([0.7, 1.0, 1.35, 1.75, 2.3], 0.5, 0.33); chart.root.position.set(0, 0.62, -2.3); root.add(chart.root);
  const palm = new Vector3(), at = new Vector3();
  return product({
    root, target: [0, 1.66, 0], from: [0.16, 0.12, 1], view: 2.45,
    move(t, hover) {
      const u = breath(t, 11), near = ease(u * 1.15), shake = Math.sin(t * 7.5) * 0.018 * near * MathUtils.smoothstep(Math.sin(t * 0.57), 0.2, 0.9);
      people.forEach((p, i) => { const s = i ? -1 : 1; p.root.position.set(-s * (0.43 + (1 - near) * 0.07), 0, s * 0.1); });
      pair.updateWorldMatrix(true, true);
      people.forEach((p, i) => { const s = i ? -1 : 1; palm.set(-s * (1 - near) * 0.16, 1.08 + shake - (1 - near) * 0.05, s * (0.017 + (1 - near) * 0.02)); p.pose(at.copy(palm).multiplyScalar(K).add(pair.position), near, t, K); });
      chart.set(ease(near * 1.05) * (0.9 + hover * 0.1), MathUtils.clamp(near * 1.6 - 0.6, 0, 1), t);
    },
  });
}

export const JOIN: Record<string, (words: AppWords) => Promise<Diorama>> = { "join-student": student, "join-researcher": researcher, "join-staff": staff, "join-partner": partner };
