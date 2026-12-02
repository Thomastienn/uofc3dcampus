import type { NavEdge, NavGraph, NavNode } from "../../../schema/floorplan";
import { graph, landmarks, route, type Graph, type Landmarks } from "./alt.ts";

/** A room to route from or to: its space id, floor and world position. A map place has no id and floor "outdoor". */
export interface Place { id: string; floorId: string; x: number; z: number }

/** Route preferences: how much more each thing costs than plain corridor walking, as a fraction (0.5 = 50% more);
 *  Infinity = never use it. `rooms` prices walking through a room, `stairs` stairs and outdoor steps, `outdoor` any outdoor edge. */
export interface Prefs { outdoor: number; stairs: number; rooms: number }

const STAIR = 12 / 4, LIFT = 20 / 4; // per metre of rise: a 4 m storey by stairs costs 12 m, by elevator 20 m (with the wait)

/** Edge cost with nothing avoided: the lowest any Prefs prices it, so landmarks built on it stay lower bounds for all. */
const base = (e: NavEdge) => (e.kind === "stair" ? STAIR * Math.abs(e.rise ?? 4) : e.kind === "elevator" ? LIFT * Math.abs(e.rise ?? 4) : e.meters);

/** Edge cost on Prefs; Infinity = not usable. Stairs and OSM steps are the inaccessible edges. */
function cost(e: NavEdge, outdoor: boolean, p: Prefs): number {
  const x = (e.room ? 1 + p.rooms : 1) * (e.accessible ? 1 : 1 + p.stairs) * (outdoor ? 1 + p.outdoor : 1);
  return x === Infinity ? Infinity : base(e) * x; // a 0 m edge times Infinity would be NaN
}

/** Route finder over one NavGraph. Landmarks are built once, on the first query, on the cheapest pricing: Prefs only raise
 *  costs or drop edges, so they stay exact for every Prefs, and new Prefs just swap the edge weights.
 *  A place is its space's node, else (labelled corridors and map places have none) the nearest corridor or outdoor node on its floor.
 *  Returns the true walking length (`meters`), how much of it is `outside`, the `stairs` edges taken (one per storey) and
 *  the Prefs' `cost`; null when a place has no node or the two are not connected on these Prefs. */
export function navigator(nav: NavGraph) {
  const idx = new Map(nav.nodes.map((n, i) => [n.id, i]));
  const ends = nav.edges.map((e) => [idx.get(e.from)!, idx.get(e.to)!]);
  const outdoor = ends.map(([a, b]) => nav.nodes[a].floorId === "outdoor" || nav.nodes[b].floorId === "outdoor");
  let g: Graph | undefined, lm: Landmarks | undefined;
  const weighed = new Map<string, Graph>(); // the last few Prefs: a route and its alternatives, without re-pricing each time
  const priced = (p: Prefs) => {
    g ??= graph(nav.nodes.length, nav.edges.map((e, i) => [ends[i][0], ends[i][1], base(e)]));
    lm ??= landmarks(g);
    const key = `${p.outdoor},${p.stairs},${p.rooms}`;
    let pg = weighed.get(key);
    if (!pg) {
      const c = nav.edges.map((e, i) => cost(e, outdoor[i], p)), w = new Float32Array(g.w.length);
      for (let s = 0; s < w.length; s++) w[s] = c[g.id[s]];
      weighed.set(key, (pg = { ...g, w }));
      if (weighed.size > 4) weighed.delete(weighed.keys().next().value!);
    }
    return { g: pg, lm };
  };
  const resolve = (p: Place) => {
    let best = idx.get(p.id), d = Infinity;
    if (best === undefined)
      nav.nodes.forEach((n, i) => {
        const e = Math.hypot(n.point[0] - p.x, n.point[1] - p.z);
        if ((n.kind === "corridor" || n.kind === "outdoor") && n.floorId === p.floorId && e < d) (best = i), (d = e);
      });
    return best;
  };
  return (from: Place, to: Place, prefs: Prefs): { meters: number; outside: number; stairs: number; cost: number; nodes: NavNode[] } | null => {
    const s = resolve(from), t = resolve(to);
    if (s === undefined || t === undefined) return null;
    const { g, lm } = priced(prefs);
    const r = route(g, lm, s, t);
    if (!r) return null;
    let meters = 0, outside = 0, stairs = 0;
    for (const i of r.edges) {
      meters += nav.edges[i].meters;
      if (outdoor[i]) outside += nav.edges[i].meters;
      if (nav.edges[i].kind === "stair") stairs++;
    }
    return { meters, outside, stairs, cost: r.cost, nodes: r.path.map((i) => nav.nodes[i]) };
  };
}

/** One graph from several (every building + campus.json); edges into graphs not given are dropped. */
export function merge(graphs: NavGraph[]): NavGraph {
  const nodes = graphs.flatMap((g) => g.nodes), ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: graphs.flatMap((g) => g.edges).filter((e) => ids.has(e.from) && ids.has(e.to)) };
}
