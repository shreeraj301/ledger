// @ts-nocheck
// The Mehta house, in metres. x runs east, y runs north, 0,0 is the middle of the court.
// The sheets and the 3D model are both made from this file.
export const H = { plinth: 0.45, floor: 3.3, hall: 2.7, upper: 2.4, court: 2.4, door: 2.1 };
export const COURT = { x: 2.4, y: 2.4 }, GALLERY = 3.9;
export const DRUM = { x: 7.2, y: 0.3, r: 2.25, inner: 1.05, outer: 2.15, risers: 19 };
export const PLOT = { x0: -11.7, x1: 12, y0: -12.6, y1: 9.9 };
const E = 0.3, I = 0.15;
// [x1,y1,x2,y2,thickness,openings] and an opening is [kind, distance along to its middle, width, hinge/sill note]
export const GROUND = [
  // west wing, the vaulted hall
  [-8.7, -7.2, -3.9, -7.2, E, [["wide", 2.4, 3.0]]],
  [-8.7, -7.2, -8.7, 7.2, E, [["window", 3, 2.4], ["window", 8.1, 1.8], ["window", 12.3, 1.8]]],
  [-8.7, 7.2, -3.9, 7.2, E, [["window", 2.1, 2.1]]],
  [-3.9, -7.2, -3.9, -3.9, E, [["window", 1.7, 1.5]]],
  [-3.9, -3.9, -3.9, 3.9, E, [["arch", 1.4, 2.0], ["arch", 3.9, 2.0], ["arch", 6.4, 2.0]]],
  [-3.9, 3.9, -3.9, 7.2, E, [["door", 0.9, 0.9, "a"]]],
  // north wing
  [-3.9, 3.9, 3.9, 3.9, E, [["door", 4.05, 0.88, "b"], ["arch", 6.3, 2.0]]],
  [-3.9, 7.2, 0.9, 7.2, E, [["door", 0.75, 0.85, "h"], ["window", 2.2, 1.2], ["window", 4.05, 0.6]]],
  [0.9, 7.2, 3.9, 7.2, E, [["jali", 1.5, 2.7]]],
  [-0.6, 3.9, -0.6, 7.2, I, []],
  [0.9, 3.9, 0.9, 7.2, E, []],
  // east wing
  [3.9, -7.2, 3.9, -2.1, E, [["door", 4.55, 0.9, "c"]]],
  [3.9, -2.1, 3.9, 2.7, E, [["arch", 1.5, 2.4], ["arch", 3.75, 1.5]]],
  [3.9, 2.7, 3.9, 7.2, E, [["door", 0.65, 0.9, "d"], ["round", 2.85, 1.5]]],
  [3.9, 7.2, 8.4, 7.2, E, [["bay", 2.25, 2.7]]],
  [8.4, 2.7, 8.4, 7.2, E, [["window", 2.25, 1.8]]],
  [3.9, 2.7, 7.2, 2.7, E, []], [7.2, 2.7, 8.4, 2.7, E, []],
  [3.9, -2.1, 7.2, -2.1, E, []], [7.2, -2.1, 8.4, -2.1, E, []],
  [8.4, -7.2, 8.4, -2.1, E, [["window", 1.6, 1.5], ["window", 4.15, 0.6]]],
  [3.9, -7.2, 8.4, -7.2, E, [["window", 2.25, 2.4]]],
  [3.9, -4.05, 8.4, -4.05, I, [["open", 1.05, 1.2], ["door", 2.78, 0.88, "e"]]],
  [6, -4.05, 6, -2.1, I, []],
  // the front door
  [-3.9, -3.9, 3.9, -3.9, E, [["double", 3.9, 1.5]]],
];
export const UPPER = [
  [3.9, 2.7, 3.9, 7.2, E, [["open", 1.79, 0.86], ["door", 3.35, 0.88, "k"]]],
  [3.9, 7.2, 8.4, 7.2, E, [["wide", 2.25, 2.7]]],
  [8.4, 2.7, 8.4, 7.2, E, [["window", 2.25, 1.8]]],
  [3.9, 2.7, 7.2, 2.7, I, [["door", 0.8, 0.95, "f"]]], [7.2, 2.7, 8.4, 2.7, E, []],
  [0.9, 3.9, 3.9, 3.9, E, [["window", 1.5, 1.2]]],
  [0.9, 7.2, 3.9, 7.2, E, [["window", 1.5, 0.9]]],
  [0.9, 3.9, 0.9, 7.2, E, [["door", 0.6, 0.88, "j"]]],
  [3.9, -7.2, 3.9, -2.1, E, [["window", 1.6, 1.2]]],
  [3.9, -2.1, 7.2, -2.1, I, [["door", 0.8, 0.95, "g"]]], [7.2, -2.1, 8.4, -2.1, E, []],
  [8.4, -7.2, 8.4, -2.1, E, [["window", 1.6, 1.5], ["window", 4.15, 0.6]]],
  [3.9, -7.2, 8.4, -7.2, E, [["wide", 2.25, 3.0]]],
  [3.9, -4.05, 8.4, -4.05, I, [["open", 1.05, 1.2], ["door", 2.78, 0.88, "e"]]],
  [6, -4.05, 6, -2.1, I, []],
  [3.9, -2.1, 3.9, 2.7, E, [["wide", 2.4, 3.9]]],
  // the way from bedroom 2 out to the terrace, beside its bath
  [0.9, 5.0, 3.9, 5.0, I, []],
];
/** Which end a door hangs from, and the side it opens to: 1 is left of the wall's direction. */
export const SWING = { a: [1, -1], b: [1, 1], c: [-1, -1], d: [1, -1], e: [1, 1], f: [1, 1], g: [1, -1], h: [1, -1], j: [-1, 1], k: [1, 1] };
/** The gallery's rail runs along this line, over the stair hall. */
export const RAIL = 5.5;
/** A steel spiral stair from the yard to the terrace, for the tank and the washing. */
export const SERVICE = { x: -1.3, y: 8.0, r: 0.6 };
export const ROOMS = [
  ["Living", -6.3, -2.2, "4.5 x 5.9"], ["Dining", -6.3, 1.75, "4.5 x 4.2"], ["Kitchen", -6.0, 3.3, "4.5 x 4.2"],
  ["Court", 1.35, -1.5, "4.8 x 4.8"], ["Verandah", 0, -5.1, "7.5 x 3.3"],
  ["Study", 6.15, 4.4, "4.2 x 4.2"], ["Stair hall", 5.35, 0.3, ""], ["Bedroom 1", 7.12, -4.65, "4.2 x 3.0"],
  ["Utility", -1.95, 5.4, "3.1 x 3.0"], ["WC", 0.15, 5.9, ""], ["Sit-out", 2.4, 5.55, "2.7 x 3.0"], ["Bath", 7.45, -3.15, ""],
];
export const ROOMS_UP = [["Bedroom 2", 6.15, 4.4, "4.2 x 4.2"], ["Bath", 2.8, 6.02, ""], ["Passage", 2.35, 4.38, ""], ["Bedroom 3", 6.15, -4.65, "4.2 x 3.0"], ["Bath", 6.95, -3.12, ""], ["Terrace", -1.7, 5.55, ""], ["Open to court", 0, 0.2, ""], ["Hall vault below", -6.3, 0, ""]];
