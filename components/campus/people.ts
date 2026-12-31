import { AnimationMixer, Group, LoopRepeat, MathUtils, Mesh, MeshStandardMaterial, Object3D, Quaternion, SkinnedMesh, TextureLoader, Vector3, type AnimationClip } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { MeshoptDecoder } from "./meshopt-decoder";
import type { V3 } from "./zones";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Pictures come in through <img>: fetching blob: addresses, the default, is not allowed by our security policy
loader.register((parser) => { parser.textureLoader = new TextureLoader(parser.options.manager); return { name: "PLAIN_IMAGES" }; });
const files = new Map<string, Promise<{ scene: Group; animations: AnimationClip[] }>>();
/** Every file is loaded once and only when a room asks for it. */
export const model = (path: string) => {
  let f = files.get(path);
  if (!f) files.set(path, (f = loader.loadAsync(`/campus/${path}.glb`).catch((e) => { files.delete(path); throw e; })));
  return f;
};

export type Look = "business-male-02" | "business-male-04" | "business-male-06" | "business-female-01" | "business-female-04" | "female-adult-02" | "female-adult-14" | "male-adult-02" | "male-adult-07" | "male-adult-08" | "medical-female-02" | "medical-male-03";
type Move = "walk" | "talk" | "listen" | "present" | "work" | "desk" | "deskThink" | "chair" | "chairThink";
const MOVES: Record<Move, [f: string, m: string]> = {
  walk: ["f_walk_neutral", "m_walk_neutral"], talk: ["f_gestic_talk_neutral_01", "m_gestic_talk_neutral_01"], listen: ["f_gestic_listen_neutral_01", "m_gestic_listen_neutral_02"],
  present: ["f_gestic_presentation_right_01", "m_gestic_presentation_right_01"], work: ["f_work_table", "m_work_table"], desk: ["f_sit_table_idle_neutral_01", "m_sit_table_idle_neutral_01"],
  deskThink: ["f_sit_table_gestic_thoughtful", "m_sit_table_idle_neutral_01"], chair: ["f_sit_chair_idle_neutral_01", "m_sit_chair_idle_neutral_01"], chairThink: ["f_sit_chair_idle_neutral_01", "m_sit_chair_gestic_thoughtful"],
};
export type Role = {
  who: Look; does: Move; at: V3; /** Turn about y in degrees; 0 looks towards the opening. */ turn: number;
  /** Hands on a keyboard (place in front of the body, metres). */ types?: V3;
  /** Whom or what they look at, in the room. */ sees?: V3; talks?: boolean; /** Outdoors: the way they walk. */ way?: [number, number][]; start?: number;
};

const v = new Vector3(), w = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), t = new Vector3(), q = new Quaternion(), q2 = new Quaternion();

