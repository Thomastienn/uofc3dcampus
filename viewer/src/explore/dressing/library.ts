// TFDL's learning commons: room 151, two storeys high behind glass, 150 under the gallery, and gallery 260 over it.
// Plan: the outlines. Photos (kasian_4, ucal_studying_001, see docs/explore.md): the glass and the open gallery edge.
import { inside } from "../../geometry.ts";
import type { Parts } from "../hall/parts.ts";
import { hollow } from "../indoor/tallData.ts";
import type { Dressing, P } from "./dressing.ts";
import { COLUMNS, F01_ITEMS, F02_ITEMS, ROOM_150, ROOM_151, UNDER_GALLERY } from "./libraryLayout.ts";
import { drawItem, outline, ROT } from "./libraryTables.ts";
import { at, block, flat, glazing, round } from "./shapes.ts";

const F01 = "TFDL/F01", F02 = "TFDL/F02";
const TOP = 8;
/** Outer wall: the north-west face, the west corner, the west face, the slanted south glass and the west side of the entrance. */
export const GLASS: P[] = [[-5.6, 2.8], [-45.8, 25.72], [-36.45, 48.06], [-8.28, 54.22], [-4.56, 63.14]];
/** The gallery's open edge, from the north-west glass to the grand stair 151Y. */
const GALLERY: P[] = [[-37.72, 21.24], [-37.39, 21.82], [-26.12, 48.8], [-15.62, 51.09]];
/** The hole in floor 02: the strip along the west and south glass and the entrance hall, one open space. */
export const VOID: P[] = [...GALLERY, [-15.57, 51.19], [-3.18, 53.9], [-2.62, 51.36], [-1.07, 51.69], [2.71, 60.78], [-1.66, 62.61], [-1.88, 62.08],
  [-4.4, 63.14], [-8.23, 54.13], [-36.35, 47.99], [-45.64, 25.78]];
/** Beside the stair and the entrance hall, floor 02 is open too (corridor 266Z and stair 251Y in the plan). */
const LANDING: P[] = [[-15.62, 51.09], [-15.57, 51.19], [-3.18, 53.9], [-2.62, 51.36], [-1.07, 51.69], [2.71, 60.78]];

const WHITE = 0xf2f2ee, CHARCOAL = 0x4a4d52, GREEN_GREY = 0x8b968c, RED = 0xbf6552, WOOD = 0xc4783a, WOOD_TOP = 0xe4c9a2;
/** The main entrance in the glass (props.json entrances of TFDL/F01) and its opening. */
export const ENTRANCE: P = [-6.1, 59.17], DOOR_GAP = 2.4;
/** Café 151C: the plan's south wall, from its west to its east end. The counter stands 1.25 m south of it, parallel. */
const CAFE_WALL: [P, P] = [[-26.85, 46.06], [-20.71, 47.43]];
const caf = (() => {
  const [[ax, az], [bx, bz]] = CAFE_WALL, l = Math.hypot(bx - ax, bz - az), d: P = [(bx - ax) / l, (bz - az) / l], n: P = [-d[1], d[0]];
  return { l, d, n, mid: [(ax + bx) / 2 + n[0] * 1.25, (az + bz) / 2 + n[1] * 1.25] as P, rot: Math.atan2(-d[1], d[0]) };
})();
export const CAFE_COUNTER = block(caf.mid[0], caf.mid[1], 5.2, 0.8, caf.rot);

const U: P = [Math.cos(ROT), -Math.sin(ROT)], V: P = [Math.sin(ROT), Math.cos(ROT)], O: P = [-25, 30];
const spot = (i: number, j: number, step: number): P => [O[0] + (i * U[0] + j * V[0]) * step, O[1] + (i * U[1] + j * V[1]) * step];
const under = (p: P) => UNDER_GALLERY.some((r) => inside(p, r));

/** Cheap carpet pattern: short darker and lighter dashes along the building axes, only where the whole dash is on the carpet. */
function carpetTiles(s: Parts, ring: P[], y: number) {
  for (let i = -30; i < 30; i++) for (let j = -30; j < 30; j++) for (let k = 0; k < 2; k++) {
    const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + k * 37.7) * 43758.5453) % 1, c = spot(i + h, j + ((h * 7) % 1), 1.1);
    const o = at(s, c[0], c[1], ROT + (h > 0.5 ? Math.PI / 2 : 0));
    if (![[-.3, -.04], [.3, -.04], [.3, .04], [-.3, .04]].every(([u, v]) => inside(o.corner(u, v), ring))) continue;
    const tone = k ? 0x7c887e : 0x9fa99f;
    o.face(tone, [-.3, y, -.04], [-.3, y, .04], [.3, y, .04], [.3, y, -.04]);
  }
}

