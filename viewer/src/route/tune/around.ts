// Buildings the user wants the route to go round: the walks into and out of them, for the route finder to price higher (nav.ts AROUND).
import type { NavEdge, NavGraph } from "../../../../schema/floorplan";

const building = (node: string) => node.split("/")[0];
/** Every edge of nav with one end in one of these buildings. */
export const aroundEdges = (nav: NavGraph, ids: string[]): Set<NavEdge> =>
  new Set(ids.length ? nav.edges.filter(({ from, to }) => { const a = building(from), b = building(to); return a !== b && (ids.includes(a) || ids.includes(b)); }) : []);
