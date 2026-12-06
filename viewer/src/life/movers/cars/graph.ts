// The driven roads as a graph for traffic (drive.ts): the OSM ways split at every point two of them share, an edge per way of
// travel (a oneway road gets one), where each edge goes on to, and stop lines before the signal junctions. Pure (no three.js).
import { carLane, type Road } from "../lines.ts";
import { nearestArc, path, sample, type Path } from "../path.ts";

/** m/s by highway class, and how many cars a metre of it gets against a residential street. A link takes its road's. */
export const SPEED: Record<string, number> = { trunk: 19, primary: 16, secondary: 14, tertiary: 12, residential: 8, unclassified: 8 };
export const BUSY: Record<string, number> = { trunk: 4, primary: 3, secondary: 3, tertiary: 1.5, residential: 0.4, unclassified: 0.3 };
export const base = (hw: string) => hw.replace("_link", "");
/** A dead end this far (m) from the world origin is where the map's roads were cut (lines.ts ROADS_R): cars leave and come in there.
 *  shortcut: nearer dead ends (cul-de-sacs, a road going on as a class we do not drive) are turned round at */
const EDGE_R = 1000;
/** Stop lines sit where a road comes this near (m) a junction's centre: its pole spread, kept to a sane range. */
const STOP_MIN = 9, STOP_MAX = 22;

/** A stop line s m along an edge before signal junction j; ns: traffic there runs on the north-south clock (light/signals.ts). */
export interface Stop { s: number; j: number; ns: boolean }
/** One way of travel between two nodes: the line drawn the way cars drive it, its class, the lane offsets (m right of the line)
 *  cars keep to, its end nodes, the reverse edge (-1 on a oneway), the edges it goes on to and its stop lines. */
export interface Edge { p: Path; hw: string; lanes: number[]; from: number; to: number; rev: number; next: number[]; stops: Stop[] }
/** Where trips end (route.ts): the points s m along edges a car stops at (a lot: both ways of its road; a map-edge exit: its end),
 *  how often it is picked against its kind, whether it is a parking lot, and per edge the time (s) from its start to here. */
export interface Dest { at: { e: number; s: number }[]; w: number; lot: boolean; cost: Float32Array }
/** edges; entries: the edges that come in from the map's edge, where cars join the traffic; cut: edges no car may drive;
 *  dests: where trips end (route.ts plan); trips: the shares of trips that start and that end at a lot (the rest at the map's edge). */
export interface Graph { edges: Edge[]; entries: number[]; cut: Set<number>; dests: Dest[]; trips: number[] }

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
    edges.push({ p: path(pts), hw, lanes, from, to, rev: -1, next: [], stops: [] }) - 1;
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
  return { edges, entries, cut, dests: [], trips: [0.25, 0.25] };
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

/** Stop lines on every edge for signal junctions js ([x, z, clock offset, radius] each): where the edge first comes within the
 *  junction's stop radius from outside it. An edge that starts inside (crossing or leaving the junction) gets none. */
export function stopLines({ edges }: Graph, js: number[][]) {
  for (const e of edges) {
    e.stops = [];
    js.forEach(([x, z, , r], j) => {
      const R = Math.max(STOP_MIN, Math.min(STOP_MAX, r)), d = (s: number) => (sample(e.p, s, o), Math.hypot(o[0] - x, o[1] - z));
      if (nearestArc(e.p, x, z).d > R || d(0) <= R) return;
      for (let s = 1; s <= e.p.len; s++)
        if (d(s) <= R) return void e.stops.push({ s: s - 1, j, ns: Math.abs(o[3]) >= Math.abs(o[2]) });
    });
    e.stops.sort((a, b) => a.s - b.s);
  }
}
