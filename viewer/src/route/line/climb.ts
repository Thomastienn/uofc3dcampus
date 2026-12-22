// Stairs walked up their flights: the graph's stair edge hops straight between the stair nodes (space centroids) of two
// floors, which the route line and walk view would show as a jump through the middle of the stair.
import type { BoxProp, NavNode } from "../../../../schema/floorplan";
import { stairWalk } from "../../interior/stair.ts";

/** A route point, partway up a stair if `lift`: t of the way from its floor's height to `lift.floorId`'s (campus nodeY). */
export type RouteNode = NavNode & { lift?: { floorId: string; t: number } };

/** Whether world point p is inside box prop b. */
function inBox(b: BoxProp, [x, z]: [number, number]) {
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
  return Math.abs(dx * c - dz * s) <= (b.w ?? 0) / 2 && Math.abs(dx * s + dz * c) <= (b.d ?? 0) / 2;
}

/**
 * nodes with each stair hop (stair nodes on two floors in a row) up the stair prop holding the lower node, the way
 * interior/stair.ts builds it (rising `rise`, +z up): the lower node moved to the foot of its first flight, the upper
 * one to the head of its last, the flights and landings between. `stairs(floorId)`: a floor's stair props; `y`: a
 * node's height. A hop with no prop around its lower node keeps the straight jump.
 */
export function climb(nodes: NavNode[], stairs: (floorId: string) => BoxProp[], y: (n: NavNode) => number, rise: number): RouteNode[] {
  const out: RouteNode[] = [];
  nodes.forEach((n, i) => {
    const a = nodes[i - 1];
    if (!a || a.kind !== "stair" || n.kind !== "stair" || a.floorId === n.floorId) return void out.push(n);
    const up = y(n) > y(a), lo = up ? a : n, hi = up ? n : a;
    const b = stairs(lo.floorId).find((p) => inBox(p, lo.point));
    if (!b) return void out.push(n);
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const pts = stairWalk(b.w ?? 1, b.d ?? 1, rise, b.treads, b.flights).map(([x, t, z]): [[number, number], number] => [[b.x + x * c + z * s, b.z - x * s + z * c], t]);
    if (!up) pts.reverse();
    // the node before the hop: moved to its start, or (it ends a hop already, up the stair below) a copy there
    const last = out[out.length - 1];
    if (last === a) out[out.length - 1] = { ...a, point: pts[0][0] };
    else out.push({ ...a, id: `${a.id}^`, point: pts[0][0] });
    pts.slice(1, -1).forEach(([point, t], k) => out.push({ ...lo, id: `${lo.id}^${k}`, point, lift: { floorId: hi.floorId, t } }));
    out.push({ ...n, point: pts[pts.length - 1][0] });
  });
  return out;
}

/** Kinds of node a route changes floor between. */
const LIFTS = new Set<NavNode["kind"]>(["stair", "elevator"]);
/** Whether a route goes from a to b by stairs or elevator: between floors, or along a stair's flights. */
export const climbs = (a: RouteNode, b: RouteNode) => LIFTS.has(b.kind) && a.kind === b.kind && (!!a.lift || !!b.lift || a.floorId !== b.floorId);

/** A floor change on a route: nodes `at` to `end`, stair or elevator hops in a row (up two floors is one change). */
export interface FloorChange { at: number; end: number; by: "stair" | "elevator" }
/** The floor changes along a route's graph nodes. */
export function floorChanges(nodes: NavNode[]): FloorChange[] {
  const out: FloorChange[] = [];
  nodes.forEach((n, i) => {
    if (i === 0 || !climbs(nodes[i - 1], n)) return;
    const last = out[out.length - 1];
    if (last?.end === i - 1) last.end = i;
    else out.push({ at: i - 1, end: i, by: n.kind as FloorChange["by"] });
  });
  return out;
}

/** Indices k of the path's segments (k - 1 to k) that climb: up or down a stair's flights, or an elevator's shaft. */
export const climbing = (path: RouteNode[]) => path.flatMap((n, k) => (k > 0 && climbs(path[k - 1], n) ? [k] : []));
