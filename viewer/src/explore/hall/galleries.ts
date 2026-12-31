// The galleries round the hall on floors 02 to 04, the east decks on 03 and 04, and the white columns
// (ad_Schulich-Atrium2_.jpg, s1.jpg). Front edges are the void outlines in the floor data; the back walls (south: yellow, from the
// plan and photos), the depth of the north galleries, the window layout and the deck depth east of the face are guesses.
import type { Parts } from "./parts";
import { COLUMN_R, COLUMN_X, COLUMN_Z, COURT_WEST, LEVELS, ROOF, WEST, faceX, ground } from "./plan";

const WHITE = 0xf4f4f1, YELLOW = 0xf3cd2e, WINDOW = 0x2d393e, METAL = 0x8d9499;
const BACK_S = -266.7, BACK_N = -285.5, DECK_EAST = -115.7, END = -118.9;
/** Front edge of the south galleries by level, as [x0, x1, z]: floor 02 is set back over the middle. */
const SOUTH: Record<number, [number, number, number][]> = {
  4: [[WEST, -154.93, -271.11], [-154.93, -125.04, -272.66], [-125.04, END, -271.06]],
  8: [[WEST, END, -271.12]],
  12: [[WEST, END, -271.1]],
};
/** Front edge of the north galleries, floors 03 and 04. */
const NORTH: Record<number, number> = { 8: -281.9, 12: -282.9 };

/** Glass rail with a steel handrail along a line at height y. */
export function rail(s: Parts, g: Parts, ax: number, az: number, bx: number, bz: number, y: number) {
  g.face(0xffffff, [ax, y, az], [bx, y, bz], [bx, y + 1.05, bz], [ax, y + 1.05, az]);
  s.face(METAL, [ax, y + 1.05, az], [bx, y + 1.05, bz], [bx, y + 1.1, bz], [ax, y + 1.1, az]);
}

/** A back wall with a band of dark windows between the columns. */
function back(s: Parts, color: number, z: number, y: number, top: number, x0: number, x1: number, door: boolean) {
  s.wall(color, x0, z, x1, z, y, top);
  for (const cx of COLUMN_X) {
    if (cx - 0.1 < x0 || cx + 3.3 > x1) continue;
    s.box(WINDOW, cx + 0.9, y + 1.1, z - 0.04, cx + 3.2, y + 2.4, z + 0.04);
    if (door) s.box(WINDOW, cx + 3.4, y, z - 0.04, cx + 4.5, y + 2.2, z + 0.04);
  }
}

/** `under`: floor 01 below the south gallery, and `own`: the floors and back walls of floors 02 to 04, for as long as those are not drawn themselves. */
export function galleries(s: Parts, g: Parts, under: Parts, own: Parts[]) {
  const at = (y: number) => own[y / 4 - 1];
  under.floor(0xc6c7c3, COURT_WEST, -271.2, END, BACK_S, 0); // corridor 121Z
  under.wall(YELLOW, WEST, BACK_S, END, BACK_S, 0, 3.5);
  // South galleries 221Z, 321Z and 421Z: deep white slab edge, glass rail, yellow wall, light ceiling.
  for (const y of LEVELS.slice(1)) {
    const top = y === 12 ? ROOF : y + 3.5;
    for (const [x0, x1, z] of SOUTH[y]) {
      s.box(WHITE, x0, y - 1, z, x1, y - 0.5, z + 0.4);
      at(y).box(WHITE, x0, y - 0.5, z, x1, y - 0.02, BACK_S);
      rail(s, g, x0, z + 0.05, x1, z + 0.05, y);
    }
    for (const [i, [, x1, z]] of SOUTH[y].entries()) if (i + 1 < SOUTH[y].length) rail(s, g, x1, z + 0.05, x1, SOUTH[y][i + 1][2] + 0.05, y);
    back(at(y), YELLOW, BACK_S, y, top, WEST, END, true);
    if (y === 12) at(y).floor(0xf7f7f5, WEST, -271.2, END, BACK_S, ROOF);
  }
  // North galleries 333Z and 433Z sit on the stone wall: white wall behind, dark-framed windows.
  for (const y of [8, 12]) {
    const z = NORTH[y], a = faceX(z);
    s.box(WHITE, WEST, y - 0.6, z - 0.4, a, y - 0.1, z);
    rail(s, g, WEST, z - 0.05, a, z - 0.05, y);
    at(y).box(WHITE, WEST, y - 0.6, BACK_N, a, y - 0.02, z - 0.4);
    back(at(y), WHITE, BACK_N, y, y === 12 ? ROOF : y + 3.5, WEST, a, false);
    if (y === 12) at(y).floor(0xf7f7f5, WEST, BACK_N, a, -283.2, ROOF);
  }
  // East decks 03 and 04 are set back from the face of floors 01 and 02: white slabs, glass rails, a window wall behind.
  for (const y of [8, 12]) {
    const zn = NORTH[y], zs = SOUTH[y][0][2], a = faceX(zn), b = faceX(zs);
    at(y).face(0xd0d1cc, [a, y - 0.02, zn], [DECK_EAST, y - 0.02, zn], [DECK_EAST, y - 0.02, zs], [b, y - 0.02, zs]);
    at(y).face(WHITE, [a, y - 0.6, zn], [b, y - 0.6, zs], [DECK_EAST, y - 0.6, zs], [DECK_EAST, y - 0.6, zn]);
    s.face(WHITE, [a, y - 0.6, zn], [b, y - 0.6, zs], [b, y - 0.02, zs], [a, y - 0.02, zn]);
    rail(s, g, a, zn, b, zs, y);
    g.face(0xffffff, [DECK_EAST, y, zn], [DECK_EAST, y, zs], [DECK_EAST, y + 3.4, zs], [DECK_EAST, y + 3.4, zn]);
    for (let z = zn; z <= zs + 0.01; z += 1.5) s.box(WHITE, DECK_EAST - 0.05, y, z - 0.04, DECK_EAST, y + 3.4, z + 0.04);
  }
  // Round white columns, 6.42 m apart, from the lowest floor to the ceiling ring; the north ones start on the north galleries.
  for (const x of COLUMN_X) {
    s.column(WHITE, x, COLUMN_Z, ground(x), ROOF, COLUMN_R);
    if (x < faceX(NORTH[8]) - 0.5) s.column(WHITE, x, NORTH[8] - 0.7, 8, ROOF, COLUMN_R);
  }
}
