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
  { kind: "flag_canada", at: [51.077666, -114.128026], dir: 180 }, // Swann Mall, in the triangular planter (Street View)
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
  { kind: "bench_grey", at: [51.0806446, -114.1284777], dir: 180 },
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
  { kind: "dumpster", at: [51.0764415, -114.1262755], dir: 152 },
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
  // Lot 21 accessible stalls, seen painted on the Sep 2026 aerial; the plate at the head of each [inferred]
  { kind: "sign_accessible", at: [51.0802240, -114.1271242], dir: 0 },
  { kind: "sign_accessible", at: [51.0802249, -114.1270770], dir: 0 },
  { kind: "sign_accessible", at: [51.0802267, -114.1270298], dir: 0 },
  { kind: "sign_crosswalk", at: [51.0801961, -114.1249470], dir: 325 }, // Campus Drive (Street View Jul 2026)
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
  // South-west census (City aerial of Sep 2026, 0.09 m/px, unless a line names another source)
  // red Adirondack chairs on the library quad, by the Spire, Dining Centre patio, Craigie and Haskayne lawns, Crowsnest patio (facing guessed)
  { kind: "chair_adirondack", at: [51.077094, -114.131492], dir: 120 },
  { kind: "chair_adirondack", at: [51.077053, -114.131493], dir: 60 },
  { kind: "chair_adirondack", at: [51.077107, -114.131371], dir: 230 },
  { kind: "chair_adirondack", at: [51.077100, -114.131353], dir: 230 },
  { kind: "chair_adirondack", at: [51.077323, -114.131295], dir: 260 },
  { kind: "chair_adirondack", at: [51.077271, -114.131387], dir: 80 },
  { kind: "chair_adirondack", at: [51.078276, -114.135607], dir: 180 },
  { kind: "chair_adirondack", at: [51.078276, -114.135591], dir: 180 },
  { kind: "chair_adirondack", at: [51.075440, -114.133753], dir: 75 },
  { kind: "chair_adirondack", at: [51.075427, -114.133749], dir: 75 },
  { kind: "chair_adirondack", at: [51.075447, -114.133792], dir: 20 },
  { kind: "chair_adirondack", at: [51.075341, -114.133484], dir: 230 },
  { kind: "chair_adirondack", at: [51.075316, -114.133507], dir: 15 },
  { kind: "chair_adirondack", at: [51.075314, -114.133491], dir: 15 },
  { kind: "chair_adirondack", at: [51.075311, -114.133477], dir: 15 },
  { kind: "chair_adirondack", at: [51.076279, -114.130485], dir: 200 },
  { kind: "chair_adirondack", at: [51.076466, -114.128750], dir: 200 },
  { kind: "chair_adirondack", at: [51.078912, -114.135256], dir: 270 },
  { kind: "chair_adirondack", at: [51.078902, -114.135273], dir: 0 },
  // Mac Hall west doors (Street View Jul 2026): two letter boxes, grit box, bins; round planter on the south plaza
  { kind: "mailbox_red", at: [51.078531, -114.132110], dir: 280 },
  { kind: "mailbox_red", at: [51.078540, -114.132107], dir: 280 },
  { kind: "grit_box", at: [51.078523, -114.132123], dir: 280 },
  { kind: "waste_basket", at: [51.078502, -114.132196], dir: 345 },
  { kind: "planter_drum", at: [51.077800, -114.131502], dir: 180 },
  // electrical cabinet beside the Mac Hall parkade ramp
  { kind: "cabinet_green", at: [51.078822, -114.133007], dir: 240 },
  // Lot 10 and Kinesiology B west (Street View Jul 2026): pay machine with its bollard, bench and bin under the trees (about 2 m)
  { kind: "pay_kiosk", at: [51.078433, -114.134289], dir: 30 },
  { kind: "bollard", at: [51.078440, -114.134296], dir: null },
  { kind: "bench", at: [51.078459, -114.134160], dir: 235 },
  { kind: "bin_single", at: [51.078470, -114.134171], dir: 235 },
  // University Court: fire lane sign at the crosswalk, scooters parked at Global Village (Street View Jul 2026)
  { kind: "sign_fire_lane", at: [51.076523, -114.133742], dir: 230 },
  { kind: "scooter", at: [51.076261, -114.133199], dir: 15 },
  { kind: "scooter", at: [51.076263, -114.133209], dir: 15 },
  { kind: "scooter", at: [51.076264, -114.133224], dir: 15 },
  { kind: "scooter", at: [51.076259, -114.133188], dir: 15 },
  // Outdoor Centre boat yard
  { kind: "boat_rack", at: [51.076930, -114.133912], dir: 60 },
  { kind: "boat_rack", at: [51.076889, -114.133884], dir: 60 },
  { kind: "boat_rack", at: [51.076882, -114.133994], dir: 155 },
  // dumpsters: Rundle, Reeve Theatre lot, Art Parkade west, Craigie and MacKimmie service lane, Dining Centre dock
  { kind: "dumpster", at: [51.075003, -114.134432], dir: 250 },
  { kind: "dumpster", at: [51.074911, -114.134495], dir: 295 },
  { kind: "dumpster", at: [51.074931, -114.134463], dir: 290 },
  { kind: "dumpster", at: [51.074934, -114.134419], dir: 290 },
  { kind: "dumpster", at: [51.076069, -114.131220], dir: 235 },
  { kind: "dumpster", at: [51.076047, -114.131184], dir: 235 },
  { kind: "dumpster", at: [51.075362, -114.131105], dir: 215 },
  { kind: "dumpster", at: [51.075351, -114.131066], dir: 235 },
  { kind: "dumpster", at: [51.076800, -114.129860], dir: 60 },
  { kind: "dumpster", at: [51.075848, -114.132949], dir: 105 },
  { kind: "dumpster_grey", at: [51.076933, -114.129585], dir: 155 },
  { kind: "dumpster_grey", at: [51.076946, -114.129543], dir: 155 },
  { kind: "dumpster_grey", at: [51.076900, -114.129695], dir: 155 },
  // Hawkings Field team shelters; Field 5 stands and shelter; bins beside them (kind guessed from their shadows)
  { kind: "player_shelter", at: [51.077505, -114.140209], dir: 180 },
  { kind: "player_shelter", at: [51.077505, -114.140013], dir: 180 },
  { kind: "player_shelter", at: [51.077836, -114.138035], dir: 156 },
  { kind: "bleacher_small", at: [51.077790, -114.138188], dir: 157 },
  { kind: "bleacher_small", at: [51.077698, -114.138566], dir: 155 },
  { kind: "bin_single", at: [51.077518, -114.140510], dir: 180 },
  { kind: "bin_single", at: [51.077543, -114.139609], dir: 180 },
  { kind: "bin_single", at: [51.077512, -114.139452], dir: 180 },
  { kind: "bin_single", at: [51.077697, -114.138504], dir: 155 },
  // Oval terrace table, Crowsnest rack
  { kind: "picnic_table", at: [51.077479, -114.135242], dir: 150 },
  { kind: "bike_rack", at: [51.079153, -114.135395], dir: 90 },
];

