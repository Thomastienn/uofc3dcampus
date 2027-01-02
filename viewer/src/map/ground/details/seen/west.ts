// What photos and aerials show on the west of the main campus. Sources: models/_details/refpack/west.md.
import type { Item } from "../../furniture.ts";
import type { Spot } from "../kinds.ts";

/** Kinds of models/_props, [lat, lon], drawn at every level with scenery. */
export const WEST_FURNITURE: Item[] = [
  // Child Development Centre yard: the table beside the west shelter
  { kind: "picnic_table", at: [51.074697, -114.144563], dir: 45 },
  // Physical Plant: red chairs on the striped plaza, its table under the trees, the waste station where the path meets it
  { kind: "chair_adirondack", at: [51.074730, -114.142965], dir: 250 },
  { kind: "chair_adirondack", at: [51.074720, -114.142967], dir: 290 },
  { kind: "chair_adirondack", at: [51.074710, -114.142963], dir: 330 },
  { kind: "picnic_table", at: [51.074763, -114.142902], dir: 62 },
  { kind: "waste_basket", at: [51.074799, -114.143131], dir: 159 },
  // General Services yard: roll-off bins, stone and timber packs, the soil heap
  { kind: "rolloff", at: [51.076625, -114.144264], dir: 217 },
  { kind: "rolloff", at: [51.076504, -114.144081], dir: 180 },
  { kind: "rolloff", at: [51.076570, -114.143842], dir: 180 },
  { kind: "rolloff", at: [51.076051, -114.144675], dir: 213 },
  { kind: "rolloff", at: [51.075963, -114.144642], dir: 174 },
  { kind: "lumber_stack", at: [51.076640, -114.144057], dir: 0 },
  { kind: "lumber_stack", at: [51.076619, -114.144060], dir: 0 },
  { kind: "lumber_stack", at: [51.076622, -114.144128], dir: 35 },
  { kind: "dirt_mound", at: [51.076216, -114.144443], dir: 120 },
  // The yard's spare waste bins, in rows along the wall (kind by their size)
  { kind: "bin_twin", at: [51.076340, -114.143783], dir: 90 },
  { kind: "bin_twin", at: [51.076325, -114.143783], dir: 90 },
  { kind: "bin_twin", at: [51.076311, -114.143783], dir: 90 },
  { kind: "bin_twin", at: [51.076297, -114.143783], dir: 90 },
  { kind: "bin_twin", at: [51.076282, -114.143783], dir: 90 },
  // Hawkings Field: benches along the north fence, the bins on the grass, the yellow grit box by the scorer hut
  { kind: "bench_grey_long", at: [51.077605, -114.139900], dir: 180 },
  { kind: "bench_grey_long", at: [51.077606, -114.139745], dir: 180 },
  { kind: "bin_single", at: [51.077561, -114.140294], dir: 180 },
  { kind: "bin_single", at: [51.077595, -114.139984], dir: 180 },
  { kind: "bin_single", at: [51.077561, -114.139833], dir: 180 },
  { kind: "grit_box", at: [51.077590, -114.139496], dir: 90 },
  // The gravel strip south of Hawkings Field
  { kind: "picnic_grey", at: [51.076830, -114.140215], dir: 30 },
  // Olympic Oval service yard: two bins in the walled pens, three at the wall of the hut
  { kind: "dumpster_grey", at: [51.076815, -114.136802], dir: 150 },
  { kind: "dumpster_grey", at: [51.076793, -114.136779], dir: 150 },
  { kind: "dumpster_grey", at: [51.076647, -114.136533], dir: 330 },
  { kind: "dumpster_grey", at: [51.076629, -114.136550], dir: 330 },
  // Olympic Oval east entrance: the waste station by the doors
  { kind: "waste_basket", at: [51.077514, -114.135024], dir: 355 },
  // Cascade Hall front lawn: red chairs
  { kind: "chair_adirondack", at: [51.075879, -114.137844], dir: 200 },
  { kind: "chair_adirondack", at: [51.075866, -114.137856], dir: 20 },
  { kind: "chair_adirondack", at: [51.075884, -114.137329], dir: 110 },
  { kind: "chair_adirondack", at: [51.075877, -114.137309], dir: 200 },
  { kind: "chair_adirondack", at: [51.075868, -114.137302], dir: 300 },
  // Yamnuska Hall courtyards: red chairs in twos and fives on the concrete and under the south wing
  { kind: "chair_adirondack", at: [51.075145, -114.136765], dir: 200 },
  { kind: "chair_adirondack", at: [51.074976, -114.136811], dir: 10 },
  { kind: "chair_adirondack", at: [51.074972, -114.136792], dir: 10 },
  { kind: "chair_adirondack", at: [51.074971, -114.136775], dir: 0 },
  { kind: "chair_adirondack", at: [51.074972, -114.136758], dir: 350 },
  { kind: "chair_adirondack", at: [51.074976, -114.136741], dir: 340 },
  { kind: "chair_adirondack", at: [51.075098, -114.137449], dir: 120 },
  { kind: "chair_adirondack", at: [51.075090, -114.137431], dir: 300 },
  { kind: "chair_adirondack", at: [51.074974, -114.137545], dir: 20 },
  { kind: "chair_adirondack", at: [51.074980, -114.137426], dir: 90 },
  { kind: "chair_adirondack", at: [51.074986, -114.137409], dir: 180 },
  { kind: "chair_adirondack", at: [51.074977, -114.137392], dir: 280 },
  // Yamnuska Hall loading: the bin with a yellow rim at the north wing, one in the south-west dock
  { kind: "dumpster", at: [51.075121, -114.137877], dir: 180 },
  { kind: "dumpster_grey", at: [51.074813, -114.137777], dir: 0 },
  // Outdoor Centre yard: the yellow and red boats of the south end
  { kind: "boat_rack", at: [51.076841, -114.133951], dir: 75 },
  // At the south-west corner of Kananaskis Hall: the long pack of timber beside the wall
  { kind: "lumber_stack", at: [51.075069, -114.134699], dir: 165 },
  // Drains in the circle at the end of University Court
  { kind: "catch_basin", at: [51.076413, -114.133756], dir: 45 },
  { kind: "catch_basin", at: [51.076395, -114.133609], dir: 60 },
  { kind: "catch_basin", at: [51.076302, -114.133773], dir: 45 },
];
export const WEST: Spot[] = [
  // Child Development Centre yard: the two red shelters, the climbing frames, the frame bed on the west lawn
  { kind: "play_roof", at: [-1021.5, 368.5], dir: 225 },
  { kind: "play_roof", at: [-999.3, 378.5], dir: 201 },
  { kind: "play_tower", at: [-1010.6, 370.8], dir: 198 },
  { kind: "play_tower", at: [-995, 370.5], dir: 145 },
  { kind: "play_tower", at: [-990.3, 380.3], dir: 133 },
  { kind: "play_tower", at: [-994, 330], dir: 145 },
  { kind: "planter_box", at: [-1027.5, 357.4], dir: 90 },
  // Community garden south of Field 7: the beds and bare plots that show between the plants
  { kind: "planter_box", at: [-727.4, 221.4], dir: 90 },
  { kind: "planter_box", at: [-720.6, 217.4], dir: 90 },
  { kind: "planter_box", at: [-716.7, 217.5], dir: 90 },
  { kind: "planter_box", at: [-709.2, 217.3], dir: 90 },
  { kind: "planter_box", at: [-702.5, 217], dir: 90 },
  { kind: "planter_box", at: [-698, 217.5], dir: 90 },
  { kind: "planter_box", at: [-693.6, 217.3], dir: 90 },
  { kind: "planter_box", at: [-690.2, 217.6], dir: 90 },
  { kind: "planter_box", at: [-686.4, 219.4], dir: 90 },
  { kind: "planter_box", at: [-682.6, 217.4], dir: 90 },
  { kind: "planter_box", at: [-677.4, 221.8], dir: 90 },
  { kind: "planter_box", at: [-673, 221.4], dir: 90 },
  // The heap of logs on the gravel strip south of Hawkings Field
  { kind: "log_pile", at: [-693.6, 129.9], dir: 20 },
  // General Services yard: crates along the north edge, stacked pallets in rows by the wall
  { kind: "pallet_stack", at: [-975.5, 153], dir: 0 },
  { kind: "pallet_stack", at: [-977.9, 155.8], dir: 10 },
  { kind: "pallet_stack", at: [-974.4, 155.4], dir: 0 },
  { kind: "pallet_stack", at: [-972.6, 151.2], dir: 0 },
  { kind: "pallet_stack", at: [-968.6, 152.9], dir: 20 },
  { kind: "pallet_stack", at: [-964, 151.3], dir: 0 },
  { kind: "pallet_stack", at: [-957.9, 149.9], dir: 0 },
  { kind: "pallet_stack", at: [-954.6, 151.2], dir: 30 },
  { kind: "pallet_stack", at: [-945.7, 153.9], dir: 0 },
  { kind: "pallet_stack", at: [-940.4, 158.2], dir: 0 },
  { kind: "pallet_stack", at: [-937.4, 157.4], dir: 15 },
  { kind: "pallet_stack", at: [-961.9, 193.5], dir: 90 },
  { kind: "pallet_stack", at: [-961.9, 195.6], dir: 90 },
  { kind: "pallet_stack", at: [-961.3, 199], dir: 90 },
  { kind: "pallet_stack", at: [-961.1, 201], dir: 90 },
  { kind: "pallet_stack", at: [-962.3, 203.2], dir: 90 },
  { kind: "pallet_stack", at: [-962, 205.8], dir: 90 },
  { kind: "pallet_stack", at: [-958.9, 206.2], dir: 90 },
  { kind: "pallet_stack", at: [-961.6, 208.1], dir: 90 },
  { kind: "pallet_stack", at: [-958.9, 208.6], dir: 90 },
  { kind: "pallet_stack", at: [-962.7, 210.3], dir: 90 },
  // Olympic Oval service yard: pale stacks left of the pens
  { kind: "pallet_stack", at: [-478.2, 133.6], dir: 60 },
  { kind: "pallet_stack", at: [-477.4, 135.3], dir: 60 },
  { kind: "pallet_stack", at: [-475.9, 137.3], dir: 60 },
  // The lawn east of the Olympic Oval: the ring of logs by the walk
  { kind: "log_ring", at: [-318.4, 108.8], dir: 180 },
  // Beside Glacier Hall: the pen with a blue cover in it; the kerb blocks round the hatched corner of the lot before Yamnuska Hall
  { kind: "cover_blue", at: [-441.5, 284], dir: 187 },
  { kind: "curb_yellow", at: [-443.8, 323.5], dir: 172 },
  { kind: "curb_yellow", at: [-440.6, 323.15], dir: 180 },
  { kind: "curb_yellow", at: [-445.5, 325.4], dir: 90 },
  { kind: "curb_yellow", at: [-445.5, 328.8], dir: 90 },
  // Yamnuska Hall loading: the blue cart, the boards in the dock
  { kind: "cart_blue", at: [-555.4, 320.5], dir: 90 },
  { kind: "pallet_stack", at: [-540.9, 354.4], dir: 0 },
  // Olympic Oval terrace: bikes on the rack at the rail
  { kind: "bike_upright", at: [-358, 59.2], dir: 62 },
  { kind: "bike_drop", at: [-357.6, 60], dir: 62 },
  { kind: "bike_upright", at: [-357.2, 60.8], dir: 242 },
  // Roofs: the rows of vents on both wings of Yamnuska Hall
  { kind: "roof_gooseneck", at: [-551.2, 308], dir: 0 },
  { kind: "roof_vent", at: [-547.4, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-541.6, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-535.8, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-528.1, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-524.2, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-490.1, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-486.3, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-480.5, 305.6], dir: 0 },
  { kind: "roof_vent", at: [-547.4, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-541.6, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-535.9, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-524.4, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-518.5, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-489, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-483.3, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-477.7, 309.5], dir: 0 },
  { kind: "roof_vent", at: [-487.3, 347.8], dir: 0 },
  { kind: "roof_vent", at: [-483.1, 347.1], dir: 0 },
  { kind: "roof_vent", at: [-472.6, 346.4], dir: 0 },
  { kind: "roof_vent", at: [-463.1, 346.1], dir: 0 },
  { kind: "roof_vent", at: [-483.3, 350.5], dir: 0 },
  { kind: "roof_vent", at: [-474.7, 349.9], dir: 0 },
  { kind: "roof_vent", at: [-466, 350.3], dir: 0 },
];
