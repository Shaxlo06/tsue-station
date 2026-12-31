import { Group, Mesh, MeshBasicMaterial, Object3D, TorusGeometry } from "three";
import {
  C, Kit, LOOKS, armchair, chair, cup, desk, floorLamp, laptop, make, monitor, papers, pendant, person, phone, picture, plant, printer3d, room, roundTable, rug, serverRack, shelf,
  whiteboard, type Actor, type V3,
} from "./kit";

/** One furnished place with its people: static things in one model, everything that moves next to it. */
export class Place {
  readonly root = new Group();
  private people: Actor[] = [];
  private moves: ((t: number) => void)[] = [];

  constructor(furnish: (k: Kit, place: Place) => void) {
    const k = new Kit();
    furnish(k, this);
    this.root.add(k.build());
  }

  someone(look: number, pose: Parameters<typeof person>[1], act: Parameters<typeof person>[2], at: V3, turnY = 0) {
    const actor = person(LOOKS[look], pose, act, at, turnY, this.people.length + look);
    this.people.push(actor);
    this.root.add(actor.group);
    return actor;
  }

  /** Someone on a chair. */
  seated(k: Kit, look: number, act: Parameters<typeof person>[2], at: V3, turnY = 0, seat: string = C.navy) {
    chair(k, at, turnY, seat);
    return this.someone(look, "sit", act, [at[0] - Math.sin(turnY) * 0.06, at[1], at[2] - Math.cos(turnY) * 0.06], turnY);
  }

  moving<T extends Object3D>(object: T, move: (t: number, object: T) => void) {
    this.root.add(object);
    this.moves.push((t) => move(t, object));
    return object;
  }

  update(t: number) {
    for (const p of this.people) p.update(t);
    for (const m of this.moves) m(t);
  }
}

const { PI } = Math;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Columns that grow again and again: the numbers of a product that is getting better. */
function growth(p: Place, at: V3, values: number[], w = 0.13, turnY = 0, colors = [C.sky, C.sky, C.sky, C.emerald]) {
  values.forEach((v, i) => p.moving(make((k) => k.box(w, v, 0.02, [0, v / 2, 0], colors[Math.min(colors.length - 1, Math.floor((i / values.length) * colors.length))], { skin: "glow" })), (t, bar) => {
    const x = i * w * 1.5;
    bar.position.set(at[0] + Math.cos(turnY) * x, at[1], at[2] - Math.sin(turnY) * x);
    bar.rotation.y = turnY;
    bar.scale.y = 0.12 + 0.88 * ease(((t * 0.22 + 0.4) % 1.6) * 2.4 - i * 0.22);
  }));
}

/** A light plate with a tick or a star that rises over somebody's head: feedback of a user. */
function feedback(p: Place, at: V3, color: string, shift: number, mark: "tick" | "star" | "idea") {
  p.moving(make((k) => {
    k.box(0.4, 0.3, 0.03, [0, 0, 0], C.white, { soft: 0.014 }).box(0.09, 0.09, 0.028, [0, -0.15, 0], C.white, { turn: [0, 0, PI / 4] });
    if (mark === "tick") k.box(0.1, 0.035, 0.01, [-0.05, -0.02, 0.02], color, { turn: [0, 0, -0.8] }).box(0.19, 0.035, 0.01, [0.04, 0.015, 0.02], color, { turn: [0, 0, 0.85] });
    else if (mark === "star") for (let i = 0; i < 3; i++) k.tube(0.04, 0.04, 0.01, [-0.11 + i * 0.11, 0, 0.02], color, { turn: [PI / 2, 0, 0], sides: 5 });
    else k.tube(0.06, 0.06, 0.012, [0, 0.025, 0.02], color, { turn: [PI / 2, 0, 0] }).box(0.05, 0.05, 0.012, [0, -0.06, 0.02], C.steel);
  }), (t, o) => {
    const life = (t * 0.16 + shift) % 1;
    o.position.set(at[0], at[1] + life * 0.3, at[2]);
    o.rotation.y = 0.55;
    o.scale.setScalar(Math.max(0.001, ease(life * 7) * ease((1 - life) * 7)));
  });
}

