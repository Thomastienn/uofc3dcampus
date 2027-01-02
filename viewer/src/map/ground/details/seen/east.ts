// What the City aerial of Sep 2026 and photos show in the east of the campus (x 60..420, z -100..200), on top of the four first files.
// Sources: models/_details/refpack/east.md.
import { worldToLatLon } from "../../../../campus/model.ts";
import type { Item } from "../../furniture.ts";
import type { DetailKind, Spot } from "../kinds.ts";

/** Kinds of models/_props at [x east, z south, bearing] in world metres. */
const put = (kind: string, ...at: [number, number, number][]): Item[] => at.map(([x, z, dir]) => ({ kind, at: worldToLatLon(x, z), dir }));
/** The same for details. */
const spots = (kind: DetailKind, dir: number, ...at: [number, number][]): Spot[] => at.map((p) => ({ kind, at: p, dir }));

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const EAST_FURNITURE: Item[] = [
  // lamps that the survey from an older aerial lacks, each by its foot and its shadow: the lawns round the Garden of Learning
  ...put("lamp", [132.4, -18, 0], [120.3, -10.2, 0], [170.8, 3.8, 0], [162.6, -11.4, 0]),
  // Swann Mall and the walk from the library
  ...put("lamp", [111.6, 38.4, 0], [122.4, 50.9, 0], [147, 35.1, 0], [146.8, 53.7, 0]),
  // Murray Fraser Hall: its circle, and the sunken court west of it
  ...put("lamp", [154.1, 89.6, 0], [148.9, 99.9, 0], [70.6, 115.2, 0], [75.7, 108.1, 0], [80.6, 116.7, 0]),
  // Administration, the walk along its south-west end
  ...put("lamp", [197.6, 38.8, 0], [200.7, 44.8, 0]),
  // along Campus Place
  ...put("lamp", [73.2, 185.6, 0], [81.6, 184.3, 0], [99.8, 162.2, 0], [115.5, 161.3, 0], [153, 175.3, 0]),
  // the park north of Scurfield Hall, and its west yard
  ...put("lamp", [276.7, 7.9, 0], [320.2, 37.8, 0], [307.7, -14, 0], [331.4, 19.2, 0], [358.5, -70.8, 0], [417.4, 27.2, 0], [415.2, 88.6, 0], [323.7, 125.3, 0]),
  // round Mathison Hall
  ...put("lamp", [334, 144, 0], [315.4, 155, 0], [343.1, 159.2, 0], [324.2, 170, 0], [404.4, 167.9, 0]),
  // the Child Care Centre's yard
  ...put("lamp", [330.8, 109, 0]), // at the bike racks by Scurfield's south door
  ...put("lamp", [397.2, -13, 0], [401.1, -50.9, 0]),
  // lot east of Administration: a pole on the walk, its arm over the stalls
  ...put("road_lamp_black", [259.7, -26.1, 62]),
  // the open square by Craigie Hall
  ...put("guidepost", [172.4, 140.8, 0]),
  // pale slabs in the new bed at the corner of Science A
  ...put("boulder_pale", [68.4, -92.6, 20], [66.3, -91.7, 110], [74, -91, 80], [71.7, -88.1, 130], [73.4, -88, 10], [76.4, -84.8, 120], [79.1, -82.6, 110], [80.2, -82.1, 120],
    [82, -81.4, 90], [85.1, -84.2, 125], [89.8, -80.5, 15], [91.4, -79.3, 20], [93.2, -80.9, 40], [83.3, -95.4, 345], [83.4, -93.8, 350], [81, -96.6, 60]),
  // Scurfield Hall east: a low concrete seat by the door, four long benches along the bed
  ...put("stone_block", [395.6, 85, 333], [396.4, 84.6, 333], [397.2, 84.2, 333], [398, 83.8, 333]),
  ...put("bench_grey", [404.6, 119.6, 62], [406.2, 122, 62], [409.3, 127, 62], [410.3, 129, 62]),
  // long seat in the corner of two walks by the Canadian flag; a directory at the south end of the walk to lot 10
  ...put("bench_slab", [158.6, 40.2, 4], [160.9, 40.4, 4]),
  ...put("info_board", [107.9, 197.4, 62]),
  // red chairs on the lawns
  ...put("chair_adirondack", [328.6, -9, 200], [167.2, 26.8, 220], [255.8, -92, 180]),
  // the Child Care Centre's service yard
  ...put("dumpster", [371.3, -20.6, 62]),
];

