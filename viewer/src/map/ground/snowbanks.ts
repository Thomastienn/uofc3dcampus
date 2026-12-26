// Plowed snow in winter: where the windrows along the kerbs and the piles at the parking lots' corners go, cut from the OSM
// ground at bake time (bake/ground.ts ships them in scenery.bin) for life/winter/banks.ts to draw while snow lies. Pure (no three.js).
import type { Point } from "../../../../schema/floorplan";
import { inside } from "../../geometry.ts";
import { lineWidth, MAP_KINDS, project, type OsmGround } from "./osmGround.ts";
import { segDist, type Seg } from "./placing.ts";
import { hash } from "./instancing/variants.ts";

/** ridges: windrows as [height m, x, z, x, z...] along their centre line, the road or lot they were plowed off on their right; piles: flat x, z, radius (m), plowed heaps at lot corners. */
export interface Banks { ridges: number[][]; piles: number[] }

const R = 900; // m round the world origin (main campus): banks past it are too far to see
const STEP = 1; // m between the points tested along a kerb
const MIN_RUN = 4; // m: a shorter bit of bank between two gaps is left out
const KERB = 0.5, LOT_OUT = 1.2; // m from a road's edge, from a lot's edge (outward) to the bank's middle
const CLEAR = 0.3, CORNER = 2.5, WALK = 0.8; // m kept clear past a road's edge, past a crossing road's (a junction's corner), past a crossing path's
const ACROSS = 0.7; // |cos| between two directions under which they cross rather than run side by side
const MIN_LOT = 150, PILE_TURN = 1, PILES = 4; // m² (osmGround.ts MIN_LOT); rad a lot's edge turns at a corner that gets a pile; most per lot
/** Windrow height (m) by highway class: the wider and busier, the more snow the plows push aside. */
const HEIGHT: Record<string, number> = { motorway: 0.75, trunk: 0.75, primary: 0.7, secondary: 0.65, tertiary: 0.6, residential: 0.5, unclassified: 0.5 };
const SIDE_H = 0.4, LOT_H = 0.65;
const GRID = 25; // m: lookup cells

const r1 = (v: number) => Math.round(v * 10) / 10;
const unit = (x: number, z: number) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