/** The robot arm that puts the first devices together. */
function robotArm(p: Place, at: V3, s = 1) {
  const base = make((k) => k.tube(0.13, 0.16, 0.1, [0, 0.05, 0], C.dark).tube(0.09, 0.1, 0.14, [0, 0.16, 0], C.orange));
  base.position.set(...at);
  base.scale.setScalar(s);
  const upper = make((k) => k.ball(0.075, [0, 0, 0], C.dark).box(0.09, 0.42, 0.09, [0, 0.21, 0], C.orange, { soft: 0.03 }).ball(0.065, [0, 0.42, 0], C.dark));
  upper.position.y = 0.24;
  const fore = make((k) => k.box(0.07, 0.34, 0.07, [0, 0.18, 0], C.white, { soft: 0.025 }).tube(0.04, 0.04, 0.06, [0, 0.37, 0], C.dark).box(0.014, 0.1, 0.03, [-0.03, 0.44, 0], C.silver, { skin: "metal" }).box(0.014, 0.1, 0.03, [0.03, 0.44, 0], C.silver, { skin: "metal" }));
  fore.position.y = 0.42;
  upper.add(fore);
  base.add(upper);
  p.moving(base, (t) => {
    base.rotation.y = Math.sin(t * 0.55) * 0.9;
    upper.rotation.x = 0.42 + Math.sin(t * 1.1) * 0.2;
    fore.rotation.x = 1.62 + Math.sin(t * 1.1 + 0.8) * 0.24;
  });
}

// ------------------------------------------------------------------ the way of a startup
export const idea = () => new Place((k, p) => {
  room(k, 6, 4.4, { wall: "#f3ede2", side: "#e7dcc8" });
  rug(k, [0.3, 0, 0.3], 3.2, 2.2, "#d9a066");
  whiteboard(k, [0.35, 1.45, -2.13], 0, 2.3, 1.25);
  p.someone(0, "stand", "write", [-0.35, 0, -1.55], PI - 0.35);
  desk(k, [1.9, 0, 0.35], -PI / 2, 1.7, 0.8, C.oak);
  papers(k, [1.92, 0.76, 0.55], 1.2, 4);
  laptop(k, "design", [1.95, 0.76, -0.2], PI / 2 + 0.2);
  cup(k, [1.62, 0.76, 0.02], C.orange);
  p.seated(k, 1, "write", [1.15, 0, 0.4], PI / 2, C.emerald);
  shelf(k, [2.3, 0, -1.95], 0, 1.15, 1.9);
  floorLamp(k, [-2.55, 0, -1.75], 1.65);
  armchair(k, [-1.95, 0, 0.5], 0.9, C.terracotta);
  p.someone(4, "sit", "talk", [-1.9, 0.02, 0.52], 0.9);
  plant(k, [-2.5, 0, 1.6], 1.15, C.terracotta);
  // models of the first attempts on the floor
  k.box(0.3, 0.22, 0.24, [0.1, 0.13, 1.1], C.sky, { turn: [0, 0.4, 0], soft: 0.02 }).box(0.2, 0.3, 0.2, [0.45, 0.17, 1.3], C.amber, { turn: [0, -0.3, 0], soft: 0.02 }).ball(0.07, [-0.2, 0.09, 1.35], C.paper);
  feedback(p, [-0.35, 2.15, -1.3], C.amber, 0.1, "idea");
  feedback(p, [1.1, 1.85, 0.4], C.amber, 0.6, "idea");
});

