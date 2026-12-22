// Room numbers at the doors: a plate over each, and a small blade out over the corridor that is read from down the hall.
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { faceWidth, type Panel } from "./panels.ts";

const PLATE = 0.122, WALL = 0.09; // m from the middle of the doorway to the face of the door's head, and to the wall's

/** The documented doors between a space and a corridor. */
export function spaceDoors(f: Pick<BuiltFloor, "id" | "rooms">, graph: NavGraph) {
  const nodes = new Map(graph.nodes.filter((n) => n.floorId === f.id).map((n) => [n.id, n])), taken = new Set<string>();
  const rooms = new Map(f.rooms.map((r) => [r[3], r]));
  return graph.edges.flatMap((e) => {
    const a = nodes.get(e.from), b = nodes.get(e.to), door = a?.kind === "door" ? a : b, space = door === a ? b : a;
    const id = door === a ? e.to : e.from;
    if (e.room || door?.kind !== "door" || taken.has(door.id) || space?.kind === "corridor" || !space && !rooms.has(id)) return [];
    taken.add(door.id);
    return [{ door, kind: space?.kind ?? "space", room: rooms.get(id) }];
  });
}

/** `use`: what a room is for, if known. */
export function roomSigns(f: Pick<BuiltFloor, "id" | "rooms">, graph: NavGraph, color: string, use: (room: string) => string | undefined = () => undefined) {
  const plates: Panel[] = [], blades: Panel[] = [];
  for (const { door: { point: [x, z], rot, w: width = 0.9 }, kind, room } of spaceDoors(f, graph)) {
    if (kind !== "space" || !room || room[4] || rot == null) continue;
    const text = room[0], known = use(text), out = [Math.sin(rot), Math.cos(rot)], along = [Math.cos(rot), -Math.sin(rot)];
    plates.push({ x: x + PLATE * out[0], z: z + PLATE * out[1], y: 2.215, rot, w: Math.min(Math.max(width, 0.8), known ? 1.1 : 0.62), h: 0.27, d: 0.02, color,
      front: { rows: [{ parts: [{ text }] }, ...(known ? [{ parts: [{ text: known }], size: 0.6 }] : [])] } });
    const face = { rows: [{ parts: [{ text }] }] }, h = 0.18, w = faceWidth(face, h) + 0.03, side = width / 2 - 0.05, off = WALL + 0.02 + w / 2;
    blades.push({ x: x - side * along[0] + off * out[0], z: z - side * along[1] + off * out[1], y: 2.52, rot: rot + Math.PI / 2, w, h, d: 0.03, color, front: face, back: face });
  }
  return { plates, blades };
}
