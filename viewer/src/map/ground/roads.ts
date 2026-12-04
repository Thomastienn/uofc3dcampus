// Road furniture from data/osm_ground.json crossings, signals and signs (scripts/osm_roads.py): crosswalk paint and stop bars
// for the ground batch, traffic signal, pedestrian signal and sign poles as props. Pure: osmGround.ts bakes it.
// Sizes from Apple Look Around and Esri aerials of campus junctions (models/_props/refpack/REFS.md, "Road furniture").
import type { Point } from "../../../../schema/floorplan";

/** A car road segment: ends, half width (m), one way (traffic runs a -> b). */
export type Lane = [Point, Point, number, boolean];

const BAND = 3, LINE = 0.25, BAR = 0.5, GAP = 0.6, KERB = 0.3; // m: crosswalk width, its side lines, ladder bars and gaps, paint off the kerb
const STOP_BAR = 0.5, MAST_GAP = 1.2, PED_GAP = 1.0, SIGN_GAP = 0.8; // m: stop bar; poles past the road edge
const REACH = 40, JUNCTION = 12, CLEAR = 12; // m: a mast pole stands past the first cross road this close ahead (far side, as in North America)
const RAD = Math.PI / 180;

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const right = ([x, z]: Point): Point => [-z, x]; // x east, z south: a quarter turn clockwise seen from above
/** Unit vector of a bearing (degrees clockwise from north). */
export const heading = (deg: number): Point => [Math.sin(deg * RAD), -Math.cos(deg * RAD)];
const r1 = (v: number) => Math.round(v * 10) / 10, r2 = (v: number) => Math.round(v * 100) / 100;

/** The road under p (within 1.5 m of its centre line): unit direction u and half width h; the one most along t when several meet. */
export function under(p: Point, lanes: Lane[], t?: Point) {
  let best: { u: Point; h: number; one: boolean; score: number } | null = null;
  for (const [a, b, h, one] of lanes) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    const u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = Math.max(0, Math.min(l, dot([p[0] - a[0], p[1] - a[1]], u)));
    const d = Math.hypot(p[0] - a[0] - u[0] * k, p[1] - a[1] - u[1] * k);
    const score = t ? Math.abs(dot(u, t)) - d : -d;
    if (d < 1.5 && (!best || score > best.score)) best = { u, h, one, score };
  }
  return best;
}

/** A point on the road at p (direction u) in band coordinates: s across a walk going d (s > 0 on its right), b across the road
 *  from the centre line (b > 0 right of u). Lines of constant b run along the road, so bars stay parallel to the traffic. */
export function band(p: Point, u: Point, d: Point) {
  const n = right(u), e = right(d), dn = dot(d, n), en = dot(e, n);
  return (s: number, b: number): Point => { const t = (b - s * en) / dn; return [p[0] + s * e[0] + t * d[0], p[1] + s * e[1] + t * d[1]]; };
}
const quad = (at: (s: number, b: number) => Point, s0: number, s1: number, b0: number, b1: number) => [at(s0, b0), at(s1, b0), at(s1, b1), at(s0, b1)];

/** Crosswalk paint across the road at p: lines = two side lines, ladder = side lines and bars between, zebra = bars only.
 *  dir: bearing of the walk, null (or one too oblique to paint) = square to the road. */
export function crosswalk(p: Point, style: string, dir: number | null, lanes: Lane[]): Point[][] {
  const r = under(p, lanes);
  if (!r) return [];
  const n = right(r.u), w = dir === null ? n : heading(dir);
  const d = Math.abs(dot(w, n)) < 0.5 ? n : w, at = band(p, r.u, d), h = r.h - KERB, S = BAND / 2;
  const out = style === "zebra" ? [] : [quad(at, -S, -S + LINE, -h, h), quad(at, S - LINE, S, -h, h)];
  if (style === "lines") return out;
  const s = style === "zebra" ? S : S - LINE, k = Math.floor((2 * h + GAP) / (BAR + GAP));
  for (let i = 0, b = -(k * (BAR + GAP) - GAP) / 2; i < k; i++, b += BAR + GAP) out.push(quad(at, -s, s, b, b + BAR));
  return out;
}

