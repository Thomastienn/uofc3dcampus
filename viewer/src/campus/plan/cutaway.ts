// A floor's vector plan as the opened floor shows it: the spaces in the colours of key.ts, and the walls between them marked in the
// alpha channel, so that plans.ts can lay the same picture a second time at the top of the walls with only the walls in it.
import type { Color, PathPrimitive, Primitive } from "../../../../schema/floorplan";
import { kindOf } from "../../explore/indoor/surfaces/faces.ts";
import { inside, rings, toWorld } from "../../geometry.ts";
import { PILLAR_MAX } from "../building.ts";
import type { BuiltFloor } from "../scene";
import { FILL, ROOM, WALL } from "./key.ts";

/** Alpha of the walls; the floors are opaque and the page around the building is clear. */
export const WALL_ALPHA = 0.6;
/** `op`: how its stroke meets what is drawn already. */
export type Drawn = Primitive & { op?: GlobalCompositeOperation };

const rgb = (hex: string): Color => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Color;
const is = (c: Color | null, rgb: string) => !!c && c.map((v) => Math.round(v * 255)).join() === rgb;
/** The university's plans: one fill for each kind of space, the same on all floors, on a grey plate that shows through as the walls. */
const PLATE = "178,178,178", HALO = "255,255,255", EDGE = "110,110,110";
const SPACES = Object.entries({ room: "245,245,245", corridor: "255,252,240", stair: "255,163,0", elevator: "214,0,28", washroom: "65,143,222" });
const CUT = rgb("#4a5763"), OUTER = rgb("#26323c");
/** m from the nearest space or edge that still is wall; plate farther in is a part of the building the plan leaves unnamed. */
const THICK = 0.6;

/** The primitives to draw for floor f. Its text goes, as tags name the rooms and the buildings, but for the numbers no tag has. A page without a floor plate (a scan) stays as it is. */
export function cutaway(prims: Primitive[], f: Pick<BuiltFloor, "x" | "rooms">): Drawn[] {
  const m = 1 / f.x.mpp, paths = prims.filter((p) => p.kind === "path"), plates = paths.filter((p) => is(p.fill, PLATE));
  if (!plates.length) return prims;
  const kinds = new Map(paths.flatMap((p) => SPACES.flatMap(([kind, fill]) => (is(p.fill, fill) ? [[p, kind] as const] : []))));
  const names = new Set(f.rooms.map((r) => r[0])), numbers = prims.filter((p) => p.kind === "text").filter((p) => names.has(p.text.trim()));
  const line = (p: PathPrimitive, stroke: Color, width: number, op: GlobalCompositeOperation = "source-atop", strokeOpacity = 1): Drawn =>
    ({ ...p, fill: null, stroke, strokeOpacity, strokeWidth: width * m, dashes: "", lineJoin: 0, op });
  // one path of all outlines: strokes of their own would add up where they overlap
  const all = { ...plates[0], commands: [...plates, ...kinds.keys()].flatMap((p) => p.commands) };
  const walls = [...plates.map((p) => ({ ...p, fill: rgb(WALL), stroke: null })), line(all, CUT, 2 * THICK), ...plates.map((p) => line(p, OUTER, 0.5)),
    line(all, CUT, 2 * THICK, "destination-out", 1 - WALL_ALPHA)];

  function space(p: PathPrimitive, kind: string): Drawn[] {
    const outlines = rings(p.commands), label = numbers.find((t) => outlines.filter((r) => inside(t.origin, r)).length % 2)?.text;
    // an unnumbered hall is walked as a corridor
    const hall = kind === "room" && outlines.some((r) => kindOf({ kind, label, ring: r.map(([x, y]) => toWorld(f.x, x, y)) }) === "corridor");
    const pillars = outlines.filter((r) => [0, 1].every((i) => Math.max(...r.map((q) => q[i])) - Math.min(...r.map((q) => q[i])) < PILLAR_MAX * m));
    return [{ ...p, fill: rgb(FILL[hall ? "corridor" : kind] ?? ROOM), stroke: null }, // a pillar has no walls to carry a top: dark on the floor
      ...(pillars.length ? [{ ...p, fill: CUT, stroke: null, commands: pillars.flatMap((r) => r.map(([x, y], i): PathPrimitive["commands"][number] => [i ? "L" : "M", x, y])) }] : [])];
  }
  return [...walls, ...prims.flatMap((p): Drawn[] => {
    if (p.kind !== "path") return p.kind !== "text" || (/^\d{2,}[A-Z]*$/.test(p.text.trim()) && !names.has(p.text.trim())) ? [p] : [];
    if (is(p.fill, PLATE) || is(p.fill, HALO)) return [];
    const kind = kinds.get(p), edge = is(p.stroke, EDGE) ? [line(p, CUT, 0.06, "source-atop", 0.35)] : [];
    return kind ? [...space(p, kind), ...edge] : edge.length ? edge : [p];
  })];
}
