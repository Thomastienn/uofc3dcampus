// What the City aerial of Sep 2026 and photos show in the engineering of the campus (x -240..60, z -400..-100), on top of the four first files.
// Sources: models/_details/refpack/engineering.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details; a place without a bearing looks the same from all sides. */
const spots = (kind: DetailKind, ...at: [number, number, number?][]): Spot[] => at.map(([x, z, dir = 0]) => ({ kind, at: [x, z], dir }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const ENGINEERING_FURNITURE: Item[] = [
  // Post-top lamps of the walks that the city's list leaves out, each at the foot of its shadow. The Engineering courts
  ...put("lamp", [-142.5, -214.4, 0], [-142.1, -189.4, 0], [-129.6, -200.8, 0], [-158.7, -202.1, 0], [-146, -142.3, 0]),
  // north of Engineering, EEEL's south side, between EEEL and Earth Sciences
  ...put("lamp", [-63.1, -359.5, 0], [-7.4, -307.9, 0], [39.4, -304.9, 0], [13.3, -280.2, 0], [28.4, -279.8, 0], [23.1, -257.9, 0]),
  // south of ICT, and the crossing walks between Taylor Institute and Science B
  ...put("lamp", [-19.3, -196, 0], [-16.9, -165.7, 0], [-23.4, -146.8, 0], [-47.7, -125.1, 0], [-33.7, -116.4, 0], [-19, -115.7, 0]),
  // Tall lamps with an arm: two over the drive west of EEEL, the nearer one with a banner; Lot 21's drive, two; north of CCIT
  ...put("lamp_arc_campaign", [-50.6, -347.1, 90]),
  ...put("road_lamp_black", [-53.8, -330, 90], [-222.7, -349.6, 150], [-223, -327.3, 0], [-199.1, -299, 270]),
  // Upright information boards, 2.5 m high: west of the walk to EEEL, Engineering's crossing walks, ICT south, MacEwan Hall north,
  // Earth Sciences' west door, the drop-off by Taylor Institute
  ...put("info_board", [-73.7, -313.6, 185], [-108.6, -185, 190], [-44, -213.2, 180], [-44.3, -106, 185], [31.7, -260.6, 185], [-128.8, -111.7, 180]),
  // Two benches by the bed with the rock, EEEL
  ...put("bench", [-9.3, -310.7, 0], [-7.2, -310.7, 0]),
  // The south half of the row of hoops at Taylor Institute's east door
  ...put("bike_rack", [-56.4, -144.7, 330]),
  // Red chairs in the trees west of Science B, one in use
  ...put("chair_adirondack", [-26.6, -170.1, 200], [-32.7, -174.7, 150], [-20.8, -180.7, 180]),
  // Open waste containers: the head of Lot 21, north of CCIT, the lane by Engineering F, the builders' yard. The second and fourth are really 4 m long
  ...put("rolloff", [-179.2, -358.2, 0], [-213.4, -315.6, 0], [-215, -153.2, 90], [-230.4, -179.8, 0]),
  ...put("dumpster", [-212.5, -148, 0]), // the real ones are two, side by side
  // The builders' yard: silver pipes in four heaps, and the barrier at the kerb of the lane south of it
  ...put("pipe_stack", [-236.9, -198.9, 8], [-237.1, -196.9, 8], [-237.3, -195.1, 5], [-237.5, -193.2, 5]),
  ...put("jersey_barrier", [-218.1, -111.8, 325]),
  // Lids and drains in the paving: west of Taylor Institute, the drop-off, the Science B court
  ...put("manhole", [-129.7, -134.3, 0], [-136.3, -130.9, 0], [-125.6, -111, 0], [-128.8, -109.5, 0], [-147, -124.2, 0], [49.3, -111.1, 0]),
  ...put("catch_basin", [-136.9, -116.7, 30], [-133.5, -130.1, 0]),
];

/** Kinds of models/_details, world metres. */
export const ENGINEERING: Spot[] = [
  // Shipping containers: two end to end by the trees of Lot 21, a red one in Engineering C's dock (2 m out of its place, as the model's
  // dock is shallower), two blue ones in the shade of CCIT's north side
  ...spots("container_grey", [-171.8, -329.4, 130], [-166.1, -323.8, 135]),
  ...spots("container_red", [-157.5, -328.8, 135]),
  ...spots("container_blue", [-215.6, -298.5, 90], [-209.5, -298.5, 90]),
  // General Services yard: a pale shed by the trees, brown stacks; more of these north of CCIT
  ...spots("container_grey", [-206.3, -197.7, 90]),
  ...spots("pallet_stack", [-228.1, -191.5, 10], [-226.4, -191.2, 10], [-235.6, -297.4, 20]),
  // Air shafts: a fourth in the lawn of Lot 21, and the tall one by Taylor Institute
  ...spots("air_shaft", [-220, -357.2, 180]),
  ...spots("shaft_tall", [-122.7, -142.6, 30]),
  // Decks over the air intakes of ICT and of CCIT
  ...spots("intake_deck", [-13.3, -211.8, 180], [-244.2, -254.3, 90]),
  // Beds of the young trees in the Science B court
  ...spots("bed_green", [40.1, -116.6, 18], [50.2, -113.9, 18], [38.9, -124.4, 18], [41.7, -123.4, 18], [51.7, -121.4, 18]),
  // Lids in the lawns: three in a row north-east of Engineering, a pale one set askew by the drop-off
  ...spots("valve_cap", [-68.2, -323.1], [-67.6, -323.1], [-67, -323.1]),
  ...spots("lid_square", [-163.2, -125.9, 45]),

  // Roofs. Every spot is moved back by the lean of the picture at its roof's height (refpack). CCIT
  ...spots("roof_gooseneck", [-227.9, -290], [-218.1, -291.2], [-227.8, -277.8], [-216.1, -280], [-227.5, -270.3], [-231, -276.3], [-230.8, -271]),
  ...spots("roof_fan", [-210.8, -275.3], [-210.8, -271.7]),
  // Engineering C, and its tall part
  ...spots("roof_gooseneck", [-128.5, -344.4], [-121.9, -344.4], [-120.4, -344.4], [-143.8, -339.6], [-108.5, -335.6], [-147.4, -299.7], [-145.9, -299.7], [-121.9, -297], [-118.8, -297]),
  ...spots("roof_unit", [-140, -341, 0], [-128.5, -334.3, 90], [-132.4, -311.8, 0], [-162.9, -292.5, 0]),
  ...spots("roof_vent", [-131.8, -341], [-130.6, -341], [-128.4, -341], [-123.5, -341], [-143.2, -343.8], [-106.3, -334.1], [-113.1, -343.6], [-97.9, -343.6], [-97.9, -352.3], [-112, -352.3], [-161.2, -299.7], [-156.8, -301.8]),
  ...spots("roof_hatch", [-143.2, -321.8], [-140.6, -312.9], [-140.6, -308.2]),
  // Engineering D
  ...spots("roof_unit", [-185.6, -290.2, 0]),
  ...spots("roof_duct", [-178.6, -276.8, 90]),
  ...spots("roof_hatch", [-192.8, -282]),
  ...spots("roof_fan", [-191.9, -273.9]),
  ...spots("roof_gooseneck", [-170.3, -281]),
  ...spots("roof_vent", [-172.8, -280.6], [-169.4, -278.1], [-181.9, -273], [-196.8, -285.3], [-181.8, -285.4]),
  // Engineering E: the lecture halls, then the long block
  ...spots("roof_hatch", [-177, -269.9]),
  ...spots("roof_vent", [-173.8, -267.1], [-173.1, -267.1], [-186.6, -242], [-186.5, -224.3], [-178.1, -220.5]),
  ...spots("roof_gooseneck", [-179.5, -207], [-163.9, -204.1], [-164.3, -199.1], [-181.6, -197.1], [-179.2, -182.7]),
  ...spots("roof_vent", [-183.1, -204.8], [-177.9, -204.8], [-168.5, -204.8], [-163.2, -204.8], [-173.9, -211.1], [-178.1, -199.2], [-166.6, -173.6], [-165.6, -173.6], [-164.7, -173.6]),
  // Engineering F: two rows of five vents over the pale roof, and single units
  ...[-159.3, -155].flatMap((z) => spots("roof_vent", [-200.4, z], [-197.4, z], [-194.3, z], [-191.3, z], [-188.1, z])),
  ...spots("roof_gooseneck", [-192.1, -157.7], [-176, -158.9], [-168.9, -158.9]),
  ...spots("roof_hatch", [-157.9, -163.7], [-157.9, -152.6]),
  // Engineering G, among the solar panels
  ...spots("roof_fan", [-160, -251.2], [-118.5, -245]),
  ...spots("roof_vent", [-155.7, -254], [-155.5, -252.2], [-165.4, -277.2]),
  ...spots("roof_gooseneck", [-117.1, -245.9], [-121.2, -243.8]),
  ...spots("roof_hatch", [-140.6, -239.2]),
  // Engineering A and the low roof north of it
  ...spots("roof_unit", [-104.9, -254.2, 0], [-101.7, -252.3, 0], [-96.2, -260.2, 0], [-101.8, -232.6, 0], [-101.2, -279.8, 0]),
  ...spots("roof_duct", [-105.8, -225.9, 0], [-101, -225.2, 0]),
  ...spots("roof_fan", [-99.6, -226.5]),
  ...spots("roof_vent", [-99.4, -248.1], [-96.2, -234.2], [-95.5, -234.2], [-94.5, -257.8]),
  ...spots("roof_gooseneck", [-93, -271.5], [-90.9, -266.5]),
  // ICT: single vents of the tower, a cowl and a hatch on the halls, the unit on the link to Earth Sciences
  ...spots("roof_vent", [-32.9, -265.1], [-41.6, -260.5], [-10.2, -260.7], [-9.9, -230.9], [-20.9, -215.4]),
  ...spots("roof_gooseneck", [-32.2, -257.6], [-72.2, -262.8]),
  ...spots("roof_hatch", [-51.9, -260.3], [7.1, -239.8]),
  ...spots("roof_unit", [36.9, -233.6, 90]),
  // Earth Sciences
  ...spots("roof_gooseneck", [47.2, -271.5], [44.1, -270.4], [47.2, -266.8], [47.8, -258.2], [48.5, -250.7], [47.9, -243.4], [42.8, -241], [57.8, -258.8], [52.6, -218.2]),
  ...spots("roof_vent", [59.3, -223.5], [44.8, -186.6]),
  // the two skylights of Science B's north hall
  ...spots("roof_skylight", [48.4, -193.1], [51.9, -193.1]),
  // EEEL
  ...spots("roof_gooseneck", [-13.3, -351.4], [-13.3, -321.7], [12.1, -321.9], [32, -321.4], [37.9, -321.9], [38.2, -351.3]),
  ...spots("roof_hatch", [25.2, -326.7], [54.9, -326.6], [47.6, -342.6]),
  // Taylor Institute
  ...spots("roof_fan", [-101.8, -122.1], [-81.4, -133.6], [-75.5, -100.8]),
  ...spots("roof_gooseneck", [-57.1, -111.5], [-89.9, -105.2], [-90.9, -102.3]),
  ...spots("roof_vent", [-89.6, -139.2]),
  ...spots("roof_hatch", [-63.7, -108.5]),
  // Science B
  ...spots("roof_unit", [0.7, -151.9, 90], [3.9, -151.9, 90]),
  ...spots("roof_duct", [19, -149.9, 90]),
  ...spots("roof_skylight", [20.2, -161.6]),
  ...spots("roof_fan", [30.8, -154.2], [30.8, -152.6]),
  ...spots("roof_gooseneck", [48, -167.3], [48.3, -165.5], [23.3, -150.2], [28.2, -155.7], [27.7, -143.8], [22.3, -143.5], [43.8, -143.5], [10.6, -166.7], [8.3, -165.8], [12.4, -166.7]),
  ...spots("roof_hatch", [24, -144.1], [25.4, -144.1], [14, -163.8]),
  ...spots("roof_vent", [23, -156.7], [0.2, -120.7]),
];
