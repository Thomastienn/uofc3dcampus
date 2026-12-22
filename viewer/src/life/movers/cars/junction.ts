// The rules where ways meet, for drive.ts: a car holds at its line for a red (or an amber it can stop for), at a stop sign till it
// has stood a moment and the way is clear (an all-way stop: first come, first gone), at a yield sign or a minor road's end till
// no car with the right of way comes within its driver's gap; on green a left turn waits in the junction for the oncoming and
// clears out on red, on red a right turn goes after a stop when the cross traffic allows, and no car drives into a junction it
// cannot get out of. Pure (no three.js).
import { AMBER, CYCLE, GREEN } from "../../light/junctions.ts";
import type { Car } from "./drive.ts";
import { HARD, type Driver } from "./driver.ts";
import { ends, type Graph, type Stop } from "./graph.ts";
import { side } from "./route.ts";

const NOSE = 0.25; // m over a stop line a vehicle's front may be
/** m vehicle c's middle is back from line st as it waits there: its front at the line (in a box, as far as that has room for it). */
export const waits = (c: Car, st: Stop) => Math.min(c.len / 2 - NOSE, st.kind === "box" ? st.s : Infinity);
export const STAND = 0.3; // m/s a car counts as standing under
const HALTED = 1.5; // m: a car standing this near where it waits at its line has stopped there
const SEEN = 100; // m up a road a driver looks for cars coming
const BOX = 6; // m past a node a car must get to be out of the junction, where its line does not say (a road's width)
const WAITS = 30; // m short of the node an oncoming left is waited for from
const LEFT_AT = 4; // m short of the node a car turning left on green waits in the junction
const R = 10, W = 2; // m: the ring round a node its ways in and out are drawn to, and their lanes off the road's line
// waited at its line this long (s), a driver takes a gap of EAGER of the one it would at first (gap acceptance falls with waiting)
const TIRE = 30, EAGER = 0.5;

/** 0 green, 1 amber, 2 red for traffic on a junction with clock offset off at t s; ns: on the north-south heads (signals.ts vert). */
export function light(t: number, off: number, ns: boolean) {
  const u = (((t + off + (ns ? 0 : CYCLE / 2)) % CYCLE) + CYCLE) % CYCLE;
  return u < GREEN ? 0 : u < GREEN + AMBER ? 1 : 2;
}

/** This frame as drive.ts sees it: the graph, the signal junctions, the clock, and the cars on an edge (into out, by s). */
export interface Ctx { g: Graph; js: number[][]; t: number; on: (e: number, out: Car[]) => Car[] }

// per graph, worked out once: the edges into each node; per edge where it meets the ring round its end (in) and start (out) node
const intos = new WeakMap<Graph, number[][]>(), rims = new WeakMap<Graph, Float64Array>();
function into(g: Graph) {
  let a = intos.get(g);
  if (!a) intos.set(g, (a = [])), g.edges.forEach((e, i) => (a![e.to] ??= []).push(i));
  return a;
}
function rim(g: Graph, e: number, out: number) {
  let a = rims.get(g);
  if (!a) rims.set(g, (a = new Float64Array(2 * g.edges.length).fill(NaN)));
  if (isNaN(a[2 * e + out])) {
    const d = ends(g.edges[e].p), ux = d[2 - 2 * out], uz = d[3 - 2 * out], s = out ? R : -R;
    // right of travel (dx, dz) with x east and z south is (-dz, dx)
    a[2 * e + out] = Math.atan2(s * uz + W * ux, s * ux - W * uz);
  }
  return a[2 * e + out];
}
const TAU = 2 * Math.PI, arc = (a: number, b: number) => (((b - a) % TAU) + TAU) % TAU;
/** Whether the way through a node from edge e onto x meets the one from f onto y (-1: not known): both onto one road, or their
 *  chords across the node cross. */
export function meet(g: Graph, e: number, x: number, f: number, y: number) {
  if (x < 0 || y < 0 || x === y) return true;
  const a = rim(g, e, 0), span = arc(a, rim(g, x, 1));
  return arc(a, rim(g, f, 0)) < span !== arc(a, rim(g, y, 1)) < span;
}

