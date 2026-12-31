import { Group, Mesh, SphereGeometry } from "three";
import { Kit, materials, type MaterialName } from "./furniture";
import type { ZoneKey } from "./zones";

type RoomKey = Exclude<ZoneKey, "university">;
/** Light of a room: `sun` how bright, `tone` its colour, `lamp` where the main light hangs. */
export type Interior = { build(k: Kit): void; tone: string; power: number };

const lounge = (k: Kit) => {
  k.shell("parquet", "sage", "wall"); k.dress(-1, -1.6, [[-2.9, 0.75, 3]], [[-4.9, 0.9, 1]]);
  k.slatWall(-1.5, 2.6, 0.1, 3.05, -6.84);
  k.display(1.75, 0.55, 1.72, -6.72, 0, "slide");
  k.prop("modern-wooden-cabinet", 0.55, 0, -6.45);
  k.prop("potted-plant-02", -2.35, 0, -6.2, 40, 1.15); k.prop("potted-plant-01", 3.45, 0, -6.1, 0, 1.2);
  k.shelf(1.5, 2.2, -3.35, -6.68); k.shelf(1.3, 2.2, -3.98, -4.2, 90);
  k.box(4.2, 0.018, 3, 0.1, 0.01, -3.5, "rug", 0.008);
  k.prop("sofa-02", 0.1, 0, -4.62, 0, 1.06); k.prop("modern-coffee-table-01", 0.1, 0.018, -3.45, 90);
  k.prop("modern-arm-chair-01", -1.75, 0, -3.25, 82); k.prop("modern-arm-chair-01", 1.95, 0, -3.3, -78);
  k.laptop(0.32, 0.41, -3.5, 180, "chart"); k.papers(-0.2, 0.41, -3.42); k.mug(-0.42, 0.41, -3.55, "blue"); k.mug(0.62, 0.41, -3.32);
  k.person("business-male-04", "chair", -1.66, -3.24, 82, { talks: true, sees: [0.2, 1.2, -4.4] });
  k.person("business-female-01", "chair", 1.86, -3.29, -78, { sees: [-1.6, 1.25, -3.2] });
  k.person("female-adult-14", "chair", -0.42, -4.5, 6, { sees: [-1.6, 1.25, -3.2] });
  k.person("male-adult-02", "chairThink", 0.56, -4.5, -4, { sees: [-1.6, 1.25, -3.2] });
  k.whiteboard(2, 4.03, 1.62, -2.6, -90);
  k.person("male-adult-07", "talk", 3.15, -2.2, 62, { talks: true, sees: [3.1, 1.6, -3.6] });
  k.pendant(0.1, -3.45, 2.15, 0.26); k.panels(3, 2, 0.9, 0.24);
};

const meeting = (k: Kit) => {
  k.shell("carpet", "wall", "blueWall"); k.dress(1, -5.9, [[-1.6, 0.9, 2]], [[-1.4, 0.8, 0], [-5.6, 0.8, 1]]);
  k.display(2.3, 0.2, 1.75, -7.2, 0, "chart");
  k.slatWall(1.75, 4.6, 0.1, 3.05, -7.24); k.slatWall(-4.6, -1.35, 0.1, 3.05, -7.24);
  k.at(0.1, 0, -3.6, 0, () => {
    k.box(4.1, 0.05, 1.35, 0, 0.72, 0, "walnut", 0.02); for (const s of [-1, 1]) { k.box(0.5, 0.68, 0.5, s * 1.25, 0.35, 0, "black", 0.02); k.box(0.9, 0.03, 0.85, s * 1.25, 0.016, 0, "steel", 0.01); }
    k.box(0.5, 0.012, 0.14, 0, 0.751, 0, "black", 0.004);
    const people = [["business-male-02", -1.35], ["business-female-04", 0], ["male-adult-08", 1.35]] as const, other = [["business-male-06", -1.35], ["female-adult-02", 0]] as const;
    people.forEach(([who, x], i) => { k.prop("dining-chair-02", x, 0, -0.98); k.person(who, i === 1 ? "deskThink" : "desk", x, -0.93, 0, { sees: [2.5, 1.5, -5.6], types: i === 0 ? [0, 0.765, 0.44] : undefined, talks: i === 2 }); });
    other.forEach(([who, x], i) => { k.prop("dining-chair-02", x, 0, 0.98, 180); k.person(who, "desk", x, 0.93, 180, { sees: [2.4, 1.5, -5.7], types: i ? [0, 0.765, 0.44] : undefined }); });
    k.prop("dining-chair-02", 1.5, 0, 1.12, 165);
    k.laptop(-1.35, 0.745, -0.45, 180, "chart"); k.laptop(0, 0.745, 0.45, 0, "code"); k.papers(0.05, 0.746, -0.42, 4); k.papers(1.35, 0.746, -0.4, 3); k.papers(-1.3, 0.746, 0.42, 4);
    for (const [x, z] of [[-0.8, -0.3], [0.55, -0.35], [0.45, 0.35], [-0.75, 0.3]]) k.mug(x, 0.745, z, x > 0 ? "white" : "blue");
  });
  k.person("male-adult-07", "present", 1.95, -6.1, -12, { talks: true, sees: [0, 1.25, -3] });
  k.prop("potted-plant-01", -4.05, 0, -6.5, 0, 1.25); k.prop("potted-plant-02", 4.05, 0, -6.4, 90, 1.1); k.prop("modern-wooden-cabinet", 4.42, 0, -3.4, -90, 0.95);
  k.whiteboard(2.1, -4.63, 1.6, -3.4, 90); for (const x of [-1.3, 0.1, 1.5]) k.pendant(x, -3.6, 1.95, 0.2); k.panels(3, 2, 1.2, 0.2);
};

