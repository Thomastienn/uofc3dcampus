// Segments, polylines and oriented boxes on a floor's world points, and a box as a prop. Pure.
import type { BoxProp, Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";

export const SAME = 0.15; // m, lines (and pillars) closer than this are one: the plans draw many tread lines twice

export type Seg = [Point, Point];
/** Oriented box: centre, local +z = unit (ux, uz), w across it, d along it. */
export interface Box { x: number; z: number; ux: number; uz: number; w: number; d: number }

export const r2 = (v: number) => Math.round(v * 100) / 100;
export const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
/** Angle between two line directions, 0..pi/2. */
export const angDiff = (a: number, b: number) => Math.abs(((((a - b) % Math.PI) + 1.5 * Math.PI) % Math.PI) - Math.PI / 2);
export const mid = ([a, b]: Seg): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/** Box around pts with local +z along unit (ux, uz); local x is (uz, -ux). */
export function box(pts: Point[], ux: number, uz: number): Box {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x, z] of pts) {
    const u = x * ux + z * uz, v = x * uz - z * ux;
    (u0 = Math.min(u0, u)), (u1 = Math.max(u1, u)), (v0 = Math.min(v0, v)), (v1 = Math.max(v1, v));
  }
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { x: u * ux + v * uz, z: u * uz - v * ux, ux, uz, w: v1 - v0, d: u1 - u0 };
}

/** b shrunk about its centre until its corners (less a 0.1 m wall margin) are inside poly.
 * The largest of one or both sides shortened by up to half. */
export function inscribed(b: Box, poly: Point[]): Box {
  const fits = (w: number, d: number) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([sx, sz]) => {
    const hx = sx * (w / 2 - 0.1), hz = sz * (d / 2 - 0.1);
    return inside([b.x + hx * b.uz + hz * b.ux, b.z - hx * b.ux + hz * b.uz], poly);
  });
  const ks = Array.from({ length: 11 }, (_, i) => 1 - 0.05 * i);
  const sizes = ks.flatMap((k) => [[b.w, b.d * k], [b.w * k, b.d], [b.w * k, b.d * k]]).sort((p, q) => q[0] * q[1] - p[0] * p[1]);
  const [w, d] = sizes.find(([w, d]) => fits(w, d)) ?? [b.w, b.d]; // none: centre outside, an L-shaped or spiral stair
  return { ...b, w, d };
}

/** Smallest-area box aligned with one of the outline's edges. */
export function obb(pts: Point[]): Box {
  let best = box(pts, 0, 1);
  pts.forEach(([x, z], i) => {
    const [x2, z2] = pts[(i + 1) % pts.length], l = Math.hypot(x2 - x, z2 - z);
    if (l < 1e-6) return;
    const b = box(pts, (x2 - x) / l, (z2 - z) / l);
    if (b.w * b.d < best.w * best.d - 1e-9) best = b;
  });
  return best;
}

export const prop = (kind: BoxProp["kind"], b: Box, extra: Partial<BoxProp> = {}): BoxProp =>
  ({ kind, x: r2(b.x), z: r2(b.z), rot: Math.round(Math.atan2(b.ux, b.uz) * 1000) / 1000, w: r2(b.w), d: r2(b.d), ...extra });

/** Distance from p to polyline l. */
export function dist(p: Point, l: Point[]) {
  let d = Infinity;
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez;
    const k = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / l2)) : 0;
    d = Math.min(d, Math.hypot(p[0] - a[0] - k * ex, p[1] - a[1] - k * ez));
  }
  return d;
}
