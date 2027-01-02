// Places a last check against the City aerial of Sep 2026 set right: kerbs, yards and ways OpenStreetMap has otherwise. World metres. Pure: patch.ts adds it.
import type { Point } from "../../../../../schema/floorplan";
import { worldToLatLon } from "../../../campus/model.ts";
import type { OsmGround } from "../osmGround.ts";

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
  // the paved corner at the foot of EEEL's west ramp, its steps and the stair beside it
  { kind: "plaza", ring: [[-282.4, -271.2], [-276.4, -271.2], [-276.4, -267.4], [-277, -267.4], [-277.2, -259.5], [-281, -259.5], [-282.4, -262]] },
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
const at = (line: number[][]) => line.map(([x, z]) => worldToLatLon(x, z));
export const mended = (lines: OsmGround["lines"]): OsmGround["lines"] => lines.flatMap((l) =>
  l.osm === YARD.osm ? [{ ...l, line: [...l.line.slice(0, -2), YARD.end] }]
  : l.osm === WORN.osm ? [{ ...l, width: WORN.width, tags: { ...l.tags, surface: "grass" }, line: l.line.slice(0, WORN.bare + 1) }, { ...l, width: WORN.width, line: l.line.slice(WORN.bare) }]
  : l.osm === RAMP.osm ? [{ ...l, highway: "footway", width: RAMP.width, line: at(RAMP.line) }, { ...l, width: RAMP.steps.width, line: at(RAMP.steps.line) }]
  : FLUSH.has(l.osm ?? "") ? [{ ...l, kind: "path" as const, width: 5 }]
  : STRIPS.has(l.osm ?? "") ? [{ ...l, width: 2.2, tags: { ...l.tags, surface: "asphalt" } }]
  : [l]);
