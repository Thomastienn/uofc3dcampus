// Trips for the cars (drive.ts): where they end (the map-edge exits and the parking lots round campus), the time from every edge
// to each (Dijkstra back over the road graph, once at load) and the way a car takes at each junction. Pure (no three.js).
import { nearestArc, sample } from "../path.ts";
import { base, BUSY, ends, SPEED, type Dest, type Graph } from "./graph.ts";

const TURN = 4, LEFT = 2; // s: a right-angle turn (twice that turning round), and more for a left across the oncoming lanes
const SIGNAL = 0.87; // cos of the least turn a driver signals (30°)
const BAND = 1.18, SLACK = 1; // a way on costing up to this share (and s) over the best is a fair pick
const TEMP = 0.07, TILT = 0.1; // pick spread: the logit's temperature as a share of the trip left; a driver's own taste per road
const LINK = 15, MIN_LOT = 8, LOTS_R = 1000; // m between cars of one lot; the fewest cars a lot has; m round the origin (campus)
const REACH = 120, KERB = 8; // m: the farthest a lot is from the road it opens on; the least from either end of it a car stops
const DRIVE = 65, THROUGH = 4; // m: a lot with a way in (drives.ts) this near its middle is parked in there; a way in costs this many times its time
const NEAR_EXIT = 200; // m: no trip leaves the map where it came in

/** -1 left, 1 right, 0 straight on (under 30°) from edge a onto b; turning round counts as left (Canada drives on the right). */
export function side({ edges }: Graph, a: number, b: number) {
  const o = ends(edges[a].p), i = ends(edges[b].p), cos = o[2] * i[0] + o[3] * i[1];
  // right of travel (dx, dz) with x east and z south is (-dz, dx)
  return cos > SIGNAL ? 0 : cos < -0.9 ? -1 : Math.sign(o[2] * i[1] - o[3] * i[0]) || -1;
}
function turn(g: Graph, a: number, b: number) {
  const o = ends(g.edges[a].p), i = ends(g.edges[b].p);
  return TURN * (1 - o[2] * i[0] - o[3] * i[1]) + (side(g, a, b) < 0 ? LEFT : 0);
}
// no way through a car park is a short cut
const time = (g: Graph, e: number, s = g.edges[e].p.len) => (s / SPEED[base(g.edges[e].hw)]) * (g.edges[e].hw === "service" ? THROUGH : 1);

const intos = new WeakMap<Graph, number[][]>();
/** Time (s) from the start of every edge to the nearest of the points at (Infinity: no way there): Dijkstra back over the graph. */
function costTo(g: Graph, at: Dest["at"]) {
  let into = intos.get(g);
  if (!into) {
    intos.set(g, (into = g.edges.map(() => [])));
    g.edges.forEach((e, i) => g.cut.has(i) || e.next.forEach((k) => into![k].push(i)));
  }
  // a binary heap of times hc and their edges he
  const J = new Float32Array(g.edges.length).fill(Infinity), hc: number[] = [], he: number[] = [];
  const push = (e: number, c: number) => {
    if ((c = Math.fround(c)) >= J[e]) return;
    J[e] = c;
    let i = hc.length;
    for (let p = (i - 1) >> 1; i > 0 && hc[p] > c; i = p, p = (i - 1) >> 1) (hc[i] = hc[p]), (he[i] = he[p]);
    (hc[i] = c), (he[i] = e);
  };
  for (const a of at) push(a.e, time(g, a.e, a.s));
  while (hc.length) {
    const c = hc[0], k = he[0], lc = hc.pop()!, le = he.pop()!;
    let i = 0;
    for (let j = 1; j < hc.length; i = j, j = 2 * i + 1) {
      if (j + 1 < hc.length && hc[j + 1] < hc[j]) j++;
      if (hc[j] >= lc) break;
      (hc[i] = hc[j]), (he[i] = he[j]);
    }
    if (hc.length) (hc[i] = lc), (he[i] = le);
    if (c <= J[k]) for (const p of into[k]) push(p, time(g, p) + turn(g, p, k) + c);
  }
  return J;
}

/** Parked cars (x, z, heading each) within LOTS_R of the origin grouped into lots, cars under LINK apart in one: centre and count. */
export function lots(parked: number[]) {
  const cells = new Map<string, number[]>(), up: number[] = [], at: number[] = [];
  const find = (i: number): number => (up[i] === i ? i : (up[i] = find(up[i])));
  for (let i = 0; i < parked.length; i += 3) {
    const x = parked[i], z = parked[i + 1], cx = Math.floor(x / LINK), cz = Math.floor(z / LINK);
    if (Math.hypot(x, z) > LOTS_R) continue;
    const me = up.push(up.length) - 1;
    at.push(i);
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) for (const j of cells.get(`${a},${b}`) ?? [])
      if (Math.hypot(parked[at[j]] - x, parked[at[j] + 1] - z) < LINK) up[find(j)] = find(me);
    cells.get(`${cx},${cz}`)?.push(me) ?? cells.set(`${cx},${cz}`, [me]);
  }
  const sums = new Map<number, { x: number; z: number; n: number }>();
  up.forEach((_, j) => {
    const k = find(j), l = sums.get(k) ?? sums.set(k, { x: 0, z: 0, n: 0 }).get(k)!;
    (l.x += parked[at[j]]), (l.z += parked[at[j] + 1]), l.n++;
  });
  return [...sums.values()].filter((l) => l.n >= MIN_LOT).map((l) => ({ x: l.x / l.n, z: l.z / l.n, n: l.n }));
}

