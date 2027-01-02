// What the City aerial of Sep 2026 shows of the ground in the west of the campus and OpenStreetMap lacks. World metres. Pure: patch.ts adds it.
import type { Point } from "../../../../../schema/floorplan";
import { worldToLatLon } from "../../../campus/model.ts";
import type { MapKind } from "../osmGround.ts";

/** A capsule r wide to each side of the line from a to b. */
const capsule = ([x, z]: Point, [p, q]: Point, r: number): Point[] => {
  const t = Math.atan2(q - z, p - x);
  return Array.from({ length: 14 }, (_, i) => { const end = i < 7, v = t + (end ? -Math.PI / 2 : Math.PI / 2) + ((i % 7) * Math.PI) / 6; return [(end ? p : x) + r * Math.cos(v), (end ? q : z) + r * Math.sin(v)]; });
};
/** A flat ring r wide, 0.5 m across, cut open once to be one outline. */
const hoop = (x: number, z: number, r: number): Point[] => [r, r - 0.5].flatMap((k, j) => Array.from({ length: 17 }, (_, i): Point => { const t = ((j ? 16 - i : i) * Math.PI) / 8; return [x + k * Math.cos(t), z + k * Math.sin(t)]; }));

/** Paving the map had as lawn. It runs on under the roads and walks, which lie over it. */
export const WEST_PAVED: Point[][] = [
  // Hawkings Field: the walk round the turf and the slab before the store
  [[-758, 54.8], [-632, 54.8], [-632, 118.4], [-633.7, 118.4], [-633.7, 56.9], [-756.3, 56.9], [-756.3, 118.4], [-758, 118.4]],
  [[-670, 47.8], [-664.2, 47.8], [-664.2, 54.8], [-670, 54.8]],
  [[-519.8, 25.5], [-519.3, 25.3], [-510.1, 52.9], [-510.6, 53.1]], // a kerb beside Field 2
  hoop(-601.3, 129.3, 1.8), // a concrete ring in the lawn between the fields
  // the drive to Aurora Hall's yard, which OSM has as a footpath
  [[-358, 350], [-340, 345.2], [-326, 341], [-318, 342.5], [-316.5, 347.5], [-309, 346], [-306, 334], [-309, 331], [-317, 333], [-330, 337.5], [-345, 341.5], [-354, 344]],
  [[-319.2, 206.9], [-305.5, 201], [-302.1, 208.6], [-315.8, 214.5]], // under models/SPT_FITNESS_DC
  // under the canoes behind the Kinesiology block, by the sign wall on Collegiate Boulevard, and the heating plant's south yard
  [[-283, 118], [-276, 113], [-270, 117], [-263, 126], [-268, 131], [-277, 133], [-280, 127], [-285, 121]],
  [[-545.5, -290.8], [-542.4, -293.6], [-541.6, -291.5], [-540.2, -289.9], [-542.6, -288.6]],
  [[-639, 341.5], [-622, 341.5], [-622, 351], [-639, 351]],
];

/** University Avenue west of Collegiate Boulevard and the way into Lot 10, kerb to kerb: three and four lanes, which OpenStreetMap does not say. Its west end is drawn in to the plain width. */
const WIDE: { kind: MapKind; rings: number[][][] } = { kind: "road", rings: [[
  [-539.4, -102], [-552.2, -95.1], [-564.7, -86], [-575.8, -80.3], [-584.2, -76.2], [-592.5, -73.4], [-598, -73.6], [-602.5, -76.5], [-605.8, -80.5], [-607.3, -86], [-607.5, -111.5],
  [-621.8, -111.5], [-621.4, -90.3], [-618, -80], [-616.6, -72], [-617.2, -66], [-619.5, -61.5], [-624, -58.6], [-637.8, -57.4], [-654.4, -55.4], [-668.3, -53.3], [-682.2, -52.8], [-686.7, -53.9], [-690, -57.8], [-691.3, -62.8],
  [-698.9, -62], [-699.8, -57.8], [-703, -54], [-707.2, -52.6], [-716, -52.3], [-746, -47.4], [-746, -40.8], [-716, -36.2], [-690, -36.6], [-668.3, -37.4], [-654.4, -38.3], [-642, -41.6], [-630, -45.5], [-616, -50], [-595.3, -57], [-582.8, -61], [-569, -67.7], [-552.2, -77.5], [-539.7, -84.5], [-531, -91], [-539.4, -102],
].map(([x, z]) => worldToLatLon(x, z))] };

