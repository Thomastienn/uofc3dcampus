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
  // the walk from the Olympic Oval's east doors south, 5 m wide, and the broad concrete beside it down from the block's doors
  [[-328.5, 83.5], [-325.5, 82], [-315.5, 99], [-305, 114.5], [-301, 122.5], [-298.8, 129.5], [-298, 149.5], [-300.8, 149.5], [-301, 145.5], [-302, 134.5], [-305.5, 128.5], [-310.5, 119.5], [-315, 109.5], [-319.5, 101]],
  [[-316.5, 83], [-311, 81], [-302, 97.5], [-304.5, 100.5], [-316.5, 95.5], [-317, 93.5], [-311, 91.5]],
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

/** Asphalt the map had as lawn between its lines. */
const ASPHALT: Point[][] = [
  // Collegiate Boulevard from Crowsnest Hall to the Kinesiology block: one road, no longer two with a lawn between, out to the walk on its north side; the way into Lot 16
  [[-361, -75], [-361, -86], [-341, -89.9], [-321, -94.5], [-297, -96.5], [-264, -103], [-234, -107], [-229, -104.5], [-229.5, -101], [-232, -96], [-238, -92], [-262, -88], [-297, -79], [-330, -71], [-343, -70], [-341.7, -72.5], [-343, -74.5], [-348, -75.5]],
  [[-337, -66], [-333, -62.5], [-330, -58], [-322, -46.5], [-313, -35], [-309, -37.5], [-311.5, -41], [-319.8, -55.5], [-321.6, -61], [-321.5, -66], [-320, -70]],
  // University Avenue at Lot 11: posts part its lanes, not a lawn
  [[-473.5, -131.5], [-458, -138], [-443, -142], [-440, -139.5], [-443, -137.5], [-456, -133.5], [-472, -128]],
  // University Court: the turning circle before International House
  [[-264, 169], [-270, 173.2], [-273, 173.2], [-280, 177], [-287, 181], [-290, 186], [-289.6, 192], [-285.8, 197.8], [-283, 200.5], [-277, 201.5], [-274, 201], [-262, 194], [-257.5, 190], [-254.5, 186.5], [-251, 185], [-245, 184], [-245, 178]],
  // the turning circle between Olympus Hall and Kananaskis Hall, to the stalls round it
  [[-375.2, 341], [-373.8, 338], [-374.2, 319.5], [-376, 319.5], [-377, 317], [-373.5, 309], [-369, 304], [-365, 306], [-353, 306], [-348, 306.5], [-349.5, 313], [-349.5, 323.5], [-347, 325], [-348, 331], [-353, 337], [-357, 343], [-367, 353], [-386, 365], [-380, 350.5], [-380.5, 345]],
];
/** What stands kerbed in it: grass, or bare. */
const CIRCLES: Point[][] = [
  [[-281, 189.4], [-280, 186.5], [-272, 182.4], [-269.8, 181.9], [-268.5, 186.9], [-275, 191.9], [-278.8, 192.2]], [[-268.8, 179.9], [-265, 177.9], [-262.5, 179.4], [-261.8, 181.9], [-263, 184.4], [-267, 186.9]],
  Array.from({ length: 16 }, (_, i): Point => [-361.5 + 5.6 * Math.cos((i * Math.PI) / 8), 319.2 + 7.5 * Math.sin((i * Math.PI) / 8)]),
  [[-254.6, -96], [-253.8, -97.5], [-246, -99.3], [-236, -99.8], [-235, -98], [-237, -96], [-251.3, -94.6], [-254, -94.8]], // its west end shows, the rest lies under the trees on it
];
const STONES: Point[][] = [
  [[-317.7, -79.5], [-316.5, -81.5], [-313, -83], [-300, -87.8], [-297, -87.5], [-296.3, -86], [-297.5, -84.8], [-305, -82.3], [-314, -79], [-316.5, -78.5]], // the pebbles of details/seen lie on it
  [[-281.7, -90.9], [-275, -91.3], [-268, -90.4], [-260.5, -90.4], [-260.5, -89.9], [-268, -89.9], [-275, -90.7], [-281.6, -90.3]],
];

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
const ISLANDS: { kind: MapKind; rings: number[][][]; tags?: Record<string, string> }[] = [[...GRASS, ...CIRCLES], [...BARE, ...STONES]].flatMap((l, bare) =>
  l.map((r) => ({ kind: "island", rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))], ...(!bare && { tags: { surface: "grass" } }) })));
/** A spruce of 2020 that would stand in a lane now. */
export const WEST_FELLED: Point[] = [[-362, -83], [-359.5, -83], [-359.5, -80.5], [-362, -80.5]];
export const WEST = [WIDE, ...ASPHALT.map((r) => ({ kind: "road" as const, rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))] })), TURF, ...ISLANDS];