/** Ceiling under the gallery: tile seams every 1.2 m and linear pendants (kasian_8), drawn just under the plan's ceiling at 3.2 m. */
function ceiling(s: Parts) {
  const seam = (a: P, b: P) => {
    if (![a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P].every(under)) return;
    const o = at(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    o.face(0xc2c6c7, [-l, 3.17, -0.012], [l, 3.17, -0.012], [l, 3.17, 0.012], [-l, 3.17, 0.012]);
  };
  for (let i = -25; i < 25; i++) for (let j = -25; j < 25; j++) {
    seam(spot(i, j, 1.2), spot(i + 1, j, 1.2));
    seam(spot(i, j, 1.2), spot(i, j + 1, 1.2));
  }
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const c = spot(i * 2.4, j * 3, 1), a = spot(i * 2.4 - 1.1, j * 3, 1), b = spot(i * 2.4 + 1.1, j * 3, 1);
    if (!under(c) || !under(a) || !under(b)) continue;
    const o = at(s, c[0], c[1], ROT);
    o.box(0xfdfdf2, -1.1, 2.8, -0.05, 1.1, 2.86, 0.05);
    for (const u of [-0.8, 0.8]) { const [wx, wz] = o.corner(u, 0); s.column(0x8a8f92, wx, wz, 2.86, 3.2, 0.006, 3); }
  }
}

/** Café 151C: terracotta tile wall on the plan's south wall, wooden counter with a lighter top, back shelf (kasian_7). */
function cafe(s: Parts) {
  const [[ax, az], [bx, bz]] = CAFE_WALL, [nx, nz] = caf.n, e = 0.04;
  s.face(RED, [ax + nx * e, 0, az + nz * e], [bx + nx * e, 0, bz + nz * e], [bx + nx * e, 2.8, bz + nz * e], [ax + nx * e, 2.8, az + nz * e]);
  const o = at(s, caf.mid[0], caf.mid[1], caf.rot);
  o.box(WOOD, -2.6, 0, -0.35, 2.6, 1.0, 0.35);
  o.box(WOOD_TOP, -2.65, 1.0, -0.4, 2.65, 1.04, 0.4);
  const back = at(s, caf.mid[0] - nx * 0.75, caf.mid[1] - nz * 0.75, caf.rot);
  back.box(0x5a4636, -2.4, 0, -0.25, 2.4, 0.95, 0.25);
}

/** The glass wall as in glazing(), but with the entrance opening: head of glass over a doorway. */
function glassWall(s: Parts, g: Parts) {
  const [[ax, az], [bx, bz]] = [GLASS[GLASS.length - 2], GLASS[GLASS.length - 1]], l = Math.hypot(bx - ax, bz - az), d: P = [(bx - ax) / l, (bz - az) / l];
  const t = (ENTRANCE[0] - ax) * d[0] + (ENTRANCE[1] - az) * d[1], at0: P = [ax + d[0] * (t - DOOR_GAP / 2), az + d[1] * (t - DOOR_GAP / 2)], at1: P = [ax + d[0] * (t + DOOR_GAP / 2), az + d[1] * (t + DOOR_GAP / 2)];
  glazing(s, g, [...GLASS.slice(0, -1), at0], 0, TOP, [2, 4, 6]);
  glazing(s, g, [at1, [bx, bz]], 0, TOP, [2, 4, 6]);
  glazing(s, g, [at0, at1], 2.6, TOP, [4, 6]);
}

/** Column: white, rounded square (ten-sided). */
const column = (s: Parts, x: number, z: number, y0: number, y1: number, r: number) => s.column(WHITE, x, z, y0, y1, r, 10);

export const library: Dressing = {
  levels: { [F01]: 0, [F02]: 4 },
  edges: [
    { floors: [F01, F02], line: GLASS, kind: "glass" },
    { floors: [F02], line: GALLERY, kind: "rail" },
    { floors: [F02], line: LANDING, kind: "rail" },
  ],
  // the plan's hole in floor 02 as a whole: the script's two spaces leave out the narrow strip that joins them
  spaces: (all) => [hollow(F01, TOP, VOID, [F02]), ...all.filter((s) => s.floor !== F01 || s.rings[0].some(([, z]) => z > 70))],
  obstacles: (level, furnished = true) => [
    ...(!furnished ? [] : level ? F02_ITEMS : F01_ITEMS).map(outline),
    ...COLUMNS.filter((c) => !level || c.kind === "edge" || c.f02).map((c) => round(c.x, c.z, c.r + 0.1)),
    ...(level || !furnished ? [] : [CAFE_COUNTER]),
  ],
  replaces: (x, z) => COLUMNS.some((c) => Math.hypot(c.x - x, c.z - z) < 0.6),
  lamps: (x, z, level) => !level && under([x, z]),
  draw(s, g, level, _, furnished) {
    glassWall(s, g);
    flat(s, CHARCOAL, [ROOM_151], 0.025);
    for (const c of COLUMNS) {
      if (c.kind === "edge") column(s, c.x, c.z, 0, TOP, c.r);
      else if (!level) column(s, c.x, c.z, 0, 3.2, c.r);
      else if (c.f02) column(s, c.x, c.z, level, level + 3.2, c.r);
    }
    if (level) {
      if (!furnished) return;
      for (const it of F01_ITEMS) if (inside([it[1], it[2]], VOID)) drawItem(s, it, 0);
      for (const it of F02_ITEMS) drawItem(s, it, level);
      return;
    }
    flat(s, GREEN_GREY, [ROOM_150], 0.025);
    carpetTiles(s, ROOM_150, 0.03);
    if (furnished) {
      for (const it of F01_ITEMS) drawItem(s, it, 0);
      cafe(s);
    }
    ceiling(s);
  },
};
