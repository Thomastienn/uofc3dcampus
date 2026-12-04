"""Street furniture on the main campus: one model per kind in three LOD tiers, drawn by the viewer as instanced copies.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_props/build_props.py"

Writes models/_props/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, props.blend and renders/overview.png
(propkit, models/_tools/PROPS.md). Kinds: the ones scripts/fetch_osm.py prop() emits, the ones viewer/src/map/ground/outdoor.ts
places by hand, and the bus stop pieces viewer/src/map/ground/dressing.ts instances (bus_shelter, bus_sign, shelter_bench).
Frame: +X right, +Y back, +Z up, origin on the ground at the footprint centre; the front (a sitter's view, a lamp
arm, a board face) points -Y, which the glTF export turns into three.js +z. PIVOTS keep their origin at the pole or
at the shelter origin instead. Sizes and looks: refpack/REFS.md; drawing code: props_*.py, propparts.py.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "_tools")]
import propkit as pk  # noqa: E402
from props_poles import bus_sign, flagpole, guidepost, help_phone, info_board, lamp, road_lamp  # noqa: E402
from props_seats import bench, bench_backless, lounger, patio_table, picnic_table, shelter_bench  # noqa: E402
from props_shelters import bus_shelter, pay_shelter  # noqa: E402
from props_traffic import ped_signal, signal_mast, stop_sign, yield_sign  # noqa: E402
from props_small import (bbq, bike_rack, bike_repair, bollard, bollard_steel, drinking_water, firepit, hydrant,  # noqa: E402
                         waste_basket)

KINDS = {"lamp": lamp, "road_lamp": road_lamp, "bench": bench, "bench_backless": bench_backless, "bike_rack": bike_rack,
         "picnic_table": picnic_table, "bollard": bollard, "waste_basket": waste_basket, "hydrant": hydrant,
         "info_board": info_board, "guidepost": guidepost, "flagpole": flagpole, "firepit": firepit, "bbq": bbq,
         "bike_repair": bike_repair, "drinking_water": drinking_water, "help_phone": help_phone,
         "pay_shelter": pay_shelter, "bus_shelter": bus_shelter, "bus_sign": bus_sign, "shelter_bench": shelter_bench,
         "bollard_steel": bollard_steel, "patio_table": patio_table, "lounger": lounger,
         "signal_mast": signal_mast, "ped_signal": ped_signal, "stop_sign": stop_sign, "yield_sign": yield_sign}
# props are placed by kind (OSM tags, outdoor.ts, bus stops), never picked at random: every weight is 1
VARIANTS = [{"kind": k, "weight": 1} for k in KINDS]
# origin at a pivot, not the bbox centre: the pole under a lamp arm, a flag, a signal arm or a sign; the bench sits at the shelter's origin
PIVOTS = ("road_lamp", "flagpole", "shelter_bench", "signal_mast", "ped_signal", "stop_sign", "yield_sign")

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS, pivots=PIVOTS)
