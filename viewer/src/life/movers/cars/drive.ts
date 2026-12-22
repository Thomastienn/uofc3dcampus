// Cars driving the road graph (graph.ts) for traffic.ts: each on a trip to a lot or out at the map's edge (route.ts), driven by
// the intelligent driver model with its own driver's temperament (driver.ts): keeping its gap to the car ahead, slowing for bends
// and turns, keeping to the rules where ways meet (junction.ts: signals on the same clock the lights show, light/signals.ts, signs,
// giving way), a main road's car merging ahead of a link's, changing lanes (lanes.ts) and letting others in. A driver looks round
// some ten times a second and works the pedals in between, a moment late as people are; steer.ts turns the wheel. Pure (no three.js).
import { base, bends, BUSY, prio, SPEED, turnR, type Graph } from "./graph.ts";
import { sample } from "../path.ts";
import { behind, bendSpeed, driver, ease, free, h01, MAX_DEC, type Driver } from "./driver.ts";
import { hold, STAND, waits, yielding, type Ctx } from "./junction.ts";
import { mull } from "./lanes.ts";
import { CELL, nearby } from "./nearby.ts";
import { pickDest, pickLot, route, side } from "./route.ts";
import { line, REACH, steer } from "./steer.ts";

/** One car: its edge (-1: off the map, parked), the one it turns onto next and those after it as far as it has planned, the one it came off (-1: none, -2:
 *  none, pulling out of a lot) and the one before, m along its edge, speed m/s, rank against the rush level;
 *  lane: the one it is in or going over to (0: at the kerb), lc: the one it signals for (-1: none), mull: s till it looks at the lanes again;
 *  len, half: its length with a hand's room, half its width (m);
 *  x, z, dx, dz: its pose, y: m right of the road's line, vy: how fast that changes, reach, k: steer.ts line's; side: m off its lane it keeps;
 *  base, nose: m between its axles, and from its middle to the front one;
 *  dest: where its trip ends (g.dests, -1: none); trip: a bus's route instead; blink: its turn signal (-1 left, 0 off, 1 right); brake: its brake lights (0 off, 1 on);
 *  acc: m/s² it drives at, want: what its driver is after; since: s since the driver last looked; lag: s it has seen a change ahead
 *  and not yet acted on; hold: s its brake lights stay on; stood: s it has stood;
 *  wait: s stood still for a crossing car and ghost: s left of driving through crossing cars (a jam breaker), still: s stood still behind any car;
 *  go: the edge whose end it has committed to driving into, giving way no more (-1: none); halt: the clock (s) it stopped at its line
 *  on this edge (-1: not yet); d: its driver (driver.ts, from its rank once it first drives). */
export interface Car {
  e: number; n: number; on: number[]; p: number; pp: number; s: number; v: number; rank: number; lane: number; lc: number; mull: number; len: number; half: number; base: number; nose: number;
  x: number; z: number; dx: number; dz: number; y: number; vy: number; reach: number; k: number; side: number; dest: number; blink: number; brake: number;
  acc: number; want: number; since: number; lag: number; hold: number; stood: number; wait: number; ghost: number; still: number; go: number; halt: number; d?: Driver; trip?: Trip;
}
/** A bus's way (busway.ts): its edges, the stops on each (m along it), the one it is on, how far along that it last stood (under 0: before it),
 *  and s left standing at one. */
export interface Trip { way: number[]; stops: number[][]; k: number; done: number; left: number }
/** A car stood at the start of nowhere in particular, but for what is given. */
export const newCar = (c: Partial<Car>): Car => ({
  e: -1, n: -1, on: [], p: -1, pp: -1, s: 0, v: 0, rank: 0, lane: 0, lc: -1, mull: 0, len: LEN, half: 0.95, base: 2.8, nose: 1.4,
  x: 0, z: 0, dx: 0, dz: 1, y: 0, vy: 0, reach: REACH.on, k: 1, side: 0, dest: -1, blink: 0, brake: 0,
  acc: 0, want: 0, since: LOOKS, lag: 0, hold: 0, stood: 0, wait: 0, ghost: 0, still: 0, go: -1, halt: -1, ...c,
});

