import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute, Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Building kit of the architectural miniatures: everything is original geometry, 1 unit = 1 metre, people look along +z.
 * All parts of one object that share a surface become a single mesh with coloured vertices, so a whole room costs a
 * handful of draw calls and all rooms together use four materials.
 */
export type V3 = [number, number, number];
type Skin = "matt" | "metal" | "glow" | "glass";
type Put = { at?: V3; turn?: V3; size?: V3; skin?: Skin };

const surfaces: Record<Skin, MeshStandardMaterial | MeshBasicMaterial> = {
  matt: new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 }),
  metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.72 }),
  glow: new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
  glass: new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.3, depthWrite: false }),
};

/** Natural colours of the objects. The interface around them stays blue and white. */
export const C = {
  white: "#f4f6f8", paper: "#fffdf8", wall: "#e9eef4", wallBlue: "#cfdfee", concrete: "#c9ced4", silver: "#bcc4cc", steel: "#8b949e", dark: "#27303b",
  oak: "#c89f6d", oakLight: "#dcbc8f", walnut: "#8a5a38", blue: "#0b57a8", navy: "#123c73", sky: "#7db7e8", glass: "#bfe0fb",
  emerald: "#1f9d6b", green: "#4f9a4b", leaf: "#3f8743", leafLight: "#74b25c", grass: "#86ad63", amber: "#f0a52b", orange: "#e87f35", violet: "#7a63c9", red: "#cf4b43", terracotta: "#c5714a",
};

export class Kit {
  private bins: Partial<Record<Skin, BufferGeometry[]>> = {};
  private base = new Matrix4();
  private stack: Matrix4[] = [];

  /** Everything added inside `fn` is placed relative to this point. */
  at(position: V3, turnY: number, fn: () => void) {
    this.stack.push(this.base.clone());
    this.base.multiply(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(0, turnY, 0)), new Vector3(1, 1, 1)));
    fn();
    this.base = this.stack.pop()!;
    return this;
  }

  add(shape: BufferGeometry, color: string, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], skin = "matt" }: Put = {}) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    if (g !== shape) shape.dispose();
    g.deleteAttribute("uv");
    g.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...size)).premultiply(this.base));
    const { r, g: green, b } = new Color(color);
    const n = g.attributes.position.count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([r, green, b], i * 3);
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    (this.bins[skin] ??= []).push(g);
    return this;
  }

  box(w: number, h: number, d: number, at: V3, color: string, put: Omit<Put, "at"> & { soft?: number } = {}) {
    const soft = Math.min(put.soft ?? 0, w / 2.01, h / 2.01, d / 2.01);
    return this.add(soft ? new RoundedBoxGeometry(w, h, d, 1, soft) : new BoxGeometry(w, h, d), color, { ...put, at });
  }

  tube(top: number, bottom: number, h: number, at: V3, color: string, put: Omit<Put, "at"> & { sides?: number } = {}) {
    return this.add(new CylinderGeometry(top, bottom, h, put.sides ?? 18), color, { ...put, at });
  }

  ball(r: number, at: V3, color: string, put: Omit<Put, "at"> = {}) {
    return this.add(new SphereGeometry(r, 18, 12), color, { ...put, at });
  }

  /** The finished object. `lit` parts (screens, lamps) neither cast nor receive shadows. */
  build(): Group {
    const group = new Group();
    for (const skin of Object.keys(this.bins) as Skin[]) {
      const mesh = new Mesh(mergeGeometries(this.bins[skin]!), surfaces[skin]);
      this.bins[skin]!.forEach((g) => g.dispose());
      const solid = skin === "matt" || skin === "metal";
      mesh.castShadow = solid;
      mesh.receiveShadow = solid;
      group.add(mesh);
    }
    this.bins = {};
    return group;
  }
}

/** Lets the browser answer clicks and scrolling between two pieces of building work. */
export const breathe = () => new Promise<void>((done) => { setTimeout(done, 0); });

export const make = (fn: (k: Kit) => void) => {
  const k = new Kit();
  fn(k);
  return k.build();
};

// ------------------------------------------------------------------ screens: every one shows something that belongs to the work
export type Show = "code" | "app" | "chart" | "deck" | "slide" | "canvas" | "map" | "design" | "video" | "wait";

