// What the City aerial of Sep 2026 and photos show in the quad of the campus (x -240..60, z -100..200), on top of the four first files.
// Sources: models/_details/refpack/quad.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a fourth number is `up`. */
const spots = (kind: DetailKind, ...at: [number, number, number, number?][]): Spot[] => at.map(([x, z, dir, up]) => ({ kind, at: [x, z], dir, ...(up && { up }) }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const QUAD_FURNITURE: Item[] = [
  // Mac Hall's south plaza: seven plank benches on white blocks in one row at the top of the seat steps, a smokers' post, the bins by the entrance
  ...put("bench_slab", [-102, 32.2, 150], [-100.1, 31.1, 150], [-98.3, 30, 150], [-96.4, 29, 150], [-94.5, 27.9, 150], [-92.7, 26.8, 150], [-90.8, 25.7, 150]),
  ...put("ash_post", [-101.5, 28.6, 150]),
  ...put("bin_twin", [-111.7, 23.6, 130]),
  // the raised round bed in front of the Student Centre's north door
  ...put("planter_drum", [-154.3, -65.2, 0]),
  // two flat stones beside the walk north of the Student Centre
  ...put("boulder_pale", [-117.9, -85.8, 70], [-115.6, -86.3, 100]),
  // two white blocks across the court behind MacEwan Hall
  ...put("stone_block", [-53.1, -89.6, 90], [-50.8, -90.3, 90]),
  // the second barrier at the builders' yard
  ...put("jersey_barrier", [-225.6, -108.3, 342]),
  // patio at the Student Centre's southwest corner: a lamp and a round rock
  ...put("lamp", [-155.5, 24.7, 0]),
  ...put("boulder", [-156.5, 21.5, 0]),
  // the Digital Library's west square: slab benches by the small bed, before the hedge and along the theatre wall
  ...put("bench_slab", [-24.7, 60.7, 180], [-22.4, 60.7, 180], [-36.5, 52.9, 193], [-33.5, 53.7, 193], [-30, 54.6, 193], [-23.6, 78.3, 326], [-25.7, 79.7, 326]),
  // north court of MacEwan Hall: bins in a row, a grit box, a smokers' post at the end of the low wall
  ...put("waste_basket", [-49.7, -85, 270], [-49.7, -86.1, 270]), ...put("grit_box", [-49.4, -88, 270]), ...put("ash_post", [-55.6, -92.4, 0]),
  // nook on the Student Centre's north side: picnic tables and a row of red chairs at the glass
  ...put("picnic_table", [-111.1, -65.4, 60], [-111.4, -67.9, 60]),
  ...put("chair_adirondack", [-130.7, -64.4, 330], [-129.5, -65.1, 330], [-128.3, -65.8, 330], [-127.1, -66.5, 330]),
  // grit boxes by the walk south of the Student Centre and at Science B's north front, and the long bench there
  ...put("grit_box", [-110.7, 38.6, 105], [-16.1, -275.9, 0]), ...put("bench_slab", [-3.6, -279, 0]),
  // the tall lamp over the service way to MacEwan Hall
  ...put("road_lamp_black", [-16.9, -45.4, 130]),
  // a second red chair on the lawn east of the Dining Centre
  ...put("chair_adirondack", [-32.5, 190, 205]),
];

/** Kinds of models/_details, world metres. */
export const QUAD: Spot[] = [
  // the plants in the round raised bed before the Student Centre's north door, low ones; patches/beds.ts has the tall
  ...spots("bed_green", [-154.3, -65.2, 20, 0.5]),
  // on the ground
  ...spots("board_slate", [57.4, 200, 59]),   // lawn by the residences' drop-off, lengthwise along 150 degrees
  ...spots("bench_curved", [-116, -78, 95]),   // white arc on the lawn north of the Student Centre
  ...spots("curb_yellow", [-184.3, -71.2, 31], [-186.4, -72.5, 335], [-155.5, -80.3, 328], [-167.2, -75.9, 46]),   // ends of the painted islands, lot west of Mac Hall
  ...spots("sign_blank", [-180.9, -76.8, 130], [-171.1, -75.5, 180], [-168.9, -74.4, 180], [-166.2, -78, 180], [-186.6, -72.3, 300]),   // signs on the islands there; what they say is not known
  ...spots("table_terrace", [-39.3, -23.5, 330], [-37.4, -24.5, 330]),   // two long tables end to end in Mac Hall's south garden
  ...spots("pallet_stack", [-38.5, -30.6, 330]),   // boards by the wall there
  ...spots("tree_grate", [32.7, 146.2, 60], [34.2, 148.8, 60], [33, 151.5, 60], [36.6, 150.3, 60], [35, 155.8, 60]),   // tree squares in the paving
  ...spots("tub_concrete", [49, 169.9, 0], [50.1, 169.9, 0]),   // pair of tubs at the door behind it

  ...spots("box_red", [-20.1, -35.8, 115]),   // the red utility box among the trees by MacEwan Hall's service way

  // two small buildings no map has: in the Physical Plant yard and among the trees north of 24 Avenue
  ...spots("hut_gable", [-222, -178.5, 186]),
  ...spots("hut_flat", [-126.8, 376.8, 180]),

  // Kinesiology, roof terrace on the link: tables with chairs
  ...spots("cafe_set", [-196.9, -22.7, 60, 3.55], [-195.9, -19.9, 330, 3.55], [-195.2, -18, 60, 3.55]),
  // Kinesiology A and B: three long beige air handlers among the ducts, as three units each, then the white casings west and north of them
  ...spots("roof_unit", [-200.7, 106, 240], [-199.7, 108.5, 240], [-198.1, 110.6, 240], [-186, 99.9, 330], [-188.3, 101.3, 330], [-190.4, 103.3, 330],
    [-177, 80.8, 60], [-175.1, 83.1, 60], [-173.8, 85.4, 60], [-235.9, 76, 240], [-234, 76.6, 240], [-233.7, 73.4, 240],
    [-210.9, 33.6, 240], [-209.6, 35.9, 240], [-208.4, 38.2, 240]),
  ...spots("roof_pipes", [-232.8, 69.8, 330]),
  ...spots("roof_fan", [-226.3, 30.9, 0], [-222.6, 28.3, 0], [-228.4, 42.2, 0], [-200.1, 11.3, 0]),
  ...spots("roof_vent", [-223.7, 36, 0], [-229.4, 39.4, 0], [-218.4, 36.5, 0], [-216.9, 39.3, 0], [-219.2, 42.3, 0], [-213.5, 43, 0], [-211, 41.9, 0],
    [-202.3, 40, 0], [-200.3, 39.7, 0], [-202.3, 27.3, 0], [-201.4, 29, 0], [-182.3, 37.1, 0], [-180.9, 36.6, 0], [-192.1, 61.2, 0], [-194.2, 63.8, 0],
    [-230.5, 76.9, 0], [-215.9, 88.7, 0], [-218.4, 95.1, 0], [-223.7, 98.7, 0], [-197.1, 75, 0], [-200.2, 91, 0], [-178.4, 90, 0],
    [-225.9, -37.2, 0], [-206.8, -14.6, 0], [-196, 3.7, 0], [-219.7, 17.3, 0]),

  // Student Centre: the cluster north of the glass pyramid, the hatch with its rail, and the small pipes along the roofs
  ...spots("roof_unit", [-91.1, -64.9, 240], [-66.3, -32, 330]),
  ...spots("roof_fan", [-87.7, -63.8, 0], [-82.9, -68.7, 0], [-91.2, -60.1, 0], [-89.5, -60.2, 0], [-70.1, -73.9, 0], [-66.6, -74.5, 0], [-62.3, -39.5, 0]),
  ...spots("roof_hatch", [-122.3, -29.3, 150]),
  ...spots("roof_vent", [-91.9, -61.2, 0], [-94.6, -62.7, 0], [-88.4, -59.8, 0], [-90.2, -59.2, 0], [-92.1, -63.8, 0], [-65.2, -76.9, 0], [-66.6, -39.7, 0],
    [-154.7, -18.4, 0], [-151.5, -45.2, 0], [-137.5, -53.2, 0], [-121.5, -37.9, 0], [-115.5, -29, 0], [-119.8, -23.7, 0], [-145.3, -23.4, 0], [-132.3, 0, 0],
    [-95.6, -52.5, 0], [-109.6, -11.4, 0]),
  // MacEwan Hall and the theatre wing east of it
  ...spots("roof_duct", [-76.3, -71.2, 330], [-51.9, -76.7, 245]),
  ...spots("roof_fan", [-49.4, -75.9, 0], [21.1, -86.1, 0]),
  ...spots("roof_vent", [-33.6, -66.3, 0], [-48.1, -35.2, 0], [1.8, -89.9, 0], [26, -56.7, 0]),

  // the long building east of the plaza: pipes and skylights between its big white ducts
  ...spots("roof_fan", [-27.2, 26.8, 0], [5.1, 65.4, 0]),
  ...spots("roof_skylight", [7.9, 65.7, 60], [2.7, 67.8, 60], [9.2, 68.6, 60]),
  ...spots("roof_vent", [-38.2, 37.2, 0], [-44.9, 26.5, 0], [-35.2, 46.2, 0], [-25.7, 48.2, 0], [-29.8, 18.7, 0], [6.3, 15.3, 0],
    [13.5, 64.4, 0], [16.1, 63.9, 0], [19.5, 59.4, 0], [7.3, 70.1, 0], [14.2, 68.7, 0], [0, 78, 0], [2.6, 78, 0], [-6, 86, 0], [-6.3, 75.7, 0],
    [20.5, 114.1, 0], [28.6, 107.8, 0], [33.5, 112.2, 0], [40.6, 97.4, 0], [41.8, 93.9, 0], [42.2, 103, 0], [1.7, 93.6, 0], [3.8, 94.2, 0], [7.4, 107.5, 0], [10.3, 112.5, 0]),
  ...spots("roof_vent", [-49.8, 116.3, 0], [-36.5, 166.8, 0]),   // residences
];
