// Furniture of the rooms of one floor whose use the data shows: washroom fixtures (Space.kind), tables in the listed
// food court and eating areas of data/places.json, the rooms seen in photos (photoRooms.ts), and the confirmed-floor refill
// stations of data/amenities.json. Models from models/_interior/build_rooms.py, build_seating.py (and build_places.py's
// table). Pure, run offline by bake.ts.
// Layouts are generic, or from photos with approximate positions: nothing is surveyed. Visual only: navigation ignores them.
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";
import { LONG_ROWS, PHOTO_ROOMS } from "./photoRooms.ts";
import { nearestWall } from "./placeProps.ts";
import { obb } from "./props.ts";
import { BOOK_SIZE } from "./bookstoreProps.ts";

/** Most of each fixture in one room: the one place to cap density. */
export const CAP = { stall: 6, basin: 4, table: 36, long_table: 60 };
/** Instanced campus-wide, not per CELL square: a few thousand light instances for one draw call per model. The bookstore's
 * fixtures all stand in one room. */
export const ROOM_MODELS = new Set(["stall", "toilet", "basin", "refill", ...Object.keys(BOOK_SIZE)]);
/** Footprint [across, deep] of each model, m. */
export const SIZE = { stall: [0.9, 1.45], toilet: [0.45, 0.7], basin: [0.75, 0.5], refill: [0.45, 0.37], table: [1.7, 1.7],
  long_table: [1.8, 1.6], stool_table: [1.7, 1.7], cafe_table: [0.7, 1.7], high_table: [0.7, 1.7], steel_counter: [2.4, 0.7], planter: [1.6, 0.8], palm: [1.6, 0.8], indoor_tree: [1.6, 0.8] };

// m2, a smaller washroom may be a single or accessible room (the SU gender-inclusive guide's reach 13.9 m2): no cubicles
const MULTI = 14;
const PER_STALL = 4; // m2 of washroom for each cubicle
const AISLE = 0.5; // m, free floor in front of a fixture
const DOOR_CLEAR = 0.9; // m, from a door or opening to any fixture
const WALK = 0.3; // m, either side of a walking line of the graph
const PITCH = 2.8; // m, between table centres
const LONG_PITCH = [2, 2.4]; // m, between long_table centres along a row, and between rows
const TABLE_GAP = 0.4; // m, from a table's footprint to a wall
const SNAP = 4; // m, a refill station farther from every wall than this is not placed

/** A footprint: centre, local +z = unit (ux, uz) (the front), local x = (uz, -ux), half sizes. */
interface Rect { x: number; z: number; ux: number; uz: number; hw: number; hd: number }
/** A listed place that is seating (UCalgary study and eating spaces), not a desk. */
export const isSeating = (p: Place) => p.kind === "service" && /seating|eating area|study area|study centre|reading room|lounge|student work area/i.test(p.name);
/** Seating the Study Spaces layer calls food facility seating. Its other areas name chairs, cubicles or nothing: no tables. */
const hasTables = (p: Place) => isSeating(p) && /^(food court seating|eating area)/i.test(p.name);
export interface Water { floorId: string | null; x: number; z: number; floorConfirmed: boolean }

const r2 = (v: number) => Math.round(v * 100) / 100;
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

/** Distance from p to the footprint, 0 inside. */
export function gap([px, pz]: Point, r: Rect) {
  const dx = px - r.x, dz = pz - r.z;
  return Math.hypot(Math.max(0, Math.abs(dx * r.uz - dz * r.ux) - r.hw), Math.max(0, Math.abs(dx * r.ux + dz * r.uz) - r.hd));
}

/** Whether two footprints overlap by more than a centimetre (separating axes). */
function overlap(p: Rect, q: Rect) {
  const reach = (r: Rect, ax: number, az: number) => r.hw * Math.abs(r.uz * ax - r.ux * az) + r.hd * Math.abs(r.ux * ax + r.uz * az);
  return [[p.ux, p.uz], [p.uz, -p.ux], [q.ux, q.uz], [q.uz, -q.ux]]
    .every(([ax, az]) => Math.abs((q.x - p.x) * ax + (q.z - p.z) * az) < reach(p, ax, az) + reach(q, ax, az) - 0.01);
}

/** Points every 0.1 m along a to b. */
function along(a: Point, b: Point): Point[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
}

/** No wall of the room runs through the footprint, and it is on the room's side. */
const clear = (r: Rect, poly: Point[], walls: Point[]) =>
  inside([r.x, r.z], poly) && !walls.some((p) => gap(p, { ...r, hw: r.hw - 0.02, hd: r.hd - 0.02 }) === 0);

