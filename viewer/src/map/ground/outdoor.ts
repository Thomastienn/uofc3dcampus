// What the map under the plans cannot get from OpenStreetMap or a flat fill: stair treads, plaza paving and the furniture
// placed by hand from the outdoor survey (docs/research/outdoor-ground.md). Pure: osmGround.ts bakes it.
import type { Point } from "../../../../schema/floorplan";
import type { Batch } from "../../geometry.ts";
import { linear } from "./barriers/lines.ts";
import { board, face, floor, shade } from "./barriers/shapes.ts";
import type { MapKind } from "./osmGround.ts";
import type { Terrain } from "./terrain.ts";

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
  { kind: "bike_rack", at: [51.079318, -114.130757], dir: null }, // Taylor Institute east entrance (UC ArcGIS), on the racks in the Esri aerial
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

/** Brentwood station's bus loop, kerb to kerb, off the City aerial of Sep 2026: OSM has only its centre lines, so the asphalt between
 *  them and the platforms was bare ground. Its platforms, shelters and lamps: models/STR_BRENTWOOD_BUS. */
export const BUS_LOOP: { kind: MapKind; rings: number[][][] } = { kind: "road", rings: [[
  [51.0874339, -114.1336502], [51.0873754, -114.133507], [51.087281, -114.1332923], [51.0871821, -114.1330776], [51.0871011, -114.1328987],
  [51.0870427, -114.1327913], [51.0869752, -114.1326482], [51.0868853, -114.1324621], [51.0868043, -114.1322903], [51.0867369, -114.1321472],
  [51.0866811, -114.132004], [51.086611, -114.1318609], [51.086539, -114.1317177], [51.0864716, -114.1315746], [51.0864041, -114.1314314],
  [51.0861119, -114.1308274], [51.0859131, -114.130448], [51.0857135, -114.1300658], [51.0855813, -114.1298282], [51.0855201, -114.1298855],
  [51.0856559, -114.1301417], [51.0858556, -114.1305239], [51.0860543, -114.1309032], [51.0861712, -114.1311308], [51.0862441, -114.1312754],
  [51.0863007, -114.1313928], [51.086316, -114.1314329], [51.0863268, -114.1314815], [51.0863277, -114.1315245], [51.086325, -114.1315646],
  [51.0862944, -114.1317592], [51.0862872, -114.1318265], [51.0862935, -114.1319196], [51.086325, -114.1320183], [51.0863592, -114.1320942],
  [51.0864617, -114.1323175], [51.0868646, -114.1332036], [51.0869285, -114.133298], [51.0869563, -114.1333396], [51.0870382, -114.1333854],
  [51.0871101, -114.133414], [51.0871911, -114.1334426], [51.087263, -114.1334927], [51.0873215, -114.1335786], [51.0873664, -114.1336931],
  [51.0874339, -114.1336502],
]] };

/** Its stops by number: where the sign post stands (the foot in that aerial; 7273 by OSM, 3847 a guess beside its shelter). They share the
 *  model's shelters, so each draws only the post, on the platform dir and y m over the terrain height. */
export const POSTS: { dir: number; y: number; at: Record<string, number[]> } = { dir: 160, y: 0.06, at: {
  "6968": [51.0869887, -114.1330719], "6864": [51.0869401, -114.1328772], "6833": [51.0869087, -114.1329001], "6750": [51.0868061, -114.1326754],
  "6752": [51.086834, -114.132631], "6751": [51.0867009, -114.132442], "3845": [51.0867324, -114.1324206], "6748": [51.0866524, -114.1322416],
  "6846": [51.0866047, -114.1322144], "7273": [51.0865345, -114.1319969], "3847": [51.086441, -114.1323333],
} };

/** OSM props and surveyed lamps left out, as "lat,lon". */
export const DROPPED = new Set([
  "51.078166,-114.1311025", "51.078149,-114.1310887", // MSC picnic tables: indoor food-court seating (Street View 2018)
  "51.0767708,-114.1315113", "51.0767464,-114.131518", // the Dining Centre flagpoles, marked as lamps on the aerial
  "51.0778097,-114.1282591", "51.0779555,-114.1283932", // Swann Mall banner lamps (furniture.ts)
]);

