// Cars driving the road graph (graph.ts) for traffic.ts: each on a trip to a lot or out at the map's edge (route.ts), holding its
// speed, slowing for turns, for the car ahead and for red and amber at the signal junctions, on the same clock the lights show
// (light/signals.ts), and signalling its turns. Pure (no three.js).
import { AMBER, CYCLE, GREEN } from "../../light/junctions.ts";
import { base, BUSY, ends, SPEED, type Graph } from "./graph.ts";
import { sample } from "../path.ts";
import { pickDest, pickLot, route, side } from "./route.ts";

/** One car: its edge (-1: off the map, parked), the one it turns onto next and the one it came off (-1: none), m along its edge, speed m/s, lane pick, rank against
 *  the rush level, s stood still for a crossing car and s left of driving through crossing cars (a jam breaker), s stood still behind any car; x, z, dx, dz: its pose;
 *  pace, pull: its driver's share of a road's top speed and of ACCEL (1: the norm); dest: where its trip ends (g.dests, -1: none);
 *  blink: its turn signal (-1 left, 0 off, 1 right); brake: its brake lights (0 off, 1 on). */
export interface Car { e: number; n: number; p: number; s: number; v: number; lane: number; rank: number; wait: number; ghost: number; still: number; x: number; z: number; dx: number; dz: number; pace: number; pull: number; dest: number; blink: number; brake: number }

const ACCEL = 2.5, BRAKE = 3, HARD = 7; // m/s²: pulling away, braking as planned, the most a car brakes to stop for an amber
const LOOK = 90, AHEAD = 28, CELL = 24; // m: how far down its road a car looks; for a car in front; the search grid
const GAP = 7, CLOSE = 4, LANE = 1.6, SIDE = 0.5; // m: front to front when stopped behind a car, and the least it closes to; a car
// within LANE of its line is in its lane; one under SIDE behind it is beside it
// m either side of a car its pose averages its line over, and the points it takes: bends, turns and lane shifts round off over 2 W
const W = 10, TAPS = 9;
// s: stood still this long for a crossing car (a jam at a junction), a car drives through them for PUSH s; held up by cars QUIT s
// (a red light's queue moves every cycle), it leaves the road and comes back on a new trip
const STUCK = 10, PUSH = 3, QUIT = 45;
const DRIFT = 0.05; // share a driver's cruise speed wanders by, over half a minute or so, so no car holds one speed
// m/s a car parks at (and pulls out of a lot at); m it pulls over to the right doing it, over the last PULL m
const PARK = 1.5, OUT = 3, KERB = 1.2, PULL = 15;
const SIGNAL = 30, SIGNAL_T = 3, PAST = 10; // m or s at its speed before a turn a driver signals; m into the new road it stops

/** 0 green, 1 amber, 2 red for traffic on a junction with clock offset off at t s; ns: on the north-south heads (signals.ts vert). */
export function light(t: number, off: number, ns: boolean) {
  const u = (((t + off + (ns ? 0 : CYCLE / 2)) % CYCLE) + CYCLE) % CYCLE;
  return u < GREEN ? 0 : u < GREEN + AMBER ? 1 : 2;
}

const o = [0, 0, 0, 0];
// worked out once, not per car per frame: a road kind's top speed
const tops: Record<string, number> = {};
const topOf = (hw: string) => (tops[hw] ??= SPEED[base(hw)]);
/** The search grid over a graph's roads: per cell the first and last car in it (their index, -1: none), each car linking to the next
 *  in its cell, in the order they were put. Flat arrays: finding the cars round a point is most of a frame's work here. */
