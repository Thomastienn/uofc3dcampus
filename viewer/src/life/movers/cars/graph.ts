// The driven roads as a graph for traffic (drive.ts): the OSM ways split at every point two of them share, an edge per way of
// travel (a oneway road gets one), where each edge goes on to, and the lines cars stop at: before the signal junctions, at the stop
// and yield signs the map draws, and where a minor road meets a major one. Pure (no three.js).
import { GUTTER, LANE } from "../../../map/ground/osmGround.ts";
import type { Road } from "../lines.ts";
import { nearestArc, path, sample, type Path } from "../path.ts";

/** m/s by highway class (service: the ways into the car parks, drives.ts; busway: buses only, ../busway.ts; loop: round a dead end's end), and how many cars a metre of it gets against a residential street. A link takes its road's. */
export const SPEED: Record<string, number> = { trunk: 19, primary: 16, secondary: 14, tertiary: 12, residential: 8, unclassified: 8, service: 5, busway: 7, loop: 3 };
export const BUSY: Record<string, number> = { trunk: 4, primary: 3, secondary: 3, tertiary: 1.5, residential: 0.4, unclassified: 0.3, service: 0, busway: 0, loop: 0 };
export const base = (hw: string) => hw.replace("_link", "");
/** A road's right of way against another's: its class's, a link's a touch under its road's. */
export const prio = (hw: string) => SPEED[base(hw)] - (hw.endsWith("_link") ? 1 : 0);
/** A dead end this far (m) from the world origin is where the map's roads were cut (lines.ts ROADS_R): cars leave and come in there.
 *  shortcut: nearer dead ends (cul-de-sacs, a road going on as a class we do not drive) are turned round at, on a loop */
const EDGE_R = 1000;
/** m: the loop a car turns round on at a dead end: its radius, and how far past the end its middle lies. */
const LOOP_R = 5, LOOP_AT = 3;
/** Stop lines sit where a road comes this near (m) a junction's centre: its pole spread, kept to a sane range. */
const STOP_MIN = 9, STOP_MAX = 22, SPILL = 12; // SPILL: how far past its poles a junction's inner ways reach
// m: a sign this near a road (it stands by the kerb, or stepped back off a crossing) is that road's; its line is this far at least
// and at most short of the junction; a minor road's give-way line this far short of the node, and the wait inside a junction
const SIGN_R = 15, SIGN_MIN = 4, SIGN_MAX = 20, MINOR_AT = 7, BOX_AT = 5, EDGE_AT = 9;
// m: an edge shorter than INNER between two junctions lies inside one (a divided road's crossing), and one up to WIDE at a signal
const INNER = 25, WIDE = 48;

/** A line s m along an edge a car may stop at, by kind: a signal junction j's (ns: its traffic runs on the north-south clock,
 *  light/signals.ts), a stop or a yield sign's, or a minor road's give-way to the major one (those three at the edge's end node);
 *  box: inside a signal junction of several nodes (a divided road's), before the next carriageway, for a left turn to wait at;
 *  keep: a major road's before a side street, held at only to keep its mouth clear when traffic stands beyond. */
export interface Stop { s: number; j: number; ns: boolean; kind: "light" | "stop" | "yield" | "minor" | "box" | "keep" }
/** scenery.bin's stop and yield signs as the map draws them (map/ground/roads.ts roadSign): x, z, turn each. */
export interface Signs { stop: number[]; yield: number[] }
/** One way of travel between two nodes: the line drawn the way cars drive it and the running sum of its points (steer.ts), its class,
 *  the lane offsets (m right of the line, the kerb lane first), its end nodes, the reverse edge (-1 on a oneway), the edges it goes on to and the one of them straight on (-1: none), its stop lines, and whether it lies
 *  inside a junction (no line on it but a box's, and a car on it clears the junction first); near: whether it runs between two junctions. */
export interface Edge { p: Path; sum: number[]; hw: string; lanes: number[]; from: number; to: number; rev: number; next: number[]; on: number; stops: Stop[]; inner: boolean; near: boolean }
/** Where trips end (route.ts): the points s m along edges a car stops at (a lot: both ways of its road, side: 1 the lot is on its
 *  right, -1 its left; a map-edge exit: its end),
 *  how often it is picked against its kind, whether it is a parking lot, and per edge the time (s) from its start to here. */
export interface Dest { at: { e: number; s: number; side?: number }[]; w: number; lot: boolean; cost: Float32Array }
/** edges; entries: the edges that come in from the map's edge, where cars join the traffic; cut: edges no car may drive;
 *  dests: where trips end (route.ts plan); trips: the shares of trips that start and that end at a lot (the rest at the map's edge);
 *  boxes: per signal junction the edges with a line before it. */