export const team = () => new Place((k, p) => {
  room(k, 6.4, 4.6, { wall: "#e6eef7", side: C.wallBlue });
  desk(k, [0.2, 0, 0.1], 0, 2.6, 1.25, C.oak);
  p.seated(k, 2, "type", [-0.55, 0, -0.85], 0, C.dark);
  p.seated(k, 3, "talk", [0.85, 0, -0.85], 0, C.dark);
  p.seated(k, 5, "listen", [1.85, 0, 0.15], -PI / 2, C.dark);
  p.seated(k, 7, "type", [-0.1, 0, 1.05], PI, C.dark);
  p.someone(4, "stand", "point", [-1.65, 0, 0.35], PI / 2 - 0.2);
  laptop(k, "code", [-0.55, 0.76, -0.22], PI); laptop(k, "chart", [-0.1, 0.76, 0.42], 0); laptop(k, "design", [0.85, 0.76, -0.22], PI);
  papers(k, [0.6, 0.76, 0.25], 0.4, 3); cup(k, [1.2, 0.76, 0.1], C.amber); cup(k, [-0.95, 0.76, 0.2], C.white);
  // task board: the cards travel to "done"
  k.box(2.7, 1.25, 0.04, [0.3, 1.55, -2.25], "#ffffff", { soft: 0.015 });
  for (let i = 0; i < 3; i++) k.box(0.84, 1.15, 0.01, [-0.57 + i * 0.87, 1.55, -2.225], ["#e8f0f8", "#fdf1dc", "#e0f3e9"][i]).box(0.5, 0.05, 0.01, [-0.7 + i * 0.87, 2.04, -2.215], [C.blue, C.amber, C.emerald][i]);
  [C.sky, "#f6a98a", "#ffd56b", "#8fd3a8", "#c9bbf3"].forEach((c, i) => p.moving(make((q) => q.box(0.68, 0.16, 0.012, [0, 0, 0], c)), (t, o) => { const u = (t * 0.045 + i * 0.2) % 1; o.position.set(-0.57 + 0.87 * (ease((u - 0.3) * 9) + ease((u - 0.65) * 9)), 1.86 - ((i * 2) % 5) * 0.2, -2.2); }));
  plant(k, [2.8, 0, -1.85], 1.3); plant(k, [-2.75, 0, 1.7], 1);
  for (const x of [-0.6, 0.9]) pendant(k, [x, 2.15, 0.1], 0.75, C.amber);
});

export const prototype = () => new Place((k, p) => {
  room(k, 6.4, 4.6, { wall: "#dfe6ee", side: "#cbd6e2", floor: ["#c8d0d8", "#d2d9e0", "#bfc8d1"] });
  desk(k, [0.1, 0, -1.55], 0, 3.6, 0.8, "#eef1f4");
  printer3d(k, [-1.2, 0.76, -1.6]); monitor(k, "code", [0.1, 0.76, -1.75], 0, 0.72); monitor(k, "design", [0.95, 0.76, -1.75], -0.25, 0.72);
  p.seated(k, 5, "type", [0.4, 0, -0.75], PI, C.blue);
  // the workbench with the device that is being assembled
  k.box(2.5, 0.09, 1.05, [0.25, 0.86, 0.85], C.oak, { soft: 0.02 }).box(2.3, 0.7, 0.85, [0.25, 0.44, 0.85], "#5d6c7c", { soft: 0.02 });
  robotArm(p, [-0.45, 0.9, 0.85], 0.95);
  p.moving(make((q) => { q.box(0.34, 0.035, 0.22, [0, 0, 0], C.dark, { soft: 0.014 }).box(0.09, 0.02, 0.09, [-0.06, 0.026, 0], C.emerald).box(0.05, 0.02, 0.05, [0.08, 0.026, 0.04], C.amber).box(0.14, 0.016, 0.02, [0.03, 0.026, -0.07], C.silver, { skin: "metal" }); }), (t, o) => o.position.set(0.12, 0.93, 0.95 + Math.sin(t * 0.55) * 0.02));
  phone(k, "app", [0.85, 0.9, 0.75], 0.1, 0.95);
  p.someone(6, "stand", "point", [1.95, 0, 0.75], -PI / 2);
  p.someone(3, "stand", "hold", [-1.75, 0, 0.6], PI / 2 - 0.25);
  k.box(1.5, 0.05, 0.28, [1.9, 1.75, -2.12], C.oak).box(0.3, 0.24, 0.2, [1.45, 1.9, -2.12], C.sky, { soft: 0.02 }).box(0.22, 0.32, 0.2, [1.85, 1.94, -2.12], C.orange, { soft: 0.02 }).box(0.34, 0.18, 0.2, [2.25, 1.87, -2.12], C.emerald, { soft: 0.02 });
  serverRack(k, [2.8, 0, -1.2], -PI / 2); plant(k, [-2.75, 0, -1.8], 1.1);
});

