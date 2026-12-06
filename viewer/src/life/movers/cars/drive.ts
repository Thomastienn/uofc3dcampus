// Cars driving the road graph (graph.ts) for traffic.ts: each on a trip to a lot or out at the map's edge (route.ts), driven by
// the intelligent driver model with its own driver's temperament (driver.ts): keeping its gap to the car ahead, slowing for bends
// and turns, keeping to the rules where ways meet (junction.ts: signals on the same clock the lights show, light/signals.ts, signs,
// giving way), a main road's car merging ahead of a link's, a moment late as people are, and signalling its turns and braking.
// Pure (no three.js).
import { base, bends, BUSY, prio, SPEED, turnR, type Graph } from "./graph.ts";
import { sample } from "../path.ts";
import { behind, bendSpeed, driver, ease, free, MAX_DEC, type Driver } from "./driver.ts";
import { hold, LINE, STAND, yielding, type Ctx } from "./junction.ts";
import { CELL, nearby } from "./nearby.ts";
import { pickDest, pickLot, route, side } from "./route.ts";

/** One car: its edge (-1: off the map, parked), the one it turns onto next and the one it came off (-1: none, -2: none, pulling out
 *  of a lot), m along its edge, speed m/s, lane pick, rank against
 *  the rush level, s stood still for a crossing car and s left of driving through crossing cars (a jam breaker), s stood still behind any car; x, z, dx, dz: its pose;
 *  dest: where its trip ends (g.dests, -1: none); blink: its turn signal (-1 left, 0 off, 1 right); brake: its brake lights (0 off, 1 on);
 *  acc: m/s² it drove at last frame; lag: s it has seen a change ahead and not yet acted on; hold: s its brake lights stay on;
 *  go: the edge whose end it has committed to driving into, giving way no more (-1: none); halt: the clock (s) it stopped at its line
 *  on this edge (-1: not yet); d: its driver (driver.ts, from its rank once it first drives). */
export interface Car { e: number; n: number; p: number; s: number; v: number; lane: number; rank: number; wait: number; ghost: number; still: number; x: number; z: number; dx: number; dz: number; dest: number; blink: number; brake: number; acc: number; lag: number; hold: number; go: number; halt: number; d?: Driver }

export const LEN = 5.5; // m: a car's length (its gap is bumper to bumper)
// m: how far a car looks at least and at most down its road (as far as twice its wanted gap or its stopping distance needs);
// how far ahead it watches for a crossing car
const LOOK = 90, LOOK_MAX = 300, AHEAD = 28;
const CHAIN = 4; // edges down the road a car looks along: its own, the one it turns onto, and on while there is one way on
const LANE = 1.6, SIDE = 0.5; // m: a car within LANE of its line is in its lane; one under SIDE behind it is beside it
const MERGE = 15; // m: a car this near where its lane merges into another's is merging
// s: a car merging from a lesser road goes ahead of a main road's only if it gets there this much sooner, or is this near (m)
const GIVE = 2, IN = 10;
// m either side of a car its pose averages its line over, and the points it takes: bends, turns and lane shifts round off over 2 W
const W = 10, TAPS = 9;
// s: stood still this long for a crossing car (a jam at a junction), a car drives through them for PUSH s; held up by cars QUIT s
// (a red light's queue moves every cycle), it leaves the road and comes back on a new trip
const STUCK = 10, PUSH = 3, QUIT = 45;
const DRIFT = 0.05; // share a driver's cruise speed wanders by, over half a minute or so, so no car holds one speed
const GO = 0.3; // m/s² a standing car must be let to pull away at before it starts to
const LIT = 0.6, HOLD = 0.3; // m/s² of braking that lights the brake lamps; s they stay lit after, so they do not flicker
// m/s a car parks at (and pulls out of a lot at); m it pulls over to the right doing it, over the last PULL m
const PARK = 1.5, OUT = 3, KERB = 1.2, PULL = 15;
const SIGNAL = 30, SIGNAL_T = 3, PAST = 10; // m or s at its speed before a turn a driver signals; m into the new road it stops
const ENTER = 14; // m clear round where a car comes on

const o = [0, 0, 0, 0];
// worked out once, not per car per frame: a road kind's top speed
const tops: Record<string, number> = {};
const topOf = (hw: string) => (tops[hw] ??= SPEED[base(hw)]);
// a merge's right of way: a car already in the junction first, then by road class
const rights = (g: Graph, e: number) => (g.edges[e].inner ? Infinity : prio(g.edges[e].hw));
/** A car's line s m along its edge into o, on into the next edge past its end and back into the one it came off before its start
 *  (past those: straight on). */
