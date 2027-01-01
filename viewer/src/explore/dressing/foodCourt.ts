// MacEwan Student Centre food court: seating hall 249 and its strips on floor 02, seen from the gallery on floor 03.
// Plan: outlines, columns, the high part of the hall and the floor 03 slab edge. Photos (ucalgary_machall_011A9454,
// herald_msc2016_0, see local/refs/msc/FACTS.md): finishes, glass, tables, lamps. Guesses are marked on each group.
import type { Point } from "../../../../schema/floorplan";
import { inside, triangulate } from "../../geometry.ts";
import type { Parts } from "../hall/parts.ts";
import { hollow } from "../indoor/tallData.ts";
import { without } from "../stairs/wells.ts";
import type { Dressing, P } from "./dressing.ts";
import { drawStair, STAIR, stairObstacles } from "./foodCourtStair.ts";
import { drawTables, hallAt, hallObstacles, ROT, TREE } from "./foodCourtTables.ts";
import { at, flat, glazing } from "./shapes.ts";

const F02 = "MSC/F02", F03 = "MSC/F03";
const FLOOR = 4, LOW = 7.2, TOP = 12; // floor 02 and its ceiling (plan), the ceiling of the high part (the next storey)
const TILE = 0xe9e1cd, JOINT = 0xa9a69e, TERRACOTTA = 0x965a48, BASE = 0xb0a897, CREAM = 0xe4dfd3, MAROON = 0x7d3f38, LAMP = 0xf0e6cc;

/** Plan outlines of 249 and the strips 248Z, 249Z, 249A, 249B and the stair 249Y, simplified to 0.3 m. */
const TILED: P[][] = [
  [[-115.3, -33.4], [-88.3, -48.9], [-83.6, -40.7], [-110.7, -25.1], [-111.3, -25.4], [-115.4, -32.6]],
  [[-116.9, -17.9], [-117.0, -18.3], [-117.4, -18.0], [-118.8, -20.4], [-113.3, -23.8], [-117.6, -31.4], [-118.4, -31.4], [-115.3, -33.4], [-115.5, -32.7], [-113.6, -28.8],
    [-110.8, -25.1], [-83.6, -40.7], [-81.8, -37.1], [-81.6, -37.3], [-79.6, -33.9], [-80.7, -33.1], [-82.7, -36.7], [-93.1, -30.8], [-93.3, -31.3], [-94.0, -30.6],
    [-94.5, -30.8], [-97.8, -28.9], [-97.9, -28.4], [-100.2, -27.4], [-100.3, -27.0], [-101.7, -26.6], [-107.3, -23.4], [-107.5, -22.7], [-108.4, -22.2], [-109.3, -21.9],
    [-109.7, -22.5], [-110.0, -22.3], [-109.8, -22.1], [-113.2, -20.1], [-113.3, -20.4], [-113.8, -20.1], [-113.6, -19.9]],
  [[-105.4, -43.1], [-107.0, -46.5], [-108.6, -46.0], [-109.1, -47.0], [-107.9, -47.7], [-112.9, -56.2], [-111.8, -57.0], [-111.8, -57.6], [-110.0, -58.6], [-102.0, -44.7],
    [-90.1, -51.5], [-88.5, -48.8], [-123.2, -28.8], [-124.7, -31.5], [-121.8, -33.2], [-121.5, -32.8], [-121.0, -33.0], [-121.3, -33.5], [-121.7, -33.9], [-118.5, -35.4],
    [-118.0, -36.4], [-116.6, -36.2], [-113.8, -38.2], [-113.4, -38.1], [-110.1, -39.9], [-109.5, -40.8], [-108.9, -40.7], [-106.0, -42.4]],
  [[-115.5, -27.7], [-116.3, -28.7], [-117.6, -29.0], [-118.9, -28.7], [-122.4, -26.7], [-123.5, -28.6], [-118.3, -31.6], [-117.6, -31.4]],
  [[-119.9, -22.3], [-115.5, -25.1], [-115.2, -26.5], [-115.5, -27.7], [-113.4, -23.5], [-118.8, -20.4]],
  [[-122.4, -26.7], [-118.9, -28.7], [-117.6, -29.0], [-116.3, -28.7], [-115.2, -26.5], [-115.5, -25.1], [-119.9, -22.3]],
];
/** The round columns of floor 02 (props.json, kind pillar). The first stands in the high part and runs up to its ceiling. */
const COLUMNS: P[] = [[-105.57, -33.48], [-97.79, -37.98], [-88.7, -43.22], [-84.58, -36.09], [-92.82, -50.36]];
/** The high part of the hall, where floor 03 has no slab, and its edges there, from the plan (the outside model's roof is too low over it
 * for data/interiors/tall to have it): the slab edge on the west,
 * the glazed room fronts to the north (photo), the long north-east side below the high glass (photo). */