const pitch = (k: Kit) => {
  k.shell("parquet", "sage", "darkWall"); k.dress(-1, -6.3, [[-1.7, 1, 1], [-3.5, 1, 2]], [[-1.4, 0.8, 3]]);
  k.slatWall(-5.9, -2.6, 0.1, 3.25, -7.84); k.slatWall(2.4, 5.9, 0.1, 3.25, -7.84);
  k.display(3.7, -0.1, 1.85, -7.78, 0, "slide"); k.box(5.6, 0.12, 1.9, -0.1, 0.06, -6.9, "walnut", 0.02); k.box(5.62, 0.02, 0.02, -0.1, 0.03, -5.94, "led");
  k.person("female-adult-14", "present", 1.35, -6.65, -14, { talks: true, sees: [0, 1.3, -2.6] }, 0.12);
  k.person("male-adult-08", "listen", -1.95, -6.75, 18, { sees: [1.3, 1.6, -6.6] }, 0.12);
  // The prototype on its stand
  k.at(-0.55, 0.12, -6.45, 0, () => { k.box(0.5, 0.92, 0.5, 0, 0.46, 0, "white", 0.012); k.prop("circuit-board", 0, 0.99, 0, 20, 0.85); k.box(0.42, 0.3, 0.42, 0, 1.09, 0, "glass"); });
  k.box(7.4, 0.018, 3.4, 0, 0.01, -3.3, "rug", 0.008);
  const seats = [["business-male-02", -2.55, 24], ["business-female-01", -0.9, 9], ["business-male-04", 0.9, -9], ["business-female-04", 2.55, -24]] as const;
  seats.forEach(([who, x, t], i) => { const z = -2.9 - (Math.abs(x) > 2 ? 0.45 : 0); k.prop("mid-century-lounge-chair", x, 0.018, z, 180 + t, 0.98); k.person(who, i % 2 ? "chair" : "chairThink", x, z - 0.03, 180 + t, { sees: [1.35, 1.6, -6.6] }, 0.02); });
  for (const x of [-1.72, 0, 1.72]) { k.rod(0.22, 0.02, x, 0.52, -3.15, "walnut"); k.rod(0.016, 0.5, x, 0.27, -3.15, "brass"); k.rod(0.14, 0.015, x, 0.026, -3.15, "brass"); k.papers(x, 0.53, -3.15, 2); k.mug(x + 0.12, 0.53, -3.02); }
  k.prop("potted-plant-01", -5.3, 0, -7, 0, 1.35); k.prop("potted-plant-02", 5.2, 0, -7, 120, 1.25); k.prop("modern-wooden-cabinet", -5.62, 0, -3.6, 90); k.prop("sofa-02", 5.25, 0, -3.3, -90); k.whiteboard(2, 5.82, 1.7, -3.3, -90);
  k.person("male-adult-02", "chair", 5.12, -3.75, -90, { sees: [1.35, 1.6, -6.6] });
  k.panels(4, 2, 1.2, 0.2);
};

