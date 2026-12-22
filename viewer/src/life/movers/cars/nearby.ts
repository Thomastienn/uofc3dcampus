// The cars round a car for drive.ts, found afresh each frame: a grid over the roads for crossing and merging cars near it, and
// every edge's cars in order along it for the one ahead in its lane, however far down the road. Pure (no three.js).
import type { Car } from "./drive.ts";
import type { Graph } from "./graph.ts";
import { laneAt } from "./steer.ts";

export const CELL = 24; // m: a grid cell; a search covers the 3 x 3 cells round a point
/** The search grid over a graph's roads: per cell the first and last car in it (their index, -1: none), each car linking to the next
 *  in its cell, in the order they were put. Flat arrays: finding the cars round a point is most of a frame's work here. */
interface Cells { x0: number; z0: number; w: number; h: number; head: Int32Array; tail: Int32Array }
const grids = new WeakMap<Graph, Cells>();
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
// grid links; per edge e its cars are list[first[e] .. first[e + 1]) by s, car i at list[slot[i]]
let next = new Int32Array(0), first = new Int32Array(0), list = new Int32Array(0), slot = new Int32Array(0), cur = new Int32Array(0);
// one list reused for every search (each caller is done with it before the next): this runs per car per frame
const found: Car[] = [];

/** Files the cars on the roads (posed) for this frame. put(i): files car i (just come on); near(x, z): the cars round a point;
 *  on(e, out): the cars on edge e (as filed) into out, by s;
 *  ahead(i, es, d0s, n, lane): the first car in a lane down the edges es[0..n) (es[0] car i's own, starting d0s m from it), or
 *  partly in it, or in car i's way where it is now (till the road turns, bend m ahead), with its distance (m, centre to centre) in `gap`, or null;
 *  astern(i, lane): the nearest one behind car i in a lane of its edge or of the one it came off, the same way. */
export function nearby(g: Graph, cars: Car[]) {
  const { x0, z0, w, h, head, tail } = cells(g), E = g.edges.length;
  head.fill(-1);
  if (next.length < cars.length) (next = new Int32Array(cars.length)), (list = new Int32Array(cars.length)), (slot = new Int32Array(cars.length));
  if (first.length < E + 1) (first = new Int32Array(E + 1)), (cur = new Int32Array(E + 1));
  const put = (i: number) => {
    const c = cars[i], a = Math.max(0, Math.min(w - 1, Math.floor(c.x / CELL) - x0)), b = Math.max(0, Math.min(h - 1, Math.floor(c.z / CELL) - z0)), k = a * h + b;
    if (head[k] < 0) head[k] = i;
    else next[tail[k]] = i;
    (tail[k] = i), (next[i] = -1);
  };
  // counting sort by edge, then each edge's few cars by s (insertion: they keep their order frame to frame)
  first.fill(0);
  for (let i = 0; i < cars.length; i++) if (cars[i].e >= 0) (put(i), first[cars[i].e + 1]++);
  for (let e = 0; e < E; e++) first[e + 1] += first[e];
  cur.set(first);
  for (let i = 0; i < cars.length; i++) if (cars[i].e >= 0) list[cur[cars[i].e]++] = i;
  for (let e = 0; e < E; e++) for (let j = first[e] + 1; j < first[e + 1]; j++) {
    const k = list[j], s = cars[k].s;
    let m = j - 1;
    for (; m >= first[e] && cars[list[m]].s > s; m--) list[m + 1] = list[m];
    list[m + 1] = k;
  }
  for (let j = 0; j < first[E]; j++) slot[list[j]] = j;
  const near = (x: number, z: number) => {
    found.length = 0;
    const cx = Math.floor(x / CELL) - x0, cz = Math.floor(z / CELL) - z0;
    for (let a = Math.max(0, cx - 1); a <= cx + 1 && a < w; a++) for (let b = Math.max(0, cz - 1); b <= cz + 1 && b < h; b++) for (let k = head[a * h + b]; k >= 0; k = next[k]) found.push(cars[k]);
    return found;
  };
  const on = (e: number, out: Car[]) => {
    out.length = 0;
    for (let j = first[e]; j < first[e + 1]; j++) out.push(cars[list[j]]);
    return out;
  };
  const res = { b: null as Car | null, gap: 0 };
  const inLane = (c: Car, b: Car, lane: number) => {
    const E = g.edges[b.e];
    return Math.min(b.lane, E.lanes.length - 1) === Math.min(lane, E.lanes.length - 1) || Math.abs(b.y - laneAt(E, lane)) < b.half + c.half;
  };
  const ahead = (i: number, es: number[], d0s: number[], n: number, lane: number, bend = Infinity) => {
    const c = cars[i];
    res.b = null;
    for (let k = 0; k < n; k++) for (let j = k ? first[es[k]] : slot[i] + 1; j < first[es[k] + 1]; j++) {
      const b = cars[list[j]];
      if (b === c || b.e < 0 || !(inLane(c, b, lane) || (lane === c.lane && (b.e === c.e || d0s[k] < bend) && Math.abs(b.y - c.y) < b.half + c.half))) continue;
      // where it is now (it may have moved on this frame): down this run of edges, or turned off it
      let at = -1;
      for (let m = 0; m < n; m++) if (es[m] === b.e) (at = d0s[m] + b.s), (m = n);
      if (at < 0 || (at === 0 && b.rank > c.rank)) continue;
      return (res.b = b), (res.gap = at), res;
    }
    return res;
  };
  const astern = (i: number, lane: number) => {
    const c = cars[i];
    res.b = null;
    for (let j = slot[i] - 1; j >= first[c.e]; j--) {
      const b = cars[list[j]];
      if (b.e === c.e && inLane(c, b, lane)) return (res.b = b), (res.gap = c.s - b.s), res;
    }
    if (c.p >= 0) for (let j = first[c.p + 1] - 1; j >= first[c.p]; j--) {
      const b = cars[list[j]];
      if (b.e === c.p && b.n === c.e && inLane(c, b, lane)) return (res.b = b), (res.gap = c.s + g.edges[c.p].p.len - b.s), res;
    }
    return res;
  };
  return { put, near, on, ahead, astern };
}
