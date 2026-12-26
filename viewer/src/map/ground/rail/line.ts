// The Red Line beside campus as data: a centre line per track with the height of its rail heads, what it lies on, the poles of the
// overhead line and the wires they carry. bake/ground.ts writes it to scenery.bin; mesh.ts shapes it, draw.ts draws it, life/movers/train.ts
// runs on it. Pure (no three.js).
import type { Point } from "../../../../../schema/floorplan";
import { chain, within } from "../../../life/movers/lines.ts";
import { lineWidth, project, type OsmGround } from "../osmGround.ts";
import { segDist, type Seg } from "../placing.ts";
import type { Terrain } from "../terrain.ts";
import { BARRIERS, LOW, PAVED, POLES, SLABS, STATIONS } from "./survey.ts";

export const GAUGE = 1.435; // m between the rails [osm gauge=1435]
export const TIE = 0.68; // m between ties [2025 orthophoto: 0.677 to 0.688 by Fourier transform at five places]
export const RAIL_H = 0.17; // m, 115 lb rail with its pad [inferred]
export const CONTACT = 5; // m, contact wire over the rail heads; the trains' pantographs reach for it
export const MESSENGER = 6.2, FEEDER = 7.5, POLE_TOP = 7.8; // m over the rail heads [Street View Jul 2026, against 3.8 m trains]
export const STEP = 2; // m between a track's points
/** What a track lies on: ties in ballast, a concrete slab, or paving flush with the rails. */
export const BALLAST = 0, SLAB = 1, PAVING = 2;
const RISE = 0.2; // m, rail heads over the LiDAR ground, which is the ballast between them
const FLUSH = -0.07; // m over the terrain: rail heads at a road (MAP_KINDS.road.y -0.09)
const FAR = 2500; // m from the origin, as the trains run (lines.ts RAIL_R)
const EASE = 80; // m a track takes from its own height to a station's level
const ARM = 4.4; // m, the farthest track a pole's arm reaches
export const CLEAR = 1.7; // m from a track's centre no pole or barrier stands nearer than (trains: 1.33 m half width)

/** p: x, z and rail head y, flat, every STEP m; bed: BALLAST, SLAB or PAVING per point; main: carries trains and wires, not a crossover. */
export interface RailTrack { p: number[]; bed: number[]; main: boolean }
/** arms: the tracks it holds the wire over, and the point of each it stands at. */
export interface Pole { x: number; z: number; y: number; arms: { track: number; i: number }[] }
export interface Railway { tracks: RailTrack[]; poles: Pole[]; barriers: number[][] }

/** a-b as points STEP m apart along the line. */
export function resample(line: Point[], step = STEP): Point[] {
  const out: Point[] = [line[0]];
  let left = step;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
    let d = left;
    for (; d <= l; d += step) out.push([ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l]);
    left = d - l;
  }
  return out;
}

