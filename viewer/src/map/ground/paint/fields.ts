// Lines of the sports fields and courts: soccer, tennis, half a basketball court. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { heading } from "../roads.ts";
import { arcs, strip } from "./stripe.ts";
import { put } from "./symbols.ts";

const WIDE = 0.1; // m: a line
const line = (pts: Point[]) => strip(pts, [0, arcs(pts).at(-1)!], WIDE);
const box = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
/** An arc of radius r round c from angle a to b (radians), as n straight parts. */
const arc = (c: Point, r: number, a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i): Point => { const t = a + ((b - a) * i) / n; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });

/** A soccer field long m along y. area: the width of its penalty areas; circle: the halfway circle and the arcs at the penalty areas. */
export function soccer(mid: Point, bearing: number, long: number, wide: number, area: number, circle: boolean): Point[][] {
  const w = wide / 2, l = long / 2, half = Math.acos(5.5 / 9.15);
  const lines = [box(-w, -l, w, l), [[-w, 0], [w, 0]] as Point[], ...[1, -1].flatMap((s) => [box(-area / 2, s * l, area / 2, s * (l - 16.5)), box(-9.16, s * l, 9.16, s * (l - 5.5)),
    ...(circle ? [arc([0, s * (l - 11)], 9.15, -s * (Math.PI / 2 + half), -s * (Math.PI / 2 - half), 6)] : [])]), ...(circle ? [arc([0, 0], 9.15, 0, 2 * Math.PI, 24)] : [])];
  return put(lines.flatMap(line), mid, heading(bearing));
}

/** Hawkings Field as the City aerial of Sep 2026 shows it, world metres: the field hockey pitch and the strip for goal practice east of it. */
export function hockey(): Point[][] {
  const [n, s, w, e] = [60.2, 115.2, -752.3, -661.2], [z, a, b] = [87.7, -654.2, -634.2], turn = Math.PI / 2;
  /** The shooting circle before a goal at p which looks along angle t: two quarters round its posts and the line between them. */
  const ring = (p: Point, t: number, r: number): Point[] => [-1, 1].flatMap((k) => arc([p[0] - 1.83 * k * Math.sin(t), p[1] + 1.83 * k * Math.cos(t)], r, t + (k < 0 ? -turn : 0), t + (k < 0 ? 0 : turn), 6));
  return [box(w, n, e, s), ...[-729.4, -706.7, -684.1].map((x): Point[] => [[x, n], [x, s]]), ring([w, z], 0, 14.63), ring([e, z], 2 * turn, 14.63),
    box(a, n, b, s), ring([a, z], 0, 14.63), ring([(a + b) / 2, n], turn, 8.1), ring([(a + b) / 2, s], -turn, 8.1)].flatMap(line);
}

/** A doubles court, the net along z. */
export const tennis = (mid: Point): Point[][] =>
  put([box(-11.89, -5.49, 11.89, 5.49), ...[-4.12, 4.12].map((y): Point[] => [[-11.89, y], [11.89, y]]), ...[-6.4, 6.4].map((x): Point[] => [[x, -4.12], [x, 4.12]]), [[-6.4, 0], [6.4, 0]] as Point[]].flatMap(line), mid, [0, -1]);

/** Half a basketball court from its baseline: the key, its half circle and the three-point line. */
export const hoop = (base: Point, bearing: number): Point[][] =>
  put([[[-3, 0], [-1.8, 5.8], [1.8, 5.8], [3, 0]] as Point[], arc([0, 5.8], 1.8, 0, Math.PI, 8), [[-6.2, 0], ...arc([0, 0.6], 6.25, 0, Math.PI, 14).reverse(), [6.2, 0]] as Point[]].flatMap(line), base, heading(bearing));

/** A box as cells of 2 m at most: a big one would dip under the folds of the ground. */
const cells = (x0: number, y0: number, x1: number, y1: number): Point[][] => {
  const nx = Math.ceil(Math.abs(x1 - x0) / 2), ny = Math.ceil(Math.abs(y1 - y0) / 2), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
  return Array.from({ length: nx * ny }, (_, i) => box(x0 + (i % nx) * dx, y0 + Math.floor(i / nx) * dy, x0 + ((i % nx) + 1) * dx, y0 + (Math.floor(i / nx) + 1) * dy));
};
/** A pickleball court, blue, the net across its middle: the lines, each side's kitchen and the line between its two boxes. */
export const pickleball = (mid: Point, u: Point): { color: "court" | "white"; rings: Point[][] }[] => [
  // the blue leaves the lines open: two coats at one height would fight
  { color: "court", rings: put([...cells(-3, -2.08, 3, 2.08), ...[-1, 1].flatMap((s) => [-1, 1].flatMap((k) => cells(k * 0.05, s * 2.18, k * 3, s * 6.65)))].map((r) => r.slice(0, 4)), mid, u) },
  { color: "white", rings: put([box(-3.05, -6.7, 3.05, 6.7), ...[-1, 1].flatMap((s): Point[][] => [[[-3.05, s * 2.13], [3.05, s * 2.13]], [[0, s * 2.13], [0, s * 6.7]]])].flatMap(line), mid, u) },
];