export const incubation = () => new Place((k, p) => {
  room(k, 6.4, 4.6, { wall: "#e2ebe6", side: "#d2e0d8" });
  rug(k, [-0.1, 0, 0.35], 3.8, 2.6, "#5f9b84");
  k.box(2.1, 1.25, 0.05, [0.35, 1.55, -2.25], C.dark, { soft: 0.02 }).box(2, 1.15, 0.01, [0.35, 1.55, -2.22], "#ffffff", { skin: "glow" }).box(0.7, 0.06, 0.01, [-0.2, 2, -2.21], C.navy, { skin: "glow" });
  growth(p, [-0.4, 1.08, -2.2], [0.22, 0.34, 0.3, 0.48, 0.62, 0.78], 0.16);
  armchair(k, [-1.95, 0, 0.35], PI / 2, "#d9b44a"); p.someone(4, "sit", "talk", [-1.92, 0.02, 0.35], PI / 2);
  armchair(k, [0.2, 0, -0.9], 0, C.navy, 2.1); p.someone(1, "sit", "write", [-0.25, 0.02, -0.88], -0.25); p.someone(2, "sit", "listen", [0.68, 0.02, -0.88], -0.5);
  roundTable(k, [-0.05, 0, 0.55], 0.55, 0.42, C.oak); laptop(k, "app", [-0.2, 0.445, 0.6], -PI / 2 + 0.3); cup(k, [0.2, 0.445, 0.35], C.white); papers(k, [0.15, 0.445, 0.75], 0.8, 2);
  p.someone(7, "stand", "point", [1.95, 0, -1.35], PI - 0.75);
  p.seated(k, 5, "hold", [1.65, 0, 0.75], -PI / 2 - 0.2, C.emerald);
  shelf(k, [-2.35, 0, -2], 0, 1.3, 1.75); plant(k, [2.75, 0, -1.8], 1.3, C.terracotta); floorLamp(k, [-2.75, 0, 1.5], 1.55);
  feedback(p, [-1.85, 1.75, 0.35], C.emerald, 0.3, "tick");
});

