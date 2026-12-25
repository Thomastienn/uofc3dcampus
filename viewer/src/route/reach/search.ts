// The reach map's search: from one spot to every node of the walking graph, each by the way the router would take there
// (nav.ts prices), with what that walk is in metres and seconds. Pure (no DOM, no three.js) so it can be tested.
import type { NavNode } from "../../../../schema/floorplan";
import { atOnce, type Steps } from "../../paced.ts";
import { Heap } from "../alt.ts";
import { CLOSED, type Prices } from "../nav.ts";
import { PACES, type Pace } from "../prefs.ts";

/** Per node, the walk there: metres, how many of them outside, seconds on stairs and elevators; Infinity metres when there is no way. */
export interface Reach {
  p: Prices;
  /** What the router charges for that way: another one of the same cost can differ in length, and either may be taken. */
  cost: Float64Array;
  meters: Float64Array;
  outside: Float64Array;
  seconds: Float64Array;
  /** The node before the last on that walk, -1 at the start; `prev`: the same for walking on through the node (wayTo). */
  last: Int32Array;
  prev: Int32Array;
  /** 1: the way there goes through a card door, a closed construction area or into a building closed by then, so it is not shown as in reach. */
  barred: Uint8Array;
  /** 1: worth a line: every corridor, stair and walkway, and the rooms and doors a way goes on through, not those it only ends at. */
  through: Uint8Array;
  /** Whether slot k can be walked without a card, leaving its near end on time. */
  free: (u: number, k: number) => boolean;
}

/** A place this far (m) from any walkway or corridor is not on the graph: no walk is claimed from it. Every stop, station and
 *  car park is nearer than 40 m. */
export const OFF_GRAPH = 50;
/** Nodes walked between two pauses: under a millisecond on a laptop. */
const PAUSE = 512;

/** closedAt: whether building b is closed for someone who gets to its door after this walk. also: more nodes to start at, no rooms:
 *  a building's other ways in, each node then reached from whichever is best. */
export function* reachSteps(p: Prices, closedAt: (b: string, meters: number, seconds: number) => boolean, also: number[] = []): Steps<Reach> {
  const { g, w, s, nodes } = p, n = g.n;
  const tree = () => ({ cost: new Float64Array(n).fill(Infinity), meters: new Float64Array(n).fill(Infinity), outside: new Float64Array(n), seconds: new Float64Array(n), barred: new Uint8Array(n) });
  // a room is priced as walked through on the way to others (`on`), and as entered when the walk ends there (`last`): two walks to keep
  const on = tree(), last = tree(), prev = new Int32Array(n).fill(-1), into = prev.slice(), done = new Uint8Array(n), order: number[] = [];
  const shut = (u: number, k: number) => {
    const b = p.into(k);
    return !!b && !p.locked(k) && closedAt(b, on.meters[u] + p.meters(k), on.seconds[u] + p.seconds(k));
  };
  /** Slot k, u to v, is the way to v in t, if it is the cheapest so far. */
  const step = (t: typeof on, u: number, k: number, v: number, cost: number, closed: boolean) => {
    if (cost >= t.cost[v]) return false;
    t.cost[v] = cost;
    t.meters[v] = on.meters[u] + p.meters(k);
    t.outside[v] = on.outside[u] + (p.outdoor(k) ? p.meters(k) : 0);
    t.seconds[v] = on.seconds[u] + p.seconds(k);
    t.barred[v] = +(!!on.barred[u] || closed || p.locked(k));
    return true;
  };
  const heap = new Heap();
  for (const v of [s, ...also]) (on.cost[v] = on.meters[v] = 0), heap.push(0, v);
  while (heap.size) {
    const u = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    if (order.push(u) % PAUSE === 0) yield;
    for (let k = g.start[u]; k < g.start[u + 1]; k++) {
      const v = g.to[k], closed = shut(u, k), sofar = on.cost[u] + (closed ? CLOSED : 0);
      if (nodes[v].kind === "space" && v !== s && step(last, u, k, v, sofar + p.enter(k), closed)) into[v] = u;
      if (!done[v] && step(on, u, k, v, sofar + w[k], closed)) prev[v] = u, heap.push(on.cost[v], v);
    }
  }

  const through = Uint8Array.from(nodes, ({ kind }, v) => {
    if (kind === "space") return 0;
    if (kind !== "door") return 1;
    let ways = 0; // a door between two stretches of corridor, not one into a room
    for (let k = g.start[v]; k < g.start[v + 1]; k++) if (!p.cut(k) && nodes[g.to[k]].kind !== "space" && nodes[g.to[k]].kind !== "door") ways++;
    return +(ways > 1);
  });
  for (const v of order.reverse()) if (through[v] && prev[v] >= 0) through[prev[v]] = 1;

  const pick = <T extends Float64Array | Uint8Array | Int32Array>(a: T, b: T) => a.map((x, v) => (nodes[v].kind === "space" && v !== s ? b[v] : x)) as T;
  return { p, cost: pick(on.cost, last.cost), last: pick(prev, into), prev, meters: pick(on.meters, last.meters), outside: pick(on.outside, last.outside), seconds: pick(on.seconds, last.seconds), barred: pick(on.barred, last.barred),
    through, free: (u, k) => w[k] < Infinity && !p.locked(k) && !shut(u, k) };
}

