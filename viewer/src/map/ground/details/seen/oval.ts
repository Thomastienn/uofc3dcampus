// What the City aerial of Sep 2026 and photos show in the oval of the campus (x -600..-240, z -100..200), on top of the four first files.
// Sources: models/_details/refpack/oval.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

type At = [number, number, number];
/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: At[]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details. */
const spots = (kind: DetailKind, ...at: At[]): Spot[] => at.map(([x, z, dir]) => ({ kind, at: [x, z], dir }));
/** Pieces `step` m long, end to end along a bent line of [x, z]: as many as fit best in each leg. */
function along(kind: DetailKind, step: number, ...line: [number, number][]): Spot[] {
  return line.slice(1).flatMap(([x1, z1], i) => {
    const [x0, z0] = line[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step)), dir = (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI;
    return Array.from({ length: n }, (_, k): Spot => ({ kind, at: [x0 + ((x1 - x0) * (k + 0.5)) / n, z0 + ((z1 - z0) * (k + 0.5)) / n], dir }));
  });
}

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const OVAL_FURNITURE: Item[] = [
  // Collegiate Boulevard: street lights on the south side and the two arms over the island at the crossing; path lamps
  ...put("road_lamp_black", [-581, -59.5, 330], [-554.1, -73.3, 330], [-501.3, -92, 35], [-501.3, -92, 300]),
  ...put("ped_signal", [-501.7, -92.6, 150]),
  ...put("lamp", [-595.2, -84.6, 350], [-410.5, -44.2, 350], [-312.9, -65.2, 345]),
  // the walk on the north side: a bench with its back to the beds
  ...put("bench", [-336.9, -94.4, 167]),
  // wayfinding post by the crossing, the two map boards on the concrete corner south of it
  ...put("guidepost", [-380.5, -82.2, 0]),
  ...put("info_board", [-369.9, -51.1, 310], [-367.5, -49.6, 140]),
  // parking west of the Oval: lights, and a pay station between posts on each island
  ...put("road_lamp_black", [-474.7, -20.5, 65]),
  ...put("pay_kiosk", [-486, -24.1, 155], [-467.4, -16.9, 155]),
  ...put("bollard_steel", [-486.9, -24, 0], [-486.3, -22.7, 0], [-484.8, -23.4, 0], [-468.5, -17.1, 0], [-468.1, -15.7, 0], [-466.4, -16.2, 0]),
  // parking north of Kinesiology B: its light, lamps of the walk, the posts at the two accessible stalls
  ...put("road_lamp_black", [-307.1, -23.3, 300]),
  ...put("lamp", [-291.5, -32.3, 300], [-296.2, -54.8, 60]),
  ...put("sign_accessible", [-304.8, -49.6, 150], [-309.2, -47.4, 150]),
  // lane and yard between the Oval and Kinesiology B: lights, lids, the compactors on their slab, containers at the walls
  ...put("road_lamp_black", [-296.8, 89.4, 285]),
  ...put("lamp", [-303.5, 75.6, 60]),
  ...put("manhole", [-297.9, 96.1, 0], [-294.1, 82.6, 0]),
  ...put("dumpster_grey", [-306.4, 67.6, 150], [-304, 66.4, 150], [-305.2, 73.3, 60]),
  ...put("util_cabinet", [-302.5, 64.2, 150]),
  // path along the east of the Oval and the circle at its end
  ...put("lamp", [-301.5, 146.5, 90], [-304, 171.9, 115], [-314.9, 195.1, 125], [-247.4, 189.4, 340]),
  ...put("road_lamp_black", [-278.6, 151.5, 70], [-277.7, 188.6, 300]),
  // the seat in the trees by the Oval's north-east terrace
  ...put("bench_grey_long", [-365.2, 34.8, 240]),
  // Oval service road: its two lights
  ...put("road_lamp_black", [-467.2, 162.5, 100], [-453.4, 196.6, 85]),
  // Cascade courts: the lights at the two east corners, pale stones by the trees
  ...put("road_lamp_black", [-499.8, 120.4, 250], [-500, 182.2, 290]),
  ...put("boulder_pale", [-496.8, 119.6, 30], [-491.5, 116.6, 100]),
  // Fields 2 and 3: two stands under the trees, bins, the yellow grit box by the fence
  ...put("bleacher_small", [-546.6, 12.9, 157], [-555.6, 16.4, 157]),
  ...put("bin_single", [-525.1, 11.3, 250], [-521.8, 20.2, 250], [-543.4, 87.2, 337], [-528.4, 1.2, 250]),
  ...put("grit_box", [-521.3, 18.9, 240]),
  ...put("util_cabinet", [-525.5, 9.2, 245]),
  ...put("manhole", [-505.6, -63.1, 0], [-504.7, -63.1, 0]),
];

