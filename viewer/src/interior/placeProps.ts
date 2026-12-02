// Fit-out of the places of one floor (data/places.json): counters, shelves, desks and gym gear inside the room a place's
// point falls in, from models/_interior/build_places.py and models/_props. Pure, run offline by bake.ts.
// The layouts are generic: no source says where the furniture really stands. Visual only: navigation ignores it.
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places.ts";
import { obb } from "./props.ts";

const STALL_MAX = 130; // m2, a food room up to this is one counter outlet; larger is a lounge or restaurant with tables
const SIGN_Y = 2.52; // m, on the fascia (build_places.py)
const ATM_GAP = 1; // m, between machine centres

/** Footprint [across, deep] of each model, m. counter and fascia are 1 m modules stretched across. */
export const SIZE: Record<string, [number, number]> = {
  counter: [1, 0.7], fascia: [1, 0.1], kitchen: [1.8, 0.65], coffee: [1.8, 0.65], desk: [1.8, 1.25], table: [1.7, 1.7],
  shelf: [1.2, 0.55], rack: [1.4, 0.6], bookshelf: [1, 0.4], atm: [0.7, 0.65], treadmill: [0.85, 1.85], bike: [0.6, 1.1],
  power_rack: [1.4, 1.3], bench_press: [1.9, 1.35], dumbbells: [2.1, 0.6], hoop: [1.8, 1.9], climb: [2, 1.15],
};