function at(g: Graph, c: Car, s: number) {
  let e = c.e;
  if (s < 0 && c.p >= 0) (e = c.p), (s += g.edges[e].p.len);
  else if (s > g.edges[e].p.len && c.n >= 0) (s -= g.edges[e].p.len), (e = c.n);
  const E = g.edges[e], over = s < 0 ? s : Math.max(0, s - E.p.len);
  sample(E.p, s, o);
  (o[0] += o[2] * over), (o[1] += o[3] * over);
}
const laneOf = (g: Graph, c: Car, e: number) => ((e = e < 0 ? c.e : e), g.edges[e].lanes[c.lane % g.edges[e].lanes.length]);
function pose(g: Graph, c: Car) {
  let x = 0, z = 0;
  for (let k = 0; k < TAPS; k++) (at(g, c, c.s - W + (2 * W * k) / (TAPS - 1)), (x += o[0] / TAPS), (z += o[1] / TAPS));
  // the lane offset averaged by how much of the window lies on each edge: a lane shift between edges slides, not steps per point
  const len = g.edges[c.e].p.len, a = Math.max(0, W - c.s), b = Math.max(0, c.s + W - len);
  const off = (a * laneOf(g, c, c.p) + (2 * W - a - b) * laneOf(g, c, c.e) + b * laneOf(g, c, c.n)) / (2 * W);
  at(g, c, c.s - W);
  const bx = o[0], bz = o[1];
  at(g, c, c.s + W);
  let dx = o[0] - bx, dz = o[1] - bz, l = Math.hypot(dx, dz);
  // a dead end's turn round folds the line back on itself: no chord to go by, so the road's own heading
  if (l < W / 2) (at(g, c, c.s), (dx = o[2]), (dz = o[3]), (l = 1));
  (dx /= l), (dz /= l);
  // right of travel (dx, dz) with x east and z south is (-dz, dx)
  (c.x = x - dz * off), (c.z = z + dx * off), (c.dx = dx), (c.dz = dz);
}

// the edges down a car's road and where each starts (m from the car), reused per car
const es: number[] = [], d0s: number[] = [];

/** Moves the cars on by dt s at clock t: js the signal junctions ([x, z, offset, r]), level the rush level (cars ranked under it drive,
 *  starting trips at a lot or the map's edge; the rest finish theirs and stay parked), rnd a [0, 1) source for turns and entries. */
