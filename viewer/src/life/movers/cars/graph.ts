// The driven roads as a graph for traffic (drive.ts): the OSM ways split at every point two of them share, an edge per way of
// travel (a oneway road gets one), where each edge goes on to, and the lines cars stop at: before the signal junctions, at the stop
// and yield signs the map draws, and where a minor road meets a major one. Pure (no three.js).
import { carLane, type Road } from "../lines.ts";
import { nearestArc, path, sample, type Path } from "../path.ts";

/** m/s by highway class, and how many cars a metre of it gets against a residential street. A link takes its road's. */
export const SPEED: Record<string, number> = { trunk: 19, primary: 16, secondary: 14, tertiary: 12, residential: 8, unclassified: 8 };
export const BUSY: Record<string, number> = { trunk: 4, primary: 3, secondary: 3, tertiary: 1.5, residential: 0.4, unclassified: 0.3 };
export const base = (hw: string) => hw.replace("_link", "");
/** A road's right of way against another's: its class's, a link's a touch under its road's. */
export const prio = (hw: string) => SPEED[base(hw)] - (hw.endsWith("_link") ? 1 : 0);
/** A dead end this far (m) from the world origin is where the map's roads were cut (lines.ts ROADS_R): cars leave and come in there.
 *  shortcut: nearer dead ends (cul-de-sacs, a road going on as a class we do not drive) are turned round at */
const EDGE_R = 1000;
/** Stop lines sit where a road comes this near (m) a junction's centre: its pole spread, kept to a sane range. */
const STOP_MIN = 9, STOP_MAX = 22;
// m: a sign this near a road (it stands by the kerb, or stepped back off a crossing) is that road's; its line is this far at least
// and at most short of the junction; a minor road's give-way line this far short of the node
const SIGN_R = 15, SIGN_MIN = 4, SIGN_MAX = 20, MINOR_AT = 7;
const INNER = 25; // m: an edge shorter than this between two junctions lies inside one (a divided road's crossing)

/** A line s m along an edge a car may stop at, by kind: a signal junction j's (ns: its traffic runs on the north-south clock,
 *  light/signals.ts), a stop or a yield sign's, or a minor road's give-way to the major one (those three at the edge's end node). */
export interface Stop { s: number; j: number; ns: boolean; kind: "light" | "stop" | "yield" | "minor" }
/** osm.bin's stop and yield signs as the map draws them (map/ground/roads.ts roadSign): x, z, turn each. */
export interface Signs { stop: number[]; yield: number[] }
/** One way of travel between two nodes: the line drawn the way cars drive it, its class, the lane offsets (m right of the line)
 *  cars keep to, its end nodes, the reverse edge (-1 on a oneway), the edges it goes on to, its stop lines, and whether it lies
 *  inside a junction (INNER: no line on it, and a car on it clears the junction first). */
export interface Edge { p: Path; hw: string; lanes: number[]; from: number; to: number; rev: number; next: number[]; stops: Stop[]; inner: boolean }
/** Where trips end (route.ts): the points s m along edges a car stops at (a lot: both ways of its road, side: 1 the lot is on its
 *  right, -1 its left; a map-edge exit: its end),
 *  how often it is picked against its kind, whether it is a parking lot, and per edge the time (s) from its start to here. */
export interface Dest { at: { e: number; s: number; side?: number }[]; w: number; lot: boolean; cost: Float32Array }
/** edges; entries: the edges that come in from the map's edge, where cars join the traffic; cut: edges no car may drive;
 *  dests: where trips end (route.ts plan); trips: the shares of trips that start and that end at a lot (the rest at the map's edge);
 *  boxes: per signal junction the edges with a line before it. */
export interface Graph { edges: Edge[]; entries: number[]; cut: Set<number>; dests: Dest[]; trips: number[]; boxes: number[][] }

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
  const add = (pts: number[], hw: string, lanes: number[], from: number, to: number) =>
    edges.push({ p: path(pts), hw, lanes, from, to, rev: -1, next: [], stops: [], inner: false }) - 1;
  for (const r of roads) {
    // a oneway wide enough for two lanes uses both; a two-way road keeps right
    const lanes = r.oneway ? (r.w >= 8 ? [1.8, -1.8] : [0]) : [carLane(r.hw, r.w, r.bus)];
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
  const meets = (n: number) => new Set([...into[n], ...out[n]].map((k) => Math.min(k, edges[k].rev < 0 ? k : edges[k].rev))).size;
  for (const e of edges) e.inner = e.p.len < INNER && meets(e.from) >= 3 && meets(e.to) >= 3;
  const rim = (n: number) => Math.hypot(at[n][0], at[n][1]) > EDGE_R;
  // a oneway into nothing in town (it goes on as a class we do not drive) is a trap: never turned onto, nor driven at the start
  const cut = new Set<number>(), ahead = (i: number) => out[edges[i].to].filter((k) => k !== edges[i].rev && !cut.has(k));
  for (let more = true; more; )
    more = edges.some((e, i) => !cut.has(i) && e.rev < 0 && !rim(e.to) && !ahead(i).length && cut.add(i));
  edges.forEach((e, i) => {
    e.next = ahead(i);
    // a dead end in town: turn round; at the map's edge: leave
    if (!e.next.length && e.rev >= 0 && !rim(e.to)) e.next = [e.rev];
  });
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
/** m: a bend's turn is read over this either side of a point (as a car's pose rounds it off, drive.ts W), every STEP along a line;
 *  over R it counts as straight. */
const BEND_W = 10, BEND_STEP = 5, BEND_R = 250;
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
/** The radius (m) of the turn from edge a onto b, rounded off over BEND_W either side of the node (Infinity: straight on). */
const turns = new WeakMap<Graph, Map<number, number>>();
export function turnR(g: Graph, a: number, b: number) {
  let m = turns.get(g), r = m?.get(a * g.edges.length + b);
  if (r !== undefined) return r;
  const o = ends(g.edges[a].p), i = ends(g.edges[b].p);
  r = (2 * BEND_W) / Math.acos(Math.max(-1, Math.min(1, o[2] * i[0] + o[3] * i[1])));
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
    (into[e.to] ??= []).push(i), (out[e.from] ??= []).push(i);
    js.forEach(([x, z, , r], j) => {
      const R = Math.max(STOP_MIN, Math.min(STOP_MAX, r)), d = (s: number) => (sample(e.p, s, o), Math.hypot(o[0] - x, o[1] - z));
      if (nearestArc(e.p, x, z).d > R || d(0) <= R) return;
      for (let s = 1; s <= e.p.len; s++)
        if (d(s) <= R) return void (e.stops.push({ s: s - 1, j, ns: Math.abs(o[3]) >= Math.abs(o[2]), kind: "light" }), g.boxes[j].push(i));
    });
    e.stops.sort((a, b) => a.s - b.s);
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
  edges.forEach((e, i) => {
    const ins = into[e.to], outs = out[e.to] ?? [], [x, z] = e.p.pts.slice(-2);
    const roads = new Set([...ins, ...outs].map((k) => Math.min(k, edges[k].rev < 0 ? k : edges[k].rev)));
    if (e.inner || e.stops.length || outs.length < 2 || roads.size < 3 || js.some(([jx, jz, , r]) => Math.hypot(jx - x, jz - z) <= Math.max(STOP_MIN, Math.min(STOP_MAX, r))))
      return;
    if (ins.some((k) => prio(edges[k].hw) > prio(e.hw))) e.stops.push({ s: Math.max(e.p.len / 2, e.p.len - MINOR_AT), j: -1, ns: false, kind: "minor" });
  });
}