export const LEN = 5.5; // m: a car's length (its gap is bumper to bumper)
const LOOKS = 0.1; // s between a driver's looks round, the costly part
// m: how far a car looks at least and at most down its road (as far as twice its wanted gap or its stopping distance needs);
// how far ahead it watches for a crossing car
const LOOK = 90, LOOK_MAX = 300, AHEAD = 28;
const CHAIN = 9, PLANS = 7; // edges down the road a car looks along: its own, those it has planned to take (so many past the next), and straight on
const MERGE = 25, NARROW = 45; // m: a car this near where its road merges into another, or its lane into the next, is merging
// s: a car merging from a lesser road goes ahead of a main road's only if it gets there this much sooner, or is this near (m)
const GIVE = 2, IN = 10;
// points down its own line (every EACH m) a car checks for others in its way, and s ahead it reckons where they will be
const DWELL = 18, BERTH = 3; // s a bus stands at a stop, give or take half; m short of it that will do
const CLOSE = 30; // m: a car this near ahead is as far as it is to the eye
const MISS = 12; // m (and 1 s) before a turn a driver still in the wrong lane for it gives it up
const CALM = 1.3; // times its usual braking a driver goes to for what it can also slip past or take a little fast
const PTS = 8, EACH = 3, SWEEP = 0.8;
// s: stood still this long for a crossing car (a jam at a junction), a car drives through them for PUSH s; held up by cars QUIT s
// (a red light's queue moves every cycle), it leaves the road and comes back on a new trip
const STUCK = 10, PUSH = 3, QUIT = 90;
const DRIFT = 0.05; // share a driver's cruise speed wanders by, over half a minute or so, so no car holds one speed
const GO = 0.3; // m/s² a standing car must be let to pull away at before it starts to
const SLAM = 25, PRESS = 7; // m/s³: how fast the brakes come on in need, and as planned
const DOZE = 6, DAZE = 1.8; // s stood at a red after which a driver may look away; s late off the green it then is
const LIT = 0.6, HOLD = 0.3; // m/s² of braking that lights the brake lamps; s they stay lit after, so they do not flicker
// m/s a car parks at (and pulls out of a lot at); m it pulls over to the right doing it, over the last PULL m
const PARK = 1.5, OUT = 3, KERB = 1.2, PULL = 15;
const SIGNAL = 30, SIGNAL_T = 3, PAST = 10; // m or s at its speed before a turn a driver signals; m into the new road it stops
const ENTER = 14; // m clear round where a car comes on
const LET = 25, EASY = 1.2; // m behind a car signalling into its lane a driver makes room for it; m/s² it brakes at most for that

const o = [0, 0, 0, 0, 0];
// worked out once, not per car per frame: a road kind's top speed
const tops: Record<string, number> = {};
const topOf = (hw: string) => (tops[hw] ??= SPEED[base(hw)]);
// a merge's right of way: a car already in the junction first, then by road class
const rights = (g: Graph, e: number) => (g.edges[e].inner ? Infinity : prio(g.edges[e].hw));
const reachOf = (g: Graph, a: number, b: number) => {
  if (g.edges[a].hw === "loop" || g.edges[b].hw === "loop") return REACH.loop;
  const k = side(g, a, b);
  return k ? (k < 0 ? REACH.left : REACH.right) : REACH.on;
};
/** The lane a car on edge a comes into edge b in: as far from the inside of the turn as it was, else its own. */
const laneInto = (g: Graph, c: Car, a: number, b: number) => {
  const L = g.edges[b].lanes.length, A = g.edges[a].lanes.length, i = Math.min(c.lane, A - 1);
  return L > 1 && side(g, a, b) < 0 ? Math.max(0, L - A + i) : Math.min(L > 1 && A === 1 && !side(g, a, b) ? c.lane : i, L - 1);
};
/** Whether a car in its lane of edge a can turn onto b: not across another lane that could go there too. */
const turnable = (g: Graph, c: Car, a: number, b: number) => {
  const A = g.edges[a].lanes.length, k = side(g, a, b), i = Math.min(c.lane, A - 1);
  return !k || (k > 0 ? i : A - 1 - i) < g.edges[b].lanes.length;
};
/** The reach (steer.ts) of a car's line now: that of the turn it is coming to or out of. */
const reach = (g: Graph, c: Car) => {
  const E = g.edges[c.e];
  if (E.hw === "loop") return REACH.loop;
  return c.p >= 0 && c.s < REACH.left && (c.n < 0 || c.s < E.p.len / 2) ? reachOf(g, c.p, c.e) : c.n >= 0 && E.p.len - c.s < 2 * REACH.left ? reachOf(g, c.e, c.n) : REACH.on;
};

