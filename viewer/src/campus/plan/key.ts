// The colours and signs of a floor plan: the map's opened floor (cutaway.ts, tags.ts) and Explore's floor map (explore/indoor/plan.ts) share them.
import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import type { BuiltFloor } from "../scene";

/** The plan's own colours, the corridor's cream deeper so that it reads at a small size. */
export const FILL: Record<string, string> = { corridor: "#ffeebc", stair: "#ffa927", elevator: "#d92c3c", washroom: "#5b9fe0", service: "#d5d9db" };
/** `WALL`: between the spaces; also a part of the building the plan leaves unnamed. */
export const ROOM = "#ffffff", WALL = "#98a2a9";

export type Amenity = "stair" | "elevator" | "washroom" | "exit";
/** Lucide's stairs, elevator, toilet and log-out, on a tile in the colour of the sign. */
export const ICONS: Record<Amenity, [string, string]> = {
  stair: ["#a85400", "M2 21h4a1 1 0 0 0 1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 0 1-1v-3a1 1 0 0 1 1-1h3a1 1 0 0 0 1-1V7a1 1 0 0 1 1-1h4M5 3h4v4M9 3 3 9"],
  elevator: ["#b3132a", "m7 9 5-6 5 6M7 15l5 6 5-6"],
  washroom: ["#1666b5", "M7 12h13a1 1 0 0 1 1 1 5 5 0 0 1-5 5h-.598a.5.5 0 0 0-.424.765l1.544 2.47a.5.5 0 0 1-.424.765H5.402a.5.5 0 0 1-.424-.765L7 18M8 18a5 5 0 0 1-5-5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8"],
  exit: ["#177a3c", "m16 17 5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"],
};

/** A shaft or service space by its number, whatever the plan draws it as. */
export const isShaft = (label: string) => /\d[UV]$/.test(label);

/** The graph's nodes that are stairs, elevators or washrooms of floor f, and the building's exits on every floor. */
export function amenities(f: Pick<BuiltFloor, "id" | "rooms" | "areas">, graph: NavGraph) {
  const washrooms = new Set(f.rooms.filter((r) => r[4]).map((r) => r[3])), kinds = new Map<NavNode, Amenity>();
  for (const n of graph.nodes) {
    if (n.kind === "exit" && n.out !== "emergency") kinds.set(n, "exit");
    if (n.floorId !== f.id) continue;
    if (n.kind === "stair" || n.kind === "elevator") kinds.set(n, n.kind);
    else if (n.kind === "space" && (washrooms.has(n.id) || f.areas?.find((a) => inside(n.point, a.ring))?.kind === "washroom")) kinds.set(n, "washroom");
  }
  return kinds;
}
