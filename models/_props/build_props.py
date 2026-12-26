"""Street furniture on the main campus: one model per kind in three LOD tiers, drawn by the viewer as instanced copies.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_props/build_props.py"

Writes models/_props/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, props.blend and renders/overview.png
(propkit, models/_tools/PROPS.md). Kinds: the ones scripts/osm_kinds.py prop() emits, the ones viewer/src/map/ground/outdoor.ts
places by hand, the construction-site kinds (props_works*.py), plug_post (viewer/src/map/ground/osmGround.ts park(): stall heads of main campus lots) and the bus
stop pieces viewer/src/map/ground/dressing.ts instances (bus_shelter, bus_sign, shelter_bench, stop_post).
Frame: +X right, +Y back, +Z up, origin on the ground at the footprint centre; the front (a sitter's view, a lamp
arm, a board face) points -Y, which the glTF export turns into three.js +z. PIVOTS keep their origin at the pole or
at the shelter origin instead. Sizes and looks: refpack/REFS.md; drawing code: props_*.py, propparts.py.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "_tools")]
import propkit as pk  # noqa: E402
from props_poles import bus_sign, guidepost, help_phone, info_board  # noqa: E402
from props_seats import beach_umbrella, bench, bench_backless, lounger, patio_table, picnic_table, shelter_bench  # noqa: E402
from props_shelters import bus_shelter, pay_shelter  # noqa: E402
from props_traffic import ped_signal, signal_cabinet, signal_mast, stop_sign, yield_sign  # noqa: E402
from props_small import (bbq, bike_rack, bike_repair, bollard, bollard_steel, drinking_water, firepit, hydrant,  # noqa: E402
                         plug_post, waste_basket)
from props_lamps import (lamp, lamp_arc_campaign, lamp_arc_red, lamp_banner_om, lamp_banner_oy, lamp_banner_rr, road_lamp,  # noqa: E402
                         road_lamp_black)
from props_flags import flag_alberta, flag_canada, flag_treaty7, flag_ucalgary, flagpole  # noqa: E402
from props_stone import boulder, boulder_pale, boulder_plaque, planter_round, seat_arch, seat_block, stone_block  # noqa: E402
from props_fall import pumpkin, straw_bale  # noqa: E402
from props_leaves import leaf_pile, leaf_pile_2, leaf_pile_3  # noqa: E402
from props_campus import (ash_post, bench_block, bench_grey, bench_grey_long, bin_single, bin_twin, chair_adirondack,  # noqa: E402
                          grit_box, table_red)
from props_site_ne import (bench_platform, bench_slab, catch_basin, manhole, picnic_grey,  # noqa: E402
                           rock_upright, rolloff, sign_accessible, sign_crosswalk, util_cabinet)
from props_site_sw import (bleacher_small, boat_rack, cabinet_green, dumpster, dumpster_grey, mailbox_red,  # noqa: E402
                           pay_kiosk, planter_drum, player_shelter, scooter, sign_fire_lane)
from props_transit import stop_post  # noqa: E402
from props_works import (dirt_mound, DIRT_SKIRT, frame_bay, jersey_barrier, lumber_stack, pipe_stack, portable_toilet,  # noqa: E402
                         site_trailer)
from props_works_machines import boom_lift, excavator, tower_crane  # noqa: E402

KINDS = {"lamp": lamp, "road_lamp": road_lamp, "bench": bench, "bench_backless": bench_backless, "bike_rack": bike_rack,
         "picnic_table": picnic_table, "bollard": bollard, "waste_basket": waste_basket, "hydrant": hydrant,
         "info_board": info_board, "guidepost": guidepost, "flagpole": flagpole, "firepit": firepit, "bbq": bbq,
         "bike_repair": bike_repair, "drinking_water": drinking_water, "help_phone": help_phone,
         "pay_shelter": pay_shelter, "bus_shelter": bus_shelter, "bus_sign": bus_sign, "shelter_bench": shelter_bench,
         "bollard_steel": bollard_steel, "patio_table": patio_table, "lounger": lounger,
         "signal_mast": signal_mast, "ped_signal": ped_signal, "stop_sign": stop_sign, "yield_sign": yield_sign,
         "lamp_banner_om": lamp_banner_om, "lamp_banner_oy": lamp_banner_oy, "lamp_banner_rr": lamp_banner_rr,
         "lamp_arc_red": lamp_arc_red, "lamp_arc_campaign": lamp_arc_campaign, "stone_block": stone_block,
         "seat_arch": seat_arch, "boulder": boulder, "boulder_pale": boulder_pale, "boulder_plaque": boulder_plaque,
         "planter_round": planter_round, "seat_block": seat_block, "bench_grey": bench_grey,
         "bench_grey_long": bench_grey_long, "bench_block": bench_block, "bin_twin": bin_twin, "bin_single": bin_single,
         "grit_box": grit_box, "ash_post": ash_post, "chair_adirondack": chair_adirondack, "table_red": table_red,
         "beach_umbrella": beach_umbrella, "plug_post": plug_post,
         "pumpkin": pumpkin, "straw_bale": straw_bale, "leaf_pile": leaf_pile,
         "leaf_pile_2": leaf_pile_2, "leaf_pile_3": leaf_pile_3,
         "rolloff": rolloff, "util_cabinet": util_cabinet, "sign_accessible": sign_accessible,
         "bench_platform": bench_platform, "sign_crosswalk": sign_crosswalk, "manhole": manhole, "catch_basin": catch_basin, "bench_slab": bench_slab,
         "rock_upright": rock_upright, "picnic_grey": picnic_grey,
         "dumpster": dumpster, "dumpster_grey": dumpster_grey, "sign_fire_lane": sign_fire_lane, "pay_kiosk": pay_kiosk,
         "mailbox_red": mailbox_red, "scooter": scooter, "boat_rack": boat_rack, "player_shelter": player_shelter,
         "bleacher_small": bleacher_small, "planter_drum": planter_drum, "cabinet_green": cabinet_green,
         "stop_post": stop_post,
         "road_lamp_black": road_lamp_black, "flag_canada": flag_canada, "flag_alberta": flag_alberta,
         "flag_ucalgary": flag_ucalgary, "flag_treaty7": flag_treaty7, "signal_cabinet": signal_cabinet,
         "site_trailer": site_trailer, "jersey_barrier": jersey_barrier, "portable_toilet": portable_toilet, "lumber_stack": lumber_stack,
         "pipe_stack": pipe_stack, "boom_lift": boom_lift, "excavator": excavator, "dirt_mound": dirt_mound,
         "tower_crane": tower_crane, "frame_bay": frame_bay}
# props are placed by kind (OSM tags, outdoor.ts, bus stops), never picked at random: every weight is 1
VARIANTS = [{"kind": k, "weight": 1} for k in KINDS]
# origin at a pivot, not the bbox centre: the pole under a lamp arm, a flag, a signal arm or a sign; the bench sits at the shelter's origin
PIVOTS = ("road_lamp", "road_lamp_black", "flag_canada", "flag_alberta", "flag_ucalgary", "flag_treaty7", "lamp_arc_red", "lamp_arc_campaign", "flagpole", "shelter_bench", "signal_mast", "ped_signal", "stop_sign", "yield_sign",
          "sign_accessible", "sign_crosswalk", "tower_crane")
# building-site things are few and large: triangle limits of their own
pk.BUDGETS["works"] = {"hi": 1500, "md": 600, "lo": 150}
pk.BUDGETS["crane"] = {"hi": 2500, "md": 900, "lo": 250}
WORKS = {k: "works" for k in ("site_trailer", "jersey_barrier", "portable_toilet", "lumber_stack", "pipe_stack", "boom_lift", "excavator", "dirt_mound", "frame_bay")}
WORKS["tower_crane"] = "crane"
_glb, _frame = pk.check_glb, pk.check_frame
pk.check_glb = lambda path, family, tier, kind=None: _glb(path, WORKS.get(kind, family), tier, kind)
# the soil heap's foot is under the ground on purpose
pk.check_frame = lambda corners, name, centred=True: _frame(
    [(x, y, z + DIRT_SKIRT) for x, y, z in corners] if name.startswith("dirt_mound") else corners, name, centred)

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS, pivots=PIVOTS)
