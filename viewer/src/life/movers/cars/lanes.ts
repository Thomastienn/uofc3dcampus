// Which lane a driver takes on a road with several, for drive.ts (after Kesting's MOBIL): over for its coming turn, or past a slower
// car when that gains it more than it costs the driver it pulls in ahead of. It signals, waits, looks again and only then goes.
// Pure (no three.js).
import type { Car } from "./drive.ts";
import { behind, type Driver } from "./driver.ts";
import type { nearby } from "./nearby.ts";

const PLAN = 220; // m before its turn a driver starts to get over for it
const GAIN = 0.5, BACK = 0.2; // m/s²: the least gain worth a change of lane; the pull back to the right with nothing gained
const SAFE = 2, FORCE = 3.5; // m/s² the driver behind may have to brake for it: by choice, and for its turn
const MULL = 0.7, SHOW = 1.1, REST = 5; // s between looks; that it signals before it goes over; it stays put after
const LEAST = 2; // m clear of the cars ahead and behind in the lane it takes

/** Car i (c, driver d) makes up its mind, dt s after it last did. lanes: its road's count; need: the braking the car
 *  ahead asks of it; goal: the lane it
 *  has to be in (-1: any) in dist m; es, d0s, n: the road ahead (nearby.ts ahead). Sets c.lc (the lane it signals for) and c.lane (the lane it goes for). */
export function mull(c: Car, d: Driver, i: number, dt: number, lanes: number, need: number, goal: number, dist: number, near: ReturnType<typeof nearby>, es: number[], d0s: number[], n: number) {
  c.mull -= dt;
  if (dist > PLAN) goal = -1;
  const now = Math.min(c.lane, lanes - 1);
  /** What lane k is worth (m/s²) over this one; -Infinity: it cannot go there. */
  const worth = (k: number) => {
    const must = goal >= 0 && Math.abs(k - goal) < Math.abs(now - goal);
    if (goal >= 0 && !must) return -Infinity;
    const a = near.ahead(i, es, d0s, n, k), gap = a.b ? a.gap - (a.b.len + c.len) / 2 : Infinity, mine = a.b ? behind(d, c.v, gap, a.b.v) : 0;
    const f = near.astern(i, k), room = f.b ? f.gap - (f.b.len + c.len) / 2 : Infinity, theirs = f.b?.d ? behind(f.b.d, f.b.v, room, c.v) : 0;
    if (gap < LEAST || room < LEAST || theirs > (must ? FORCE : SAFE) || mine > (must ? FORCE : SAFE)) return -Infinity;
    return need - mine - d.kind * Math.max(0, theirs - 0.5) + (must ? 0.6 + 3 * (1 - dist / PLAN) : k < now ? BACK : 0);
  };
  if (goal >= 0 && c.lc >= 0 && Math.abs(c.lc - goal) >= Math.abs(now - goal)) c.lc = -1; // it wanted by, but its turn has come up
  if (c.lc >= 0) {
    if (c.mull > 0) return;
    // it has signalled: over if it still can; else it keeps signalling for its turn, or thinks better of it
    if (worth(c.lc) > -Infinity) (c.lane = c.lc), (c.lc = -1), (c.mull = REST);
    else if (goal < 0) (c.lc = -1), (c.mull = REST / 2);
    else c.mull = MULL / 2;
    return;
  }
  // too slow to go across, or too near the end of the road to be over in time
  if (c.mull > 0 || c.v < 1.5 || -d0s[0] < 5 ) return;
  c.mull = MULL;
  let best = -1, top = GAIN;
  for (const k of [now - 1, now + 1]) if (k >= 0 && k < lanes) {
    const x = worth(k);
    if (x > top || (goal >= 0 && x > 0)) (top = x), (best = k);
  }
  if (best >= 0) (c.lc = best), (c.mull = SHOW * (0.5 + d.kind));
}
