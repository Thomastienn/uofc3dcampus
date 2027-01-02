// Taylor Institute: the main stair 132Y, the west stair 138Y and the aerial amphitheatre they lead to (deck and tiers over the west lobby).
// Marks: PLAN = data/TI.json and data/props.json, PHOTO = local/refs/ti pictures (am_ed8b, aerial-amphitheatre 1 and 2), GUESS = made up.
import type { BoxProp } from "../../../../schema/floorplan";
import type { Parts } from "../hall/parts.ts";
import { inside } from "../../geometry.ts";
import { STEP } from "../stairs/ground.ts";
import type { P } from "./dressing.ts";
import { balustrade, block, flat, glazing, round } from "./shapes.ts";
import { BRONZE, MAPLE, TOP, WHITE, WOOD, bar, chair, disc, rod, table, ubox, un, w } from "./taylorPods.ts";

const TEAL = 0x1fa6b8;

/** Main stair 132Y: one straight flight rising east along the north side, two collinear parts and a short landing, dark bronze stringers,
 * blond treads with open risers, glass balustrade (PHOTO). Outline PLAN: u 3.4..13.64, n 17.4..19.1, plinth u 0.05..3.4, n 16.2..19.1. */
function mainStair(s: Parts, g: Parts) {
  const PLINTH = 0.17, RISE = (4 - PLINTH) / 24, y = (k: number) => PLINTH + RISE * k;
  ubox(s, MAPLE, 0.05, 16.2, 3.4, 19.1, 0, PLINTH);
  const parts = [{ u0: 3.4, u1: 8.0, k0: 0 }, { u0: 9.4, u1: 13.64, k0: 12 }];
  for (const { u0, u1, k0 } of parts) {
    const t = (u1 - u0) / 12;
    for (let i = 0; i < 12; i++) ubox(s, MAPLE, u0 + i * t, 17.5, u0 + (i + 1) * t + 0.03, 19.0, y(k0 + i + 1) - 0.05, y(k0 + i + 1));
    for (const n of [17.4, 19.0]) {
      bar(s, BRONZE, u0, u1, n, n + 0.08, y(k0) - 0.2, y(k0 + 12) - 0.2, 0.3);
      balustrade(s, g, [w(u0, n + 0.05), w(u1, n + 0.05)], [y(k0), y(k0 + 12)]);
    }
  }
  ubox(s, MAPLE, 8.0, 17.5, 9.4, 19.0, y(12) - 0.05, y(12)); // landing
  for (const n of [17.4, 19.0]) {
    bar(s, BRONZE, 8.0, 9.4, n, n + 0.08, y(12) - 0.2, y(12) - 0.2, 0.3);
    balustrade(s, g, [w(8.0, n + 0.05), w(9.4, n + 0.05)], y(12));
  }
  for (const n of [17.45, 19.05]) rod(s, 8.7, n, y(12), TOP, 0.03); // hanger rods at the landing
}

/** The same stair as a prop. The plan has no treads, and the guess from its outline climbs west: bake.ts writes MAIN in its place, so the
 *  map, routes and Explore climb one stair. */
export const MAIN_SPACE = "TI/F01/s22";
const EAST = Math.atan2(w(1, 0)[0] - w(0, 0)[0], w(1, 0)[1] - w(0, 0)[1]);
const piece = (u0: number, u1: number, n = 18.25, rot = EAST) => { const [x, z] = w((u0 + u1) / 2, n); return { x, z, rot, w: 1.5, d: Math.abs(u1 - u0) }; };
export const MAIN: BoxProp = { kind: "stair", x: -92.25, z: -132.18, rot: EAST, w: 2.91, d: 13.59,
  runs: [{ ...piece(3.4, 8), n: 12 }, { ...piece(9.4, 13.64), n: 12 }], pads: [{ ...piece(8, 9.4), after: 0 }] };

/** West stair 138Y: straight along the south side of the lobby, rising west to the deck at 2.9 m (PLAN u -9.98..-4.5, n 8.42..10.15). */
function westStair(s: Parts, g: Parts) {
  const N = 17, rise = 2.9 / N, t = 5.48 / N;
  for (let i = 0; i < N; i++) ubox(s, MAPLE, -4.5 - (i + 1) * t - 0.03, 8.55, -4.5 - i * t, 10.05, rise * (i + 1) - 0.05, rise * (i + 1));
  for (const n of [8.42, 10.05]) {
    bar(s, BRONZE, -9.98, -4.5, n, n + 0.1, 2.9 - 0.24, 0, 0.3);
    balustrade(s, g, [w(-4.5, n + 0.05), w(-9.98, n + 0.05)], [0, 2.9]);
  }
}

/** The same stair as a prop, up to where the plan has floor 02: the flight to the deck, then the aisle steps up the first tiers, which
 *  the photos show along their south side. The plan has no treads here either. 16 of 22 steps end at the deck's 2.9 m. */