export function drive(g: Graph, cars: Car[], js: number[][], t: number, dt: number, level: number, rnd = Math.random) {
  for (const c of cars) if (c.e >= 0 && !c.x && !c.z) pose(g, c); // placed but never posed yet (each frame poses those it moves)
  const { put, near, on, ahead } = nearby(g, cars), cx: Ctx = { g, js, t, on };
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.e < 0) {
      if (c.rank < level && enter(g, c, near, rnd)) put(i); // in the grid now, so a second car waits its turn
      continue;
    }
    const d = (c.d ??= driver(c.rank)), E = g.edges[c.e], D = g.dests[c.dest], v = c.v;
    // a trip to a lot: the point on this edge it parks at, ahead (-1: none)
    const park = D?.lot ? D.at.find((a) => a.e === c.e && a.s >= c.s - 1)?.s ?? -1 : -1;
    // what holds it back: its top speed here, the hardest braking (m/s², IDM's) anything ahead asks of it and what that is
    // (1 a stop line, bend or turn, 2 a car in its lane, 3 one crossing); a car nearer than half its gap brakes all it can
    let v0 = topOf(E.hw) * d.v0 * (1 + DRIFT * Math.sin(t * d.drift + c.rank * 40)), need = 0, by = 0, guard = false;
    const ask = (x: number, why: number) => x > need && ((need = x), (by = why));
    // a bend or turn of top speed vc dist m ahead: eased down to; in it (or nearly), the top speed
    const cap = (dist: number, vc: number) => (dist <= 2 ? (v0 = Math.min(v0, vc)) : ask(ease(d, v, vc, dist), 1));
    const want = d.s0 + v * d.T + (v * v) / (2 * Math.sqrt(d.a * d.b)); // IDM's gap to a standing car
    const look = Math.min(LOOK_MAX, Math.max(LOOK, 2 * want, (v * v) / d.b + 20));
    // down its road: its edge, the one it turns onto, and on while that has one way on; the turns between them
    let n = 0;
    for (let e = c.e, d0 = -c.s; e >= 0 && d0 < look && n < CHAIN; n++) {
      (es[n] = e), (d0s[n] = d0), (d0 += g.edges[e].p.len);
      const to = n ? (g.edges[e].next.length === 1 ? g.edges[e].next[0] : -1) : c.n;
      if (to >= 0) cap(d0, Math.min(bendSpeed(d, turnR(g, e, to)), topOf(g.edges[to].hw) * d.v0));
      e = to;
    }
    if (c.p >= 0 && c.s < W) cap(-c.s, bendSpeed(d, turnR(g, c.p, c.e)));
    // the car ahead in its lane, however far down the road; stood, how far on the car's back can get (for a junction it would block)
    const lead = ahead(i, es, d0s, n), room = lead.b && lead.b.v < 2 ? lead.gap - 1.5 * LEN - d.s0 : Infinity;
    for (let k = 0; k < n; k++) {
      const e = g.edges[es[k]], bs = bends(e.p);
      for (let j = 0; j < bs.length; j += 2) {
        const dist = d0s[k] + bs[j];
        if (dist > look) break;
        if (dist > -W) cap(dist, bendSpeed(d, bs[j + 1]));
      }
      // its lines: a standing car where it holds
      for (const st of e.stops) {
        const dist = d0s[k] + st.s, at = dist > look ? NaN : hold(cx, c, d, es[k], k ? (k + 1 < n ? es[k + 1] : -1) : c.n, k, st, dist, room);
        if (!isNaN(at)) ask(behind(d, v, at - LINE + d.s0, 0), 1);
      }
    }
    if (park >= 0) cap(park - c.s, PARK);
    if (lead.b && lead.gap < look) (ask(behind(d, v, lead.gap - LEN, lead.b.v), 2), (guard = lead.gap - LEN < d.s0 / 2));
    // near it, from the grid: one just ahead in its lane, and anyone crossing or merging in front of it; two cars that both see
    // the other in front (crossing, merging): the higher rank goes first
    c.ghost -= dt;
    for (const b of near(c.x + c.dx * AHEAD / 2, c.z + c.dz * AHEAD / 2)) {
      if (b === c || b.e < 0) continue; // b.e < 0: left the map this frame
      // in its lane on this edge or the one it turns onto: m ahead along the road, however it bends or the lanes shift there
      const L = g.edges[b.e].lanes.length, on = b.e === c.e ? b.s - c.s : b.e === c.n ? E.p.len - c.s + b.s : -1;
      let a = on, h = 1, why = 2;
      if (b.lane % L === c.lane % L && (on > 0 || (on === 0 && b.rank < c.rank))) {
        if (a > AHEAD) continue;
      } else if (yielding(g, b)) continue;
      else if (b.n === c.n && c.n >= 0) {
        // both bound for the same road (from two roads, or two lanes narrowing to one): of one class the one nearer where they
        // meet goes first, the other follows it there; of two (one already in the junction above any) the main road's goes first unless the lesser one is nearer and gets
        // there GIVE s sooner or is all but there, else the lesser one waits short of where they meet; one standing back from it (at
        // its red, in its queue) is not merging yet
        const Ln = g.edges[c.n].lanes.length, bd = g.edges[b.e].p.len - b.s, cd = E.p.len - c.s, pb = rights(g, b.e), pc = rights(g, c.e);
        if ((b.e === c.e && b.lane % Ln !== c.lane % Ln) || (b.v < STAND && bd > LEN)) continue;
        a = cd - bd;
        if (pb === pc) {
          if (a < 0 || (a === 0 && b.rank > c.rank) || bd > MERGE) continue;
        } else {
          const tb = bd / Math.max(b.v, 1), tc = cd / Math.max(v, 1), low = pc < pb;
          const first = low ? cd < bd && (tc + GIVE < tb || cd < IN) : bd < cd && (tb + GIVE < tc || bd < IN);
          if (low === first) continue;
          if (a < 0) (a = cd - 2), (h = 0);
        }
        if (a > AHEAD) continue;
      } else {
        // anyone else in front: crossing or merging from another road; one behind it on its road never holds it up
        if (b.e === c.e ? b.s <= c.s : b.n === c.e) continue;
        const rx = b.x - c.x, rz = b.z - c.z;
        (a = rx * c.dx + rz * c.dz), (h = c.dx * b.dx + c.dz * b.dz), (why = h < 0.5 ? 3 : 2);
        // side by side (a hair behind counts): the tie-break below drops one back
        if (a < -SIDE || a > AHEAD || Math.abs(rx * c.dz - rz * c.dx) > LANE || h < -0.3) continue;
        if ((h < 0.5 && c.ghost > 0) || (-(rx * b.dx + rz * b.dz) > -SIDE && Math.abs(rx * b.dz - rz * b.dx) < LANE && b.rank < c.rank)) continue;
      }
      ask(behind(d, v, a - LEN, Math.max(0, b.v * h)), why);
      guard ||= a - LEN < d.s0 / 2;
    }
    // jam breakers: through a crossing car after STUCK s; off the road after QUIT s held by any (a full loop of short oneways)
    c.wait = v < 0.2 && by === 3 ? c.wait + dt : 0;
    if (c.wait > STUCK) (c.ghost = PUSH), (c.wait = 0);
    c.still = v < 0.2 && by > 1 ? c.still + dt : 0;
    if (c.still > QUIT) {
      (c.e = -1), (c.still = 0);
      continue;
    }
    // a standing car pulls away, and a moving one starts to brake for something new ahead, its driver's reaction time late
    // (a queue moves off one car after another); braking that cannot wait (twice its usual) it does at once
    let acc = guard && v > 0 ? -MAX_DEC : Math.max(-MAX_DEC, free(d, v, v0) - need);
    const late = v < STAND ? c.acc <= 0 && acc > GO : c.acc > -LIT && acc < -LIT && acc > -2 * d.b;
    if (late && (c.lag += dt) < d.react) acc = v < STAND ? 0 : c.acc;
    else c.lag = 0;
    const nv = Math.max(0, v + acc * dt);
    (c.acc = acc), (c.s += ((v + nv) / 2) * dt), (c.v = nv);
    c.hold = acc < -LIT || nv < STAND ? HOLD : c.hold - dt;
    c.brake = c.hold > 0 ? 1 : 0;
    if (park >= 0 && c.s >= park - 0.5) {
      c.e = -1;
      continue;
    }
    for (let hops = 0; c.e >= 0 && c.s > g.edges[c.e].p.len && hops < 8; hops++) {
      c.s -= g.edges[c.e].p.len;
      (c.p = c.e), (c.e = c.n), (c.n = c.e < 0 ? -1 : route(g, c, c.e, rnd())), (c.go = c.halt = -1);
    }
    if (c.e < 0) continue;
    pose(g, c);
    // signals: the turn ahead from SIGNAL m or SIGNAL_T s out, on till PAST m into the new road; right for the kerb it parks at
    const len = g.edges[c.e].p.len, soon = Math.max(SIGNAL, SIGNAL_T * c.v), pull = park >= 0 ? park - c.s : Infinity;
    // pulling out of a lot: the way it turns into the road, till it is under way
    if (c.p === -2 && c.v > 2 * OUT) c.p = -1;
    if (c.p !== -2) c.blink = pull < soon ? 1 : c.n >= 0 && len - c.s < soon ? side(g, c.e, c.n) : 0;
    if (!c.blink && c.p >= 0 && c.s < PAST) c.blink = side(g, c.p, c.e);
    // right of travel (dx, dz) with x east and z south is (-dz, dx)
    const k = KERB * Math.max(0, 1 - pull / PULL);
    (c.x -= c.dz * k), (c.z += c.dx * k);
  }
}

