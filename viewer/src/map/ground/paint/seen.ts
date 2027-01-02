// Road paint read off the 2026 Esri aerials (9 cm a pixel), for what the OSM tags leave out. Positions in world metres. Pure data.
import type { Point } from "../../../../../schema/floorplan";

export type Centre = "none" | "broken" | "solid" | "double";
/** A red kerb, a fire lane: the side of the way as drawn, from one point to another (else all along). */
interface Red { side: "left" | "right"; from?: Point; to?: Point }
/** By OSM way: how its middle is painted; its red kerbs; plain: none of the lines its tags tell of. */
export const SEEN: Record<string, { centre?: Centre; red?: Red[]; plain?: boolean }> = {
  "way/4609300": { centre: "broken" }, // University Court
  "way/19149630": { centre: "broken" }, // the lane with two speed bumps, east side
  "way/26787070": { centre: "none" },
  "way/605119735": { centre: "none", red: [{ side: "left", from: [-272.5, 160], to: [-302, 61] }] }, // University Court; round its turning circle: STROKES
  "way/458251444": { centre: "none" }, // Campus Drive past Campus Gate
  "way/4928396": { centre: "solid" }, // Campus Gate
  "way/458251441": { centre: "double" },
  "way/458251442": { centre: "double" },
  "way/177363927": { centre: "solid" }, // Physical Plant Road
  "way/18988493": { centre: "solid" }, // 24 Street
  "way/4609303": { centre: "solid" }, // University Gate
  "way/533934368": { centre: "none", red: [{ side: "left" }] },
  "way/95030939": { centre: "solid" }, // University Way
  "way/4790311": { centre: "broken" }, // Unwin Road
  "way/4822821": { centre: "broken" }, // 23 Avenue
  "way/199427804": { centre: "solid" }, // 37 Street
  "way/197731364": { centre: "solid" },
  "way/248422230": { centre: "solid" }, // University Avenue
  "way/476594741": { centre: "solid" },
  "way/53187908": { centre: "double" }, // 40 Avenue
  "way/1458949989": { centre: "double" },
  "way/828524244": { centre: "double" }, // Brentwood Road
  "way/1001862040": { centre: "double" },
  "way/1270576381": { centre: "double" },
  "way/1270576382": { centre: "double" },
  "way/1270576383": { centre: "double" },
  "way/272968564": { red: [{ side: "right", from: [-147, -74], to: [-222, -84] }, { side: "left", from: [-176.3, -111.7], to: [-156, -112.3] }] }, // MacEwan Hall loop; its wide east end: RED_KERBS
  // University Drive and the loop north of the sciences: painted by strokes.ts
  "way/4970234": { plain: true }, "way/196471983": { plain: true }, "way/272968560": { plain: true }, "way/196471959": { plain: true }, "way/476594742": { plain: true }, "way/1323546552": { plain: true },
  "way/35961874": { centre: "none", red: [{ side: "right" }] }, // 500 Campus Place
};

/** Red kerbs where patches/checked.ts makes the road wider than its way: their stones alone wear the paint. */
export const RED_KERBS: Point[][] = [
  // the wide east end of the MacEwan Hall loop, outer and inner kerb
  [[-149, -121.6], [-142.6, -118.8], [-136.1, -114.4], [-131.2, -108.9], [-127.5, -103.4], [-126.7, -98.5], [-127.4, -93.6], [-129.2, -88.1], [-132.6, -84.4], [-140.1, -77.9], [-146, -74.4]],
  [[-156, -113.5], [-153.2, -113.2], [-147.4, -110.2], [-142.8, -106.1], [-140.3, -101.9], [-139.8, -97.5], [-140.7, -92.4], [-143.4, -87.3], [-148.2, -83.4], [-152.7, -81]],
  // the turning circle by Yamnuska Hall
  [[-91.5, 137], [-90.6, 140], [-89.1, 143.5], [-86.9, 147.8], [-84.8, 151.7]],
];