export const WEST_SPACE = "TI/F01/s23";
const AISLE = [-11.3, -14.8], up = (u0: number, u1: number) => piece(u0, u1, 9.3, EAST - Math.PI);
export const WEST: BoxProp = { kind: "stair", ...up(-4.5, -14.8), w: 1.73,
  runs: [{ ...up(-4.5, -9.98), n: 16 }, { ...up(AISLE[0], AISLE[1]), n: 6 }], pads: [{ ...up(-9.98, AISLE[0]), after: 0 }] };

/** The deck outline (PLAN room 238 above the lobby, less the stair opening), u west of the atrium. */
const DECK_AT = 2.9, UNDER = 2.58; // real 2.8 m scaled; brief: underside no lower than 2.6, deck about 2.9
const DECK: P[] = [[-4.6, 10.25], [-4.6, 17.3], [-22.84, 17.3], [-22.84, 7.9], [-10.2, 7.9], [-10.2, 10.25]];
/** The opening in floor 02 for the stepped seating and stair 138Y; the bridge ends here with a glass rail (PHOTO).
 * More than 0.3 m inside the plan's long walls (n 7.9..8.09 and 17.31), so those stay for the corridors beside it. */
export const AMPHITHEATRE: P[] = [[-4.7, 8.4], [-4.7, 16.98], [-22.6, 16.98], [-22.6, 8.4]].map(([u, n]) => w(u, n));

const TIER = 0.3, TIERS = 10, FIRST = -11.8; // m high and how many, each 1 m deep, from this u west
const SEATS: P[] = [11.4, 12.8, 14.2, 15.6].map((n) => [-6.3, n]), TABLES: P[] = [12.1, 14.9].map((n) => [-5.4, n]);
export const deckFurniture = () => [...SEATS.map(([u, n]) => block(...w(u, n), 0.44, 0.44, 0.542)), ...TABLES.map(([u, n]) => round(...w(u, n), 0.32))];
/** The deck and the tiers as a walker on floor 02 meets them, metres above it. Stair 138Y comes up through the rest. */
export function seating(x: number, z: number, y: number): number | null {
  const [u, n] = un([x, z]);
  if (!inside([x, z], AMPHITHEATRE) || u > -10.2 && n < 10.25) return null;
  const h = DECK_AT - 4 + TIER * Math.min(TIERS, Math.max(0, Math.floor(FIRST - u) + 1));
  return Math.abs(h - y) <= STEP ? h : null;
}

/** Stepped blond tiers rising west (PHOTO, 10 steps of 0.3 m is a guess), wood side walls, glass west wall, teal tub chairs and white tables. */
function amphitheatre(s: Parts, g: Parts) {
  const ring = DECK.map(([u, n]) => w(u, n));
  flat(s, MAPLE, [ring], DECK_AT, true);
  flat(s, WHITE, [ring], UNDER, false);
  ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; s.wall(WOOD, ax, az, bx, bz, UNDER, DECK_AT); });
  for (let k = 0; k < TIERS; k++) ubox(s, MAPLE, -22.6, 8.4, FIRST - k, 16.98, DECK_AT, DECK_AT + TIER * (k + 1));
  const [a0, a1] = AISLE, t = (a0 - a1) / 6, r = (4 - DECK_AT) / 6;
  for (let i = 0; i < 6; i++) ubox(s, MAPLE, a1, 8.55, a0 - i * t, 10.05, DECK_AT, DECK_AT + r * (i + 1)); // the aisle's own steps (PHOTO)
  ubox(s, WOOD, -22.6, 8.15, -10.2, 8.4, DECK_AT, 6.4);
  ubox(s, WOOD, -22.6, 16.98, -4.7, 17.2, DECK_AT, 6.4);
  s.wall(WHITE, ...w(-10.2, 8.4), ...w(-4.6, 8.4), 3.2, 6.4); // south side beyond the wood, over the open stair
  for (const n of [8.4, 16.98]) { // white frame and high windows above the wood, as along the atrium
    s.wall(WHITE, ...w(-22.6, n), ...w(-4.6, n), 6.4, 7.4);
    glazing(s, g, [w(-22.6, n), w(-4.6, n)], 7.4, TOP, [], 1.7, WHITE);
  }
  s.wall(WOOD, ...w(-4.6, 8.05), ...w(-4.6, 17.15), 3.17, 4); // the bridge's west face
  glazing(s, g, [w(-22.84, 7.9), w(-22.84, 17.3)], DECK_AT, TOP, [4.9, 6.9], 1.7);
  balustrade(s, g, [w(-4.55, 10.25), w(-4.55, 17.3)], DECK_AT); // deck edge
  balustrade(s, g, [w(-4.55, 7.9), w(-4.55, 17.3)], 4); // bridge edge on floor 02
  for (const [u, n] of SEATS) chair(s, u, n, DECK_AT, 1, 0, TEAL);
  for (const [u, n] of TABLES) table(s, u, n, DECK_AT, 0.55, 0.32);
  for (let u = -17; u < -6; u += 2.8) for (let n = 10; n < 17; n += 2.4) disc(s, u, n, UNDER - 0.01);
}

export function stairsAndAmphitheatre(s: Parts, g: Parts) {
  mainStair(s, g);
  westStair(s, g);
  amphitheatre(s, g);
}
