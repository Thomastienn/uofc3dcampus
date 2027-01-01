// What photos and aerials show on the centre of the main campus. Sources: models/_details/refpack/centre.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a fourth number is `up`. */
const spots = (kind: DetailKind, ...at: [number, number, number, number?][]): Spot[] => at.map(([x, z, dir, up]) => ({ kind, at: [x, z], dir, ...(up && { up }) }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const CENTRE_FURNITURE: Item[] = [
  // Education tower, north-west patio: red tables with their chairs
  ...put("table_red", [268.7, 85.4, 332], [264.8, 87.9, 332], [260.8, 89.7, 332], [268.8, 89, 332], [272.6, 83.8, 332], [272.2, 87, 332],
    [257.9, 92.2, 332], [255.1, 93.3, 332], [259, 95, 332]),
  // Swann Mall: the curved seat wall of stone blocks along the walk, in three runs
  ...put("stone_block", [108.2, -50.4, 325], [109, -50.9, 330], [109.9, -51.3, 335], [110.8, -51.5, 345], [111.7, -51.6, 0], [112.5, -51.5, 5],
    [117.1, -51.9, 350], [118, -52, 350], [118.9, -52.2, 345], [119.8, -52.5, 340], [120.7, -52.8, 340], [121.5, -53.1, 335], [122.3, -53.6, 330],
    [123.1, -54.1, 325], [123.8, -54.7, 315], [124.4, -55.4, 310], [124.9, -56.1, 300], [125.2, -56.9, 290], [125.4, -57.8, 275], [125.4, -58.7, 265],
    [125.6, -59.9, 325], [126.4, -60.4, 330], [127.2, -60.8, 335], [128, -61.2, 335]),
  ...put("info_board", [120.3, -57.2, 335], [-156.5, 69.1, 30], [394.6, 101, 330]),   // free-standing directories
  ...put("guidepost", [105.4, -46.6, 0], [141.9, 41.9, 0], [270.5, 67.2, 0]),
  // Swann Mall, round the Canadian flag: concrete seat walls with slatted seats
  ...put("bench_block", [136.2, 33.5, 194], [138.7, 34.1, 194], [141.2, 34.7, 194], [140.9, 40.3, 315], [129.2, 39, 62], [130.2, 40.9, 62]),
  ...put("grit_box", [142.2, 62, 60], [196.5, 36.2, 62]),
  ...put("bench_backless", [125.8, -84, 185], [128.9, -83.6, 185], [107.3, 26.1, 184]),
  ...put("bin_single", [109.4, 25.7, 184]),
  // lawn south of Science A, its two gravel paths crossing at a flat stone
  ...put("boulder", [65.3, -73.7, 20], [65.6, -66.5, 340], [62.1, -70.1, 0]),
  ...put("boulder_pale", [57.3, -74.7, 80], [55.4, -78, 30]),
  // south end of the walk between the library and MacKimmie Tower
  ...put("bollard", [65.8, 90.9, 0], [68, 91.4, 0], [70.3, 92, 0]),
  // drop-off between Scurfield and Mathison Halls: a row of rocks along the kerb, a double row of bike stands
  ...put("boulder", [411.8, 95.7, 60], [408.3, 98, 30], [405.4, 99.6, 50], [403.1, 102.7, 20], [401.7, 106.6, 0]),
  ...put("bike_rack", [403.3, 85.1, 242], [405.2, 88.7, 242]),
  // loading yard east of Professional Faculties: three waste containers side by side, a picnic table by the wall
  ...put("rolloff", [275.9, 43.1, 222], [279.5, 42.2, 222], [283, 41.5, 222]),
  ...put("picnic_grey", [271.7, 29.4, 310]),
  ...put("planter_round", [-141.6, -70, 0], [-115, 28.4, 0]),
  ...put("manhole", [-73.9, 101, 0], [1.1, -22.6, 0], [68.6, 106.3, 0], [163.1, 123.6, 0], [49.5, -27.2, 0]),
  ...put("catch_basin", [-50.4, -3.6, 60], [144.3, 75.9, 60], [123.4, -56.1, 60]),
];

/** MacEwan Student Centre's two terraces stand on roofs 4.5 m and 8.9 m over its ground floor; `up` counts from the drawn ground under them. */
export const CENTRE: Spot[] = [
  ...spots("umbrella_table", [-86.3, -30.3, 0, 4.51], [-84.8, -27.4, 0, 4.51], [-83, -24.3, 0, 4.51], [-81.6, -22.4, 0, 4.51], [-79.8, -18.2, 0, 5.48], [-78.6, -16.2, 0, 5.65]),
  ...spots("table_terrace", [-82.7, -30.8, 330, 4.51], [-79.6, -25.2, 330, 5.07], [-74.2, -19, 330, 5.16]),
  ...spots("cafe_set", [-90.4, -23, 62, 8.9], [-89.4, -21.2, 332, 8.9], [-88.8, -19.5, 62, 8.9], [-87.4, -17.8, 332, 8.9], [-85.8, -15.5, 62, 8.9],
    [-85.1, -14, 332, 8.9], [-85.1, -12.3, 62, 8.9]),
  ...spots("seat_flag", [138.55, 37.65, 180]),
  // bike parking at the Kinesiology east entrance, each beside its stand
  ...spots("bike_upright", [-165.5, 71.8, 152], [-164.1, 71.1, 332], [-162.8, 70.3, 152], [-161.4, 69.6, 152], [-161.4, 72.6, 332], [-160.1, 71.9, 152],
    [-160.6, 76.1, 152], [-159.3, 75.4, 332], [-158, 74.7, 152], [-160.6, 78.6, 332], [-157.8, 77.1, 152], [-155.7, 76, 152]),
  ...spots("bike_drop", [-163.5, 70.7, 152], [-162.1, 70, 332], [-159.4, 71.6, 332], [-161.3, 76.5, 332], [-158.6, 75.1, 152],
    [-156.7, 74, 332], [-159.9, 78.2, 152], [-157.1, 76.7, 332]),
  ...spots("lid_square", [-14.3, -48.1, 60], [65.4, 94, 60], [55.7, 111.7, 30], [138.2, 100.5, 0]),
  // roofs: the tall exhaust fans of Professional Faculties, Administration, Kinesiology, MacEwan Hall and the Student Centre
  ...spots("roof_fan", [204.7, 66.9, 0, 17.74], [218.4, 58.3, 0, 19.04], [225.8, 66.1, 0, 19.04], [251.6, 37.1, 0, 19.14], [208.9, 25.7, 0, 8.65], [232.1, 12.6, 0, 8.65],
    [-163.2, 104.4, 0, 10.8], [-160, 109.6, 0, 10.8], [-35.5, -92.2, 0, 11.05], [-142.7, -42.3, 0, 16.1]),
  // the row of white vents along the long roof edge of Professional Faculties
  ...spots("roof_vent", [218.9, 82, 0, 13.34], [216.8, 83.6, 0, 13.34], [214.9, 85.6, 0, 13.34], [213, 87.3, 0, 13.34], [210.9, 89.2, 0, 13.34], [209.2, 91, 0, 13.34],
    [207.3, 93, 0, 13.34], [205.3, 94.8, 0, 13.34], [204, 96.4, 0, 13.34], [202, 98.3, 0, 13.34]),
];
