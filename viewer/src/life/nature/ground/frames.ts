// Which way each path runs, so its joints cross it and follow its edges (paving.ts): a plan grid of the nearest path piece per metre,
// and under it, in the same whole-number picture, that piece's own axes. Pure.
import { segDist } from "../../../map/ground/placing.ts";

/** m from one joint to the next, about: a path is cut into whole slabs. */
export const SLAB = 1.5;
/** Numbers per piece: the gradient of u (slabs along the path) in x and z, u at the origin, slabs across per slab along, v (slabs
 *  off the middle) at the origin, and half the slabs across. */
export const FIELDS = 6;
/** m beyond a path's edge that its cells reach, so every spot on it has one among the four round it. */
const RIM = 1.5;

/** data: w x h cells, 1 + the piece nearest there or 0, then rows of the pieces' numbers as float bits. */
export type Frames = { x0: number; z0: number; w: number; h: number; rows: number; data: Uint32Array };

export function frames(paths: { w: number; pts: number[] }[]): Frames | undefined {
  const pieces: { a: [number, number]; b: [number, number]; half: number }[] = [], nums: number[] = [];
  for (const { w, pts } of paths) {
    let len = 0;
    for (let i = 2; i + 1 < pts.length; i += 2) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    if (!len) continue;
    const per = Math.max(1, Math.round(len / SLAB)) / len, across = Math.max(1, Math.round(w / SLAB)) / w; // slabs a metre
    let u = 0;
    for (let i = 2; i + 1 < pts.length; i += 2) {
      const [ax, az, bx, bz] = pts.slice(i - 2, i + 2), l = Math.hypot(bx - ax, bz - az);
      if (!l) continue;
      const gx = ((bx - ax) / l) * per, gz = ((bz - az) / l) * per, k = across / per;
      pieces.push({ a: [ax, az], b: [bx, bz], half: w / 2 });
      nums.push(gx, gz, u - gx * ax - gz * az, k, -k * (gx * az - gz * ax), (across * w) / 2);
      u += l * per;
    }
  }
  if (!pieces.length) return undefined;
  const xs = pieces.flatMap((s) => [s.a[0], s.b[0]]), zs = pieces.flatMap((s) => [s.a[1], s.b[1]]);
  const least = (a: number[]) => a.reduce((m, v) => Math.min(m, v)), most = (a: number[]) => a.reduce((m, v) => Math.max(m, v));
  const pad = 2 + RIM + most(pieces.map((s) => s.half)), x0 = Math.floor(least(xs) - pad), z0 = Math.floor(least(zs) - pad);
  const w = Math.ceil(most(xs) + pad) - x0, h = Math.ceil(most(zs) + pad) - z0, rows = Math.ceil(nums.length / w);
  const data = new Uint32Array(w * (h + rows)), near = new Float32Array(w * h).fill(Infinity);
  new Float32Array(data.buffer, 4 * w * h).set(nums);
  pieces.forEach(({ a, b, half }, n) => {
    const reach = half + RIM;
    for (let j = Math.floor(Math.min(a[1], b[1]) - reach - z0); j <= Math.max(a[1], b[1]) + reach - z0; j++)
      for (let i = Math.floor(Math.min(a[0], b[0]) - reach - x0); i <= Math.max(a[0], b[0]) + reach - x0; i++) {
        const d = segDist([x0 + i + 0.5, z0 + j + 0.5], [a, b, 0]), c = j * w + i;
        if (d >= reach) continue;
        const s = d / (half + 0.9 * SLAB) - (d < half + 0.4 * SLAB ? half / SLAB : 0); // the widest first, then the nearest middle
        if (s < near[c]) (near[c] = s), (data[c] = n + 1);
      }
  });
  return { x0, z0, w, h, rows, data };
}
