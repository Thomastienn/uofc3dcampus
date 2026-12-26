// A tree's wood as points joined to their parents, each with its thickness, and the places of the cards on its twigs. No drawing here.
import type { Crown } from "./crown.ts";

export type V3 = [number, number, number];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** v turned by a about the unit axis u. */
export const turn = (v: V3, u: V3, a: number): V3 => add(add([v[0] * Math.cos(a), v[1] * Math.cos(a), v[2] * Math.cos(a)], cross(u, v), Math.sin(a)), u, dot(u, v) * (1 - Math.cos(a)));

/** A card: from its foot at p along `along` (unit) for `long` m, `wide` m across along `side`. fruit: a cluster of berries. */
export interface Card { p: V3; along: V3; side: V3; long: number; wide: number; fruit?: boolean }

export class Skeleton {
  p: V3[] = []; from: number[] = []; r: number[] = []; cards: Card[] = [];
  /** Middles of the clumps a crown's leaves gather in. */
  clumps: V3[] = [];
  /** A point joined to point `from` (-1: the root); its number. */
  grow(p: V3, from: number, r = 0) {
    this.p.push(p), this.from.push(from), this.r.push(r);
    return this.p.length - 1;
  }
  /** From point `from` along `points`, thinning from r0 to r1; the last one's number. */
  run(from: number, points: V3[], r0: number, r1: number) {
    points.forEach((p, i) => (from = this.grow(p, from, r0 + ((r1 - r0) * (i + 1)) / points.length)));
    return from;
  }
  dir(i: number): V3 {
    const f = this.from[i];
    return f < 0 ? [0, 1, 0] : unit(add(this.p[i], this.p[f], -1));
  }
}

/** The trunk's own points from the ground up to `top`, leaning and winding a little. */
export function trunk(c: Crown, top: number, step: number, r: () => number, wind = 0.05, lean: V3 = [0, 0, 0]): V3[] {
  const n = Math.max(2, Math.ceil(top / step)), a = r() * 6.283, b = r() * 6.283;
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = i ? (i / n) * top : -0.3, // its foot is in the ground, on a slope too
      w = wind * Math.min(1, y / 2) * (0.6 + c.top * 0.05);
    return [w * Math.sin(y * 0.9 + a) + lean[0] * y, y, w * Math.sin(y * 0.7 + b) + lean[2] * y];
  });
}
/** Dead stubs on a trunk whose points are the skeleton's first n. */
export function stubs(s: Skeleton, n: number, count: number, y0: number, y1: number, long: number, r: () => number) {
  for (let k = 0; k < count; k++) {
    const y = y0 + ((k + r() * 0.7) / count) * (y1 - y0), i = Math.max(1, s.p.findIndex((p, j) => j < n && p[1] >= y)), a = k * 2.4 + r();
    let d: V3 = unit([Math.cos(a), 0.15 + 0.5 * r(), Math.sin(a)]), p = s.p[i], from = i;
    const m = 5, L = long * (0.4 + 0.8 * r()), R = Math.min(0.3 * s.r[i], 0.03 * L + 0.012);
    for (let q = 1; q <= m; q++) {
      p = add(p, d, L / m);
      from = s.grow(p, from, R * (1 - 0.75 * (q / m)));
      d = unit(add(d, [r() - 0.5, r() - 0.3, r() - 0.5], 0.35));
    }
  }
}
