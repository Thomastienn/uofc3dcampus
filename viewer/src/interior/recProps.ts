// Recreation fit-out from models/_interior/build_rec.py, driven by the room table below rather than data/places.json, since
// several facilities have no floor there. Pure, run offline by bake.ts. Visual only: navigation ignores it.
// Which room holds what is sourced; where things stand inside a room is generic. Only what stands there every day is
// modelled: no game nets, starting blocks or goals (docs/research/indoor-accuracy-rec.md).
// Sources (UCalgary, fetched 2026-12-02):
//  [map]     active-living.ucalgary.ca "Kinesiology Complex" main floor and basement maps (PDF)
//  [spaces]  kinesiology.ucalgary.ca/facility-spaces
//  [racquet] active-living.ucalgary.ca/facilities/racquet-centre, its 2026 map and "racquet-centre-update" (west side is fitness)
//  [fitness] active-living.ucalgary.ca/facilities/fitness-centres: 200 m track, functional equipment upstairs at its west end
//  [aquatic] active-living.ucalgary.ca/facilities/aquatic-centre
//  [oval]    en.wikipedia.org/wiki/Olympic_Oval
//  [climb]   outdoor-centre.ucalgary.ca/climbingbouldering-wall: "Our 13m indoor climbing wall", and its photos
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";
import { obb } from "./props.ts";

/** Footprint [across, deep] of each model, m. */
export const REC_SIZE: Record<string, [number, number]> = {
  rec_treadmills: [3.6, 2], rec_ellipticals: [3.6, 2], rec_bikes: [3.6, 1.4],
  rec_machines: [3.4, 2.6], rec_free: [3.4, 2.6], rec_func: [3.4, 2.6],
  rec_mirror: [2, 0.34], rec_barre: [2, 0.34], rec_boulder: [4, 2], rec_climb: [14, 1.9], rec_climb_top: [14, 1.5],
  rec_redgym: [32, 41.6], rec_goldgym: [23.4, 33.6], rec_jackgym: [43.2, 50], rec_squash: [6.3, 9.7], rec_racquet: [6, 12.1],
  rec_pool: [19, 51], rec_track: [80, 69], rec_oval: [82, 186], rec_gymnastics: [19, 34.4], rec_wrestling: [11, 21.6],
};

// m, models stand on the selected floor's plan overlay (campus/plans.ts), which would hide a court painted below it
const BASE = 0.12;

/** `at` and `dir`: a plan point and plan direction of the model's long axis, where the room's own box would not do. */
export type Spot = { floor: string; room: string } & (
  | { model: string; at?: Point; dir?: Point; loose?: boolean } // one model in the room; loose: its corners may leave the polygon
  | { fill: string[]; area?: { at: Point; dir: Point; w: number; d: number } } // as many equipment zones as fit (area in m)
  | { wall: string } // a module repeated along the long wall away from the door
  | { seats: Point }); // spectator rows, `seats` = plan direction away from what they watch

const each = (floor: string, rooms: string, what: object) => rooms.split(" ").map((room) => ({ floor, room, ...what }) as Spot);
/** One straight row of a module along KNB 154 (plan point `at`, `d` m deep), facing its south-west window wall. */
const row = (model: string, at: Point, d: number): Spot => ({ floor: "KNB/F01", room: "154", fill: [model], area: { at, dir: [-0.866, 0.5], w: 44, d } });

