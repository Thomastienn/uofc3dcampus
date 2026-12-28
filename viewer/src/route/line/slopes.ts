// Walk view's route line over floors that slope to the next building. The map draws every floor flat, and the line with it.
import { climbs, type RouteNode } from "./climb.ts";

/** Metres a floor lies over its own height at x, z. */
export type Slope = (floorId: string, x: number, z: number) => number;
const EVERY = 1; // m between the points of a line on a slope

/** `path` with points added where it runs over a slope, each on the floor that slopes there: a line from node to node cuts through a bend. */
export function onSlopes(path: RouteNode[], slope: Slope): RouteNode[] {
  return path.flatMap((a, i) => {
    const b = path[i + 1];
    if (!b || climbs(a, b)) return [a];
    const [x, z] = a.point, dx = b.point[0] - x, dz = b.point[1] - z, n = Math.ceil(Math.hypot(dx, dz) / EVERY);
    const between = Array.from({ length: Math.max(0, n - 1) }, (_, k): [number, number] => [x + dx * (k + 1) / n, z + dz * (k + 1) / n]);
    return [a, ...between.flatMap((point) => {
      const on = [a, b].find((o) => slope(o.floorId, ...point));
      return on ? [{ ...on, point }] : [];
    })];
  });
}