/** Arrows no turn:lanes tag gives: where, bearing traffic goes (degrees), OSM turn value, colour. */
export const ARROWS: [x: number, z: number, bearing: number, turn: string, color: "white" | "yellow"][] = [
  // MacEwan Hall loop
  [-146.6, -113.7, 290, "through", "white"], [-137.8, -93.5, 10, "through", "white"], [-159.4, -70.3, 55, "through", "white"],
  [-174.8, -63.8, 80, "through", "white"], [-197.9, -71.1, 115, "through;slight_left", "white"], [-218.3, -85, 125, "through", "white"], [-211.5, -99.1, 270, "through", "white"],
  [-188.1, -76.2, 60, "through", "white"], [-162.8, -77.3, 120, "through", "white"],
  // Campus Drive south of the bus terminal, and the car park beside it
  [162.8, 262.7, 150, "through", "white"], [165.8, 259.3, 335, "right", "white"], [175.4, 276.2, 335, "right", "white"], [157.5, 232.7, 340, "through", "yellow"], [146.5, 214, 340, "through", "yellow"],
  // the rest of the campus, off the city's aerial of September 2026
  [-513.8, -323, 0, "right", "white"], [-513.8, -295.5, 0, "right", "white"], [-536.6, -155, 177, "right", "white"], [-532.6, -131.5, 165, "right", "white"], [-526.3, -155.5, 175, "left", "white"], [-522.3, -133.5, 160, "left", "white"],
  [-555.2, -180.4, 70, "through", "yellow"], [-562.6, -173.8, 0, "through", "yellow"], [-589.2, -140.7, 270, "through", "yellow"], [-563, -120, 45, "through", "yellow"], [-668.86, -146.71, 180, "through", "yellow"],
  [-644, -141.43, 270, "through", "yellow"], [-645.14, -118.43, 90, "through", "yellow"], [-606.43, -118.71, 70, "through", "yellow"], [-619.57, -110.43, 180, "through", "yellow"], [-614.29, -110.43, 180, "through", "yellow"],
  [-609.14, -110.71, 0, "through", "yellow"], [-489.69, -251.08, 180, "through", "yellow"], [-489.85, -207.38, 180, "through", "yellow"], [-490.77, -179.08, 180, "through", "yellow"], [-467.69, -184.92, 270, "through", "yellow"],
  [-427.38, -184.62, 270, "through", "yellow"], [-402.77, -293.85, 0, "through", "yellow"], [-403.23, -250.77, 0, "through", "yellow"], [-403.54, -206.62, 0, "through", "yellow"], [-406.89, -165, 0, "through", "yellow"],
  [-415, -163.56, 105, "right", "yellow"], [-411.11, -142, 80, "left;right", "yellow"], [-438.89, -142.44, 265, "through", "yellow"], [-460.89, -137.22, 250, "through", "yellow"], [-457.22, -132.78, 75, "through", "yellow"],
  [-438.22, -137.22, 78, "through", "yellow"], [-488.67, -125.11, 250, "through", "yellow"], [-483.33, -124.11, 100, "through", "yellow"], [-490.2, -85, 305, "left", "white"], [-482, -78.5, 300, "left", "white"],
  [-553.8, -89, 242, "right", "white"], [-551.8, -86.3, 242, "through", "white"], [-569, -80, 242, "right", "white"], [-567.5, -77.2, 242, "through", "white"], [-584, -73.3, 242, "right", "white"],
  [-582.3, -70, 242, "through", "white"], [-281.3, -85, 75, "right", "white"], [-271.7, -87.5, 75, "right", "white"], [-239.5, -92, 85, "through", "white"], [-230.3, -93.5, 85, "through", "white"],
  [-211.3, -95.3, 90, "through", "white"], [-306, -191, 180, "through", "yellow"], [-303, -293.8, 180, "through", "yellow"], [-304.8, -266.5, 180, "through", "yellow"], [-305.9, -228.7, 180, "through", "yellow"],
  [-208, -109, 285, "through", "white"], [-219.5, -107.3, 285, "through", "white"], [-194.7, -356.7, 270, "through", "white"], [-221, -346, 225, "through", "white"], [-233, -331.8, 215, "through", "white"],
  [-245.7, -315.5, 212, "through", "white"], [-241, -311, 65, "through", "white"], [-222, -313, 90, "through", "white"], [-202.8, -313, 90, "through", "white"], [124.5, 178.5, 335, "through", "yellow"],
  [128.5, 195.5, 0, "through", "yellow"], [133, 193.7, 335, "through", "yellow"], [107.7, 209.7, 60, "through", "yellow"], [116.5, 229.5, 240, "through", "yellow"], [82.7, 233.2, 335, "through", "yellow"],
  [153.3, 235.2, 350, "through", "yellow"], [134, 252.7, 55, "through", "white"], [136, 256, 60, "through", "white"], [115, 271.5, 50, "through", "white"], [86.2, 284.5, 100, "through", "white"],
  [97, 287.7, 60, "through", "white"], [-151, 254.8, 150, "through", "yellow"], [-115.7, 241.2, 290, "through", "yellow"], [-118, 245.5, 65, "through", "yellow"], [57.2, 206.2, 245, "right", "white"],
  [75, 273.2, 330, "left", "white"], [-97, 363, 172, "right", "white"], [-93.8, 361.8, 172, "left", "white"], [-93.5, 378.3, 168, "right", "white"], [-90.3, 378.3, 168, "left", "white"],
  [471.2, 68.3, 180, "left", "white"], [470.4, 79.8, 185, "left", "white"], [467.3, 116.8, 25, "right", "white"], [444.6, 273.5, 165, "right", "white"], [448, 272.3, 165, "left", "white"],
  [447.2, 284, 175, "right", "white"], [450.6, 283.3, 175, "left", "white"], [414.9, 100.4, 240, "through", "yellow"], [429, 108.5, 330, "through", "yellow"], [420, 128, 150, "through", "yellow"], [426.3, 131.5, 350, "through", "yellow"],
  [82, 363.2, 155, "through", "white"], [89.3, 377.6, 155, "through", "white"],
];

