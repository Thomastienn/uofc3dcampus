// Taylor Institute spine atrium (132Z), its west lobby (138Z) and what looks into them on floors 02 and FM1.
// Plan (data/TI.json, props.json): the void in floor 02 with the four pods as slab peninsulas, the bridges, the stairs, the amphitheatre 238 over the lobby.
// Photos and drawing (local/refs/ti, FACTS.md): glass rails, the white steel frame on the north side, wood undersides, finishes.
// Heights: real storey 5.4 m is our 4 m, so real heights are scaled by 4 / 5.4; the white ceiling is at 8.9 m (12 m real).
import { inside } from "../../geometry.ts";
import type { Parts } from "../hall/parts.ts";
import { hollow, type Tall } from "../indoor/tallData.ts";
import type { Dressing, Edge, P } from "./dressing.ts";
import { balustrade, flat, glazing } from "./shapes.ts";
import { PODS, TOP, UNDERSIDES, WHITE, floorOutlines, plate, podsAndFurniture, ubox, un, w } from "./taylorPods.ts";
import { AMPHITHEATRE, deckFurniture, seating, stairsAndAmphitheatre } from "./taylorStairs.ts";

const F01 = "TI/F01", F02 = "TI/F02", FM1 = "TI/FM1";
/** PLAN: the hole in floor 02 over the atrium (slab outline of data/TI.json, floor 02); the pods stand as peninsulas into it. */
export const VOID: P[] = [[-81.92, -127.9], [-83.88, -131.18], [-83.83, -131.21], [-83.93, -131.39], [-86.76, -129.7], [-86.65, -129.52], [-86.58, -129.56], [-84.61, -126.27], [-84.68, -126.23], [-84.57, -126.07], [-83.69, -126.59], [-83.46, -126.2], [-89.01, -122.86], [-89.25, -123.25], [-88.37, -123.77], [-88.48, -123.95], [-88.55, -123.91], [-89.45, -125.42], [-89.38, -125.46], [-89.49, -125.64], [-91.65, -124.33], [-91.54, -124.17], [-91.49, -124.2], [-90.57, -122.68], [-90.64, -122.66], [-90.54, -122.48], [-90.32, -122.6], [-90.09, -122.22], [-92.99, -120.47], [-93.22, -120.86], [-92.34, -121.39], [-92.45, -121.56], [-92.52, -121.52], [-94.09, -124.14], [-94.03, -124.18], [-94.13, -124.35], [-96.55, -122.89], [-96.45, -122.73], [-96.38, -122.75], [-94.8, -120.14], [-94.87, -120.1], [-94.77, -119.93], [-94.29, -120.22], [-94.06, -119.82], [-95.27, -119.1], [-100.0, -126.96], [-97.46, -128.49], [-97.22, -128.09], [-98.1, -127.57], [-98.01, -127.39], [-97.94, -127.43], [-97.03, -125.92], [-97.08, -125.87], [-96.99, -125.71], [-94.39, -127.26], [-94.49, -127.44], [-94.55, -127.4], [-95.46, -128.91], [-95.39, -128.95], [-95.5, -129.13], [-96.16, -128.73], [-96.4, -129.12], [-94.88, -130.03], [-94.99, -130.22], [-86.08, -135.57], [-85.97, -135.39], [-85.93, -135.42], [-79.97, -128.31], [-82.4, -126.85], [-82.63, -127.24], [-81.75, -127.76], [-81.85, -127.94]];
/** The west lobby, whose ceiling gives way to the amphitheatre's deck and the open stair 138Y. Inside floor 01's outline: one that crosses it cuts nothing. */
const LOBBY: P[] = ([[-18.7, 8.6], [-4.7, 8.6], [-4.7, 17.1], [-16.5, 17.1], [-16.5, 16.5], [-18.7, 16.5]] as P[]).map(([u, n]) => w(u, n));
/** PLAN: the atrium floor on floor 01, rooms 132Z and 138Z together (u, n), simplified. */
export const FLOOR: P[] = [[-19, 16.6], [-16.8, 16.8], [-16.5, 17.9], [-8.8, 17.9], [-8.7, 18.2], [-4.4, 18.2], [-4.4, 19.1], [-5.2, 19.2], [-5.3, 22.8], [-5.1, 23.1], [-4.4, 23.1], [-4.3, 23.4], [-1.2, 23.4], [-1.2, 20.7], [12, 20.4], [12.1, 23.4], [17.2, 23.5], [17.4, 23.2], [17.3, 21.7], [17.9, 21.6], [17.9, 17.1], [20.5, 16.9], [20.4, 15.6], [18, 15.6], [18, 15.4], [19.2, 15.3], [19.2, 11.6], [19.1, 9.9], [18, 9.8], [18, 9.6], [20.4, 9.6], [20.5, 8.5], [18.2, 8.4], [18.2, 7.4], [19.5, 7.3], [19.4, 4.9], [14, 4.8], [13.8, 4.6], [12.8, 4.7], [12.6, 5], [12.6, 7.6], [11.4, 7.6], [11.4, 6.7], [10.1, 6.6], [9.9, 7.6], [9.7, 6.9], [3.3, 6.9], [3.1, 7.6], [3, 6.7], [1.6, 6.7], [1.6, 7.6], [0.4, 7.6], [0.3, 4.6], [-0.8, 4.6], [-0.9, 4.9], [-1.4, 4.9], [-1.4, 3.3], [-3.4, 3.2], [-3.6, 3.5], [-3.5, 6], [-10.7, 5.9], [-10.9, 8.5], [-18.9, 8.5]];

