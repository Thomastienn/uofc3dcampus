// Puts up the signs of a walked storey: which there are comes from its nav graph (directions.ts, landmarks.ts, rooms.ts), and here each
// gets a place clear of the walls and of the others. Their look and the places are illustrative.
import type { NavGraph, Point } from "../../../../../schema/floorplan";
import type { BuiltFloor } from "../../../campus/scene";
import { inside } from "../../../geometry.ts";
import { nearby } from "../nearby.ts";
import type { Steps } from "../../../paced.ts";
import { accent } from "../surfaces/palette.ts";
import { CEILING } from "../surfaces/slabs.ts";
import { boards, type Board } from "./directions.ts";
import { behind, exitSigns, landmarks, type Where } from "./landmarks.ts";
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
export function* layout(f: BuiltFloor, graph: NavGraph, info: SignInfo, off: (x: number, z: number) => boolean = () => false): Steps<Panel[]> {
  const color = accent(info.where.code), up: Panel[] = [], walls: Segment[] = [];
  for (let i = 0; f.walls && i < f.walls.length; i += 4) walls.push([f.walls[i], f.walls[i + 1], f.walls[i + 2], f.walls[i + 3]]);
  // the wall goes on over a door
  for (const { floorId, kind, rot, w = 1, point: [x, z] } of graph.nodes) if (floorId === f.id && kind === "door" && rot != null)
    walls.push([x - w / 2 * Math.cos(rot), z + w / 2 * Math.sin(rot), x + w / 2 * Math.cos(rot), z - w / 2 * Math.sin(rot)]);
  const wallsBy = nearby(walls.length, (i) => walls[i]);
  const free = (x: number, z: number, ux: number, uz: number, far: number) =>
    reach(wallsBy(x, z, x + ux * far, z + uz * far, 0.01).map((i) => walls[i]), x, z, ux, uz, far);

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
    const alone = !off(p.x, p.z) && up.every((o) => {
      if (Math.abs(o.x - p.x) + Math.abs(o.z - p.z) > 4 || o.y >= p.y + p.h || p.y >= o.y + o.h) return true;
      if (Math.abs(Math.sin(o.rot - p.rot)) < 0.5) { // side by side or one behind the other
        const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot);
        return Math.abs(dx * c - dz * s) > (o.w + p.w) / 2 || Math.abs(dx * s + dz * c) > 0.15;
      }
      const [ax, az, bx, bz] = line(p, 0.05), l = Math.hypot(bx - ax, bz - az);
      return reach([line(o, 0.05)], ax, az, (bx - ax) / l, (bz - az) / l, l) === l;
    });
    if (alone) up.push(p);
    return alone;
  }
  /** The widest the sign can be there, moved to the middle of the gap between the walls if it is too narrow; null when that is under `least`. */
  function fitted(p: Panel, least: number): Panel | null {
    const c = Math.cos(p.rot), s = Math.sin(p.rot), half = p.w / 2 + 0.08;
    const right = free(p.x, p.z, c, -s, 2 * half), left = free(p.x, p.z, -c, s, 2 * half), w = Math.min(p.w, left + right - 0.16);
    if (w < least) return null;
    const by = Math.min(right - w / 2 - 0.08, Math.max(0, w / 2 + 0.08 - left));
    return { ...p, w, x: p.x + by * c, z: p.z - by * s };
  }

  const alarmed = graph.nodes.filter((n) => n.floorId === f.id && n.out === "emergency");
  const exits = info.exits.filter(({ at }) => !alarmed.some(({ point: [x, z] }) => Math.hypot(x - at.x, z - at.z) < 3));
  const marks = landmarks(f, graph, info.where, color);
  up.push(...marks.frames.filter(clear));
  for (const p of [...marks.boards, ...exitSigns(exits, color)]) {
    const at = fitted(p, 0.7);
    if (at) put(at);
  }
  for (const places of marks.blades) places.some((p) => clear(p) && put(p));

  const all = yield* boards(walkways(f, graph, info.links)), backs = new Set<Board>();
  for (const b of all) {
    yield;
    if (backs.has(b)) continue;
    // two signs in one place are the two sides of one
    const other = all.find((o) => o !== b && o.ux * b.ux + o.uz * b.uz < -0.9 && Math.hypot(o.x - b.x, o.z - b.z) < 0.2);
    if (other) backs.add(other);
    const front = { rows: b.rows }, back = other ? { rows: other.rows } : behind(info.where), h = 0.2 * Math.max(b.rows.length, other?.rows.length ?? 0) + 0.09;
    const need = Math.min(2.6, Math.max(faceWidth(front, h), other ? faceWidth(back, h) : 0, 0.9));
    const at = fitted({ x: b.x, z: b.z, y: CEILING - 0.1 - h, rot: Math.atan2(-b.ux, -b.uz), w: need, h, d: 0.05, color, front, back, rods: CEILING }, Math.max(0.8, 0.6 * need));
    if (at) put(at);
  }

  yield;
  const rooms = roomSigns(f, graph, color, info.use);
  for (const p of rooms.plates) {
    yield;
    const at = fitted(p, 0.4);
    if (at) put(at);
  }
  for (const p of rooms.blades) {
    yield;
    if (clear(p)) put(p);
  }
  return up;
}

export function* signs(f: BuiltFloor, graph: NavGraph, info: SignInfo, holes: Point[][] = [], cut?: { inside(x: number, z: number): boolean }) {
  const all = yield* layout(f, graph, info, (x, z) => !!cut?.inside(x, z) || holes.some((ring) => inside([x, z], ring)));
  return all.length ? yield* signMesh(all) : null;
}
