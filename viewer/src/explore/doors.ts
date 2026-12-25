// The only ways in and out of a building: its outside doors and its links to the next building.
// bake.ts finds them in the nav graphs (data/doors.json). Here they get the spots a walker touches and lands on.
import type { NavEdge, NavGraph, NavNode } from "../../../schema/floorplan";
import type { CollisionWorld } from "./collision";
import type { navigation } from "./indoor/walking/navigation";
import type { Way } from "./links/classify";
import type { Point, Start } from "./motion";

/** `out` points away from the building and `inner` is the graph node behind the door, on `floor`. `to`: the floor a link leads to,
 *  and `way`: how it gets there (links/classify.ts). */
export interface Door { floor: string; at: Point; out: Point; inner: Point; to?: string; way?: Way }
/** Where a door is used from: the landing, facing away from the door, and the unit vector from there to the door. */
export interface Threshold extends Start { door: Door; ux: number; uz: number }
type Nav = Pick<ReturnType<typeof navigation>, "world" | "clear" | "land">;

const cm = (v: number) => Math.round(v * 100) / 100;
const point = ([x, z]: readonly number[]) => ({ x: cm(x), z: cm(z) });

/** `entrance`: [x, z, rot] of the door drawn for an exit node, where the plans place one. */
export function findDoors(campus: NavGraph, graphs: NavGraph[], entrance: (n: NavNode) => number[] | undefined) {
  const nodes = new Map(graphs.flatMap((g) => g.nodes.map((n) => [n.id, n] as const)));
  const behind = new Map<string, NavNode>(), cars = new Set<string>(); // an exit -> what it opens on; what an elevator opens on
  for (const g of graphs) for (const { from, to } of g.edges) for (const [n, o] of [[from, to], [to, from]]) {
    if (nodes.get(n)?.kind === "exit") behind.set(n, nodes.get(o)!);
    if (nodes.get(n)?.kind === "elevator") cars.add(o);
  }
  const doors = new Map<string, Door>();
  const toward = (a: readonly number[], b: readonly number[]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return point([dx / l, dz / l]);
  };
  /** The node a link comes from on one side: past the points it bends at (connector), each on two edges of the campus graph. */
  const end = (id: string, by: NavEdge): NavNode | undefined => {
    const on = nodes.has(id) ? undefined : campus.edges.find((e) => e !== by && (e.from === id || e.to === id));
    return on ? end(on.from === id ? on.to : on.from, on) : nodes.get(id);
  };
  for (const e of campus.edges) {
    const link = e.kind === "building_link", a = link ? end(e.from, e) : nodes.get(e.from), b = link ? end(e.to, e) : nodes.get(e.to);
    if (a && b) {
      if (!link || cars.has(a.id) || cars.has(b.id)) continue; // a stair or elevator the two share, or the doors of a car
      doors.set(a.id + b.id, { floor: a.floorId, at: point(b.point), out: toward(a.point, b.point), inner: point(a.point), to: b.floorId });
      doors.set(b.id + a.id, { floor: b.floorId, at: point(a.point), out: toward(b.point, a.point), inner: point(b.point), to: a.floorId });
      continue;
    }
    const n = a ?? b, inner = n && behind.get(n.id);
    if (!n || !inner) continue;
    const [x, z, rot] = entrance(n) ?? n.point;
    doors.set(n.id, { floor: n.floorId, at: point([x, z]), inner: point(inner.point),
      out: rot == null ? toward(inner.point, n.point) : point([Math.sin(rot), Math.cos(rot)]) });
  }
  return [...doors.values()];
}

function threshold(door: Door, x: number, z: number, dx: number, dz: number): Threshold {
  const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  return { door, x, z, ux, uz, bearing: Math.atan2(-ux, uz) };
}

/** Just inside a door. Where its drawn spot is off the walked floor, go from the corridor toward it until a wall stops you. */
export function indoorSide(nav: Nav, door: Door): Threshold {
  const { at, out, inner } = door;
  // a link's spot lies in the next building: step back to the corridor before asking for the nearest free spot
  const far = Math.max(2, Math.hypot(at.x - inner.x, at.z - inner.z));
  let back = 0.8;
  while (back <= far && !nav.clear(at.x - back * out.x, at.z - back * out.z)) back += 0.4;
  const { x, z } = back <= far ? { x: at.x - back * out.x, z: at.z - back * out.z } : nav.land(inner);
  const dx = at.x - x, dz = at.z - z, l = Math.hypot(dx, dz) || 1;
  const t = Math.max(0, nav.world.boom(x, z, dx, dz) - 0.55 / l);
  return threshold(door, x + t * dx, z + t * dz, dx, dz);
}

const NEAR = 1.45; // m from such a link to the shared wall: the most that still leaves every other link of the campus alone
/** A link between overlapping plans: its two ends lie along the wall they share, not across it. Then it goes through that wall
 *  square, halfway between the ends, so both sides meet. `walls` from `shell` on are the floor's outer ones; a few plans have none. */