export interface Graph { edges: Edge[]; entries: number[]; cut: Set<number>; dests: Dest[]; trips: number[]; boxes: number[][] }

/** The lanes of one way of a road, m right of its line, the kerb lane first: a width is its lanes' (osmGround.ts lineWidth). */
export function laneOffsets(r: Pick<Road, "w" | "oneway">) {
  const n = Math.max(1, Math.floor(((r.w - GUTTER) / LANE) * (r.oneway ? 1 : 0.5) + 0.01));
  if (r.oneway) return Array.from({ length: n }, (_, i) => ((n - 1) / 2 - i) * LANE);
  return n < 2 ? [Math.max(1.2, Math.min(2.1, r.w / 4))] : Array.from({ length: n }, (_, i) => (n - i - 0.5) * LANE);
}

const back = (pts: number[]) => pts.flatMap((_, i) => (i % 2 ? [] : [pts[pts.length - 2 - i], pts[pts.length - 1 - i]]));

export function roadGraph(roads: Road[]): Graph {
  const key = (pts: number[], i: number) => `${pts[i]},${pts[i + 1]}`, ways = new Map<string, number>();
  for (const r of roads) for (const k of new Set(r.pts.flatMap((_, i) => (i % 2 ? [] : [key(r.pts, i)])))) ways.set(k, (ways.get(k) ?? 0) + 1);
  const ids = new Map<string, number>(), at: number[][] = [], edges: Edge[] = [];
  const node = (pts: number[], i: number) => {
    const k = key(pts, i);
    if (!ids.has(k)) ids.set(k, at.push([pts[i], pts[i + 1]]) - 1);
    return ids.get(k)!;
  };
  const add = (pts: number[], hw: string, lanes: number[], from: number, to: number) => {
    const p = path(pts), sum = [0, 0];
    for (let i = 2; i < pts.length; i++) sum.push(sum[i - 2] + ((p.cum[i >> 1] - p.cum[(i >> 1) - 1]) * (pts[i] + pts[i - 2])) / 2);
    return edges.push({ p, sum, hw, lanes, from, to, rev: -1, next: [], on: -1, stops: [], inner: false, near: false }) - 1;
  };
  for (const r of roads) {
    const lanes = laneOffsets(r);
    for (let i = 2, start = 0; i < r.pts.length; i += 2) {
      if (i < r.pts.length - 2 && ways.get(key(r.pts, i))! < 2) continue;
      const pts = r.pts.slice(start, i + 2), a = node(r.pts, start), b = node(r.pts, i), f = add(pts, r.hw, lanes, a, b);
      start = i;
      if (r.oneway) continue;
      const g = add(back(pts), r.hw, lanes, b, a);
      (edges[f].rev = g), (edges[g].rev = f);
    }
  }
  const out = at.map(() => [] as number[]), into = at.map(() => [] as number[]);
  edges.forEach((e, i) => (out[e.from].push(i), into[e.to].push(i)));
  // (a way into a car park makes no junction)
  const meets = (n: number) => new Set([...into[n], ...out[n]].filter((k) => edges[k].hw !== "service" && edges[k].hw !== "busway").map((k) => Math.min(k, edges[k].rev < 0 ? k : edges[k].rev))).size;
  for (const e of edges) (e.near = e.p.len < WIDE && meets(e.from) >= 3 && meets(e.to) >= 3), (e.inner = e.near && e.p.len < INNER);
  const rim = (n: number) => Math.hypot(at[n][0], at[n][1]) > EDGE_R;
  // a oneway into nothing in town (it goes on as a class we do not drive) is a trap, and a busway not for cars: never turned onto, nor driven at the start
  const cut = new Set<number>(edges.flatMap((e, i) => (e.hw === "busway" ? [i] : []))), ahead = (i: number) => out[edges[i].to].filter((k) => k !== edges[i].rev && !cut.has(k));
  for (let more = true; more; )
    more = edges.some((e, i) => !cut.has(i) && e.rev < 0 && !rim(e.to) && !ahead(i).length && cut.add(i));
  edges.forEach((e, i) => {
    e.next = ahead(i);
  });
  // a dead end in town: turn round, on a loop to the left; at the map's edge: leave
  for (const e of [...edges]) if (!e.next.length && e.rev >= 0 && !rim(e.to)) {
    const [x, z] = at[e.to], [, , dx, dz] = sample(e.p, e.p.len, o), pts = [x, z];
    // from behind on the right (-dz, dx), round the far side, to behind on the left
    for (let a = 130; a >= -130; a -= 20) {
      const u = LOOP_AT + LOOP_R * Math.cos((a * Math.PI) / 180), v = LOOP_R * Math.sin((a * Math.PI) / 180);
      pts.push(x + dx * u - dz * v, z + dz * u + dx * v);
    }
    const l = add([...pts, x, z], "loop", [0], e.to, e.to);
    (edges[l].next = [e.rev]), (e.next = [l]);
  }
  for (const e of edges) e.on = e.next.length === 1 ? e.next[0] : e.next.find((k) => edges[k].hw !== "service" && ends(e.p)[2] * ends(edges[k].p)[0] + ends(e.p)[3] * ends(edges[k].p)[1] > 0.95) ?? -1;
  const entries = edges.flatMap((e, i) => (rim(e.from) && !cut.has(i) && into[e.from].every((k) => k === e.rev) ? [i] : []));
  return { edges, entries, cut, dests: [], trips: [0.25, 0.25], boxes: [] };
}