/** Turns a bone in space, whatever its parents do. */
function swing(bone: Object3D, by: Quaternion) {
  bone.parent!.getWorldQuaternion(q2);
  bone.quaternion.premultiply(q2.clone().invert().multiply(by).multiply(q2));
  bone.updateMatrixWorld(true);
}
/** Puts a hand somewhere by bending the shoulder and the elbow. */
function reach(upper: Object3D, fore: Object3D, hand: Object3D, goal: Vector3) {
  upper.getWorldPosition(a); fore.getWorldPosition(b); hand.getWorldPosition(c);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = MathUtils.clamp(a.distanceTo(goal), 0.05, (l1 + l2) * 0.995);
  const now = v.subVectors(a, b).angleTo(w.subVectors(c, b)), want = Math.acos(MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  t.crossVectors(v, w).normalize();
  swing(fore, q.setFromAxisAngle(t, want - now));
  hand.getWorldPosition(c);
  swing(upper, q.setFromUnitVectors(v.subVectors(c, a).normalize(), w.subVectors(goal, a).normalize()));
}

/** Somebody on the campus: a scanned-quality model with captured movement, who also looks at others, blinks, speaks and types. */
export class Person {
  readonly root = new Group();
  private mixer: AnimationMixer;
  private bones = new Map<string, Object3D>();
  private rest = new Map<Object3D, Quaternion>();
  private along = 0;
  private length = 0;
  private speed = 1.3;
  private gaze = new Quaternion();
  private readonly phase: number;
  constructor(readonly role: Role, scene: Group, clips: AnimationClip[], order: number) {
    this.phase = order * 2.37;
    const body = clone(scene) as Group, female = role.who.includes("female");
    body.traverse((o) => {
      this.bones.set(o.name, o);
      const s = o as SkinnedMesh;
      if (s.isSkinnedMesh || (o as Mesh).isMesh) { s.castShadow = s.receiveShadow = true; s.frustumCulled = false; }
    });
    for (const n of ["Bip01_MJaw", "Bip01_REyeBlinkTop", "Bip01_LEyeBlinkTop"]) { const x = this.bones.get(n); if (x) this.rest.set(x, x.quaternion.clone()); }
    this.root.add(body);
    this.root.position.set(...role.at);
    this.root.rotation.y = MathUtils.degToRad(role.turn);
    this.mixer = new AnimationMixer(body);
    const clip = clips.find((x) => x.name === MOVES[role.does][female ? 0 : 1])!, action = this.mixer.clipAction(clip);
    action.setLoop(LoopRepeat, Infinity).play();
    action.timeScale = role.does === "walk" ? 1 : 0.92 + ((order * 0.37) % 0.16);
    this.mixer.setTime((order * 3.77) % clip.duration);
    if (role.way) {
      for (let i = 1; i < role.way.length; i++) this.length += Math.hypot(role.way[i][0] - role.way[i - 1][0], role.way[i][1] - role.way[i - 1][1]);
      this.along = (role.start ?? 0) * this.length;
      this.speed = female ? 1.29 : 1.4;
    }
  }
  update(dt: number, time: number) {
    const { role, bones } = this;
    this.mixer.update(dt);
    if (role.way) {
      this.along = (this.along + dt * this.speed) % this.length;
      let left = this.along;
      for (let i = 1; i < role.way.length; i++) {
        const [x0, z0] = role.way[i - 1], [x1, z1] = role.way[i], l = Math.hypot(x1 - x0, z1 - z0);
        if (left <= l) {
          this.root.position.set(x0 + ((x1 - x0) * left) / l, role.at[1], z0 + ((z1 - z0) * left) / l);
          const to = Math.atan2(x1 - x0, z1 - z0), d = MathUtils.euclideanModulo(to - this.root.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
          this.root.rotation.y += d * Math.min(1, dt * 4 || 1);
          break;
        }
        left -= l;
      }
      return;
    }
    this.root.updateMatrixWorld(true);
    if (role.types) for (const s of ["L", "R"]) {
      const side = s === "L" ? 1 : -1, beat = Math.sin(time * (7.3 + side) + this.phase) * Math.sin(time * 1.1 + this.phase + side);
      const goal = t.clone().set(role.types[0] + side * (0.085 + 0.02 * Math.sin(time * 0.9 + side + this.phase)), role.types[1] + 0.012 * Math.max(0, beat), role.types[2]).applyMatrix4(this.root.matrixWorld);
      const hand = bones.get(`Bip01_${s}_Hand`), fore = bones.get(`Bip01_${s}_Forearm`), upper = bones.get(`Bip01_${s}_UpperArm`);
      if (hand && fore && upper) {
        reach(upper, fore, hand, goal);
        for (let f = 1; f < 5; f++) { const finger = bones.get(`Bip01_${s}_Finger${f}`); if (finger) finger.rotateZ(-0.13 * Math.max(0, Math.sin(time * (9 + f * 1.7) + f * 2 + this.phase))); }
      }
    }
    const head = bones.get("Bip01_Head");
    if (role.sees && head) {
      // The head turns towards what it looks at, as far as a neck allows
      head.getWorldPosition(a);
      const sway = 0.1 * Math.sin(time * 0.37 + this.phase);
      b.set(...role.sees).applyMatrix4(this.root.parent!.matrixWorld).sub(a).normalize();
      c.set(0, 0, 1).applyQuaternion(this.root.getWorldQuaternion(q));
      const turn = MathUtils.clamp(MathUtils.euclideanModulo(Math.atan2(b.x, b.z) - Math.atan2(c.x, c.z) + Math.PI, Math.PI * 2) - Math.PI, -1.05, 1.05) * 0.8 + sway;
      const nod = MathUtils.clamp(Math.asin(b.y), -0.45, 0.3) * 0.7;
      q.setFromAxisAngle(v.set(0, 1, 0), turn).multiply(q2.setFromAxisAngle(w.set(c.z, 0, -c.x), -nod));
      this.gaze.slerp(q, Math.min(1, dt * 2.5 || 1));
      swing(head, q.copy(this.gaze));
    }
    const blink = Math.max(0, 1 - Math.abs(((time + this.phase * 1.7) % (3.1 + (this.phase % 1.9))) - 0.08) / 0.08);
    for (const n of ["Bip01_REyeBlinkTop", "Bip01_LEyeBlinkTop"]) { const x = bones.get(n), r = x && this.rest.get(x); if (x && r) x.quaternion.copy(r).multiply(q.setFromAxisAngle(v.set(0, 0, 1), blink * 0.42)); }
    const jaw = bones.get("Bip01_MJaw"), closed = jaw && this.rest.get(jaw);
    if (jaw && closed && role.talks) jaw.quaternion.copy(closed).multiply(q.setFromAxisAngle(v.set(0, 0, 1), -0.13 * Math.max(0, Math.sin(time * 11 + this.phase)) * Math.max(0, Math.sin(time * 1.9 + this.phase) + 0.35)));
  }
  dispose() { this.mixer.stopAllAction(); this.root.traverse((o) => (o as SkinnedMesh).skeleton?.dispose()); }
}

export async function cast(roles: readonly Role[]): Promise<Person[]> {
  const [moves, ...looks] = await Promise.all([model("moves"), ...roles.map((r) => model(`people/${r.who}`))]);
  for (const l of looks) l.scene.traverse((o) => {
    const k = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (!k || k.userData.ready) return;
    k.userData.ready = true;
    k.envMapIntensity = 0.9;
    if (k.map) k.map.anisotropy = 8;
    if (k.name === "opacity") { k.alphaToCoverage = true; k.roughness = 0.55; }
    if (k.name === "head") {
      // Light goes a little way into skin: the edge of a shadow turns red instead of grey
      k.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n{ float g = dot(reflectedLight.directDiffuse, vec3(0.34)); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.075, 0.022, 0.012) * smoothstep(0.0, 0.25, g) * (1.0 - smoothstep(0.25, 0.9, g)); }"); };
    }
  });
  return roles.map((r, i) => new Person(r, looks[i].scene, moves.animations, i));
}