export const pilot = () => new Place((k, p) => {
  room(k, 6.4, 4.6, { wall: "#f5e9da", side: "#ecd9c0", floor: ["#b9875a", "#c4936a", "#ad7c50"] });
  // a shop counter where the product is used for real
  k.box(2.7, 1, 0.65, [-0.35, 0.5, -1.05], "#f4f6f8", { soft: 0.03 }).box(2.85, 0.06, 0.78, [-0.35, 1.03, -1.05], C.walnut, { soft: 0.02 });
  for (let i = 0; i < 9; i++) k.box(0.035, 0.9, 0.02, [-1.55 + i * 0.3, 0.5, -0.72], "#dbe4ec");
  k.box(1.6, 0.05, 0.3, [-0.7, 1.75, -2.12], C.oak).box(1.6, 0.05, 0.3, [-0.7, 2.2, -2.12], C.oak);
  for (let i = 0; i < 7; i++) { k.tube(0.065, 0.065, 0.24, [-1.35 + i * 0.22, 1.9, -2.12], [C.amber, C.emerald, C.red, C.sky][i % 4]); k.box(0.14, 0.2, 0.14, [-1.35 + i * 0.22, 2.33, -2.12], [C.terracotta, C.sky, C.amber][i % 3], { soft: 0.02 }); }
  p.someone(3, "stand", "talk", [-0.8, 0, -1.65], 0.1);
  phone(k, "app", [0.45, 1.06, -0.95], 0.25, 0.75, -0.35);
  p.someone(2, "stand", "hold", [-0.35, 0, 0.1], PI + 0.25);
  p.someone(5, "stand", "hold", [1.35, 0, -0.55], -PI / 2 - 0.35);
  roundTable(k, [1.3, 0, 1], 0.5, 0.74, C.oakLight); p.seated(k, 0, "hold", [0.45, 0, 1.1], PI / 2, C.terracotta); p.seated(k, 1, "write", [2.12, 0, 0.95], -PI / 2, C.terracotta);
  cup(k, [1.15, 0.76, 1.15]); papers(k, [1.5, 0.76, 0.98], -1.3, 1);
  feedback(p, [-0.35, 1.95, 0.1], C.emerald, 0, "tick"); feedback(p, [1.35, 1.95, -0.55], C.amber, 0.36, "star"); feedback(p, [0.45, 1.65, 1.1], C.emerald, 0.68, "tick");
  k.at([-2.6, 0, 1.1], 0.6, () => { k.box(0.6, 1, 0.04, [0, 0.52, 0], C.walnut, { turn: [-0.15, 0, 0] }); picture(k, 0.52, 0.82, "app", [0, 0.54, 0.035], 0, -0.15); });
  for (const x of [-1.2, 0.4]) pendant(k, [x, 1.95, -0.95], 0.85, C.terracotta);
  plant(k, [2.75, 0, -1.8], 1.25);
});

const pitchRoom = (k: Kit) => {
  room(k, 6.4, 4.6, { wall: "#dfe7f1", side: "#c9d8e8", floor: ["#8e6a4a", "#997553", "#846142"] });
  k.box(2.9, 1.72, 0.06, [-0.1, 1.62, -2.23], C.dark, { soft: 0.02 });
};
export const investment = () => new Place((k, p) => {
  pitchRoom(k);
  picture(k, 2.8, 1.6, "slide", [-0.1, 1.62, -2.19]);
  growth(p, [0.46, 1.06, -2.17], [0.28, 0.46, 0.68, 0.95], 0.18, 0, ["#83c9f4", "#83c9f4", "#83c9f4", C.amber]);
  k.box(3.4, 0.1, 1.2, [-0.1, 0.05, -1.55], C.walnut, { soft: 0.02 });
  p.someone(1, "stand", "point", [-1.55, 0.1, -1.4], 0.45);
  p.someone(2, "stand", "hold", [1.3, 0.1, -1.45], -0.35);
  desk(k, [0, 0, 0.55], 0, 3.1, 0.75, C.walnut);
  [[6, "listen"], [3, "write"], [4, "listen"], [5, "hold"]].forEach(([look, act], i) => p.seated(k, look as number, act as "listen", [-1.15 + i * 0.77, 0, 1.25], PI + (i - 1.5) * 0.08, C.dark));
  papers(k, [-0.4, 0.76, 0.6], 3, 2); laptop(k, "chart", [0.35, 0.76, 0.6], 0); cup(k, [1.05, 0.76, 0.5]); cup(k, [-1.1, 0.76, 0.5]);
  k.at([2.35, 0, -0.9], -0.6, () => { k.box(0.5, 0.95, 0.5, [0, 0.475, 0], C.white, { soft: 0.02 }); });
  phone(k, "app", [2.35, 0.95, -0.9], -0.2, 0.75);
  plant(k, [-2.75, 0, 1.6], 1.2);
});

// ------------------------------------------------------------------ what the center can give
export const ringLight = (r: number, color: string) => new Mesh(new TorusGeometry(r, 0.05, 8, 64), new MeshBasicMaterial({ color, transparent: true }));
