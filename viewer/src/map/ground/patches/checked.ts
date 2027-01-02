// Places a last check against the City aerial of Sep 2026 set right: kerbs, yards and ways OpenStreetMap has otherwise. World metres. Pure: patch.ts adds it.
import type { Point } from "../../../../../schema/floorplan";
import { worldToLatLon } from "../../../campus/model.ts";
import type { OsmGround } from "../osmGround.ts";

/** Half the circle of radius r round that lawn, from an angle on, one way (1) or the other (-1). */
const arc = (r: number, from: number, way: 1 | -1): Point[] => Array.from({ length: 25 }, (_, i) => [305.4 + r * Math.cos(from + (way * i * Math.PI) / 24), 189.6 + r * Math.sin(from + (way * i * Math.PI) / 24)]);
const PATCHES: (Pick<OsmGround["areas"][number], "kind" | "tags"> & { ring: Point[] })[] = [
  // the drop-off lane before the residences, from the apron's kerb to the island's
  { kind: "road", ring: [[-183, 228], [-185.2, 223], [-187.4, 220.7], [-186.9, 217.5], [-185.2, 212.6], [-181.2, 207.9], [-176.3, 204.2], [-168.4, 199.2], [-157, 193.3], [-151.3, 189.6], [-150, 185.4],
    [-150.3, 182], [-152, 178], [-147, 177], [-139, 192], [-144.3, 199.4], [-147.9, 199.4], [-152.9, 201.7], [-154.8, 202.7], [-174.8, 214], [-177.5, 216.8], [-179, 219.5], [-179.1, 223], [-178.1, 225.5], [-176.3, 228.4]] },
  // the way into the Art Parkade, in and out side by side
  { kind: "road", ring: [[-108, 334], [-106.5, 325.9], [-102.6, 325.2], [-91, 318.4], [-68.3, 305.4], [-68.2, 303.9], [-64.8, 302.6], [-55, 320.3], [-57, 318.3], [-60.1, 315.8], [-64.4, 315.6], [-71.7, 319.4],
    [-86.9, 328.3], [-90.9, 332.3], [-93, 336]] },
  // the east end of the MacEwan Hall loop, 13 m from kerb to kerb
  { kind: "road", ring: [[-160, -122.3], [-151, -122], [-142.5, -119], [-136, -114.6], [-131, -109], [-127.3, -103.5], [-126.5, -98.5], [-127.2, -93.5], [-129, -88], [-132.5, -84.2], [-140, -77.7], [-146, -74.2], [-153, -81],
    [-148.3, -83.6], [-143.6, -87.5], [-140.9, -92.5], [-140, -97.5], [-140.5, -101.8], [-143, -106], [-147.5, -110], [-153.3, -113], [-160, -114.5]] },
  // the west leg of the turning circle by Yamnuska Hall, out to its kerb
  { kind: "road", ring: [[-99.5, 129.3], [-97.1, 129.9], [-94.7, 130.9], [-92.6, 133.7], [-91.7, 137], [-90.8, 140], [-89.3, 143.5], [-87.1, 147.8], [-85, 151.7], [-82.5, 155], [-76, 155], [-82, 145], [-87, 135], [-91, 127.5], [-96, 124]] },
  // two narrow gravel paths crossing at the flat stone on the lawn south of Science A
  { kind: "path", tags: { surface: "fine_gravel" }, ring: [[61.5, -82.8], [62.8, -81.7], [62.9, -57.5], [61.7, -57]] },
  { kind: "path", tags: { surface: "fine_gravel" }, ring: [[53.2, -70.5], [61.6, -70.5], [61.6, -69.6], [53.2, -69.6]] }, { kind: "path", tags: { surface: "fine_gravel" }, ring: [[62.8, -70.6], [74.5, -70.6], [74, -69.7], [62.8, -69.7]] },
  // the loading ramp at the engineering service yard: concrete, and the wedge beside it
  { kind: "path", ring: [[-163.5, -348.2], [-160, -352], [-153.5, -345.5], [-157, -341.8]] },
  { kind: "plaza", ring: [[-160, -352.5], [-159.4, -353.4], [-154.6, -348.8], [-155.4, -347.8]] },
  // the heating plant's yard between its lane and its wall
  { kind: "plaza", ring: [[-647, 287.5], [-637.2, 287.5], [-637.2, 300], [-636, 300], [-636, 340], [-640.5, 340], [-640.5, 338.8], [-645, 333.3], [-646.3, 325], [-648.2, 306.5], [-647.2, 306]] },
  // the concrete between the Oval's west service yard and the wall of the bank, which the ground's 2 m lattice makes a slope
  { kind: "island", ring: [[-463.6, 135.6], [-462.2, 138.2], [-455.5, 150], [-456.9, 150.8], [-463.6, 139], [-465, 136.4]] },
  // gravel over the whole of Collegiate Boulevard's median by the Oval
  { kind: "island", tags: { surface: "gravel" }, ring: [[-499.7, -91], [-492.2, -83.4], [-479, -75], [-468.3, -69.5], [-459.3, -65.5], [-446.5, -62.1], [-444.5, -59], [-444.7, -57.3], [-460.7, -61.2], [-470.2, -65.5],
    [-481, -71.1], [-494.5, -79.6], [-501.4, -89.3]] },
  // the carriageway beside it, as wide as the gravel leaves it
  { kind: "road", ring: [[-500.2, -91.5], [-492.2, -83.7], [-479, -75.3], [-468.3, -69.8], [-459.3, -65.8], [-446.5, -62.4], [-438, -61.9], [-438, -65], [-446, -66.5], [-458.2, -69.5], [-467, -73.4], [-477.4, -78.8], [-490.2, -87.2], [-497.5, -93]] },
  // the same gravel on the island by Kinesiology's car park
  { kind: "island", tags: { surface: "gravel" }, ring: [[-317.7, -79.2], [-317, -80.3], [-315.4, -80.9], [-307.3, -84.4], [-299, -87.6], [-297, -87.5], [-296, -86], [-297, -83.5], [-304.6, -80.8], [-314.3, -78], [-316.8, -78]] },
  // a slab in the lawn south of Campus Drive
  { kind: "plaza", ring: [[361.9, 214.3], [362.3, 214.1], [363, 215.5], [362.5, 215.7]] },
  // University Drive up to the kerb of the square by Education, with the row of stalls west of it
  { kind: "road", ring: [[118, 170], [121.6, 165.9], [122.9, 165.2], [124.2, 161.6], [141.5, 151.8], [144.9, 150], [150, 149.5], [152, 149.1], [157.4, 147.5], [162.2, 146.6], [167.4, 146.2], [172.3, 146.3], [177.2, 147.2],
    [182.4, 148.9], [186.7, 150.9], [189.4, 152.1], [192, 156], [183, 156], [174.8, 153], [167, 152.5], [158, 154], [148, 158.5], [124, 172]] },
  // the paved corner at the foot of EEEL's west ramp, its steps and the stair beside it
  { kind: "plaza", ring: [[-282.4, -271.2], [-276.4, -271.2], [-276.4, -267.4], [-277, -267.4], [-277.2, -259.5], [-281, -259.5], [-282.4, -262]] },
  // the concrete ring round the lawn between Education and Mathison Hall, in two halves
  ...[0, Math.PI].map((from) => ({ kind: "path" as const, tags: { surface: "concrete" }, ring: [...arc(16.3, from, 1), ...arc(15.7, from + Math.PI, -1)] })),
  // the delivery drive north of Mathison Hall, as wide as the walk above it leaves
  { kind: "road", tags: { surface: "concrete" }, ring: [[316, 107.3], [322.5, 104], [324.3, 99.5], [326.5, 97.6], [331.5, 96.3], [336.5, 104], [333.4, 106.4], [319.6, 113.7]] },
  // the plant yard between Biological Sciences and Science B: stones, and the slabs the machines stand on
  { kind: "bed", tags: { surface: "gravel" }, ring: [[113.5, -205.8], [115.2, -194.8], [130.5, -192.6], [142.7, -190.8], [145.5, -190.4], [145.5, -206]] },
  { kind: "plaza", ring: [[116.4, -202.4], [142.6, -200], [142.6, -191], [130.5, -192.8], [116, -194.9]] },
  // the mouth of the lane east of Campus Drive, and the lanes of Collegiate Boulevard before 24 Avenue
  { kind: "road", ring: [[474.5, 83], [477.5, 84.5], [480, 84.8], [484, 86], [489.5, 89], [494, 92], [488, 95.5], [483.5, 98], [481, 100], [476, 104.5], [472.3, 108.5], [469, 108], [471, 95]] },
  // the mouth of the loop east of Mathison Hall
  { kind: "road", ring: [[424, 139], [430.2, 134.5], [432, 137.5], [435, 139.2], [439.5, 139.2], [443.5, 136.5], [446, 139], [441, 153], [433, 161], [430, 157.5], [430.2, 152], [428.8, 148], [425, 143]] },
  { kind: "road", ring: [[441.5, 262], [444.3, 272], [445.7, 282], [446, 292], [445, 296], [442, 299.5], [451, 300], [452, 285], [449, 262]] },
  // what is left of the dome on Foothills Athletic Park: its slab
  { kind: "plaza", ring: [[431.5, 355.4], [450.5, 345], [456.5, 352.5], [441, 360], [434, 364]] },
];
export const CHECKED: OsmGround["areas"] = PATCHES.map(({ ring, ...a }) => ({ ...a, rings: [[...ring, ring[0]].map(([x, z]) => worldToLatLon(x, z))] }));