const workspace = (k: Kit) => {
  k.shell("parquet", "sage", "wall"); k.dress(1, -7.6, [[-2.6, 0.9, 0], [-4, 0.9, 1], [-5.4, 0.9, 2]], [[-2.4, 1, 3], [-4.1, 1, 1]]);
  k.box(12.3, 2.1, 0.03, 0, 1.15, -8.84, "blueWall"); k.whiteboard(2.6, -2.6, 1.72, -8.8); k.whiteboard(2.6, 1.1, 1.72, -8.8); k.notes(-3.7, 2.2, -8.785, 18); k.notes(2.75, 2.1, -8.81, 24);
  k.shelf(1.7, 2.3, 5.1, -8.68); k.prop("drawer-cabinet", -5.2, 0, -8.6);
  const crew = [
    ["male-adult-02", -3.6, -2.9, 0, "code"], ["female-adult-02", -2, -2.9, 0, "model"], ["business-male-06", -3.6, -4.55, 180, "chart"], ["male-adult-07", -2, -4.55, 180, "code"],
    ["female-adult-14", 2, -4.0, 0, "chart"], ["male-adult-08", 3.6, -4.0, 0, "code"], ["business-female-04", 2, -5.65, 180, "model"],
  ] as const;
  for (const [x, z] of [[-2.8, -3.72], [2.8, -4.82]]) k.at(x, 0, z, 0, () => { k.desk(3.3, 1.5); k.box(3, 0.3, 0.025, 0, 0.94, 0, "blue", 0.006); });
  crew.forEach(([who, x, z, turn, show], i) => k.at(x, 0, z, turn, () => {
    // sits at the edge of the shared table, turned towards it
    k.prop("schoolchair-01", 0, 0, 0.07, 180, 0.98);
    k.person(who, "desk", 0, 0, 180, i % 3 === 2 ? { types: [0, 0.77, 0.45], sees: undefined } : { types: [0, 0.77, 0.45] });
    if (i % 2) { k.laptop(0, 0.74, -0.46, 0, show); k.mug(0.32, 0.74, -0.4, "blue"); } else { k.monitor(0, 0.74, -0.64, 0, show, 0.56); k.keyboard(0, 0.74, -0.42); }
    k.papers(-0.42, 0.741, -0.42, 2);
  }));
  k.prop("schoolchair-01", 3.55, 0, -5.8, 20, 0.98); k.prop("desk-lamp-arm-01", 4.25, 0.83, -4.9, 200, 0.75);
  // Two of them work out something at the wall
  k.person("business-female-01", "talk", -1.55, -7.75, 150, { talks: true, sees: [-0.4, 1.6, -7.9] }); k.person("business-male-04", "listen", -0.35, -7.75, -115, { sees: [-1.5, 1.6, -7.8] });
  k.prop("potted-plant-01", -5.75, 0, -6.9, 0, 1.3); k.prop("potted-plant-02", 5.6, 0, -2.1, 30, 1.2); k.prop("sofa-02", 5.5, 0, -6.2, -90); k.prop("modern-coffee-table-01", 4.5, 0, -6.6, 0, 0.8);
  for (const [x, z] of [[-3.6, -3.72], [-2, -3.72], [2, -4.82], [3.6, -4.82]]) k.pendant(x, z, 2.1, 0.19); k.panels(4, 3, 1.2, 0.18);
};

/** A machine that lays a model down layer by layer. */
const printer = (k: Kit, x: number, y: number, z: number, start: number) => k.at(x, y, z, 0, () => {
  k.box(0.46, 0.06, 0.46, 0, 0.03, 0, "black", 0.008); k.box(0.46, 0.05, 0.46, 0, 0.55, 0, "black", 0.008); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.035, 0.5, 0.035, a * 0.21, 0.3, b * 0.21, "alu");
  k.box(0.32, 0.01, 0.32, 0, 0.115, 0, "steel"); k.box(0.08, 0.05, 0.005, 0.14, 0.03, 0.232, "led");
  k.turned([[0, 0], [0.07, 0], [0.085, 0.05], [0.05, 0.1], [0.062, 0.15], [0.055, 0.15], [0.043, 0.1], [0, 0.09]], 0, 0.12, 0, "blue");
  k.live(() => { const g = new Group(), a = new Mesh(new SphereGeometry(0.001), materials().black); const rail = new Mesh(new SphereGeometry(1, 4, 2), materials().steel); rail.scale.set(0.2, 0.006, 0.008); const head = new Mesh(new SphereGeometry(1, 10, 8), materials().black); head.scale.set(0.035, 0.035, 0.035); g.add(a, rail, head); return g; }, 0, 0.3, 0, (o, t) => { o.children[2].position.x = Math.sin(t * 3.1 + start) * 0.09; o.children[2].position.z = Math.cos(t * 2.3 + start) * 0.05; o.children[1].position.z = o.children[2].position.z; });
});

