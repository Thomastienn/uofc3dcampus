import type { NavGraph, NavNode } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { inside } from "../../../geometry.ts";
import type { Point, Start } from "../../motion";
import { doorways } from "./doorways.ts";
import type { Way } from "../../links/classify";
import { hull as passable, openings, passages } from "../../links/passage.ts";
import { outerWalls, partitions } from "./partitions.ts";
import { joined, strays } from "./strays.ts";
import { walk, ways } from "./walk.ts";

const range = (x: number, z: number, n: NavNode) => Math.hypot(n.point[0] - x, n.point[1] - z);

/** Free walking on one loaded floor. Graph links supply the doorway cut directions and good viewpoints,
 *  while the actual wall lines constrain the player between graph nodes. `missing`: where there is no floor: the one thing inside that stops a walker as an outer wall does.
 *  `seats`: what there is to stand on at this height where the floor has no slab. */
export function navigation(f: BuiltFloor, graph: NavGraph, rings: [number, number][][] = [], through: Way[] = [], missing: [number, number][][] = [], seats?: (x: number, z: number) => boolean) {
  const nodes = graph.nodes.filter(n => n.floorId === f.id);
  // A plan can load without its graph (partial offline cache).
  if (!nodes.length) for (const [, x, z, id] of f.rooms) nodes.push({ id, floorId: f.id, kind: "space", point: [x, z] });
  const byId = new Map(nodes.map(n => [n.id, n]));
  const links = new Map(nodes.map(n => [n, [] as NavNode[]]));
  for (const e of graph.edges) {
    if (e.kind !== "walk") continue;
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    links.get(a)!.push(b);
    links.get(b)!.push(a);
  }

  const doors = doorways(nodes, links);
  const past = passages(f), gaps = through.flatMap(openings), { world, clear } = partitions(f, [...doors, ...gaps], [...rings, ...missing], past, seats);
  /** The building's outer walls alone, open at the ways to the next buildings, for walking through everything inside them. */
  const hull = partitions({ ...f, walls: passable(joined(outerWalls(f), strays(f.areas, outerWalls(f))), through), shell: 0 }, [], missing).world;
  function door(p: Point): NavNode[] {
    let best = 2.5 ** 2, near: NavNode[] = [];
    for (const d of doors) {
      const d2 = (p.x - d.x) ** 2 + (p.z - d.z) ** 2;
      if (d2 < best) best = d2, near = d.path;
    }
    return near;
  }

  /** Metres seen from a spot along (dx, dz), a unit, up to 25: doors stand shut until someone is at them. */
  function reach(x: number, z: number, dx: number, dz: number) {
    let far = 25;
    for (const d of doors) {
      const u = Math.sin(d.rot), v = Math.cos(d.rot), slope = dx * u + dz * v;
      const t = ((d.x - x) * u + (d.z - z) * v) / slope;
      if (t > 0 && t < far && Math.abs((x + t * dx - d.x) * v - (z + t * dz - d.z) * u) < d.half) far = t;
    }
    return far * world.boom(x, z, far * dx, far * dz);
  }
  /** How much is seen from a spot: the root of the floor area in a 60 degree view up to 25 m away, more for what is straight ahead. */
  function sees(x: number, z: number, bearing: number) {
    let area = 0;
    for (const [a, weight] of [[-0.5, 0.5], [-0.25, 1], [0, 2], [0.25, 1], [0.5, 0.5]])
      area += weight * reach(x, z, Math.sin(bearing + a), -Math.cos(bearing + a)) ** 2 / 8;
    return Math.sqrt(area);
  }
  /** Face the widest view: along the corridor from its node `n`, else any way round. */
  function view(x: number, z: number, n?: NavNode) {
    let score = -1, bearing = 0;
    function tryFacing(a: number) {
      const value = sees(x, z, a);
      if (value > score) score = value, bearing = a;
    }
    if (n?.kind === "corridor") for (const other of links.get(n)!)
      if (other.kind === "corridor" && range(x, z, other) > 0.1) tryFacing(Math.atan2(other.point[0] - x, z - other.point[1]));
    if (score < 7) for (let i = 0; i < 24; i++) tryFacing(i * Math.PI / 12);
    return { start: { x, z, bearing }, score };
  }
  /** A step inside the room's door with the widest view: over its furniture, as someone who walks in sees it. */
  function entry(own: NavNode): Start | undefined {
    return doors.filter(d => d.path.includes(own)).flatMap(d => [0.9, 1.6].map(step => {
      const u = Math.sin(d.rot), v = Math.cos(d.rot), side = Math.sign((own.point[0] - d.x) * u + (own.point[1] - d.z) * v) || 1;
      return { x: d.x + step * side * u, z: d.z + step * side * v };
    })).filter(p => clear(p.x, p.z) && world.boom(p.x, p.z, own.point[0] - p.x, own.point[1] - p.z) === 1)
      .map(p => view(p.x, p.z)).sort((a, b) => b.score - a.score)[0]?.start;
  }

  const safe = nodes.filter(n => n.kind !== "door" && n.kind !== "exit" && clear(...n.point));
  /** In the corridors by the exits, or by the stairs and elevators on a floor without one: the longest view past the most doors. */
  function lobby(): Start {
    const exits = nodes.filter(n => n.kind === "exit" && !n.out);
    const ins = exits.length ? exits : nodes.filter(n => n.kind === "stair" || n.kind === "elevator");
    const far = new Map<NavNode, number>();
    for (const { n, m } of walk(ways({ nodes, edges: graph.edges }), ins.map(n => ({ n, m: 0 })))) far.set(n, m);
    const candidates = safe.filter(n => n.kind === "corridor" && !past.some(r => inside(n.point, r))) // not out on a bridge
      .map(n => ({ n, priority: -Math.min(8, 0.2 * (far.get(n) ?? Infinity)) })).sort((a, b) => b.priority - a.priority);
    let best: Start | undefined, high = -Infinity;
    for (const { n, priority } of candidates.slice(0, 32)) {
      const { start, score } = view(...n.point, n), { x, z, bearing } = start;
      const passed = doors.filter(d => {
        const dx = d.x - x, dz = d.z - z, l = Math.hypot(dx, dz);
        return l < 15 && dx * Math.sin(bearing) - dz * Math.cos(bearing) > 0.8 * l && world.boom(x, z, dx, dz) * l > l - 0.5;
      }).length;
      const value = score + priority + Math.min(8, passed);
      if (value > high) best = start, high = value;
    }
    if (best) return best;
    if (safe.length) return view(...safe[0].point, safe[0]).start;
    // Last resort on a traced floor where all labels sit on walls.
    const seed = nodes[0]?.point ?? [f.walls?.[0] ?? 0, f.walls?.[1] ?? 0];
    for (let r = 0; r < 10; r += 0.3) for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, u = seed[0] + r * Math.sin(a), v = seed[1] + r * Math.cos(a);
      if (clear(u, v)) return view(u, v).start;
    }
    return view(...seed).start;
  }

  /** Keep a tap when it is clear and reachable. Room numbers can be offset: check the room's
   *  own node first so a label on a wall doesn't place the player in the neighbouring room. */
  function land(target?: Point, label?: string, bearing?: number): Start {
    const start = pick(target, label);
    return bearing == null ? start : { ...start, bearing };
  }
  function pick(target?: Point, label?: string): Start {
    const room = label && f.rooms.find(r => r[0] === label);
    if (room) target ??= { x: room[1], z: room[2] };
    if (!target || !safe.length) return lobby();
    const { x, z } = target;
    const free = clear(x, z);
    const visible = (n: NavNode) => world.boom(x, z, n.point[0] - x, n.point[1] - z) === 1;
    const own = room ? byId.get(room[3]) : undefined;
    if (own && safe.includes(own)) {
      return entry(own) ?? (free && visible(own) ? view(x, z) : view(...own.point)).start;
    }
    const near = safe.map(n => ({ n, d: range(x, z, n) })).sort((a, b) => a.d - b.d);
    if (free) for (const { n, d } of near) {
      if (d > 8) break;
      if (visible(n)) return view(x, z, n).start;
    }
    // A tap just inside a wall or on the line itself: approach the point from a clear side.
    for (const { n, d } of near.slice(0, 4)) {
      if (d > 8) break;
      const [a, b] = n.point, p = world.move(a, b, x - a, z - b);
      if (Math.hypot(p.x - x, p.z - z) < 0.75 && clear(p.x, p.z)) return view(p.x, p.z, n).start;
    }
    // A stair whose middle lies under its steps: before its door, facing it.
    if (own?.kind === "stair") for (const { n } of near) for (const d of links.get(n)!) {
      const [a, b] = n.point, u = d.point[0] - a, v = d.point[1] - b, l = Math.hypot(u, v);
      if (links.get(d)!.includes(own) && world.boom(a, b, u, v) * l > l - 0.3) return { x: a, z: b, bearing: Math.atan2(u, -v) };
    }
    return view(...near[0].n.point, near[0].n).start;
  }

  return { world, hull, clear, land, door };
}