/** A picture made of flat plates, w × h, facing +z. */
export function picture(k: Kit, w: number, h: number, show: Show, at: V3, turnY = 0, tilt = 0) {
  const plate = (x: number, y: number, pw: number, ph: number, color: string, z = 1) => {
    // x, y from the top left corner, everything in fractions of the picture
    const px = (x + pw / 2 - 0.5) * w, py = (0.5 - y - ph / 2) * h;
    const c = Math.cos(tilt), s = Math.sin(tilt), dz = z * 0.004;
    k.add(new BoxGeometry(pw * w, ph * h, 0.002), color, { at: [px, py * c - dz * s, py * s + dz * c], turn: [tilt, 0, 0], skin: "glow" });
  };
  k.at(at, turnY, () => {
    if (show === "code") {
      plate(0, 0, 1, 1, "#101c2e", 0);
      const colors = ["#7db7e8", "#8fd3a8", "#f0c274", "#c4b3f2"];
      for (let i = 0; i < 8; i++) for (let j = 0, x = 0.08 + (i % 3) * 0.06; j < 3; j++) { const l = 0.08 + ((i * 7 + j * 5) % 6) * 0.035; plate(x, 0.1 + i * 0.1, l, 0.045, colors[(i + j) % 4]); x += l + 0.03; }
    } else if (show === "app") {
      plate(0, 0, 1, 1, "#ffffff", 0); plate(0, 0, 1, 0.16, "#0b57a8"); plate(0.08, 0.24, 0.84, 0.28, "#cfe6fb"); plate(0.12, 0.3, 0.3, 0.05, "#0b57a8", 2); plate(0.12, 0.38, 0.5, 0.035, "#7fa9cf", 2);
      for (let i = 0; i < 2; i++) { plate(0.08 + i * 0.44, 0.58, 0.4, 0.2, i ? "#ffe3b8" : "#cdeedd"); plate(0.12 + i * 0.44, 0.64, 0.18, 0.04, i ? "#e8932c" : "#1f9d6b", 2); }
      plate(0.24, 0.85, 0.52, 0.09, "#1f9d6b");
    } else if (show === "chart") {
      plate(0, 0, 1, 1, "#ffffff", 0); plate(0.07, 0.1, 0.34, 0.05, "#123c73"); plate(0.07, 0.86, 0.86, 0.012, "#b9c9da");
      [0.2, 0.28, 0.25, 0.4, 0.47, 0.6].forEach((v, i) => plate(0.1 + i * 0.14, 0.86 - v, 0.085, v, i > 3 ? "#1f9d6b" : "#5aa2de"));
    } else if (show === "deck" || show === "slide") {
      plate(0, 0, 1, 1, "#0b3c7c", 0); plate(0.07, 0.14, 0.42, 0.08, "#ffffff"); plate(0.07, 0.27, 0.32, 0.04, "#83c9f4"); plate(0.07, 0.42, 0.36, 0.035, "#c8def2"); plate(0.07, 0.5, 0.3, 0.035, "#c8def2"); plate(0.07, 0.58, 0.34, 0.035, "#c8def2");
      if (show === "deck") [0.18, 0.3, 0.46, 0.64].forEach((v, i) => plate(0.56 + i * 0.1, 0.86 - v, 0.07, v, i === 3 ? "#f0a52b" : "#83c9f4"));
    } else if (show === "canvas") {
      plate(0, 0, 1, 1, "#fbfcfd", 0);
      const notes = ["#ffd56b", "#8fd3a8", "#9cc8f0", "#f6a98a", "#c9bbf3"];
      for (let i = 0; i < 5; i++) { plate(0.03 + i * 0.19, 0.06, 0.18, 0.56, "#e6eef6"); plate(0.055 + i * 0.19, 0.12, 0.09, 0.13, notes[i], 2); plate(0.09 + i * 0.19, 0.32, 0.09, 0.13, notes[(i + 2) % 5], 2); }
      for (let i = 0; i < 2; i++) { plate(0.03 + i * 0.475, 0.66, 0.465, 0.28, "#e6eef6"); plate(0.08 + i * 0.475, 0.73, 0.1, 0.13, notes[i + 1], 2); }
    } else if (show === "map") {
      plate(0, 0, 1, 1, "#dfeedd", 0); plate(0, 0.42, 1, 0.07, "#ffffff"); plate(0.34, 0, 0.06, 1, "#ffffff"); plate(0.68, 0.42, 0.05, 0.58, "#ffffff"); plate(0.45, 0.1, 0.4, 0.22, "#b7d8f3");
      for (const [x, y] of [[0.2, 0.2], [0.5, 0.62], [0.8, 0.7], [0.14, 0.72]]) plate(x, y, 0.06, 0.09, "#e87f35", 2);
    } else if (show === "design") {
      plate(0, 0, 1, 1, "#f2f5f9", 0); plate(0, 0, 0.16, 1, "#dbe4ee"); plate(0.24, 0.12, 0.22, 0.7, "#ffffff"); plate(0.52, 0.12, 0.22, 0.7, "#ffffff"); plate(0.27, 0.2, 0.16, 0.2, "#7a63c9", 2); plate(0.55, 0.2, 0.16, 0.12, "#f0a52b", 2); plate(0.55, 0.38, 0.16, 0.28, "#9cc8f0", 2); plate(0.27, 0.48, 0.12, 0.05, "#123c73", 2); plate(0.8, 0.12, 0.14, 0.34, "#ffffff");
    } else if (show === "video") {
      plate(0, 0, 1, 1, "#16324f", 0);
      for (let i = 0; i < 4; i++) { const x = 0.06 + (i % 2) * 0.46, y = 0.09 + (i > 1 ? 0.44 : 0); plate(x, y, 0.42, 0.38, ["#c8def2", "#f7dcc0", "#cdeedd", "#dcd4f7"][i]); plate(x + 0.15, y + 0.08, 0.12, 0.14, ["#a7724f", "#e0b08c", "#7d5138", "#cf9a73"][i], 2); plate(x + 0.1, y + 0.23, 0.22, 0.15, [C.blue, C.emerald, C.amber, C.violet][i], 2); }
    } else {
      // A place that is still free
      plate(0, 0, 1, 1, "#e3f0fc", 0); plate(0.36, 0.2, 0.28, 0.3, "#b8d8f4"); plate(0.24, 0.62, 0.52, 0.06, "#b8d8f4"); plate(0.33, 0.74, 0.34, 0.045, "#cfe4f7");
    }
  });
}

