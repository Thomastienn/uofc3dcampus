import type { NavNode } from "../../../../../schema/floorplan";
import { doorHalf } from "../../../interior/planProps/props.ts";

/** The doorways the plan draws (graph doors with a `rot`), which Explore cuts open: an elevator's shaft is baked closed, and a
 *  scanned plan's walls run on past its doors. The graph's other doors cut nothing: they are open floor, where no wall
 *  stands, or a guess through a drawn wall, kept for routes only (PRODUCT.md: a door has a source or stays unknown).
 *  `links`: what each node leads to. */
export function doorways(nodes: NavNode[], links: Map<NavNode, NavNode[]>) {
  return nodes.filter(n => n.kind === "door" && n.rot != null).map(n => {
    const [a, b] = links.get(n)!.filter(v => v.kind !== "door");
    // Keep the order used by walkClip.door, including the one-sided case.
    return { x: n.point[0], z: n.point[1], rot: n.rot!, half: doorHalf(n.w), path: a && b ? [a, n, b] : a ? [a, n] : [n] };
  });
}
