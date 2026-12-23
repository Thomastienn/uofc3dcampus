// Paint in the car parks: stall lines where park() (osmGround.ts) puts its stalls, accessible spaces, hatching. Pure.
import type { Point } from "../../../../../schema/floorplan";
import { inside } from "../../../geometry.ts";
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

/** A hatched box: its outline and slanted bars `gap` m apart. Corners in order, the first side the one the bars run along. */
export function hatch([a, b, c, d]: Point[], gap = 1.1, slant = 0.8): Point[][] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / gap)), out = [bar(a, b, WIDE), bar(d, c, WIDE), bar(a, d, WIDE), bar(b, c, WIDE)];
  for (let i = 1; i < n; i++) out.push(bar(lerp(a, b, i / n), lerp(d, c, Math.min(1, i / n + slant / len)), WIDE));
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