// each car's line ahead, PTS points, and the clock it was worked out at
const lines = new WeakMap<Car, { at: number; xz: Float32Array }>();
/** m down its line car a first runs into car b, where that is or will be in a moment (Infinity: not within AHEAD). */
function meets(g: Graph, a: Car, b: Car, t: number) {
  let l = lines.get(a);
  if (!l) lines.set(a, (l = { at: NaN, xz: new Float32Array(2 * PTS) }));
  if (l.at !== t) {
    l.at = t;
    for (let k = 0; k < PTS; k++) (line(g, a, a.s + EACH * (k + 1), o), (l.xz[2 * k] = o[0] - o[3] * a.y), (l.xz[2 * k + 1] = o[1] + o[2] * a.y));
  }
  const back = 1 - b.len / 2, front = b.len / 2 - 1 + b.v * SWEEP, wide = (a.half + b.half + (a.dx * b.dx + a.dz * b.dz < -0.9 ? -0.2 : 0.2)) ** 2; // two meeting head-on pass close by
  for (let k = 0; k < PTS; k++) {
    const rx = l.xz[2 * k] - b.x, rz = l.xz[2 * k + 1] - b.z, u = Math.max(back, Math.min(front, rx * b.dx + rz * b.dz));
    if ((rx - u * b.dx) ** 2 + (rz - u * b.dz) ** 2 < wide) return EACH * (k + 1);
  }
  return Infinity;
}

// the edges down a car's road and where each starts (m from the car), reused per car; where it next has to be in one lane, for a turn or fewer lanes on, and which way it turns there
const es: number[] = [], d0s: number[] = [], turn = { side: 0, dist: Infinity, lane: -1 };

/** Moves the cars on by dt s at clock t: js the signal junctions ([x, z, offset, r]), level the rush level (cars ranked under it drive,
 *  starting trips at a lot or the map's edge; the rest finish theirs and stay parked), rnd a [0, 1) source for turns and entries. */
export function drive(g: Graph, cars: Car[], js: number[][], t: number, dt: number, level: number, rnd = Math.random) {
  for (const c of cars) if (c.e >= 0 && !c.x && !c.z) steer(g, c, 0, reach(g, c)); // placed but never posed yet (each frame poses those it moves)
  const nb = nearby(g, cars), cx: Ctx = { g, js, t, on: nb.on };
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.e < 0) {
      if (!c.trip && c.rank < level && enter(g, c, nb.near, rnd)) nb.put(i); // in the grid now, so a second car waits its turn
      continue;
    }
    if (dt && (c.since += dt) >= LOOKS - 1e-6) {
      const first = !c.d;
      think(g, cars, i, nb, cx, c.since);
      c.since = first ? LOOKS * h01(c.rank, 20) : 0; // the drivers' looks spread over the frames
    }
    if (c.still > QUIT) (c.e = -1), (c.still = 0);
    else move(g, c, dt, rnd);
  }
}

/** m on to where bus c stops next (Infinity: on none of the edges it has planned). */
function toStop(g: Graph, c: Car, { stops, k, done }: Trip) {
  for (let i = 0, e = c.e, d = 0; e >= 0; d += g.edges[e].p.len, e = (i++ ? c.on[i - 2] : c.n) ?? -1) {
    const s = stops[k + i]?.find((s) => d + s > done + 0.01);
    if (s !== undefined) return d + s - c.s;
  }
  return Infinity;
}

