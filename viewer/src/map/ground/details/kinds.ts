// The small things one only notices up close: lids, wall lights, parked bikes, roof vents (models/_details/<kind>.glb).
// Each kind says the lowest graphics level that draws it, so Low has the few that read from afar, Medium more, High all; Very low none.
import type { Level } from "../../../quality";

export interface Detail {
  /** The lowest level that draws it. */
  from: Exclude<Level, "verylow">;
  /** m from the camera out to which it draws: about where it is two pixels wide. */
  until: number;
  /** Out in the warm months only. */
  summer?: true;
}
/** A detail on the map: [x east, z south] world metres, the compass bearing its front faces, m over the surface under it (none: on it). */
export interface Spot { kind: DetailKind; at: [number, number]; dir: number; up?: number }

export const DETAILS = {
  // fixed to the ground (models/_details/details_fixed.py)
  lid_square: { from: "medium", until: 110 },
  valve_cap: { from: "high", until: 50 },
  trench_drain: { from: "medium", until: 110 },
  irrigation_box: { from: "high", until: 70 },
  tree_grate: { from: "medium", until: 110 },
  mat_grille: { from: "medium", until: 110 },
  // on walls: the back at y = 0 touches the wall, the front faces -Y; `up` is the height of its lowest point
  wall_light: { from: "medium", until: 110 },
  hose_connection: { from: "high", until: 80 },
  hose_bib: { from: "high", until: 50 },
  wall_vent: { from: "medium", until: 120 },
  downspout: { from: "medium", until: 150 },
  meter_box: { from: "high", until: 90 },
  gas_meter: { from: "medium", until: 120 },
  // on roofs
  roof_vent: { from: "medium", until: 200 },
  roof_gooseneck: { from: "medium", until: 250 },
  roof_fan: { from: "low", until: 350 },
  roof_hatch: { from: "low", until: 350 },
  roof_dish: { from: "medium", until: 250 },
  roof_pipes: { from: "high", until: 200 },
  // left by people (models/_details/details_life.py)
  bike_upright: { from: "low", until: 180 },
  bike_drop: { from: "low", until: 180 },
  longboard: { from: "high", until: 60 },
  picnic_blanket: { from: "medium", until: 130, summer: true },
  hammock: { from: "medium", until: 150, summer: true },
  ball_soccer: { from: "high", until: 60, summer: true },
  disc: { from: "high", until: 50, summer: true },
  coffee_cup: { from: "high", until: 35 },
  books: { from: "high", until: 40, summer: true },
  umbrella_table: { from: "low", until: 300, summer: true },
  aframe_blank: { from: "medium", until: 110 },
  // work yards and beds
  traffic_cone: { from: "medium", until: 120 },
  wheel_stop: { from: "medium", until: 130 },
  planter_box: { from: "low", until: 250 },
  pallet_stack: { from: "low", until: 200 },
  gas_cage: { from: "medium", until: 150 },
  cart_blue: { from: "low", until: 180 },
  ladder: { from: "high", until: 100 },
  wheelbarrow: { from: "high", until: 80, summer: true },
  hose_reel: { from: "high", until: 60 },
  birdhouse: { from: "high", until: 60 },
  gopher_mound: { from: "high", until: 60, summer: true },
  // north (models/_details/details_north.py)
  tank_silver: { from: "low", until: 350 },
  chiller: { from: "low", until: 350 },
  air_shaft: { from: "medium", until: 180 },
  // centre
  table_terrace: { from: "low", until: 250 },
  cafe_set: { from: "low", until: 250, summer: true },
  seat_flag: { from: "low", until: 350 },
  // west (models/_details/details_west.py)
  play_roof: { from: "low", until: 400 },
  play_tower: { from: "low", until: 300 },
  log_pile: { from: "low", until: 250 },
  // south (models/_details/details_south.py)
  news_box: { from: "medium", until: 130 },
  bollard_light: { from: "medium", until: 110 },
  stone_bed: { from: "low", until: 250 },
  // yards and roofs, seen (models/_details/details_plant.py)
  container_grey: { from: "low", until: 400 },
  container_blue: { from: "low", until: 400 },
  container_red: { from: "low", until: 400 },
  generator_box: { from: "low", until: 400 },
  roof_unit: { from: "low", until: 400 },
  roof_duct: { from: "low", until: 350 },
  roof_skylight: { from: "low", until: 350 },
  transformer_box: { from: "low", until: 250 },
  garden_shed: { from: "low", until: 300 },
  // streets and squares, seen (models/_details/details_street.py)
  board_slate: { from: "medium", until: 200 },
  panel_info: { from: "medium", until: 150 },
  lane_post: { from: "medium", until: 130 },
  guard_post_red: { from: "medium", until: 130 },
  tub_concrete: { from: "medium", until: 180 },
  bench_curved: { from: "low", until: 250 },
  gravel_bed: { from: "low", until: 250 },
  // oval (models/_details/details_oval.py)
  flood_mast: { from: "low", until: 700 },
  goal_soccer: { from: "low", until: 350 },
  fence_field: { from: "low", until: 250 },
  // northwest (models/_details/details_northwest.py)
  banner_pair: { from: "low", until: 300 },
  sign_box: { from: "low", until: 250 },
  sign_gate: { from: "low", until: 350 },
  // engineering (models/_details/details_engineering.py)
  intake_deck: { from: "low", until: 350 },
  shaft_tall: { from: "low", until: 300 },
  // northeast (models/_details/details_northeast.py)
  roof_cooler: { from: "low", until: 400 },
  roof_box: { from: "medium", until: 250 },
  cooler_slat: { from: "low", until: 300 }, block_white: { from: "low", until: 120 },
  // quad (models/_details/details_quad.py)
  curb_yellow: { from: "medium", until: 180 },
  sign_blank: { from: "medium", until: 130 },
  // east (models/_details/details_east.py)
  gazebo_grey: { from: "low", until: 350 },
  play_house: { from: "medium", until: 180 },
  tire: { from: "medium", until: 120 },
  // southwest (models/_details/details_southwest.py)
  vent_vault: { from: "low", until: 350 },
  plant_box: { from: "low", until: 350 },
  // southeast
  roof_pipe_bank: { from: "low", until: 400 },
  post_low: { from: "medium", until: 150 },
  sign_tall: { from: "low", until: 400 },
  // small buildings (models/_details/details_huts.py)
  hut_gable: { from: "low", until: 500 },
  hut_flat: { from: "low", until: 500 },
  // west, checked (models/_details/details_westside.py)
  sign_wall: { from: "low", until: 300 },
  sign_solar: { from: "low", until: 300 },
  lot_gantry: { from: "low", until: 350 },
  // the last check (models/_details/details_last.py)
  light_well: { from: "low", until: 300 },
  trailer_flat: { from: "low", until: 300 },
  slab_upright: { from: "medium", until: 200 },
  // quad, second check
  box_red: { from: "low", until: 300 },
  // west, checked again (models/_details/details_lawn.py)
  log_ring: { from: "low", until: 250 },
  cover_blue: { from: "low", until: 250 },
  sign_posts: { from: "low", until: 250 },
  lane_signal: { from: "low", until: 250 },
  // the middle and east, checked again (models/_details/details_mid.py)
  dock_lifts: { from: "low", until: 250 },
  bin_orange: { from: "low", until: 200 },
  // things whose use is not known (models/_details/details_plain.py)
  box_plain: { from: "medium", until: 200 },
  cover_green: { from: "low", until: 250 },
  cover_red: { from: "low", until: 250 },
  marker_white: { from: "medium", until: 130 },
} satisfies Record<string, Detail>;
export type DetailKind = keyof typeof DETAILS;