interface Cells { x0: number; z0: number; w: number; h: number; head: Int32Array; tail: Int32Array }
const grids = new WeakMap<Graph, Cells>();
let next = new Int32Array(0);
function cells(g: Graph) {
  let c = grids.get(g);
  if (c) return c;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const e of g.edges) for (let i = 0; i < e.p.pts.length; i += 2) {
    (x0 = Math.min(x0, e.p.pts[i])), (x1 = Math.max(x1, e.p.pts[i])), (z0 = Math.min(z0, e.p.pts[i + 1])), (z1 = Math.max(z1, e.p.pts[i + 1]));
  }
  // two cells round the roads: a car drives a lane's width off its line
  (x0 = Math.floor(x0 / CELL) - 2), (z0 = Math.floor(z0 / CELL) - 2);
  const w = Math.max(1, Math.floor(x1 / CELL) + 3 - x0), h = Math.max(1, Math.floor(z1 / CELL) + 3 - z0);
  grids.set(g, (c = { x0, z0, w, h, head: new Int32Array(w * h), tail: new Int32Array(w * h) }));
  return c;
}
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

/** The highest speed from which a car brakes to v within d m. */
const reach = (v: number, d: number) => Math.sqrt(v * v + 2 * BRAKE * Math.max(0, d));

/** Moves the cars on by dt s at clock t: js the signal junctions ([x, z, offset, r]), level the rush level (cars ranked under it drive,
 *  starting trips at a lot or the map's edge; the rest finish theirs and stay parked), rnd a [0, 1) source for turns and entries. */