const HIGH: P[] = [[-106.92, -41.66], [-99.84, -28.77], [-102.41, -28.09], [-108.46, -24.58], [-115.48, -36.72]];
const GALLERY: P[] = [[-115.48, -36.72], [-108.46, -24.58], [-108.03, -24.83]];
const FRONT: P[] = [[-115.48, -36.72], [-107.78, -41.17], [-106.92, -41.66]];
const GLASS_NE: P[] = [[-106.92, -41.66], [-99.84, -28.77]];
/** The stair well (plan 249Y) and the dome over the tree (guess, from the LiDAR note in FACTS): openings in the ceiling of 02. */
const WELL = TILED[5];
const DOME: P[] = Array.from({ length: 12 }, (_, i) => [TREE[0] + 3 * Math.cos(i * Math.PI / 6), TREE[1] + 3 * Math.sin(i * Math.PI / 6)]);

const near = (x: number, z: number, [px, pz]: P, r: number) => Math.hypot(x - px, z - pz) < r;
/** Whether x, z lies on the plan's stair prop (props.json: 5.06 x 6.48, turned -1.039); its pieces are masked by their own centres. */
const onStair = (x: number, z: number) =>
  Math.abs((x - STAIR[0]) * Math.cos(-1.039) - (z - STAIR[1]) * Math.sin(-1.039)) < 2.8 && Math.abs((x - STAIR[0]) * Math.sin(-1.039) + (z - STAIR[1]) * Math.cos(-1.039)) < 3.5;

/** Cream square tile with grey joints every 0.3 m over the whole of 249 and the strips (photo), but for the stairwell. */
function tiles(s: Parts, holes: Point[][]) {
  const lay = (color: number, rings: Point[][], y: number) => without(rings, holes).forEach((r) => flat(s, color, [r], y));
  lay(TILE, TILED.flatMap((r) => triangulate([r])), FLOOR + 0.03);
  const strip = ([ax, az]: P, [bx, bz]: P) => {
    const l = Math.hypot(bx - ax, bz - az), px = -(bz - az) / l * 0.006, pz = (bx - ax) / l * 0.006;
    lay(JOINT, [[[ax + px, az + pz], [bx + px, bz + pz], [bx - px, bz - pz], [ax - px, az - pz]]], FLOOR + 0.04);
  };
  for (let u = -9.4; u <= 29.8; u += 0.3) strip(hallAt(u, -2.8), hallAt(u, 12.4));
  for (let v = -2.8; v <= 12.4; v += 0.3) strip(hallAt(-9.4, v), hallAt(29.8, v));
}

function columns(s: Parts) {
  for (const [x, z] of COLUMNS) {
    const tall = inside([x, z], HIGH), top = tall ? TOP : LOW;
    s.column(BASE, x, z, FLOOR, FLOOR + 0.3, 0.33, 12);
    s.column(TERRACOTTA, x, z, FLOOR + 0.3, top, 0.28, 12);
    if (tall) at(s, x, z, ROT).box(CREAM, -0.45, TOP - 1.3, -0.45, 0.45, TOP - 0.5, 0.45); // the squarer cream collar of the photo
  }
}