const mean = (v: number[], r: number) => v.map((_, i) => {
  const s = v.slice(Math.max(0, i - r), i + r + 1);
  return s.reduce((a, b) => a + b, 0) / s.length;
});
const on = (p: Point, spots: typeof SLABS) => spots.some((s) => segDist(p, [s.a, s.b, 0]) < s.r);
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Rail head heights along pts: the smoothed ground, level through a station, flush at a road and straight over a bridge. */
export function heads(pts: Point[], ground: Pick<Terrain, "y">, flush: (p: Point) => boolean, bridge: (p: Point) => boolean): number[] {
  const y = pts.map((p) => ground.y(...p) + (flush(p) ? FLUSH : RISE)), over = pts.map(bridge);
  for (let i = 1; i < y.length; i++) {
    if (!over[i] || over[i - 1]) continue;
    let j = i;
    while (j < y.length - 1 && over[j]) j++;
    const a = y[i - 1], b = y[j];
    for (let k = i; k < j; k++) y[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
  }
  const smooth = mean(mean(y, 5), 5);
  return pts.map((p, i) => {
    let v = smooth[i];
    for (const s of STATIONS) {
      const past = segDist(p, [s.a, s.b, 0]) - 9; // 9: the half width of the station's two tracks
      const t = Math.max(0, Math.min(1, 1 - past / EASE)), level = ground.y(...project(s.at)) + s.rail;
      v += (level - v) * t * t * (3 - 2 * t);
    }
    return v;
  });
}

export function railway(doc: OsmGround, ground: Pick<Terrain, "y">): Railway {
  type Line = OsmGround["lines"][number];
  const near = (l: Line) => Math.hypot(...project(l.line[0])) < FAR;
  const rails = doc.lines.filter((l) => l.kind === "rail" && l.tags?.railway === "light_rail" && near(l));
  const cross = (l: Line) => l.tags?.service === "crossover", mains = rails.filter((l) => !cross(l));
  const segs = (l: Line, h: number) => l.line.map(project).slice(1).map((b, i, a): Seg => [i ? a[i - 1] : project(l.line[0]), b, h]);
  const roads = doc.lines.filter((l) => l.kind === "road").flatMap((l) => segs(l, lineWidth(l) / 2))
    .filter(([a, b]) => Math.min(Math.hypot(...a), Math.hypot(...b)) < FAR);
  const inRoad = (p: Point, more = 0) => roads.some((s) => Math.abs(p[0] - s[0][0]) < 400 && segDist(p, s) < s[2] + more);
  const bridges = mains.filter((l) => l.tags?.bridge).flatMap((l) => segs(l, 5));
  const flush = (p: Point) => inRoad(p, 0.5), bridge = (p: Point) => bridges.some((s) => segDist(p, s) < s[2]);
  const track = (line: Point[], main: boolean, y?: (p: Point) => number): RailTrack => {
    const pts = resample(line), h = y ? pts.map(y) : heads(pts, ground, (p) => !bridge(p) && flush(p), bridge);
    return { p: pts.flatMap((p, i) => [r2(p[0]), r2(p[1]), r2(h[i])]), main,
      bed: pts.map((p) => (on(p, SLABS) ? SLAB : on(p, PAVED) || flush(p) ? PAVING : BALLAST)) };
  };
  const tracks: RailTrack[] = [], used = new Set<string>();
  for (const l of mains) {
    const line = chain(l, mains), key = [line[0], line[line.length - 1]].join();
    if (used.has(key)) continue;
    used.add(key);
    for (const run of within(line.map(project), FAR)) tracks.push(track(run as Point[], true));
  }
  const main = tracks.length;
  // a crossover leaves one track's heads for the other's: between, by the distance to each
  const between = (p: Point) => {
    const by = tracks.slice(0, main).map((t) => headAt([t])(...p, 20)).filter((h) => h !== undefined);
    const w = by.map((h) => 1 / (0.05 + h.d));
    return by.reduce((s, h, i) => s + h.y * w[i], 0) / w.reduce((a, b) => a + b, 0);
  };
  for (const l of rails.filter(cross)) tracks.push(track(l.line.map(project), false, between));

  const head = headAt(tracks);
  /** Off the roads, towards the tracks, or null where no room is left. */
  const place = (p: Point, room: number): Point | null => {
    const h = head(...p, 20);
    if (!h || (h.d >= CLEAR && !inRoad(p, room))) return p;
    const away = [(p[0] - h.x) / (h.d || 1), (p[1] - h.z) / (h.d || 1)];
    for (let d = Math.max(h.d, CLEAR); d >= CLEAR; d -= 0.1) {
      const q: Point = [h.x + away[0] * d, h.z + away[1] * d];
      if (!inRoad(q, room) && (head(...q, 20)?.d ?? 9) >= CLEAR - 0.01) return q;
    }
    return null;
  };
  const poles = POLES.flatMap((at): Pole[] => {
    const p = place(at, 0.3);
    if (!p) return [];
    const arms = tracks.slice(0, main).flatMap((t, k) => {
      const h = headAt([t])(...p, ARM);
      return h ? [{ track: k, i: h.i }] : [];
    });
    return [{ x: r2(p[0]), z: r2(p[1]), y: r2(ground.y(...p) - 0.3), arms }];
  });
  // cut where a road crosses; up to a metre into Crowchild's fill where the map draws the road wider than it is
  const barriers = BARRIERS.flatMap((line) => {
    const runs: number[][] = [[]];
    for (const p of resample(line, 4).map((q) => place(q, 0.35) ?? place(q, -1))) {
      if (p) runs[runs.length - 1].push(r2(p[0]), r2(p[1]));
      else runs.push([]);
    }
    return runs.filter((r) => r.length > 2);
  });
  return { tracks, poles, barriers };
}

/** The rail nearest a spot, within r m: where on its centre line, how far, its rail head y and its point's index. */
export function headAt(tracks: Pick<RailTrack, "p">[]) {
  const CELL = 8, cells = new Map<string, [number[], number][]>();
  for (const { p } of tracks) for (let k = 0; k < p.length; k += 3) {
    const key = `${Math.floor(p[k] / CELL)},${Math.floor(p[k + 1] / CELL)}`;
    cells.get(key)?.push([p, k]) ?? cells.set(key, [[p, k]]);
  }
  return (x: number, z: number, r = 3) => {
    let best: { p: number[]; k: number; d: number } | undefined;
    const n = Math.ceil(r / CELL), cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const [p, k] of cells.get(`${cx + i},${cz + j}`) ?? []) {
      const d = Math.hypot(p[k] - x, p[k + 1] - z);
      if (!best || d < best.d) best = { p, k, d };
    }
    if (!best || best.d > r + STEP) return;
    const { p, k } = best;
    let out: { x: number; z: number; y: number; d: number; i: number } | undefined;
    for (const a of [k - 3, k]) {
      if (a < 0 || a + 5 >= p.length) continue;
      const dx = p[a + 3] - p[a], dz = p[a + 4] - p[a + 1], f = Math.max(0, Math.min(1, ((x - p[a]) * dx + (z - p[a + 1]) * dz) / (dx * dx + dz * dz || 1)));
      const qx = p[a] + f * dx, qz = p[a + 1] + f * dz, d = Math.hypot(qx - x, qz - z);
      if (!out || d < out.d) out = { x: qx, z: qz, y: p[a + 2] + f * (p[a + 5] - p[a + 2]), d, i: k / 3 };
    }
    return out && out.d <= r ? out : undefined;
  };
}