/** An edge's say at its end node: 0 the right of way (no line, or a signal's), 1 a yield sign or minor road, 2 a stop sign. */
const level = (g: Graph, f: number) => {
  const k = g.edges[f].stops.at(-1)?.kind;
  return k === "stop" ? 2 : k === "yield" || k === "minor" ? 1 : 0;
};
/** Whether car b is giving way at a sign or minor road's line ahead of it, not yet gone: a car with the right of way drives on by. */
export const yielding = (g: Graph, b: Car) => b.go !== b.e && g.edges[b.e].stops.some((st) => st.kind !== "light" && st.kind !== "keep" && st.s > b.s);

/** Whether a car on the roads back from edge f, whose start is len m short of where it matters, comes there within gap s. */
function upstream(cx: Ctx, f: number, len: number, gap: number, depth = 0): boolean {
  const { g, on } = cx;
  if (len >= SEEN || depth > 3) return false;
  for (const p of into(g)[g.edges[f].from] ?? []) {
    const L = g.edges[p].p.len;
    for (const b of on(p, here)) {
      const db = L - b.s + len;
      if (b.e === p && b.n === f && db < SEEN && b.v > STAND && db < b.v * gap) return true;
    }
    if (p !== g.edges[f].rev && g.edges[p].next.includes(f) && upstream(cx, p, len + L, gap, depth + 1)) return true;
  }
  return false;
}

// the cars on an edge, reused for every look (each is done with it before the next)
const here: Car[] = [];
/** Whether car c on edge e bound for x (-1: not known) may go into e's end node: no car with the right of way (on a road with no
 *  line or a lesser one) comes within gap s, none is going through already, and at an all-way stop none stopped first. */
function clear(cx: Ctx, c: Car, gap: number, e: number, x: number, me = level(cx.g, e)): boolean {
  const { g, on } = cx, E = g.edges;
  for (const f of into(g)[E[e].to]) {
    if (f === e) continue;
    const lf = level(g, f), len = E[f].p.len, first = me === 2 && lf === 2;
    for (const b of on(f, here)) {
      const db = len - b.s;
      if (b.e !== f || db > SEEN || !meet(g, e, x, f, b.n)) continue;
      if (b.go === f || (first ? b.halt >= 0 && (c.halt < 0 || b.halt < c.halt) : lf < me && b.v > STAND && db < b.v * gap)) return false;
    }
    if (lf < me && upstream(cx, f, len, gap)) return false;
  }
  // on through a junction of several nodes (a divided road): the far side's traffic too
  return x < 0 || !E[x].inner || clear(cx, c, gap, x, -1, me);
}
/** Whether a car on a way into signal junction j (not e) heading along (hx, hz) comes within gap s: going on a green or amber,
 *  or past its line already; one turning left only if lefts (an oncoming left does not cross one's own). */
function coming({ g, js, t, on }: Ctx, gap: number, e: number, j: number, hx: number, hz: number, lefts: boolean) {
  for (const f of g.boxes[j] ?? []) {
    const F = g.edges[f], h = ends(F.p);
    if (f === e || h[2] * hx + h[3] * hz < 0.5) continue;
    const st = F.stops.find((s) => s.kind === "light" && s.j === j)!, red = light(t, js[j]?.[2] ?? 0, st.ns) === 2;
    for (const b of on(f, here)) {
      const db = F.p.len - b.s;
      if (b.e !== f || db > SEEN || (red && b.s < st.s - 1) || (!lefts && b.n >= 0 && side(g, f, b.n) === -1)) continue;
      if (db < Math.max(b.v, 2) * gap) return true;
    }
  }
  return false;
}

/** Whether a car comes within gap s through the end node of edge e, inside a signal junction, across the way from there onto x: one
 *  not held at its red. */
function passing({ g, js, t, on }: Ctx, gap: number, e: number, x: number) {
  for (const f of into(g)[g.edges[e].to]) {
    const F = g.edges[f], st = F.stops.find((s) => s.kind === "light");
    if (f === e || F.inner) continue;
    const red = st && light(t, js[st.j]?.[2] ?? 0, st.ns) === 2;
    for (const b of on(f, here)) {
      const db = F.p.len - b.s;
      if (b.e === f && db < Math.max(b.v, 2) * gap && !(red && b.s < st!.s - 1) && b.v > STAND && meet(g, e, x, f, b.n)) return true;
    }
  }
  return false;
}

/** Whether car b, on its way over edge x and then y, turns left inside a signal junction of several nodes. */
const boxLeft = (g: Graph, x: number, y: number) => x >= 0 && y >= 0 && g.edges[x].inner && side(g, x, y) === -1;
/** Whether a left turn from edge e into the box of junction j has to let the oncoming ones go: their ways cross in there. Those in
 *  it first, else each side on every other cycle. */
