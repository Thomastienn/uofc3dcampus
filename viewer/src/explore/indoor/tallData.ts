// Spaces open over several storeys, from scripts/build_tall_spaces.py (data/interiors/tall/<building>.json).
import type { Point } from "../../../../schema/floorplan";
import type { Built, BuiltFloor } from "../../campus/scene";
import { nearby } from "./nearby.ts";

/** Piece kinds. CLEAR is never in the data: a dressing draws that piece itself (explore/dressing). */
export const RAIL = 1, NONE = 2, CLEAR = 3;
/** [ax, az, bx, bz, kind, ring]: a piece of the space's outline on an upper floor: a wall (0), an open edge (1) or no slab beside it (2). */
export type Piece = [number, number, number, number, number, number];
/** `floor` is the slab it stands on, `top` the metres above the building's ground floor, `rings` its outline then holes,
 * `cut` the same inside the slab outline: the hole for the ceiling. Without rings it is only that hole, and a dressing draws the rest. */
export interface Tall { floor: string; top: number; rings: Point[][]; cut: Point[][]; edges: Record<string, Piece[]> }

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

/** The spaces floor `w` stands in, and those it looks into from above. */
export function around(b: Built, w: BuiltFloor, all: Tall[]) {
  const level = new Map(b.floors.map((f) => [f.id, f.y]));
  return {
    stand: all.filter((s) => s.floor === w.id),
    beside: all.filter((s) => level.get(s.floor)! < w.y && w.y < s.top),
  };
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
