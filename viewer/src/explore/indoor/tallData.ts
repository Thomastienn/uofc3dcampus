// Spaces open over several storeys, from scripts/build_tall_spaces.py (data/interiors/tall/<building>.json).
import type { Point } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { inside, triangulate } from "../../geometry.ts";
import { nearby } from "./nearby.ts";

/** Piece kinds. CLEAR: nothing is drawn there, as the hall goes on past it or a dressing draws that piece itself (explore/dressing). */
export const RAIL = 1, NONE = 2, CLEAR = 3;
/** [ax, az, bx, bz, kind, ring]: a piece of the space's outline on an upper floor: a wall (0), an open edge (1), no slab beside it (2) or more of the hall (3). */
export type Piece = [number, number, number, number, number, number];
/** `floor` is the slab it stands on, `from` the lowest floor of the hall it is part of (none: `floor`), `top` the metres above the building's ground floor, `rings` its outline then holes,
 * `cut` the same inside the slab outline: the hole for the ceiling. Without rings it is only that hole, and a dressing draws the rest.
 * Of an opening drawn by hand (data/plan_manual.json): `through`, the floors whose outline lacks it, and `hall`, the same number for all pieces of one open hall. */
export interface Tall { floor: string; from?: string; top: number; rings: Point[][]; cut: Point[][]; edges: Record<string, Piece[]>; through?: string[]; hall?: number }

export async function tallSpaces(code: string): Promise<Tall[]> {
  try {
    const response = await fetch(`/interiors/tall/${code}.json`);
    if (response.ok) {
      const file: Record<string, Omit<Tall, "floor">[]> = await response.json();
      return Object.entries(file).flatMap(([floor, list]) => list.map((s) => ({ floor, ...s })));
    }
  } catch {} // Offline or without a file the floor keeps its flat ceiling.
  return [];
}

/** A space given by its outline, where a source shows more than the script finds. Its edge on the `upper` floors is a wall
 * unless a dressing says otherwise. The ring must not touch the outline of the floor it stands on. */
export function hollow(floor: string, top: number, ring: Point[], upper: string[]): Tall {
  const edge = ring.map(([x, z], i): Piece => [x, z, ...ring[(i + 1) % ring.length], 0, 0]);
  return { floor, top, rings: [ring], cut: [ring], edges: Object.fromEntries(upper.map((id) => [id, edge])) };
}

/** The spaces floor `w` stands in, and the others of the halls it looks into. */
export function around(b: Built, w: BuiltFloor, all: Tall[]) {
  const level = new Map(b.floors.map((f) => [f.id, f.y]));
  return {
    stand: all.filter((s) => s.floor === w.id),
    beside: all.filter((s) => s.floor !== w.id && level.get(s.from ?? s.floor)! <= w.y && w.y < s.top),
  };
}

/** Where floor `id` has no slab though its outline does not say so, as triangles: no floor or ceiling to draw there, and no way in. */
export const voids = (all: Tall[], id: string): Point[][] => all.filter((s) => s.through?.includes(id)).flatMap((s) => triangulate(s.rings));

const RAILING = 0.7; // m: a scan draws a railing as two lines and the counter along it as a third, this far from the edge at most
/** `walls` less those the plan of floor `id` draws along the open edges of its voids and in them: a scan's railings. Keeps the outer walls (from `shell` on). */
export function unrailed(walls: Float32Array, shell: number, all: Tall[], id: string) {
  const own = all.filter((s) => s.through?.includes(id));
  if (!own.length) return { walls, shell };
  const rails = own.flatMap((s) => s.edges[id].filter((p) => p[4] === RAIL)), keep: number[] = [];
  const by = (x: number, z: number) => rails.some(([ax, az, bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(ax + t * dx - x, az + t * dz - z) < RAILING;
  });
  const rail = (i: number) => by(walls[i], walls[i + 1]) && by(walls[i + 2], walls[i + 3]) && by((walls[i] + walls[i + 2]) / 2, (walls[i + 1] + walls[i + 3]) / 2);
  const over = (x: number, z: number) => own.some((s) => s.rings.filter((r) => inside([x, z], r)).length % 2);
  for (let i = 0; i < shell; i += 4) if (!rail(i) && !over((walls[i] + walls[i + 2]) / 2, (walls[i + 1] + walls[i + 3]) / 2)) keep.push(...walls.subarray(i, i + 4));
  return { walls: Float32Array.from([...keep, ...walls.subarray(shell)]), shell: keep.length };
}

const SHORT = 0.2, STEP = 0.25; // m: a shorter wall is the end of another one that meets the edge, unless the edge itself is drawn in such short steps: a curve
/** Whether shell wall `i` of `walls` runs along one of the pieces (most of its length within 30 cm and parallel). */
export function alongPieces(walls: Float32Array, pieces: Piece[]) {
  const by = nearby(pieces.length, (i) => pieces[i]);
  return (i: number) => {
    const ax = walls[i], az = walls[i + 1], dx = walls[i + 2] - ax, dz = walls[i + 3] - az, length = Math.hypot(dx, dz);
    if (length < 0.01) return false;
    const close = by(ax, az, ax + dx, az + dz, 0.31).filter((k) => length >= SHORT || Math.hypot(pieces[k][2] - pieces[k][0], pieces[k][3] - pieces[k][1]) < STEP);
    let near = 0;
    if (close.length) for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const x = ax + dx * t, z = az + dz * t;
      if (close.some((k) => {
        const [px, pz, qx, qz] = pieces[k], ux = qx - px, uz = qz - pz, len = Math.hypot(ux, uz);
        if (len < 1e-6 || Math.abs(ux * dx + uz * dz) < 0.97 * len * length) return false;
        const s = Math.max(0, Math.min(1, ((x - px) * ux + (z - pz) * uz) / (len * len)));
        return Math.hypot(px + s * ux - x, pz + s * uz - z) < 0.3;
      })) near++;
    }
    return near >= 3;
  };
}
