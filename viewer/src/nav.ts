import type { NavGraph, NavNode } from "../../schema/floorplan";
import { graph, landmarks, route } from "./alt.ts";

/** A room to route from or to: its space id, floor and world position. A map place has no id and floor "outdoor". */
export interface Place { id: string; floorId: string; x: number; z: number }

/** Route finder over one building's NavGraph: landmarks are built once here, each query is then fast.
 *  A place is its space's node, else (labelled corridors and map places have none) the nearest corridor or outdoor node on its floor.
 *  Returns null when a place has no node or the two are not connected. */
export function navigator(nav: NavGraph) {
  const idx = new Map(nav.nodes.map((n, i) => [n.id, i]));
  const g = graph(nav.nodes.length, nav.edges.map((e): [number, number, number] => [idx.get(e.from)!, idx.get(e.to)!, e.meters]));
  const lm = landmarks(g);
  const resolve = (p: Place) => {
    let best = idx.get(p.id), d = Infinity;
    if (best === undefined)
      nav.nodes.forEach((n, i) => {
        const e = Math.hypot(n.point[0] - p.x, n.point[1] - p.z);
        if ((n.kind === "corridor" || n.kind === "outdoor") && n.floorId === p.floorId && e < d) (best = i), (d = e);
      });
    return best;
  };
  return (from: Place, to: Place): { meters: number; nodes: NavNode[] } | null => {
    const s = resolve(from), t = resolve(to);
    if (s === undefined || t === undefined) return null;
    const r = route(g, lm, s, t);
    return r && { meters: r.cost, nodes: r.path.map((i) => nav.nodes[i]) };
  };
}

/** One graph from several (every building + campus.json); edges into graphs not given are dropped. */
export function merge(graphs: NavGraph[]): NavGraph {
  const nodes = graphs.flatMap((g) => g.nodes), ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: graphs.flatMap((g) => g.edges).filter((e) => ids.has(e.from) && ids.has(e.to)) };
}
