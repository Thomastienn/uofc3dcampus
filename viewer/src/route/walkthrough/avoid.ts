// "Avoid the way ahead": the part of a route just ahead of its walker, and the edges of the graph closed with it.
import type { NavEdge, NavGraph, NavNode } from "../../../../schema/floorplan";
import { clear } from "../line/smooth.ts";

/** m: an edge this near the stretch with no wall between is in the same hall; outdoors only this near is it the same walkway drawn
 *  twice, as the one across the lawn is a way round. */
const BESIDE = 4, OUTDOORS = 1.5;
/** An edge there is closed when over this many metres of it, or all of it, go the stretch's way or back. */
const SHARED = 5;
/** Cosine of the most it may turn from the stretch to go its way: 60°, so nothing zigzags along the hall, but a corridor crossing it stays
 *  open. In the first and last FORK metres 18°, as another hall may fork off or come in there. */
const ALONG = 0.5, SAME = 0.95, FORK = 5;

/** Metres along the walked path of each of a route's graph nodes. The path is those nodes smoothed and led up stairs (line/): the ones it
 *  skips are spread between the two it keeps by the graph's own lengths, and a point it adds to round a corner has its node's id and
 *  "~". Matched in walking order, as a way there and back passes the same nodes twice. */
function placed(nodes: NavNode[], path: NavNode[], cum: number[]): number[] {
  const at = [0], gone = [0];
  for (let j = 1; j < nodes.length; j++) gone.push(gone[j - 1] + Math.hypot(nodes[j].point[0] - nodes[j - 1].point[0], nodes[j].point[1] - nodes[j - 1].point[1]));
  for (let k = 1; k < path.length; k++) {
    const last = at.length - 1, id = path[k].id.split("~")[0], j = id === nodes[last].id ? -1 : nodes.findIndex((n, x) => x > last && n.id === id);
    for (let x = last + 1; x < j; x++) at.push(at[last] + ((cum[k] - at[last]) * (gone[x] - gone[last])) / (gone[j] - gone[last] || 1));
    if (j > last) at.push(cum[k]);
  }
  return at;
}

/** A route's graph nodes from the one its walker, s metres along `path`, passed last to the last one within m metres ahead of them: one edge at least. */
export function ahead(nodes: NavNode[], path: NavNode[], cum: number[], s: number, m: number): NavNode[] {
  const at = placed(nodes, path, cum);
  let i = 0;
  while (i < nodes.length - 2 && at[i + 1] <= s) i++;
  let end = i + 1;
  while (end < nodes.length - 1 && at[end + 1] <= s + m) end++;
  return nodes.slice(i, end + 1);
}

/** A closed edge's floor and line on it (world ax, az, bx, bz). */
export interface Fence { floorId: string; line: [number, number, number, number] }

/** A floor's walls with the fences on it as more of them, so a line smoothed by them (line/smooth.ts) is not pulled straight back over what is closed. */
export function fenced(floorId: string, walls: Float32Array | undefined, fences: Iterable<Fence>): Float32Array | undefined {
  const more = [...fences].flatMap((f) => (f.floorId === floorId ? f.line : []));
  if (!walls || !more.length) return walls;
  const all = new Float32Array(walls.length + more.length);
  all.set(walls);
  all.set(more, walls.length);
  return all;
}

/** The graph's edges along a stretch of a route: its own, and those running beside it (a hall often has several lines: the plan's,
 *  OpenStreetMap's and the straight walks over its floor), or the way round would be the same hall again. `walls`: a floor's, world
 *  [ax, az, bx, bz, ...], undefined outdoors. */
export function along({ nodes, edges }: NavGraph, stretch: NavNode[], walls: (floorId: string) => Float32Array | undefined): [NavEdge, Fence][] {
  const own = new Set(stretch.slice(1).flatMap((n, i) => [`${stretch[i].id} ${n.id}`, `${n.id} ${stretch[i].id}`]));
  const floors = new Set(stretch.map((n) => n.floorId)), at = new Map(nodes.flatMap((n) => (floors.has(n.floorId) ? [[n.id, n]] : [])));
  let long = 0;
  /** Its pieces: floor, start, direction, length, metres along the stretch at their start, and the walls round about. */
  const pieces = stretch.slice(1).flatMap((n, i) => {
    const { floorId, point: [x, z] } = stretch[i], dx = n.point[0] - x, dz = n.point[1] - z, l = Math.hypot(dx, dz), all = walls(floorId);
    if (n.floorId !== floorId || !l) return [];
    const near: number[] = [], r = l + BESIDE, from = long;
    for (let k = 0; all && k < all.length; k += 4)
      if (Math.min(all[k], all[k + 2]) < x + r && Math.max(all[k], all[k + 2]) > x - r && Math.min(all[k + 1], all[k + 3]) < z + r && Math.max(all[k + 1], all[k + 3]) > z - r) near.push(...all.subarray(k, k + 4));
    long += l;
    return [{ floorId, x, z, dx: dx / l, dz: dz / l, l, from, off: all ? BESIDE : OUTDOORS, walls: Float32Array.from(near) }];
  });
  const [x0, z0] = stretch[0].point;
  const beside = (a: NavNode, b: NavNode) => {
    const [x, z] = a.point, dx = b.point[0] - x, dz = b.point[1] - z, l = Math.hypot(dx, dz), n = Math.ceil(l);
    if (Math.hypot(x - x0, z - z0) > long + BESIDE + l) return false; // too far to reach it
    let m = 0;
    for (let k = 0.5; k < n; k++) { // the middle of each metre of it
      const q: [number, number] = [x + (dx * k) / n, z + (dz * k) / n];
      if (pieces.some((p) => {
        const on = (q[0] - p.x) * p.dx + (q[1] - p.z) * p.dz, foot: [number, number] = [p.x + p.dx * on, p.z + p.dz * on], t = p.from + on;
        return p.floorId === a.floorId && on >= 0 && on <= p.l && Math.abs(p.dx * dx + p.dz * dz) > (t > FORK && t < long - FORK ? ALONG : SAME) * l
          && Math.hypot(q[0] - foot[0], q[1] - foot[1]) <= p.off && clear(q, foot, p.walls);
      })) m += l / n;
    }
    return m > Math.min(SHARED, 0.9 * l);
  };
  return edges.flatMap((e): [NavEdge, Fence][] => {
    const a = at.get(e.from), b = at.get(e.to);
    return a && b && (own.has(`${a.id} ${b.id}`) || (a.floorId === b.floorId && beside(a, b))) ? [[e, { floorId: a.floorId, line: [...a.point, ...b.point] }]] : [];
  });
}