export function drive(g: Graph, cars: Car[], js: number[][], t: number, dt: number, level: number, rnd = Math.random) {
  const { x0, z0, w, h, head, tail } = cells(g);
  head.fill(-1);
  if (next.length < cars.length) next = new Int32Array(cars.length);
  const put = (i: number) => {
    const c = cars[i], a = Math.max(0, Math.min(w - 1, Math.floor(c.x / CELL) - x0)), b = Math.max(0, Math.min(h - 1, Math.floor(c.z / CELL) - z0)), k = a * h + b;
    if (head[k] < 0) head[k] = i;
    else next[tail[k]] = i;
    (tail[k] = i), (next[i] = -1);
  };
  for (let i = 0; i < cars.length; i++) if (cars[i].e >= 0) (pose(g, cars[i]), put(i));
  // one list reused for every search (each caller is done with it before the next): this runs per car per frame
  const found: Car[] = [];
  const near = (x: number, z: number) => {
    found.length = 0;
    const cx = Math.floor(x / CELL) - x0, cz = Math.floor(z / CELL) - z0;
    for (let a = Math.max(0, cx - 1); a <= cx + 1 && a < w; a++) for (let b = Math.max(0, cz - 1); b <= cz + 1 && b < h; b++) for (let k = head[a * h + b]; k >= 0; k = next[k]) found.push(cars[k]);
    return found;
  };
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.e < 0) {
      if (c.rank < level && enter(g, c, near, rnd)) put(i); // in the grid now, so a second car waits its turn
      continue;
    }
    const E = g.edges[c.e], D = g.dests[c.dest];
    // a trip to a lot: the point on this edge it parks at, ahead (-1: none)
    const park = D?.lot ? D.at.find((a) => a.e === c.e && a.s >= c.s - 1)?.s ?? -1 : -1;
    const cruise = topOf(E.hw) * c.pace * (1 + DRIFT * Math.sin(t * (0.15 + 0.1 * c.pull) + c.rank * 40));
    let top = cruise, cross = false, held = false;
    // down its road: stop lines (a car too near to stop for an amber goes on), the turn onto the next edge
    for (let k = 0, e = c.e, d0 = -c.s; k < 2 && e >= 0 && d0 < LOOK; k++, d0 += g.edges[e].p.len, e = c.n) {
      for (const st of g.edges[e].stops) {
        const d = d0 + st.s;
        if (d < -1.5 || d > LOOK || !light(t, js[st.j]?.[2] ?? 0, st.ns) || (c.v > 0.5 && d < (c.v * c.v) / (2 * HARD))) continue;
        top = Math.min(top, reach(0, d - 1));
      }
      if (k || c.n < 0) continue;
      const out = ends(E.p), into = ends(g.edges[c.n].p), cos = out[2] * into[0] + out[3] * into[1];
      if (cos < 0.95) top = Math.min(top, reach(4 + 9 * Math.max(0, cos) ** 2, E.p.len - c.s));
    }
    if (park >= 0) top = Math.min(top, reach(PARK, park - c.s));
    // the car in front in its lane; two cars that both see the other in front (crossing, merging): the higher rank goes first
    c.ghost -= dt;
    for (const b of near(c.x + c.dx * AHEAD / 2, c.z + c.dz * AHEAD / 2)) {
      if (b === c || b.e < 0) continue; // b.e < 0: left the map this frame
      // in its lane on this edge or the one it turns onto: m ahead along the road, however it bends or the lanes shift there
      const L = g.edges[b.e].lanes.length, on = b.e === c.e ? b.s - c.s : b.e === c.n ? E.p.len - c.s + b.s : -1;
      let a = on, h = 1;
      if (b.lane % L === c.lane % L && (on > 0 || (on === 0 && b.rank < c.rank))) {
        if (a > AHEAD) continue;
      } else {
        // anyone else in front: crossing or merging from another road; one behind it on its road never holds it up
        if (b.e === c.e ? b.s <= c.s : b.n === c.e) continue;
        const rx = b.x - c.x, rz = b.z - c.z;
        (a = rx * c.dx + rz * c.dz), (h = c.dx * b.dx + c.dz * b.dz);
        // side by side (a hair behind counts): the tie-break below drops one back
        if (a < -SIDE || a > AHEAD || Math.abs(rx * c.dz - rz * c.dx) > LANE || h < -0.3) continue;
        if ((h < 0.5 && c.ghost > 0) || (-(rx * b.dx + rz * b.dz) > -SIDE && Math.abs(rx * b.dz - rz * b.dx) < LANE && b.rank < c.rank)) continue;
      }
      // nearer than GAP: slower than the car in front, so the gap opens again
      const vb = Math.max(0, b.v * h), v = a > GAP ? reach(vb, a - GAP) : (vb * Math.max(0, a - CLOSE)) / (GAP - CLOSE);
      if (v < top) (top = v), (cross = h < 0.5), (held = true);
    }
    // jam breakers: through a crossing car after STUCK s; off the road after QUIT s held by any (a full loop of short oneways)
    c.wait = c.v < 0.2 && cross ? c.wait + dt : 0;
    if (c.wait > STUCK) (c.ghost = PUSH), (c.wait = 0);
    c.still = c.v < 0.2 && held ? c.still + dt : 0;
    if (c.still > QUIT) {
      (c.e = -1), (c.still = 0);
      continue;
    }
    // pulls away hardest from a stop, easing off as it nears its cruise speed (the free-road term of the intelligent driver model)
    c.v = Math.min(top, c.v + ACCEL * c.pull * Math.max(0.1, 1 - (c.v / cruise) ** 4) * dt);
    c.s += c.v * dt;
    if (park >= 0 && c.s >= park - 0.5) {
      c.e = -1;
      continue;
    }
    for (let hops = 0; c.e >= 0 && c.s > g.edges[c.e].p.len && hops < 8; hops++) {
      c.s -= g.edges[c.e].p.len;
      (c.p = c.e), (c.e = c.n), (c.n = c.e < 0 ? -1 : route(g, c, c.e, rnd()));
    }
    if (c.e < 0) continue;
    pose(g, c);
    // signals: the turn ahead from SIGNAL m or SIGNAL_T s out, on till PAST m into the new road; right for the kerb it parks at
    const len = g.edges[c.e].p.len, soon = Math.max(SIGNAL, SIGNAL_T * c.v), pull = park >= 0 ? park - c.s : Infinity;
    c.blink = pull < soon ? 1 : c.n >= 0 && len - c.s < soon ? side(g, c.e, c.n) : 0;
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
  if (near(o[0], o[1]).some((b) => Math.hypot(b.x - o[0], b.z - o[1]) < GAP * 2)) return false;
  const v = from ? OUT : SPEED[base(g.edges[e].hw)] * c.pace;
  Object.assign(c, { e, p: -1, s, v, wait: 0, ghost: 0, still: 0, dest: pickDest(g, e, rnd, lot), blink: 0, brake: 0 });
  c.n = route(g, c, e, rnd());
  pose(g, c);
  return true;
}
