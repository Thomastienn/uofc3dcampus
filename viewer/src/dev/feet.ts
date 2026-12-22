// Footings for bake/feet.ts: under a wall that ends in the air just over the drawn ground, a strip from its foot down into the
// ground, as the concrete under a real wall. The lawn is drawn up to 0.25 m under a ground floor (MAP_KINDS). Pure (no DOM).
import { MAP_KINDS } from "../map/ground/osmGround.ts";
import { LAND } from "../map/ground/terrain.ts";
import { columnMin, type P3 } from "./groundAudit.ts";

const GAP = 0.02, HIGH = 0.7; // m of air over the lawn: less stands on it, more is an overhang, a canopy or a bridge
const INTO = 0.15; // m the strip goes under the bare land
const UNDER = 0.05; // m under a foot that is still the same wall, not a lower part that carries it

/** Strips under the wall feet of a model standing at `at`, in its own frame: 6 numbers a strip, foot a and b as x, y, z, then the
 *  depth each reaches down to is `depth` (one per strip). */
export function feet(meshes: { pos: number[]; tris: number[] }[], at: P3, ground: (x: number, z: number) => number) {
  const top = (x: number, z: number) => ground(x, z) + MAP_KINDS.grass.y + HIGH - at[1];
  // only what reaches the ground: the rest of a model is most of its triangles
  const low = meshes.map(({ pos, tris }) => ({ pos, tris: tris.filter((_, i) => {
    const t = i - (i % 3);
    return [0, 1, 2].some((k) => pos[3 * tris[t + k] + 1] < top(at[0] + pos[3 * tris[t + k]], at[2] + pos[3 * tris[t + k] + 2]));
  }) }));
  const below = columnMin(low, at, 0.3, 0.15), seen = new Set<string>(), strips: number[] = [], depth: number[] = [];
  for (const { pos, tris } of low)
    for (let t = 0; t < tris.length; t += 3) {
      const p = [0, 1, 2].map((k) => pos.slice(3 * tris[t + k], 3 * tris[t + k] + 3) as P3).sort((a, b) => a[1] - b[1]);
      const [a, b, c] = p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.abs(n[1]) > 0.5 * Math.hypot(...n)) continue; // a floor or a roof has no foot
      if (c[1] - b[1] < 0.05 || Math.hypot(u[0], u[2]) < 0.05 || Math.abs(u[1]) > Math.hypot(u[0], u[2]) / 2) continue; // not its lower edge
      const key = [a, b].map((v) => v.map((q) => q.toFixed(2)).join()).sort().join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      const m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const gs = [a, m, b].map((q) => ground(at[0] + q[0], at[2] + q[2]) - at[1]);
      const air = [a, m, b].map((q, i) => q[1] - (gs[i] + MAP_KINDS.grass.y));
      if (Math.max(...air) < GAP || Math.min(...air) > HIGH || below(at[0] + m[0], at[2] + m[2]) < at[1] + m[1] - UNDER) continue;
      strips.push(...a, ...b), depth.push(Math.min(...gs) + LAND - INTO);
    }
  return { strips, depth };
}
