// The campus squares as the City aerial of Sep 2026 shows them: paving and parking islands OpenStreetMap lacks. World metres. Pure: bake/ground.ts lays it.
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
export const PAVED: Point[][] = [
  // from the Science Theatres walk round the MacEwan Hall loop to the square by the library block
  [[-143, -151], [-122, -152.5], [-126, -148], [-129.5, -144], [-130.5, -138], [-129.5, -132], [-127, -124], [-124.8, -118], [-120, -108], [-113, -111.5], [-108.3, -101.5], [-114.5, -99],
    [-115, -86], [-132, -86], [-131, -92], [-130, -100], [-134, -110], [-141, -117], [-150, -121.5], [-160, -124], [-160, -127], [-152, -127.7], [-147, -131], [-145.5, -136], [-143.7, -144]],
  // MacEwan Student Centre, north door
  [[-168, -65.5], [-150, -75.3], [-144, -74], [-142, -70], [-145, -64], [-143, -60], [-150, -52], [-160, -50], [-161, -61], [-166, -62.5]],
  // the court behind MacEwan Hall, east of the library block
  [[-46, -112], [-49.2, -111], [-49.6, -106], [-52, -102.7], [-57.5, -100.6], [-59.8, -98.5], [-59.7, -97], [-56.5, -97], [-55, -95], [-54.8, -82], [-47.5, -82], [-47.5, -99], [-48.5, -99.5], [-47.8, -104]],
  [[-196, -240], [-190.5, -240], [-190, -229], [-194, -226], [-199, -234.5]], // under picnic tables
  // the wide walk from 32 Avenue
  [[-60.5, -369], [-54.5, -367], [-62, -350], [-69, -331.5], [-73.5, -326], [-81, -325], [-76, -335], [-73.6, -340], [-74, -343], [-72.5, -345.5], [-66, -349], [-64, -355]],
  [[88.8, 337.2], [91.6, 336.7], [91.7, 337.3], [88.9, 337.9]], // a bare slab between two lots
  // Hawkings Field: the walk round the turf and the slab before the store
  [[-758, 54.8], [-632, 54.8], [-632, 118.4], [-633.7, 118.4], [-633.7, 56.9], [-756.3, 56.9], [-756.3, 118.4], [-758, 118.4]],
  [[-670, 47.8], [-664.2, 47.8], [-664.2, 54.8], [-670, 54.8]],
  [[-519.8, 25.5], [-519.3, 25.3], [-510.1, 52.9], [-510.6, 53.1]], // a kerb beside Field 2
  hoop(-601.3, 129.3, 1.8), // a concrete ring in the lawn between the fields
  // the drive to Aurora Hall's yard, which OSM has as a footpath
  [[-358, 350], [-340, 345.2], [-326, 341], [-318, 342.5], [-316.5, 347.5], [-309, 346], [-306, 334], [-309, 331], [-317, 333], [-330, 337.5], [-345, 341.5], [-354, 344]],
  [[-319.2, 206.9], [-305.5, 201], [-302.1, 208.6], [-315.8, 214.5]], // under models/SPT_FITNESS_DC
  // under the canoes behind the Kinesiology block, by the sign wall on Collegiate Boulevard, and the two yards of the heating plant
  [[-283, 118], [-276, 113], [-270, 117], [-263, 126], [-268, 131], [-277, 133], [-280, 127], [-285, 121]],
  [[-545.5, -290.8], [-542.4, -293.6], [-541.6, -291.5], [-540.2, -289.9], [-542.6, -288.6]],
  [[-648, 287.5], [-638, 287.5], [-638, 303], [-648, 303]],
  [[-639, 341.5], [-622, 341.5], [-622, 351], [-639, 351]],
];

/** University Avenue west of Collegiate Boulevard and the way into Lot 10, kerb to kerb: three and four lanes, which OpenStreetMap does not say. Its west end is drawn in to the plain width. */
export const WIDE: { kind: MapKind; rings: number[][][] } = { kind: "road", rings: [[
  [-539.4, -102], [-552.2, -95.1], [-564.7, -86], [-575.8, -80.3], [-584.2, -76.2], [-592.5, -73.4], [-598, -73.6], [-602.5, -76.5], [-605.8, -80.5], [-607.3, -86], [-607.5, -111.5],
  [-621.8, -111.5], [-621.4, -90.3], [-618, -80], [-616.6, -72], [-617.2, -66], [-619.5, -61.5], [-624, -58.6], [-637.8, -57.4], [-654.4, -55.4], [-668.3, -53.3], [-682.2, -52.8], [-686.7, -53.9], [-690, -57.8], [-691.3, -62.8],
  [-698.9, -62], [-699.8, -57.8], [-703, -54], [-707.2, -52.6], [-716, -52.3], [-746, -47.4], [-746, -40.8], [-716, -36.2], [-690, -36.6], [-668.3, -37.4], [-654.4, -38.3], [-642, -41.6], [-630, -45.5], [-616, -50], [-595.3, -57], [-582.8, -61], [-569, -67.7], [-552.2, -77.5], [-539.7, -84.5], [-531, -91], [-539.4, -102],
].map(([x, z]) => worldToLatLon(x, z))] };

/** Hawkings Field's artificial turf out to the walk round it: OpenStreetMap has the match pitch alone. */
export const TURF: { kind: MapKind; rings: number[][][]; tags: Record<string, string> } = { kind: "pitch", tags: { surface: "artificial_turf" },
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
export const ISLANDS: { kind: MapKind; rings: number[][][]; tags?: Record<string, string> }[] = [GRASS, BARE].flatMap((l, bare) =>
  l.map((r) => ({ kind: "island", rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))], ...(!bare && { tags: { surface: "grass" } }) })));
