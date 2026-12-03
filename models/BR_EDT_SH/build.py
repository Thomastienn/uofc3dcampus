"""BR_EDT_SH: level-2 skybridge from the Education Tower to Scurfield Hall (OSM way/106778987, building=bridge),
archkit tiers. References in refpack/REFS.md; frame and helpers in models/_tools/bridgekit.py.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BR_EDT_SH/build.py")["main"]()
"""

import os
import runpy
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import bridgekit as bk  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
F = bk.Frame(HERE, 106778987)
LO_MERGE = {"cf_roof_grey": "cf_concrete_grey", "cf_mullion_black": "cf_trim_dark", "cf_rooftop_mech": "cf_trim_dark"}

# ------------------------------------------------------------- BUILD ----
NAME = "Education Tower - Scurfield Hall skybridge"
JOINS = {"EDT": "02", "SH": "02 (SH F02 is 0.9 m lower in the viewer: the deck meets the SH wall above it, see REFS)"}
DECK = F.floor("EDT/F02")
# Deck-relative levels: band : glazing : fascia read off SV May 2023 (18 : 47 : 12 px, glazing ~2.5 m); the
# roof lands on the DSM roof (viewer y 5.9-6.5) and the soffit on EDT's annex roof (EDT z 3.8).
# soffit, top of the light concrete band, glazing head, roof.
Z = (-0.45, 0.5, 3.0, 3.65)
MATS = {"band": "cf_concrete_grey", "glass": "cf_glass_dark", "frame": "cf_mullion_black",
        "fascia": "cf_trim_dark", "roof": "cf_roof_grey", "soffit": "cf_concrete_grey"}
# Thick square concrete pillars [seen SV May 2023, located by rays from the pano]: S face of the W leg near
# EDT, a pair across the W leg, the inner bend, the SW and NW corners of the SH leg.
POSTS = [((-14.0, -5.7), 29.5), ((-4.0, -0.1), 29.5), ((-6.1, 3.3), 29.5), ((-0.8, 1.2), 29.5),
         ((4.3, -6.4), 29.5), ((5.9, -0.9), 29.5)]
POST = 0.8
INTO_SH = 0.25                  # SH's wall is 0.06 m past the OSM end; EDT's wall is 0.35 m inside it
EDT_END, SH_END = (5, 7), (13, 0)           # OSM vertex ids across each end
RING = [0, 2, 3, 5, 7, 11, 12, 13]          # Z-shaped plan [osm, Esri aerial]
HATCHES = ((-15.2, -3.6), (-0.6, 0.2), (20.3, 6.2))    # roof hatches [Esri aerial], positions approximate


def build():
    K = ak.Kit()
    p = {i: F.pts[i] for i in RING}
    for i, far in ((0, 2), (13, 12)):       # run the Scurfield end into the wall
        p[i] = bk.push(F.pts[i], F.pts[far], INTO_SH)
    bk.pedway(K, mk.ring([p[i] for i in RING]), [(p[a], p[b]) for a, b in (EDT_END, SH_END)], Z, MATS, mullion=2.0)
    for x, y in HATCHES:
        ak.prism(K, mk.rect(x, y, 1.2, 1.2, 29), Z[3], Z[3] + 0.35, "cf_rooftop_mech", "cf_rooftop_mech", "md")
    bk.tilt(K, p[0], DECK, p[5], DECK)
    clear = [bk.post(F, K, c, POST, DECK + Z[0], "cf_concrete_grey", a) for c, a in POSTS]
    print("BR_EDT_SH clear heights under the soffit at the posts:", clear)
    return K


# ----------------------------------------------------------- cameras ----
def sh_camera():
    """SH's fitted ref4 aerial camera (models/SH/build.py, SH frame) moved into this frame."""
    cam, size = runpy.run_path(os.path.join(HERE, "..", "SH", "build.py"))["CAMERAS"]["ref4_aerial"]
    x, y, z = cam["loc"]
    return {**cam, "loc": [*F.nb("SH", x, y), F.nbz("SH", z)]}, size


OVERVIEW = ((18.0, -34.0, 12.0), (0.0, 0.0, DECK), 30.0)
_PANO = F.osm(51.07701, -114.12568)
CAMERAS = {"ref1_aerial_qyd": sh_camera(),
           "sv_s": ak.sv_cam(*_PANO, F.ground(*_PANO) + 2.5, 330, 0, 75, (800, 450))}    # sv_s view only


def main(render=True):
    return bk.run(build(), F, CODE, OUT, LO_MERGE, ("EDT", "SH"), OVERVIEW, CAMERAS, render, refs=1, name=NAME,
                  joins=JOINS, levels={"soffit_z": round(DECK + Z[0], 2), "deck_z": round(DECK, 2),
                                       "roof_z": round(DECK + Z[3], 2), "viewer_ground_y_at_origin": round(F.G0, 2)})


if __name__ == "__main__":
    main()