/** Stop bar at a signal's stop line (p, traffic going bearing dir): across the lanes on the right, or the whole road when one way. */
export function stopBar(p: Point, dir: number, lanes: Lane[]): Point[] | null {
  const t = heading(dir), r = under(p, lanes, t);
  if (!r) return null;
  const n = right(r.u), h = r.h - KERB, at = band(p, r.u, n);
  const [b0, b1] = r.one ? [-h, h] : dot(right(t), n) > 0 ? [0.15, h] : [-h, -0.15];
  return quad(at, -STOP_BAR / 2, STOP_BAR / 2, b0, b1);
}

/** Where segment a-b meets the ray from p along t, as a distance along the ray; null if they do not. */
function ray(p: Point, t: Point, [a, b]: Lane): number | null {
  const ex = b[0] - a[0], ez = b[1] - a[1], den = t[0] * ez - t[1] * ex;
  if (Math.abs(den) < 1e-9) return null;
  const k = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, v = ((a[0] - p[0]) * t[1] - (a[1] - p[1]) * t[0]) / den;
  return k >= -0.5 && v >= -1e-6 && v <= 1 + 1e-6 ? k : null;
}

/** True when p is on a road (within its half width plus 0.3 m). */
export function onRoad(p: Point, lanes: Lane[]) {
  return lanes.some(([a, b, h]) => {
    const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, k = l2 ? Math.max(0, Math.min(1, dot([p[0] - a[0], p[1] - a[1]], [b[0] - a[0], b[1] - a[1]]) / l2)) : 0;
    return Math.hypot(p[0] - a[0] - k * (b[0] - a[0]), p[1] - a[1] - k * (b[1] - a[1])) < h + 0.3;
  });
}

/** A pole spot off every road: p, else p stepped along each direction in turn, nearest first (up to CLEAR m); null if none is. */
function clear(p: Point, lanes: Lane[], ...dirs: Point[]): Point | null {
  for (let k = 0; k <= CLEAR; k += 0.5) for (const d of dirs) {
    const q: Point = [p[0] + d[0] * k, p[1] + d[1] * k];
    if (!onRoad(q, lanes)) return q;
  }
  return null;
}
const pole = (p: Point | null, f: Point) => (p ? [r1(p[0]), r1(p[1]), turn(f)] : null);

const turn = ([fx, fz]: Point) => r2(Math.atan2(fx, fz)); // three.js rotation.y that points a model's front (local +z) along f

/** Directions traffic drives into p (a node mapped without a direction): along every road segment ending there, one way ones only inwards. */
export function approaches(p: Point, lanes: Lane[]): Point[] {
  const out: Point[] = [];
  for (const [a, b, , one] of lanes)
    for (const [end, from] of one ? [[b, a]] : [[b, a], [a, b]]) {
      const l = Math.hypot(p[0] - from[0], p[1] - from[1]);
      if (l && Math.hypot(end[0] - p[0], end[1] - p[1]) < 1) out.push([(p[0] - from[0]) / l, (p[1] - from[1]) / l]);
    }
  return out;
}

/** Mast-arm signal pole for traffic at p driving along t: on the far right corner past the first cross road ahead (or just past p
 *  when none: a mid-block signal), arm (local -x) over the lanes, heads facing the traffic. [x, z, turn] */
export function mast(p: Point, t: Point, lanes: Lane[]): number[] | null {
  const r = under(p, lanes, t);
  if (!r) return null;
  const hits: [number, number][] = [];
  for (const l of lanes) {
    const u: Point = [l[1][0] - l[0][0], l[1][1] - l[0][1]];
    if (Math.abs(dot(u, t)) > 0.87 * Math.hypot(...u)) continue; // along the approach: not a cross road
    const k = ray(p, t, l);
    if (k !== null && k <= REACH) hits.push([k, l[2]]);
  }
  const first = Math.min(...hits.map(([k]) => k)); // a divided cross road or a wide junction: everything within JUNCTION of the first hit
  const far = hits.length ? Math.max(...hits.filter(([k]) => k <= first + JUNCTION).map(([k, h]) => k + h)) : BAND / 2;
  const q = right(t), o = r.h + MAST_GAP, k = far + MAST_GAP;
  // the far corner all road (a channelised junction): back towards the cross road, onto its median
  return pole(clear([p[0] + t[0] * k + q[0] * o, p[1] + t[1] * k + q[1] * o], lanes, q, t, [-t[0], -t[1]]), [-t[0], -t[1]]);
}

