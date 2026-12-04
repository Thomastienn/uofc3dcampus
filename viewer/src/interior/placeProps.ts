// Fit-out of the places of one floor (data/places.json): counters, shelves and desks (gyms: recProps.ts) inside the room a place's
// point falls in, from models/_interior/build_places.py and models/_props. Pure, run offline by bake.ts.
// Positions are approximate: no source says where the furniture really stands. Visual only: navigation ignores it.
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";
import { backDepth, brandColour, FOOD_SIZE, isLounge, isSelfServe, lounge, outlet, selfServe, servery, shop, type Kit } from "./foodProps.ts";
import { BOOK_SIZE } from "./bookstoreProps.ts";
import { obb } from "./props.ts";
import { isRec } from "./recProps.ts";
import { isSeating } from "./roomProps.ts";

const STALL_MAX = 130; // m2, a food room up to this is one counter outlet; larger may be a lounge or dining hall
const SIGN_Y = 2.52; // m, on the fascia (build_places.py)
const ATM_GAP = 1; // m, between machine centres
/** Topper colour, topper height and side panel height (m, 0: grey sides) per bank, from the MacHall photos (Apr, Aug 2025):
 * CIBC red lower sides and tall topper, RBC navy wrap, Scotiabank red, TD grey with a green cube. Others: topper only. */
const atmLook = (name: string): [string, number, number] =>
  /^cibc/i.test(name) ? [brandColour(name)!, 0.7, 0.85] : /^rbc/i.test(name) ? ["#1c2a4a", 0.45, 1.42]
    : /^scotia/i.test(name) ? [brandColour(name)!, 0.45, 1.42] : [brandColour(name) ?? "#8e9295", 0.4, 0];

/** Footprint [across, deep] of each model, m. counter and fascia are 1 m modules stretched across. */
export const SIZE: Record<string, [number, number]> = {
  counter: [1, 0.7], fascia: [1, 0.1], kitchen: [1.8, 0.65], coffee: [1.8, 0.65], desk: [1.8, 1.25], table: [1.7, 1.7],
  shelf: [1.2, 0.55], rack: [1.4, 0.6], bookshelf: [1, 0.4], copier: [0.65, 0.7], ...FOOD_SIZE, ...BOOK_SIZE,
};

interface Space { id: string; kind: string; poly: Point[] }
/** A local frame: origin (x, z), local +z = unit (ux, uz) (the front), local x = (uz, -ux). */
export interface Frame { x: number; z: number; ux: number; uz: number }

const r2 = (v: number) => Math.round(v * 100) / 100;
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
const world = (f: Frame, a: number, c: number): Point => [f.x + a * f.uz + c * f.ux, f.z - a * f.ux + c * f.uz];
const rot = (ux: number, uz: number) => Math.round(Math.atan2(ux, uz) * 1000) / 1000;

/** Nearest point on any edge of the polygons to p, with the unit normal toward the inside of that polygon. */
export function nearestWall(p: Point, polys: Point[][]) {
  let best: { d: number; q: Point; nx: number; nz: number } | null = null;
  for (const poly of polys)
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez);
      if (l < 0.5) continue;
      const k = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (l * l)));
      const q: Point = [a[0] + k * ex, a[1] + k * ez], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (best && d >= best.d) continue;
      let [nx, nz] = [-ez / l, ex / l];
      if (!inside([q[0] + 0.2 * nx, q[1] + 0.2 * nz], poly)) (nx = -nx), (nz = -nz);
      best = { d, q, nx, nz };
    }
  return best;
}

const LABEL_ONLY = /women's resource|gender-based violence|equity, diversity/i;

