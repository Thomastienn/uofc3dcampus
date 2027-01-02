// Paint in the car parks: stall lines where park() (osmGround.ts) puts its stalls, accessible spaces, hatching. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
import type { Row } from "./rows.ts";
import { unit, type Mark, type Tone } from "./stripe.ts";
import { put, square, wheelchair } from "./symbols.ts";

/** A stall of park(): its middle, the unit vector along its row, its row (even: the head end is at +v, shared with the next odd row) and place in it. */
export interface Stall { p: Point; u: Point; row: number; i: number }
const WIDE = 0.13; // m: a stall line

/** The lines between stalls, one for the two stalls that stand head to head. w, d: a stall's width and depth. */
export function stallLines(stalls: Stall[], w: number, d: number): Point[][] {
  const ends = new Map<string, { a: Point; b?: Point; u: Point; v: Point }>(), out: Point[][] = [];
  for (const { p, u, row, i } of stalls) {
    const v: Point = [-u[1], u[0]], odd = row % 2;
    for (const side of [0, 1]) {
      const key = `${row >> 1},${i + side},`, q: Point = [p[0] + (side - 0.5) * w * u[0], p[1] + (side - 0.5) * w * u[1]];
      ends.set(key + odd, { a: [q[0] - v[0] * d / 2, q[1] - v[1] * d / 2], b: [q[0] + v[0] * d / 2, q[1] + v[1] * d / 2], u, v });
    }
  }
  for (const [key, e] of ends) {
    const other = ends.get(key.slice(0, -1) + (key.endsWith("0") ? 1 : 0));
    if (other && key.endsWith("1")) continue; // drawn with the even row's
    const a = e.a, b = other?.b ?? e.b!, n: Point = [e.u[0] * WIDE / 2, e.u[1] * WIDE / 2];
    out.push([[a[0] - n[0], a[1] - n[1]], [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]]]);
  }
  return out;
}

const bar = (a: Point, b: Point, w: number): Point[] => {
  const u = unit(a, b), n: Point = [-u[1] * w / 2, u[0] * w / 2];
  return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
};
const lerp = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** A hatched box: its outline, and bars across it along a compass bearing, `gap` m apart, none through the words in it. */
export function hatch(box: Point[], bearing: number, words: Point[] = [], gap = 0.85): Point[][] {
  const t = (bearing * Math.PI) / 180, u: Point = [Math.sin(t), -Math.cos(t)], off = ([x, z]: Point) => x * -u[1] + z * u[0];
  const sides = box.map((a, i): [Point, Point] => [a, box[(i + 1) % box.length]]), out = sides.map(([a, b]) => bar(a, b, WIDE)), all = box.map(off);
  for (let o = Math.min(...all) + gap / 2; o < Math.max(...all); o += gap) {
    const ends = sides.filter(([a, b]) => off(a) < o !== off(b) < o).map(([a, b]) => lerp(a, b, (o - off(a)) / (off(b) - off(a))));
    if (ends.length === 2 && !words.some((w) => Math.hypot(w[0] - (ends[0][0] + ends[1][0]) / 2, w[1] - (ends[0][1] + ends[1][1]) / 2) < 3)) out.push(bar(ends[0], ends[1], WIDE));
  }
  return out;
}

/** The accessible spaces in an outline: a wheelchair on blue for each, facing along the stalls' long side. n: how many it holds. */
export function accessible(outline: Point[], n: number): { color: Tone; ring: Point[] }[] {
  const u = outline.slice(1).map((b, i) => ({ u: unit(outline[i], b), l: Math.hypot(b[0] - outline[i][0], b[1] - outline[i][1]) })).sort((a, b) => b.l - a.l)[0].u;
  const across: Point = [-u[1], u[0]], on = (k: Point) => outline.map((p) => p[0] * k[0] + p[1] * k[1]), mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
  const s = on(across), w = Math.max(...s) - Math.min(...s), long = mid(on(u));
  // two in a square outline stand side by side across its longer side
  return Array.from({ length: n }, (_, i): Point => { const t = Math.min(...s) + (w * (i + 0.5)) / n; return [u[0] * long + across[0] * t, u[1] * long + across[1] * t]; })
    .flatMap((p) => [{ color: "blue" as Tone, ring: put([square], p, u)[0] }, ...put(wheelchair, p, u).map((ring) => ({ color: "white" as Tone, ring }))]);
}

/** Cars (flat x, z, turn) less those standing in one of the boxes. */
export const clearCars = (cars: number[], boxes: Point[][]) =>
  cars.filter((_, i) => !boxes.some((b) => inside([cars[i - (i % 3)], cars[i - (i % 3) + 1]], b)));
export const marksOn = (on: Mark["on"], color: Tone, rings: Point[][]): Mark[] => rings.map((ring) => ({ ring, color, on }));

/** The stalls of a row read off the aerial (rows.ts), numbered as park()'s are, and how they stand: v along the stall, head the middle of its end. */
export function rowStalls([x0, z0, x1, z1, n, lean = 0, deep = 5.3, both = false, gaps = []]: Row, k: number): (Stall & { side: 1 | -1; v: Point; head: Point })[] {
  const a: Point = [x0, z0], u = unit(a, [x1, z1]), w = Math.hypot(x1 - x0, z1 - z0) / n, q = Math.tan(lean * Math.PI / 180), v: Point = [q * u[0] - u[1], q * u[1] + u[0]];
  return (both ? [1, -1] as const : [1] as const).flatMap((side) => Array.from({ length: n }, (_, i) => i).filter((i) => !gaps.includes(i))
    .map((i) => ({ i, head: [x0 + u[0] * w * (i + 0.5), z0 + u[1] * w * (i + 0.5)] as Point }))
    .map(({ i, head }) => ({ p: [head[0] + v[0] * side * deep / 2, head[1] + v[1] * side * deep / 2] as Point, u, row: 2 * k + (side > 0 ? 1 : 0), i, side, v, head })));
}

/** The lines of a row read off the aerial: one each side of a stall, and along the heads of two rows that meet. */
export function rowLines(row: Row): Point[][] {
  const [x0, z0, x1, z1, n, , deep = 5.3, both] = row, w = Math.hypot(x1 - x0, z1 - z0) / n, ends = new Map<number, Point[]>();
  for (const { head, u, i, v } of rowStalls(row, 0)) for (const s of [0, 1]) {
    const foot = (d: number): Point => [head[0] + (s - 0.5) * w * u[0] + d * v[0], head[1] + (s - 0.5) * w * u[1] + d * v[1]];
    ends.set(i + s, [foot(0), foot(deep), ...(both ? [foot(-deep)] : [])]);
  }
  // two rows that meet: a line for each, as an island may lie between them
  return [...[...ends.values()].flatMap(([a, ...feet]) => feet.map((b) => bar(a, b, WIDE))), ...(both ? [bar([x0, z0], [x1, z1], WIDE)] : [])];
}
