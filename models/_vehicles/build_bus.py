"""Calgary Transit buses for the moving traffic (viewer life/movers), three LOD tiers each (propkit family "buses"):

    bus_nova_cng    Nova Bus LFS CNG 40 ft, roof tank pod (most of the fleet)
    bus_nova        Nova Bus LFS diesel 40 ft
    bus_xd40        New Flyer Xcelsior XD40, red roof fairings
    bus_d40lf       New Flyer D40LF in the old three-stripe livery
    bus_xd60_front  New Flyer Xcelsior XD60 artic, front section (origin: the middle axle, its pivot)
    bus_xd60_rear   XD60 rear section (origin: the joint)
    bus_arboc       ARBOC Freedom community shuttle on a Chevrolet Express cutaway

    flatpak run org.blender.Blender -b --factory-startup --python "$PWD/models/_vehicles/build_bus.py"

Writes models/_vehicles/<kind>.glb, _md, _lo, buses.blend, renders/buses.png and buses.json: the sign panels per kind
and the artic numbers (below). Frame as the cars: +X right, +Y back, +Z up, front -Y, origin on the ground at the
footprint centre (the XD60 sections: their pivots). Doors and the side sign on -X, the kerb. Pieces: bus_kit.py (looks, side
bands, signs), bus_ends.py (curved ends, hull), bus_parts.py (windows, doors, wheels, fittings), bus_text.py (lettering,
decals), bus_body.py (fronts and rears), bus_kinds.py, bus_arboc.py. Fleet numbers are real units (one per kind); no ads.
The route signs are dark panels, the viewer lays the text TEXT (7 mm) in front of them.

buses.json, in the glb (three.js) frame (x, z, -y): kinds.<kind>.signs = [{cell: front | side | rear, o, a, b}], o the
text's bottom-left corner as seen from outside, a along the text, b up (a x b points out). artic: metres ahead of the
whole bus's centre (+ forward) of its front axle, middle axle, joint and rear axle, and its length.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, "..", "_tools"), HERE]
import propkit as pk  # noqa: E402
import bus_kit as bk  # noqa: E402
from bus_arboc import arboc  # noqa: E402
from bus_kinds import ART, KINDS  # noqa: E402

ALL = dict(KINDS, bus_arboc=arboc)
PIVOTS = ("bus_xd60_front", "bus_xd60_rear")
CELLS = ("front", "side", "rear")


def artic():
    c = ART["L"] / 2
    return {"front": PIVOTS[0], "rear": PIVOTS[1], "ahead": round(c - ART["F"], 3), "mid": round(c - ART["M"], 3),
            "joint": round(c - ART["J"], 3), "behind": round(c - ART["R"], 3), "length": ART["L"]}


def check_signs(bpy):
    """Each kind's sign set as expected; text corners inside the hi model's box; the text plane TEXT in front of its
    panel with nothing else in front of it for 2 m."""
    from mathutils import Vector
    want = {k: set(CELLS) for k in ALL}
    want.update({PIVOTS[0]: {"front", "side"}, PIVOTS[1]: {"rear"}})
    assert {k: set(v) for k, v in bk.SIGNS.items()} == want, bk.SIGNS
    bl = lambda g: Vector((g[0], -g[2], g[1]))                     # glb frame -> Blender
    for kind, cells in bk.SIGNS.items():
        obj = bpy.data.objects[f"{kind}_hi"]
        lo = [min(c[j] for c in obj.bound_box) for j in range(3)]
        hi = [max(c[j] for c in obj.bound_box) for j in range(3)]
        for s in cells.values():
            o, a, b = bl(s["o"]), bl(s["a"]), bl(s["b"])
            for p in (o, o + a, o + b, o + a + b):
                assert all(lo[j] - 1e-3 <= p[j] <= hi[j] + 1e-3 for j in range(3)), (kind, s["cell"], p)
            n, c = a.cross(b).normalized(), o + (a + b) / 2
            dist = []
            for start in (c, c + 2 * n):
                hit, at, _, _ = obj.ray_cast(start, -n)
                assert hit, (kind, s["cell"])
                dist.append((start - at).length)
            assert abs(dist[0] - bk.TEXT) < 1e-3 and abs(dist[1] - 2 - bk.TEXT) < 1e-3, (kind, s["cell"], dist)


def write_json():
    kinds = {k: {"signs": [v[c] for c in CELLS if c in v]} for k, v in bk.SIGNS.items()}
    with open(os.path.join(HERE, "buses.json"), "w") as f:
        f.write(json.dumps({"kinds": kinds, "artic": artic()}, indent=1) + "\n")


if __name__ == "__main__":
    import bpy
    pk.run(HERE, ALL, None, family="buses", name="buses", pivots=PIVOTS)
    check_signs(bpy)
    write_json()
    print("BUSES ok", json.dumps(artic()))