interface Space { id: string; kind: string; poly: Point[] }
/** A local frame: origin (x, z), local +z = unit (ux, uz) (the front), local x = (uz, -ux). */
interface Frame { x: number; z: number; ux: number; uz: number }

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
  const put = (model: string, f: Frame, a: number, c: number, poly: Point[] | null, o: { turn?: number; y?: number; w?: number } = {}) => {
    const [px, pz] = world(f, a, c), r = Math.atan2(f.ux, f.uz) + (o.turn ?? 0);
    const [w, d] = SIZE[model] ?? [0, 0], g: Frame = { x: px, z: pz, ux: Math.sin(r), uz: Math.cos(r) };
    const k = (w * (o.w ?? 1)) / 2 - 0.1, j = d / 2 - 0.1;
    if (poly && w && ![[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].every(([s, t]) => inside(world(g, s * k, t * j), poly))) return false;
    out.push({ kind: "item", model, x: r2(px), z: r2(pz), rot: rot(g.ux, g.uz), ...(o.y ? { y: o.y } : {}), ...(o.w ? { w: r2(o.w) } : {}) });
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
  /** Counter outlet: back line at `back`, counter at `front`, both centred on a. */
  const outlet = (p: Place, f: Frame, a: number, back: number, front: number, w: number, poly: Point[] | null) => {
    const line = p.kind === "cafe" ? "coffee" : "kitchen", n = Math.max(1, Math.floor(w / 1.8));
    for (let i = 0; i < n; i++) put(line, f, a + (i - (n - 1) / 2) * 1.8, back, n > 1 ? poly : null);
    put("counter", f, a, front, null, { w });
    put("register", f, a - w / 4, front, null, { y: 1.05, turn: Math.PI }); // screen toward the staff
    if (p.kind === "cafe") put("pastry", f, a + w / 4, front, null, { y: 1.05 });
    header(p, f, a, front, w);
  };

  /** Room frame facing its corridor door (else the nearest corridor node), with its size across and deep. */
  const room = (s: Space) => {
    const door = graph?.edges.filter((e) => e.from === s.id && !e.room).map((e) => nodes.find((n) => n.id === e.to && n.rot !== undefined)).find((n) => n);
    const b = obb(s.poly);
    const to = door?.point ?? nodes.filter((n) => n.kind === "corridor")
      .sort((p, q) => Math.hypot(p.point[0] - b.x, p.point[1] - b.z) - Math.hypot(q.point[0] - b.x, q.point[1] - b.z))[0]?.point ?? [b.x, b.z + 1];
    const dx = to[0] - b.x, dz = to[1] - b.z;
    const sides = [[b.ux, b.uz, b.w, b.d], [-b.ux, -b.uz, b.w, b.d], [b.uz, -b.ux, b.d, b.w], [-b.uz, b.ux, b.d, b.w]];
    const [ux, uz, w, d] = sides.sort((p, q) => q[0] * dx + q[1] * dz - (p[0] * dx + p[1] * dz))[0];
    return { f: { x: b.x, z: b.z, ux, uz }, w, d };
  };
  /** Grid of spots over a w x d area, clear of doors. */
  const grid = (f: Frame, w: number, d: number, dx: number, dz: number, spot: (a: number, c: number, row: number) => void) => {
    const nx = Math.max(1, Math.floor((w - 1) / dx)), nz = Math.max(1, Math.floor((d - 1) / dz));
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = (i - (nx - 1) / 2) * dx, c = (j - (nz - 1) / 2) * dz, p = world(f, a, c);
        if (!doors.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.8)) spot(a, c, j);
      }
  };

  /** Basketball court on the long axis: markings and a hoop at each end. */
  const court = (p: Place, s: Space) => {
    const r = room(s), along = r.d >= r.w, f = along ? r.f : { ...r.f, ux: r.f.uz, uz: -r.f.ux };
    const L = Math.min(28, Math.max(r.w, r.d) - 2), W = Math.min(15, Math.min(r.w, r.d) - 2);
    const line = (a: number, c: number, w: number, d: number, turn = 0) => {
      const [px, pz] = world(f, a, c);
      out.push({ kind: "line", x: r2(px), z: r2(pz), rot: Math.round((Math.atan2(f.ux, f.uz) + turn) * 1000) / 1000, w: r2(w), d: r2(d) });
    };
    for (const e of [-1, 1]) line(0, (e * L) / 2, W, 0.08), line((e * W) / 2, 0, 0.08, L);
    line(0, 0, W, 0.08);
    for (let i = 0; i < 16; i++) { // centre circle
      const t = (i + 0.5) * (Math.PI / 8);
      line(1.8 * Math.sin(t), 1.8 * Math.cos(t), 0.72, 0.08, t);
    }
    for (const e of [-1, 1]) {
      for (const s of [-1, 1]) line(s * 2.45, e * (L / 2 - 2.9), 0.08, 5.8);
      line(0, e * (L / 2 - 5.8), 4.9, 0.08);
      put("hoop", f, 0, e * (L / 2 - 0.6), null, { turn: e > 0 ? Math.PI : 0 });
    }
    header(p, r.f, 0, -r.d / 2 + 0.3, 3);
  };

  const fitness = (p: Place, s: Space) => {
    const { f, w, d } = room(s), kinds = ["treadmill", "bike", "power_rack", "bench_press", "dumbbells"];
    grid(f, w, d, 2.6, 2.9, (a, c, j) => void put(kinds[j % kinds.length], f, a, c, s.poly));
    header(p, f, 0, -d / 2 + 0.3, 3);
  };

  const climbing = (p: Place, s: Space) => {
    const { f, w, d } = room(s), n = Math.max(1, Math.floor((w - 0.2) / 2));
    for (let i = 0; i < n; i++) put("climb", f, (i - (n - 1) / 2) * 2, -d / 2 + 0.65, n > 1 ? s.poly : null);
    header(p, f, 0, -d / 2 + 1.3, 2);
  };

  /** Places sharing one room split its frontage. */
  const fit = (s: Space, list: Place[]) => {
    const { f, w, d } = room(s), slot = w / list.length;
    list.forEach((p, i) => {
      const a = (i - (list.length - 1) / 2) * slot;
      if (p.kind === "food" || p.kind === "cafe") {
        if (area(s.poly) <= STALL_MAX) return outlet(p, f, a, -d / 2 + 0.4, Math.max(-d / 2 + 1.8, d / 2 - 1.2), Math.max(1.2, Math.min(4, slot - 0.5)), s.poly);
        const cw = Math.min(5.4, slot * 0.6), back = -d / 2 + 0.5;
        outlet(p, f, a, back, back + 1.7, cw, s.poly);
        const seats: Frame = { ...f, ...(([px, pz]) => ({ x: px, z: pz }))(world(f, a, 1.5)) };
        let n = 0;
        grid(seats, slot, d - 3, 2.8, 2.8, (u, v) => void (n < 12 && put("table", seats, u, v, s.poly) && n++));
      } else if (p.kind === "shop") {
        const model = /swim|sport/i.test(p.name) ? "rack" : "shelf";
        const rows = Math.max(1, Math.floor((slot - 0.8) / 2));
        for (let r = 0; r < rows; r++)
          for (let c = -d / 2 + 1; c <= d / 2 - 2.4; c += 1.35) put(model, f, a + (r - (rows - 1) / 2) * 2, c, s.poly, { turn: Math.PI / 2 });
        const cw = Math.min(1.8, slot - 0.4);
        put("counter", f, a, d / 2 - 1.1, s.poly, { w: cw });
        put("register", f, a, d / 2 - 1.1, s.poly, { y: 1.05, turn: Math.PI });
        header(p, f, a, d / 2 - 0.5, Math.min(3, slot - 0.3));
      } else {
        const front = Math.min(d / 2 - 1.4, 1.5);
        put("desk", f, a, front, null, { turn: 0 });
        if (/library/i.test(p.name))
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
    if (p.kind === "food" || p.kind === "cafe") outlet(p, f, 0, 0.4, 1.8, 2.4, null);
    else put("desk", f, 0, 1.1, null), header(p, f, 0, 1.6, 2);
  };

  const rooms = new Map<Space, Place[]>();
  for (const p of here) {
    const s = spaces.filter((s) => inside([p.x, p.z], s.poly)).sort((a, b) => area(a.poly) - area(b.poly))[0];
    const polys = s ? [s.poly] : spaces.map((s) => s.poly);
    if (p.kind === "atm") {
      const w = nearestWall([p.x, p.z], polys);
      if (!w) continue;
      const f: Frame = { x: w.q[0], z: w.q[1], ux: w.nx, uz: w.nz };
      // several machines at one spot stand side by side along the wall
      const a = [0, 1, -1, 2, -2, 3, -3].map((k) => k * ATM_GAP).find((a) => !atms.some((q) => Math.hypot(q[0] - world(f, a, 0.35)[0], q[1] - world(f, a, 0.35)[1]) < ATM_GAP - 0.05)) ?? 0;
      atms.push(world(f, a, 0.35));
      put("atm", f, a, 0.35, null);
      sign(p, f, a, 0.5, 0.9, 1.66); // on top of the machine
    } else if (/gym$/i.test(p.name) && s) court(p, s);
    else if (/fitness/i.test(p.name) && p.kind === "gym" && s) fitness(p, s);
    else if (/climbing|bouldering/i.test(p.name) && s) climbing(p, s);
    else if (p.kind === "vending") continue; // no vending place has a floor yet
    else if (s && s.kind !== "corridor") rooms.set(s, [...(rooms.get(s) ?? []), p]);
    else if (p.kind !== "shop") kiosk(p, polys);
  }
  for (const [s, list] of rooms) fit(s, list);
  return out;
}