/** White tile ceiling of the high part with light panels, and the square cream pendants near the high glass (photo; counts guessed). */
function ceiling(s: Parts) {
  for (let u = -2; u < 32; u += 3) for (let v = -4; v < 14; v += 2.4) {
    if (inside(hallAt(u, v), HIGH)) flat(s, 0xffffff, [[[0.6, 0.3], [0.6, -0.3], [-0.6, -0.3], [-0.6, 0.3]].map(([a, b]): P => hallAt(u + a, v + b))], TOP - 0.03, false);
  }
  const [[ax, az], [bx, bz]] = GLASS_NE, l = Math.hypot(bx - ax, bz - az);
  for (const inset of [1.8, 4.4]) for (let k = 0; k < 4; k++) {
    const t = 2.2 + 3.2 * k + (inset > 2 ? 1.6 : 0), x = ax + (bx - ax) * t / l - 0.876 * inset, z = az + (bz - az) * t / l + 0.482 * inset;
    if (!inside([x, z], HIGH)) continue;
    const o = at(s, x, z, ROT);
    o.box(0x8c8a84, -0.01, TOP - 1.6, -0.01, 0.01, TOP, 0.01);
    o.box(LAMP, -0.3, TOP - 2.2, -0.3, 0.3, TOP - 1.6, 0.3);
  }
}

/** A band along a line, from y0 to y1, standing a little inside the high part so it does not fight the plan's wall. */
const band = (s: Parts, color: number, line: P[], y0: number, y1: number, inset = 0) =>
  line.slice(1).forEach(([bx, bz], i) => { const [ax, az] = line[i]; s.wall(color, ax - 0.876 * inset, az + 0.482 * inset, bx - 0.876 * inset, bz + 0.482 * inset, y0, y1); });

/** The sides of the high part (`glass` in the edges below): a cream bulkhead with a maroon stripe, then
 * the high glass on the north-east (photo); a fascia, the glazed fronts of floor 03 and a cream band on the north-west (photo). */
function highWalls(s: Parts, g: Parts) {
  band(s, CREAM, GLASS_NE, LOW, 8.3);
  band(s, MAROON, GLASS_NE, 7.55, 7.75, 0.02);
  glazing(s, g, GLASS_NE, 8.3, TOP, [10.2]);
  band(s, CREAM, FRONT, LOW, 8);
  band(s, MAROON, FRONT, 7.45, 7.6, 0.02);
  glazing(s, g, FRONT, 8, 11.2, [9, 10.1]);
  band(s, CREAM, FRONT, 11.2, TOP);
}

export const foodCourt: Dressing = {
  levels: { [F02]: FLOOR, [F03]: 8 },
  edges: [
    { floors: [F03], line: GALLERY, kind: "rail" },
    { floors: [F03], line: FRONT, kind: "glass" },
    { floors: [F03], line: GLASS_NE, kind: "glass" },
  ],
  spaces: (all) => [...all, hollow(F02, TOP, HIGH, [F03]), hollow(F02, 8, DOME, []), hollow(F02, 8, WELL, [])],
  obstacles: (level, furnished = true) => level === FLOOR ? [...COLUMNS.map(([x, z]) => [[x - 0.3, z - 0.3], [x + 0.3, z - 0.3], [x + 0.3, z + 0.3], [x - 0.3, z + 0.3]] as P[]), ...furnished ? hallObstacles() : [], ...stairObstacles()] : [],
  replaces: (x, z, level) => level === FLOOR && (COLUMNS.some((c) => near(x, z, c, 0.3)) || onStair(x, z)),
  draw(s, g, level, holes, furnished) {
    tiles(s, holes(F02));
    columns(s);
    ceiling(s);
    highWalls(s, g);
    if (furnished) drawTables(s, level === FLOOR);
    drawStair(s, g);
    if (level === FLOOR) flat(s, 0xf3f6ff, [DOME], 7.97, false); // the skylight over the tree
  },
};