const technology = (k: Kit) => {
  k.shell("vinyl", "wall", "wall"); k.dress(1, -4.9, [[-2.4, 1, 1]], [[-2.4, 0.9, 2]]);
  k.at(0, 0, -7.75, 0, () => { k.desk(9.4, 0.8, "white", 0.9); k.box(9.4, 0.95, 0.03, 0, 1.75, -0.44, "grey"); for (let i = 0; i < 26; i++) { const x = -4.5 + i * 0.36, m = (["orange", "steel", "black", "red", "blue"] as const)[i % 5]; k.box(0.03 + (i % 3) * 0.02, 0.2 + (i % 4) * 0.05, 0.03, x, 1.8 + (i % 2) * 0.18, -0.4, m, 0.006); k.box(0.05, 0.05, 0.035, x, 1.95 + (i % 2) * 0.18, -0.4, "steel", 0.006); } for (const [i, x] of [-4.1, -3.4, -2.7].entries()) printer(k, x, 0.9, 0, i * 2); k.monitor(1.2, 0.9, -0.12, 0, "scope", 0.5); k.monitor(1.85, 0.9, -0.12, 0, "model", 0.6); k.prop("industrial-microscope", 3.3, 0.9, 0.05, 180); });
  // Racks behind glass
  k.at(5.2, 0, -6.9, 0, () => { for (const x of [-0.35, 0.35]) { k.box(0.6, 2.1, 0.8, x, 1.05, 0, "black", 0.01); for (let u = 0; u < 22; u++) { k.box(0.52, 0.066, 0.02, x, 0.2 + u * 0.085, 0.4, "rubber"); for (let l = 0; l < 5; l++) k.box(0.012, 0.012, 0.005, x - 0.2 + l * 0.035, 0.2 + u * 0.085, 0.413, (u * 3 + l) % 5 ? "ledGreen" : "led"); } } k.box(1.5, 2.2, 0.012, 0, 1.1, 0.52, "glass"); });
  const bench = (x: number, z: number) => k.at(x, 0, z, 0, () => { k.desk(3.4, 1.25, "oak", 0.78); k.box(3.2, 0.04, 0.3, 0, 1.2, 0, "alu"); for (const s of [-1, 1]) k.box(0.04, 0.44, 0.04, s * 1.5, 0.98, 0, "alu"); k.box(2.6, 0.02, 0.05, 0, 1.172, 0, "lamp"); });
  bench(-2.6, -3.7); bench(2.4, -4.4);
  k.at(-2.6, 0, -3.7, 0, () => { k.prop("circuit-board", -0.7, 0.785, -0.3, 10, 0.8); k.prop("retro-multimeter", -0.15, 0.78, -0.34, 180, 0.85); k.box(0.36, 0.22, 0.26, 0.25, 1.33, 0, "grey", 0.012); k.display(0.21, 0.19, 1.33, -0.135, 180, "scope"); k.display(0.21, -0.55, 1.36, 0.14, 0, "scope"); k.box(0.36, 0.2, 0.24, -0.5, 1.33, 0, "grey", 0.012); k.laptop(0.85, 0.78, -0.32, 180, "model"); k.prop("circuit-board", 0.75, 0.785, 0.34, 70, 0.55); k.box(0.5, 0.006, 0.36, -0.7, 0.783, 0.34, "blue"); k.prop("desk-lamp-arm-01", 1.45, 0.86, 0.3, 160, 0.8); });
  k.stool(-3.3, -4.75); k.stool(-1.7, -2.65);
  k.person("male-adult-08", "work", -3.3, -4.62, 0, { sees: [-3.3, 0.85, -4], types: [0, 0.86, 0.36] }); k.person("female-adult-02", "listen", -1.75, -4.75, -25, { sees: [-3.2, 1.1, -4.1] });
  k.person("male-adult-07", "work", -2.0, -2.75, 180, { sees: [-1.9, 0.85, -3.4], types: [0, 0.86, 0.36] });
  // The arm on the second bench is alive
  k.live(() => { const g = new Group(), part = (r: number, h: number, m: MaterialName) => { const s = new Kit(1, 1, 1); s.rod(r, h, 0, h / 2, 0, m); s.add(new SphereGeometry(r * 1.35, 18, 14), "black", 0, h, 0); void s.finish(); return s.root; }; const base = part(0.09, 0.12, "black"), a = part(0.045, 0.38, "orange"), b = part(0.036, 0.32, "orange"), c = part(0.02, 0.1, "steel"); a.position.y = 0.12; b.position.y = 0.38; c.position.y = 0.32; a.add(b); b.add(c); base.add(a); g.add(base); return g; }, 2.4, 0.78, -4.75, (o, t) => { const s = Math.sin(t * 0.7), c = Math.sin(t * 0.43 + 1); const base = o.children[0]; base.rotation.y = s * 1.1; const a = base.children.at(-1)!; a.rotation.x = 0.45 + c * 0.25; const b = a.children.at(-1)!; b.rotation.x = 1.25 - c * 0.3; b.children.at(-1)!.rotation.x = 0.9; });
  k.at(2.4, 0, -4.4, 0, () => { k.laptop(-1.05, 0.78, 0.3, 0, "code"); k.monitor(1.05, 0.78, -0.1, 0, "model", 0.55); k.keyboard(1.05, 0.78, 0.36); k.papers(0.2, 0.781, 0.38, 3); });
  k.person("business-female-04", "work", 1.35, -3.42, 180, { types: [0, 0.86, 0.36] }); k.person("male-adult-02", "work", 3.45, -3.42, 180, { types: [0, 0.86, 0.36] });
  k.prop("potted-plant-02", -5.4, 0, -1.6, 0, 1.1); k.shelf(1.6, 2.2, -5.74, -4.8, 90); k.panels(4, 3, 1.3, 0.3);
};