/** EEEL north plaza bollards are stainless posts, not the yellow default (Street View): [lat0, lat1, lon0, lon1]. */
export const STEEL_BOLLARDS = [51.0807, 51.08075, -114.1302, -114.1296];

const SETTS = 0xe4d8c6, TAR = 0xd9d8d6, EARTH = 0xd8c7a6, GRAVEL = 0xd9d3c4; // paths: paving stones, asphalt, dirt, gravel
const LOOSE = 0xcdc6b5, BARE = 0xcbb994; // roads and lots: gravel, dirt
/** Fill by kind and OSM surface tag, where that is not what the kind's own colour already stands for (asphalt roads, pale concrete
 *  paths and plazas, turf fields). Snow and leaves tell a surface by these colours (life/nature/kinds.ts, litter.ts). */
export const SURFACES: Partial<Record<MapKind, Record<string, number>>> = {
  road: { concrete: 0xcfcec9, paving_stones: 0xd0c6b8, gravel: LOOSE, fine_gravel: LOOSE, compacted: LOOSE, pebblestone: LOOSE, dirt: BARE, unpaved: BARE },
  parking: { gravel: LOOSE, compacted: LOOSE },
  path: { asphalt: TAR, "asphalt,flagstones": TAR, paving_stones: SETTS, gravel: GRAVEL, fine_gravel: GRAVEL, compacted: GRAVEL,
    dirt: EARTH, ground: EARTH, unpaved: EARTH, grass: 0xcfd9b8 },
  plaza: { paving_stones: 0xeadfcd },
  pitch: { asphalt: 0xc9cbcf, sand: 0xe6d6b0, tartan: 0xd4a48a },
  island: { grass: 0xc8d9b4 },
};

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

const TIER = 0.8, RISE = 0.42, BENCH = 0xb9bdc2; // m: depth and rise of a row of seats (usual bleacher sizes, a guess); aluminium

/** Bleachers: rows of seats rising over the mapped footprint, the lowest towards what they look at. */
export function bleachers(b: Batch, ring: Point[], at: Point, ground: Terrain) {
  const [p, q] = ring.slice(1).map((e, i): [Point, Point] => [ring[i], e]).sort((s, t) => Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]) - Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]))[0];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: Point = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = ring.length;
  const mid: Point = [ring.reduce((s, r) => s + r[0], 0) / n, ring.reduce((s, r) => s + r[1], 0) / n];
  const away = (at[0] - mid[0]) * -u[1] + (at[1] - mid[1]) * u[0] > 0 ? -1 : 1, v: Point = [-u[1] * away, u[0] * away]; // up the stand, from the field
  const us = ring.map(([x, z]) => x * u[0] + z * u[1]), vs = ring.map(([x, z]) => x * v[0] + z * v[1]);
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const to = (s: number, t: number): Point => [s * u[0] + t * v[0], s * u[1] + t * v[1]];
  const y = floor(ground, mid), rows = Math.max(2, Math.round((v1 - v0) / TIER)), d = (v1 - v0) / rows, c = linear(BENCH);
  for (let i = 0; i < rows; i++) {
    const [a, e, f, g] = [to(u0, v0 + i * d), to(u1, v0 + i * d), to(u1, v0 + (i + 1) * d), to(u0, v0 + (i + 1) * d)], top = y + RISE * (i + 1);
    face(b, [[a[0], top, a[1]], [e[0], top, e[1]], [f[0], top, f[1]], [g[0], top, g[1]]], c);
    board(b, a, e, top - RISE, top, top - RISE, top, shade(c));
    for (const [s, t] of [[a, g], [e, f], ...(i === rows - 1 ? [[g, f]] : [])]) board(b, s, t, y, top, y, top, shade(c, 0.6));
  }
}
