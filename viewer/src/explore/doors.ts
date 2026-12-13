// The only ways in and out of a building: its outside doors and its links to the next building.
// bake.ts finds them in the nav graphs (data/doors.json). Here they get the spots a walker touches and lands on.
import type { NavGraph, NavNode } from "../../../schema/floorplan";
import type { CollisionWorld } from "./collision";
import type { navigation } from "./indoor/navigation";
import type { Point, Start } from "./motion";

/** `out` points away from the building and `inner` is the graph node behind the door, on `floor`. `to`: the floor a link leads to. */
export interface Door { floor: string; at: Point; out: Point; inner: Point; to?: string }
/** Where a door is used from: the landing, facing away from the door, and the unit vector from there to the door. */
export interface Threshold extends Start { door: Door; ux: number; uz: number }
type Nav = Pick<ReturnType<typeof navigation>, "world" | "clear" | "land">;

const cm = (v: number) => Math.round(v * 100) / 100;
const point = ([x, z]: readonly number[]) => ({ x: cm(x), z: cm(z) });

/** `entrance`: [x, z, rot] of the door drawn for an exit node, where the plans place one. */
export function findDoors(campus: NavGraph, graphs: NavGraph[], entrance: (n: NavNode) => number[] | undefined) {
  const nodes = new Map(graphs.flatMap((g) => g.nodes.map((n) => [n.id, n] as const)));
  const behind = new Map<string, NavNode>();
  for (const g of graphs) for (const { from, to } of g.edges) {
    if (nodes.get(from)?.kind === "exit") behind.set(from, nodes.get(to)!);
    if (nodes.get(to)?.kind === "exit") behind.set(to, nodes.get(from)!);
  }
  const doors = new Map<string, Door>();
  const toward = (a: readonly number[], b: readonly number[]) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return point([dx / l, dz / l]);
  };
  for (const e of campus.edges) {
    const a = nodes.get(e.from), b = nodes.get(e.to);
    if (a && b) {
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
  let x = at.x - 0.8 * out.x, z = at.z - 0.8 * out.z;
  if (!nav.clear(x, z)) ({ x, z } = nav.land(inner));
  const dx = at.x - x, dz = at.z - z, l = Math.hypot(dx, dz) || 1;
  const t = Math.max(0, nav.world.boom(x, z, dx, dz) - 0.55 / l);
  return threshold(door, x + t * dx, z + t * dz, dx, dz);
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

/** Whether a step by (dx, dz) pushes against the door from its threshold. Walking past or away from it doesn't. */
export function pushes(t: Threshold, p: Point, dx: number, dz: number) {
  const x = p.x - t.x, z = p.z - t.z, s = x * t.ux + z * t.uz;
  return s > 0.02 && s < 1.5 && Math.abs(x * t.uz - z * t.ux) < 0.9 && dx * t.ux + dz * t.uz > 0.6 * Math.hypot(dx, dz);
}

/** The spot in the outer wall a link comes in through, as a door for walkClip to open. */
export function wayIn(floorId: string, t: Threshold): NavNode[] {
  const reach = 0.69; // m from a landing to the wall it stops at: indoorSide's 0.55 and the camera's 0.14
  return [{ id: "", kind: "door", floorId, point: [t.x + reach * t.ux, t.z + reach * t.uz], rot: Math.atan2(t.ux, t.uz), w: 1.8 }];
}

export const nearest =(list: Threshold[], p: Point) => list.reduce<Threshold | undefined>((best, t) =>
  !best || Math.hypot(t.x - p.x, t.z - p.z) < Math.hypot(best.x - p.x, best.z - p.z) ? t : best, undefined);
