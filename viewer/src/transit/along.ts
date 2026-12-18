// Where a live bus is along its route shape at a moment: its stop times (read.ts LiveTrip) as a motion that only goes forward,
// and how far ahead or behind that motion its GPS fix puts it, eased in. Pure, for life/movers/liveBuses.ts.
import { nearestArc, type Path } from "../life/movers/path.ts";
import type { LiveTrip } from "./read.ts";

/** A shape's run across the map (data/transit/campus.json): its line, stops as stop_id: [m along it]. */
export interface Shape { p: Path; stops: Record<string, number[]> }
/** A trip's motion: halts in order along the line, each from `arr` to `dep` (unix s) at s (m); the first and last are the map's
 *  edges or the line's ends. */
export interface Motion { shape: Shape; halts: { s: number; arr: number; dep: number }[] }

const DWELL = 8; // s at a stop, where the times leave room (the feed gives whole minutes, so most stops say 0)
const RAMP = 10; // s to brake for a stop or pull away from it
const TOP = 25; // m/s: no leg is driven faster than this, whatever the rounded times say

export function motion(shape: Shape, trip: Pick<LiveTrip, "on" | "off" | "stops">): Motion {
  const halts = [{ s: 0, arr: trip.on, dep: trip.on }];
  for (const [id, arr, dep] of trip.stops) {
    const last = halts[halts.length - 1], s = shape.stops[id]?.find((s) => s > last.s);
    if (s !== undefined) halts.push({ s, arr, dep });
    else if (shape.stops[id]?.[0] === 0 && last.s === 0) last.dep = Math.max(last.dep, dep); // the line starts at this stop
  }
  const end = halts[halts.length - 1];
  if (end.s < shape.p.len) halts.push({ s: shape.p.len, arr: trip.off, dep: trip.off });
  // stops in the same whole minute share it out by distance, up to the next stop with a later time
  for (let i = 1; i < halts.length; i++) {
    const a = halts[i - 1], h = halts[i];
    if (h.arr <= a.dep) {
      const j = halts.findIndex((x, k) => k > i && x.arr > a.dep), b = halts[j];
      h.arr = a.dep + (b ? ((b.arr - a.dep) * (h.s - a.s)) / (b.s - a.s) : 0);
    }
    h.arr = Math.max(h.arr, a.dep + (h.s - a.s) / TOP);
    const next = halts[i + 1];
    h.dep = Math.max(h.dep, h.arr);
    if (next) h.dep = Math.max(h.dep, h.arr + Math.min(DWELL, Math.max(0, next.arr - h.arr) / 4));
  }
  return { shape, halts };
}

/** Share of a leg driven at share u of its time: braking over the last b of it, pulling away over the first a (0: passing through). */
function ease(u: number, a: number, b: number) {
  const v = 1 / (1 - a / 2 - b / 2);
  return u < a ? (v * u * u) / (2 * a) : u > 1 - b ? 1 - (v * (1 - u) ** 2) / (2 * b) : v * (u - a / 2);
}

/** Metres along the line at unix s t; 0 before it comes onto the map, the line's length once off it. */
export function at({ halts }: Motion, t: number) {
  const i = halts.findIndex((h) => t < h.dep);
  if (i < 0) return halts[halts.length - 1].s;
  const h = halts[i], from = halts[i - 1];
  if (!from || t >= h.arr) return h.s;
  const T = h.arr - from.dep, r = Math.min(0.5, RAMP / T);
  return from.s + (h.s - from.s) * ease((t - from.dep) / T, i > 1 ? r : 0, i < halts.length - 1 ? r : 0);
}

/** The first and last moments the motion is at s: the same but at a halt; open-ended at the line's two ends. */
export function when(m: Motion, s: number): [first: number, last: number] {
  const lo = m.halts[0].arr, hi = m.halts[m.halts.length - 1].dep;
  const seek = (past: (t: number) => boolean) => {
    let a = lo, b = hi;
    for (let i = 0; i < 24; i++) past((a + b) / 2) ? (b = (a + b) / 2) : (a = (a + b) / 2);
    return (a + b) / 2;
  };
  return [s <= 0 ? -Infinity : seek((t) => at(m, t) >= s), s >= m.shape.p.len ? Infinity : seek((t) => at(m, t) > s)];
}

const clamp = (t: number, lo: number, hi: number) => Math.min(Math.max(t, lo), hi);
const OFF = 60; // m off the line: the bus is not on it (still outside the map, on a detour)
const TOWN = 10; // m/s: about a bus's speed over the ground between stops
const NEAR = 15; // m: a fix this close to the motion agrees with it
const PASS = 0.05; // m of detour each m along the line from where the bus should be is worth, where the line comes by twice

/** Seconds to move the motion's clock by so it stands at the bus's fix x, z taken at unix s t; 0 where the fix says nothing. */
export function drift(m: Motion, x: number, z: number, t: number) {
  const { p } = m.shape, should = at(m, t), n = nearestArc(p, x, z, (s) => PASS * Math.abs(s - should));
  if (n.d > OFF) {
    if (n.s <= 0) return Math.min(t, m.halts[0].arr - n.d / TOWN) - t; // still on its way to the map
    return n.s >= p.len ? Math.max(t, m.halts[m.halts.length - 1].dep) - t : 0;
  }
  return clamp(t, when(m, n.s - NEAR)[0], when(m, n.s + NEAR)[1]) - t;
}

const EASE = 0.5, JUMP = 90; // s of shift per s: a bus catches up or falls back, never reverses; further off than JUMP it is put there
/** shift, dt s on its way to target. */
export const eased = (shift: number, target: number, dt: number) =>
  Math.abs(target - shift) > JUMP ? target : shift + clamp(target - shift, -EASE * dt, EASE * dt);

/** The clock shift at unix s t that keeps a bus standing at s when its motion changes from one answer to the next. */
export const hold = (m: Motion, s: number, t: number, shift: number) => clamp(t + shift, ...when(m, s)) - t;