const inRect = ([u, n]: P, [u0, u1, n0, n1]: number[], m = 0.15) => u > u0 - m && u < u1 + m && n > n0 - m && n < n1 + m;
const mid = ([a, b]: P[]): P => un([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
const isPod = (line: P[]) => PODS.some(({ body, neck }) => inRect(mid(line), body) || inRect(mid(line), neck));
const SEGMENTS = VOID.map((a, i): P[] => [a, VOID[(i + 1) % VOID.length]]);
const northFrame = (line: P[]) => !isPod(line) && mid(line)[1] >= 17;

const EDGES: Edge[] = [
  // PHOTO: glass rails along the bridges and the south and west strip; the pods and the north frame are drawn here ("glass" = the dressing draws it)
  ...SEGMENTS.map((line): Edge => ({ floors: [F02], line, kind: isPod(line) || northFrame(line) ? "glass" : "rail" })),
  { floors: [F02], line: [w(-4.6, 8), w(-4.6, 17.3)], kind: "open" }, // PLAN + brief: the amphitheatre 238 is open to the bridge 238Z
  { floors: [F02], line: [w(-22.84, 7.7), w(-22.84, 17.5)], kind: "glass" }, // PHOTO: its west wall is glass
  { floors: [F02], line: [...AMPHITHEATRE, AMPHITHEATRE[0]], kind: "glass" }, // its rim, drawn in taylorStairs.ts
  { floors: [F01], line: [w(-18.83, 8.6), w(-18.83, 16.6)], kind: "glass" }, // PHOTO: west storefront of the lobby
  // PHOTO: stair 132Y and its plinth are open to the atrium; the plan draws their outline as walls (PLAN: u 0.05..13.64, n 16.22..19.13)
  { floors: [F01], line: [w(0.05, 19.13), w(0.05, 16.22), w(3.4, 16.22), w(3.4, 17.41), w(13.65, 17.41)], kind: "open" },
  { floors: [F01], line: [w(-4.5, 8.42), w(-4.5, 10.15), w(-9.98, 10.15)], kind: "open" }, // PHOTO: same for stair 138Y (PLAN u -9.98..-4.5, n 8.42..10.15)
];

/** The pods on floor 02: their ceiling is cut, so they stay open to the atrium (PHOTO). */
const POD_CUT: Tall = {
  floor: F02, top: 7.2, rings: [], edges: {},
  cut: PODS.map(({ body: [u0, u1, n0, n1] }) => ([[u0 + 0.12, n0 + 0.12], [u1 - 0.12, n0 + 0.12], [u1 - 0.12, n1 - 0.12], [u0 + 0.12, n1 - 0.12]] as P[]).map(([u, n]) => w(u, n))),
};

/** Polished grey concrete with light speckle (PHOTO): a base and small tiles of slightly different greys. GUESS: the tile pattern. */
function floor(s: Parts) {
  const ring = FLOOR.map(([u, n]) => w(u, n)), T = 0.3;
  flat(s, 0x9f9d99, [ring], 0.03, true);
  for (let u = -19; u < 20.5; u += T) for (let n = 3.2; n < 23.5; n += T) {
    const cell: P[] = [[u, n], [u + T, n], [u + T, n + T], [u, n + T]];
    if (!cell.every(([a, b]) => inside(w(a, b), ring))) continue;
    const h = Math.abs(Math.sin(u * 12.9898 + n * 78.233) * 43758.5453) % 1;
    plate(s, h < 0.06 ? 0xa4a29e : h < 0.4 ? 0x9d9b97 : 0x9f9d99, cell, 0.034, true);
  }
}

/** North side above the gallery: white painted steel frame, open to the gallery rail at the bottom, white panels, high windows (PHOTO). */
function north(s: Parts, g: Parts) {
  for (const line of SEGMENTS.filter(northFrame)) {
    const [a, b] = line.map(un), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    s.wall(WHITE, ...line[0], ...line[1], 3.2, 4);
    balustrade(s, g, line, 4);
    s.wall(WHITE, ...line[0], ...line[1], 7.2, 8);
    glazing(s, g, line, 8, TOP, [], 1.7, WHITE);
    const k = Math.max(1, Math.round(len / 3.4)); // posts about every 3.4 m (FACTS 5)
    for (let i = 0; i <= k; i++) {
      const u = a[0] + (b[0] - a[0]) * i / k, n = a[1] + (b[1] - a[1]) * i / k;
      ubox(s, WHITE, u - 0.11, n - 0.15, u + 0.11, n + 0.15, 4, TOP);
    }
  }
}

/** West storefront: clear glass in grey frames (PHOTO) around the main entrance (props.json, from OSM; the photo has it about 1 m farther south). */
function storefront(s: Parts, g: Parts) {
  const west = (n0: number, n1: number, y = 0) => glazing(s, g, [w(-18.83, n0), w(-18.83, n1)], y, 2.58, y ? [] : [2.15], 1.6, 0x7c858a);
  west(8.6, 12.9);
  west(12.9, 14.9, 2.3);
  west(14.9, 16.6);
}

export const taylor: Dressing = {
  levels: { [F01]: 0, [F02]: 4, [FM1]: 2 },
  edges: EDGES,
  openings: { [F02]: [AMPHITHEATRE] },
  ground: { [F02]: seating },
  // the exact void replaces the script's middle part; the forum's space (room 160) stays as it is
  spaces: (all) => [hollow(F01, TOP, VOID, [F02]), { ...hollow(F01, TOP, AMPHITHEATRE, [F02]), cut: [LOBBY] }, POD_CUT,
    ...all.filter((t) => t.floor !== F01 || t.rings[0].some(([, z]) => z > -110))
      .map((t) => ({ ...t, cut: t.cut.filter((r) => !inside([r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length], VOID)) }))],
  obstacles: (level, furnished = true) => level === 0 ? floorOutlines(furnished) : level === 4 ? deckFurniture() : [],
  // the plan's stairs 132Y, its flight on floor 02 and 138Y: their pieces are masked by their own centres; the pods have no doors (PHOTO)
  replaces: (x, z, level) => inRect(un([x, z]), [0, 13.9, 16.2, 19.2]) || inRect(un([x, z]), [-14.9, -4.4, 8.4, 10.2]) ||
    level === 4 && PODS.some(({ neck }) => inRect(un([x, z]), neck, 0.5)),
  lamps: (x, z) => inside([x, z], AMPHITHEATRE) || UNDERSIDES.some((q) => inside(un([x, z]), q)),
  draw(s, g, _, __, furnished) {
    floor(s);
    podsAndFurniture(s, g, furnished);
    stairsAndAmphitheatre(s, g);
    north(s, g);
    storefront(s, g);
  },
};
