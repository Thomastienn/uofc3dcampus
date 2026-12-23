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
  // North-east campus census (local/objects/reports/census-ne-list.md): off the City's Sep 2026 aerial (0.09 m/px, viewed only) unless noted
  // EEEL: slate slabs, stones and slab benches in the beds along the shared street (Street View Jul 2026)
  { kind: "rock_upright", at: [51.0808149, -114.1293945], dir: 200 },
  { kind: "rock_upright", at: [51.0808266, -114.1294031], dir: 150 },
  { kind: "bench_slab", at: [51.0808293, -114.1295033], dir: 180 },
  { kind: "chair_adirondack", at: [51.0808311, -114.1295906], dir: 180 },
  { kind: "bench_slab", at: [51.0805226, -114.1298583], dir: 0 },
  { kind: "bench_slab", at: [51.0805226, -114.1298268], dir: 0 },
  // EEEL: boulders and benches read off the aerial; the benches take the look of their neighbours
  { kind: "boulder_pale", at: [51.0808428, -114.1301031], dir: 20 },
  { kind: "boulder_pale", at: [51.0808472, -114.1300759], dir: 130 },
  { kind: "boulder_pale", at: [51.0808481, -114.1300537], dir: 250 },
  { kind: "boulder", at: [51.0807384, -114.1295219], dir: 70 },
  { kind: "boulder", at: [51.0807456, -114.1295062], dir: 200 },
  { kind: "boulder", at: [51.0807501, -114.1294561], dir: 310 },
  { kind: "boulder_pale", at: [51.0808203, -114.1288062], dir: 40 },
  { kind: "boulder_pale", at: [51.0808203, -114.1287675], dir: 160 },
  { kind: "boulder_pale", at: [51.0808293, -114.1286888], dir: 280 },
  { kind: "boulder_pale", at: [51.0808311, -114.1286645], dir: 95 },
  { kind: "boulder", at: [51.0808499, -114.1292299], dir: 15 },
  { kind: "boulder", at: [51.0808508, -114.1291898], dir: 190 },
  { kind: "bench_slab", at: [51.0808302, -114.1292413], dir: 180 },
  { kind: "bench_slab", at: [51.0808356, -114.1291955], dir: 180 },
  { kind: "bench_slab", at: [51.0808356, -114.1291640], dir: 180 },
  { kind: "picnic_grey", at: [51.0808958, -114.1285371], dir: 180 },
  { kind: "bench_slab", at: [51.0808877, -114.1284984], dir: 180 },
  { kind: "waste_basket", at: [51.0809003, -114.1286043], dir: 90 },
  { kind: "bench_grey", at: [51.0806503, -114.1284769], dir: 180 },
  // Science B court: loungers, tables and a bin (Street View Jul 2026), and the electrical cabinets behind the trees
  { kind: "lounger", at: [51.0791484, -114.1294031], dir: 165 },
  { kind: "lounger", at: [51.0791457, -114.1293730], dir: 165 },
  { kind: "picnic_grey", at: [51.0791250, -114.1293344], dir: 0 },
  { kind: "picnic_grey", at: [51.0791511, -114.1293229], dir: 80 },
  { kind: "picnic_grey", at: [51.0791673, -114.1292986], dir: 80 },
  { kind: "bin_single", at: [51.0791161, -114.1293974], dir: 180 },
  { kind: "util_cabinet", at: [51.0789398, -114.1289164], dir: 240 },
  { kind: "util_cabinet", at: [51.0789281, -114.1288978], dir: 240 },
  { kind: "util_cabinet", at: [51.0789137, -114.1288777], dir: 240 },
  { kind: "util_cabinet", at: [51.0807420, -114.1282909], dir: 90 },
  // Waste bins at the loading docks: Earth Sciences, Science B, Biological Sciences (3), Professional Faculties
  { kind: "dumpster", at: [51.0800010, -114.1287661], dir: 110 },
  { kind: "rolloff", at: [51.0794983, -114.1288878], dir: 117 },
  { kind: "dumpster", at: [51.0798679, -114.1264787], dir: 210 },
  { kind: "dumpster", at: [51.0798004, -114.1262439], dir: 215 },
  { kind: "dumpster", at: [51.0798166, -114.1262067], dir: 215 },
  { kind: "dumpster", at: [51.0764370, -114.1262897], dir: 240 },
  // Social Sciences walk, Swann Mall, Scurfield and the child care path: benches, chairs and boulders
  { kind: "bench_backless", at: [51.0787365, -114.1282207], dir: 0 },
  { kind: "bench_backless", at: [51.0787320, -114.1281821], dir: 0 },
  { kind: "boulder_pale", at: [51.0788157, -114.1279001], dir: 30 },
  { kind: "boulder_pale", at: [51.0788148, -114.1278657], dir: 140 },
  { kind: "boulder_pale", at: [51.0788202, -114.1278442], dir: 260 },
  { kind: "bench_slab", at: [51.0775746, -114.1278543], dir: 153 },
  { kind: "bench_slab", at: [51.0775836, -114.1278256], dir: 153 },
  { kind: "chair_adirondack", at: [51.0778993, -114.1277770], dir: 240 },
  { kind: "chair_adirondack", at: [51.0778876, -114.1277712], dir: 240 },
  { kind: "waste_basket", at: [51.0769757, -114.1253965], dir: 150 },
  { kind: "boulder_pale", at: [51.0780692, -114.1241984], dir: 60 },
  { kind: "boulder_pale", at: [51.0780764, -114.1241826], dir: 220 },
  { kind: "bench", at: [51.0780585, -114.1244517], dir: 180 },
  // Lot 21 accessible stalls, a sign at the head of each painted one; crosswalk signs on Campus Drive (the first one's face seen, Street View Jul 2026)
  { kind: "sign_accessible", at: [51.0802240, -114.1271242], dir: 0 },
  { kind: "sign_accessible", at: [51.0802249, -114.1270770], dir: 0 },
  { kind: "sign_accessible", at: [51.0802267, -114.1270298], dir: 0 },
  { kind: "sign_crosswalk", at: [51.0801961, -114.1249470], dir: 325 },
  { kind: "sign_crosswalk", at: [51.0807933, -114.1283223], dir: 260 },
  { kind: "sign_crosswalk", at: [51.0808419, -114.1278786], dir: 80 },
  // Manhole covers and storm drains in the walks and roads
  { kind: "manhole", at: [51.0790549, -114.1293702], dir: 0 },
  { kind: "manhole", at: [51.0790495, -114.1293100], dir: 0 },
  { kind: "manhole", at: [51.0808293, -114.1305253], dir: 0 },
  { kind: "manhole", at: [51.0808886, -114.1282751], dir: 0 },
  { kind: "manhole", at: [51.0788148, -114.1277655], dir: 0 },
  { kind: "manhole", at: [51.0805810, -114.1250028], dir: 0 },
  { kind: "manhole", at: [51.0766798, -114.1253507], dir: 0 },
  { kind: "manhole", at: [51.0774038, -114.1259132], dir: 0 },
  { kind: "manhole", at: [51.0805631, -114.1285657], dir: 0 },
  { kind: "catch_basin", at: [51.0768363, -114.1254366], dir: 60 },
  { kind: "catch_basin", at: [51.0767949, -114.1255511], dir: 60 },
  { kind: "catch_basin", at: [51.0768327, -114.1256341], dir: 60 },
  { kind: "catch_basin", at: [51.0763273, -114.1262296], dir: 60 },
  { kind: "catch_basin", at: [51.0802456, -114.1285299], dir: 0 },
  // end of the north-east census
  ...UC_RACKS.map((at) => ({ kind: "bike_rack", at, dir: null })),
];

/** OSM props, gates and barriers (by their first point), surveyed lamps and LiDAR trees left out, as "lat,lon". */
export const DROPPED = new Set([
  "51.078166,-114.1311025", "51.078149,-114.1310887", // MSC picnic tables: indoor food-court seating (Street View 2018)
  "51.0767708,-114.1315113", "51.0767464,-114.131518", // the Dining Centre flagpoles, marked as lamps on the aerial
  "51.0778097,-114.1282591", "51.0779555,-114.1283932", // Swann Mall banner lamps (furniture.ts)
  // University station: railings, gates and the light pole models/STN_UNIVERSITY draws, and two wire poles LiDAR took for trees (aerial Sep 2026)
  "51.0803366,-114.1231944", "51.0803263,-114.1232282", "51.0803163,-114.1232612",
  "51.0803204,-114.1232476", "51.0803243,-114.1232348", "51.0803287,-114.1232205", "51.0803341,-114.1232025",
  "51.079654,-114.1226654", "51.080361,-114.123122", "51.079686,-114.122578",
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
