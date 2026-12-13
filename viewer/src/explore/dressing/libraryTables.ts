// Furniture of the TFDL learning commons, drawn in building axes (rot ROT: local x runs east-north-east, across the west glass).
// Shapes and colours: photos kasian_8, ucal_studying_001, fl_7401834298 (see local/refs/tfdl); sizes are guesses.
import type { Parts } from "../hall/parts.ts";
import type { P } from "./dressing.ts";
import { at, block, round } from "./shapes.ts";

/** The building's own axes, from the plan (props.json: doors and stairs of the wing turn by 0.395). */
export const ROT = 0.395;
export type Kind = "rt" | "rt2" | "lt" | "div" | "bar" | "desk" | "sofa" | "y" | "meet" | "shelf" | "long";
/** n: stools per side of a bar table. rot: turn from ROT. */
export type Item = [kind: Kind, x: number, z: number, n?: number, rot?: number];

const WHITE = 0xf1f1ed, STEEL = 0x8d9499, ORANGE = 0xd8742c, BLACK = 0x2c2d2f, GREEN = 0xc3d58a, CREAM = 0xeee6bb, CELL = 0xb9ad80, BEIGE = 0xd9d0b0,
  BRANCH = 0xa5352f, BAR = 0xcf6f2a;
const TOP = 0.74;

/** Obstacle outline of an item (chairs included). */
export function outline([k, x, z, n = 3, r = 0]: Item): P[] {
  const a = ROT + r;
  switch (k) {
    case "rt": return round(x, z, 0.95);
    case "rt2": return round(x, z, 0.75);
    case "lt": return round(x, z, 1.05);
    case "div": return block(x, z, 3.6, 0.4, a);
    case "bar": return block(x, z, 1.5, n * 0.7 + 0.1, a);
    case "desk": return block(x, z, 2.1, 2.3, a);
    case "sofa": return round(x, z, 0.5);
    case "y": return round(x, z, 1.5);
    case "meet": return block(x, z, 3.3, 2.0, a);
    case "shelf": return block(x, z, 4.6, 1.0, a);
    case "long": return block(x, z, 4.0, 2.3, a);
  }
}

/** Moulded chair at world p, back to the outside of a table at c: orange shell on steel legs. */
function chair(s: Parts, p: P, c: P, y: number, shell = ORANGE) {
  const o = at(s, p[0], p[1], Math.atan2(p[0] - c[0], p[1] - c[1]));
  o.box(shell, -0.2, y + 0.44, -0.2, 0.2, y + 0.48, 0.2);
  o.box(shell, -0.2, y + 0.48, 0.16, 0.2, y + 0.86, 0.2);
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [lx, lz] = o.corner(0.17 * i, 0.17 * j);
    s.column(STEEL, lx, lz, y, y + 0.44, 0.015, 3);
  }
}

const ring = (c: P, r: number, a: number): P => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];

/** Pale green armchair with orange legs, back to the outside of c. */
function armchair(s: Parts, p: P, c: P, y: number) {
  const o = at(s, p[0], p[1], Math.atan2(p[0] - c[0], p[1] - c[1]));
  o.box(GREEN, -0.36, y + 0.2, -0.34, 0.36, y + 0.45, 0.34);
  o.box(GREEN, -0.36, y + 0.45, 0.2, 0.36, y + 0.8, 0.34);
  o.box(GREEN, -0.36, y + 0.45, -0.34, -0.28, y + 0.62, 0.2);
  o.box(GREEN, 0.28, y + 0.45, -0.34, 0.36, y + 0.62, 0.2);
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [lx, lz] = o.corner(0.3 * i, 0.28 * j);
    s.column(ORANGE, lx, lz, y, y + 0.2, 0.02, 3);
  }
}

/** Round table: steel pedestal, white top (with the red bare-branch print when `print`), `n` chairs. */
function round4(s: Parts, [x, z]: P, y: number, r: number, h: number, n: number, print: boolean, seat: (p: P, c: P) => void) {
  const o = at(s, x, z, 0);
  o.drum(WHITE, 0, 0, y + h - 0.03, y + h, r, 12);
  s.column(STEEL, x, z, y, y + h - 0.03, 0.04, 6);
  o.drum(STEEL, 0, 0, y, y + 0.02, r * 0.5, 8);
  if (print) for (let k = 0; k < 4; k++) {
    const a = k * 1.9 + x, [bx, bz] = ring([x, z], r * 0.75, a), [tx, tz] = ring([x, z], r * 0.1, a);
    const w = 0.012, dx = (bz - tz) * w / r, dz = -(bx - tx) * w / r;
    s.face(BRANCH, [tx - dx, y + h + 0.003, tz - dz], [tx + dx, y + h + 0.003, tz + dz], [bx + dx, y + h + 0.003, bz + dz], [bx - dx, y + h + 0.003, bz - dz]);
  }
  for (let k = 0; k < n; k++) seat(ring([x, z], r + 0.36, ROT + k * 2 * Math.PI / 4 + Math.PI / 4), [x, z]);
}

