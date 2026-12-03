// What the map under the plans cannot get from OpenStreetMap or a flat fill: fences, stair treads, banded paving and the
// furniture placed by hand from the outdoor survey (docs/research/outdoor-ground.md). Pure: osmGround.ts bakes it.
import * as THREE from "three";
import type { Point } from "../../../schema/floorplan";
import type { Batch } from "../geometry";
import { slice, type Terrain } from "./terrain.ts";

/** A fence: its line as [lat, lon], height (m) and colour. */
export interface Fence { line: number[][]; h: number; color: number }

/** Look by OSM fence_type; anything else is a plain 1.2 m metal fence. */
export const FENCE_TYPES: Record<string, { h: number; color: number }> = {
  chain_link: { h: 1.8, color: 0x8f959b }, railing: { h: 1.05, color: 0x4c5056 }, wire: { h: 1.2, color: 0x8f959b },
};
export const FENCE = { h: 1.2, color: 0x6e737a };

/** Fences the survey saw that OSM does not map as barriers. */
export const FENCES: Fence[] = [
  // 32 Ave NW median, post and rail: midway between the two OSM carriageways, short of the signals at both ends
  { h: 1.1, color: 0x7d838a, line: [[51.081498, -114.13], [51.081503, -114.12976], [51.081533, -114.12942], [51.081603, -114.12883], [51.081731, -114.12826], [51.081892, -114.12775], [51.081956, -114.12757]] },
  // Lot 54, galvanised chain-link round the compound: the OSM parking ring way/25619406
  { h: 2, color: 0x9aa0a6, line: [[51.07622, -114.1422], [51.07578, -114.1422], [51.07578, -114.14232], [51.07572, -114.14232], [51.07572, -114.14306], [51.07622, -114.14306], [51.07622, -114.1422]] },
  // Field 1 perimeter, grey chain-link: the OSM pitch ring way/189431061 (seen from the north road only)
  { h: 1.35, color: 0x8f959b, line: [[51.07825, -114.13887], [51.07782, -114.13857], [51.07816, -114.1373], [51.07859, -114.13759], [51.07825, -114.13887]] },
  // Child Care Centre yard, black chain-link: west side of the OSM grounds way/119065140
  { h: 1.5, color: 0x2b2d30, line: [[51.07858, -114.12479], [51.07856, -114.12484], [51.07848, -114.12496], [51.07843, -114.12499], [51.07835, -114.12498], [51.07829, -114.12494], [51.07823, -114.12488]] },
  // west playground, green chain-link: OSM way/1552357218
  { h: 1.2, color: 0x3f6b4a, line: [[51.0782, -114.12433], [51.07814, -114.12427], [51.07807, -114.12446], [51.07813, -114.12451], [51.0782, -114.12433]] },
];

/** Street furniture OSM does not have (kinds and dir as in OsmGround.props). */
export const PLACED: { kind: string; at: number[]; dir: number | null }[] = [
  { kind: "flagpole", at: [51.07758, -114.12785], dir: 180 }, // Swann Mall south of Administration, +-20 m
  { kind: "help_phone", at: [51.07656, -114.122975], dir: 128 }, // Lot 32, just clear of the pay shelter
  { kind: "help_phone", at: [51.08098, -114.13028], dir: null }, // EEEL west side
  { kind: "bike_rack", at: [51.07925, -114.1309], dir: null }, // Taylor Institute walk
  // Scurfield Hall east patio, about 12 x 10 m
  { kind: "picnic_table", at: [51.07765, -114.12424], dir: 90 },
  { kind: "picnic_table", at: [51.07759, -114.12424], dir: 90 },
  { kind: "bench_backless", at: [51.07765, -114.12419], dir: 90 },
  { kind: "bench_backless", at: [51.07759, -114.12419], dir: 90 },
  // shelters on their OSM footprints: way/1353419647 is Lot 32's pay station, way/272968617 the brown hut by Collegiate Blvd
  { kind: "pay_shelter", at: [51.076583, -114.123007], dir: 128 },
  { kind: "brown_shelter", at: [51.078352, -114.13601], dir: 29 },
];

/** OSM plaza areas with banded pavers; amp = wave height (m), 0 for straight bands. The survey gives no bearing: bands run east-west. */
export const PAVING: Record<string, { color: number; amp: number }> = {
  "relation/18157471": { color: 0xd3d1cc, amp: 1 }, // Swann Mall, TFDL, Murray Fraser side, MacHall: wavy greys
  "relation/18376160": { color: 0xe3d6bb, amp: 0 }, // EEEL: buff and grey
  "relation/18157389": { color: 0xe3d6bb, amp: 0 }, // Engineering courtyard and south walk
  "relation/18112239": { color: 0xded0b8, amp: 0 }, // Kinesiology east: tan and grey
};
const BAND = 1.2, WAVE = 16, SEG = 3; // m: band width, wavelength, straight piece of a wave