export function monitor(k: Kit, show: Show, at: V3, turnY = 0, w = 0.62) {
  k.at(at, turnY, () => {
    k.box(w, w * 0.6, 0.03, [0, w * 0.3 + 0.13, 0], C.dark, { soft: 0.012 }).tube(0.02, 0.02, 0.16, [0, 0.08, -0.03], C.silver, { skin: "metal" }).box(0.24, 0.012, 0.16, [0, 0.006, -0.02], C.silver, { skin: "metal" });
    picture(k, w * 0.95, w * 0.55, show, [0, w * 0.3 + 0.13, 0.017]);
  });
}

export function laptop(k: Kit, show: Show, at: V3, turnY = 0, s = 1) {
  k.at(at, turnY, () => {
    k.box(0.36 * s, 0.016 * s, 0.25 * s, [0, 0.008 * s, 0], C.silver, { soft: 0.006, skin: "metal" }).box(0.31 * s, 0.004, 0.12 * s, [0, 0.018 * s, -0.03 * s], "#39434e");
    k.box(0.36 * s, 0.24 * s, 0.012 * s, [0, 0.128 * s, -0.155 * s], C.silver, { turn: [-0.24, 0, 0], soft: 0.005, skin: "metal" });
    picture(k, 0.33 * s, 0.21 * s, show, [0, 0.13 * s, -0.146 * s], 0, -0.24);
  });
}

export function phone(k: Kit, show: Show, at: V3, turnY = 0, s = 1, tilt = -0.25) {
  k.at(at, turnY, () => {
    k.box(0.36 * s, 0.74 * s, 0.04 * s, [0, 0.37 * s, 0], "#1d2733", { turn: [tilt, 0, 0], soft: 0.018 * s, skin: "metal" });
    picture(k, 0.32 * s, 0.68 * s, show, [0, 0.37 * s, 0.024 * s], 0, tilt);
  });
}

export function wallScreen(k: Kit, show: Show, at: V3, turnY = 0, w = 1.8, h = 1.05) {
  k.at(at, turnY, () => { k.box(w + 0.08, h + 0.08, 0.05, [0, 0, 0], C.dark, { soft: 0.02 }); picture(k, w, h, show, [0, 0, 0.027]); });
}