/** White lines of their own: the MacEwan Hall loop's drop-off lane and the marks between its parking spaces. */
export const LINES: Point[][] = [
  [[-190.7, -68.9], [-182.5, -66], [-174.8, -65.5], [-165.2, -68.7]],
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Point[] => [[-199.6 + 5.97 * i, -114 - 0.94 * i], [-199.2 + 5.97 * i, -111.6 - 0.94 * i]]),
];

/** Hatched kerbs, on the side of the way that a and b are on: the bus terminal's no-parking strip and its lettering. kerb: its line,
 *  the road on its left, where the road is wider there than along the rest of the way. */
export const KERBS: { kerb?: Point[]; way: string; a: Point; b: Point; wide: number; words: { at: Point; text: string }[] }[] = [
  { way: "way/4609305", a: [180.5, 229.5], b: [203, 214], wide: 2.6, words: [{ at: [190.5, 223.8], text: "BUS ZONE" }] },
  { way: "way/4609305", a: [207, 212.5], b: [202.3, 163.5], wide: 2.3, words: [{ at: [208.5, 174.5], text: "BUS ZONE" }],
    kerb: [[207, 212.5], [208.8, 211.5], [211.9, 208.5], [215, 204.2], [216.8, 199.2], [217.3, 193.8], [216.5, 189.6], [215, 185.4], [212.3, 180], [209.2, 175.4], [205.8, 169.2], [202.3, 163.5]] },
];

/** Green boxes no car may stand in: the lot in the MacEwan Hall loop. */
export const GREEN: Point[][] = [
  [[-189.5, -84.1], [-189.5, -78.6], [-192.8, -78.4], [-196.4, -78.9], [-198.9, -79.7], [-196.4, -80.7], [-192.8, -82]],
  [[-173.8, -91.9], [-173.5, -86.4], [-171.6, -86.3], [-168.6, -88], [-167.8, -90.4], [-169.9, -91.7]],
  [[-156.5, -82], [-154, -80.7], [-156.7, -79.2], [-158.7, -78.6], [-160.5, -78.8], [-161.5, -79.4]],
  [[-187.2, -72.1], [-185.5, -73.6], [-180.9, -70.2], [-171.2, -76.2], [-167.8, -72.6], [-171.5, -70.8], [-175.5, -69.6], [-179.6, -69.3], [-183.7, -70.3]],
];