const research = (k: Kit) => {
  k.shell("vinyl", "sage", "wall"); k.dress(1, -4.6, [[-2.6, 0.9, 2]], [[-1.7, 0.8, 0]]);
  const flask = (x: number, y: number, z: number, s: number, m: "liquid" | "amber") => { k.turned([[0.001, 0], [0.05 * s, 0.002], [0.052 * s, 0.01], [0.016 * s, 0.1 * s], [0.016 * s, 0.14 * s], [0.02 * s, 0.145 * s]], x, y, z, "glass"); k.turned([[0.001, 0.004], [0.046 * s, 0.006], [0.03 * s, 0.055 * s], [0.001, 0.055 * s]], x, y, z, m); };
  const tubes = (x: number, y: number, z: number) => { k.box(0.26, 0.012, 0.07, x, y + 0.075, z, "white"); k.box(0.26, 0.012, 0.07, x, y + 0.012, z, "white"); for (const s of [-1, 1]) k.box(0.01, 0.08, 0.07, x + s * 0.125, y + 0.04, z, "white"); for (let i = 0; i < 6; i++) { k.rod(0.009, 0.13, x - 0.1 + i * 0.04, y + 0.08, z, "glass"); k.rod(0.008, 0.05, x - 0.1 + i * 0.04, y + 0.045, z, i % 2 ? "liquid" : "amber"); } };
  k.at(0, 0, -7.45, 0, () => { k.box(8.4, 0.86, 0.72, -1.2, 0.43, 0, "white", 0.01); for (let i = 0; i < 12; i++) { k.box(0.66, 0.7, 0.012, -5.02 + i * 0.695, 0.46, 0.363, "white", 0.004); k.box(0.2, 0.012, 0.02, -5.02 + i * 0.695, 0.74, 0.375, "steel"); } k.box(8.5, 0.03, 0.78, -1.2, 0.885, 0, "grey", 0.006); for (const y of [1.6, 2.05]) { k.box(8.2, 0.025, 0.28, -1.2, y, -0.22, "white"); for (let i = 0; i < 18; i++) { const x = -5.1 + i * 0.45, m = (["amber", "white", "liquid", "blue", "cream"] as const)[(i * 7 + (y > 2 ? 2 : 0)) % 5]; k.rod(0.045 + (i % 3) * 0.008, 0.14 + (i % 4) * 0.03, x, y + 0.09 + (i % 4) * 0.015, -0.22, m); k.rod(0.022, 0.03, x, y + 0.18 + (i % 4) * 0.03, -0.22, "black"); } } k.monitor(-3.2, 0.9, 0, 0, "cells", 0.6); k.monitor(-2.5, 0.9, 0, 0, "chart", 0.6); k.box(0.5, 0.36, 0.42, 0.2, 1.08, 0, "white", 0.03); k.rod(0.15, 0.02, 0.2, 1.27, 0, "grey"); k.box(0.62, 0.45, 0.45, 1.5, 1.13, 0, "white", 0.02); k.box(0.36, 0.28, 0.01, 1.42, 1.15, 0.23, "black"); k.box(0.05, 0.02, 0.01, 1.72, 1.26, 0.23, "ledGreen"); });
  // Fume cupboard
  k.at(4.8, 0, -7.4, 0, () => { k.box(1.7, 0.88, 0.85, 0, 0.44, 0, "white", 0.01); k.box(1.7, 0.4, 0.85, 0, 2.3, 0, "white", 0.01); for (const s of [-1, 1]) k.box(0.1, 1.24, 0.85, s * 0.8, 1.5, 0, "white"); k.box(1.5, 1.24, 0.02, 0, 1.5, -0.4, "grey"); k.box(1.5, 0.7, 0.012, 0, 1.75, 0.38, "glass"); k.box(1.3, 0.03, 0.06, 0, 2.08, 0.1, "lamp"); flask(-0.3, 0.89, 0, 2, "liquid"); flask(0.25, 0.89, 0.05, 1.6, "amber"); });
  const island = (x: number, z: number, w: number) => k.at(x, 0, z, 0, () => { k.box(w - 0.2, 0.84, 0.9, 0, 0.42, 0, "white", 0.01); k.box(w, 0.035, 1.35, 0, 0.88, 0, "grey", 0.006); });
  island(-2.3, -3.9, 3.6); island(2.8, -4.3, 3.4);
  k.at(-2.3, 0.9, -3.9, 0, () => { k.prop("industrial-microscope", -0.95, 0, -0.32, 0, 1.05); k.prop("industrial-microscope", 0.75, 0, -0.3, 0, 1.05); tubes(-0.2, 0, -0.3); flask(0.1, 0, 0.05, 1.5, "liquid"); flask(0.32, 0, 0.15, 1.2, "amber"); k.laptop(-1.2, 0, 0.36, 0, "cells"); k.papers(-0.7, 0.001, 0.38, 3); tubes(1.3, 0, 0.3); });
  k.at(2.8, 0.9, -4.3, 0, () => { k.monitor(-0.7, 0, -0.1, 0, "chart", 0.62); k.keyboard(-0.7, 0, 0.36); k.prop("retro-multimeter", 0.25, 0, 0.3, 0, 0.9); k.prop("circuit-board", 0.75, 0.005, 0.3, 30, 0.8); flask(1.3, 0, 0, 1.8, "liquid"); tubes(0.4, 0, -0.3); });
  k.person("medical-female-02", "work", -3.2, -4.72, 0, { sees: [-3.2, 1.15, -4.2], types: [0.02, 0.98, 0.34] }); k.person("medical-male-03", "work", -1.5, -4.74, 0, { sees: [-1.55, 1.1, -4.1], types: [0, 0.98, 0.34] });
  k.person("business-male-06", "talk", 3.6, -5.15, -40, { talks: true, sees: [2.1, 1.6, -3.4] }); k.person("female-adult-14", "work", 2.1, -3.42, 180, { types: [0, 0.98, 0.36], sees: [2.1, 1.25, -4.4] });
  k.person("male-adult-07", "listen", -3.6, -2.85, 160, { sees: [-3.4, 1.15, -3.6] });
  k.prop("potted-plant-02", 5.4, 0, -1.5, 0, 1.1); k.whiteboard(2.2, -5.83, 1.65, -4, 90); k.panels(4, 3, 1.3, 0.34);
};