const o = [0, 0, 0, 0], q = [0, 0, 0, 0];
// worked out once, not per car per frame: a line's direction at its two ends ([dx, dz] in, then out)
const dirs = new WeakMap<Path, number[]>();
export function ends(p: Path) {
  let d = dirs.get(p);
  if (!d) dirs.set(p, (d = [...sample(p, 0, o).slice(2), ...sample(p, p.len, o).slice(2)]));
  return d;
}
/** m: a bend's turn is read over this either side of a point (as a car's line rounds it off, steer.ts), every STEP along a line;
 *  over R it counts as straight. */
const BEND_W = 9, BEND_STEP = 5, BEND_R = 250;
/** The tightest radius (m) of a turn of th rad averaged over w either side of its corner. */
const tightest = (th: number, w: number) => (w * Math.cos(Math.min(th, 2.6) / 2) ** 2) / Math.sin(Math.min(th, 2.6) / 2);
const bent = new WeakMap<Path, number[]>();
/** The bends along p, worked out once: [s, r] pairs ascending in s, r the radius (m) of the turn over BEND_W either side of s. */
export function bends(p: Path) {
  let b = bent.get(p);
  if (b) return b;
  bent.set(p, (b = []));
  for (let s = 0; s <= p.len; s += BEND_STEP) {
    const s0 = Math.max(0, s - BEND_W), s1 = Math.min(p.len, s + BEND_W);
    sample(p, s0, o), sample(p, s1, q);
    const th = Math.acos(Math.max(-1, Math.min(1, o[2] * q[2] + o[3] * q[3])));
    if (th * BEND_R > s1 - s0) b.push(s, (s1 - s0) / th);
  }
  return b;
}
/** The radius (m) of the turn from edge a onto b, rounded off over w either side of the node (Infinity: straight on). */
const turns = new WeakMap<Graph, Map<number, number>>();
export function turnR(g: Graph, a: number, b: number, w: number) {
  let m = turns.get(g), r = m?.get(a * g.edges.length + b);
  if (r !== undefined) return r;
  const o = ends(g.edges[a].p), i = ends(g.edges[b].p);
  r = tightest(Math.acos(Math.max(-1, Math.min(1, o[2] * i[0] + o[3] * i[1]))), w);
  if (!m) turns.set(g, (m = new Map()));
  return m.set(a * g.edges.length + b, r), r;
}
/** The edge a car on edge e turns onto: weighted to busier roads and to going straight on; -1 to leave the map. r in [0, 1). */
export function pickNext({ edges }: Graph, e: number, r: number) {
  const E = edges[e];
  if (E.next.length < 2) return E.next[0] ?? -1;
  sample(E.p, E.p.len, o);
  const w = E.next.map((k) => (sample(edges[k].p, 0, q), BUSY[base(edges[k].hw)] * (1.2 + o[2] * q[2] + o[3] * q[3])));
  let x = r * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return E.next[i];
  return E.next[E.next.length - 1];
}

/** The lines on every edge: for signal junctions js ([x, z, clock offset, radius] each) where the edge first comes within the
 *  junction's stop radius from outside it (an edge that starts inside, crossing or leaving the junction, gets none); for each sign
 *  on the edge it faces, where it stands; and where a lesser road comes into a junction of three or more roads with no sign or
 *  signal (not where two roads merge into one: drive.ts zips those). */