export const REC: Spot[] = [
  // gyms [map, spaces]
  { floor: "KNA/F01", room: "110", model: "rec_redgym", at: [469.1, 403], dir: [0.866, -0.5] },
  { floor: "KNA/F01", room: "109", model: "rec_goldgym" },
  { floor: "KNB/FB1", room: "60", model: "rec_jackgym" },
  // aquatic centre [map, aquatic]; the tank is the basement rectangle KNA/FB1 72V (51 x 18 m), here in F01 plan points
  { floor: "KNA/F01", room: "171", model: "rec_pool", at: [271.5, 392.6], dir: [0.5, 0.866] },
  { floor: "KNA/F02", room: "271", seats: [0.866, -0.5] }, // viewing area upstairs [map, aquatic photo]: the only upper room along the pool
  // racquet centre [racquet]: SQ1-5 = 160-164, SQ6-7 = 169-168, racquetball 3-1 = 167-165, matched by size and order
  ...each("KNB/F01", "160 161 162 163 164 168 169", { model: "rec_squash" }),
  ...each("KNB/F01", "165 166 167", { model: "rec_racquet" }),
  // its former west courts, now strength space [racquet]; the plan still draws their walls
  ...each("KNB/F01", "170 171 172 173 174 175 176 177", { fill: ["rec_free", "rec_machines"] }),
  // fitness [map, fitness, spaces]
  // main floor [fitness photos]: long rows of one cardio machine facing the south-west windows, a walkway, then strength
  row("rec_treadmills", [373.5, 288.6], 2), row("rec_ellipticals", [381.1, 284.2], 2), row("rec_ellipticals", [388.7, 279.8], 2),
  row("rec_bikes", [395.5, 275.9], 1.4), row("rec_machines", [404.4, 270.8], 2.6), row("rec_free", [413.5, 265.5], 2.6),
  { floor: "KNA/F01", room: "109A", fill: ["rec_func"] }, // Gold Fitness Alcove: functional and circuit
  { floor: "KNA/FB1", room: "17", fill: ["rec_free"] }, // High Performance weight room [spaces photo]
  // 200 m track around the opening over Jack Simpson, and the functional area at its west end [fitness]
  { floor: "KNB/F02", room: "260", model: "rec_track", at: [329, 344], dir: [0, 1], loose: true },
  { floor: "KNB/F02", room: "260", fill: ["rec_func", "rec_free"], area: { at: [226.6, 403.5], dir: [0.495, 0.869], w: 7.6, d: 26 } },
  // gymnastics, climbing, bouldering, wrestling [map]
  { floor: "KNB/FB1", room: "92", model: "rec_gymnastics", at: [157.5, 326], dir: [-0.485, -0.875] },
  // the 13 m roped wall [climb]: its lower storey in 80A and the rest in the open room above, on one line
  { floor: "KNB/FB1", room: "80A", model: "rec_climb", at: [341.27, 472.56], dir: [0.866, -0.5], loose: true },
  { floor: "KNB/F01", room: "180O", model: "rec_climb_top", at: [313.01, 487.81], dir: [0.866, -0.5], loose: true },
  { floor: "KNA/FB1", room: "62", wall: "rec_boulder" }, // [map] draws it unnumbered; its strip, end stair and neighbours match this room
  { floor: "KNA/FB1", room: "13", model: "rec_wrestling", at: [383.9, 404.2], dir: [-0.5, -0.866] },
  // studios with mirrored walls, and barres in the auxiliary studio [spaces]
  { floor: "KNA/F01", room: "117", wall: "rec_barre" },
  ...each("KNA/F01", "163 170", { wall: "rec_mirror" }),
  { floor: "KNB/FB1", room: "70", wall: "rec_mirror" },
  // Olympic Oval ice level [oval]
  { floor: "OO/FB1", room: "70", model: "rec_oval", loose: true },
];

/** A recreation place whose room the table above fits out (or a studio, court corridor or training room, which has no
 *  service desk [spaces photos, racquet map]), so placeProps only hangs its name. */
export const isRec = (p: Place) => p.kind === "gym" && /gym$|fitness|climbing|bouldering|aquatic|oval|gymnastics|studio|wrestling|racquet/i.test(p.name);

/** As in placeProps: origin (x, z), local +z = unit (ux, uz), local x = (uz, -ux). */
interface Frame { x: number; z: number; ux: number; uz: number }
const world = (f: Frame, a: number, c: number): Point => [f.x + a * f.uz + c * f.ux, f.z - a * f.ux + c * f.uz];
const r2 = (v: number) => Math.round(v * 100) / 100;
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