const hall = (k: Kit) => {
  k.shell("blueCarpet", "darkWall", "darkWall");
  k.slatWall(-8.3, -4.4, 0.1, 6.2, -12.84); k.slatWall(4.4, 8.3, 0.1, 6.2, -12.84);
  k.box(13.6, 0.7, 3.8, 0, 0.35, -11, "walnut", 0.02); k.box(13.62, 0.025, 0.025, 0, 0.62, -9.09, "led"); for (let i = 0; i < 3; i++) k.box(1.5, 0.23 * (3 - i), 0.32, 5.4, (0.23 * (3 - i)) / 2, -8.95 + i * 0.32, "walnut");
  k.display(7.4, 0, 3.55, -12.76, 0, "slide");
  k.at(-4.3, 0.7, -10.6, 18, () => { k.box(0.68, 1.08, 0.46, 0, 0.54, 0, "oak", 0.015); k.box(0.74, 0.03, 0.54, 0, 1.1, 0, "black", 0.01); k.bar([0.16, 1.1, 0], [0.1, 1.36, 0.1], 0.006, "black"); k.laptop(-0.08, 1.115, 0, 180, "slide"); });
  k.person("male-adult-08", "present", 1.1, -10.35, -6, { talks: true, sees: [-1.5, 1.4, -5] }, 0.7); k.person("female-adult-02", "listen", -2.7, -10.7, 16, { sees: [1, 2.3, -10.3] }, 0.7);
  k.at(2.75, 0.7, -10.5, 0, () => { k.box(0.6, 0.86, 0.6, 0, 0.43, 0, "white", 0.012); k.prop("circuit-board", 0, 0.94, 0, 20); k.box(0.52, 0.32, 0.52, 0, 1.03, 0, "glass"); });
  // The jury
  k.at(0, 0, -7.35, 0, () => { k.box(5, 0.04, 0.75, 0, 0.74, 0, "walnut", 0.01); k.box(4.9, 0.7, 0.03, 0, 0.37, -0.33, "blue"); (["business-male-02", "business-female-01", "business-male-04", "business-female-04"] as const).forEach((who, i) => { const x = -1.8 + i * 1.2; k.prop("dining-chair-02", x, 0, 0.72, 180); k.person(who, i % 2 ? "deskThink" : "desk", x, 0.66, 180, { sees: [1.1, 2.3, -10.3] }); k.papers(x, 0.761, 0.12, 2); k.rod(0.032, 0.11, x + 0.36, 0.815, 0.05, "glass"); }); });
  const crowd = ["male-adult-02", "female-adult-14", "business-male-06", "female-adult-02", "male-adult-07", "medical-female-02", "business-female-04", "male-adult-08"] as const;
  let n = 0;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.82 + (r % 2) * 0.12 + (i < 4.5 ? -0.55 : 0.55), z = -4.9 + r * 1.25;
    k.prop("schoolchair-01", x, 0, z, 180, 0.98);
    if ((i * 5 + r * 3) % 9 < (r === 2 ? 3 : 5)) { k.person(crowd[(n * 3 + r) % 8], n % 3 ? "chair" : "chairThink", x, z - 0.07, 180, { sees: [1.1, 2.2, -10.3] }); n++; }
  }
  for (const x of [-5.5, -2, 2, 5.5]) { k.box(0.16, 0.24, 0.16, x, 5.75, -8, "black", 0.01); k.rod(0.055, 0.02, x, 5.62, -8, "lamp"); } k.box(13, 0.08, 0.08, 0, 5.95, -8, "black");
  k.prop("potted-plant-01", -7.6, 0, -9.2, 0, 1.5); k.prop("potted-plant-01", 7.6, 0, -9.6, 90, 1.5); k.panels(5, 3, 1.5, 0.2);
};

export const INTERIORS: Record<RoomKey, Interior> = {
  mentorship: { build: lounge, tone: "#ffe9cc", power: 1 }, business: { build: meeting, tone: "#fff0dc", power: 1 }, investment: { build: pitch, tone: "#ffeedb", power: 1.1 },
  workspace: { build: workspace, tone: "#fff1df", power: 1.15 }, technology: { build: technology, tone: "#f1f5ff", power: 1.1 }, research: { build: research, tone: "#f4f8ff", power: 1.15 }, competition: { build: hall, tone: "#ffecd2", power: 1.7 },
};