/** Where on its edge a car's trip to a lot ends, ahead of it (-1: not here). */
const parkAt = (g: Graph, c: Car) => {
  const D = g.dests[c.dest];
  return D?.lot ? D.at.find((a) => a.e === c.e && a.s >= c.s - 1)?.s ?? -1 : -1;
};

/** Car i's driver looks round, dt s after the last time, and settles what it is after (c.want) and its lane. */
function think(g: Graph, cars: Car[], i: number, nb: ReturnType<typeof nearby>, cx: Ctx, dt: number) {
  const c = cars[i], d = (c.d ??= driver(c.rank)), E = g.edges[c.e], v = c.v, t = cx.t, park = parkAt(g, c);
  // what holds it back: its top speed here, the hardest braking (m/s², IDM's) anything ahead asks of it and what that is
  // (1 a stop line, bend or turn, 2 a car in its lane, 3 one crossing)
  let v0 = topOf(E.hw) * d.v0 * (1 + DRIFT * Math.sin(t * d.drift + c.rank * 40)), need = 0, by = 0;
  const ask = (x: number, why: number) => x > need && ((need = x), (by = why));
  // a bend or turn of top speed vc dist m ahead: eased down to; in it (or nearly), the top speed
  const cap = (dist: number, vc: number) => (dist <= 2 ? (v0 = Math.min(v0, vc)) : ask(Math.min(CALM * d.b, ease(d, v, vc, dist)), 1));
  const want = d.s0 + v * d.T + (v * v) / (2 * Math.sqrt(d.a * d.b)); // IDM's gap to a standing car
  const look = Math.min(LOOK_MAX, Math.max(LOOK, 2 * want, (v * v) / d.b + 20));
  // down its road: its edge, those it has planned to take, and straight on; the turns between them
  let n = 0;
  (turn.side = 0), (turn.dist = Infinity), (turn.lane = -1);
  for (let e = c.e, d0 = -c.s; e >= 0 && d0 < look && n < CHAIN; n++) {
    (es[n] = e), (d0s[n] = d0), (d0 += g.edges[e].p.len);
    const to = n === 0 ? c.n : n <= c.on.length ? c.on[n - 1] : c.n < 0 ? -1 : g.edges[e].on;
    if (to >= 0) {
      const w = reachOf(g, e, to), k = n <= c.on.length ? side(g, e, to) : 0;
      cap(d0 - w / 2, Math.min(bendSpeed(d, turnR(g, e, to, w)), topOf(g.edges[to].hw) * d.v0));
      if (k && turn.lane < 0 && g.edges[to].hw !== "loop") (turn.side = k), (turn.dist = d0), (turn.lane = k > 0 ? 0 : 9);
      if (!turn.side && turn.lane < 0 && g.edges[to].lanes.length <= Math.min(c.lane, E.lanes.length - 1)) (turn.lane = g.edges[to].lanes.length - 1), (turn.dist = d0);
    }
    e = to;
  }
  if (c.p >= 0 && c.s < REACH.left) {
    const w = reachOf(g, c.p, c.e);
    if (c.s < 0.6 * w) cap(0, bendSpeed(d, turnR(g, c.p, c.e, w)));
  }
  // the car ahead in its lane, however far down the road; stood, how far on the car's back can get (for a junction it would block)
  const lead = nb.ahead(i, es, d0s, n, c.lane, turn.side ? turn.dist : Infinity), b = lead.b, gap = b ? (lead.gap < CLOSE ? Math.min(lead.gap, Math.hypot(b.x - c.x, b.z - c.z)) : lead.gap) - (b.len + c.len) / 2 : Infinity; // round a corner a car is nearer than the road is long
  const apart = b && b.v > 2 && b.e !== c.e && Math.min(b.lane, g.edges[b.e].lanes.length - 1) !== Math.min(c.lane, g.edges[b.e].lanes.length - 1); // only till the lanes shift there
  const follow = b && gap < look ? Math.min(apart ? d.b : Infinity, behind(d, v, gap, b.v)) : 0, room = b && b.v < 2 ? gap - c.len / 2 - d.s0 : Infinity;
  for (let k = 0; k < n; k++) {
    const e = g.edges[es[k]], bs = bends(e.p);
    for (let j = 0; j < bs.length; j += 2) {
      const dist = d0s[k] + bs[j];
      if (dist > look) break;
      if (dist > -REACH.on) cap(dist, bendSpeed(d, bs[j + 1]));
    }
    // its lines: a standing car where it holds
    for (const st of e.stops) {
      const dist = d0s[k] + st.s, at = dist > look ? NaN : hold(cx, c, d, es[k], k ? (k + 1 < n ? es[k + 1] : -1) : c.n, k, st, dist, room);
      if (!isNaN(at)) ask(behind(d, v, at - waits(c, st) - d.short + d.s0, 0), 1);
    }
  }
  if (park >= 0) cap(park - c.s, PARK);
  const halt = c.trip ? toStop(g, c, c.trip) : Infinity;
  if (halt < look) ask(behind(d, v, halt + d.s0, 0), 1);
  if (c.trip && c.trip.left > 0) ask(MAX_DEC, 1);
  ask(follow, 2);
  if (E.lanes.length > 1 && !E.inner) {
    mull(c, d, i, dt, E.lanes.length, follow, turn.lane < 0 && c.trip ? 0 : Math.min(turn.lane, E.lanes.length - 1), turn.lane < 0 && c.trip ? 50 : turn.dist, nb, es, d0s, n);
    // room for one signalling into its lane just ahead, by a driver who cares to
    if (d.kind > 0.4) for (const q of nb.on(c.e, beside)) if (q.lc === c.lane && q.s > c.s + 2 && q.s - c.s < LET) ask(Math.min(EASY, behind(d, v, q.s - c.s - LEN, q.v)), 2);
  } else c.lc = -1;
  if (E.next.length > 1 && E.lanes.length > 1 && !c.trip && E.p.len - c.s < MISS + v && c.n >= 0 && c.go !== c.e && !turnable(g, c, c.e, c.n)) miss(g, c);
  c.ghost -= dt;
  ask(others(g, c, d, nb.near(c.x + (c.dx * AHEAD) / 2, c.z + (c.dz * AHEAD) / 2), t, need), queued ? 2 : 3);
  // jam breakers: through a crossing car after STUCK s; off the road after QUIT s held by any (a full loop of short oneways)
  c.wait = v < 0.2 && by === 3 ? c.wait + dt : 0;
  if (c.wait > STUCK) (c.ghost = PUSH), (c.wait = 0);
  c.still = v < 0.2 && by > 1 && !c.trip ? c.still + dt : 0; // a bus stays on its route
  // a standing car pulls away, and a moving one starts to brake for something new ahead, its driver's reaction time late
  // (a queue moves off one car after another), later still off a red it stopped watching; braking that cannot wait (twice its usual) it does at once
  const acc = Math.max(-MAX_DEC, free(d, v, v0) - need), off = v < STAND;
  const late = off ? c.want <= 0 && acc > GO : c.want > -LIT && acc < -LIT && acc > -2 * d.b;
  const slow = off && c.stood > DOZE && h01(c.rank, Math.floor((t - c.stood) / 10)) < d.doze ? DAZE : 0;
  if (late && (c.lag += dt) < d.react + slow) c.want = off ? 0 : c.want;
  else (c.lag = 0), (c.want = off && acc <= GO ? Math.min(0, acc) : acc);
}
const beside: Car[] = [];
let queued = false; // whether what others() last found in the way is in the queue beside it, on its own road

