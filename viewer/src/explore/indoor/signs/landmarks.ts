// The marks one steers by: over the doors of stairs, elevators and washrooms, and over the ways out.
import type { NavGraph } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import type { Face, Panel } from "./panels.ts";
import type { Icon } from "./pictograms.ts";
import { spaceDoors } from "./rooms.ts";

export interface Where { code: string; name: string; level: string }
/** "2" for level 02; B1 stays. */
export const floorNumber = (level: string) => level.replace(/^0+(?=.)/, "");
/** The floor number at full height beside the building. */
export const here = ({ code, name, level }: Where): Face =>
  ({ marks: [{ text: floorNumber(level) }], rows: [{ parts: [{ text: code }] }, { parts: [{ text: name }], size: 0.7 }] });

/** `boards` go flat over a door and `blades` stand out from the wall beside it, `other` where the first has no room; `frames` colour the doorway. */
export function landmarks(f: Pick<BuiltFloor, "id" | "rooms">, graph: NavGraph, where: Where, color: string) {
  const boards: Panel[] = [], blades: { at: Panel; other: Panel }[] = [], frames: Panel[] = [];
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const corridor = (id: string) => {
    for (const e of graph.edges) {
      const n = e.from === id ? nodes.get(e.to) : e.to === id ? nodes.get(e.from) : undefined;
      if (n?.kind === "corridor") return n;
    }
  };
  const seen: { icon: Icon; x: number; z: number }[] = [];
  for (const { door, kind, room } of spaceDoors(f, graph)) {
    const icon: Icon | undefined = kind === "stair" || kind === "elevator" ? kind : room?.[4] ? "washroom" : undefined;
    const from = icon && corridor(door.id);
    if (!icon || !from) continue;
    const { point: [x, z], w: width = 1 } = door, drawn = door.rot != null;
    const rot = door.rot ?? Math.atan2(from.point[0] - x, from.point[1] - z);
    const out = [Math.sin(rot), Math.cos(rot)], along = [Math.cos(rot), -Math.sin(rot)];
    const put = (a: number, o: number) => ({ x: x + a * along[0] + o * out[0], z: z + a * along[1] + o * out[1] });
    if (drawn) for (const s of [-1, 1]) frames.push({ ...put(s * (width / 2 + 0.12), 0.09), y: 0, rot, w: 0.14, h: 2.5, d: 0.02, color });
    // two cars or two doors side by side share a sign
    if (seen.some((o) => o.icon === icon && Math.hypot(o.x - x, o.z - z) < 3)) continue;
    seen.push({ icon, x, z });
    const word = { stair: "Stairs", elevator: "Elevator", washroom: "Washroom", exit: "Exit" }[icon], about = here(where);
    const front: Face = icon === "washroom" ? { marks: [{ icon }], rows: [{ parts: [{ text: word }] }] } : { marks: [{ icon }, ...about.marks!], rows: about.rows };
    boards.push({ ...put(0, drawn ? 0.11 : 0.3), y: 2.56, rot, w: icon === "washroom" ? 1.5 : 2.1, h: icon === "washroom" ? 0.4 : 0.56, d: 0.03, color, front });
    const face: Face = { marks: [{ icon }], rows: [] };
    const blade = (s: number): Panel => ({ ...put(s * (Math.max(width, 0.9) / 2 + 0.3), 0.42), y: 2.42, rot: rot + Math.PI / 2, w: 0.56, h: 0.56, d: 0.05, color, front: face, back: face });
    blades.push({ at: blade(1), other: blade(-1) });
  }
  return { boards, blades, frames };
}

/** Over each door out of the building, seen from inside. */
export function exitSigns(doors: { at: { x: number; z: number }; out: { x: number; z: number } }[], color: string): Panel[] {
  return doors.map(({ at, out }) => ({ x: at.x - 0.35 * out.x, z: at.z - 0.35 * out.z, y: 2.66, rot: Math.atan2(-out.x, -out.z), w: 1, h: 0.36, d: 0.04, color,
    front: { marks: [{ icon: "exit" }], rows: [{ parts: [{ text: "Exit" }] }] } }));
}
