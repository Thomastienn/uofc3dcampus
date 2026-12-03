"""Campus trees: species that grow on the UCalgary main campus / in Calgary (zone 4a, dry Chinook climate),
summer foliage, three LOD tiers each, drawn by the viewer as instances with a random turn and a scale picked
from the kind's variants.json "scale" range. Species, heights, colours and credits: SOURCES.md.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_trees/build_trees.py"

Writes models/_trees/<kind>.glb, <kind>_md.glb, <kind>_lo.glb, variants.json, trees.blend and
renders/overview.png (propkit, models/_tools/PROPS.md). Origin at the trunk base on the ground; each model
is built at a typical mature campus height (H below), scale spreads young to old trees around it.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "_tools")]
import propkit as pk  # noqa: E402
import broadleaf  # noqa: E402
import conifers  # noqa: E402
import eggs  # noqa: E402

KINDS = {**conifers.KINDS, **broadleaf.KINDS, **eggs.KINDS}
# weight: relative frequency, roughly Calgary's public inventory (Colorado spruce and green ash lead, then
# poplars/aspen, elm, white spruce); eggs <= 1. scale: around the model height H.
VARIANTS = [
    {"kind": "blue_spruce", "weight": 14, "scale": [0.5, 1.2]},           # H 13 m
    {"kind": "white_spruce", "weight": 11, "scale": [0.55, 1.2]},         # H 15 m
    {"kind": "lodgepole_pine", "weight": 5, "scale": [0.7, 1.15]},        # H 15 m
    {"kind": "scots_pine", "weight": 4, "scale": [0.7, 1.2]},             # H 13 m
    {"kind": "siberian_larch", "weight": 2, "scale": [0.7, 1.2]},         # H 14 m
    {"kind": "green_ash", "weight": 14, "scale": [0.6, 1.2]},             # H 12 m
    {"kind": "trembling_aspen", "weight": 11, "scale": [0.6, 1.2]},       # H 13 m
    {"kind": "american_elm", "weight": 9, "scale": [0.6, 1.15]},          # H 16 m
    {"kind": "balsam_poplar", "weight": 7, "scale": [0.7, 1.2]},          # H 18 m
    {"kind": "columnar_aspen", "weight": 4, "scale": [0.7, 1.1]},         # H 11 m
    {"kind": "schubert_chokecherry", "weight": 5, "scale": [0.7, 1.2]},   # H 7 m
    {"kind": "crabapple", "weight": 5, "scale": [0.7, 1.2]},              # H 5.5 m
    {"kind": "amur_maple", "weight": 3, "scale": [0.7, 1.2]},             # H 5 m
    {"kind": "littleleaf_linden", "weight": 3, "scale": [0.7, 1.2]},      # H 10 m
    {"kind": "mountain_ash", "weight": 3, "scale": [0.7, 1.2]},           # H 8 m
    {"kind": "bur_oak", "weight": 2, "scale": [0.6, 1.2]},                # H 11 m
    {"kind": "magpie_spruce", "weight": 0.5, "scale": [0.8, 1.1]},        # H 15 m, egg
    {"kind": "snag", "weight": 0.5, "scale": [0.7, 1.2]},                 # H 10 m, egg
    {"kind": "plains_cottonwood", "weight": 0.3, "scale": [0.9, 1.1]},    # H 24 m, egg
]

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS)
