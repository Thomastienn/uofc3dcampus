// Keeps a walker on a stair: walking on follows its flights and turns round its landings, so nobody has to steer to the centimetre.
import type { Point } from "../motion";
import { inBox, type Well } from "./wells.ts";

/** The stair climbed, the way along it, 1 up and -1 down, how far along its walking line, metres, and whether they are still on the floor before it. */
export interface Climb { prop: Well["prop"]; way: 1 | -1; s: number; into: boolean }
/** `dx, dz`: the unit way to go. `look`: where the stair leads a little further on, to turn the eyes to. */
export interface Lead { climb: Climb; dx: number; dz: number; look: Point }

const NEAR = 1.1, LEVEL = 0.6; // m from the walking line, across and up, at which it still leads
const LEAD = 0.55, LOOK = 1.3; // m further along it: where to walk to and where to look
const BACK = 0.8; // m along the line a walker can be from where they were: it may pass itself close by
const SIDE = 2.5; // m from the first tread down at which looking down means that stair, and at which one that turns aside is entered from any side
const DOWNCAST = -0.12; // rad: looking down this much takes the stair down where another goes up from the same spot
const INTO = 0.7, ALONG = 0.35; // how much of a step must head into a stair from the floor, and along a flight, to be taken along
const FACING = 0.97; // and out of one whose end turns aside, to be let go

/** The point `s` metres along a line, going straight on past its ends. */
function along(line: Well["line"], at: number[], s: number): Point {
  let i = 1;
  while (i < line.length - 1 && at[i] < s) i++;
  const [ax, , az] = line[i - 1], [bx, , bz] = line[i], l = at[i] - at[i - 1] || 1, t = (s - at[i - 1]) / l;
  return { x: ax + t * (bx - ax), z: az + t * (bz - az) };
}

/** Lead a step (ux, uz), a unit, of a walker with feet at y. `base(w)`: the height of a stair's foot, metres above the floor walked.
 * `aside`: the stair leads on past its end, as straight on is shut there (storey.ts). */
export function lead(wells: (Well & { aside?: boolean })[], base: (w: Well) => number, p: Point & { pitch: number }, y: number, ux: number, uz: number, last: Climb | null): Lead | null {
  let best: Lead | null = null, near = Infinity;
  const dive = p.pitch < DOWNCAST && y < 0.05 && wells.some((w) => base(w) < 0 && Math.hypot(w.line.at(-2)![0] - p.x, w.line.at(-2)![2] - p.z) < SIDE);
  for (const w of wells) {
    if (!inBox(w.prop, p.x, p.z, 4)) continue;
    const { line, at } = w, low = base(w);
    for (let i = 1; i < line.length; i++) {
      const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i], l = at[i] - at[i - 1];
      if (l < 0.01) continue;
      const tx = (bx - ax) / l, tz = (bz - az) / l, s = Math.min(l, Math.max(0, (p.x - ax) * tx + (p.z - az) * tz));
      const off = Math.hypot(ax + s * tx - p.x, az + s * tz - p.z);
      // an end that turns aside is also entered from anywhere before it, by heading for its first tread
      const [ex, , ez] = i === 1 ? line[1] : line[i - 1], gone = Math.hypot(ex - p.x, ez - p.z);
      const aims = w.aside && last?.prop !== w.prop && (i === 1 || i === line.length - 1) && gone < SIDE && (ex - p.x) * ux + (ez - p.z) * uz > 0.9 * gone;
      if (off >= NEAR && !aims || Math.abs(low + ay + (by - ay) * s / l - y) > LEVEL) continue;
      const from = at[i - 1] + s, same = last?.prop === w.prop;
      if (same && Math.abs(from - last.s) > BACK) continue;
      const with_ = ux * tx + uz * tz, first = i === 1 && by === 0, end = i === line.length - 1 && ay === w.rise;
      let way: 1 | -1;
      if (first || end) { // on the floor at its foot or head: only a step into it
        way = first ? 1 : -1;
        if (same && last.way !== way && w.aside && last.way * with_ < FACING) way = last.way;
        else if (same && last.way !== way) { // off the stair: the walker's own way again
          if (off < near) near = off, best = null;
          continue;
        }
        if (!same && way * with_ < INTO && !aims) continue;
      } else if (by !== ay) { // on a flight
        if (!same && Math.abs(with_) < ALONG) continue;
        way = same ? last.way : with_ > 0 ? 1 : -1;
        if (!same && (way > 0 ? s === l : s === 0)) continue; // past it already: whoever just left it is not taken back
      } else if (same) way = last.way; // on a landing, on as before
      else {
        const on = (k: 1 | -1) => { const q = along(line, at, from + k * LOOK); return ((q.x - p.x) * ux + (q.z - p.z) * uz) / (Math.hypot(q.x - p.x, q.z - p.z) || 1); };
        way = on(1) >= on(-1) ? 1 : -1;
        if (on(way) < ALONG) continue;
      }
      if (dive && !same && way > 0) continue;
      // on with the stair already taken, then the way the eyes go, then the nearest
      const far = off + (same ? 0 : last ? 20 : 10) + (way < 0 === p.pitch < DOWNCAST ? 0 : 2);
      if (far >= near) continue;
      const to = along(line, at, from + way * LEAD), l2 = Math.hypot(to.x - p.x, to.z - p.z) || 1;
      near = far;
      best = { climb: { prop: w.prop, way, s: from, into: first && way > 0 || end && way < 0 }, dx: (to.x - p.x) / l2, dz: (to.z - p.z) / l2, look: along(line, at, from + way * LOOK) };
    }
  }
  return best;
}
