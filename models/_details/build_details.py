"""Small details of the campus (lids, wall lights, parked bikes, roof vents): one model per kind in three LOD tiers, drawn by the
viewer as instanced copies. viewer/src/map/ground/details/kinds.ts says at which graphics level and how far off each shows.

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_details/build_details.py"

Writes models/_details/<kind>.glb, _md, _lo, variants.json, details.blend and renders/overview.png (propkit, models/_tools/PROPS.md).
Each details_*.py exports KINDS {name: draw} and PIVOTS (kinds whose origin is not the footprint's centre on the ground: wall pieces).
"""

import glob
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "_tools"), os.path.join(HERE, "..", "_props")]
import propkit as pk  # noqa: E402

KINDS, PIVOTS = {}, []
for f in sorted(glob.glob(os.path.join(HERE, "details_*.py"))):
    m = importlib.import_module(os.path.basename(f)[:-3])
    KINDS.update(m.KINDS)
    PIVOTS += getattr(m, "PIVOTS", ())
VARIANTS = [{"kind": k, "weight": 1} for k in KINDS]   # placed by kind, never picked at random
pk.BUDGETS["details"] = {"hi": 600, "md": 150, "lo": 40}

if __name__ == "__main__":
    pk.run(HERE, KINDS, VARIANTS, pivots=PIVOTS)