/** Things filed by grid cell over their bounding box, to look up the few near a point. */
function grid<T>(items: T[], box: (t: T) => number[]) {
  const cells = new Map<string, T[]>();
  for (const t of items) {
    const [x0, z0, x1, z1] = box(t);
    for (let i = Math.floor(x0 / GRID); i <= Math.floor(x1 / GRID); i++)
      for (let j = Math.floor(z0 / GRID); j <= Math.floor(z1 / GRID); j++) (cells.get(`${i},${j}`) ?? cells.set(`${i},${j}`, []).get(`${i},${j}`)!).push(t);
  }
  return ([x, z]: Point) => cells.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`) ?? [];
}
const segBox = ([a, b, h]: Seg) => [Math.min(a[0], b[0]) - h - CORNER, Math.min(a[1], b[1]) - h - CORNER, Math.max(a[0], b[0]) + h + CORNER, Math.max(a[1], b[1]) + h + CORNER];

/** The polyline moved off m to its left (x east, z south: left of travel (dx, dz) is (dz, -dx)), joints mitred but held to 2 m;
 *  a closed ring (last point on the first) mitred at its start too. */
export function offset(pts: Point[], m: number): Point[] {
  const n = pts.length - 1, ring = n > 2 && pts[0][0] === pts[n][0] && pts[0][1] === pts[n][1];
  return pts.map((p, i) => {
    const a = pts[i ? i - 1 : ring ? n - 1 : 0], b = pts[i < n ? i + 1 : ring ? 1 : n], [dx, dz] = unit(b[0] - a[0], b[1] - a[1]);
    const prev = a !== p ? unit(p[0] - a[0], p[1] - a[1]) : [dx, dz];
    const k = Math.min(2, 1 / Math.max(0.5, prev[0] * dx + prev[1] * dz)); // miter: 1 / cos of half the turn
    return [p[0] + dz * m * k, p[1] - dx * m * k];
  });
}

/** Runs of the polyline (at least MIN_RUN long) whose points all pass keep(p, dir), each with its corners and run ends. */
export function runs(pts: Point[], keep: (p: Point, dx: number, dz: number) => boolean): Point[][] {
  const out: Point[][] = [];
  let run: Point[] = [], len = 0;
  const end = () => (len >= MIN_RUN && run.length > 1 && out.push(run), (run = []), (len = 0));
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
    if (!l) continue;
    const dx = (bx - ax) / l, dz = (bz - az) / l, n = Math.max(1, Math.round(l / STEP));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p: Point = [ax + (dx * l * k) / n, az + (dz * l * k) / n];
      if (!keep(p, dx, dz)) { end(); continue; }
      if (run.length) len += l / n;
      // a point per corner and at the run's ends: drop the last one when it sits mid-segment
      if (run.length > 1 && k > 1) run.pop();
      run.push(p);
    }
  }
  end();
  return out;
}

/** Windrows along both kerbs of every road and round every parking lot (outside it), gaps where a road or path crosses, and a pile
 *  at each lot's sharpest corners. */
export function snowBanks(doc: Pick<OsmGround, "lines" | "areas">): Banks {
  const near = (pts: Point[]) => pts.some(([x, z]) => Math.hypot(x, z) < R + 50);
  const lines = doc.lines.filter((l) => l.kind !== "rail").map((l) => ({ ...l, pts: l.line.map(project), h: lineWidth(l) / 2 })).filter((l) => near(l.pts));
  const segsOf = (kind: string) => lines.filter((l) => l.kind === kind).flatMap(({ pts, h }) => pts.slice(1).map((b, i): Seg => [pts[i], b, h]));
  const roadAt = grid(segsOf("road"), segBox), pathAt = grid(segsOf("path"), segBox);
  const lots = doc.areas.filter((a) => a.kind === "parking").map((a) => a.rings.map((r) => r.map(project))).filter((rs) => near(rs[0]) && Math.abs(area(rs[0])) >= MIN_LOT);
  const lotAt = grid(lots, (rs) => { const xs = rs[0].map((p) => p[0]), zs = rs[0].map((p) => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; });
  const inLot = (p: Point) => lotAt(p).some((rs) => rs.filter((r) => inside(p, r)).length % 2 === 1);
  /** p is clear of roads (wider round the ones crossing dir) and of paths crossing dir. */
  const clear = (p: Point, dx: number, dz: number, extra = CLEAR) => {
    const crosses = ([a, b]: Seg) => { const [ux, uz] = unit(b[0] - a[0], b[1] - a[1]); return Math.abs(ux * dx + uz * dz) < ACROSS; };
    return Math.hypot(p[0], p[1]) < R && !roadAt(p).some((s) => segDist(p, s) < s[2] + (crosses(s) ? CORNER : extra))
      && !pathAt(p).some((s) => crosses(s) && segDist(p, s) < s[2] + WALK);
  };
  const ridges: number[][] = [];
  const add = (h: number, run: Point[]) => ridges.push([h, ...run.flatMap(([x, z]) => [r1(x), r1(z)])]);
  for (const l of lines) {
    if (l.kind !== "road") continue;
    const h = HEIGHT[l.highway ?? ""] ?? SIDE_H;
    for (const side of [1, -1])
      for (const run of runs(offset(l.pts, side * (l.h + KERB)), (p, dx, dz) => clear(p, dx, dz) && !inLot(p))) add(h, side > 0 ? run : run.reverse());
  }
  const piles: number[] = [];
  for (const [ring] of lots) {
    const out = area(ring) > 0 ? 1 : -1; // x east, z south: a positive shoelace area winds clockwise on the map, its left is outside
    for (const run of runs(offset(ring, out * LOT_OUT), (p, dx, dz) => clear(p, dx, dz, CLEAR + 1) && !inLot(p))) add(LOT_H, run);
    const size = Math.min(4, 2 + Math.sqrt(Math.abs(area(ring))) / 40);
    corners(ring).slice(0, PILES).forEach(([x, z, bx, bz]) => {
      const p: Point = [x + out * bx * size * 0.8, z + out * bz * size * 0.8];
      if (clear(p, bx, bz, size * 0.6) && !inLot(p)) piles.push(r1(p[0]), r1(p[1]), r1(size));
    });
  }
  return { ridges, piles };
}

/** Shoelace area (m², signed by winding). */
function area(ring: Point[]) {
  let a = 0;
  for (let i = 1; i < ring.length; i++) a += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  return a / 2;
}

/** A closed ring's corners that turn more than PILE_TURN, sharpest first: x, z and the bisector of the two edges' left normals
 *  (the way offset() moves a line). */
function corners(ring: Point[]) {
  const n = ring.length - 1, out: number[][] = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i], a = ring[(i + n - 1) % n], b = ring[(i + 1) % n];
    const [ux, uz] = unit(p[0] - a[0], p[1] - a[1]), [vx, vz] = unit(b[0] - p[0], b[1] - p[1]);
    const turn = Math.acos(Math.max(-1, Math.min(1, ux * vx + uz * vz)));
    if (turn < PILE_TURN) continue;
    const [bx, bz] = unit(uz + vz, -ux - vx);
    out.push([p[0], p[1], bx, bz, turn]);
  }
  return out.sort((a, b) => b[4] - a[4]);
}

const SAMPLE = 5, KNOT = 8, TAPER = 2.2; // m between a ridge's cross-sections, between its height's random knots, of slope at each end
const CUT = 0.12, WOB = 0.4; // share of knots where a driveway or a knocked-off chunk dips the bank; m it strays off the road at most
/** A ridge's cross-section: across (-1 road side .. 1 away) and up (share of its height); the inner points wander a little. */
const PROFILE = [[-1, 0], [-0.55, 0.72], [0, 1], [0.6, 0.66], [1, 0]];
const SINK = MAP_KINDS.grass.y - 0.02, BASE = MAP_KINDS.road.y; // feet tucked under the ground fills; the rest rises off the road's
/** Smooth 0..1 noise t knots along a ridge keyed x, z: hash knots, smoothstepped between. */
export function wander(x: number, z: number, t: number) {
  const j = Math.floor(t), f = (t - j) ** 2 * (3 - 2 * (t - j));
  return hash(x, z, j) * (1 - f) + hash(x, z, j + 1) * f;
}

/** The banks as one mesh: positions at no snow (pos) and how far each vertex rises at full snow (lift), triangles facing up.
 *  y: the ground's height at x, z. Rough like plowed windrows: each ridge's height wanders (0.6..1.15 of its class's) and is
 *  chunky section to section, dips to almost nothing at the odd knot, strays and widens away from the road (never onto it)
 *  and slopes down at its ends. */
export function bankMesh(b: Banks, y: (x: number, z: number) => number) {
  const pos: number[] = [], lift: number[] = [], index: number[] = [];
  const vert = (x: number, z: number, up: number) => (pos.push(x, y(x, z) + (up ? BASE : SINK), z), lift.push(up), pos.length / 3 - 1);
  for (const r of b.ridges) {
    const pts: number[][] = [];
    for (let i = 3; i < r.length; i += 2) {
      const [ax, az, bx, bz] = [r[i - 2], r[i - 1], r[i], r[i + 1]], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / SAMPLE));
      for (let k = i === 3 ? 0 : 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    const s = [0];
    for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = s[s.length - 1], first = pos.length / 3;
    pts.forEach(([x, z], i) => {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], [tx, tz] = unit(c[0] - a[0], c[1] - a[1]);
      const u = s[i] / KNOT, kn = Math.round(u), cut = hash(r[1], r[2], kn + 50) < CUT ? 0.1 + 1.8 * Math.abs(u - kn) : 1;
      const h0 = r[0] * (0.6 + 0.55 * wander(r[1], r[2], u)) * cut * Math.sqrt(Math.min(1, Math.min(s[i], len - s[i]) / TAPER));
      const h = h0 * (0.8 + 0.3 * hash(x, z, 6)), w = 0.35 + 1.15 * h0, wob = WOB * wander(r[1] + 7, r[2], s[i] / 12);
      const sides = [w * (0.75 + 0.25 * hash(x, z, 7)), w * (0.9 + 0.6 * hash(x, z, 8))]; // the road side's foot never past w
      for (const [v, up] of PROFILE) {
        const k = v + (up === 1 ? (hash(x, z, 3) - 0.5) * 0.3 : up ? (hash(x, z, 9 + v) - 0.5) * 0.25 : 0); // feet stay put
        const across = wob + k * sides[+(k > 0)]; // left of travel (tz, -tx), as offset() moves a line: away from the road
        vert(x + tz * across, z - tx * across, up * h * (up < 1 ? 0.8 + 0.4 * hash(x, z, 12 + v) : 1));
      }
    });
    for (let i = first; i < pos.length / 3 - 5; i += 5) for (let k = 0; k < 4; k++) index.push(i + k, i + k + 5, i + k + 1, i + k + 5, i + k + 6, i + k + 1);
  }
  for (let p = 0; p < b.piles.length; p += 3) {
    const [x, z, rad] = b.piles.slice(p, p + 3), H = rad * 0.45 * (0.8 + 0.4 * hash(x, z, 4)), c = vert(x, z, H);
    const long = hash(x, z, 21) * Math.PI; // a heap is pushed up longer one way
    for (let k = 0; k < 8; k++) {
      const t = (k / 8) * Math.PI * 2, j = (0.75 + 0.5 * hash(x, z, k + 5)) * (1 + 0.25 * Math.cos(2 * (t - long))), [cx, sz] = [Math.cos(t), Math.sin(t)];
      vert(x + cx * rad * 0.55 * j, z + sz * rad * 0.55 * j, H * (0.45 + 0.45 * hash(x, z, k + 13)));
      vert(x + cx * rad * j, z + sz * rad * j, 0);
    }
    for (let k = 0; k < 8; k++) {
      const [a, o, b2, d] = [c + 1 + 2 * k, c + 2 + 2 * k, c + 1 + 2 * ((k + 1) % 8), c + 2 + 2 * ((k + 1) % 8)];
      index.push(c, b2, a, a, b2, o, b2, d, o);
    }
  }
  return { pos, lift, index };
}

/** scenery.bin's banks, once map/dressing.ts has read it (never, without the map). */
let got: (b: Banks) => void;
export const mapBanks = new Promise<Banks>((r) => (got = r));
export const gotBanks = (b: Banks | undefined) => b && got(b);