/** Pedestrian signal poles at both ends of a signalised crosswalk, beside it on the walker's right, heads facing across. [x, z, turn][] */
export function pedPoles(p: Point, dir: number | null, lanes: Lane[]): number[][] {
  const r = under(p, lanes);
  if (!r) return [];
  const n = right(r.u), w = dir === null ? n : heading(dir), d = Math.abs(dot(w, n)) < 0.5 ? n : w, at = band(p, r.u, d);
  const b = r.h + PED_GAP, s = BAND / 2 + 0.4, sign = Math.sign(dot(d, n));
  return [-1, 1].map((end) => {
    const go: Point = [-end * sign * d[0], -end * sign * d[1]]; // from this end across
    // away from the walk, else along the kerb clear of a cross road's edge
    return pole(clear(at(-end * sign * s, end * b), lanes, [-go[0], -go[1]], r.u, [-r.u[0], -r.u[1]]), go);
  }).filter((x) => x !== null);
}

/** Stop or yield sign on the right road edge at p, facing traffic driving along t. [x, z, turn] */
export function roadSign(p: Point, t: Point, lanes: Lane[]): number[] | null {
  const r = under(p, lanes, t);
  if (!r) return null;
  const q = right(t), o = r.h + SIGN_GAP, back: Point = [-t[0], -t[1]];
  return pole(clear([p[0] + q[0] * o, p[1] + q[1] * o], lanes, back, q), back); // a node at a junction: back off the cross road
}

/** One copy per spot: drops a pole within `gap` m of one kept before (two OSM nodes on one corner, a mast next to a ped pole). */
export function spaced(poles: number[][], gap: number, kept: number[][] = []): number[][] {
  const out: number[][] = [];
  for (const p of poles) if (![...kept, ...out].some((k) => Math.hypot(k[0] - p[0], k[1] - p[1]) < gap)) out.push(p);
  return out;
}

/** Road marks of data/osm_ground.json, positions already projected to world metres. */
export interface RoadMarks {
  crossings: { at: Point; style: string; signals: boolean; dir: number | null }[];
  signals: { at: Point; dir: number | null }[];
  signs: { kind: string; at: Point; dir: number | null }[];
}

/** Paint quads (crosswalks, stop bars) and poles per prop kind as flat x, z, turn. */
export function roadDetails({ crossings, signals, signs }: RoadMarks, lanes: Lane[]) {
  const paint = crossings.flatMap((c) => crosswalk(c.at, c.style, c.dir, lanes));
  const masts: number[][] = [];
  for (const { at, dir } of signals) {
    if (dir !== null) { const bar = stopBar(at, dir, lanes); if (bar) paint.push(bar); }
    for (const t of dir === null ? approaches(at, lanes) : [heading(dir)]) { const m = mast(at, t, lanes); if (m) masts.push(m); }
  }
  const mastKept = spaced(masts, 4);
  const peds = spaced(crossings.filter((c) => c.signals).flatMap((c) => pedPoles(c.at, c.dir, lanes)), 2.5, mastKept);
  const props: Record<string, number[]> = { signal_mast: mastKept.flat(), ped_signal: peds.flat() };
  for (const { kind, at, dir } of signs)
    for (const t of dir === null ? approaches(at, lanes) : [heading(dir)]) { const s = roadSign(at, t, lanes); if (s) (props[kind] ??= []).push(...s); }
  for (const k of Object.keys(props)) if (!props[k].length) delete props[k];
  return { paint, props };
}