/** Accessible spaces OSM lacks (bearing: the way a car noses in) and the hatched boxes beside them, with the bearing their bars run along. */
export const ACCESSIBLE: [x: number, z: number, bearing: number][] = [
  [228.8, 224.8, 330], [234.5, 221.7, 330],
  [-304.7, -43.8, 330], [-301.7, -45.5, 330], [-505, 262.2, 0], [-521.2, 361.3, 0], [-517.6, 361.3, 0],
  [-514, 361.3, 0], [-408, -102.8, 162], [-395, -107, 162], [107.8, 201.2, 330], [-143.7, 244.7, 150],
  [-140.3, 242.7, 150], [-82.3, 220.5, 150], [200.2, -250.8, 175], [203.5, -251.2, 175], [207, -251.5, 175], [407.9, 112.7, 330],
];
export const HATCHED: [bars: number, box: Point[]][] = [
  [92, [[229, 221], [230.8, 225.5], [234, 224], [232.2, 219.8]]],
  [120, [[-559.8, -137.2], [-557.7, -137.2], [-557.7, -120.7], [-559.8, -120.7]]], [135, [[-575.2, -124.5], [-565.5, -124.5], [-565.5, -122.4], [-575.2, -122.4]]], [135, [[-702.14, -297.43], [-692, -297.43], [-692, -288.57], [-702.14, -288.57]]],
  [115, [[-674.29, -136.14], [-671.86, -136.14], [-671.86, -122.14], [-674.29, -122.14]]], [135, [[-666.86, -124.57], [-656.43, -124.57], [-656.43, -122.43], [-666.86, -122.43]]], [125, [[-488.33, -172.44], [-486.44, -172.44], [-486.44, -167.56], [-488, -167.56]]],
  [45, [[-411.11, -172.78], [-408.33, -172.78], [-409.44, -167.56], [-411.11, -167.56]]], [170, [[-418.33, -160.78], [-416.11, -160.78], [-413.89, -157.56], [-418.33, -157.56]]], [62, [[-298, -45.5], [-295.5, -46.7], [-292, -40], [-294.5, -38.5]]],
  [140, [[-457.5, 303], [-454.7, 303], [-454.7, 308.5], [-457, 306]]], [50, [[-445, 323.5], [-439.3, 323.5], [-439.3, 330], [-445, 330]]],
  [45, [[-444.5, 303.8], [-440.5, 303.8], [-440.5, 309], [-444.5, 309]]], [35, [[-396.5, -117.7], [-395, -117.7], [-391.3, -104.5], [-392.8, -104.5]]], [140, [[-313, -192.5], [-308.7, -193.5], [-308.7, -191], [-312.8, -190]]],
  [40, [[-313, -271], [-307.5, -272.5], [-307.5, -270], [-313, -268.8]]], [40, [[-313.2, -231.2], [-307.8, -232.8], [-307.8, -230.2], [-313.2, -229]]], [25, [[-301.7, -270], [-295.5, -269.2], [-295.5, -267], [-301.7, -267.8]]],
  [35, [[-303, -204.5], [-297, -203.8], [-297, -201.5], [-303.2, -202]]], [140, [[-382.2, -217], [-380.5, -217], [-380.5, -207], [-382.2, -207]]], [85, [[-235.5, -324.2], [-231, -320], [-238.5, -316], [-242, -317.5]]],
  [120, [[-199.5, -350.5], [-197, -353.5], [-196.5, -349.5], [-198.8, -348.5]]], [122, [[130, 203.5], [136, 197], [145.5, 208], [136.5, 212.8]]], [25, [[-142.3, 261.8], [-140.8, 261.8], [-136.7, 271], [-138.2, 271.2]]],
  [25, [[-83.4, 223.5], [-80.5, 220.5], [-78, 224], [-80.8, 225.8]]], [20, [[255.5, -40.5], [260.5, -42.5], [261.8, -39.5], [257, -37]]],
];