/** Kinds of models/_details, world metres. */
export const OVAL: Spot[] = [
  // the light masts of Fields 2 and 3 and the two east ones of Field 4 that its model has not
  ...spots("flood_mast", [-589.1, 30.3, 157], [-543, 11.2, 157], [-515, 77.3, 337], [-561.3, 96.8, 337], [-550.9, 133.8, 180], [-551.5, 193, 0]),
  // goals as they stood: Field 3's east end, one left on Field 2's middle, Field 4's east end, one put away by the shed
  ...spots("goal_soccer", [-513.6, -37, 251], [-567, 59.6, 251], [-547.9, 163.4, 270], [-585.5, 121.4, 251]),
  // chain-link fence round Fields 2 and 3: the east side, between them, the south side
  ...along("fence_field", 3, [-524.8, -68.7], [-498.3, -14.7]),
  ...along("fence_field", 3, [-600, 30.8], [-587.5, 26.3], [-577.5, 17.5], [-560.8, 12.5], [-528, 2.2], [-524.1, 10.7], [-519.5, 21.6], [-504.6, 55.3]),
  ...along("fence_field", 3, [-498, 63.3], [-506.7, 75.3], [-522, 81.8], [-600, 114.8]),
  ...spots("lid_square", [-548.7, 90.4, 65], [-547.6, 89.9, 65]),
  // the long white container east of the storage hut (two of 6 m)
  ...spots("container_grey", [-564.7, 120.4, 180], [-564.7, 126.4, 0]),
  // Hawkings Field: two garden sheds beside the store
  ...spots("garden_shed", [-669.7, 44, 180], [-669.7, 46.5, 180]),
  // gravel on the islands of Collegiate Boulevard, two beds wide but at the tip
  ...along("gravel_bed", 4, [-500.5, -90], [-493.3, -81.3]),
  ...along("gravel_bed", 4, [-492.7, -82.1], [-479.5, -73.9], [-468.7, -68.4], [-459.6, -64.3], [-447, -60.9]),
  ...along("gravel_bed", 4, [-493.9, -80.5], [-480.5, -72.1], [-469.7, -66.6], [-460.4, -62.3], [-445, -58.3]),
  ...along("gravel_bed", 4, [-524.3, -182], [-523.7, -163], [-522.5, -150], [-520.8, -140], [-518.2, -129.5]),
  ...along("gravel_bed", 4, [-319.5, -67.7], [-311.5, -70.3]), // and the worn corner by a crosswalk
  // the fenced yard north of CCIT
  ...along("fence_field", 3, [-297.3, -327.8], [-289, -327.6], [-286.6, -324.4], [-286.6, -312.6], [-296.6, -312.4], [-297.3, -327.8]),
  // and on the island by Kinesiology's car park, one bed wide at its tips
  ...along("gravel_bed", 4, [-314.3, -80.3], [-298.3, -86.4]),
  ...along("gravel_bed", 4, [-309.3, -80.6], [-297.9, -84.2]),
  // west lawn of the Oval: the grille over its air well; the cooling unit in the pen by the service building, the pile at the yard's gate
  ...spots("mat_grille", [-482.1, 96.5, 150]),
  ...spots("chiller", [-443.6, 161.8, 240]),
  ...spots("pallet_stack", [-469.2, 161.4, 90]),
  // the low panel on the walk to the Oval's east door
  ...spots("panel_info", [-352.7, 45.3, 60]),
  // roofs of Kinesiology B, set back by the lean of the aerial: the louvred units its model has not, the black stacks of the north wing
  ...spots("roof_unit", [-290.3, 47, 150], [-311, 61.4, 150], [-307.6, 61.2, 150], [-250.1, 23.5, 150], [-250.9, 64.2, 150]),
  ...spots("roof_fan", [-259.7, -59, 0], [-258.8, -57.7, 0], [-248.7, -66.3, 0], [-264.1, -57.3, 0], [-244.3, -57.3, 0], [-254.3, -41.6, 0], [-247.1, -41.9, 0]),
];