function facing({ g, js, t, on }: Ctx, e: number, j: number) {
  const h = ends(g.edges[e].p), turnOf = Math.floor((t + (js[j]?.[2] ?? 0)) / CYCLE) % 2;
  for (const f of g.boxes[j] ?? []) {
    const F = g.edges[f], q = ends(F.p);
    if (f === e || q[2] * h[2] + q[3] * h[3] > -0.5) continue;
    for (const x of F.next) if (g.edges[x].inner) for (const b of on(x, here)) if (b.e === x && b.p === f && boxLeft(g, x, b.n)) return true;
    if (+(f < e) === turnOf) for (const b of on(f, here)) if (b.e === f && F.p.len - b.s < WAITS && boxLeft(g, b.n, b.on[0] ?? -1)) return true;
  }
  return false;
}

/** m ahead car c (driver d) stops short of for line st on edge e, k edges down its road and dist m ahead (x: its way on past e, -1
 *  not known; room: m ahead its back can get before stood traffic beyond), or NaN: it goes on. Going on into a junction it gives
 *  way at, it commits (c.go) once it is too near to stop easily, and does not look again. */
export function hold(cx: Ctx, c: Car, d: Driver, e: number, x: number, k: number, st: Stop, dist: number, room: number) {
  const { g, t, js } = cx, len = g.edges[e].p.len, v = c.v, LINE = waits(c, st), at0 = LINE + d.short, reach = at0 + (v * v) / (2 * d.b) + 2;
  if (!k && dist > -1.5 && dist < at0 + HALTED && v < STAND && c.halt < 0) c.halt = t;
  const gap = d.gap * (c.halt < 0 ? 1 : Math.max(EAGER, 1 - ((1 - EAGER) * (t - c.halt)) / TIRE));
  // don't block the box: no room past its far side, and the car can stop easily for it
  const box = Math.max(BOX, len - st.s) + (x >= 0 && g.edges[x].inner ? g.edges[x].p.len : 0);
  const full = k < 2 && dist > LINE - HALTED && room < dist - st.s + len + box && v * v < 2 * d.b * (dist - LINE + HALTED);
  // where it is only to keep a side street's mouth clear, it holds for nothing else
  if (st.kind === "keep") return full ? dist : NaN;
  if (st.kind === "box") {
    if (c.go === e || dist < -1.5) return NaN;
    if (passing(cx, gap, e, x)) return dist;
    if (!k && dist < reach) c.go = e;
    return NaN;
  }
  if (st.kind !== "light") {
    if (c.go === e || dist < -1.5) return NaN;
    if (full || (st.kind === "stop" && (c.halt < 0 || t - c.halt < d.pause)) || !clear(cx, c, gap, e, x)) return dist;
    if (!k && dist < reach) c.go = e;
    return NaN;
  }
  const l = light(t, js[st.j]?.[2] ?? 0, st.ns), turn = x < 0 ? 0 : side(g, e, x), h = ends(g.edges[e].p), hx = h[2], hz = h[3];
  if (dist > -1.5) {
    // through an amber if stopping needs harder braking than this driver will, through a red only if it cannot stop at all
    const stop = l > 0 && !(v > 0.5 && (v * v) / (2 * Math.max(0.1, dist - LINE)) > (l === 1 ? d.amber : HARD));
    // right on red: from a stop at the line, once no cross traffic comes from the left (it heads to the car's right)
    if (stop && l === 2 && turn === 1 && !k) {
      if (c.go === e) return NaN;
      if (c.halt < 0 || t - c.halt < d.pause || coming(cx, gap, e, st.j, -hz, hx, true)) return dist;
      return (c.go = e), NaN;
    }
    if (stop || (!l && full) || (!k && dist > -0.5 && boxLeft(g, x, c.on[0] ?? -1) && facing(cx, e, st.j))) return dist;
  }
  // a left on green: on into the junction, to wait there for a gap in the oncoming; on red they stop, and it clears out
  // shortcut: only where the edge ends in the junction; a box of several nodes (a divided road) turns left without waiting
  if (turn !== -1 || k || c.go === e || len - st.s > 2 * R + LINE) return NaN;
  const at = dist - st.s + Math.max(st.s, len - LEFT_AT);
  if (at < -1.5) return NaN;
  if (coming(cx, gap, e, st.j, -hx, -hz, false)) return at;
  if (at < reach) c.go = e;
  return NaN;
}