/** Too late to get over for its turn: on the best way its lane does go, and the rest of its trip from there. */
function miss(g: Graph, c: Car) {
  const D = g.dests[c.dest];
  let best = -1;
  for (const k of g.edges[c.e].next) if (turnable(g, c, c.e, k) && g.edges[k].hw !== "service" && !(D?.cost[k] === Infinity) && (best < 0 || (D && D.cost[k] < D.cost[best]))) best = k;
  if (best >= 0) (c.n = best), (c.on = []), onward(g, c, Math.random);
}

/** The hardest braking (m/s², over least) the cars about it that are not ahead on its own road ask of car c: merging into the road it
 *  is bound for, or crossing its line. Two that are in each other's way: the one with less far to go to it goes first. */
function others(g: Graph, c: Car, d: Driver, near: Car[], t: number, least: number) {
  const E = g.edges[c.e], v = c.v, last = E.lanes.length - 1;
  let need = least;
  queued = false;
  for (const b of near) {
    if (b === c || b.e < 0 || b.e === c.n || b.e === c.on[0] || b.e === E.rev) continue; // b.e < 0: left the map this frame
    // on a road that meets its own at the end of this one or of the next: not one that passes over or under
    const B = g.edges[b.e], far = c.n >= 0 ? g.edges[c.n].to : E.to;
    if (B.to !== E.to && B.from !== E.to && B.to !== far && B.from !== far) continue;
    const one = b.e === c.e;
    if (one ? b.n !== c.n || Math.min(b.lane, last) === Math.min(c.lane, last) : yielding(g, b)) continue;
    if (b.n === c.n && c.n >= 0 && laneInto(g, b, b.e, b.n) === laneInto(g, c, c.e, c.n)) {
      const z = zip(g, c, d, b);
      if (z > need) (need = z), (queued = one);
    }
    if (b.n === c.e || c.ghost > 0) continue;
    const a = meets(g, c, b, t);
    if (a > 6 + 2.5 * v) continue;
    const back = meets(g, b, c, t);
    if (back > a || (back === a && b.rank < c.rank)) if (back < Infinity) continue;
    const h = c.dx * b.dx + c.dz * b.dz, x = behind(d, v, a - 1 - c.len / 2, Math.max(0, b.v * h));
    const z = h > 0.7 && b.v > 2 ? Math.min(2 * CALM * d.b, x) : x;
    if (z > need) (need = z), (queued = one);
  }
  return need;
}

