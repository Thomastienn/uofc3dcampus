// MSC food court: the fixed tables with round stools, the waste stations and the tree in its planter.
// Plan: the hall's frame. Photo (herald_msc2016_0): table and stool shapes. Guess: row and table counts, bin and tree spots
// (the tree stands under the glass dome the LiDAR notes put at (-91, -41.9), see docs/explore.md).
import type { Parts } from "../hall/parts.ts";
import type { P } from "./dressing.ts";
import { at, block, round } from "./shapes.ts";

/** Hall 249 on its own grid, from the plan: u runs ENE along the long axis, v across towards the north-west strip 249Z.
 * u 0..31 and v 0..9.4 is the room; v < 0 is strip 248Z and v > 9.4 strip 249Z. */
const A: P = [0.876, -0.482], N: P = [0.482, 0.876], O: P = [-110.5, -25.2];
export const ROT = Math.atan2(-A[1], A[0]);
export const hallAt = (u: number, v: number): P => [O[0] + u * A[0] - v * N[0], O[1] + u * A[1] - v * N[1]];

const FLOOR = 4;
const TOP = 0xb4ad98, EDGE = 0x4a4a48, STEEL = 0x55585a, SEAT = 0x26262a, SEAT_TOP = 0x3b3b40;
/** Table 3.1 long, 0.8 wide; with stools 4 per side it takes 1.9 across. Guess: rows at v 1.6, 5.0, 8.0 leave aisles of 1.5 and 1.1 m;
 * the gaps in u are cross aisles that carry the columns at u 8.3 and 17.3 and keep the dome's plaza free from u 23. */
const LENGTH = 3.1, WIDTH = 1.9, ROWS = [1.6, 5.0, 8.0];
const UNITS = [5.4, 11.1, 14.5, 20.4];
export const tables: [u: number, v: number][] = ROWS.flatMap((v) => UNITS.map((u): [number, number] => [u, v]));
/** Grey waste stations, 0.6 square, on the edges of the room. Guess. */
export const bins: [u: number, v: number][] = [[7.8, 9.8], [17.8, 9.8], [12.3, -0.2], [22.2, -0.2]];
export const TREE = hallAt(25.1, 5.2);

export const hallObstacles = (): P[][] => [
  ...tables.map(([u, v]) => block(...hallAt(u, v), LENGTH + 0.1, WIDTH, ROT)),
  ...bins.map(([u, v]) => round(...hallAt(u, v), 0.33)),
  round(...TREE, 1.15),
];

function table(s: Parts, u: number, v: number) {
  const o = at(s, ...hallAt(u, v), ROT), h = FLOOR + 0.74, l = LENGTH / 2;
  o.box(EDGE, -l, h - 0.05, -0.4, l, h, 0.4);
  o.box(TOP, -l + 0.02, h - 0.003, -0.38, l - 0.02, h + 0.002, 0.38);
  for (const x of [-l + 0.35, l - 0.35]) {
    o.box(STEEL, x - 0.03, FLOOR, -0.03, x + 0.03, h - 0.05, 0.03);
    o.box(STEEL, x - 0.02, FLOOR + 0.28, -0.68, x + 0.02, FLOOR + 0.32, 0.68); // the arm that carries the stools
  }
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * 0.75, z = side * 0.68;
    o.box(STEEL, x - 0.025, FLOOR, z - 0.025, x + 0.025, FLOOR + 0.42, z + 0.025);
    o.drum(SEAT, x, z, FLOOR + 0.42, FLOOR + 0.47, 0.18, 8);
    o.drum(SEAT_TOP, x, z, FLOOR + 0.47, FLOOR + 0.475, 0.16, 8);
  }
}

function bin(s: Parts, u: number, v: number) {
  const o = at(s, ...hallAt(u, v), ROT);
  o.box(0x8b9094, -0.3, FLOOR, -0.3, 0.3, FLOOR + 1.1, 0.3);
  o.box(0x5e6367, -0.3, FLOOR + 1.05, -0.3, 0.3, FLOOR + 1.1, 0.3);
  o.box(0x2f8f4e, -0.2, FLOOR + 0.7, 0.301, 0.2, FLOOR + 0.9, 0.304); // the green recycling mark
}

/** A lumpy ball, for leaves. */
function ball(s: Parts, color: number, x: number, y: number, z: number, r: number) {
  const ring = (a: number) => Array.from({ length: 7 }, (_, i): [number, number, number] => [x + r * Math.cos(a) * Math.cos(i * 0.898), y + r * Math.sin(a), z + r * Math.cos(a) * Math.sin(i * 0.898)]);
  for (const [lo, hi] of [[-1.1, -0.35], [-0.35, 0.35], [0.35, 1.1]]) {
    const p = ring(lo), q = ring(hi);
    for (let i = 0; i < 7; i++) s.face(color, p[i], p[(i + 1) % 7], q[(i + 1) % 7], q[i]);
  }
  s.face(color, ...ring(1.1).reverse());
  s.face(color, ...ring(-1.1));
}

function tree(s: Parts) {
  const [x, z] = TREE, o = at(s, x, z);
  o.drum(0xc9c4b6, 0, 0, FLOOR, FLOOR + 0.55, 1.1, 14);
  o.drum(0x4a3a2c, 0, 0, FLOOR + 0.55, FLOOR + 0.57, 0.95, 14);
  o.drum(0x5b4630, 0, 0, FLOOR + 0.57, FLOOR + 2.7, 0.11, 6);
  [[0, 2.9, 0, 1.05], [0.7, 2.6, 0.3, 0.85], [-0.6, 2.5, 0.5, 0.85], [0.1, 2.5, -0.8, 0.85], [-0.4, 3.0, -0.3, 0.75]]
    .forEach(([dx, dy, dz, r], i) => ball(s, i % 2 ? 0x4f7d3b : 0x3f6b30, x + dx, FLOOR + dy, z + dz, r));
}

/** The tree stands up into the dome opening, so from floor 03 (looking down at the roof) it is left out. */
export function drawTables(s: Parts, withTree: boolean) {
  for (const [u, v] of tables) table(s, u, v);
  for (const [u, v] of bins) bin(s, u, v);
  if (withTree) tree(s);
}