export function wallSide(nav: Pick<Nav, "clear">, door: Door, walls: Float32Array, shell: number): Threshold | null {
  const { at, out, inner } = door, mx = (at.x + inner.x) / 2, mz = (at.z + inner.z) / 2;
  if (Math.hypot(at.x - inner.x, at.z - inner.z) > 3) return null; // far apart, the ends tell the way well enough
  const bare = shell >= walls.length;
  if (bare && nav.clear(at.x - 0.8 * out.x, at.z - 0.8 * out.z)) return null;
  let best = NEAR, x = 0, z = 0, nx = 0, nz = 0;
  for (let i = bare ? 0 : shell; i < walls.length; i += 4) {
    const dx = walls[i + 2] - walls[i], dz = walls[i + 3] - walls[i + 1], l = Math.hypot(dx, dz);
    if (!l) continue;
    const k = Math.min(1, Math.max(0, ((mx - walls[i]) * dx + (mz - walls[i + 1]) * dz) / (l * l)));
    const d = Math.hypot(walls[i] + k * dx - mx, walls[i + 1] + k * dz - mz);
    if (d >= best || l < 1) continue;
    best = d, nx = dz / l, nz = -dx / l;
    const off = (walls[i] - mx) * nx + (walls[i + 1] - mz) * nz; // straight ahead on the wall's line, also where it stops short of the doorway
    x = mx + off * nx, z = mz + off * nz;
  }
  const across = out.x * nx + out.z * nz;
  if (best === NEAR || Math.abs(across) > 0.7) return null;
  for (const s of across < 0 ? [-1, 1] : [1, -1]) {
    const lx = x - 0.69 * s * nx, lz = z - 0.69 * s * nz;
    if (nav.clear(lx, lz)) return threshold(door, lx, lz, s * nx, s * nz);
  }
  return null;
}

/** Free metres from (x, z) along (dx, dz) at eye height, up to `far`. */
export type Sight = (x: number, z: number, dx: number, dz: number, far: number) => number;

/** Just outside a door. The outdoor map only knows roofs: where one juts out over the door, open the way up to the wall. */
export function outdoorSide(world: CollisionWorld, door: Door, sight: Sight): Threshold | null {
  const { at, out } = door;
  for (let r = 0; r <= 13; r += 0.25) for (let k = 0; k < (r ? 25 : 1); k++) {
    // fan out from the way the door faces
    const a = Math.atan2(out.x, out.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 24;
    const dx = Math.sin(a), dz = Math.cos(a);
    if (!world.clear(at.x + r * dx, at.z + r * dz)) continue;
    let off = r + 0.5;
    if (r > 2) {
      const x = at.x + r * dx, z = at.z + r * dz, free = Math.max(0, Math.min(r - 0.4, sight(x, z, -dx, -dz, r)) - 1);
      world.open(x, z, -free * dx, -free * dz);
      off = r - free;
    }
    if (!world.clear(at.x + off * dx, at.z + off * dz)) off = r;
    return threshold(door, at.x + off * dx, at.z + off * dz, -dx, -dz);
  }
  return null;
}

/** Whether a step by (dx, dz) heads the way the door is from its landing. */
export const toward = (t: Threshold, dx: number, dz: number) => dx * t.ux + dz * t.uz > 0.6 * Math.hypot(dx, dz);

/** Whether a step by (dx, dz) pushes against the door from its threshold. Walking past or away from it doesn't. */
export function pushes(t: Threshold, p: Point, dx: number, dz: number) {
  const x = p.x - t.x, z = p.z - t.z, s = x * t.ux + z * t.uz;
  // from -0.1: some landings already touch the wall, with no room to step past them
  return s > -0.1 && s < 1.5 && Math.abs(x * t.uz - z * t.ux) < 0.9 && toward(t, dx, dz);
}

/** Whether an outside door stands in the way of a link: just before it, facing the same way. */
export function blocks({ at, out }: Door, link: Door) {
  const x = link.at.x - at.x, z = link.at.z - at.z, ahead = x * out.x + z * out.z;
  return ahead > 0 && ahead < 4 && Math.abs(x * out.z - z * out.x) < 1.5 && link.out.x * out.x + link.out.z * out.z > 0.9;
}

/** Whether `back` is the same link as `d`, from its other side: two links can start at one spot. */
export const leadsBack = (d: Door, back: Door) =>
  back.floor === d.to && back.to === d.floor && same(back.at, d.inner) && same(back.inner, d.at);
const same = (a: Point, b: Point) => a.x === b.x && a.z === b.z;

export const nearest = (list: Threshold[], p: Point) => list.reduce<Threshold | undefined>((best, t) =>
  !best || Math.hypot(t.x - p.x, t.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z) ? t : best, undefined);
