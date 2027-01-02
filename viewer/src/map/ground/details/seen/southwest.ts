// What the City aerial of Sep 2026 and photos show in the southwest of the campus (x -600..-90, z 200..400), on top of the four first files.
// Sources: models/_details/refpack/southwest.md.
import type { Item } from "../../furniture.ts";
import type { Spot } from "../kinds.ts";

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const SOUTHWEST_FURNITURE: Item[] = [
  // Path lamps with a round head, at the foot of each pole (aerial): along the residences' drives and paths, then along 24 Avenue
  { kind: "lamp", at: [51.0750718, -114.1362482], dir: 270 },
  { kind: "lamp", at: [51.0748011, -114.1352505], dir: 300 },
  { kind: "lamp", at: [51.0746662, -114.1353865], dir: 270 },
  { kind: "lamp", at: [51.0749531, -114.1348168], dir: 180 },
  { kind: "lamp", at: [51.0749306, -114.1335285], dir: 225 },
  { kind: "lamp", at: [51.0747337, -114.1332394], dir: 225 },
  { kind: "lamp", at: [51.0748578, -114.1332866], dir: 90 },
  { kind: "lamp", at: [51.0748047, -114.1326868], dir: 90 },
  { kind: "lamp", at: [51.0752841, -114.1325036], dir: 90 },
  { kind: "lamp", at: [51.0749495, -114.1321371], dir: 300 },
  { kind: "lamp", at: [51.0750484, -114.1318738], dir: 45 },
  { kind: "lamp", at: [51.0761150, -114.1326310], dir: 150 },
  { kind: "lamp", at: [51.0759756, -114.1326811], dir: 90 },
  { kind: "lamp", at: [51.0760916, -114.1321729], dir: 60 },
  { kind: "lamp", at: [51.0745268, -114.1365116], dir: 90 },
  { kind: "lamp", at: [51.0745286, -114.1369225], dir: 180 },
  { kind: "lamp", at: [51.0745502, -114.1382022], dir: 180 },
  { kind: "lamp", at: [51.0745007, -114.1383138], dir: 270 },
  { kind: "lamp", at: [51.0745088, -114.1353450], dir: 180 },
  { kind: "lamp", at: [51.0745106, -114.1350258], dir: 180 },
  { kind: "lamp", at: [51.0745115, -114.1340453], dir: 180 },
  { kind: "lamp", at: [51.0745142, -114.1330719], dir: 180 },
  { kind: "lamp", at: [51.0745133, -114.1324420], dir: 180 },
  { kind: "lamp", at: [51.0745097, -114.1317821], dir: 180 },
  { kind: "lamp", at: [51.0745169, -114.1314801], dir: 180 },
  { kind: "lamp", at: [51.0746887, -114.1362869], dir: 270 },
  { kind: "lamp", at: [51.0750979, -114.1344546], dir: 180 },
  { kind: "lamp", at: [51.0753956, -114.1322803], dir: 60 },
  { kind: "lamp", at: [51.0755494, -114.1330862], dir: 0 },
  // Road lights with a bent arm (aerial: foot, and the way the arm's shadow points)
  { kind: "road_lamp_black", at: [51.0745664, -114.1383525], dir: 290 },
  { kind: "road_lamp_black", at: [51.0751258, -114.1379731], dir: 280 },
  { kind: "road_lamp_black", at: [51.0759298, -114.1367192], dir: 100 },
  { kind: "road_lamp_black", at: [51.0760800, -114.1365789], dir: 105 },
  { kind: "road_lamp_black", at: [51.0760440, -114.1361838], dir: 235 },
  { kind: "road_lamp_black", at: [51.0760062, -114.1359233], dir: 230 },
  { kind: "road_lamp_black", at: [51.0759046, -114.1363814], dir: 50 },
  { kind: "road_lamp_black", at: [51.0752814, -114.1363599], dir: 200 },
  { kind: "road_lamp_black", at: [51.0746060, -114.1363685], dir: 278 },
  { kind: "road_lamp_black", at: [51.0749558, -114.1354037], dir: 70 },
  { kind: "road_lamp_black", at: [51.0746743, -114.1356012], dir: 85 },
  { kind: "road_lamp_black", at: [51.0750367, -114.1349456], dir: 275 },
  { kind: "road_lamp_black", at: [51.0747481, -114.1329659], dir: 100 },
  { kind: "road_lamp_black", at: [51.0759585, -114.1320455], dir: 320 },
  { kind: "road_lamp_black", at: [51.0745169, -114.1314329], dir: 95 },
  { kind: "road_lamp_black", at: [51.0755700, -114.1321686], dir: 280 },
  // The same with banners, the colour of which the aerial does not show: the corners of the lawn at University Gate
  { kind: "lamp_arc_campaign", at: [51.0752787, -114.1318781], dir: 275 },
  { kind: "lamp_arc_campaign", at: [51.0751555, -114.1316691], dir: 260 },
  // Car park lights: between the rows of the west lot, on the south edge of the lot by 24 Avenue, and the two with an arm each way in Lot 3 (two lights back to back)
  { kind: "road_lamp_black", at: [51.0756959, -114.1385414], dir: 0 },
  { kind: "road_lamp_black", at: [51.0746150, -114.1380476], dir: 0 },
  { kind: "road_lamp_black", at: [51.0746168, -114.1373605], dir: 0 },
  { kind: "road_lamp_black", at: [51.0746159, -114.1370184], dir: 0 },
  { kind: "road_lamp_black", at: [51.0758111, -114.1319367], dir: 243 },
  { kind: "road_lamp_black", at: [51.0758111, -114.1319367], dir: 63 },
  { kind: "road_lamp_black", at: [51.0756699, -114.1318122], dir: 243 },
  { kind: "road_lamp_black", at: [51.0756699, -114.1318122], dir: 63 },
  // Transit shelter of the stop at Upton Place
  { kind: "bus_shelter", at: [51.0745061, -114.1359763], dir: 180 },
  // Yamnuska Hall south: the yellow box and the pair of bins on the pad by the rack, two benches across from each other at the path
  { kind: "grit_box", at: [51.0746177, -114.1372603], dir: 180 },
  { kind: "bin_twin", at: [51.0746302, -114.1372775], dir: 180 },
  { kind: "bench_grey", at: [51.0745889, -114.1373505], dir: 180 },
  { kind: "bench_grey", at: [51.0745556, -114.1373505], dir: 0 },
  // Kananaskis Hall: the yellow box by the west door
  { kind: "grit_box", at: [51.0753812, -114.1352448], dir: 225 },
  // Aurora Hall yard: the open bin full of wood, and the one of rubble at the end of the drive
  { kind: "rolloff", at: [51.0749801, -114.1344332], dir: 172 },
  { kind: "rolloff", at: [51.0749261, -114.1346350], dir: 188 },
  // Cabinet on its pad in the lawn west of Cascade Hall
  { kind: "util_cabinet", at: [51.0756141, -114.1382680], dir: 180 },
  // Lids and grates in the drives
  { kind: "manhole", at: [51.0753623, -114.1380504], dir: 0 },
  { kind: "manhole", at: [51.0746914, -114.1369740], dir: 0 },
  { kind: "manhole", at: [51.0757688, -114.1367321], dir: 0 },
  { kind: "manhole", at: [51.0750889, -114.1364787], dir: 0 },
  { kind: "manhole", at: [51.0745214, -114.1363442], dir: 0 },
  { kind: "manhole", at: [51.0744936, -114.1382680], dir: 0 },
  { kind: "catch_basin", at: [51.0746851, -114.1374907], dir: 0 },
  { kind: "catch_basin", at: [51.0745628, -114.1364343], dir: 10 },
  { kind: "catch_basin", at: [51.0761393, -114.1364701], dir: 30 },
  { kind: "catch_basin", at: [51.0747544, -114.1354137], dir: 35 },
  { kind: "catch_basin", at: [51.0744693, -114.1365646], dir: 0 },
  { kind: "catch_basin", at: [51.0744729, -114.1380733], dir: 0 },
];

