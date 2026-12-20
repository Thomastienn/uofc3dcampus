import type { NavGraph, NavNode } from "../../../../schema/floorplan";
import type { BuiltFloor } from "../../campus/scene";
import { pairOffset } from "../../interior/planProps/props.ts";
import type { Point, Start } from "../motion";
import { inferDoor, outerWalls, partitions } from "./partitions.ts";

const range = (x: number, z: number, n: NavNode) => Math.hypot(n.point[0] - x, n.point[1] - z);

/** Free walking on one loaded floor. Graph links supply the doorway cut directions and good viewpoints,
 *  while the actual wall lines constrain the player between graph nodes. */
export function navigation(f: BuiltFloor, graph: NavGraph, rings?: [number, number][][]) {
  const nodes = graph.nodes.filter(n => n.floorId === f.id);
  // A plan can load without its graph (partial offline cache).
  if (!nodes.length) for (const [, x, z, id] of f.rooms) nodes.push({ id, floorId: f.id, kind: "space", point: [x, z] });
  const byId = new Map(nodes.map(n => [n.id, n]));
  const links = new Map(nodes.map(n => [n, [] as NavNode[]]));
  const main = new Set<NavNode>();
  for (const e of graph.edges) {
    if (e.kind !== "walk") continue;
    const a = byId.get(e.from), b = byId.get(e.to);
    if (!a || !b) continue;
    links.get(a)!.push(b);
    links.get(b)!.push(a);
    if (e.public) main.add(a).add(b);
  }

  const doors = nodes.filter(n => n.kind === "door").map(n => {
    const [a, b] = links.get(n)!.filter(v => v.kind !== "door");
    // Keep the order used by walkClip.door, including the one-sided case.
    const p = a ?? n, q = b ?? n;
    const door = n.rot == null ? { ...n, ...inferDoor(f.walls, ...n.point,
      Math.atan2(q.point[0] - p.point[0], q.point[1] - p.point[1])) } : n;
    const [x, z] = door.point;
    const path = a && b ? [a, door, b] : a ? [a, door] : [door];
    return { x, z, rot: door.rot!, half: 0.46 + pairOffset(n.w), path };
  });
  const { world, clear } = partitions(f, doors, rings);
  /** The building's outer walls alone, for walking through everything inside them. */
  const hull = partitions({ ...f, walls: outerWalls(f), shell: 0 }, []).world;
  function door(p: Point): NavNode[] {
    let best = 2.5 ** 2, near: NavNode[] = [];
    for (const d of doors) {
      const d2 = (p.x - d.x) ** 2 + (p.z - d.z) ** 2;
      if (d2 < best) best = d2, near = d.path;
    }
    return near;
  }

  /** Look along a long, unblocked stretch of the corridor. In a room, prefer a view toward a door. */
  function view(x: number, z: number, n?: NavNode) {
    let score = -1, bearing = 0;
    function tryFacing(a: number, bonus: number) {
      const dx = Math.sin(a), dz = -Math.cos(a);
      const front = 12 * world.boom(x, z, dx * 12, dz * 12);
      const value = front + (front > 1 ? bonus : 0) + world.boom(x, z, -dx * 4, -dz * 4);
      if (value > score) score = value, bearing = a;
    }
    if (n) for (const other of links.get(n)!) {
      if (range(x, z, other) < 0.1) continue;
      const aligned = n.kind === "corridor" ? other.kind === "corridor" : other.kind === "door";
      tryFacing(Math.atan2(other.point[0] - x, z - other.point[1]), aligned ? 4 : 1);
    }
    if (score < 5) for (let i = 0; i < 8; i++) tryFacing(i * Math.PI / 4, 0);
    return { start: { x, z, bearing }, score };
  }

  const safe = nodes.filter(n => n.kind !== "door" && n.kind !== "exit" && clear(...n.point));
  function lobby(): Start {
    const exits = nodes.filter(n => n.kind === "exit" && !n.out);
    const x = nodes.reduce((s, n) => s + n.point[0], 0) / nodes.length;
    const z = nodes.reduce((s, n) => s + n.point[1], 0) / nodes.length;
    const candidates = safe.filter(n => n.kind === "corridor").map(n => {
      let entry = Infinity;
      for (const exit of exits) entry = Math.min(entry, range(...n.point, exit));
      const priority = (main.has(n) ? 3 : 0) + Math.min(3, links.get(n)!.length)
        - Math.min(5, entry * 0.13) - range(x, z, n) * 0.025;
      return { n, priority };
    }).sort((a, b) => b.priority - a.priority);
    let best: Start | undefined, high = -Infinity;
    for (const { n, priority } of candidates.slice(0, 48)) {
      const spot = view(...n.point, n);
      if (spot.score + priority > high) best = spot.start, high = spot.score + priority;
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
    const own = room && byId.get(room[3]);
    if (own && safe.includes(own)) {
      if (free && visible(own)) return view(x, z, own).start;
      return view(...own.point, own).start;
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
    return view(...near[0].n.point, near[0].n).start;
  }

  return { world, hull, clear, land, door };
}