/** The asphalt under the four tennis and six half basketball courts behind the residences, off the same aerial: OSM has the tennis courts only. */
export const COURT_SLAB: { kind: MapKind; rings: number[][][]; tags: Record<string, string> } = { kind: "pitch", tags: { surface: "asphalt" }, rings: [[
  [51.076908, -114.137741], [51.076908, -114.137177], [51.076372, -114.137172], [51.076372, -114.13774], [51.076908, -114.137741]]] };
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

/** OSM props, gates and barriers (by their first point) and surveyed lamps left out, as "lat,lon". */
export const DROPPED = new Set([
  "51.075136,-114.1310526", "51.0751654,-114.1310774", // two bumps into the Art Parkade: one bar right across (paint/strokes.ts bump)
  "51.0795732,-114.1244142", // no lamp but the board by Campus Drive (details/seen/northeast.ts)
  "51.078166,-114.1311025", "51.078149,-114.1310887", // MSC picnic tables: indoor food-court seating (Street View 2018)
  // the hedges of Lots 11 and 12: beds of shrubs between two kerbs (patches/beds.ts)
  "51.0809295,-114.1353111", "51.080735,-114.1352966", "51.0805436,-114.1353095", "51.0803472,-114.1353047", "51.0801563,-114.1353096", "51.0799659,-114.1353064", "51.0797663,-114.1353177",
  "51.0807401,-114.1369305", "51.0805406,-114.1369305", "51.0803499,-114.1369492", "51.0801504,-114.1369538", "51.0799568,-114.1369585", "51.0797602,-114.1369585", "51.0795607,-114.1369538",
  "51.0767708,-114.1315113", "51.0767464,-114.131518", // the Dining Centre flagpoles, marked as lamps on the aerial
  "51.0778097,-114.1282591", "51.0779555,-114.1283932", // Swann Mall banner lamps (furniture.ts)
  // University station: railings, gates and the light pole models/STN_UNIVERSITY draws
  "51.0803366,-114.1231944", "51.0803263,-114.1232282", "51.0803163,-114.1232612",
  "51.0803204,-114.1232476", "51.0803243,-114.1232348", "51.0803287,-114.1232205", "51.0803341,-114.1232025",
  "51.079654,-114.1226654",
  // light masts of Fields 2 and 4, taken for street lights on the aerial (details/seen/oval.ts, models/SPT_FIELD_4)
  "51.0771297,-114.1380492", "51.0767952,-114.1383617", "51.0762669,-114.1383684", "51.0762644,-114.137895",
  "51.0778779,-114.1275966", // stems of the Garden of Learning sculpture, taken for a lamp on the aerial
  "51.0776698,-114.1279534", "51.0774036,-114.1261375", // shadows of two fingerposts, taken for a road light and a lamp
  "51.0762695,-114.1281411", // a low post at the entry of lot 10, taken for a road light
  "51.0749558,-114.1281317", // a south entrance flagpole, marked as a road light on the aerial
  // south-west: no light stands there on the 2026 aerial (the first two), or its foot or arm is elsewhere (details/seen/southwest.ts)
  "51.0756779,-114.1380626", "51.0755111,-114.1376509", "51.0759299,-114.1367188", "51.0759484,-114.1319861", "51.0758119,-114.1319793",
  "51.0756729,-114.1318452", "51.0749592,-114.1353562", "51.0746668,-114.135548", "51.0752802,-114.1318426", "51.0751538,-114.1316494",
  "51.074516,-114.1318184", "51.0745168,-114.1314711",
  // guideposts that are the gate pylons of models/STR_SIGNS
  "51.0748845,-114.127019", "51.07453,-114.1311392", "51.0745134,-114.1323752", "51.0745263,-114.1353891",
  "51.0745015,-114.138294", "51.0744957,-114.136249", "51.0745623,-114.1404577",
  // Lots 11 and 12 and Collegiate Place: path lamps where the City's aerial has tall road lights, metres off (details/seen/northwest.ts has them)
  "51.0807339,-114.1345691", "51.0807345,-114.1349486", "51.0803462,-114.1345436", "51.0803467,-114.1349499", "51.079961,-114.1345423",
  "51.0799636,-114.1349486", "51.0807072,-114.1343587", "51.0799275,-114.134225", "51.0802323,-114.1342114", "51.0797096,-114.1342539",
  "51.0807401,-114.1354367", "51.0804772,-114.1354461",
  "51.0803904,-114.1374967", "51.0799759,-114.1374993", // Collegiate Boulevard median: two road lights marked 2 m off its middle
]);

