// Upright shapes of the barriers (build.ts): quads in one batch's flat fill, standing on the ground. Pure: osmGround.ts bakes them.
import type { Point } from "../../../../../schema/floorplan";
import type { Batch } from "../../../geometry.ts";
import type { Terrain } from "../terrain.ts";

/** Road or path segment and its half width (m); it opens a barrier it crosses. */
export type Way = [Point, Point, number];
/** An opening of r m each side of at: a gate or entrance mapped on the barrier. */
export interface Gap { at: Point; r: number }
type P3 = [number, number, number];
/** Linear colour as Batch stores it (three.js Color.toArray()). */
export type Rgb = number[];

const SHADE = 0.72; // sides against tops: the fill has no light of its own from the side
export const shade = (c: Rgb, k = SHADE): Rgb => c.map((v) => v * k);
/** World y of the map's surface at p, under the fills. */
export const floor = (g: Terrain, p: Point) => g.y(...p) - 0.8;

export function face(b: Batch, v: P3[], c: Rgb) {
  for (const k of [0, 1, 2, 0, 2, 3]) b.fillPos.push(...v[k]), b.fillCol.push(...c);
}

/** Upright board from p to q, p0..p1 and q0..q1 in world y. */
export const board = (b: Batch, p: Point, q: Point, p0: number, p1: number, q0: number, q1: number, c: Rgb) =>
  face(b, [[p[0], p0, p[1]], [q[0], q0, q[1]], [q[0], q1, q[1]], [p[0], p1, p[1]]], c);

/** Square post of width w at p, from world y y0 to y1. */
export function post(b: Batch, [x, z]: Point, w: number, y0: number, y1: number, c: Rgb) {
  const h = w / 2, r: Point[] = [[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]];
  for (let i = 0; i < 4; i++) board(b, r[i], r[(i + 1) % 4], y0, y1, y0, y1, shade(c, i % 2 ? SHADE : 0.85));
  face(b, r.map(([px, pz]): P3 => [px, y1, pz]), c);
}

/** Square bar of thickness t between two points in space. */
export function bar(b: Batch, [ax, ay, az]: P3, [bx, by, bz]: P3, t: number, c: Rgb) {
  const l = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / l) * t / 2, nz = ((bx - ax) / l) * t / 2, h = t / 2;
  const at = (s: number, v: number): [P3, P3] => [[ax + nx * s, ay + h * v, az + nz * s], [bx + nx * s, by + h * v, bz + nz * s]];
  for (const [p, q, k] of [[[1, -1], [1, 1], SHADE], [[-1, -1], [-1, 1], SHADE], [[1, 1], [-1, 1], 1]] as const) {
    const [p0, p1] = at(p[0], p[1]), [q0, q1] = at(q[0], q[1]);
    face(b, [p0, p1, q1, q0], shade(c, k));
  }
}

/** Where segment a-b meets c-d, as a distance along a-b; null if they do not. */
function meet([ax, az]: Point, [bx, bz]: Point, [cx, cz]: Point, [dx, dz]: Point): number | null {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (!d) return null;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t * Math.hypot(bx - ax, bz - az) : null;
}

/** The stretches [p, q] of a barrier that stand: each segment less where a way crosses it or a gap is mapped, cut to at most step m. */
export function stretches(line: Point[], step: number, ways: Way[], gaps: Gap[] = []): [Point, Point][] {
  return line.slice(1).flatMap((b, i) => {
    const a = line[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!len) return [];
    const u: Point = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], at = (d: number): Point => [a[0] + u[0] * d, a[1] + u[1] * d];
    const cuts = ways.flatMap(([p, q, half]) => { const d = meet(a, b, p, q); return d === null ? [] : [[d - half - 0.3, d + half + 0.3]]; });
    for (const { at: [x, z], r } of gaps) {
      const d = (x - a[0]) * u[0] + (z - a[1]) * u[1], off = Math.abs((x - a[0]) * u[1] - (z - a[1]) * u[0]);
      if (off < 0.5 && d > -r && d < len + r) cuts.push([d - r, d + r]);
    }
    const out: [Point, Point][] = [];
    let from = 0;
    for (const [c0, c1] of [...cuts.sort((p, q) => p[0] - q[0]), [len, len]]) {
      const run = Math.min(c0, len) - from, n = Math.ceil(run / step);
      if (run > 0.05) for (let k = 0; k < n; k++) out.push([at(from + (run * k) / n), at(from + (run * (k + 1)) / n)]);
      from = Math.max(from, c1);
    }
    return out;
  });
}
