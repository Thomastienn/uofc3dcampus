// What rooms look like in photos of them (data/interiors/looks/<building>.json, read by eye off UCalgary's Classroom Search Tool;
// scripts/room_looks.py says what each field means). Run offline by bake.ts: which way each room faces, and its furniture's colours.
import type { Floor, NavGraph, Point, Prop } from "../../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../../geometry.ts";
import { obstacles } from "../roomProps.ts";
import { fronts, type Seen } from "./front.ts";

export type WallKind = "paint" | "block" | "brick" | "boards" | "panel" | "concrete";
export type FloorKind = "carpet" | "vinyl" | "tile" | "poured" | "terrazzo" | "wood";
export type CeilingKind = "tiles" | "open" | "smooth" | "slats" | "coffers";
/** `rail`: a chair rail's colour, `dado`: that of the wall under it. */
export interface WallLook { kind: WallKind; color: string; rail?: string; dado?: string }
export type Side = "front" | "back" | "left" | "right";
export interface Look extends Seen {
  /** `all`: those that no side names. */
  walls?: { all: WallLook } & Partial<Record<Side, WallLook>>;
  floor?: { kind: FloorKind; color: string };
  ceiling?: { kind: CeilingKind; color: string };
  table?: string;
  chair?: string;
  boards?: "white" | "black" | "green" | "both" | "none";
  lamps?: "panels" | "strips" | "spots";
  /** `rows`: of the desks UCalgary lists for the room. */
  layout?: "rows" | "pods" | "u" | "boardroom" | "tiered";
}
/** As the app draws it: `faces`, the unit vector to its front wall, and no furniture (that is in the props). */
export type RoomLook = Pick<Look, "walls" | "floor" | "ceiling" | "lamps" | "windows"> & { faces: Point };

const TABLES = new Set(["rm_table2", "rm_counter", "rm_exam", "rm_boardtable"]);
/** `p` in the colours of the photos. */
function coloured(p: Prop, { table, chair, boards }: Look): Prop {
  if (p.kind === "seating") return chair ? { ...p, c: chair } : p;
  if (p.kind !== "item") return p;
  if (p.model === "rm_chair") return chair ? { ...p, c: chair } : p;
  if (TABLES.has(p.model)) return table ? { ...p, c: table } : p;
  if (p.model === "rm_board" && (boards === "black" || boards === "green")) return { ...p, model: "rm_blackboard" };
  return p;
}

/** The floor's photographed rooms as drawn, by label, and its props with their furniture in its own colours. */
export function roomLooks(floor: Floor, x: Xform, graph: NavGraph | null, looks: Record<string, Look>, props: Prop[]) {
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => ({ s, poly: s.polygon.map((p) => toWorld(x, p[0], p[1])) }));
  const { nodes, edges } = obstacles(floor, graph, []), rooms: Record<string, RoomLook> = {};
  const out = [...props];
  for (const { s, poly } of spaces) {
    const label = s.label?.toUpperCase(), look = label ? looks[label] : undefined;
    if (!look) continue;
    const mine = out.flatMap((p, i) => ("x" in p && inside([p.x, p.z], poly) ? [i] : []));
    const doors = edges.flatMap((e) => (e.from === s.id ? [e.to] : e.to === s.id ? [e.from] : []))
      .map((id) => nodes.get(id)!).filter((n) => n.kind === "door" || n.kind === "exit").map((n) => n.point);
    // rows of seats that the plan draws say it best: they rise away from the front
    const row = mine.map((i) => out[i]).find((p) => p.kind === "seating");
    const faces = fronts(poly, doors, (p) => !spaces.some((o) => inside(p, o.poly)), look).map(({ frame }) => frame);
    const front = row && "rot" in row ? faces.sort((a, b) => (a.fx - b.fx) * Math.sin(row.rot) + (a.fz - b.fz) * Math.cos(row.rot))[0] : faces[0];
    const r3 = (v: number) => Math.round(v * 1000) / 1000;
    rooms[label!] = { walls: look.walls, floor: look.floor, ceiling: look.ceiling, lamps: look.lamps, windows: look.windows, faces: [r3(front.fx), r3(front.fz)] };
    for (const i of mine) out[i] = coloured(out[i], look);
  }
  return { rooms, props: out };
}