/** Brings a parked car out on a trip: from a lot (g.trips[0] of trips, bigger lots more often) or in at a random map-edge entry
 *  (busier roads more often), if no car is on its first metres. */
function enter(g: Graph, c: Car, near: (x: number, z: number) => Car[], rnd: () => number) {
  const lot = rnd() < g.trips[0] ? pickLot(g, rnd()) : -1, at = g.dests[lot]?.at, from = at?.[Math.floor(rnd() * at.length)];
  const e = from?.e ?? g.entries[Math.floor(rnd() * g.entries.length)], s = from?.s ?? 0;
  // a quiet road's entry lets cars in less often than the trunk's (BUSY.trunk 4), so the side streets do not fill up and lock
  if (e === undefined || (!from && rnd() * BUSY.trunk > BUSY[base(g.edges[e].hw)])) return false;
  sample(g.edges[e].p, s, o);
  // m to the nearest car round it: none within ENTER, and it comes in no faster than it could stop short of it
  let clear = 2 * CELL;
  for (const b of near(o[0], o[1])) clear = Math.min(clear, Math.hypot(b.x - o[0], b.z - o[1]));
  if (clear < ENTER) return false;
  const d = (c.d ??= driver(c.rank)), v = from ? OUT : Math.min(SPEED[base(g.edges[e].hw)] * d.v0, Math.sqrt(2 * d.b * (clear - LEN - d.s0)));
  Object.assign(c, { e, p: from ? -2 : -1, s, v, wait: 0, ghost: 0, still: 0, dest: pickDest(g, e, rnd, lot), blink: from?.side ?? 0, brake: 0, acc: 0, lag: 0, hold: 0, go: -1, halt: -1 });
  c.n = route(g, c, e, rnd());
  pose(g, c);
  return true;
}