/** The Oval's west service yard: OpenStreetMap runs its drive up the bank. */
const YARD = { osm: "way/1325586369", end: worldToLatLon(-467.5, 141.2) };
/** The worn way west of the Oval: bare earth by the trees at its north end, hardly to be seen on the lawn south of them. */
const WORN = { osm: "way/973351900", bare: 6, width: 0.9 };
/** The walks on Lot 22's strips between two rows: the asphalt of the lot, not pale concrete. */
const STRIPS = new Set([...[783, 784, 785, 786, 787, 788, 789, 790, 791, 793].map((n) => `way/608719${n}`), ...[84, 85, 86, 87, 88, 89, 90, 91].map((n) => `way/13193610${n}`)]);
/** The drive over the square west of the Taylor Institute: one paving with it, no kerbs. */
const FLUSH = new Set(["way/1354271909", "way/1354271928"]);
/** EEEL's west ramp: OpenStreetMap tags it as steps with a wheelchair ramp, and routes take it as one without steps. It is concrete all along, two legs joined at the
 *  north end (the LiDAR climbs evenly); the steps are beside its foot. */
const RAMP = { osm: "way/270494998", width: 1.9, line: [[-283.4, -270.2], [-277.2, -270.2], [-277.2, -286.8], [-273.1, -286.8], [-273.1, -264.3]], steps: { width: 3.2, line: [[-278, -269.8], [-278, -267.2]] } };
/** Lot 11's aisles: gravel between the asphalt lanes round the lot, and asphalt where they meet those; from east to west. */
const AISLES = new Set([18, 19, 20, 21, 22, 23].map((n) => `way/2705099${n}`)), GRAVEL = [0.035, 0.945];
const along = ([a, b]: number[][], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const at = (line: number[][]) => line.map(([x, z]) => worldToLatLon(x, z));
export const mended = (lines: OsmGround["lines"]): OsmGround["lines"] => lines.flatMap((l) =>
  l.osm === YARD.osm ? [{ ...l, line: [...l.line.slice(0, -2), YARD.end] }]
  : l.osm === WORN.osm ? [{ ...l, width: WORN.width, tags: { ...l.tags, surface: "grass" }, line: l.line.slice(0, WORN.bare + 1) }, { ...l, width: WORN.width, line: l.line.slice(WORN.bare) }]
  : l.osm === RAMP.osm ? [{ ...l, highway: "footway", width: RAMP.width, line: at(RAMP.line) }, { ...l, width: RAMP.steps.width, line: at(RAMP.steps.line) }]
  : AISLES.has(l.osm ?? "") && l.line.length === 2 ? [0, ...GRAVEL].map((t, i, all) => ({ ...l, tags: { ...l.tags, surface: i === 1 ? "gravel" : "asphalt" }, line: [along(l.line, t), along(l.line, all[i + 1] ?? 1)] }))
  : FLUSH.has(l.osm ?? "") ? [{ ...l, kind: "path" as const, width: 5 }]
  : STRIPS.has(l.osm ?? "") ? [{ ...l, width: 2.2, tags: { ...l.tags, surface: "asphalt" } }]
  : [l]);

/** The dome of Foothills Athletic Park is gone since 2024: pickleball courts on its west part, lawn on the rest. */
const DOME = { osm: "way/23457908", courts: [[378.5, 381.5], [430, 356], [444.5, 388], [393, 413.5], [378.5, 381.5]].map(([x, z]) => worldToLatLon(x, z)) };
export const undomed = (areas: OsmGround["areas"]): OsmGround["areas"] => areas.map((a) => (a.osm === DOME.osm ? { ...a, tags: { leisure: "pitch", surface: "acrylic" }, rings: [DOME.courts] } : a));
/** No tree or shrub of the 2020 LiDAR stands there: the way down under MacEwan Student Centre, the round lawn, the pen with pumps. */
export const CHECKED_FELLED: Point[][] = [[[-205, -101.8], [-161, -101.8], [-161, -93.1], [-205, -93.1]], arc(15.5, 0, 1).concat(arc(15.5, Math.PI, 1)), [[142.5, -200.5], [145.6, -200.5], [145.6, -190], [142.5, -190]]];