/** The same in one go. */
export const reachFrom = (...asked: Parameters<typeof reachSteps>) => atOnce(reachSteps(...asked));

/** The nodes of the walk to node v, from the start; [] when there is no way. */
export function wayTo({ p, meters, last, prev }: Reach, v: number): NavNode[] {
  if (meters[v] === Infinity) return [];
  const way = [v];
  for (let u = last[v]; u >= 0; u = prev[u]) way.push(u);
  return way.reverse().map((i) => p.nodes[i]);
}

/** Minutes of each node's walk at this pace, as the route panel counts them before rounding; slip: how much slower walking
 *  outside is (Fastest on icy paths, prefs.ts). Infinity: no way, or barred. */
export function reachMinutes({ meters, outside, seconds, barred }: Reach, pace: Pace, slip = 0): Float64Array {
  return meters.map((m, v) => (barred[v] ? Infinity : m / PACES[pace] + (slip * outside[v]) / PACES.normal + seconds[v] / 60));
}
/** A walk the route panel says takes n minutes is up to this many (prefs.ts minutes rounds). */
export const upTo = (n: number) => n + 0.5;

/** The coloured lines: walks from node a to node b, minute `from` at `at` of the way along to minute `to` at `till`. */
export interface Stretch { a: number; b: number; at: number; till: number; from: number; to: number }

/** Every edge worth a line, timed along it: not the straight walks over a hall or plaza, a web of them. Where two ways meet inside an edge it is two stretches, each timed from its own end, so no
 *  spot on it is said to be nearer than it is. An edge only a card opens has none. */
export function stretches(r: Reach, min: Float64Array, pace: Pace, slip = 0): Stretch[] {
  const { p, through } = r, { g } = p, out: Stretch[] = [], slots = new Map<number, [number, number]>();
  for (let a = 0; a < g.n; a++)
    for (let k = g.start[a]; k < g.start[a + 1]; k++) {
      const other = slots.get(g.id[k]);
      if (!other) {
        slots.set(g.id[k], [a, k]);
        continue;
      }
      const [b, back] = other; // slot `back` goes b to a, k goes a to b
      if (!through[a] || !through[b] || p.cut(k)) continue;
      const long = (j: number) => p.meters(j) / PACES[pace] + (p.outdoor(j) ? (slip * p.meters(j)) / PACES.normal : 0) + p.seconds(j) / 60;
      const ab = min[a] < Infinity && r.free(a, k), ba = min[b] < Infinity && r.free(b, back);
      if (ab && ba) {
        // where the walk on from a and the walk on from b meet
        const fwd = long(k), rev = long(back), x = Math.max(0, Math.min(1, (min[b] - min[a] + rev) / (fwd + rev || 1)));
        if (x > 0) out.push({ a, b, at: 0, till: x, from: min[a], to: x < 1 ? min[a] + x * fwd : Math.max(min[b], min[a] + fwd) });
        if (x < 1) out.push({ a: b, b: a, at: 0, till: 1 - x, from: min[b], to: x > 0 ? min[b] + (1 - x) * rev : Math.max(min[a], min[b] + rev) });
      } else if (ab) out.push({ a, b, at: 0, till: 1, from: min[a], to: min[a] + long(k) });
      else if (ba) out.push({ a: b, b: a, at: 0, till: 1, from: min[b], to: min[b] + long(back) });
    }
  return out;
}

/** When each building is first got into, in minutes, soonest first; the one the walk starts in at 0. */
export function buildingsReached({ p }: Reach, min: Float64Array): number[] {
  const first = new Map<string, number>();
  p.nodes.forEach((n, v) => {
    if (n.floorId === "outdoor" || n.kind === "exit" || !(min[v] < Infinity)) return; // at its outer door is not in: it may be closed
    const b = n.floorId.split("/")[0];
    if (min[v] < (first.get(b) ?? Infinity)) first.set(b, min[v]);
  });
  return [...first.values()].sort((a, b) => a - b);
}
