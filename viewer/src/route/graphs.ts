// The nav graphs scripts/build_graph.py writes, each fetched once, and a building's ways in read from them.
import type { NavGraph } from "../../../schema/floorplan";
import type { PoiRef } from "../ui/store";

/** NavGraph per building and "campus" (walkways, bridges) from scripts/build_graph.py, fetched once. */
const navs = new Map<string, Promise<NavGraph>>();
export const navGraph = (id: string) =>
  navs.get(id) ?? navs.set(id, fetch(`/graph/${id}.json`).then((r) => r.json()).catch((error) => {
    navs.delete(id); // A later teleport or route can retry after a dropped connection.
    throw error;
  })).get(id)!;

/** A graph without the straight walks over open floor (NavEdge.cut): its corridors and doors as the plan draws them, for what
 *  is placed along them. */
export const drawn = <G extends NavGraph | null>(g: G): G => (g && { ...g, edges: g.edges.filter((e) => !e.cut) });

/** A building's ways in: its ends of the campus graph's edges (doors onto walkways, links to the next building). */
export async function waysIn(b: { id: string; name: string }): Promise<PoiRef[]> {
  const [g, c] = await Promise.all([navGraph(b.id), navGraph("campus")]), at = new Map(g.nodes.map((n) => [n.id, n]));
  return [...new Set(c.edges.flatMap((e) => [e.from, e.to]))].flatMap((id) => {
    const n = at.get(id);
    return n ? [{ kind: "entrance" as const, name: b.name, sub: "Way in", x: n.point[0], z: n.point[1], floorId: n.floorId }] : [];
  });
}
