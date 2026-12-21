import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import type { BuiltFloor } from "../../campus/scene";
import { inside } from "../../geometry.ts";
import type { Point, Start, World } from "../motion";
import { kindOf } from "./surfaces/faces.ts";
import { walk, ways } from "./walk.ts";

/** The space walked in. `room`: its number, for a room; `by`: the rooms whose doors a corridor passes here. */
export type Here = { name: string; room?: string; by?: string };
export type Amenity = "stair" | "elevator" | "washroom" | "exit";
/** The nearest of its kind by the walk: `metres` along it, and where to stand to face it, on `floor`. `by`: the stairs or
 *  elevator to take there from the floor walked. */
export type Near = { kind: Amenity; name: string; metres: number; floor: string; stand: Start; by?: string };
export type Mark = Point & { kind: Amenity };

const NAMES: Record<string, string> = { room: "Room", corridor: "Corridor", stair: "Stairs", elevator: "Elevator", washroom: "Washroom",
  service: "Service space", entrance: "Entrance", unknown: "Space", exit: "Exit" };
/** A shaft or service space by its number, whatever the plan draws it as. */
export const isShaft = (label: string) => /\d[UV]$/.test(label);
const named = (kind: string, label = "") => `${NAMES[isShaft(label) ? "service" : kind]} ${label}`.trim();
/** Metres a corridor's next doors may be away, by the walk. */
const BESIDE = 14;

/** Where a point of one floor is and what is near it by the walk, from the plan's spaces and the building's graph. */
export function whereabouts(f: BuiltFloor, graph: NavGraph, world: World) {
  const area = (x: number, z: number) => f.areas?.find((a) => inside([x, z], a.ring));
  const rooms = new Map(f.rooms.map((r) => [r[3], r])), links = ways(graph);
  const own = graph.nodes.filter((n) => n.floorId === f.id);
  const kinds = new Map<NavNode, Amenity>();
  for (const n of own) {
    if (n.kind === "stair" || n.kind === "elevator") kinds.set(n, n.kind);
    else if (n.kind === "space" && (rooms.get(n.id)?.[4] || area(...n.point)?.kind === "washroom")) kinds.set(n, "washroom");
  }
  for (const n of graph.nodes) if (n.kind === "exit" && n.out !== "emergency") kinds.set(n, "exit");

  function from({ x, z }: Point) {
    const near = own.map((n) => ({ n, m: Math.hypot(n.point[0] - x, n.point[1] - z) })).sort((a, b) => a.m - b.m);
    const seen = near.slice(0, 24).filter(({ n }) => world.boom(x, z, n.point[0] - x, n.point[1] - z) === 1);
    const on = seen.filter(({ n }) => !kinds.has(n)); // up to a stair in sight by the corridor before it
    return walk(links, on.length ? on : seen.length ? seen : near.slice(0, 1));
  }

  /** The space around p and, in a corridor, the rooms whose doors come first. Null in the wall between two spaces. */
  function at(p: Point): Here | null {
    const a = area(p.x, p.z);
    const kind = a && kindOf(a);
    if (!kind) return null;
    if (kind === "room" && !a.label) return { name: "Unnumbered space" };
    const name = named(kind, a.label);
    if (kind === "room") return { name, room: a.label };
    if (kind !== "corridor") return { name };
    const next = new Set<string>();
    for (const { n, m } of from(p)) {
      if (m > BESIDE || next.size > 1) break;
      if (n.kind !== "door") continue;
      for (const { to } of links.get(n)!) {
        const r = to.kind === "space" && !kinds.has(to) && rooms.get(to.id);
        if (r && !isShaft(r[0]) && next.size < 2) next.add(r[0]);
      }
    }
    return { name, by: next.size ? `by ${[...next].sort().join(" and ")}` : undefined };
  }

  /** The nearest of each kind. The exit can be on another floor. */
  function nearest(p: Point): Near[] {
    const found = new Map<Amenity, Near>();
    for (const { n, m, done } of from(p)) {
      const kind = kinds.get(n);
      if (!kind || found.has(kind)) continue;
      const path = [n];
      for (let o = done.get(n); o; o = done.get(o)) path.push(o);
      // Stand in the corridor before it, not in its doorway. A walk that starts inside it stands there.
      const i = Math.max(0, path.findIndex((o) => o.kind === "corridor" && o.floorId === n.floorId && Math.hypot(o.point[0] - n.point[0], o.point[1] - n.point[1]) > 1));
      const [x, z] = path[i].point, [u, v] = path[Math.max(0, i - 1)].point;
      const ride = path.find((o) => o.floorId === f.id)!; // the last on this floor
      found.set(kind, { kind, metres: Math.round(m), floor: n.floorId, stand: { x, z, bearing: Math.atan2(u - x, z - v) },
        name: named(kind, rooms.get(n.id)?.[0]), by: ride.floorId === n.floorId ? undefined : named(ride.kind, rooms.get(ride.id)?.[0]) });
      if (found.size === 4) break;
    }
    return [...found.values()];
  }

  const marks: Mark[] = own.filter((n) => kinds.has(n)).map((n) => ({ kind: kinds.get(n)!, x: n.point[0], z: n.point[1] }));
  return { at, nearest, marks };
}
