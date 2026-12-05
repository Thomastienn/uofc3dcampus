// Place props that are not authored in data/interiors (authored.ts): only the UCalgary Bookstore's own fit-out
// (bookstoreProps.ts), which keeps its frame-and-kit layout. Every other place gets props only from data/interiors.
// Pure, run offline by bake.ts.
import type { Floor, NavGraph, Point, Prop } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";
import { BOOK_SIZE, bookstore } from "./bookstoreProps.ts";

const SIGN_Y = 2.52; // m, on the fascia (build_places.py)
const BOOK_RED = "#a6192e"; // the bookstore's name board ground
const WALK = 0.3; // m, either side of a walking line of the graph (roomProps.ts WALK)

/** A local frame: origin (x, z), local +z = unit (ux, uz) (the front), local x = (uz, -ux). */
export interface Frame { x: number; z: number; ux: number; uz: number }
interface Opts { turn?: number; y?: number; w?: number; h?: number; d?: number; c?: string }
/** What placeProps lends a layout: put a model in a frame, hang the name header, and test a spot is clear of doors (and inside poly). */
export interface Kit {
  put(model: string, f: Frame, a: number, c: number, poly: Point[] | null, o?: Opts): boolean;
  header(p: Place, f: Frame, a: number, c: number, w: number): void;
  clear(f: Frame, a: number, c: number, poly?: Point[]): boolean;
}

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
  const p = places.find((p) => p.floorId === floor.id && p.precision !== "building" && /ucalgary book/i.test(p.name));
  if (!p) return [];
  const poly = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => s.polygon.map((q) => toWorld(x, q[0], q[1])))
    .filter((poly) => inside([p.x, p.z], poly)).sort((a, b) => area(a) - area(b))[0];
  if (!poly) return [];
  const doors = (graph?.nodes ?? []).filter((n) => n.floorId === floor.id && (n.kind === "door" || n.kind === "exit")).map((n) => n.point);
  // not a room node's spokes to its doors: straight lines across the store that nobody walks, they would clear a third of it
  const on = new Map((graph?.nodes ?? []).filter((n) => n.floorId === floor.id && n.kind !== "space").map((n) => [n.id, n.point]));
  /** Points every 0.1 m along the floor's walking lines. */
  const walk = (graph?.edges ?? []).flatMap((e) => {
    const [a, b] = [on.get(e.from), on.get(e.to)];
    if (!a || !b) return [];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
    return Array.from({ length: n + 1 }, (_, i): Point => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  });
  const out: Prop[] = [];

  /** Model at (a, c) of frame f, front along f turned by `turn`; left out unless its footprint is inside poly. */
  const put = (model: string, f: Frame, a: number, c: number, poly: Point[] | null, o: Opts = {}) => {
    const [px, pz] = world(f, a, c), r = Math.atan2(f.ux, f.uz) + (o.turn ?? 0);
    const [w, d] = BOOK_SIZE[model] ?? [0, 0], g: Frame = { x: px, z: pz, ux: Math.sin(r), uz: Math.cos(r) };
    const k = (w * (o.w ?? 1)) / 2 - 0.1, j = d / 2 - 0.1;
    if (poly && w && ![[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].every(([s, t]) => inside(world(g, s * k, t * j), poly))) return false;
    // free-standing (poly): off the walking lines, by the footprint's distance in its own frame
    const hw = (w * (o.w ?? 1)) / 2, hd = d / 2;
    if (poly && w && walk.some(([qx, qz]) => {
      const dx = qx - px, dz = qz - pz;
      return Math.hypot(Math.max(0, Math.abs(dx * g.uz - dz * g.ux) - hw), Math.max(0, Math.abs(dx * g.ux + dz * g.uz) - hd)) < WALK;
    })) return false;
    out.push({ kind: "item", model, x: r2(px), z: r2(pz), rot: rot(g.ux, g.uz), ...(o.y ? { y: o.y } : {}), ...(o.w ? { w: r2(o.w) } : {}), ...(o.h ? { h: o.h, d: o.d } : {}), ...(o.c ? { c: o.c } : {}) });
    return true;
  };
  /** Hanging fascia of width w with the place's name, front side at c. */
  const header = (p: Place, f: Frame, a: number, c: number, w: number) => {
    put("fascia", f, a, c, null, { w });
    const [px, pz] = world(f, a, c + 0.06);
    out.push({ kind: "sign", text: p.name, place: p.kind, x: r2(px), z: r2(pz), rot: rot(f.ux, f.uz), y: SIGN_Y, w: r2(Math.min(w - 0.1, 3)), c: BOOK_RED });
  };
  const clear = (f: Frame, a: number, c: number, poly?: Point[]) => {
    const q = world(f, a, c);
    return (!poly || inside(q, poly)) && !doors.some((d) => Math.hypot(q[0] - d[0], q[1] - d[1]) < 1.8);
  };
  bookstore({ put, header, clear }, p, poly);
  return out;
}
