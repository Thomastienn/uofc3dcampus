import type { NavNode } from "../../../../schema/floorplan";
import { climbs, type RouteNode } from "../line/climb.ts";

type P3 = [number, number, number];

/** A route walked at constant speed: `at(s)` is the point s metres along it and the index of the segment it is on. */
export function track(pts: P3[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...([0, 1, 2].map((k) => pts[i][k] - pts[i - 1][k]) as P3)));
  const length = cum[cum.length - 1];
  const at = (s: number): { p: P3; i: number } => {
    if (pts.length < 2) return { p: [...pts[0]], i: 0 };
    s = Math.min(Math.max(s, 0), length);
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return { p: [0, 1, 2].map((k) => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * t) as P3, i: i - 1 };
  };
  return { pts, cum, length, at };
}
export type Track = ReturnType<typeof track>;

/** The part of a route's graph nodes that its walk goes along from path node i to `end`. The path is those nodes smoothed and led
 *  up stairs (line/): it skips some, and a point it adds has its node's id with "~" or "^" after it. Matched in walking order, as a
 *  way there and back passes the same nodes twice. */
export function stretchOf(nodes: NavNode[], path: NavNode[], i: number, end: number): NavNode[] {
  let at = 0, from = 0;
  for (let k = 0; k <= end && k < path.length; k++) {
    const id = path[k].id.split(/[~^]/)[0], next = nodes.findIndex((n, j) => j >= at && n.id === id);
    if (next >= 0) at = next;
    if (k === i) from = at;
  }
  return nodes.slice(from, at + 1);
}

/** The floor a walker at height y after path node i is on, "" outdoors: on a stair or in an elevator the nearer of the two, and
 *  outdoors from an exit's door on. `level`: a floor's height, undefined for one outdoors. */
export function storey(path: RouteNode[], i: number, y: number, level: (floorId: string) => number | undefined): string {
  const n = path[i], m = path[i + 1] ?? n, off = (id: string) => Math.abs((level(id) ?? Infinity) - y);
  if (level(n.floorId) == null || (n.kind === "exit" && level(m.floorId) == null)) return "";
  if (!climbs(n, m)) return n.floorId;
  // a ride past several floors goes from the first straight to the last
  if (n.kind === "elevator") {
    let a = i, b = i + 1;
    while (a > 0 && climbs(path[a - 1], path[a])) a--;
    while (b < path.length - 1 && climbs(path[b], path[b + 1])) b++;
    return off(path[b].floorId) < off(path[a].floorId) ? path[b].floorId : path[a].floorId;
  }
  return [n, m].flatMap((o) => [o.floorId, o.lift?.floorId ?? o.floorId]).reduce((a, b) => (off(b) < off(a) ? b : a));
}

/** Where a walker is: building code ("" outside) and floor level. */
export interface Stage { b: string; level: string }

/** The first stage after i that is another building or floor; null when the rest of the route stays on this one. */
export const nextStage = (stages: Stage[], i: number): Stage | null =>
  stages.slice(i + 1).find((s) => s.b !== stages[i].b || s.level !== stages[i].level) ?? null;

/** Camera yaw (three.js looks down -z) facing along the route at s, from points 2 m behind and ahead so corners turn smoothly.
 *  Null where the route is nearly vertical (stairs, elevators): keep the last heading. */
export function heading(t: Track, s: number): number | null {
  const [a, b] = [t.at(s - 2).p, t.at(s + 2).p];
  const dx = b[0] - a[0], dz = b[2] - a[2];
  return Math.hypot(dx, dz) < 0.3 ? null : Math.atan2(-dx, -dz);
}

/** Chase camera over a walker at p facing yaw: it looks at a point `ahead` m in front of them, from `back` m behind and `up` m above that. */
export function chase(p: P3, yaw: number, back: number, up: number, ahead: number): { eye: P3; at: P3 } {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const at: P3 = [p[0] + fx * ahead, p[1], p[2] + fz * ahead];
  return { at, eye: [at[0] - fx * back, at[1] + up, at[2] - fz * back] };
}

/** Angle a moved fraction k of the way to b, the short way round (so -179° to 179° turns 2°, not 358°). */
export function turnToward(a: number, b: number, k: number) {
  const d = ((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  return a + d * k;
}