/** The braking (m/s²) car c owes car b, both bound for one lane of the same road (from two roads, or two lanes narrowing to one). Of
 *  one class the one nearer where they meet goes first, the other follows it there; of two (one already in the junction above any)
 *  the main road's goes first unless the lesser one is nearer and gets there GIVE s sooner or is all but there, else the lesser one
 *  waits short of where they meet. One standing back from it (at its red, in its queue) is not merging yet. */
function zip(g: Graph, c: Car, d: Driver, b: Car) {
  const bd = g.edges[b.e].p.len - b.s, cd = g.edges[c.e].p.len - c.s, pb = rights(g, b.e), pc = rights(g, c.e);
  if (b.v < STAND && bd > b.len) return 0;
  let a = cd - bd, vb = b.v;
  if (pb === pc) {
    if (a < 0 || (a === 0 && b.rank > c.rank) || bd > (b.e === c.e ? NARROW : MERGE + b.len - LEN)) return 0;
  } else {
    const tb = bd / Math.max(b.v, 1), tc = cd / Math.max(c.v, 1), low = pc < pb;
    const first = low ? cd < bd && (tc + GIVE < tb || cd < IN) : bd < cd && (tb + GIVE < tc || bd < IN);
    if (low === first) return 0;
    if (a < 0) (a = cd - 2), (vb = 0);
  }
  // by easing off, not by slamming the brakes: whoever still comes too near is one in its way (others)
  return a > NARROW ? 0 : Math.min(CALM * d.b, behind(d, c.v, a - (b.len + c.len) / 2, vb));
}

