// Painted symbols as outlines in metres, x to the right and y the way traffic goes, middle at 0, 0. Pure.
// Sizes off Esri aerials of the campus (9 cm a pixel): lane arrows 3 m, wheelchair on a 1.5 m blue square.
import type { Point } from "../../../../../schema/floorplan";

const bar = (a: Point, b: Point, w: number): Point[] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
};
const poly = (c: Point, r: number, n: number, from = 0, to = 2 * Math.PI): Point[] =>
  Array.from({ length: n }, (_, i) => { const a = from + ((to - from) * i) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
/** An arc r from the middle c, w wide, as n quads. */
const ring = (c: Point, r: number, w: number, n: number, from = 0, to = 2 * Math.PI): Point[][] =>
  Array.from({ length: n }, (_, i) => [i, i + 1].map((k) => from + ((to - from) * k) / n))
    .map(([a, b]) => [[r - w / 2, a], [r + w / 2, a], [r + w / 2, b], [r - w / 2, b]].map(([q, t]): Point => [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t)]));
/** An arrow head at p pointing along the angle a. */
const head = (p: Point, a: number, l = 0.9, w = 0.9): Point[] => {
  const c = Math.cos(a), s = Math.sin(a);
  return [[p[0] + l * c, p[1] + l * s], [p[0] - (w / 2) * s, p[1] + (w / 2) * c], [p[0] + (w / 2) * s, p[1] - (w / 2) * c]];
};
const W = 0.25; // m: an arrow's shaft

const mirror = (rs: Point[][]) => rs.map((r) => r.map(([x, y]): Point => [-x, y]));
const right = [bar([0.35, 0.25], [0.02, -0.1], W), head([0.3, 0.2], Math.PI / 5)];
const slight = [bar([0, 0], [0.35, 0.6], W), head([0.33, 0.56], Math.PI / 3)];
const TURNS: Record<string, Point[][]> = { through: [bar([0, -0.2], [0, 0.65], W), head([0, 0.6], Math.PI / 2)], right, slight_right: slight, left: mirror(right), slight_left: mirror(slight) };

/** A lane arrow for OSM turn values ("left;through"); null when a lane has none. */
export function arrow(turn: string): Point[][] | null {
  const parts = turn.split(";").filter((t) => TURNS[t]);
  return parts.length ? [bar([0, -1.5], [0, 0], W), ...parts.flatMap((t) => TURNS[t])] : null;
}

/** A bicycle seen from the side, 1.6 m across. */
export const bike: Point[][] = [...ring([-0.5, 0], 0.3, 0.09, 9), ...ring([0.5, 0], 0.3, 0.09, 9), bar([-0.5, 0], [-0.22, 0.5], 0.09), bar([-0.5, 0], [0.02, 0.02], 0.09),
  bar([0.02, 0.02], [-0.25, 0.47], 0.09), bar([0.02, 0.02], [0.36, 0.5], 0.09), bar([-0.22, 0.42], [0.36, 0.42], 0.09), bar([0.5, 0], [0.32, 0.62], 0.09),
  bar([-0.38, 0.53], [-0.1, 0.53], 0.09), bar([0.3, 0.62], [0.5, 0.62], 0.09)];
/** Shared lane: the bicycle under two chevrons. */
export const sharrow: Point[][] = [...bike.map((r) => r.map(([x, y]): Point => [x, y - 0.9])),
  ...[0.35, 0.85].flatMap((y) => [bar([-0.5, y], [0.02, y + 0.42], 0.13), bar([-0.02, y + 0.42], [0.5, y], 0.13)])];

/** The wheelchair, 1.2 m, and the square it is on. */
export const wheelchair: Point[][] = [poly([-0.08, 0.52], 0.1, 7), bar([-0.08, 0.38], [-0.05, 0], 0.13), bar([-0.07, 0.2], [0.22, 0.2], 0.09), bar([-0.05, 0], [0.24, 0], 0.12),
  bar([0.2, 0.03], [0.34, -0.4], 0.12), bar([0.31, -0.4], [0.47, -0.36], 0.09), ...ring([-0.05, -0.2], 0.31, 0.1, 9, 0.7 * Math.PI, 1.93 * Math.PI)];
export const square: Point[] = [[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]];

const LETTERS: Record<string, [number, number, number, number][]> = { // strokes on a 2 x 4 grid, y up
  A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.4, 1.4, 1.6, 1.4]], B: [[0, 0, 0, 4], [0, 4, 1.8, 3.6], [1.8, 3.6, 1.8, 2.4], [1.8, 2.3, 0, 2], [1.8, 2, 2, 0.4], [2, 0.4, 0, 0]],
  E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.6, 2], [0, 0, 2, 0]], F: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.6, 2]], G: [[2, 4, 0, 4], [0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 1.8], [2, 1.8, 1.1, 1.8]], I: [[1, 0, 1, 4]], L: [[0, 0, 0, 4], [0, 0, 2, 0]],
  N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], O: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 0], [2, 0, 0, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 2, 2], [2, 2, 0, 2]], R: [[0, 0, 0, 4], [0, 4, 2, 3.7], [2, 3.7, 2, 2.2], [2, 2.2, 0, 2], [0.8, 2, 2, 0]],
  S: [[2, 4, 0, 4], [0, 4, 0, 2.1], [0, 2.1, 2, 1.9], [2, 1.9, 2, 0], [2, 0, 0, 0]], T: [[0, 4, 2, 4], [1, 4, 1, 0]], U: [[0, 4, 0, 0], [0, 0, 2, 0], [2, 0, 2, 4]], Z: [[0, 4, 2, 4], [2, 4, 0, 0], [0, 0, 2, 0]],
};
/** A word h m high, read along x, its middle at 0, 0. */
export function word(text: string, h: number, w = 0.12): Point[][] {
  const k = h / 4, step = 3 * k, x0 = -(text.length * step - k) / 2;
  return [...text].flatMap((c, i) => (LETTERS[c] ?? []).map(([ax, ay, bx, by]) => bar([x0 + i * step + ax * k, (ay - 2) * k], [x0 + i * step + bx * k, (by - 2) * k], w)));
}

/** A symbol on the ground at p, its y along u. */
export const put = (sym: Point[][], p: Point, u: Point, k = 1): Point[][] => sym.map((r) => r.map(([x, y]): Point => [p[0] + k * (y * u[0] - x * u[1]), p[1] + k * (y * u[1] + x * u[0])]));