/** The overhead wires as line pieces (x, y, z twice each): per track a contact wire, the messenger it hangs from by droppers, and
 *  the feeder along the pole tops. */
export function wires({ tracks, poles }: Railway): number[] {
  const out: number[] = [];
  const under = (x: number, z: number, h: number) => LOW.reduce((m, l) => Math.min(m, l.cap + 0.1 * Math.max(0, Math.hypot(x - l.at[0], z - l.at[1]) - l.r)), h);
  tracks.forEach(({ p, main }, t) => {
    if (!main) return;
    const held = poles.flatMap((q) => q.arms.filter((a) => a.track === t).map((a) => ({ i: a.i, own: q.arms[0].track === t, q }))).sort((a, b) => a.i - b.i);
    const at = (i: number, side: number, h: number) => {
      const k = 3 * i, n = Math.min(p.length - 6, k), dx = p[n + 3] - p[n], dz = p[n + 4] - p[n + 1], l = Math.hypot(dx, dz) || 1;
      return [p[k] - (dz / l) * side, p[k + 2] + h, p[k + 1] + (dx / l) * side];
    };
    for (let s = 1; s < held.length; s++) {
      const a = held[s - 1], b = held[s], n = b.i - a.i;
      if (n < 2 || n * STEP > 110) continue; // two poles at one spot; no line is held across a gap like that
      const sag = Math.min(0.8, 0.8 * ((n * STEP) / 48) ** 2), zig = s % 2 ? 0.2 : -0.2; // m: the contact wire's stagger wears the pantograph evenly
      let last: number[][] | undefined;
      for (let k = 0; ; k = Math.min(n, k + 4)) {
        const f = k / n, side = zig * (1 - 2 * f), c = at(a.i + k, side, CONTACT), m = at(a.i + k, side, 0);
        m[1] += Math.max(CONTACT + 0.03, under(m[0], m[2], MESSENGER - 4 * sag * f * (1 - f)));
        if (last) out.push(...last[0], ...c, ...last[1], ...m);
        if (k > 0 && k < n) out.push(...c, ...m);
        if (k === n) break;
        last = [c, m];
      }
      if (!a.own || !b.own) continue;
      let up: number[] | undefined;
      for (let k = 0; k <= 6; k++) {
        const f = k / 6, x = a.q.x + f * (b.q.x - a.q.x), z = a.q.z + f * (b.q.z - a.q.z), ya = p[3 * a.i + 2], yb = p[3 * b.i + 2];
        const q = [x, ya + f * (yb - ya) + under(x, z, FEEDER - 2 * f * (1 - f)), z];
        if (up) out.push(...up, ...q);
        up = q;
      }
    }
  });
  return out;
}
