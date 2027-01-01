// What a wide stair has beside its flights, between the same landings: rows to sit on, and narrower steps past them. Pure.
import type { Point } from "../../../../schema/floorplan";
import { local } from "./flights.ts";
import { SAME, type Box, type Seg } from "./shapes.ts";

type Run = Box & { n: number };
/** Rows or steps beside flight `beside`, n front edges from the first to the last, with the landing behind them (`after`, as a StairPad). */
export interface Tiers extends Run { beside: number; pad: (Box & { after: number })[] }

const DEEP = [0.2, 1.05]; // m, one step to one row of seats
const PAST = 0.35; // m, rows start and end at most this far from the ends of their flight
const SIDE = 0.3; // m, rows of one set end this close to one line
const PAR = 0.06; // rad, rows and the treads beside them
const NARROW = 1; // m, shorter lines are rails and posts

/** The tiers beside each flight of a stair, from all lines its plan draws. */
export function tiers(run: Run[], lines: Seg[]): Tiers[] {
  const out = run.flatMap((c, beside): Tiers[] => {
    const sets = new Map<string, { v0: number; v1: number; us: number[] }>();
    for (const l of lines) {
      const [[va, ua], [vb, ub]] = l.map((p: Point) => local(c, p)), v0 = Math.min(va, vb), v1 = Math.max(va, vb), u = (ua + ub) / 2;
      if (Math.abs(ua - ub) > PAR * (v1 - v0) || v1 - v0 < NARROW || Math.abs(u) > c.d / 2 + PAST || (v0 < c.w / 2 - SIDE && v1 > SIDE - c.w / 2)) continue;
      const key = [...sets.keys()].find((k) => Math.abs(sets.get(k)!.v0 - v0) < SIDE && Math.abs(sets.get(k)!.v1 - v1) < SIDE) ?? `${v0} ${v1}`;
      const set = sets.get(key) ?? sets.set(key, { v0, v1, us: [] }).get(key)!;
      if (!set.us.some((t) => Math.abs(t - u) < SAME)) set.us.push(u);
    }
    return [...sets.values()].flatMap(({ v0, v1, us }) => {
      us.sort((a, b) => a - b);
      const gaps = us.slice(1).map((u, i) => u - us[i]).sort((a, b) => a - b), step = gaps[gaps.length >> 1];
      if (us.length < 3 || step < DEEP[0] || step > DEEP[1]) return [];
      while (us[0] - step > -c.d / 2 - SAME) us.unshift(us[0] - step); // the break line hides the first
      const v = (v0 + v1) / 2, u = (us[0] + us.at(-1)!) / 2;
      return [{ x: c.x + v * c.uz + u * c.ux, z: c.z - v * c.ux + u * c.uz, ux: c.ux, uz: c.uz, w: v1 - v0, d: us.at(-1)! - us[0], n: us.length, beside, pad: [] }];
    });
  });
  for (const t of out) { // flat behind them, to the next ones up
    const next = run[t.beside + 1], ahead = out.filter((o) => o.beside === t.beside + 1).map((o) => local(t, [o.x, o.z])[1] - o.d / 2);
    const foot = ahead.length ? Math.min(...ahead) : next ? local(t, [next.x, next.z])[1] - next.d / 2 : 0, d = foot - t.d / 2;
    if (d > 0) t.pad.push({ ...t, x: t.x + (foot / 2 + t.d / 4) * t.ux, z: t.z + (foot / 2 + t.d / 4) * t.uz, d, after: t.beside });
  }
  return out;
}
