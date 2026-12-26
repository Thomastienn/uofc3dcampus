// A trip through several stops: the order to visit them in, and its legs joined into one route.
import type { NavNode } from "../../../schema/floorplan";
import type { Found } from "./options.ts";

/** Most stops a trip takes: the order needs a route between every two of them (72 at 8, about a second on a phone).
 *  shortcut: exact order only, fine to ~12 stops; past that the routes between stops cost too much, not the ordering. */
export const MAX_STOPS = 8;

/** The cheapest order to visit points 1..n from point 0, each once; `loop`: and then back to 0. d[i][j] is the cost from
 *  i to j, which may differ from j to i (stairs up and down), Infinity for no way. Exact (Held-Karp: every set of stops
 *  visited, by the stop it ends on), so never a worse order than a heuristic's. Null when no order connects them. */
export function visitOrder(d: number[][], loop: boolean): number[] | null {
  const n = d.length - 1, full = (1 << n) - 1;
  if (n < 1) return [];
  // best[m * n + j]: the cheapest way from 0 through the stops in set m, ending on stop j; prev: the stop before j on it
  const best = new Float64Array((full + 1) * n).fill(Infinity), prev = new Int8Array((full + 1) * n).fill(-1);
  for (let j = 0; j < n; j++) best[(1 << j) * n + j] = d[0][j + 1];
  for (let m = 1; m <= full; m++)
    for (let j = 0; j < n; j++) {
      const c = best[m * n + j];
      if (c === Infinity) continue;
      for (let k = 0; k < n; k++) {
        if ((m >> k) & 1) continue;
        const to = (m | (1 << k)) * n + k, x = c + d[j + 1][k + 1];
        if (x < best[to]) (best[to] = x), (prev[to] = j);
      }
    }
  let end = -1, min = Infinity;
  for (let j = 0; j < n; j++) {
    const x = best[full * n + j] + (loop ? d[j + 1][0] : 0);
    if (x < min) (min = x), (end = j);
  }
  if (end < 0) return null;
  const order: number[] = [];
  for (let m = full, j = end; j >= 0; ) {
    order.push(j + 1);
    const p = prev[m * n + j];
    (m ^= 1 << j), (j = p);
  }
  return order.reverse();
}

/** A trip found: one route through every stop. `order`: the points (1..n-1) as visited; `legs`: each leg's nodes; `at`: the walk from the
 *  start to each leg's end. */
export interface Trip extends Found { order: number[]; legs: NavNode[][]; at: Pick<Found, "meters" | "outside" | "seconds">[] }

/** The trip from point 0 through points 1..n-1; `find(i, j)`: the route from point i to j. `listed`: in the order given,
 *  else the cheapest order by the routes' cost; `loop`: back to point 0 at the end. Null when a leg has no route. */
export function trip(find: (i: number, j: number) => Found | null, n: number, listed: boolean, loop: boolean): Trip | null {
  const memo = new Map<number, Found | null>();
  const leg = (i: number, j: number) => (memo.has(i * n + j) ? memo : memo.set(i * n + j, find(i, j))).get(i * n + j)!;
  const ids = Array.from({ length: n }, (_, i) => i);
  // routes back to the start are only walked on a loop
  const order = listed ? ids.slice(1) : visitOrder(ids.map((i) => ids.map((j) => (i === j || (!j && !loop) ? 0 : leg(i, j)?.cost ?? Infinity))), loop);
  if (!order) return null;
  const seq = [0, ...order, ...(loop ? [0] : [])], out: Trip = { meters: 0, outside: 0, stairs: 0, seconds: 0, locked: [], unsure: [], emergency: [], entries: [], closed: [], ground: [], areas: [], cost: 0, nodes: [], order, legs: [], at: [] };
  for (let k = 1; k < seq.length; k++) {
    const l = leg(seq[k - 1], seq[k]);
    if (!l) return null;
    out.entries.push(...l.entries.map((e) => ({ ...e, meters: e.meters + out.meters, seconds: e.seconds + out.seconds }))); // from the trip's start
    out.closed.push(...l.closed);
    for (const key of ["meters", "outside", "stairs", "seconds", "cost"] as const) out[key] += l[key];
    out.nodes.push(...l.nodes.slice(k > 1 ? 1 : 0)); // a leg starts on the node the last one ended on
    out.legs.push(l.nodes);
    out.at.push({ meters: out.meters, outside: out.outside, seconds: out.seconds });
    out.locked.push(...l.locked);
    out.unsure.push(...l.unsure);
    out.emergency.push(...l.emergency);
    out.ground.push(...l.ground);
    out.areas = [...new Set([...out.areas, ...l.areas])];
    if (l.short) out.short = true;
    if (l.stuck) out.stuck = true;
  }
  return out;
}
