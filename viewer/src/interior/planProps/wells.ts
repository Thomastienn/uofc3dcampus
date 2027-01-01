// The stairs of a building that climb to a floor above, from its plans and NavGraph. Pure, run offline by bake.ts.
import type { BoxProp, Floor, NavGraph, Point } from "../../../../schema/floorplan";
import { inside, rings, toWorld, type Xform } from "../../geometry.ts";
import { flights } from "./flights.ts";
import { dist, mid, prop, type Seg } from "./shapes.ts";
import { climbs, stairProp, type Well } from "./stairs.ts";

/** Segments of a floor's stair-layer lines, world metres, with the primitive each is of. */
export function stairLines(floor: Floor, x: Xform): { s: Seg; id: string }[] {
  const prims = new Map(floor.primitives.map((p) => [p.id, p]));
  return floor.features.filter((f) => f.kind === "stair_lines").flatMap((f) => f.shapeIds).flatMap((id) => {
    const p = prims.get(id);
    if (p?.kind !== "path") return [];
    return rings(p.commands).flatMap((r) => {
      if (r.length > 3 && Math.hypot(r[0][0] - r.at(-1)![0], r[0][1] - r.at(-1)![1]) < 1e-3) return []; // closed: a newel post, not a tread
      return r.slice(1).map((q, i) => ({ s: [toWorld(x, r[i][0], r[i][1]), toWorld(x, q[0], q[1])] as Seg, id }));
    });
  });
}

const FOOT = 1; // m, a stair's space on one floor goes at most this far past the larger one above that it is a part of
export const SILL = 0.3; // m, how far treads are drawn past a stair's outline
const PASSAGE = 0.9; // m, narrowest pair of treads on a landing taken for a flight

/** Every stair space of a building, by id, with what its plan draws in it. at: each floor's place on the map. */
export function readWells(floors: Floor[], at: Record<string, Xform>, graph: NavGraph): Map<string, Well> {
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));
  const up = new Map(graph.edges.filter((e) => e.kind === "stair").map((e) => [e.from, e.to]));
  const walks = graph.edges.filter((e) => e.kind === "walk").flatMap((e) => [[e.from, e.to], [e.to, e.from]]);
  // a guessed door into a room is the room's way out, not where people come to the stair
  const rooms = new Set(walks.filter(([a, b]) => nodes.get(a)?.guess && nodes.get(b)?.kind === "space").map(([a]) => a));
  const doors = new Map<string, Point[]>();
  for (const [a, b] of walks) if (nodes.get(a)?.kind === "stair" && nodes.has(b) && !rooms.has(b)) doors.set(a, [...(doors.get(a) ?? []), nodes.get(b)!.point]);
  const wells = new Map<string, Well>();
  const drawn = floors.filter((f) => at[f.id]).map((f) => ({
    lines: stairLines(f, at[f.id]).map((l) => l.s),
    spaces: f.spaces.filter((s) => s.kind === "stair" && s.polygon.length > 2).map((s) => ({ id: s.id, poly: s.polygon.map((p) => toWorld(at[f.id], p[0], p[1])) })),
  }));
  const polys = new Map(drawn.flatMap((f) => f.spaces).map((s) => [s.id, s.poly]));
  const treaded = new Set(drawn.flatMap(({ lines, spaces }) => spaces.filter((s) => flights(lines.filter((l) => inside(mid(l), s.poly))).length)).map((s) => s.id));
  for (const { lines, spaces } of drawn) {
    const free = lines.filter((l) => !spaces.some((s) => inside(mid(l), s.poly)));
    for (const { id, poly: own } of spaces) {
      // a stair over other rooms: its space here is only its foot, the plan draws the rest over them, in the space the floor above has for it
      const over = polys.get(up.get(id)!), part = over && !treaded.has(up.get(id)!) && own.every((p) => inside(p, over) || dist(p, [...over, over[0]]) < FOOT);
      const past = part ? free.filter((l) => inside(mid(l), over) || dist(mid(l), [...over, over[0]]) < SILL) : [], poly = flights(past).length ? over! : own;
      const within = lines.filter((l) => inside(mid(l), own)), whole = poly === over && [...within, ...past], all = flights(whole || within, 2);
      wells.set(id, { id, poly, doors: doors.get(id) ?? [], flights: all.filter((q) => q.n > 2), small: all.filter((q) => q.n === 2 && q.w > PASSAGE), up: up.get(id), ...(whole && { over: whole }) });
    }
  }
  // stairs read by eye (data/graph_manual.json) have no outline
  for (const { up: id } of [...wells.values()]) if (id && !wells.has(id)) wells.set(id, { id, poly: [], doors: doors.get(id) ?? [], flights: [], small: [], up: up.get(id) });
  return wells;
}

/** What stands in each stair space a stair joins, by space id: the stair up from it, or on the top floor the treads of the flights
 * that come up to it and of what is beside them, flat. at: each floor's place on the map. */
export function stairWells(floors: Floor[], at: Record<string, Xform>, graph: NavGraph): Map<string, BoxProp[]> {
  const wells = readWells(floors, at, graph), out = new Map<string, BoxProp[]>();
  for (const [id, c] of climbs([...wells.values()])) {
    const w = wells.get(id)!, above = wells.get(w.up!)!;
    if (!c.run.length || !w.poly.length) continue;
    const stair = stairProp(w, c);
    out.set(id, [stair]);
    if (!above.up && above.poly.length) out.set(above.id, c.run.filter((f, i) => inside([f.x, f.z], above.poly) && !c.run.slice(0, i).some((g) => g.x === f.x && g.z === f.z)).map((f) => prop("steps", f, { treads: f.n }))
      .concat((stair.tiers ?? []).map(({ beside, n, ...t }) => ({ ...t, kind: "steps", treads: n }))));
  }
  return out;
}