/** Collegiate Boulevard from 24 Avenue to the crossing with University Avenue, kerb to kerb. Southbound has three lanes, then a lane each way to turn into beside
 *  two straight on; OpenStreetMap draws two all the way. Then the stone and concrete islands on it: each side's corner at 24 Avenue, the pebbled median, the slip lane's, the crosswalk's refuge. */
const BOULEVARD: { kind: MapKind; rings: number[][][]; tags?: Record<string, string> }[] = ([
  ["road", [[-546.1, -369.2], [-543.9, -366.7], [-542.2, -363.9], [-541.1, -361.1], [-540.6, -356.7], [-540.2, -350], [-540.2, -309], [-540.9, -306.5], [-542.4, -304], [-542.7, -301], [-542.7, -293], [-541.5, -291.3], [-540.2, -290],
    [-540, -250], [-540.3, -196], [-542, -191.7], [-545.3, -187.5], [-547, -180], [-542.8, -181.8], [-540, -181.6], [-539.7, -170], [-538.9, -160], [-537.9, -150], [-537.1, -145], [-536.2, -140], [-535.3, -135], [-534.3, -130],
    [-533.1, -125], [-531.4, -120], [-530.8, -117], [-530.7, -114], [-531.4, -111], [-532.5, -108], [-534.5, -105.5], [-536.9, -102.9], [-539.4, -102], [-531, -91], [-528.3, -90.7], [-522.9, -92], [-521.1, -92.5], [-518.4, -92.2],
    [-514.7, -91.3], [-512.5, -90.2], [-509.7, -89], [-508, -87.5], [-502.5, -91.5], [-499.5, -92.5], [-492.3, -99.5], [-493.4, -102.9], [-493.9, -106.1], [-493.4, -109.3], [-491.8, -112], [-490, -114.3], [-485, -117], [-475, -122.3],
    [-470.3, -124.8], [-475, -134.4], [-480, -131.9], [-490, -127], [-496.7, -123.7], [-500.7, -123.3], [-504.7, -124.7], [-508.7, -128], [-512, -131], [-517, -126], [-518.7, -129.5], [-520.2, -135], [-521.4, -140], [-522.4, -145],
    [-523.2, -150], [-523.8, -155], [-524.2, -160], [-524.6, -170], [-524.8, -180], [-526.1, -185], [-527.9, -190], [-529.3, -195], [-529.3, -364], [-529, -365.2], [-523.4, -365.2], [-523.2, -376], [-535.6, -376], [-535.8, -368.5],
    [-536.7, -367.6], [-537.8, -368], [-542.5, -374.7], [-542.8, -376.5], [-547, -376]]],
  ["road", [[-516.5, -262], [-515, -268], [-514.2, -275], [-513.1, -285], [-512.3, -295], [-512.2, -345], [-511.6, -353], [-510.6, -360], [-509.7, -362.2], [-504.4, -366.1], [-500, -368.9], [-500, -376], [-505, -376], [-508.3, -373.6], [-512.8, -369.4], [-514.6, -367.5], [-519, -362], [-519, -262]]], // northbound's lane to turn right
  ["island", [[-542.8, -376.1], [-541.9, -377.1], [-536.7, -377.5], [-535.7, -376.7], [-535.7, -370], [-536, -367.8], [-537, -367.5], [-537.5, -368], [-542.5, -374.7]]],
  ["island", [[-515.6, -375.6], [-515.3, -376.6], [-505.3, -376.4], [-505, -375.6], [-508.3, -373.6], [-512.8, -369.4], [-513.6, -367.8], [-514.7, -367.7], [-515.1, -368.6]]],
  ["grass", [[-529.1, -365.1], [-523.4, -365.1], [-523.3, -340], [-529.3, -340]]], // the median's end, which OpenStreetMap's line leans over
  ["gravel", [[-525.4, -184], [-525.2, -170], [-524.8, -160], [-524.4, -155], [-523.8, -150], [-523, -145], [-522, -140], [-520.8, -135], [-519.5, -130], [-518.1, -126], [-517.1, -124.1], [-516.5, -123.8], [-516, -124.5], [-516.3, -126.9],
    [-517.1, -130], [-518.4, -135], [-519.5, -140], [-520.2, -145], [-521.2, -150], [-521.8, -155], [-522.1, -160], [-522.7, -165], [-523.2, -170], [-523.4, -184]]],
  ["island", [[-526, -111.9], [-525.2, -112.4], [-524.5, -111.9], [-523, -108.6], [-523.3, -107.9], [-526.7, -105.7], [-527.6, -105.5], [-527.8, -106.2], [-526.7, -109.3]]],
  ["island", [[-505.7, -95.6], [-505.6, -96.3], [-504.5, -97.2], [-502.9, -96.3], [-500.4, -92.5], [-502.6, -90.8]]],
] as [string, Point[]][]).map(([what, r]) => ({ kind: what === "road" ? "road" : "island", rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))], ...(/gr/.test(what) && { tags: { surface: what } }) }));

