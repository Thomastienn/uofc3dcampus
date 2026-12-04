// What the map under the plans cannot get from OpenStreetMap or a flat fill: fences, stair treads, plaza paving and the
// furniture placed by hand from the outdoor survey (docs/research/outdoor-ground.md). Pure: osmGround.ts bakes it.
import * as THREE from "three";
import type { Point } from "../../../../schema/floorplan";
import type { Batch } from "../../geometry";
import type { Terrain } from "./terrain.ts";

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
  // Field 1, grey chain-link: only the road (north) side of the OSM pitch ring way/189431061 was seen
  { h: 1.35, color: 0x8f959b, line: [[51.07859, -114.13759], [51.07825, -114.13887]] },
  // Child Care Centre yard, black chain-link: west side of the OSM grounds way/119065140
  { h: 1.5, color: 0x2b2d30, line: [[51.07858, -114.12479], [51.07856, -114.12484], [51.07848, -114.12496], [51.07843, -114.12499], [51.07835, -114.12498], [51.07829, -114.12494], [51.07823, -114.12488]] },
  // west playground, green chain-link: OSM way/1552357218
  { h: 1.2, color: 0x3f6b4a, line: [[51.0782, -114.12433], [51.07814, -114.12427], [51.07807, -114.12446], [51.07813, -114.12451], [51.0782, -114.12433]] },
];

/** Main-campus bike racks from University of Calgary ArcGIS Parking_Bike_View_Public FeatureServer (2026), less those
 *  within 10 m of an OSM or placed rack and two that fall well inside a building (Crowsnest, Oval north entrance). */
const UC_RACKS = [
  [51.079543, -114.132044], [51.080067, -114.131846], [51.079965, -114.131393], [51.080054, -114.130653],
  [51.08037, -114.131244], [51.0808, -114.1313], [51.078565, -114.124838], [51.076786, -114.127018],
  [51.077722, -114.12625], [51.079155, -114.129476], [51.079269, -114.130032], [51.079983, -114.130132],
  [51.078428, -114.134205], [51.0776, -114.1349], [51.077432, -114.135086], [51.077309, -114.130294],
  [51.078321, -114.128754], [51.076648, -114.1294], [51.076574, -114.12861], [51.07694, -114.127879],
  [51.077015, -114.128061], [51.078332, -114.127657], [51.077695, -114.127118], [51.080159, -114.132688],
  [51.080372, -114.132649], [51.080678, -114.132541], [51.07889, -114.135445], [51.079572, -114.140384],
  [51.07608, -114.139431], [51.075701, -114.137864], [51.075674, -114.137542], [51.074649, -114.137256],
  [51.075203, -114.135932], [51.075545, -114.135398], [51.075369, -114.135201], [51.075744, -114.136467],
  [51.075387, -114.134582], [51.075034, -114.133878], [51.075069, -114.13331], [51.075149, -114.132656],
  [51.0764, -114.1292], [51.079944, -114.123559], [51.075934, -114.129921], [51.082406, -114.130504],
];

/** Street furniture OSM does not have (kinds and dir as in OsmGround.props). */
export const PLACED: { kind: string; at: number[]; dir: number | null }[] = [
  { kind: "flagpole", at: [51.07765, -114.12804], dir: 180 }, // Swann Mall, in the triangular planter (Street View)
  { kind: "help_phone", at: [51.076558, -114.123038], dir: 128 }, // Lot 32, at the pay shelter's SW end (Street View)
  { kind: "help_phone", at: [51.08098, -114.13028], dir: null }, // EEEL west side
  { kind: "bike_rack", at: [51.079309, -114.130782], dir: null }, // Taylor Institute east entrance (UC ArcGIS)
  // Scurfield Hall east patio (Street View, Esri aerial): two long tables with benches, four loungers on the NW edge
  { kind: "patio_table", at: [51.0776848, -114.1242174], dir: 149 },
  { kind: "patio_table", at: [51.0776605, -114.1241996], dir: 149 },
  { kind: "lounger", at: [51.0776958, -114.1242798], dir: 149 },
  { kind: "lounger", at: [51.0777028, -114.1242606], dir: 149 },
  { kind: "lounger", at: [51.0777101, -114.1242397], dir: 149 },
  { kind: "lounger", at: [51.0777176, -114.1242189], dir: 149 },
  // Lot 32's pay station on its OSM footprint way/1353419647 (the brown hut by Collegiate Blvd is in models/STR_OUTDOOR_W)
  { kind: "pay_shelter", at: [51.076583, -114.123007], dir: 128 },
  // Lot 11's pay station, same design, on its OSM footprint way/1353419628 (Street View Jul 2026)
  { kind: "pay_shelter", at: [51.079041, -114.135603], dir: 252 },
  ...UC_RACKS.map((at) => ({ kind: "bike_rack", at, dir: null })),
];

/** OSM props left out, as "lat,lon": the two MSC picnic tables are indoor food-court seating (Street View 2018). */
export const DROPPED = new Set(["51.078166,-114.1311025", "51.078149,-114.1310887"]);

/** EEEL north plaza bollards are stainless posts, not the yellow default (Street View): [lat0, lat1, lon0, lon1]. */
export const STEEL_BOLLARDS = [51.0807, 51.08075, -114.1302, -114.1296];

/** OSM plaza areas paved buff: a plain fill (bands were guessed, not seen, and read as crosswalks from above). */
export const PAVING: Record<string, number> = {
  "relation/18376160": 0xe3d6bb, // EEEL
  "relation/18157389": 0xe3d6bb, // Engineering courtyard and south walk
  "relation/18112239": 0xded0b8, // Kinesiology east
};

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