/** Kinds of models/_details, world metres. */
export const EAST: Spot[] = [
  // the sign at the entry of lot 10, the tub by Mathison Hall's trees, the guard posts at the Education dock, two low lights by Scurfield Hall's light well
  ...spots("board_slate", 50, [117.8, 184]),
  ...spots("tub_concrete", 0, [347.7, 173.1]),
  ...spots("guard_post_red", 0, [261.6, 181.1], [262.4, 182.1]),
  ...spots("bollard_light", 0, [390.2, 103.5], [394.7, 111.3]),
  // yard of Professional Faculties: the blue one of the three containers
  ...spots("container_blue", 313, [279.55, 42.6]),

  // Child Care Centre: its yard
  ...spots("gazebo_grey", 62, [399.2, -34.1], [367.9, -24], [385.3, -53.4]),
  ...spots("garden_shed", 152, [397.2, -50.1]),
  ...spots("play_tower", 62, [388.6, -13.8], [393.3, -16]),
  ...spots("play_house", 152, [396.9, -44.3], [399.4, -44.1], [398.8, -38.5]),
  ...spots("tire", 0, [387.8, -52.5], [389.4, -53.3], [390.2, -54], [391.7, -53.6], [390.8, -51.8], [391.5, -51.7], [392.5, -50.9], [391, -55.7], [395.8, -49.5], [395, -44.7]),
  // and its roof
  ...spots("roof_vent", 0, [384.3, -47.9], [391.9, -34.1], [387.6, -32.6], [374.9, -25.6]),
  ...spots("roof_gooseneck", 180, [381.3, -46.4], [384.7, -46.4], [391.1, -33.5], [373.9, -24.6], [366.1, -31.7]),

  // Administration's roof: short pipes, two units and a hooded one by the skylight, the pipe run along it
  ...spots("roof_vent", 0, [188.1, -61.3], [185, -56.2], [193.5, -56.5], [190.3, -48.6], [202.7, -47.9], [196.6, -47], [202.3, -39.6], [207.5, -30.6], [211.3, -29.8], [216.5, -24.1],
    [184.6, -10], [193.2, 1.1], [189.3, 7.6], [224.2, 4.3], [228.9, -8.5], [210.8, 28.9], [233.7, 15.8]),
  ...spots("roof_unit", 62, [181.3, -42]),
  ...spots("roof_unit", 332, [208.9, -27.4]),
  ...spots("roof_gooseneck", 180, [200.2, -44.5], [192.2, -43.9], [200.4, 9.2]),
  ...spots("roof_hatch", 152, [229.3, 24]),
  ...spots("roof_pipes", 60, ...Array.from({ length: 8 }, (_, i): [number, number] => [195.9 + 1.5 * i, -44.6 + 2.62 * i])),

  // Professional Faculties: white vents in pairs, a fan and a unit (the four tall fans are in its model)
  ...spots("roof_vent", 0, [210.1, 48.4], [210.7, 49.4], [234.6, 42.9], [236.5, 41.9], [251.9, 42.9], [252.4, 43.8], [253.3, 51.1], [253.8, 52], [255.7, 55.3], [256.2, 56.3], [255.8, 46.7],
    [212.8, 68.7], [213.5, 68.3], [214.2, 68], [215.1, 67.4], [208.7, 63.2], [213.2, 59.8], [168.7, 84], [169.3, 84.8], [176.4, 91.7], [177.4, 93.5], [171.2, 105.4], [172.2, 104.9],
    [173.6, 104.3], [174.6, 103.7], [170.1, 100]),
  ...spots("roof_fan", 0, [178, 99.5]),
  ...spots("roof_unit", 332, [173.2, 101.5]),

  // Murray Fraser Hall (its five big fans are in its model): two small fans, the pipe frame, a hatch on each lower roof, short pipes in rows
  ...spots("roof_fan", 0, [103.6, 120.3], [135.4, 125.4]),
  ...spots("roof_pipes", 30, [100.8, 122.1], [103.3, 123.6]),
  ...spots("roof_hatch", 0, [126.9, 93.9], [111.7, 134.2]),
  ...spots("roof_gooseneck", 180, [87.1, 92.5], [122.3, 98.5]),
  ...spots("roof_vent", 0, [125.5, 114.3], [125.5, 115], [125.5, 118.9], [125.5, 119.6], [125.5, 125], [125.5, 125.7], [125.5, 130.7], [125.5, 133.2], [131.9, 116.3], [135.6, 116.3], [136.2, 116.3],
    [84.5, 103.2], [84, 98.7], [95.6, 100.8], [95.1, 108.7], [114.9, 122], [104, 124.6], [104, 125.3], [98.7, 122], [99.5, 121.6],
    [129.8, 130.9], [134.2, 131.1], [129, 121.7]),

  // Science A: two hatches, a cluster of pipes at the corner
  ...spots("roof_hatch", 62, [97.4, -95.3], [89.3, -90.9]),
  ...spots("roof_vent", 0, [93.3, -84.2], [93.9, -83.6], [97.5, -90.7]),

  // Scurfield Hall: pipes, two hoods near the east end
  ...spots("roof_vent", 0, [380.6, 37.6], [370, 43.8], [349, 56], [337.5, 63.9], [338.5, 62.4], [328.3, 68.2], [329.4, 69.6], [331.2, 74.2], [394.8, 54.5], [402.2, 62.5], [401.1, 63.3],
    [396.2, 67.8], [399.6, 72.7], [389.1, 78.9], [374.2, 77.6], [357.6, 97.1], [344.5, 98.3], [347.5, 103.5], [378.9, 85.3], [363.9, 85.1]),
  ...spots("roof_gooseneck", 180, [392.4, 66.6], [394.5, 65.2]),

  // Mathison Hall: white vents all over, two of its fans (the model has the other three), sheet-metal hoods, a bank of pipes
  ...spots("roof_vent", 0, [376.9, 111.8], [371.4, 114.8], [381.4, 119.7], [375.9, 122.8], [385.8, 127.7], [380.3, 130.7], [390.1, 135.2], [389.3, 146.5], [394.7, 143.3], [393.8, 154.2],
    [359.4, 128.6], [363.3, 135.2], [356.9, 138.8], [367.1, 141.9], [360.7, 145.5], [356.3, 148.1], [366.2, 146.3], [366.8, 147.6], [368.2, 149.4], [364.2, 151.5], [359.8, 154.1],
    [371, 153.7], [374.5, 154.8], [368.2, 158.3], [355.4, 156.6], [343.7, 117], [342.1, 123.3], [337.6, 125.8], [345.1, 128.3], [340.7, 131], [353.1, 132.2], [348.7, 134.7], [344.3, 137.2],
    [352.6, 141.4], [348.1, 144], [355.7, 122.5], [343.3, 124.7], [343.3, 125.6], [363.9, 161], [359.3, 163.4], [367.5, 167.5], [363, 170], [370.5, 172.7], [365.9, 174.6], [396.9, 159.3], [402.4, 156.2], [399.3, 150.9]),
  ...spots("roof_gooseneck", 180, [358.8, 134], [363.3, 148.6], [364.6, 147.6], [365, 150.1], [354.7, 135]),
  ...spots("roof_fan", 0, [372.7, 153.3], [341.4, 126.2]),
  ...spots("roof_unit", 152, [368.5, 155.7], [371, 158.6], [343.5, 127.8]),
  ...spots("roof_unit", 242, [346.4, 119]),
];