// ------------------------------------------------------------------ furniture
export function desk(k: Kit, at: V3, turnY = 0, w = 1.4, d = 0.7, top = C.oakLight) {
  k.at(at, turnY, () => {
    k.box(w, 0.045, d, [0, 0.735, 0], top, { soft: 0.014 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.045, 0.71, 0.045, [x * (w / 2 - 0.07), 0.355, z * (d / 2 - 0.07)], C.white);
  });
}
export function roundTable(k: Kit, at: V3, r = 0.7, h = 0.74, top = C.oakLight) {
  k.at(at, 0, () => { k.tube(r, r, 0.045, [0, h, 0], top, { sides: 40 }).tube(0.05, 0.05, h, [0, h / 2, 0], C.steel, { skin: "metal" }).tube(r * 0.42, r * 0.46, 0.03, [0, 0.015, 0], C.steel, { sides: 28, skin: "metal" }); });
}
export function chair(k: Kit, at: V3, turnY = 0, color = C.navy) {
  k.at(at, turnY, () => {
    k.box(0.46, 0.07, 0.44, [0, 0.445, 0], color, { soft: 0.03 }).box(0.44, 0.44, 0.05, [0, 0.74, -0.22], color, { turn: [-0.1, 0, 0], soft: 0.024 }).tube(0.025, 0.025, 0.36, [0, 0.24, 0], C.steel, { skin: "metal" });
    for (let i = 0; i < 5; i++) k.box(0.05, 0.03, 0.27, [Math.sin((i * 2 * Math.PI) / 5) * 0.13, 0.045, Math.cos((i * 2 * Math.PI) / 5) * 0.13], C.steel, { turn: [0, (i * 2 * Math.PI) / 5, 0], skin: "metal" });
  });
}
export function armchair(k: Kit, at: V3, turnY = 0, color = C.terracotta, w = 0.86) {
  k.at(at, turnY, () => {
    k.box(w, 0.24, 0.78, [0, 0.28, 0], color, { soft: 0.07 }).box(w, 0.62, 0.2, [0, 0.55, -0.34], color, { turn: [-0.12, 0, 0], soft: 0.08 }).box(0.16, 0.42, 0.76, [-w / 2 + 0.04, 0.36, 0], color, { soft: 0.07 }).box(0.16, 0.42, 0.76, [w / 2 - 0.04, 0.36, 0], color, { soft: 0.07 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube(0.02, 0.014, 0.16, [x * (w / 2 - 0.1), 0.08, z * 0.3], C.walnut);
  });
}
export function plant(k: Kit, at: V3, s = 1, pot = C.white) {
  k.at(at, 0, () => {
    k.tube(0.17 * s, 0.13 * s, 0.32 * s, [0, 0.16 * s, 0], pot, { sides: 22 }).tube(0.155 * s, 0.155 * s, 0.02, [0, 0.315 * s, 0], "#4b3526");
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, tilt = 0.25 + (i % 4) * 0.2, l = (0.5 + (i % 3) * 0.14) * s;
      k.add(new SphereGeometry(1, 10, 6), i % 3 ? C.leaf : C.leafLight, { at: [Math.sin(a) * Math.sin(tilt) * l * 0.62, 0.33 * s + Math.cos(tilt) * l * 0.62, Math.cos(a) * Math.sin(tilt) * l * 0.62], turn: [Math.cos(a) * tilt, 0, -Math.sin(a) * tilt], size: [0.075 * s, l * 0.56, 0.028 * s] });
    }
  });
}
export function tree(k: Kit, at: V3, s = 1, tall = false) {
  k.at(at, at[0] * 3, () => {
    k.tube(0.07 * s, 0.11 * s, 1.1 * s, [0, 0.55 * s, 0], "#7b5639", { sides: 9 });
    if (tall) for (let i = 0; i < 4; i++) k.add(new CylinderGeometry(0.02 * s, (0.68 - i * 0.13) * s, 0.95 * s, 11), i % 2 ? C.leaf : "#35753d", { at: [0, (1.1 + i * 0.52) * s, 0], turn: [0, i, 0] });
    else [[0, 1.65, 0, 0.72], [0.45, 1.4, 0.15, 0.5], [-0.42, 1.45, 0.1, 0.52], [0.08, 1.42, -0.42, 0.5], [0.05, 2.08, 0.05, 0.5]].forEach(([x, y, z, r], i) => k.add(new IcosahedronGeometry(r * s, 2), [C.leaf, C.leafLight, C.green, C.leaf, C.leafLight][i], { at: [x * s, y * s, z * s] }));
  });
}
export function floorLamp(k: Kit, at: V3, h = 1.6) {
  k.at(at, 0, () => { k.tube(0.13, 0.13, 0.025, [0, 0.012, 0], C.dark).tube(0.012, 0.012, h, [0, h / 2, 0], C.dark).tube(0.12, 0.18, 0.24, [0, h, 0], "#fff1d2", { skin: "glow" }); });
}
export function pendant(k: Kit, at: V3, drop: number, color = C.dark) {
  k.at(at, 0, () => { k.tube(0.006, 0.006, drop, [0, drop / 2 + 0.1, 0], C.dark, { sides: 6 }).tube(0.05, 0.17, 0.16, [0, 0.08, 0], color).ball(0.06, [0, 0, 0], "#fff0c8", { skin: "glow" }); });
}
export function shelf(k: Kit, at: V3, turnY = 0, w = 1.3, h = 1.7) {
  const books = [C.blue, C.amber, C.emerald, C.red, C.violet, C.sky, C.white, C.terracotta];
  k.at(at, turnY, () => {
    k.box(0.04, h, 0.3, [-w / 2, h / 2, 0], C.oak).box(0.04, h, 0.3, [w / 2, h / 2, 0], C.oak).box(w, h, 0.02, [0, h / 2, -0.14], C.oakLight);
    const rows = Math.round(h / 0.42);
    for (let r = 0; r <= rows; r++) k.box(w, 0.035, 0.3, [0, 0.03 + (r * (h - 0.06)) / rows, 0], C.oak);
    for (let r = 0; r < rows; r++) for (let i = 0, x = -w / 2 + 0.08; x < w / 2 - 0.16; i++) {
      const n = (r * 5 + i * 3) % 8, bw = 0.045 + (n % 3) * 0.014, bh = 0.2 + (n % 4) * 0.028;
      if ((i + r * 2) % 7 < 5) k.box(bw, bh, 0.2, [x, 0.05 + (r * (h - 0.06)) / rows + bh / 2, 0.01], books[n]);
      x += bw + 0.008;
    }
  });
}
export function whiteboard(k: Kit, at: V3, turnY = 0, w = 1.9, h = 1.1) {
  k.at(at, turnY, () => {
    k.box(w + 0.07, h + 0.07, 0.03, [0, 0, 0], C.silver, { soft: 0.012, skin: "metal" }).box(w, h, 0.012, [0, 0, 0.018], "#ffffff");
    const line = (x: number, y: number, l: number, turn: number, color = C.navy) => k.box(l, 0.016, 0.004, [x, y, 0.027], color, { turn: [0, 0, turn] });
    // a sketched product, arrows and notes
    line(-0.62, 0.32, 0.42, 0); line(-0.62, -0.1, 0.42, 0); line(-0.83, 0.11, 0.42, Math.PI / 2); line(-0.41, 0.11, 0.42, Math.PI / 2); line(-0.62, 0.2, 0.24, 0, C.sky); line(-0.62, 0.08, 0.28, 0, C.sky);
    line(-0.2, 0.12, 0.26, 0, C.orange); line(-0.11, 0.16, 0.1, -0.7, C.orange); line(-0.11, 0.08, 0.1, 0.7, C.orange);
    k.add(new TorusGeometry(0.17, 0.009, 6, 30), C.emerald, { at: [0.18, 0.13, 0.028] }); line(0.18, 0.13, 0.15, 0.5, C.emerald);
    ["#ffd56b", "#8fd3a8", "#9cc8f0", "#f6a98a", "#ffd56b", "#c9bbf3"].forEach((c, i) => k.box(0.15, 0.15, 0.006, [0.52 + (i % 2) * 0.19, 0.33 - Math.floor(i / 2) * 0.21, 0.028], c, { turn: [0, 0, (i % 3) * 0.05 - 0.05] }));
    line(-0.5, -0.34, 0.5, 0, "#7d93a8"); line(-0.56, -0.41, 0.38, 0, "#7d93a8"); line(0.1, -0.36, 0.34, 0, "#7d93a8");
  });
}
export function cup(k: Kit, at: V3, color = C.white) { k.tube(0.036, 0.028, 0.085, [at[0], at[1] + 0.043, at[2]], color, { sides: 14 }); }
export function papers(k: Kit, at: V3, turnY = 0, n = 3) {
  k.at(at, turnY, () => { for (let i = 0; i < n; i++) { k.box(0.21, 0.004, 0.297, [i * 0.19 - 0.12, 0.004 + i * 0.002, (i % 2) * 0.05], C.paper, { turn: [0, i * 0.28 - 0.2, 0] }); k.box(0.13, 0.002, 0.012, [i * 0.19 - 0.12, 0.009, (i % 2) * 0.05 - 0.07], C.navy, { turn: [0, i * 0.28 - 0.2, 0] }).box(0.13, 0.002, 0.1, [i * 0.19 - 0.12, 0.009, (i % 2) * 0.05 + 0.03], [C.sky, C.amber, C.emerald][i % 3], { turn: [0, i * 0.28 - 0.2, 0] }); } });
}
export function printer3d(k: Kit, at: V3, turnY = 0) {
  k.at(at, turnY, () => {
    k.box(0.5, 0.07, 0.46, [0, 0.035, 0], C.dark, { soft: 0.02 }).box(0.5, 0.05, 0.46, [0, 0.6, 0], C.dark, { soft: 0.02 }).box(0.36, 0.012, 0.32, [0, 0.085, 0], C.sky, { skin: "metal" });
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.028, 0.52, 0.028, [x * 0.22, 0.33, z * 0.2], C.silver, { skin: "metal" });
    k.tube(0.07, 0.09, 0.1, [0, 0.14, 0], C.orange, { sides: 8 }).tube(0.045, 0.07, 0.07, [0, 0.225, 0], C.orange, { sides: 8 });
  });
}
export function serverRack(k: Kit, at: V3, turnY = 0) {
  k.at(at, turnY, () => {
    k.box(0.62, 1.8, 0.66, [0, 0.9, 0], "#2b3643", { soft: 0.02 });
    for (let i = 0; i < 8; i++) { k.box(0.54, 0.16, 0.02, [0, 0.24 + i * 0.2, 0.335], "#404d5c"); for (let j = 0; j < 4; j++) k.box(0.028, 0.028, 0.006, [-0.2 + j * 0.06, 0.24 + i * 0.2, 0.349], (i + j) % 4 ? "#5fe3a1" : "#ffc861", { skin: "glow" }); }
  });
}

/** Floor of planks and two walls: a room that is open towards the viewer. */
export function room(k: Kit, w: number, d: number, { h = 2.7, wall = C.wall, side = C.wallBlue, floor = [C.oakLight, "#d5b383", "#e1c49b"], window = true }: { h?: number; wall?: string; side?: string; floor?: string[]; window?: boolean } = {}) {
  k.box(w + 0.24, 0.16, d + 0.24, [0, -0.1, 0], "#aeb9c5", { soft: 0.05 });
  const rows = Math.round(d / 0.32);
  for (let i = 0; i < rows; i++) for (let j = 0; j < 3; j++) k.box(w / 3 - 0.008, 0.03, d / rows - 0.008, [(j - 1) * (w / 3), 0 - 0.015, -d / 2 + (i + 0.5) * (d / rows)], floor[(i * 2 + j) % floor.length]);
  k.box(w + 0.24, h, 0.12, [0, h / 2 - 0.02, -d / 2 - 0.06], wall);
  k.box(w, 0.1, 0.02, [0, 0.05, -d / 2 + 0.01], C.white);
  if (window) {
    const a = d * 0.62, y = h * 0.55, wh = h * 0.56, x = -w / 2 - 0.06, rest = (d - a) / 2;
    k.box(0.12, h, rest, [x, h / 2 - 0.02, -d / 2 + rest / 2], side).box(0.12, h, rest, [x, h / 2 - 0.02, d / 2 - rest / 2], side).box(0.12, y - wh / 2, a, [x, (y - wh / 2) / 2 - 0.02, 0], side).box(0.12, h - y - wh / 2, a, [x, h - (h - y - wh / 2) / 2 - 0.02, 0], side);
    k.box(0.03, wh, a, [x, y, 0], C.glass, { skin: "glass" });
    for (let i = 0; i < 4; i++) k.box(0.06, wh, 0.045, [x, y, -a / 2 + (i * a) / 3], C.white);
    k.box(0.16, 0.05, a + 0.06, [x + 0.05, y - wh / 2, 0], C.white);
  } else k.box(0.12, h, d, [-w / 2 - 0.06, h / 2 - 0.02, 0], side);
}
export function rug(k: Kit, at: V3, w: number, d: number, color: string, edge = C.white) { k.box(w, 0.014, d, [at[0], at[1] + 0.007, at[2]], edge).box(w - 0.14, 0.018, d - 0.14, [at[0], at[1] + 0.01, at[2]], color); }

// ------------------------------------------------------------------ people
export type Look = { skin: string; hair: string; top: string; legs: string; long?: boolean; coat?: string };
type Act = "talk" | "type" | "point" | "listen" | "write" | "hold" | "walk" | "clap";
export const LOOKS: Look[] = [
  { skin: "#dba982", hair: "#2a1d17", top: "#f4f6f8", legs: "#2c3e57" },
  { skin: "#e6b892", hair: "#3a241a", top: "#1f8f68", legs: "#38404b", long: true },
  { skin: "#c98f67", hair: "#18130f", top: "#2f6fb4", legs: "#c6b08e" },
  { skin: "#ebc3a0", hair: "#5d3a24", top: "#e59a35", legs: "#2f4765", long: true },
  { skin: "#b87c55", hair: "#120e0c", top: "#59667a", legs: "#23303f" },
  { skin: "#e3b48d", hair: "#241813", top: "#7a63c9", legs: "#39424f", long: true },
  { skin: "#d6a37b", hair: "#6f6a66", top: "#23344d", legs: "#23344d", coat: "#f4f6f8" },
  { skin: "#e0ae86", hair: "#2e1f18", top: "#c9574b", legs: "#46586e" },
];

export type Actor = { group: Group; update: (t: number) => void };
const pill = (r: number, l: number) => new CapsuleGeometry(r, l, 3, 10);
/** A limb between two points. */
function limb(k: Kit, a: V3, b: V3, r: number, color: string) {
  const p = new Vector3(...a), q = new Vector3(...b), dir = q.clone().sub(p), l = dir.length();
  const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
  k.add(pill(r, l), color, { at: p.add(q).multiplyScalar(0.5).toArray() as V3, turn: [e.x, e.y, e.z] });
}

/** A small, calmly moving person: torso, head and arms are separate, so gestures stay cheap. */
export function person(look: Look, pose: "stand" | "sit" | "walk", act: Act, at: V3, turnY = 0, seed = 0): Actor {
  const group = new Group();
  group.position.set(...at);
  group.rotation.y = turnY;
  const drop = pose === "sit" ? -0.42 : 0;
  const { skin, hair, top, legs, long, coat } = look;
  const shoe = "#2a2f36";
  const body = new Group();
  if (pose === "sit") group.add(make((k) => { for (const x of [-0.09, 0.09]) { limb(k, [x, 0.52, 0.02], [x, 0.52, 0.42], 0.075, legs); limb(k, [x, 0.5, 0.43], [x, 0.1, 0.45], 0.058, legs); k.box(0.095, 0.075, 0.24, [x, 0.04, 0.5], shoe, { soft: 0.03 }); } }));
  const strides = pose === "walk" ? [-0.09, 0.09].map((x) => { const leg = make((k) => { limb(k, [0, -0.04, 0], [0, -0.8, 0], 0.072, legs); k.box(0.095, 0.075, 0.24, [0, -0.85, 0.05], shoe, { soft: 0.03 }); }); leg.position.set(x, 0.89, 0); group.add(leg); return leg; }) : [];
  if (pose === "stand") group.add(make((k) => { for (const x of [-0.095, 0.095]) { limb(k, [x * 0.9, 0.86, 0], [x, 0.1, 0], 0.073, legs); k.box(0.095, 0.075, 0.24, [x, 0.04, 0.05], shoe, { soft: 0.03 }); } }));
  body.position.y = drop;
  body.add(make((k) => {
    k.add(pill(0.162, 0.3), coat ?? top, { at: [0, 1.15, 0], size: [1.12, 1, 0.74] }).add(pill(0.15, 0.06), legs, { at: [0, 0.93, 0], size: [1.08, 1, 0.76] }).tube(0.05, 0.06, 0.12, [0, 1.44, 0], skin);
    if (coat) k.box(0.1, 0.3, 0.02, [0, 1.24, 0.122], top, { soft: 0.008 });
    k.tube(0.07, 0.085, 0.035, [0, 1.405, 0], coat ?? top);
  }));
  const head = make((k) => {
    k.ball(0.115, [0, 0.1, 0], skin, { size: [0.92, 1.14, 1] }).ball(0.018, [0, 0.085, 0.112], skin).ball(0.024, [-0.105, 0.09, 0], skin).ball(0.024, [0.105, 0.09, 0], skin);
    k.add(new SphereGeometry(0.127, 18, 10, 0, Math.PI * 2, 0, 1.62), hair, { at: [0, 0.112, -0.012], turn: [-0.42, 0, 0], size: [0.96, 1.12, 1.02] });
    for (const x of [-0.04, 0.04]) k.ball(0.012, [x, 0.112, 0.104], "#1b1b1d");
    if (long) k.add(pill(0.088, 0.16), hair, { at: [0, 0.03, -0.075], size: [1.12, 1, 0.55] });
  });
  head.position.y = 1.5;
  body.add(head);
  const bend = act === "type" ? 1.05 : act === "listen" || act === "walk" ? 0.25 : 1.2;
  const arms = [-1, 1].map((side) => {
    const arm = make((k) => {
      const reach = side > 0 && act === "point" ? 0.12 : bend;
      const elbow: V3 = [side * 0.035, -0.27, 0.01], hand: V3 = [side * 0.01, -0.27 - Math.cos(reach) * 0.24, Math.sin(reach) * 0.24 + 0.01];
      limb(k, [0, 0, 0], elbow, 0.05, coat ?? top);
      limb(k, elbow, hand, 0.042, coat ?? top);
      k.ball(0.047, [hand[0], hand[1] - Math.cos(reach) * 0.045, hand[2] + Math.sin(reach) * 0.05], skin);
      if (act === "hold" && side > 0) k.box(0.075, 0.15, 0.012, [hand[0], hand[1] + 0.07, hand[2] + 0.09], C.dark, { turn: [-0.5, 0, 0], soft: 0.005 });
      if (act === "write" && side > 0) k.tube(0.008, 0.008, 0.14, [hand[0], hand[1] + 0.02, hand[2] + 0.09], C.orange, { turn: [1.1, 0, 0], sides: 6 });
    });
    arm.position.set(side * 0.212, 1.355, 0);
    body.add(arm);
    return arm;
  });
  group.add(body);
  const s = seed * 1.7;
  return {
    group,
    update(t) {
      const slow = Math.sin(t * 0.7 + s), quick = Math.sin(t * 2.1 + s);
      head.rotation.set(act === "type" || act === "write" ? 0.22 + slow * 0.04 : slow * 0.05 + (act === "listen" ? quick * 0.045 : 0), Math.sin(t * 0.43 + s) * (act === "type" ? 0.12 : 0.34), 0);
      body.position.y = drop + Math.sin(t * 1.5 + s) * 0.004;
      body.rotation.y = Math.sin(t * 0.5 + s) * 0.045;
      const [left, right] = arms;
      left.rotation.set(-0.1, 0, -0.1);
      right.rotation.set(-0.1, 0, 0.1);
      if (act === "type") { left.rotation.x = -0.32 + Math.sin(t * 7 + s) * 0.025; right.rotation.x = -0.32 + Math.sin(t * 8.3 + s) * 0.025; }
      else if (act === "talk") { left.rotation.x = -0.25 - Math.max(0, slow) * 0.4 + quick * 0.09; right.rotation.x = -0.3 - Math.max(0, -slow) * 0.55 - quick * 0.1; right.rotation.z = 0.16 + quick * 0.06; }
      else if (act === "point") { right.rotation.x = -1.72 + slow * 0.16; right.rotation.z = 0.3 + quick * 0.05; left.rotation.x = -0.2 + quick * 0.05; }
      else if (act === "write") { right.rotation.x = (pose === "sit" ? -0.3 : -1.15) + Math.sin(t * 3.4 + s) * 0.05; right.rotation.z = 0.06 + Math.sin(t * 2.3 + s) * 0.09; }
      else if (act === "hold") { right.rotation.x = -0.42 + slow * 0.04; left.rotation.x = -0.18 + slow * 0.05; }
      else if (act === "clap") { const c = Math.abs(Math.sin(t * 5 + s)) * 0.12; left.rotation.set(-0.5, 0, 0.32 + c); right.rotation.set(-0.5, 0, -0.32 - c); }
      else if (act === "walk") {
        const step = Math.sin(t * 5.2 + s);
        strides[0].rotation.x = step * 0.46;
        strides[1].rotation.x = -step * 0.46;
        left.rotation.x = -step * 0.42;
        right.rotation.x = step * 0.42;
      }
    },
  };
}
