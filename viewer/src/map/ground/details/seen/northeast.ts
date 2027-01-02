// What the City aerial of Sep 2026 and photos show in the northeast of the campus (x 60..420, z -400..-100), on top of the four first files.
// Sources: models/_details/refpack/northeast.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a third number is `up`. */
const spots = (kind: DetailKind, dir: number, ...at: [number, number, number?][]): Spot[] => at.map(([x, z, up]) => ({ kind, at: [x, z], dir, ...(up && { up }) }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const NORTHEAST_FURNITURE: Item[] = [
  // Yard north of Science A: a waste container with rubble, an orange lift
  ...put("rolloff", [111, -166.7, 110]),
  ...put("boom_lift", [92.6, -151.6, 100]),
  // Grey bins at the Earth Sciences dock and in the lane east of EEEL
  ...put("dumpster_grey", [87.2, -224.8, 121], [98.8, -344.9, 90]),
  // Lamps whose pole or shadow shows and that no record has: 24 Avenue, its path, EEEL's bike racks, the car parks and their drive, Collegiate Boulevard
  ...put("road_lamp", [92.4, -392.2, 340]),
  ...put("road_lamp_black", [101.5, -334, 350], [134.9, -295.9, 90], [198.7, -290.3, 350], [263.8, -290.3, 350], [315.7, -295, 45]),
  ...put("lamp", [110.4, -390.9, 0], [350.6, -273, 0], [363.4, -251.2, 0], [366.5, -212, 0]),
  // A bench by the walk east of Collegiate Boulevard, two red chairs by the seat blocks west of Social Sciences
  ...put("bench_grey", [349, -278.2, 180]),
  ...put("chair_adirondack", [189.2, -119.7, 120], [189.8, -112.5, 160]),
  // Stones: the turning island of the north car park, a lawn by the drop-off, the pale block west of the Magyar Gateway
  ...put("boulder_pale", [142.8, -359.3, 20], [141.9, -358.4, 80], [143.7, -357, 140], [142.2, -355.9, 50], [144.1, -355.6, 110], [141.1, -353.6, 30],
    [142.5, -353.3, 90], [140.5, -352.8, 160], [278.7, -155.3, 60]),
  ...put("stone_block", [402.3, -175.3, 0]),
  ...put("catch_basin", [378.7, -112.2, 60]),
];

/** Kinds of models/_details, world metres. */
export const NORTHEAST: Spot[] = [
  // Cooling yard south of Mathematical Sciences: two generators beside the chillers, air outlets north
  ...spots("generator_box", 6, [133.4, -196.4]),
  ...spots("generator_box", 8, [138.3, -195.7]),
  // Yard north of Science A: a long pale container in the shade, stacks along the fence and on the turning place
  ...spots("container_grey", 270, [144.7, -171.2]),
  ...spots("pallet_stack", 60, [87, -161.9], [92.4, -164.4], [96.2, -165.5], [98.7, -168.3]),
  ...spots("pallet_stack", 10, [88, -155.7], [89.6, -155.1], [88.2, -153.9], [89.9, -153.3]),
  // Earth Sciences dock: wooden frames by the two brown stacks
  ...spots("pallet_stack", 30, [83.4, -204.6], [82.2, -203.4]),
  ...spots("traffic_cone", 0, [245.7, -308]),
  // Directional board on the lawn east of Collegiate Boulevard
  ...spots("board_slate", 180, [389.2, -174.9]),
  // Strips of field stones round the south car park: its north edge, its east edge with the spur between the stalls, its west edge.
  // `up` where the ground falls away under a bed, which would sink one end of it
  ...spots("gravel_bed", 176, [184, -309.3, 0.2], [188, -309.7, 0.2], [192, -310, 0.2], [196, -310.3, 0.2], [200, -310.6, 0.2], [204, -310.9, 0.2], [213, -311.8, 0.26],
    [217, -312, 0.26], [221, -312.2, 0.26], [225, -312.4, 0.26], [229, -312.6, 0.26], [233, -312.8, 0.26]),
  ...spots("gravel_bed", 185, [246, -312.9, 0.1], [250, -312.6, 0.1], [254, -312.3, 0.1], [258, -312, 0.1], [262, -311.6, 0.1], [266, -311.3, 0.1], [270, -311, 0.1],
    [274, -310.7, 0.1], [278, -310.3, 0.1]),
  ...spots("gravel_bed", 98, [291.5, -298, 0.2], [291, -294, 0.2], [289.1, -286], [288.4, -282], [287.8, -278], [287.1, -274], [286.4, -270], [285.7, -266]),
  ...spots("gravel_bed", 185, [285, -290.3], [289, -290]),
  ...spots("gravel_bed", 265, [152.3, -294.5, 0.2], [152.7, -290.5, 0.2]),
  // Roofs. The picture leans: each spot is moved back by what the roof's own edge is off.
  // EEEL: the cooling plant, the coolers of the walled yard to the east (drawn as a closed block), vents
  ...spots("roof_cooler", 90, [84.9, -330.2], [87.6, -330.2]),
  ...[101.2, 108.8].map((x): Spot => ({ kind: "roof_cooler", at: [x, -366.7], dir: 90, up: 0.35 })), // on the pad of EEEL's open yard
  ...spots("roof_vent", 0, [64.2, -337.3], [66.1, -338.9], [83.6, -338.2], [91, -354.5], [91, -324.8]),
  // Science A: boxes along both greenhouses (moved to the foot of the drawn glass), units, fans and vents, the round duct of the plant room
  ...spots("roof_box", 150, [108.4, -130.3], [113.8, -133.4], [117.4, -135.4], [119, -136.2], [122, -138], [123.8, -139.1], [125.6, -140], [130.7, -143],
    [132.2, -143.8], [135.4, -145.7], [137.2, -146.7]),
  ...spots("roof_box", 330, [107.8, -124.7], [114.7, -128.5], [120.2, -131.7], [127.8, -135.4], [133, -139]),
  ...spots("roof_box", 150, [128.2, -121.9], [131, -123.5], [133.8, -125.1], [137.5, -127.3]),
  ...spots("roof_fan", 150, [100.8, -127.8], [157.5, -153.9]),
  ...spots("roof_unit", 60, [102.3, -127.8], [154.3, -158]),
  ...spots("roof_vent", 0, [151, -140.6], [152.2, -137.9], [158, -138.8]),
  ...spots("roof_duct", 253, [144.2, -149]),
  ...spots("roof_duct", 329, [145.6, -152.2]),
  // Social Sciences: the white row beside the plant room, domes and fans on it, the unit at the south end, the posts along the edges
  ...spots("roof_unit", 238, [196.9, -144.2], [198.2, -142.1], [199.5, -140], [200.8, -137.9]),
  ...spots("roof_unit", 150, [222.3, -103.6], [224.4, -104.9]),
  ...spots("roof_skylight", 60, [199.6, -149.9], [203.7, -152.4]),
  ...spots("roof_fan", 0, [206.4, -148.2], [205.5, -145.6], [208.5, -145.8], [206, -144.1], [203.6, -142.6]),
  ...spots("roof_vent", 0, [202.2, -134.2], [205.4, -128.6], [208.8, -122.7], [212.2, -117], [215.3, -111], [213.5, -148.6], [216.9, -142.6], [220.1, -136.9],
    [223.4, -131.2], [226.8, -125.3], [230.1, -119.6], [216.1, -150], [219.5, -144], [223, -138.1], [226.1, -132.6], [229.4, -126.7], [219, -120.4], [209.8, -119.7]),
  // Biological Sciences: skylights, stacks and units its model leaves out
  ...spots("roof_skylight", 330, [316.1, -243.7], [319.3, -245.3], [297, -232.9]),
  ...spots("roof_fan", 0, [321.8, -249.6], [322.5, -248], [341.1, -213.2]),
  ...spots("roof_unit", 60, [298, -213.4]),
  ...spots("roof_unit", 155, [324.4, -196.7], [326.6, -197.7]),
  ...spots("roof_box", 330, [308.5, -210.9], [308.3, -209.2]),
  ...spots("roof_gooseneck", 60, [336.8, -221]),
  // Mathematical Sciences: the unit on the north entrance
  ...spots("roof_unit", 180, [148.3, -238]),
];
