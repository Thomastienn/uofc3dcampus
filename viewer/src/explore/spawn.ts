import type { Road } from "../life/movers/lines.ts";
import type { CollisionWorld } from "./collision.ts";

type Point = { x: number; z: number };
// Facing east along the path through the Olympic Arch toward Taylor Family Digital Library.
const ARCH = { x: -144, z: 69.4, bearing: 1.52 };
let walks: Road[] = [];
/** The paths round campus (data/bin/walks.bin), once the map is in (map/ground/fills/load.ts): at every graphics level. */
export const gotWalks = (paths: Road[]) => void (walks = paths);

/** Start on a path near the map selection, facing it (compass radians, zero north). The baked OSM paths
 *  cover only the core, so also handle the outskirts, a missing map and a start before it has loaded. */
export function spawn(world: CollisionWorld, target?: Point, paths = walks) {
  const { x0, z0, w, h, step } = world.grid;
  if (!target || target.x < x0 || target.x > x0 + w * step || target.z < z0 || target.z > z0 + h * step) {
    if (world.clear(ARCH.x, ARCH.z)) return { ...ARCH };
    target = ARCH;
  }
  const { x: tx, z: tz } = target;
  let best: typeof ARCH | undefined, score = 160;
  function consider(x: number, z: number) {
    const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz);
    if (d >= score || !world.clear(x, z, 1)) return;
    // Prefer a few clear strides ahead.
    const bearing = d < 1 ? 0 : Math.atan2(dx, -dz), ux = Math.sin(bearing), uz = -Math.cos(bearing);
    const ahead = world.boom(x, z, ux * 8, uz * 8);
    const cost = d + 20 * (1 - ahead);
    if (cost < score) best = { x, z, bearing }, score = cost;
  }

  for (const { pts } of paths) {
    for (let i = 2; i < pts.length; i += 2) {
      const x = pts[i - 2], z = pts[i - 1], dx = pts[i] - x, dz = pts[i + 1] - z;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 2));
      for (let k = 0; k <= n; k++) consider(x + dx * k / n, z + dz * k / n);
    }
  }
  // Near the edge of path coverage the closest mapped path may be a block away.
  if (!best || score > 85) {
    consider(tx, tz);
    for (let r = 3; r < score; r += 3) {
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12;
        consider(tx + Math.sin(a) * r, tz - Math.cos(a) * r);
      }
    }
  }
  return best ?? { ...ARCH };
}