/** Hawkings Field's artificial turf out to the walk round it: OpenStreetMap has the match pitch alone. */
const TURF: { kind: MapKind; rings: number[][][]; tags: Record<string, string> } = { kind: "pitch", tags: { surface: "artificial_turf" },
  rings: [[[-756.3, 56.9], [-633.7, 56.9], [-633.7, 118.4], [-756.3, 118.4], [-756.3, 56.9]].map(([x, z]) => worldToLatLon(x, z))] };

/** Kerbed islands in car parks, OpenStreetMap has none: grass ones with a tree, strips between two rows, paved ones. */
const GRASS: Point[][] = [
  // Lot 10: at the ends of the rows and in their middle, 7.2 m long, by their south end; then the strip at its two front rows
  ...([[-567.5, -322.7, -306, -289.3, -272.2, -255.2, -238, -220.7, -203.2, -186, -166.8, -147.5], [-664.2, -322.8, -289.3, -255.3, -203.5, -186.3, -167.3, -148],
    [-637, -306, -272.2, -238, -203.7, -167], [-601.9, -322.5, -289.3]] as const).flatMap(([x, ...ends]) => ends.map((z) => capsule([x, z - 6.3], [x, z - 0.9], 0.9))),
  capsule([-663, -130.9], [-619.6, -130.9], 0.6), capsule([-608, -130.9], [-577, -130.9], 0.6),
  // Lot 22: the west end of each double row, and the strips between the rows
  ...[219.6, 239.6, 259.6, 279.8].map((z) => capsule([-645.4, z - 9], [-645.4, z], 0.95)),
  ...[[214.1, -591], [234.5, -591], [254.5, -591], [275, -569]].map(([z, x]) => capsule([-643, z], [x, z], 0.8)),
  capsule([-566.8, 288], [-566.8, 301], 0.95),
];
const BARE: Point[][] = [
  capsule([-665.4, -134.5], [-665.4, -126], 1.1), [[-664.3, -129.6], [-656.8, -129.6], [-656.8, -124.9], [-664.3, -124.9]], // Lot 10's two pay shelters
  capsule([-567.3, -136.5], [-567.3, -124.5], 1), [[-576.6, -129.6], [-568.3, -129.6], [-568.3, -124.9], [-576.6, -124.9]],
  capsule([-617.1, -107.7], [-617.1, -103], 0.8), capsule([-611.5, -108.7], [-611.5, -103.2], 0.8), // its gate
  [[-408, -125.5], [-406, -125.8], [-405.2, -121.5], [-403.3, -116], [-404, -114.8], [-405.3, -115.2], [-406.3, -118.5], [-407.5, -123]], // south of University Avenue
  // the lot west of the Oval: the island its two pay stations stand on
  [[-488.7, -31], [-485, -31.5], [-481.5, -30], [-482.3, -27], [-474, -20.5], [-467, -18.5], [-465.5, -21.5], [-462.5, -20.5], [-462.5, -18.5], [-465, -16], [-472.5, -13.9], [-472.7, -15.6],
    [-472, -17.5], [-479.5, -21.5], [-482.8, -22.8], [-484.5, -18.7], [-486, -18.6], [-489.7, -27]],
];
const ISLANDS: { kind: MapKind; rings: number[][][]; tags?: Record<string, string> }[] = [GRASS, BARE].flatMap((l, bare) =>
  l.map((r) => ({ kind: "island", rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))], ...(!bare && { tags: { surface: "grass" } }) })));
export const WEST = [WIDE, ...BOULEVARD, TURF, ...ISLANDS];
