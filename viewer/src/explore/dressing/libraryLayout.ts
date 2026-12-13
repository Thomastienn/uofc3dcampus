// Where the furniture and columns of TFDL's learning commons stand, world metres (x east, z south).
// Furniture: read off the library's own floor maps (lib_2194 / lib_2195, local/refs/tfdl) through the mapping in FACTS.md section 2
// (floor 02 fitted to the gallery edge corners), then nudged inside the glass: PLAN for place and kind, the exact spot is good to
// about 0.5 m. Counts and sizes of the chairs are guesses.
import type { P } from "./dressing.ts";
import type { Item } from "./libraryTables.ts";

/** Rooms 151 and 150 of floor 01 and the part of 151 beside the café, outlines from data/TFDL.json. */
export const ROOM_151: P[] = [[-21.37, 51.26], [-26.04, 50.25], [-36.39, 47.99], [-45.68, 25.78], [-37.1, 20.88], [-33.78, 28.8], [-31.47, 34.33],
  [-29.39, 39.31], [-28.68, 41.29], [-28.12, 42.66], [-27.58, 43.29], [-26.37, 43.88], [-26.85, 46.06], [-20.71, 47.43], [-21.37, 51.26]];
export const ROOM_150: P[] = [[-37.1, 20.88], [-27.0, 15.12], [-23.07, 24.51], [-22.38, 26.16], [-19.26, 24.84], [-17.61, 28.75], [-14.74, 35.65],
  [-13.4, 38.85], [-19.18, 41.29], [-19.56, 42.13], [-29.34, 39.99], [-29.39, 39.31], [-31.47, 34.33], [-33.78, 28.8]];
/** Floor 02 gallery 260. */
export const GALLERY_260: P[] = [[-37.6, 21.19], [-28.2, 15.83], [-25.97, 14.56], [-19.5, 10.98], [-16.88, 15.55], [-24.6, 18.8], [-20.01, 29.77],
  [-17.14, 36.67], [-14.14, 43.83], [-15.79, 44.51], [-16.2, 43.52], [-18.92, 44.66], [-18.33, 46.09], [-15.59, 44.97], [-16.86, 50.73], [-26.0, 48.72],
  [-28.99, 41.64], [-31.88, 34.71], [-34.19, 29.21], [-37.29, 21.8]];
/** The part of 151 east of the gallery edge, under floor 02 (with 150, the open area under the gallery ceiling). */
export const UNDER_GALLERY: P[][] = [ROOM_150, [[-26.1, 48.75], [-26.85, 46.06], [-20.71, 47.43], [-21.37, 51.26], [-26.04, 50.25]]];

/** Pillars: edge = on the gallery edge or the glass, up to the roof; row = inside, up to the ceiling. Positions: props.json and the
 * library map (PLAN); the three edge columns missing on floor 01 are those of floor 02 (the map shows them on floor 01 too). */
export interface Column { x: number; z: number; kind: "edge" | "row"; r: number; f02: boolean }
export const COLUMNS: Column[] = [
  { x: -33.83, z: 29.04, kind: "edge", r: 0.27, f02: true }, { x: -31.52, z: 34.58, kind: "edge", r: 0.27, f02: true },
  { x: -28.63, z: 41.48, kind: "edge", r: 0.27, f02: true }, { x: -25.77, z: 48.4, kind: "edge", r: 0.27, f02: false },
  { x: -26.68, z: 26.04, kind: "row", r: 0.27, f02: true }, { x: -24.38, z: 31.56, kind: "row", r: 0.27, f02: true },
  { x: -21.48, z: 38.48, kind: "row", r: 0.27, f02: true }, { x: -18.6, z: 45.39, kind: "row", r: 0.27, f02: false },
  { x: -8.53, z: 49.31, kind: "row", r: 0.3, f02: false },
  // the NW glass: a steel post every 7.5 m
  { x: -25.92, z: 14.73, kind: "edge", r: 0.14, f02: true }, { x: -19.4, z: 11.02, kind: "edge", r: 0.14, f02: false },
  { x: -12.9, z: 7.29, kind: "edge", r: 0.14, f02: true }, { x: -5.55, z: 3.14, kind: "edge", r: 0.14, f02: true },
];

/** South glass: from its west corner (-36.45, 48.06) along (0.977, 0.214), the small round tables 1.5 m inside it, leaving the café front free. */
const south: Item[] = [1.6, 6.2, 8.4].map((t): Item => ["rt2", -36.45 + 0.977 * t + 0.214 * 1.7, 48.06 + 0.214 * t - 0.977 * 1.7]);

/** Floor 01. Between the three dividers across the west glass, north to south: 2 lounge tables, 4 round tables, 2 lounge tables, 4 round tables. */
export const F01_ITEMS: Item[] = [
  ["div", -38.4, 29.0], ["div", -35.9, 35.1], ["div", -33.3, 41.5],
  ["lt", -39.2, 24.4], ["lt", -39.2, 27.3], ["lt", -35.5, 37.4], ["lt", -33.4, 39.4],
  ["rt", -38.9, 31.2], ["rt", -36.6, 30.7], ["rt", -35.2, 33.0], ["rt", -37.6, 33.6],
  ["rt", -33.5, 43.7], ["rt", -31.4, 43.1], ["rt", -32.7, 46.0], ["rt", -30.6, 45.1],
  // row along the west glass: paired desks and lounge chairs
  ["desk", -42.4, 29.2], ["desk", -39.9, 35.8], ["desk", -37.4, 42.0],
  ["sofa", -42.9, 27.2, 3, 2.74], ["sofa", -41.9, 32.5, 3, 2.74], ["sofa", -41.4, 34.0, 3, 2.74], ["sofa", -39.6, 38.1, 3, 2.74],
  ["sofa", -38.7, 40.3, 3, 2.74], ["sofa", -36.6, 44.6, 3, 2.74],
  // bar seating on the gallery column line
  ["bar", -36.3, 24.0, 3], ["bar", -35.2, 28.0, 3], ["bar", -33.0, 35.2, 4],
  // cubicle clusters: three Y, two double Y
  ["y", -26.8, 22.3], ["y", -25.2, 27.7], ["y", -21.0, 30.8], ["y", -20.4, 35.3], ["y", -17.0, 38.2],
  ["y", -32.7, 22.0], ["y", -31.6, 25.3], ["y", -30.0, 28.9], ["y", -28.4, 32.5],
  ["meet", -26.6, 36.1], ["shelf", -28.1, 19.6],
  ...south,
];

/** Floor 02, from the library's second-floor map: two rows of long study tables across the gallery (9 and 6), 8-seat tables at the
 * north end, round tables at the south end. */
/** Rows run parallel to the column line (-26.68, 26.04) + s (0.37, 0.93); the columns stand in the aisle between the rows ("across": metres east-north-east of that line). */
const row = (n: number, across: number, s0: number, step: number): Item[] => Array.from({ length: n }, (_, i): Item =>
  ["long", -26.68 + across * 0.923 + 0.37 * (s0 + step * i), 26.04 - across * 0.385 + 0.93 * (s0 + step * i)]);
export const F02_ITEMS: Item[] = [
  ...row(9, 2.65, -3, 2.45), ...row(6, -3.2, 0.5, 2.9),
  ["meet", -27.8, 19.0], ["meet", -30.6, 22.6],
  ["lt", -22.5, 43.6], ["lt", -20.2, 45.6], ["lt", -23.0, 46.0],
];
