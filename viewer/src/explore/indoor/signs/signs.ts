// Puts up the signs of a walked storey: which there are comes from its nav graph (directions.ts, landmarks.ts, rooms.ts), and here each
// gets a place clear of the walls and of the others. Their look and the places are illustrative.
import type { NavGraph, Point } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { inside } from "../../../geometry.ts";
import { accent } from "../surfaces/palette.ts";
import { CEILING } from "../surfaces/slabs.ts";
import { beyond, boards } from "./directions.ts";
import { exitSigns, here, landmarks, type Where } from "./landmarks.ts";
import { faceWidth, signMesh, type Panel } from "./panels.ts";
import { roomSigns } from "./rooms.ts";
import { walkways, type Link } from "./ways.ts";

export interface SignInfo {
  where: Where;
  links: Link[];
  /** Its doors to the outside. */
  exits: Parameters<typeof exitSigns>[0];
  use: (room: string) => string | undefined;
}

type Segment = [number, number, number, number];

/** Metres from (x, z) along the unit vector (ux, uz) to the first of `walls`, `far` at most. */
function reach(walls: Segment[], x: number, z: number, ux: number, uz: number, far: number) {
  for (const [ax, az, bx, bz] of walls) {
    const dx = bx - ax, dz = bz - az, px = ax - x, pz = az - z, across = ux * dz - uz * dx;
    const s = (px * dz - pz * dx) / across, k = (px * uz - pz * ux) / across;
    if (s > 0 && s < far && k >= 0 && k <= 1) far = s;
  }
  return far;
}

/** Every sign of the storey, each where it hangs free. `off`: spots with no ceiling to hang from. */
export function layout(f: BuiltFloor, graph: NavGraph, info: SignInfo, off: (x: number, z: number) => boolean = () => false) {
  const color = accent(info.where.code), ways = walkways(f, graph, info.links), up: Panel[] = [], walls: Segment[] = [];
  for (let i = 0; f.walls && i < f.walls.length; i += 4) walls.push([f.walls[i], f.walls[i + 1], f.walls[i + 2], f.walls[i + 3]]);
  // the wall goes on over a door
  for (const { floorId, kind, rot, w = 1, point: [x, z] } of graph.nodes) if (floorId === f.id && kind === "door" && rot != null)
    walls.push([x - w / 2 * Math.cos(rot), z + w / 2 * Math.sin(rot), x + w / 2 * Math.cos(rot), z - w / 2 * Math.sin(rot)]);

  const clear = (p: Panel) => {
    const at = fitted(p, p.w);
    return at?.x === p.x && at.z === p.z;
  };
  /** Put a sign up unless another is in its place. */
  function put(p: Panel) {
    const line = (o: Panel, room = 0): Segment => {
      const a = o.w / 2 + room, c = Math.cos(o.rot), s = Math.sin(o.rot);
      return [o.x - a * c, o.z + a * s, o.x + a * c, o.z - a * s];
    };
    const free = !off(p.x, p.z) && up.every((o) => {
      if (Math.abs(o.x - p.x) + Math.abs(o.z - p.z) > 4 || o.y >= p.y + p.h || p.y >= o.y + o.h) return true;
      if (Math.abs(Math.sin(o.rot - p.rot)) < 0.5) { // side by side or one behind the other
        const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot);
        return Math.abs(dx * c - dz * s) > (o.w + p.w) / 2 || Math.abs(dx * s + dz * c) > 0.15;
      }
      const [ax, az, bx, bz] = line(p, 0.05), l = Math.hypot(bx - ax, bz - az);
      return reach([line(o, 0.05)], ax, az, (bx - ax) / l, (bz - az) / l, l) === l;
    });
    if (free) up.push(p);
    return free;
  }
  /** The widest the sign can be there, moved to the middle of the gap between the walls if it is too narrow; null when that is under `least`. */
  function fitted(p: Panel, least: number): Panel | null {
    const c = Math.cos(p.rot), s = Math.sin(p.rot), half = p.w / 2 + 0.08;
    const right = reach(walls, p.x, p.z, c, -s, 2 * half), left = reach(walls, p.x, p.z, -c, s, 2 * half), w = Math.min(p.w, left + right - 0.16);
    if (w < least) return null;
    const by = Math.min(right - w / 2 - 0.08, Math.max(0, w / 2 + 0.08 - left));
    return { ...p, w, x: p.x + by * c, z: p.z - by * s };
  }

  const alarmed = graph.nodes.filter((n) => n.floorId === f.id && n.out === "emergency");
  const exits = info.exits.filter(({ at }) => !alarmed.some(({ point: [x, z] }) => Math.hypot(x - at.x, z - at.z) < 3));
  const marks = landmarks(f, graph, info.where, color);
  up.push(...marks.frames);
  for (const p of [...marks.boards, ...exitSigns(exits, color)]) {
    const at = fitted(p, 0.7);
    if (at) put(at);
  }
  for (const { at, other } of marks.blades) for (const p of [at, other]) if (clear(p) && put(p)) break;

  const hang = (x: number, z: number, ux: number, uz: number, front: Panel["front"] & object, back = here(info.where)) => {
    const h = 0.2 * front.rows.length + 0.09, need = Math.min(2.6, Math.max(faceWidth(front, h), 0.9));
    const at = fitted({ x, z, y: CEILING - 0.1 - h, rot: Math.atan2(-ux, -uz), w: need, h, d: 0.05, color, front, back, rods: CEILING }, Math.max(0.8, 0.6 * need));
    if (at) put(at);
  };
  for (const { x, z, ux, uz, rows } of boards(ways)) hang(x, z, ux, uz, { rows });
  // A door across a corridor says what it leads to.
  ways.spots.forEach((s, i) => {
    const halls = s.door && !s.locked ? s.next.filter(([j]) => ways.spots[j].hall) : [];
    if (halls.length !== 2) return;
    const [a, b] = halls.map(([j]) => ways.spots[j].at), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, all = ways.branches([i]);
    for (const k of [1, -1]) {
      const ux = k * (b[0] - a[0]) / l, uz = k * (b[1] - a[1]) / l, front = beyond(s.at, all, ways.rooms, ux, uz);
      if (front) hang(s.at[0] - 0.25 * ux, s.at[1] - 0.25 * uz, ux, uz, front);
    }
  });

  const rooms = roomSigns(f, graph, color, info.use);
  rooms.plates.forEach(put);
  for (const p of rooms.blades) if (clear(p)) put(p);
  return up;
}

export function signs(f: BuiltFloor, graph: NavGraph, info: SignInfo, holes: Point[][] = [], cut?: { inside(x: number, z: number): boolean }) {
  const all = layout(f, graph, info, (x, z) => !!cut?.inside(x, z) || holes.some((ring) => inside([x, z], ring)));
  return all.length ? signMesh(all) : null;
}