export function placeProps(floor: Floor, x: Xform, graph: NavGraph | null, places: Place[]): Prop[] {
  const here = places.filter((p) => p.floorId === floor.id && p.precision !== "building");
  if (!here.length) return [];
  const spaces: Space[] = floor.spaces.filter((s) => s.polygon.length > 2)
    .map((s) => ({ id: s.id, kind: s.kind, poly: s.polygon.map((p) => toWorld(x, p[0], p[1])) }));
  const nodes = graph?.nodes.filter((n) => n.floorId === floor.id) ?? [];
  const doors = nodes.filter((n) => n.kind === "door" || n.kind === "exit").map((n) => n.point);
  const out: Prop[] = [];
  const atms: Point[] = [];

  /** Model at (a, c) of frame f, front along f turned by `turn`; left out unless its footprint is inside poly. */
  const put = (model: string, f: Frame, a: number, c: number, poly: Point[] | null, o: { turn?: number; y?: number; w?: number; h?: number; d?: number; c?: string } = {}) => {
    const [px, pz] = world(f, a, c), r = Math.atan2(f.ux, f.uz) + (o.turn ?? 0);
    const [w, d] = SIZE[model] ?? [0, 0], g: Frame = { x: px, z: pz, ux: Math.sin(r), uz: Math.cos(r) };
    const k = (w * (o.w ?? 1)) / 2 - 0.1, j = d / 2 - 0.1;
    if (poly && w && ![[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].every(([s, t]) => inside(world(g, s * k, t * j), poly))) return false;
    out.push({ kind: "item", model, x: r2(px), z: r2(pz), rot: rot(g.ux, g.uz), ...(o.y ? { y: o.y } : {}), ...(o.w ? { w: r2(o.w) } : {}), ...(o.h ? { h: o.h, d: o.d } : {}), ...(o.c ? { c: o.c } : {}) });
    return true;
  };
  const sign = (p: Place, f: Frame, a: number, c: number, w: number, y: number) => {
    const [px, pz] = world(f, a, c);
    out.push({ kind: "sign", text: p.name.replace(/\s*\(.*\)|:.*$/g, ""), place: p.kind, x: r2(px), z: r2(pz), rot: rot(f.ux, f.uz), y, w: r2(Math.min(w, 3)) });
  };
  /** Hanging fascia of width w with the place's name, front side at c. */
  const header = (p: Place, f: Frame, a: number, c: number, w: number) => {
    put("fascia", f, a, c, null, { w });
    sign(p, f, a, c + 0.06, w - 0.1, SIGN_Y);
  };
  const clear = (f: Frame, a: number, c: number, poly?: Point[]) => {
    const p = world(f, a, c);
    return (!poly || inside(p, poly)) && !doors.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.8);
  };
  const kit: Kit = { put, header, clear };

  /** Room frame facing its corridor door (else the nearest corridor node), with its size across and deep. */
  const room = (s: Space) => {
    const door = graph?.edges.filter((e) => e.from === s.id && !e.room).map((e) => nodes.find((n) => n.id === e.to && n.rot !== undefined)).find((n) => n);
    const b = obb(s.poly);
    const to = door?.point ?? nodes.filter((n) => n.kind === "corridor")
      .sort((p, q) => Math.hypot(p.point[0] - b.x, p.point[1] - b.z) - Math.hypot(q.point[0] - b.x, q.point[1] - b.z))[0]?.point ?? [b.x, b.z + 1];
    const dx = to[0] - b.x, dz = to[1] - b.z;
    const sides = [[b.ux, b.uz, b.w, b.d], [-b.ux, -b.uz, b.w, b.d], [b.uz, -b.ux, b.d, b.w], [-b.uz, b.ux, b.d, b.w]];
    const [ux, uz, w, d] = sides.sort((p, q) => q[0] * dx + q[1] * dz - (p[0] * dx + p[1] * dz))[0];
    return { f: { x: b.x, z: b.z, ux, uz }, w, d, door: to };
  };
  /** Grid of spots over a w x d area, clear of doors. */
  const grid = (f: Frame, w: number, d: number, dx: number, dz: number, spot: (a: number, c: number, row: number) => void) => {
    const nx = Math.max(1, Math.floor((w - 1) / dx)), nz = Math.max(1, Math.floor((d - 1) / dz));
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = (i - (nx - 1) / 2) * dx, c = (j - (nz - 1) / 2) * dz;
        if (clear(f, a, c)) spot(a, c, j);
      }
  };

  /** Places sharing one room split its frontage. */
  const fit = (s: Space, list: Place[]) => {
    const { f, w, d } = room(s), slot = w / list.length;
    list.forEach((p, i) => {
      const a = (i - (list.length - 1) / 2) * slot;
      if (p.kind === "food" || p.kind === "cafe") {
        if (area(s.poly) <= STALL_MAX || isSelfServe(p))
          return (isSelfServe(p) ? selfServe : outlet)(kit, p, f, a, -d / 2 + 0.4, Math.max(-d / 2 + 1.8, d / 2 - 1.2), Math.max(1.2, Math.min(4, slot - 0.5)), s.poly);
        if (isLounge(p)) return lounge(kit, p, f, a, slot, d, s.poly);
        if (/landing/i.test(p.name)) { // the dining hall: stations at the map point, tables over the rest of the hall
          const wl = nearestWall([p.x, p.z], [s.poly]);
          const st = wl ? servery(kit, { x: wl.q[0], z: wl.q[1], ux: wl.nx, uz: wl.nz }, s.poly) : [];
          const seats: Frame = { ...f, ...(([px, pz]) => ({ x: px, z: pz }))(world(f, a, 0)) };
          let n = 0;
          return grid(seats, slot, d, 2.8, 2.8, (u, v) => {
            const q = world(seats, u, v);
            if (n < 12 && st.every(([x, z]) => Math.hypot(q[0] - x, q[1] - z) > 3) && put("table", seats, u, v, s.poly)) n++;
          });
        }
        const cw = Math.min(5.4, slot * 0.6), back = backDepth(kit, f, a, cw, d, 1.7, s.poly);
        outlet(kit, p, f, a, back, back + 1.7, cw, s.poly); // only the dining hall certainly seats people in the counter's own room
      } else if (p.kind === "shop") {
        shop(kit, p, f, a, slot, d, s.poly);
      } else if (isSeating(p) || /q centre/i.test(p.name)) { // Q Centre: a lounge, no service desk confirmed
        // no hanging name board: none seen at study and lounge spaces, the map label names them; tables: roomProps.ts
      } else {
        const front = Math.min(d / 2 - 1.4, 1.5);
        put("desk", f, a, front, null, { turn: 0 });
        if (/law library|doucette|gallagher/i.test(p.name)) // libraries with a confirmed collection on this floor
          for (let c = -d / 2 + 0.8; c <= front - 2.2; c += 1.6)
            for (let u = -Math.floor((slot - 1) / 2) / 2; u <= Math.floor((slot - 1) / 2) / 2; u++) put("bookshelf", f, a + u, c, s.poly);
        header(p, f, a, front + 0.5, Math.min(2.6, Math.max(1.2, slot - 0.3)));
      }
    });
  };

  /** An outlet with no room of its own (open food court, corridor): backed onto the nearest wall. */
  const kiosk = (p: Place, polys: Point[][]) => {
    const w = nearestWall([p.x, p.z], polys);
    if (!w || w.d > 12) return;
    const f: Frame = { x: w.q[0], z: w.q[1], ux: w.nx, uz: w.nz };
    if (p.kind === "food" || p.kind === "cafe") outlet(kit, p, f, 0, 0.4, 1.8, 2.4, null);
    else if (isSeating(p)) return; // map label only, as in fit()
    else if (isRec(p)) header(p, f, 0, 1.6, 2);
    else put("desk", f, 0, 1.1, null), header(p, f, 0, 1.6, 2);
  };

  const rooms = new Map<Space, Place[]>();
  for (const p of here) {
    if (LABEL_ONLY.test(p.name)) continue; // the map label is enough, no furniture
    const s = spaces.filter((s) => inside([p.x, p.z], s.poly)).sort((a, b) => area(a.poly) - area(b.poly))[0];
    const polys = s ? [s.poly] : spaces.map((s) => s.poly);
    if (p.kind === "atm") {
      const w = nearestWall([p.x, p.z], polys);
      if (!w) continue;
      const f: Frame = { x: w.q[0], z: w.q[1], ux: w.nx, uz: w.nz };
      // several machines at one spot stand side by side along the wall
      const a = [0, 1, -1, 2, -2, 3, -3].map((k) => k * ATM_GAP).find((a) => !atms.some((q) => Math.hypot(q[0] - world(f, a, 0.35)[0], q[1] - world(f, a, 0.35)[1]) < ATM_GAP - 0.05)) ?? 0;
      atms.push(world(f, a, 0.35));
      const [c, top, side] = atmLook(p.name);
      put("atm_bank", f, a, 0.35, null);
      put("paint", f, a, 0.3, null, { y: 1.5, w: 0.62, h: top, d: 0.5, c }); // topper box
      if (side) for (const u of [-0.36, 0.36]) put("paint", f, a + u, 0.29, null, { y: 0.08, w: 0.02, h: side, d: 0.52, c });
      sign(p, f, a, 0.56, 0.58, 1.5 + (top - 0.36) / 2); // on the topper's front
      if (/rbc on campus/i.test(p.name) && s) // advice space with high tables (MacHall photos)
        for (const u of [-0.9, 0.9]) if (clear(f, a + u, 1.8, s.poly)) put("high_table", f, a + u, 1.8, null);
    } else if (isRec(p) && s && s.kind !== "corridor") { // recProps.ts fits out the room
      const { f, d, door } = room(s);
      header(p, f, 0, -d / 2 + (/climbing/i.test(p.name) ? 2.1 : 0.3), 3);
      // its staffed front desk (outdoor-centre.ucalgary.ca: "the Fitness Centre front desk (KNB 154)"), inside the corridor door
      if (/fitness centre/i.test(p.name)) [2.5, 3.5, 4.5].find((c) => put("desk", { x: door[0], z: door[1], ux: -f.ux, uz: -f.uz }, 0, c, s.poly, { turn: Math.PI }));
    }
    else if (p.kind === "vending") continue; // no vending place has a floor yet
    else if (s && s.kind !== "corridor") rooms.set(s, [...(rooms.get(s) ?? []), p]);
    else if (p.kind !== "shop") kiosk(p, polys);
  }
  for (const [s, list] of rooms) fit(s, list);
  return out;
}
