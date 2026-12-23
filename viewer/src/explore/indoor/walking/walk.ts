import type { NavGraph, NavNode } from "../../../../../schema/floorplan";

/** Added for a card door or a way through a room: taken only when there is no other. Longer than any walk in a building. */
const AVOID = 10000;
type Links = Map<NavNode, { to: NavNode; m: number; cost: number }[]>;

/** Every node of a building with the ways on from it: `m` metres to walk, `cost` to choose by. */
export function ways(graph: NavGraph): Links {
  const links: Links = new Map(graph.nodes.map((n) => [n, []])), nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  for (const e of graph.edges) {
    const a = nodes.get(e.from), b = nodes.get(e.to);
    if (!a || !b) continue;
    // A storey's 4 m of rise count as 8 m of walking, and calling an elevator as 15.
    const m = e.meters, cost = m + 2 * Math.abs(e.rise ?? 0) + (e.kind === "elevator" ? 15 : 0) + (e.locked || e.room ? AVOID : 0);
    links.get(a)!.push({ to: b, m, cost });
    links.get(b)!.push({ to: a, m, cost });
  }
  return links;
}

/** Every node by the walk from the seeds (a node and the metres to it), nearest first: `m` metres walked, and the node before each one done. */
export function* walk(links: Links, seeds: Iterable<{ n: NavNode; m: number }>) {
  const open = new Map([...seeds].map(({ n, m }) => [n, { d: m, m, from: undefined as NavNode | undefined }]));
  const done = new Map<NavNode, NavNode | undefined>();
  while (open.size) {
    // shortcut: a scan per step, fine for a building's few hundred nodes; a heap if a walk ever covers the campus
    let n!: NavNode, d = Infinity;
    for (const [o, v] of open) if (v.d < d) n = o, d = v.d;
    const { from, m } = open.get(n)!;
    open.delete(n);
    done.set(n, from);
    yield { n, m, done };
    for (const e of links.get(n)!)
      if (!done.has(e.to) && d + e.cost < (open.get(e.to)?.d ?? Infinity)) open.set(e.to, { d: d + e.cost, m: m + e.m, from: n });
  }
}
