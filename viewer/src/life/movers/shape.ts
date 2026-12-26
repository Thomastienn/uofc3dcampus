// A moving vehicle as two boxes, and the patch of ground its shade (shade.ts) can reach.
import type * as THREE from "three";

/** A vehicle as the shade sees it, m in its own frame (front +z): half width, a body from z0 to z1 `low` high, on it a cabin from c0 to c1 `high` high. */
export interface Shape { half: number; z0: number; z1: number; low: number; high: number; c0: number; c1: number }

/** m past the body the sky's shade fades out over. */
export const REACH = 1.7;

/** The shape of a model whose front is +z (or, along "x", +x): the cabin is what stands over 3/4 of its height. */
export function shapeOf(geo: THREE.BufferGeometry, along: "x" | "z" = "z"): Shape {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!, p = geo.getAttribute("position"), at = (i: number) => (along === "z" ? p.getZ(i) : p.getX(i));
  let c0 = Infinity, c1 = -Infinity;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > max.y * 0.75) (c0 = Math.min(c0, at(i))), (c1 = Math.max(c1, at(i)));
  const across = along === "z" ? max.x - min.x : max.z - min.z, z0 = min[along], z1 = max[along];
  const long = c1 - c0 > 0.85 * (z1 - z0); // a bus or a van: one box
  return { half: across / 2, z0, z1, low: max.y * (long ? 1 : 0.6), high: max.y, c0, c1 };
}

/** The patch a shape needs in its frame, [x0, x1, z0, z1]; dx, dz: how far its shadow runs per m of height. */
export function reachOf(s: Shape, dx: number, dz: number) {
  const x = dx * s.high, z = dz * s.high, soft = 0.4;
  return [Math.min(-s.half - REACH, -s.half + x - soft), Math.max(s.half + REACH, s.half + x + soft), Math.min(s.z0 - REACH, s.z0 + z - soft), Math.max(s.z1 + REACH, s.z1 + z + soft)];
}