/** Cream honeycomb divider 3.6 m long, 2.2 m high: dark cells on both faces, some left solid. */
function divider(s: Parts, x: number, z: number, y: number, rot: number) {
  const o = at(s, x, z, rot), L = 3.6, T = 0.28;
  o.box(CREAM, -L / 2, y, -T / 2, L / 2, y + 2.2, T / 2);
  for (let c = 0; c < 10; c++) for (let r = 0; r < 5; r++) {
    if ((c * 7 + r * 13 + 5) % 10 < 2) continue;
    const cx = -L / 2 + 0.25 + c * 0.35, cy = y + 0.25 + r * 0.39 + (c % 2) * 0.195;
    for (const side of [-1, 1]) o.face(CELL, ...Array.from({ length: 6 }, (_, i): [number, number, number] =>
      [cx + 0.135 * Math.cos(i * Math.PI / 3) * side, cy + 0.15 * Math.sin(i * Math.PI / 3), side * (T / 2 + 0.004)]));
  }
}

/** Desk with a beige screen down its middle and a chair each side. */
function workDesk(o: ReturnType<typeof at>, s: Parts, y: number, x0: number, x1: number, d: number) {
  o.box(WHITE, x0, y + 0.7, -d, x1, y + 0.74, d);
  o.box(BEIGE, x0, y + 0.74, -0.03, x1, y + 1.2, 0.03);
  for (const [u, v] of [[x0 + 0.05, -d + 0.05], [x1 - 0.05, -d + 0.05], [x0 + 0.05, d - 0.05], [x1 - 0.05, d - 0.05]]) {
    const [lx, lz] = o.corner(u, v);
    s.column(STEEL, lx, lz, y, y + 0.7, 0.02, 3);
  }
  for (const side of [-1, 1]) chair(s, o.corner((x0 + x1) / 2, side * (d + 0.3)), o.corner((x0 + x1) / 2, 0), y, BLACK);
}

/** Y cluster: three desk arms 120 degrees apart. */
function yCluster(s: Parts, x: number, z: number, y: number, rot: number) {
  for (let k = 0; k < 3; k++) workDesk(at(s, x, z, rot + k * 2 * Math.PI / 3), s, y, 0.3, 1.7, 0.38);
}

/** One shelf unit, 4.6 m long: cream body and a few rows of coloured spines on both faces. */
function shelf(s: Parts, x: number, z: number, y: number, rot: number) {
  const o = at(s, x, z, rot), palette = [0x3c5a78, 0xb0432f, 0xd2b35a, 0x4a7a5c, 0x8a8f94, 0xe8e2d0];
  o.box(CREAM, -2.3, y, -0.5, 2.3, y + 1.3, 0.5);
  for (const side of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) {
    const u = -2.2 + i * 0.245, v = side * 0.504, c = palette[(i * 5 + r * 3 + (side + 1)) % palette.length];
    o.face(c, [u, y + 0.1 + r * 0.4, v], [u + 0.2, y + 0.1 + r * 0.4, v], [u + 0.2, y + 0.42 + r * 0.4 - (i % 3) * 0.03, v], [u, y + 0.42 + r * 0.4 - (i % 3) * 0.03, v]);
  }
}

/** Draw one item with its floor at height y. */
export function drawItem(s: Parts, [k, x, z, n = 3, r = 0]: Item, y: number) {
  const a = ROT + r, c: P = [x, z], orange = (p: P, q: P) => chair(s, p, q, y), green = (p: P, q: P) => armchair(s, p, q, y);
  const o = at(s, x, z, a);
  switch (k) {
    case "rt": return round4(s, c, y, 0.6, TOP, 4, true, orange);
    case "rt2": return round4(s, c, y, 0.4, TOP, 2, true, orange);
    case "lt": return round4(s, c, y, 0.45, 0.5, 3, false, green);
    case "div": return divider(s, x, z, y, a);
    case "sofa": return armchair(s, c, ring(c, -1, r), y); // rot: the way its back faces, world radians
    case "shelf": return shelf(s, x, z, y, a);
    case "y": return yCluster(s, x, z, y, a);
    case "desk": return workDesk(o, s, y, -1, 1, 0.6);
    case "bar": {
      const len = n * 0.7;
      o.box(BAR, -0.22, y, -len / 2, 0.22, y + 1.05, len / 2);
      for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
        const [sx, sz] = o.corner(side * 0.55, -len / 2 + 0.35 + i * 0.7);
        s.column(BAR, sx, sz, y, y + 0.7, 0.02, 3);
        o.drum(BAR, side * 0.55, -len / 2 + 0.35 + i * 0.7, y + 0.7, y + 0.74, 0.17, 8);
      }
      return;
    }
    case "meet": case "long": {
      const L = k === "meet" ? 3.0 : 3.6, W = k === "meet" ? 1.2 : 1.3, tone = k === "meet" ? BLACK : ORANGE;
      o.box(WHITE, -L / 2, y + 0.7, -W / 2, L / 2, y + 0.74, W / 2);
      for (const [u, v] of [[-L / 2 + 0.1, -W / 2 + 0.1], [L / 2 - 0.1, -W / 2 + 0.1], [-L / 2 + 0.1, W / 2 - 0.1], [L / 2 - 0.1, W / 2 - 0.1]]) {
        const [lx, lz] = o.corner(u, v);
        s.column(STEEL, lx, lz, y, y + 0.7, 0.025, 3);
      }
      const per = k === "meet" ? 4 : 3, seats: [number, number][] = [];
      for (let i = 0; i < per; i++) for (const side of [-1, 1]) seats.push([-L / 2 + (i + 0.5) * L / per, side * (W / 2 + (k === "meet" ? 0.38 : 0.3))]);
      if (k === "meet") seats.push([-L / 2 - 0.4, 0], [L / 2 + 0.4, 0]);
      for (const [u, v] of seats) chair(s, o.corner(u, v), o.corner(Math.max(-L / 2, Math.min(L / 2, u)), 0), y, tone);
    }
  }
}