/** Fills g.dests: every map-edge exit, weighted by its road's class, and every lot of parked cars (scenery.bin's x, z, heading each) at
 *  the end of its way in, else at the nearest point of a road within REACH (not a trunk road: no lot opens on one), both ways,
 *  weighted by its cars. */
export function plan(g: Graph, parked: number[]) {
  const { edges, cut } = g, ds: Omit<Dest, "cost">[] = [];
  edges.forEach((e, i) => e.next.length || cut.has(i) || ds.push({ at: [{ e: i, s: e.p.len }], w: BUSY[base(e.hw)], lot: false }));
  for (const l of lots(parked)) {
    let e = -1, s = 0, d = REACH;
    edges.forEach((E, i) => {
      if (cut.has(i) || E.hw === "service" || E.hw === "loop" || base(E.hw) === "trunk") return;
      const n = nearestArc(E.p, l.x, l.z);
      if (n.d < d) (e = i), (s = n.s), (d = n.d);
    });
    edges.forEach((E, i) => {
      if (E.hw !== "service" || E.on < 0 || edges[E.on].hw !== "loop") return;
      const m = Math.hypot(E.p.pts.at(-2)! - l.x, E.p.pts.at(-1)! - l.z);
      if (m < (e >= 0 && edges[e].hw === "service" ? d : DRIVE)) (e = i), (s = E.p.len - 1), (d = m);
    });
    if (e < 0) continue;
    const { len } = edges[e].p, rev = edges[e].rev, o = sample(edges[e].p, s, [0, 0, 0, 0]);
    s = edges[e].hw === "service" ? s : len < 2 * KERB ? len / 2 : Math.max(KERB, Math.min(len - KERB, s));
    // right of travel (dx, dz) with x east and z south is (-dz, dx)
    const k = (l.x - o[0]) * -o[3] + (l.z - o[1]) * o[2] > 0 ? 1 : -1;
    ds.push({ at: rev < 0 ? [{ e, s, side: k }] : [{ e, s, side: k }, { e: rev, s: len - s, side: -k }], w: l.n, lot: true });
  }
  g.dests = ds.map((d) => ({ ...d, cost: costTo(g, d.at) }));
}

/** The index of one of ds that pass ok, by weight (r in [0, 1)); -1: none. */
function pick(ds: Dest[], ok: (d: Dest, i: number) => boolean, r: number) {
  let x = r * ds.reduce((a, d, i) => a + (ok(d, i) ? d.w : 0), 0), last = -1;
  for (let i = 0; i < ds.length; i++) if (ok(ds[i], i) && ((last = i), (x -= ds[i].w) < 0)) return i;
  return last;
}
/** A lot to start a trip from, by its cars; -1: none. */
export const pickLot = (g: Graph, r: number) => pick(g.dests, (d) => d.lot, r);
/** Where a trip from edge e ends: a lot for g.trips[1] of trips, else a map-edge exit, by weight among those it can reach, but
 *  not `not` (the lot it left) nor, if it can help it, an exit by where it came in; -1: none. */
export function pickDest(g: Graph, e: number, rnd: () => number, not = -1) {
  const [x, z] = g.edges[e].p.pts, lot = rnd() < g.trips[1];
  const can = (d: Dest, i: number) => i !== not && d.cost[e] < Infinity, ok = (d: Dest, i: number) => {
    const p = g.edges[d.at[0].e].p.pts;
    return can(d, i) && (d.lot || Math.hypot(p[p.length - 2] - x, p[p.length - 1] - z) > NEAR_EXIT);
  };
  // the kind asked for, else any, else back out where it came in
  const r = rnd(), i = pick(g.dests, (d, i) => d.lot === lot && ok(d, i), r), j = i >= 0 ? i : pick(g.dests, ok, r);
  return j >= 0 ? j : pick(g.dests, can, r);
}

/** A driver's own fixed taste for edge k, 0..1: seed is the car's rank. */
const taste = (seed: number, k: number) => (((Math.sin(seed * 9137.1 + k * 311.7) * 43758.5453) % 1) + 1) % 1;
const w: number[] = [];
/** The edge a car at s on edge e turns onto for its trip to dest: of the ways on that bring it nearer, those within BAND of the best,
 *  by a logit (r in [0, 1)) tilted by the driver's taste, so cars bound for one place spread over near-equal routes. -1: off the
 *  map, or parking on e. No trip: the straightest way on. Turning round only at a dead end (graph.ts next). */
export function route(g: Graph, c: { dest: number; rank: number; s: number }, e: number, r: number) {
  const E = g.edges[e], D = g.dests[c.dest];
  if (D?.lot && D.at.some((a) => a.e === e && a.s >= c.s)) return -1;
  if (E.next.length < 2) return E.next[0] ?? -1;
  const x = E.next.map((k) => turn(g, e, k) + (D ? D.cost[k] : 0)), best = Math.min(...x);
  let sum = 0;
  E.next.forEach((k, i) => {
    const ok = x[i] <= best * BAND + SLACK && (!D || D.cost[k] < D.cost[e]);
    sum += w[i] = ok ? Math.exp(-(x[i] * (1 + TILT * (taste(c.rank, k) - 0.5)) - best) / (TEMP * best + 1)) : 0;
  });
  let y = r * sum;
  if (sum) for (let i = 0; i < x.length; i++) if (w[i] && (y -= w[i]) < 0) return E.next[i];
  return E.next[x.indexOf(best)];
}
