// The teaching wall of a flat room, from its plan outline, doors and outside walls (local/refs/rooms/gar/LAYOUTS.md
// "Where the front is"): never a wall with a door in its middle; front away from the doors; a narrow room fronts on a short
// wall; a deep one (over 12 m) on a long wall; windows (outside walls) at the side, rarely at the front.
import type { Point } from "../../../../schema/floorplan";
import { obb } from "../planProps/shapes.ts";
import type { Rect } from "../roomProps.ts";

/** A room seen from its seats: centre, unit (fx, fz) toward the front wall, w across, d deep (its bounding box). */
export interface Frame { x: number; z: number; fx: number; fz: number; w: number; d: number }

const NARROW = 1.4; // long side over short side: front on a short wall
const DEEP = 12; // m, farther from the front than this is too far to read the boards
const ON_WALL = 0.6; // m, a door this close to a wall's line is in it
const CORNER = 1.5; // m, a door this close to a wall's end is at its corner, not in its middle
const PROBE = 1.0; // m, past a wall: no space there makes it an outside wall (windows)

/** Point u across (toward local x = (fz, -fx)) and v toward the front, from the frame's centre. */
export const at = (f: Frame, u: number, v: number): Point => [f.x + u * f.fz + v * f.fx, f.z - u * f.fx + v * f.fz];

/** A w x d footprint centred at (u, v), its +z toward the front turned by `turn` (pi/2 faces +u, pi faces the back). */
export function rect(f: Frame, u: number, v: number, w: number, d: number, turn = 0): Rect {
  const rot = Math.atan2(f.fx, f.fz) + turn, [x, z] = at(f, u, v);
  return { x, z, ux: Math.sin(rot), uz: Math.cos(rot), hw: w / 2, hd: d / 2 };
}

/** (u, v) of a world point in the frame. */
const local = (f: Frame, [x, z]: Point) => ({ u: (x - f.x) * f.fz - (z - f.z) * f.fx, v: (x - f.x) * f.fx + (z - f.z) * f.fz });

/** The walls with doors and windows in photos of the room (looks.ts), as seen from its seats; undefined: not known. */
export interface Seen { doors?: ("front" | "back" | "left" | "right")[]; windows?: ("front" | "back" | "left" | "right")[] }
const SIDES = ["front", "left", "back", "right"] as const;
/** What a door or an outside wall counts where the photos show it, and against where they do not: more than all that is guessed. */
const MATCH = 6;

/** The four ways a room can face, scored; the best first. `outdoors(p)`: no space of the floor holds p. */
export function fronts(poly: Point[], doors: Point[], outdoors: (p: Point) => boolean, seen: Seen = {}): { frame: Frame; score: number }[] {
  const b = obb(poly);
  const sides: Frame[] = [
    { x: b.x, z: b.z, fx: b.ux, fz: b.uz, w: b.w, d: b.d },
    { x: b.x, z: b.z, fx: -b.ux, fz: -b.uz, w: b.w, d: b.d },
    { x: b.x, z: b.z, fx: b.uz, fz: -b.ux, w: b.d, d: b.w },
    { x: b.x, z: b.z, fx: -b.uz, fz: b.ux, w: b.d, d: b.w },
  ];
  const narrow = Math.max(b.w, b.d) / Math.min(b.w, b.d) > NARROW;
  return sides.map((f) => {
    let score = 0;
    for (const p of doors) {
      const { u, v } = local(f, p);
      if (seen.doors) {
        const off = [f.d / 2 - v, f.w / 2 - u, f.d / 2 + v, f.w / 2 + u]; // to each of SIDES: +u is on the left of who faces the front
        score += seen.doors.includes(SIDES[off.indexOf(Math.min(...off))]) ? MATCH : -MATCH;
        continue;
      }
      if (Math.abs(v - f.d / 2) < ON_WALL) score -= Math.abs(u) < f.w / 2 - CORNER ? 10 : 1; // in the front wall
      score += (f.d / 2 - v) / f.d; // 0 at the front wall .. 1 at the back: front away from the doors
    }
    if (narrow) score += f.w < f.d ? 3 : 0;
    else if (f.d > DEEP) score -= 3;
    // outside walls: windows at the front are rare, at the side common
    const out = (u: number, v: number, du: number, dv: number) => [-0.25, 0, 0.25].filter((k) => outdoors(at(f, u + k * dv * f.w + du * PROBE, v + k * du * f.d + dv * PROBE))).length >= 2;
    if (seen.windows) {
      const open = [out(0, f.d / 2, 0, 1), out(f.w / 2, 0, 1, 0), out(0, -f.d / 2, 0, -1), out(-f.w / 2, 0, -1, 0)];
      for (const [i, side] of SIDES.entries()) if (seen.windows.includes(side)) score += open[i] ? MATCH : -MATCH; // an outside wall may have none
      return { frame: f, score };
    }
    if (out(0, f.d / 2, 0, 1)) score -= 2;
    if (out(f.w / 2, 0, 1, 0) || out(-f.w / 2, 0, -1, 0)) score += 1;
    return { frame: f, score };
  }).sort((p, q) => q.score - p.score);
}
