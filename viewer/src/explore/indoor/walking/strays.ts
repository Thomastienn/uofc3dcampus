// Corridors a plan draws past its own floor outline, most often a bridge to the next building. They get a slab and outer walls like the rest.
import type { Point } from "../../../../../schema/floorplan";
import type { Area } from "../../../campus/selection/underTap";
import { inside, triangulate } from "../../../geometry.ts";
import { kindOf } from "../surfaces/faces.ts";
import type { Opening } from "./partitions.ts";

/** Whether (x, z) lies within closed walls [ax, az, bx, bz, ...]. */
function within(walls: ArrayLike<number>, x: number, z: number) {
  let odd = false;
  for (let i = 0; i < walls.length; i += 4)
    if (walls[i + 1] > z !== walls[i + 3] > z && x < walls[i] + (walls[i + 2] - walls[i]) * (z - walls[i + 1]) / (walls[i + 3] - walls[i + 1])) odd = !odd;
  return odd;
}

const LEAST = 4, MOST = 0.3; // m2 of the smallest such corridor, and the share of it the outline can hold: more, and only their edges differ
/** The corridors of a floor that its outer walls leave out. Rooms are left alone: those can be the upper half of a tall one. */
export function strays(areas: Area[] | undefined, outer: ArrayLike<number>): Point[][] {
  if (!outer.length) return [];
  return (areas ?? []).filter((a) => a.kind && kindOf(a) === "corridor").map((a) => a.ring).filter((ring) => {
    let all = 0, held = 0;
    for (const [a, b, c] of triangulate([ring])) {
      const size = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
      all += size;
      if (within(outer, (a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) held += size;
    }
    return all > LEAST && held < MOST * all;
  });
}

const PIECE = 0.5, ASIDE = 0.6; // m: the walls are looked at in pieces this long, this far to either side (past the thickness of a wall)
/** The outer walls round the outline and `rings` together: what has the two on both sides is no outer wall. */
export function joined(outer: Float32Array, rings: Point[][]): Float32Array {
  if (!rings.length) return outer;
  const held = (x: number, z: number) => within(outer, x, z) || rings.some((r) => inside([x, z], r)), out: number[] = [];
  const add = (ax: number, az: number, bx: number, bz: number) => {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / PIECE), nx = ASIDE * (bz - az) / l, nz = -ASIDE * (bx - ax) / l;
    for (let i = 0; i < n; i++) {
      const at = (k: number): Point => [ax + (bx - ax) * k / n, az + (bz - az) * k / n], [x, z] = at(i + 0.5);
      if (!held(x + nx, z + nz) || !held(x - nx, z - nz)) out.push(...at(i), ...at(i + 1));
    }
  };
  for (let i = 0; i < outer.length; i += 4) add(outer[i], outer[i + 1], outer[i + 2], outer[i + 3]);
  for (const r of rings) r.forEach(([x, z], i) => add(x, z, ...r[(i + 1) % r.length]));
  return Float32Array.from(out);
}

const FINE = 0.1; // m, the outline is looked at in pieces this long where walls are drawn
/** Where a corridor goes on past the outline: the stretches of the outline across it, which are no wall to draw either. */
export function mouths(areas: Area[] | undefined, outer: ArrayLike<number>): Opening[] {
  const rings = strays(areas, outer), out: Opening[] = [];
  if (!rings.length) return out;
  const halls = areas!.filter((a) => a.kind && kindOf(a) === "corridor").map((a) => a.ring), on = (list: Point[][], p: Point) => list.some((r) => inside(p, r));
  for (let i = 0; i < outer.length; i += 4) {
    const x = outer[i], z = outer[i + 1], dx = outer[i + 2] - x, dz = outer[i + 3] - z, l = Math.hypot(dx, dz), n = Math.ceil(l / FINE), nx = ASIDE * dz / l, nz = -ASIDE * dx / l;
    for (let k = 0, from = -1; k <= n; k++) {
      const mx = x + (k + 0.5) / n * dx, mz = z + (k + 0.5) / n * dz;
      const between = (u: number, v: number) => { const sides: Point[] = [[mx + u, mz + v], [mx - u, mz - v]]; return sides.every((p) => on(halls, p)) && sides.some((p) => on(rings, p)); };
      const across = k < n && (between(nx, nz) || l < ASIDE && between(-nz, nx)); // a short one can be a step in the line across
      if (across && from < 0) from = k;
      if (across || from < 0) continue;
      const mid = (from + k) / 2 / n;
      out.push({ x: x + mid * dx, z: z + mid * dz, rot: Math.atan2(-dz, dx), half: (k - from) / 2 / n * l + FINE, deep: 0.05 }); // into the walls beside it: a piece left over would stand out from them
      from = -1;
    }
  }
  return out;
}
/** The strip of floor under each of them: the outline and the corridor past it can end some centimetres apart. */
export const sills = (at: Opening[]) => at.map(({ x, z, rot, half }) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return ([[-half, -ASIDE], [half, -ASIDE], [half, ASIDE], [-half, ASIDE]] as Point[]).map(([t, d]): Point => [x + t * c + d * s, z - t * s + d * c]);
});