/** Kinds of models/_details, world metres. */
export const SOUTHWEST: Spot[] = [
  // The roof of an underground room, with gratings, in the lawn west of Cascade Hall
  { kind: "vent_vault", at: [-582.3, 225.9], dir: 0 },
  // Aurora Hall yard: the pale enclosure on its pad
  { kind: "plant_box", at: [-309.2, 347.2], dir: 163 },
  // Heating plant, west yard: the generator in its long cream house and a smaller one beside it; its south-west corner: two pairs of coolers
  { kind: "generator_box", at: [-627.9, 348.2], dir: 270 },
  { kind: "plant_box", at: [-634.7, 348.2], dir: 270 },
  { kind: "container_grey", at: [-628.6, 344.1], dir: 180 },
  { kind: "chiller", at: [-624.2, 370.2], dir: 270 },
  { kind: "chiller", at: [-617.7, 372.9], dir: 180 },
  // Dining Centre yard: the container in its pen; stacks along the wall of the dock
  { kind: "container_grey", at: [-177.8, 254.5], dir: 150 },
  { kind: "pallet_stack", at: [-206.7, 241.5], dir: 105 },
  { kind: "pallet_stack", at: [-207.8, 245.5], dir: 105 },
  { kind: "pallet_stack", at: [-208.8, 249], dir: 105 },
  // Lids in the lawns
  { kind: "lid_square", at: [-127, 386.9], dir: 0 },
  { kind: "lid_square", at: [-277.8, 296.6], dir: 20 },
  { kind: "lid_square", at: [-278, 297.8], dir: 20 },
  { kind: "lid_square", at: [-422.6, 283.6], dir: 0 },
  { kind: "lid_square", at: [-422.5, 285.5], dir: 0 },
  { kind: "lid_square", at: [-194.7, 383], dir: 0 },
  { kind: "irrigation_box", at: [-558.7, 254.5], dir: 0 },
  { kind: "irrigation_box", at: [-558.2, 254.5], dir: 0 },
  { kind: "irrigation_box", at: [-557.7, 254.5], dir: 0 },
  // Yamnuska Hall: the vents of the south wing's west half
  { kind: "roof_vent", at: [-535.1, 350.6], dir: 0 },
  { kind: "roof_vent", at: [-532.1, 347], dir: 0 },
  { kind: "roof_vent", at: [-531.6, 348.1], dir: 0 },
  { kind: "roof_vent", at: [-529.7, 347], dir: 0 },
  { kind: "roof_vent", at: [-529.7, 351], dir: 0 },
  { kind: "roof_vent", at: [-526.8, 350.4], dir: 0 },
  { kind: "roof_vent", at: [-525, 348.1], dir: 0 },
  { kind: "roof_vent", at: [-523.8, 346.7], dir: 0 },
  { kind: "roof_vent", at: [-518.7, 348.1], dir: 0 },
  { kind: "roof_vent", at: [-517.9, 347], dir: 0 },
  { kind: "roof_vent", at: [-517.9, 351], dir: 0 },
  { kind: "roof_vent", at: [-516, 346.6], dir: 0 },
];
