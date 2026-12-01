import type { NavEdge, NavGraph, NavNode } from "../../../schema/floorplan";
import { graph, landmarks, route, type Graph, type Landmarks } from "./alt.ts";

/** A room to route from or to: its space id, floor and world position. A map place has no id and floor "outdoor". */
export interface Place { id: string; floorId: string; x: number; z: number }

/** How routes are priced: best = shortest with corridors and stairs preferred, accessible = no stairs or steps, indoor = outdoors costs 3x. */
export type Profile = "best" | "accessible" | "indoor";

const ROOM_X = 3; // per metre walked through a room, relative to a corridor
const STAIR = 12 / 4, LIFT = 20 / 4; // per metre of rise: a 4 m storey by stairs costs 12 m, by elevator 20 m (with the wait)
const OUT_X = 3; // per outdoor metre on the indoor profile

/** Edge cost on a profile; null = not usable. Stairs and elevators cost their rise only. */
function cost(e: NavEdge, outdoor: boolean, p: Profile): number | null {
  if (p === "accessible" && !e.accessible) return null;
  const c = e.kind === "stair" ? STAIR * Math.abs(e.rise ?? 0) : e.kind === "elevator" ? LIFT * Math.abs(e.rise ?? 0) : e.room ? ROOM_X * e.meters : e.meters;
  return p === "indoor" && outdoor ? OUT_X * c : c;
}

/** Route finder over one NavGraph: landmarks are built per profile on its first query, each query is then fast.
 *  A place is its space's node, else (labelled corridors and map places have none) the nearest corridor or outdoor node on its floor.
 *  Returns the true walking length (`meters`) and the profile's `cost`, or null when a place has no node or the two are not connected. */
export function navigator(nav: NavGraph) {
  const idx = new Map(nav.nodes.map((n, i) => [n.id, i]));
  const ends = nav.edges.map((e) => [idx.get(e.from)!, idx.get(e.to)!]);
  const outdoor = ends.map(([a, b]) => nav.nodes[a].floorId === "outdoor" || nav.nodes[b].floorId === "outdoor");
  const priced = new Map<Profile, { g: Graph; lm: Landmarks; edge: number[] }>();
  const of = (p: Profile) => {
    let r = priced.get(p);
    if (!r) {
      const edge: number[] = [], w: [number, number, number][] = [];
      nav.edges.forEach((e, i) => {
        const c = cost(e, outdoor[i], p);
        if (c !== null) edge.push(i), w.push([ends[i][0], ends[i][1], c]);
      });
      const g = graph(nav.nodes.length, w);
      priced.set(p, (r = { g, lm: landmarks(g), edge }));
    }
    return r;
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
  return (from: Place, to: Place, profile: Profile): { meters: number; cost: number; nodes: NavNode[] } | null => {
    const s = resolve(from), t = resolve(to);
    if (s === undefined || t === undefined) return null;
    const { g, lm, edge } = of(profile);
    const r = route(g, lm, s, t);
    return r && { meters: r.edges.reduce((m, e) => m + nav.edges[edge[e]].meters, 0), cost: r.cost, nodes: r.path.map((i) => nav.nodes[i]) };
  };
}

/** One graph from several (every building + campus.json); edges into graphs not given are dropped. */
export function merge(graphs: NavGraph[]): NavGraph {
  const nodes = graphs.flatMap((g) => g.nodes), ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: graphs.flatMap((g) => g.edges).filter((e) => ids.has(e.from) && ids.has(e.to)) };
}