/** Footprints in a straight line, evenly spaced, as one prop each run. */
function runs(model: string, rects: Rect[], step: number): Prop[] {
  const groups: Rect[][] = [];
  for (const r of rects) {
    const g = groups.at(-1), l = g?.at(-1);
    // the next one along local x
    if (l && Math.hypot(r.x - l.x - step * l.uz, r.z - l.z + step * l.ux) < 0.01) g!.push(r);
    else groups.push([r]);
  }
  return groups.map((g) => {
    const a = g[0], b = g.at(-1)!;
    return { kind: "item", model, x: r2((a.x + b.x) / 2), z: r2((a.z + b.z) / 2), rot: Math.round(Math.atan2(a.ux, a.uz) * 1000) / 1000, ...(g.length > 1 ? { n: g.length, step } : {}) };
  });
}

export function roomProps(floor: Floor, x: Xform, graph: NavGraph | null, places: Place[], water: Water[], taken: Prop[] = []): Prop[] {
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => {
    const poly = s.polygon.map((p) => toWorld(x, p[0], p[1]));
    return { s, poly, a: area(poly) };
  });
  const nodes = new Map(graph?.nodes.filter((n) => n.floorId === floor.id).map((n) => [n.id, n]));
  const doors = [...nodes.values()].filter((n) => n.kind === "door" || n.kind === "exit").map((n) => n.point);
  const edges = (graph?.edges ?? []).filter((e) => nodes.has(e.from) && nodes.has(e.to));
  const line = (es: typeof edges) => es.flatMap((e) => along(nodes.get(e.from)!.point, nodes.get(e.to)!.point));
  const pillars: Rect[] = taken.flatMap((p) => (p.kind === "pillar" ? [{ x: p.x, z: p.z, ux: Math.sin(p.rot), uz: Math.cos(p.rot), hw: p.w! / 2, hd: p.d! / 2 }] : []));
  const out: Prop[] = [];

  const washroom = ({ poly, a, s }: (typeof spaces)[number]) => {
    const walls = poly.flatMap((p, i) => along(p, poly[(i + 1) % poly.length]));
    const routes = line(edges.filter((e) => e.from === s.id || e.to === s.id));
    const used: { body: Rect; zone: Rect }[] = [];
    /** The footprints of `model` that fit side by side against the wall from p to q, at most max. */
    const wall = (model: keyof typeof SIZE, p: Point, q: Point, max: number) => {
      const [w, d] = SIZE[model], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const found: { body: Rect; zone: Rect }[] = [];
      if (l < w) return found;
      const tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l;
      let ux = -tz, uz = tx; // into the room
      if (!inside([(p[0] + q[0]) / 2 + 0.05 * ux, (p[1] + q[1]) / 2 + 0.05 * uz], poly)) (ux = -ux), (uz = -uz);
      const sign = Math.sign(tx * uz - tz * ux); // walk the wall toward local +x, so runs() can join neighbours
      for (let t = w / 2; found.length < max && t <= l - w / 2 + 1e-9; ) {
        const k = sign > 0 ? t : l - t, back = 0.03;
        const at = (c: number, hd: number): Rect => ({ x: p[0] + tx * k + ux * c, z: p[1] + tz * k + uz * c, ux, uz, hw: w / 2, hd });
        const body = at(back + d / 2, d / 2), zone = at(back + (d + AISLE) / 2, (d + AISLE) / 2);
        const ok = clear(zone, poly, walls) && !doors.some((o) => gap(o, body) < DOOR_CLEAR) && !routes.some((o) => gap(o, body) < WALK)
          && !used.some((o) => overlap(body, o.zone) || overlap(zone, o.body)) && !pillars.some((o) => overlap(body, o));
        if (ok) found.push({ body, zone }), (t += w);
        else t += 0.1;
      }
      return found;
    };
    /** Up to max of `model`, wall by wall: the wall taking most first, of those the one farthest from the doors. */
    const fill = (model: keyof typeof SIZE, max: number) => {
      let n = 0;
      while (n < max) {
        const far = (f: { body: Rect }[]) => Math.min(99, ...f.flatMap((o) => doors.map((q) => gap(q, o.body))));
        const best = poly.map((p, i) => wall(model, p, poly[(i + 1) % poly.length], max - n))
          .sort((p, q) => q.length - p.length || far(q) - far(p))[0];
        if (!best.length) break;
        used.push(...best);
        out.push(...runs(model, best.map((o) => o.body), SIZE[model][0]));
        n += best.length;
      }
      return n;
    };
    const stalls = a < MULTI ? 0 : fill("stall", Math.min(CAP.stall, Math.floor(a / PER_STALL)));
    if (!stalls) fill("toilet", 1);
    fill("basin", Math.max(1, Math.min(CAP.basin, stalls)));
  };

  const seats = places.filter((p) => p.floorId === floor.id && p.precision !== "building" && hasTables(p));
  /** A room that holds a listed eating area. */
  const isHall = ({ s, poly }: (typeof spaces)[number]) => s.kind === "room" && seats.some((p) => inside([p.x, p.z], poly));

  /** Whether free-standing furniture fits in the room: off its walls by `off`, its doors, walking lines and pillars. */
  const standing = ({ s, poly }: (typeof spaces)[number], off: number, walk = true) => {
    const walls = poly.flatMap((p, i) => along(p, poly[(i + 1) % poly.length]));
    const routes = line(edges.filter((e) => e.from === s.id || e.to === s.id));
    return (r: Rect) => clear({ ...r, hw: r.hw + off, hd: r.hd + off }, poly, walls) && !doors.some((o) => gap(o, r) < DOOR_CLEAR)
      && !(walk && routes.some((o) => gap(o, r) < WALK)) && !pillars.some((o) => overlap(r, o));
  };

  const hall = (o: (typeof spaces)[number]) => {
    const long = seats.some((p) => LONG_ROWS.has(`${p.b} ${p.room}`) && inside([p.x, p.z], o.poly));
    const model = long ? "long_table" : "table", [step, pitch] = long ? LONG_PITCH : [PITCH, PITCH];
    let b = obb(o.poly);
    if (long && b.d > b.w) b = { ...b, ux: -b.uz, uz: b.ux, w: b.d, d: b.w }; // rows along the long axis
    const fits = standing(o, TABLE_GAP), nz = Math.floor(b.d / pitch), hw = SIZE[model][0] / 2, hd = SIZE[model][1] / 2;
    const rects: Rect[] = [];
    for (let j = 0; j < nz; j++)
      // along each row: slide past walls, doors and walking lines, then keep the pitch
      for (let a = -b.w / 2 + hw; a <= b.w / 2 - hw && rects.length < CAP[model]; ) {
        const c = (j - (nz - 1) / 2) * pitch;
        const r: Rect = { x: b.x + a * b.uz + c * b.ux, z: b.z - a * b.ux + c * b.uz, ux: b.ux, uz: b.uz, hw, hd };
        if (fits(r)) rects.push(r), (a += step);
        else a += 0.1;
      }
    out.push(...runs(model, rects, step));
  };

  /** Each spot as photographed, left out if the plan has a wall, door, walking line or pillar there. */
  const photo = (o: (typeof spaces)[number], { spots, open }: (typeof PHOTO_ROOMS)[string]) => {
    const fits = standing(o, 0, !open);
    for (const [model, px, pz, turn] of spots) {
      const [w, d] = SIZE[model], r: Rect = { x: px, z: pz, ux: Math.sin(turn), uz: Math.cos(turn), hw: w / 2, hd: d / 2 };
      if (fits(r)) out.push(...runs(model, [r], w));
    }
  };

  const shot = PHOTO_ROOMS[floor.id];
  for (const o of spaces) {
    if (o.s.kind === "washroom") washroom(o);
    else if (shot && inside(shot.in, o.poly)) photo(o, shot);
    else if (isHall(o)) hall(o);
  }

  // refill stations back onto the wall nearest their mapped point, which may sit beside the wall or mid-floor
  const walk = line(edges);
  const open = spaces.filter((o) => o.s.kind === "room" || o.s.kind === "corridor");
  for (const p of water.filter((p) => p.floorId === floor.id && p.floorConfirmed)) {
    const own = open.filter((o) => inside([p.x, p.z], o.poly)).sort((a, b) => a.a - b.a)[0];
    const w = nearestWall([p.x, p.z], (own ? [own] : open).map((o) => o.poly));
    if (!w || w.d > SNAP) continue;
    for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
      const [width, d] = SIZE.refill, c = d / 2 + 0.03;
      const r: Rect = { x: w.q[0] + off * w.nz + c * w.nx, z: w.q[1] - off * w.nx + c * w.nz, ux: w.nx, uz: w.nz, hw: width / 2, hd: d / 2 };
      if (!open.some((o) => clear(r, o.poly, o.poly.flatMap((q, i) => along(q, o.poly[(i + 1) % o.poly.length]))))) continue;
      if (doors.some((o) => gap(o, r) < DOOR_CLEAR) || walk.some((o) => gap(o, r) < WALK) || pillars.some((o) => overlap(r, o))) continue;
      out.push(...runs("refill", [r], width));
      break;
    }
  }
  return out;
}
