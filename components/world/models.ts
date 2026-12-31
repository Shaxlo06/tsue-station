import { Box3, Group, Mesh, MeshStandardMaterial, Object3D, Quaternion, SkinnedMesh, TextureLoader, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./meshopt-decoder";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Pictures come in through <img>: fetching blob: addresses, the default, is not allowed by our security policy
loader.register((parser) => { parser.textureLoader = new TextureLoader(parser.options.manager); return { name: "PLAIN_IMAGES" }; });

/** Files in public/models (sources and licences: CREDITS.txt there). */
export async function model(name: string): Promise<Group> {
  const { scene } = await loader.loadAsync(`/models/${name}.glb`);
  scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const k = m.material as MeshStandardMaterial; if (k.map) k.map.anisotropy = 8; });
  return scene;
}
/** Stands on the floor in the middle, `height` tall. */
export function fitted(o: Group, height: number) {
  const b = new Box3().setFromObject(o), c = b.getCenter(new Vector3()), k = height / (b.max.y - b.min.y), g = new Group();
  o.position.sub(new Vector3(c.x, b.min.y, c.z)); g.add(o); g.scale.setScalar(k);
  return g;
}

const a = new Vector3(), b = new Vector3(), c = new Vector3(), v = new Vector3(), w = new Vector3(), q = new Quaternion(), q2 = new Quaternion();
/** Turns a bone in space, whatever its parents do. */
function swing(bone: Object3D, by: Quaternion) {
  bone.parent!.getWorldQuaternion(q2);
  bone.quaternion.premultiply(q2.clone().invert().multiply(by).multiply(q2));
  bone.updateMatrixWorld(true);
}
/** Turns a bone so that the way from it to `child` points along `to`. */
const point = (bone: Object3D, child: Object3D, to: Vector3) => { bone.getWorldPosition(a); child.getWorldPosition(b); swing(bone, q.setFromUnitVectors(b.sub(a).normalize(), v.copy(to).normalize()).clone()); };

/** One of the two people who shake hands. Every pose starts from the rest position of the model, so nothing adds up. */
export class Partner {
  readonly root = new Group();
  private readonly bones = new Map<string, Object3D>();
  private readonly rest = new Map<Object3D, Quaternion>();
  constructor(body: Group, private readonly side: 1 | -1) {
    body.rotation.x = -Math.PI / 2; // the skeleton of the library lies on its back
    body.traverse((o) => { this.bones.set(o.name, o); this.rest.set(o, o.quaternion.clone()); if ((o as SkinnedMesh).isSkinnedMesh) { o.frustumCulled = false; const k = (o as SkinnedMesh).material as MeshStandardMaterial; if (k.name === "opacity") k.alphaToCoverage = true; } });
    this.root.add(body);
    this.root.rotation.y = (side * Math.PI) / 2;
  }
  private bone(n: string) { return this.bones.get(`Bip01_${n}`)!; }
  /** `palm`: where the palm is, in the world. `grip` 0…1 closes the fingers. */
  pose(palm: Vector3, grip: number, time: number, size: number) {
    for (const [o, r] of this.rest) o.quaternion.copy(r);
    this.root.updateWorldMatrix(true, true);
    const { side } = this, up = this.bone("R_UpperArm"), fore = this.bone("R_Forearm"), hand = this.bone("R_Hand");
    // The other arm hangs, a little bent
    point(this.bone("L_UpperArm"), this.bone("L_Forearm"), w.set(side * -0.04, -1, side * -0.16).clone());
    point(this.bone("L_Forearm"), this.bone("L_Hand"), w.set(side * 0.16, -1, side * -0.05).clone());
    // Two bones reach for the wrist, the elbow stays low
    const wrist = palm.clone().add(new Vector3(-side * 0.026, 0.004, side * 0.012).multiplyScalar(size));
    up.getWorldPosition(a); fore.getWorldPosition(b); hand.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), way = wrist.clone().sub(a), d = Math.min(way.length(), (l1 + l2) * 0.995), along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const dir = way.normalize(), low = new Vector3(-side * 0.25, -1, side * 0.3); low.addScaledVector(dir, -low.dot(dir)).normalize();
    point(up, fore, dir.clone().multiplyScalar(along).addScaledVector(low, off));
    fore.getWorldPosition(c); point(fore, hand, wrist.clone().sub(c));
    // The hand: fingers towards the partner, thumb up
    const middle = this.bone("R_Finger2"), index = this.bone("R_Finger1"), small = this.bone("R_Finger4");
    hand.getWorldPosition(a); middle.getWorldPosition(b); point(hand, middle, new Vector3(side, -0.1, side * -0.06));
    index.getWorldPosition(a); small.getWorldPosition(b);
    const axis = new Vector3(side, -0.1, side * -0.06).normalize(), now = b.sub(a).addScaledVector(axis, -b.dot(axis)).normalize(), goal = new Vector3(0, -1, side * 0.16); goal.addScaledVector(axis, -goal.dot(axis)).normalize();
    swing(hand, q.setFromAxisAngle(axis, Math.atan2(v.crossVectors(now, goal).dot(axis), now.dot(goal))).clone());
    // Fingers close around the other hand
    const across = new Vector3(0, -1, 0), bend = (n: string, r: number) => { const f = this.bones.get(`Bip01_R_${n}`); if (f) swing(f, q.setFromAxisAngle(across, r).clone()); };
    for (let f = 1; f < 5; f++) { bend(`Finger${f}`, -(0.12 + 0.38 * grip)); bend(`Finger${f}1`, -(0.1 + 0.62 * grip)); bend(`Finger${f}2`, -(0.08 + 0.4 * grip)); }
    bend("Finger0", 0.25 - 0.45 * grip); bend("Finger01", -0.25 * grip);
    const head = this.bones.get("Bip01_Head"); if (head) swing(head, q.setFromAxisAngle(v.set(0, 0, 1), side * -0.05 + 0.02 * Math.sin(time * 0.7 + side)).clone());
    const spine = this.bones.get("Bip01_Spine1"); if (spine) swing(spine, q.setFromAxisAngle(v.set(0, 0, 1), 0.006 * Math.sin(time * 1.1 + side)).clone());
  }
}