export function recProps(floor: Floor, x: Xform, graph: NavGraph | null, table: Spot[] = REC): Prop[] {
  const spots = table.filter((s) => s.floor === floor.id);
  if (!spots.length) return [];
  const nodes = graph?.nodes.filter((n) => n.floorId === floor.id) ?? [];
  const doors = nodes.filter((n) => n.kind === "door" || n.kind === "exit").map((n) => n.point);
  const ways = [...doors, ...nodes.filter((n) => n.kind === "corridor").map((n) => n.point)];

  const at = (p: Point, dir: Point): Frame => {
    const [px, pz] = toWorld(x, p[0], p[1]), [ox, oz] = toWorld(x, 0, 0), [qx, qz] = toWorld(x, dir[0], dir[1]);
    const l = Math.hypot(qx - ox, qz - oz);
    return { x: px, z: pz, ux: (qx - ox) / l, uz: (qz - oz) / l };
  };
  /** The room's box with its long side across (local x) or deep (local z), local +z toward the nearest door or corridor. */
  const boxed = (poly: Point[], longDeep: boolean) => {
    const b = obb(poly), turn = b.d >= b.w !== longDeep;
    let [ux, uz] = turn ? [b.uz, -b.ux] : [b.ux, b.uz];
    const [w, d] = turn ? [b.d, b.w] : [b.w, b.d];
    const far = (p: Point) => Math.hypot(p[0] - b.x, p[1] - b.z);
    const to = [...ways].sort((p, q) => far(p) - far(q))[0];
    if (to && (to[0] - b.x) * ux + (to[1] - b.z) * uz < 0) (ux = -ux), (uz = -uz);
    return { f: { x: b.x, z: b.z, ux, uz }, w, d };
  };
  /** Model at (a, c) of frame f; null if a poly is given and the footprint leaves it. */
  const item = (model: string, f: Frame, a: number, c: number, poly: Point[] | null): Prop | null => {
    const [px, pz] = world(f, a, c), g = { ...f, x: px, z: pz }, [w, d] = REC_SIZE[model], k = w / 2 - 0.1, j = d / 2 - 0.1;
    if (poly && ![[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].every(([s, t]) => inside(world(g, s * k, t * j), poly))) return null;
    return { kind: "item", model, x: r2(px), z: r2(pz), y: BASE, rot: Math.round(Math.atan2(f.ux, f.uz) * 1000) / 1000 };
  };
  /** Equipment zones, packed row by row with an aisle between them, clear of doors; the models take turns. */
  const pack = (models: string[], f: Frame, w: number, d: number, poly: Point[]) => {
    const [mw, md] = REC_SIZE[models[0]], gap = area(poly) > 200 ? 0.8 : 0.2, got: { a: number; c: number; p: Prop }[] = [];
    for (let c = md / 2 - d / 2; c <= d / 2 - md / 2 + 0.01; c += 0.2)
      for (let a = mw / 2 - w / 2; a <= w / 2 - mw / 2 + 0.01; a += 0.2) {
        if (got.some((g) => Math.abs(a - g.a) < mw + gap && Math.abs(c - g.c) < md + gap)) continue;
        if (doors.some(([px, pz]) => Math.abs((px - f.x) * f.uz - (pz - f.z) * f.ux - a) < mw / 2 + 0.7 && Math.abs((px - f.x) * f.ux + (pz - f.z) * f.uz - c) < md / 2 + 0.7)) continue;
        const p = item(models[got.length % models.length], f, a, c, poly);
        if (p) got.push({ a, c, p });
      }
    return got.map((g) => g.p);
  };

  const out: Prop[] = [];
  const add = (p: Prop | null) => void (p && out.push(p));
  for (const s of spots) {
    const poly = floor.spaces.filter((q) => q.label === s.room && q.polygon.length > 2)
      .map((q) => q.polygon.map((p) => toWorld(x, p[0], p[1]))).sort((a, b) => area(b) - area(a))[0];
    if (!poly) continue;
    if ("model" in s) {
      const f = s.at && s.dir ? at(s.at, s.dir) : boxed(poly, true).f;
      add(item(s.model, f, 0, 0, s.loose ? null : poly));
    } else if ("fill" in s) {
      if (s.area) out.push(...pack(s.fill, at(s.area.at, s.area.dir), s.area.w, s.area.d, poly));
      else {
        const [p, q] = [false, true].map((deep) => { const r = boxed(poly, deep); return pack(s.fill, r.f, r.w, r.d, poly); });
        out.push(...(q.length > p.length ? q : p));
      }
    } else if ("wall" in s) {
      const { f, w, d } = boxed(poly, false), [mw, md] = REC_SIZE[s.wall], n = Math.floor((w - 0.2) / mw);
      // the box reaches the outermost jog: step off its wall until the row fits best
      const rows = [0.05, 0.35, 0.65].map((o) => Array.from({ length: n }, (_, i) => item(s.wall, f, (i - (n - 1) / 2) * mw, -d / 2 + md / 2 + o, poly)).filter((p) => p !== null));
      out.push(...rows.reduce((a, b) => (b.length > a.length ? b : a)));
    } else {
      const { f, w } = boxed(poly, false), back = at([0, 0], s.seats), rot = Math.round(Math.atan2(back.ux, back.uz) * 1000) / 1000;
      for (const k of [0, 1])
        out.push({ kind: "seating", x: r2(f.x + back.ux * (k - 0.5)), z: r2(f.z + back.uz * (k - 0.5)), rot, w: r2(Math.min(40, w - 4)), d: 0.9, y: r2(BASE + 0.35 * k) });
    }
  }
  return out;
}