/** EEEL north plaza bollards are stainless posts, not the yellow default (Street View): [lat0, lat1, lon0, lon1]. */
export const STEEL_BOLLARDS = [51.0807, 51.08075, -114.1302, -114.1296];

const SETTS = 0xe4d8c6, TAR = 0xd9d8d6, EARTH = 0xd8c7a6, GRAVEL = 0xd9d3c4; // paths: paving stones, asphalt, dirt, gravel
const LOOSE = 0xcdc6b5, PACKED = 0x9a9484, BARE = 0xcbb994; // roads and lots: gravel, gravel driven hard and dark (Lot 11, our own tag), dirt
/** Fill by kind and OSM surface tag, where that is not what the kind's own colour already stands for (asphalt roads, pale concrete
 *  paths and plazas, grass fields). Snow and leaves tell a surface by these colours (life/nature/kinds.ts, litter.ts). */
export const SURFACES: Partial<Record<MapKind, Record<string, number>>> = {
  road: { concrete: 0xcfcec9, paving_stones: 0xd0c6b8, gravel: LOOSE, packed: PACKED, fine_gravel: LOOSE, compacted: LOOSE, pebblestone: LOOSE, dirt: BARE, unpaved: BARE },
  parking: { gravel: LOOSE, compacted: LOOSE },
  path: { asphalt: TAR, "asphalt,flagstones": TAR, paving_stones: SETTS, gravel: GRAVEL, fine_gravel: GRAVEL, compacted: GRAVEL,
    dirt: EARTH, ground: EARTH, unpaved: EARTH, grass: 0xcfd9b8 },
  plaza: { paving_stones: 0xeadfcd },
  pitch: { artificial_turf: 0xb2c98a, asphalt: 0xc9cbcf, sand: 0xe6d6b0, tartan: 0xd4a48a, acrylic: 0x97b488 }, // acrylic: hard, though green (life/nature/kinds.ts GREEN)
  island: { grass: 0xc8d9b4, gravel: LOOSE, mulch: 0xa1978a },
  bed: { gravel: LOOSE },
};

/** OSM plaza areas paved buff: a plain fill, and the ground's shader lays the bands on it (life/nature/ground/bands.ts). */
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

/** Which stops each bus stop model stands at. */
export const STOP_MODELS: Record<string, (s: { shelter: boolean; bench: boolean; post?: boolean }) => boolean> = {
  bus_shelter: (s) => s.shelter && !s.post,
  shelter_bench: (s) => s.shelter && s.bench && !s.post,
  bus_sign: (s) => !s.shelter && !s.post,
  stop_post: (s) => !!s.post,
};
