// Louvres, rails and frames too small to see: a building's triangles in the order of the parts they belong to, the largest first, so from
// far off only the first of them are drawn. The same model and colours as up close, with nothing more to load or keep.
import type * as THREE from "three";

/** m2 of surface: the sizes of part a model can be drawn without. */
const SIZES = [0.06, 0.12, 0.25, 0.5, 1, 2, 4, 8];

/** Puts g's triangles in the order of their parts' surface, largest first, and returns how many indices are left without the parts under each of SIZES.
 *  A part is all the triangles that share a corner's place, 5 mm apart at most. */
export function largestFirst(g: THREE.BufferGeometry): Uint32Array {
  const pos = g.attributes.position, index = g.index!, corners = pos.count, n = index.count / 3;
  const up = new Int32Array(corners), at = new Map<number, number>();
  for (let v = 0; v < corners; v++) {
    // two places of one number only join two parts, which are then drawn from further off than they need be
    const k = Math.imul(Math.round(pos.getX(v) * 200), 73856093) ^ Math.imul(Math.round(pos.getY(v) * 200), 19349663) ^ Math.imul(Math.round(pos.getZ(v) * 200), 83492791);
    const first = at.get(k);
    if (first === undefined) at.set(k, v);
    up[v] = first ?? v;
  }
  const part = (v: number) => {
    while (up[v] !== v) v = up[v] = up[up[v]];
    return v;
  };
  const old = index.array.slice(), surface = new Float64Array(corners);
  for (let t = 0; t < n; t++) (up[part(old[3 * t + 1])] = part(old[3 * t])), (up[part(old[3 * t + 2])] = part(old[3 * t]));
  for (let t = 0; t < n; t++) {
    const [a, b, c] = [old[3 * t], old[3 * t + 1], old[3 * t + 2]], x = pos.getX(a), y = pos.getY(a), z = pos.getZ(a);
    const ux = pos.getX(b) - x, uy = pos.getY(b) - y, uz = pos.getZ(b) - z, vx = pos.getX(c) - x, vy = pos.getY(c) - y, vz = pos.getZ(c) - z;
    surface[part(a)] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  const size = Float64Array.from({ length: n }, (_, t) => surface[part(old[3 * t])]);
  const order = Uint32Array.from({ length: n }, (_, t) => t).sort((s, t) => size[t] - size[s] || s - t);
  order.forEach((t, i) => index.array.set(old.subarray(3 * t, 3 * t + 3), 3 * i));
  return Uint32Array.from(SIZES, (s) => 3 * size.reduce((k, a) => k + +(a >= s), 0));
}

/** How many of a geometry's `all` indices to draw where a pixel is `px` m across, `left` being what largestFirst() gave for it: without the
 *  parts whose surface, all sides counted, is under a pixel's. */
export function seen(left: Uint32Array, all: number, px: number) {
  if (px <= 0) return all; // the eye is within the building's bounds
  const k = SIZES.filter((s) => s <= px * px).length;
  return k ? left[k - 1] : all;
}