export function stopLines(g: Graph, js: number[][], signs: Signs = { stop: [], yield: [] }) {
  const { edges } = g, into: number[][] = [], out: number[][] = [];
  g.boxes = js.map(() => []);
  edges.forEach((e, i) => {
    e.stops = [];
    const within = ([x, z, , r]: number[]) => [0, e.p.pts.length - 2].every((k) => Math.hypot(e.p.pts[k] - x, e.p.pts[k + 1] - z) < Math.max(STOP_MIN, r) + SPILL);
    e.inner = e.near && (e.p.len < INNER || js.some(within));
    (into[e.to] ??= []).push(i), (out[e.from] ??= []).push(i);
    if (!e.inner) js.forEach(([x, z, , r], j) => {
      const R = Math.max(STOP_MIN, Math.min(STOP_MAX, r)), d = (s: number) => (sample(e.p, s, o), Math.hypot(o[0] - x, o[1] - z));
      if (nearestArc(e.p, x, z).d > R || d(0) <= R) return;
      for (let s = 1; s <= e.p.len; s++)
        if (d(s) <= R) return void (e.stops.push({ s: s - 1, j, ns: Math.abs(o[3]) >= Math.abs(o[2]), kind: "light" }), g.boxes[j].push(i));
    });
    e.stops.sort((a, b) => a.s - b.s);
  });
  const reaches = (e: Edge) => js.findIndex(([x, z, , r]) => Math.hypot(e.p.pts.at(-2)! - x, e.p.pts.at(-1)! - z) < Math.max(STOP_MIN, r) + SPILL);
  edges.forEach((e, i) => {
    // a way into the edge of a wide junction, short of its middle
    const j = !e.inner && !e.stops.length && out[e.to]?.some((k) => edges[k].inner) ? reaches(e) : -1;
    if (j < 0) return;
    const [, , dx, dz] = sample(e.p, e.p.len, o);
    e.stops.push({ s: Math.max(e.p.len / 2, e.p.len - EDGE_AT), j, ns: Math.abs(dz) >= Math.abs(dx), kind: "light" }), g.boxes[j].push(i);
  });
  edges.forEach((e) => {
    const j = e.inner && !e.stops.length ? reaches(e) : -1;
    if (j >= 0) e.stops.push({ s: Math.max(e.p.len / 2, e.p.len - BOX_AT), j, ns: false, kind: "box" });
  });
  for (const kind of ["stop", "yield"] as const) for (let i = 0, a = signs[kind]; i < a.length; i += 3) {
    // the sign faces the traffic it is for: that runs along -(sin, cos) of its turn
    const tx = -Math.sin(a[i + 2]), tz = -Math.cos(a[i + 2]);
    let best = -1, at = 0, near = SIGN_R;
    edges.forEach((e, k) => {
      const n = nearestArc(e.p, a[i], a[i + 1]);
      // a sign just past an edge's start stands at the end of the one before it, which takes it
      if (n.d >= near || n.s < 3 || e.inner || e.stops.length || (sample(e.p, n.s, o), o[2] * tx + o[3] * tz < 0.7)) return;
      (best = k), (at = n.s), (near = n.d);
    });
    const len = edges[best]?.p.len;
    if (best >= 0) edges[best].stops.push({ s: Math.max(0, Math.min(len - SIGN_MIN, Math.max(len - SIGN_MAX, at))), j: -1, ns: false, kind });
  }
  edges.forEach((e) => {
    const ins = into[e.to], outs = out[e.to] ?? [], [x, z] = e.p.pts.slice(-2);
    const roads = new Set([...ins, ...outs].map((k) => Math.min(k, edges[k].rev < 0 ? k : edges[k].rev)));
    if (e.inner || e.stops.length || outs.length < 2 || roads.size < 3 || js.some(([jx, jz, , r]) => Math.hypot(jx - x, jz - z) <= Math.max(STOP_MIN, Math.min(STOP_MAX, r))))
      return;
    if (ins.some((k) => prio(edges[k].hw) > prio(e.hw))) e.stops.push({ s: Math.max(e.p.len / 2, e.p.len - MINOR_AT), j: -1, ns: false, kind: "minor" });
  });
  // a major road's traffic keeps the mouth of a side street that waits for it clear
  const waits = (k: number) => edges[k].stops.some((s) => s.kind === "minor" || s.kind === "stop");
  edges.forEach((e, i) => {
    if (!e.inner && !e.stops.length && into[e.to].some((k) => k !== i && k !== e.rev && waits(k))) e.stops.push({ s: Math.max(e.p.len / 2, e.p.len - MINOR_AT), j: -1, ns: false, kind: "keep" });
  });
}
