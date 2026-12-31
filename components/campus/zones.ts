/**
 * The places of the virtual campus. Metres: x east, y up, z south; the plan (public/campus/plan.json) has the same origin.
 * Where the buildings stand, their outlines and their storeys come from OpenStreetMap. What happens in the rooms does not
 * exist there: they are proposed startup spaces, set into the façades for this tour.
 */
export type V2 = readonly [x: number, z: number];
export type V3 = readonly [x: number, y: number, z: number];
export type ZoneKey = "university" | "workspace" | "research" | "mentorship" | "technology" | "competition" | "business" | "investment";
export type Zone = {
  key: ZoneKey;
  /** The building it is in (id in the plan). */
  building: number;
  /** Middle of the opening in the façade, at floor level. */
  at: V3;
  /** Where the façade looks to. */
  out: V2;
  /** Width, height and depth of the room; `null` outdoors. */
  room: V3 | null;
  /** Where the visitor stands on hovering and on exploring: seen from the opening, x to the right, z outwards. */
  near: { eye: V3; look: V3 };
  tour: { eye: V3; look: V3 };
  /** The part of the building that answers to the pointer: half sizes around the middle, along, up and inwards. */
  grip: { at: V3; half: V3 };
};

const north: V2 = [0.035, -0.9994];
const RECTORATE = 149530194, FIRST = 149530198, SECOND = 180776564, LONG = 181550452;

export const ZONES: readonly Zone[] = [
  { key: "university", building: RECTORATE, at: [-30.6, 0, -238.2], out: north, room: null, near: { eye: [11, 2.6, 30], look: [-0.5, 7.2, 4] }, tour: { eye: [7.5, 1.9, 25], look: [-0.5, 3.4, 8] }, grip: { at: [0, 8, 8], half: [13, 9, 16] } },
  { key: "mentorship", building: RECTORATE, at: [-69.4, 4.3, -239.25], out: north, room: [8.4, 3.2, 7], near: { eye: [2.3, 2.05, 3.5], look: [-0.25, 1.05, -3.5] }, tour: { eye: [1.9, 1.62, -0.7], look: [-0.7, 1, -3.9] }, grip: { at: [0, 2, -4], half: [14, 7, 16] } },
  { key: "business", building: RECTORATE, at: [8.2, 4.3, -235.25], out: north, room: [9.6, 3.2, 7.4], near: { eye: [-2.7, 2.15, 3.6], look: [0.35, 1.0, -3.9] }, tour: { eye: [-3.3, 1.65, -0.8], look: [0.3, 1, -4] }, grip: { at: [0, 2, -4], half: [14, 7, 16] } },
  { key: "investment", building: RECTORATE, at: [-30.6, 40.4, -237.6], out: north, room: [12, 3.4, 8], near: { eye: [2.7, 2.2, 3.7], look: [-0.2, 1.1, -4.6] }, tour: { eye: [3.9, 1.7, -0.9], look: [-0.7, 1.05, -4.6] }, grip: { at: [0, -2, -12], half: [11, 24, 13] } },
  { key: "workspace", building: FIRST, at: [-64, 14.8, -157.95], out: [0.03, -0.9996], room: [12.6, 3.3, 9], near: { eye: [-3.1, 2.25, 3.2], look: [0.1, 0.95, -4.6] }, tour: { eye: [-4.6, 1.65, -0.8], look: [0, 0.95, -4.6] }, grip: { at: [1, -3, -13], half: [23, 13, 15] } },
  { key: "technology", building: FIRST, at: [-4.8, 14.8, -155.1], out: [0.04, -0.9992], room: [12, 3.3, 8.4], near: { eye: [3, 2.15, 3], look: [-0.3, 1.0, -4.6] }, tour: { eye: [4.2, 1.65, -0.8], look: [-0.4, 1, -4.4] }, grip: { at: [-1, -3, -13], half: [22, 13, 15] } },
  { key: "research", building: SECOND, at: [-102, 7.6, -60.5], out: [0.008, -1], room: [12, 3.3, 8], near: { eye: [-2.9, 2.1, 2.8], look: [0.1, 1.05, -4.4] }, tour: { eye: [-4.2, 1.65, -0.8], look: [0.3, 1, -4.2] }, grip: { at: [0, -1, -30], half: [20, 9, 34] } },
  { key: "competition", building: LONG, at: [31.05, 3.2, -15.9], out: [-0.6465, -0.7629], room: [17, 6.4, 13], near: { eye: [-3.4, 3.7, 4.6], look: [0.4, 1.9, -8] }, tour: { eye: [-5.2, 2.5, -1], look: [0.8, 1.7, -9] }, grip: { at: [0, 2, -8], half: [48, 7, 11] } },
];

/** Turns a point seen from the opening into a place on the campus. */
export function place(zone: Pick<Zone, "at" | "out">, [x, y, z]: V3): [number, number, number] {
  const [nx, nz] = zone.out; // local x is to the right for somebody who looks at the façade from outside
  return [zone.at[0] + nz * x + nx * z, zone.at[1] + y, zone.at[2] - nx * x + nz * z];
}
/** Rotation about y that turns local z outwards. */
export const facing = ([x, z]: V2) => Math.atan2(x, z);