/** Works car c's pedals for dt s toward what its driver is after, and moves it. */
function move(g: Graph, c: Car, dt: number, rnd: () => number) {
  const d = c.d!, park = parkAt(g, c), v = c.v;
  if (dt) {
    // the pedals take a moment, the brakes in need hardly any; the last of a stop is let off gently, not slammed to nothing
    const to = v < STAND && c.want <= 0 ? -1 : Math.max(c.want, -0.8 - 2.5 * v), up = d.jerk * dt, down = (c.want < -1.5 * d.b ? SLAM : PRESS) * dt;
    c.acc = c.acc < 0 && to > c.acc ? Math.min(to, c.acc + 3 * up) : Math.max(c.acc - down, Math.min(c.acc + up, to));
    const nv = Math.max(0, v + c.acc * dt);
    // the line rounds its corners off: it is that much shorter than the road's
    (c.s += (((v + nv) / 2) * dt) / c.k), (c.v = nv);
    if (!nv && c.acc < 0) c.acc = 0;
    c.stood = nv < STAND ? c.stood + dt : 0;
    c.hold = c.acc < -LIT || nv < STAND ? HOLD : c.hold - dt;
  }
  c.brake = c.hold > 0 ? 1 : 0;
  // a bus at its stop stands there for its riders, then pulls out again
  const r = c.trip, halt = r ? toStop(g, c, r) : Infinity;
  if (r && r.left > 0) r.left -= dt;
  else if (r && c.v < STAND && halt < BERTH) (r.done = c.s + halt), (r.left = DWELL * (0.5 + h01(c.rank + r.done, 21)));
  if (park >= 0 && c.s >= park - 0.5) return void (c.e = -1);
  for (let hops = 0; c.e >= 0 && c.s > g.edges[c.e].p.len && hops < 8; hops++) {
    if (r) r.k++, (r.done -= g.edges[c.e].p.len);
    c.s -= g.edges[c.e].p.len;
    if (c.n >= 0 && g.edges[c.n].lanes.length > 1) c.lane = laneInto(g, c, c.e, c.n);
    (c.pp = c.p), (c.p = c.e), (c.e = c.n), (c.n = c.on.shift() ?? -1), (c.go = c.halt = c.lc = -1);
    if (c.e >= 0) onward(g, c, rnd);
  }
  if (c.e < 0) return;
  // signals: the turn ahead from SIGNAL m or SIGNAL_T s out, on till PAST m into the new road; right for the kerb it parks at; the
  // lane it is going over to
  const len = g.edges[c.e].p.len, soon = Math.max(SIGNAL, SIGNAL_T * c.v), pull = park >= 0 ? park - c.s : Infinity;
  // pulling out of a lot: the way it turns into the road, till it is under way
  if (c.p === -2 && c.v > 2 * OUT) c.p = -1;
  if (c.p !== -2) c.blink = pull < soon ? 1 : c.n >= 0 && len - c.s < soon ? side(g, c.e, c.n) : 0;
  if (!c.blink && c.p >= 0 && c.s < PAST) c.blink = side(g, c.p, c.e);
  if (!c.blink && c.p !== -2) c.blink = c.lc >= 0 ? Math.sign(c.lane - c.lc) : Math.abs(c.vy) > 0.4 ? Math.sign(c.vy) : 0;
  if (r && !c.blink) c.blink = halt < soon || r.left > 2 ? 1 : r.left > 0 || c.s - r.done < PAST ? -1 : 0;
  steer(g, c, dt, reach(g, c), g.edges[c.e].hw === "service" ? 0 : KERB * Math.max(0, 1 - pull / PULL));
}

/** Settles the edges car c goes on to from the one it is on, as far as not settled yet. */
function onward(g: Graph, c: Car, rnd: () => number) {
  if (c.trip) {
    const { way, k } = c.trip;
    return void ((c.n = way[k + 1] ?? -1), (c.on = way.slice(k + 2, k + 2 + PLANS)));
  }
  if (c.n < 0) c.n = route(g, c, c.e, rnd());
  for (let e = c.on.at(-1) ?? c.n; e >= 0 && c.on.length < PLANS; c.on.push(e)) if ((e = route(g, { dest: c.dest, rank: c.rank, s: 0 }, e, rnd())) < 0) break;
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
  Object.assign(c, newCar({ len: c.len, half: c.half, base: c.base, nose: c.nose, e, p: from ? -2 : -1, s, v, rank: c.rank, lane: Math.floor(rnd() * 3), dest: pickDest(g, e, rnd, lot), blink: from?.side ?? 0 }));
  onward(g, c, rnd);
  steer(g, c, 0, reach(g, c));
  return true;
}
