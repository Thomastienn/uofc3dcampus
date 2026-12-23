// Seats in the halls and open areas: the benches, couches, chairs, stools and cubicles the university's Study Spaces list has there, with
// their number (data/places.json). The list gives a point or the hall, so the exact place, along the nearest walls, and the look are a GUESS.
// A row that names no furniture ("Hallway") gets none. Pure, run offline by bake.ts.
import type { Floor, NavGraph, Point, Prop } from "../../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../../geometry.ts";
import type { Place } from "../../map/places/places.ts";
import { gap, obstacles, overlap, type Rect } from "../roomProps.ts";

/** One seat unit against a wall: its footprint with the room to sit down, how far to the next, and its parts, `out` from the wall. */
interface Unit { w: number; d: number; step: number; seats: number; parts: { model: string; across?: number; out: number; turn?: true; y?: number; w?: number; h?: number; d?: number; c?: string }[] }
const PANEL = "#8a6f52", CLOTH = "#4f6470", CHAIR = "#2a2a2c";
const UNITS: [RegExp, Unit][] = [
  [/couch|booth/i, { w: 1.8, d: 0.85, step: 2.1, seats: 3, parts: [{ model: "paint", out: 0.45, w: 1.8, h: 0.43, d: 0.8, c: CLOTH }, { model: "paint", out: 0.14, y: 0.43, w: 1.8, h: 0.38, d: 0.18, c: CLOTH }] }],
  [/bench/i, { w: 1.2, d: 0.42, step: 1.3, seats: 2, parts: [{ model: "rc_bench", out: 0.22 }] }],
  [/cubicle/i, { w: 0.96, d: 1.25, step: 0.96, seats: 1, parts: [
    { model: "paint", out: 0.04, w: 0.96, h: 1.25, d: 0.04, c: PANEL }, { model: "paint", across: -0.46, out: 0.36, w: 0.04, h: 1.25, d: 0.66, c: PANEL },
    { model: "paint", across: 0.46, out: 0.36, w: 0.04, h: 1.25, d: 0.66, c: PANEL }, { model: "paint", out: 0.34, y: 0.7, w: 0.9, h: 0.04, d: 0.58, c: "#d8c9ae" },
    { model: "rm_chair", out: 0.82, turn: true, c: CHAIR }] }],
  [/table/i, { w: 1.5, d: 1.25, step: 1.9, seats: 2, parts: [{ model: "rm_table2", out: 0.34 }, { model: "rm_chair", across: -0.37, out: 0.88, turn: true, c: CHAIR }, { model: "rm_chair", across: 0.37, out: 0.88, turn: true, c: CHAIR }] }],
  [/stool/i, { w: 0.42, d: 0.45, step: 0.7, seats: 1, parts: [{ model: "rm_stool", out: 0.25 }] }],
  [/chair/i, { w: 0.5, d: 0.56, step: 0.65, seats: 1, parts: [{ model: "rm_chair", out: 0.32, c: CHAIR }] }],
];
const FAR = 12; // m from the listed point to a seat of it
const LANE = 0.6; // m kept to a walking line
const DOOR = 1.2; // m kept to a door
const MOST = 24; // seats drawn for one row
const UNKNOWN = 6; // seats of a row without a number

const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
const round = (v: number) => Math.round(v * 1000) / 1000;

export function hallSeats(floor: Floor, x: Xform, graph: NavGraph | null, places: Place[], taken: Prop[]): Prop[] {
  const listed = places.flatMap((p) => {
    const note = String(p.attrs?.NOTES ?? ""), unit = p.kind === "study" && p.floorId === floor.id && p.precision !== "building" && /^(open area|hallway|chairs|cubicles|stairwell|loft)/i.test(note)
      ? UNITS.find(([word]) => word.test(note))?.[1] : undefined;
    return unit ? [{ p, unit }] : [];
  });
  if (!listed.length || !graph) return []; // without the graph nothing says where people walk
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2 && s.kind !== "washroom").map((s) => {
    const poly = s.polygon.map((q) => toWorld(x, q[0], q[1]));
    return { id: s.id, poly, size: area(poly) };
  }).sort((a, b) => a.size - b.size);
  const { doors, edges, line, standing } = obstacles(floor, graph, taken), lanes = line(edges);
  const others = taken.filter((t): t is Prop & { x: number; z: number } => "x" in t && t.kind !== "door"), out: Prop[] = [], used: Rect[] = [];
  for (const { p, unit } of listed) {
    const at: Point = [p.x, p.z], own = spaces.find((s) => inside(at, s.poly));
    if (!own) continue;
    const fits = standing(own.id, own.poly), spots: (Rect & { away: number })[] = [];
    own.poly.forEach(([ax, az], i) => {
      const [bx, bz] = own.poly[(i + 1) % own.poly.length], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
      if (l < unit.w + 0.2) return;
      let [ux, uz] = [-tz, tx];
      if (!inside([(ax + bx) / 2 + 0.05 * ux, (az + bz) / 2 + 0.05 * uz], own.poly)) (ux = -ux), (uz = -uz);
      const from = Math.min(l - unit.w / 2 - 0.1, Math.max(unit.w / 2 + 0.1, (p.x - ax) * tx + (p.z - az) * tz)); // the first one nearest to the point
      for (let t = from - Math.floor((from - unit.w / 2 - 0.1) / unit.step + 1e-9) * unit.step; t <= l - unit.w / 2 - 0.1 + 1e-9; t += unit.step) {
        const c = unit.d / 2 + 0.03, r: Rect = { x: ax + t * tx + c * ux, z: az + t * tz + c * uz, ux, uz, hw: unit.w / 2, hd: unit.d / 2 }, away = Math.hypot(r.x - p.x, r.z - p.z);
        if (away < FAR) spots.push({ ...r, away });
      }
    });
    let left = Math.min(MOST, typeof p.attrs?.CAPACITY === "number" ? p.attrs.CAPACITY : UNKNOWN);
    for (const r of spots.sort((a, b) => a.away - b.away)) {
      if (left <= 0) break;
      // a space inside this one, such as a room in the middle of the hall, is not open floor
      const free = fits(r) && !doors.some((o) => gap(o, r) < DOOR) && !lanes.some((o) => gap(o, r) < LANE) && !used.some((o) => overlap(o, r))
        && !others.some((o) => gap([o.x, o.z], r) < 0.6) && spaces.find((s) => inside([r.x, r.z], s.poly)) === own;
      if (!free) continue;
      used.push(r);
      left -= unit.seats;
      for (const { across = 0, out: o, turn, model, ...size } of unit.parts) {
        const f = o - unit.d / 2, s = turn ? -1 : 1;
        out.push({ kind: "item", model, x: round(r.x + across * r.uz + f * r.ux), z: round(r.z - across * r.ux + f * r.uz), rot: round(Math.atan2(s * r.ux, s * r.uz)), ...size });
      }
    }
  }
  return out;
}