/** Every second BAND-wide stripe of the triangles, as convex polygons; amp bends the stripes into a sine along x. */
export function bands(tris: Point[][], amp: number): Point[][] {
  const out: Point[][] = [];
  /** Cut along the lines f = whole number, whatever the sign of f. */
  const cuts = (poly: Point[], f: (p: Point) => number) => {
    const lo = Math.floor(Math.min(...poly.map(f)));
    return slice(poly, (p) => f(p) - lo, Infinity) as Point[][];
  };
  const mid = (p: Point[], k: 0 | 1) => p.reduce((s, q) => s + q[k], 0) / p.length;
  const wave = (x: number) => amp * Math.sin((2 * Math.PI * x) / WAVE);
  for (const t of tris)
    for (const slab of amp ? cuts(t, ([x]) => x / SEG) : [t]) {
      const i = Math.floor(mid(slab, 0) / SEG), a = wave(i * SEG), b = wave((i + 1) * SEG);
      const v = ([x, z]: Point) => (z + a + ((b - a) * (x - i * SEG)) / SEG) / BAND; // linear within the slab
      for (const p of cuts(slab, v)) if (Math.floor(p.reduce((s, q) => s + v(q), 0) / p.length) & 1) out.push(p);
    }
  return out;
}

const GOING = 0.6, TREAD = 0.22; // m: spacing and depth of the drawn step edges (wider than real, to read from above)

/** Step edges across a stair centre line: one quad every GOING m. */
export function treads(line: Point[], width: number): Point[][] {
  const out: Point[][] = [];
  let next = GOING / 2; // distance into the current segment
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], len = Math.hypot(bx - ax, bz - az);
    if (!len) continue;
    const ux = (bx - ax) / len, uz = (bz - az) / len, h = width / 2;
    for (; next < len; next += GOING) {
      const at = (d: number, s: number): Point => [ax + ux * (next + d) - uz * s * h, az + uz * (next + d) + ux * s * h];
      out.push([at(-TREAD / 2, 1), at(TREAD / 2, 1), at(TREAD / 2, -1), at(-TREAD / 2, -1)]);
    }
    next -= len;
  }
  return out;
}

const PIECE = 2.5, POST = 0.1, RAIL = 0.09; // m: post spacing, post width, rail depth

/** Where segment a-b meets c-d, as a distance along a-b; null if they do not. */
function meet([ax, az]: Point, [bx, bz]: Point, [cx, cz]: Point, [dx, dz]: Point): number | null {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (!d) return null;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t * Math.hypot(bx - ax, bz - az) : null;
}

/** Fence as upright quads in the batch's unlit fill: crossed posts, a top and a middle rail, standing on the ground.
 *  Where a road or path centre line crosses it (ways: [a, b, half width]) it stays open: the gate. */
export function fence(b: Batch, line: Point[], h: number, color: number, ground: Terrain, ways: [Point, Point, number][]) {
  const c = new THREE.Color(color).toArray();
  /** Upright quad from p to q, y0..y1 above the map surface. */
  const quad = (p: Point, q: Point, y0: number, y1: number) => {
    const gp = ground.y(...p) - 0.8, gq = ground.y(...q) - 0.8;
    const v = [[p[0], gp + y0, p[1]], [q[0], gq + y0, q[1]], [q[0], gq + y1, q[1]], [p[0], gp + y1, p[1]]];
    for (const k of [0, 1, 2, 0, 2, 3]) b.fillPos.push(...v[k]), b.fillCol.push(...c);
  };
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], len = Math.hypot(bx - ax, bz - az);
    if (!len) continue;
    const ux = (bx - ax) / len, uz = (bz - az) / len, at = (d: number): Point => [ax + ux * d, az + uz * d];
    const gates = ways.flatMap(([p, q, half]) => { const d = meet(line[i - 1], line[i], p, q); return d === null ? [] : [[d, half + 0.3]]; });
    const post = ([x, z]: Point) => {
      for (const [dx, dz] of [[ux, uz], [-uz, ux]]) quad([x - (dx * POST) / 2, z - (dz * POST) / 2], [x + (dx * POST) / 2, z + (dz * POST) / 2], 0, h);
    };
    const n = Math.ceil(len / PIECE);
    for (let k = 0; k < n; k++) {
      const d0 = (k * len) / n, d1 = ((k + 1) * len) / n;
      if (gates.some(([d, r]) => d + r > d0 && d - r < d1)) continue;
      post(at(d0)), post(at(d1));
      for (const y of [h, h * 0.55]) quad(at(d0), at(d1), y - RAIL, y);
    }
  }
}
