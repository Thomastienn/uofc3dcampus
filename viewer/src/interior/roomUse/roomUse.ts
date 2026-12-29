// Furniture of the rooms of one floor by their real use (recipes.ts: local/astra/rooms.json). Pure, run offline by bake.ts
// after the other interior passes: a room that already has furniture (tiered seating from tread lines, a place's authored
// fit-out, a photographed room) keeps it. Layouts are generic recipes from photos, nothing is surveyed. Visual only.
import type { Floor, NavGraph, Point, Prop } from "../../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../../geometry.ts";
import { obstacles, overlap, type Rect } from "../roomProps.ts";
import { fronts } from "./front.ts";
import { kit, type Fixture } from "./kit.ts";
import { benches, hoods, instructor, islands, stations } from "./labs.ts";
import { COUNTERS, CHAIRS, DRAFTING, EASELS, EXAM, MM, PC, plan, TABLES, TABLET, type FixtureName, type LayoutName, type RoomUse } from "./recipes.ts";
import { piecesProps, rows, type Fits, type Layout, type Piece, type Seat } from "./rows.ts";
import { arcs, dance, layoutTables, music } from "./studios.ts";
import { boardroom, pods, u } from "./tables.ts";

const LAYOUTS: Record<LayoutName, Layout> = {
  tables: (f, _, fits) => rows(f, TABLES, fits),
  counters: (f, _, fits) => rows(f, COUNTERS, fits),
  exam: (f, _, fits) => rows(f, EXAM, fits),
  tablet: (f, _, fits) => rows(f, TABLET, fits),
  chairs: (f, _, fits) => rows(f, CHAIRS, fits),
  boardroom,
  u,
  pods,
  benches,
  islands,
  pc: (f, _, fits) => rows(f, PC, fits),
  mm: (f, _, fits) => rows(f, MM, fits),
  // practice: around the pianist at the upright, a stand each; ensemble: stands shared by two; band and choral: risers 1.0 deep
  practice: arcs(1.0, 1.5, 1.2, 1),
  ensemble: arcs(1.2, 2.5, 1.2, 2),
  choir: arcs(1.2, 3.0, 1.0, 0),
  easels: (f, _, fits) => rows(f, EASELS, fits),
  drafting: (f, _, fits) => rows(f, DRAFTING, fits),
};
const FIXTURES: Record<FixtureName, Fixture> = { stations, hoods, instructor, music, dance, layout: layoutTables };
/** Seats of the capacity a layout must give to be taken over the next one. */
const ENOUGH = 0.75;
/** The same for the one photos show: the capacity is by the fire code, not by the chairs. */
const SEEN = 0.25;
/** Props that are part of the building, not furniture: a room holding only these is empty. */
const BUILT = new Set(["door", "entrance", "pillar", "washroom", "elevator"]);

/** Props of the floor's rooms whose use is known (`use(label)`), and the use of each room furnished. `taken`: the floor's props so far. */
export function roomUseProps(floor: Floor, x: Xform, graph: NavGraph | null, use: (label: string) => RoomUse | undefined, taken: Prop[]) {
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => ({ s, poly: s.polygon.map((p) => toWorld(x, p[0], p[1])) }));
  const { nodes, edges, standing } = obstacles(floor, graph, taken);
  const outdoors = (p: Point) => !spaces.some((o) => inside(p, o.poly));
  const furnished = taken.filter((p) => "x" in p && !BUILT.has(p.kind)) as (Prop & { x: number; z: number })[];
  const props: Prop[] = [], uses: string[] = [];
  for (const { s, poly } of spaces) {
    const room = s.label ? use(s.label) : undefined, p = plan(room);
    if (!p || furnished.some((t) => inside([t.x, t.z], poly))) continue;
    // its own doors: door nodes its graph node walks to
    const doors = edges.flatMap((e) => (e.from === s.id ? [e.to] : e.to === s.id ? [e.from] : []))
      .map((id) => nodes.get(id)!).filter((n) => n.kind === "door" || n.kind === "exit").map((n) => n.point);
    const f = fronts(poly, doors, outdoors, room!.look)[0].frame;
    const fitsRoom = standing(s.id, poly), used: Rect[] = [];
    const fits: Fits = (r, walk = true) => fitsRoom(r, 0, walk) && !used.some((o) => overlap(r, o));
    const take = (pc: Piece) => fits(pc.r) && !!used.push(pc.r);
    const wall = kit(f, p, doors, take), fixed = p.fixture ? FIXTURES[p.fixture](f, room!.cap, take) : [];
    let best: Seat[] = [];
    for (const name of p.seen ? [p.seen, ...p.layouts] : p.layouts) {
      const seats = LAYOUTS[name](f, room!.cap, fits).slice(0, room!.cap);
      if (seats.length > best.length) best = seats;
      if (best.length >= (name === p.seen ? SEEN : ENOUGH) * room!.cap) break;
    }
    if (!best.length && !fixed.length) continue;
    const desks = new Set(best.flatMap((t) => (t.desk ? [t.desk] : [])));
    props.push(...piecesProps([...wall, ...fixed, ...desks, ...best.map((t) => t.chair)] as Piece[]));
    uses.push(room!.use);
  }
  return { props, uses };
}
