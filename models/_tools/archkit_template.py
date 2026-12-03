"""<CODE> exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
Copy to models/<CODE>/build.py and edit the BUILD section.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/<CODE>/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.blend, <CODE>.glb (hi), <CODE>_md.glb, <CODE>_lo.glb, meta.json, renders/.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/
CAMERAS = {}                     # name -> ((loc, target, lens) or mk.fit_camera dict, (w, h)); committable photos
VIEWS = {}                       # same, view-only photos: rendered to renders/view_only/ when named in MK_CAMS
LO_MERGE = {"cf_trim_dark": "cf_brick_red", "cf_glass_spandrel": "cf_glass_blue"}   # lo tier: at most 3 materials

# -------------------------------------------------------------------- BUILD ----
STOREY, N = 4.0, 2
ROOF = N * STOREY
TOP = ROOF + 0.9                 # top of parapet


def build():
    K = ak.Kit()
    K.tint["cf_brick_red"] = (0.95, 0.92, 0.9)                # this building's brick is a bit darker
    ring = mk.ring(O["osm_footprint"])
    w = ak.walls(ring)
    win = ak.grid(ak.spaced(w[0].L, 1.5, 3.0, 1.0), ak.rows(0, N, STOREY, sill=1.0, head=2.8))
    door = (w[2].L / 2 - 1.0, w[2].L / 2 + 1.0, 0.0, 2.6, "cf_glass_spandrel")
    ak.punched(K, w[0], 0, TOP, "cf_brick_red", win, "cf_glass_blue", mullion=0.75, sill="cf_concrete_grey")
    ak.punched(K, w[2], 0, TOP, "cf_brick_red", [o for o in win if o[1] < door[0] or o[0] > door[1]] + [door],
               "cf_glass_blue", mullion=0.75, sill="cf_concrete_grey")
    ak.canopy(K, w[2], door[0] - 1.5, door[1] + 1.5, 3.3, 1.8, "cf_trim_dark", soffit="cf_trim_dark")
    ak.curtain(K, w[1], 0, ROOF, "cf_glass_blue", "cf_mullion_black", mullion=1.5,
               transoms=[STOREY * i + 2.8 for i in range(N)], spandrels=[(STOREY - 0.6, STOREY + 0.1)])
    w[1].quad(K, "lo", "cf_brick_red", 0, w[1].L, ROOF, TOP)   # parapet band above the curtain wall
    w[3].quad(K, "lo", "cf_brick_red", 0, w[3].L, 0, TOP)       # blank wall
    for side in (0, 2):
        with K.tinted((0.8, 0.78, 0.76)):                     # piers a shade darker, same material
            ak.piers(K, w[side], [0.35, w[side].L - 0.35], 0.7, 0, TOP - 0.1, 0.2, "cf_brick_red")
        ak.band(K, w[side], STOREY - 0.3, STOREY, 0.08, "cf_concrete_grey", 0.7, w[side].L - 0.7)
    ak.parapet(K, ring, ROOF, TOP - ROOF, "cf_brick_red", "cf_trim_dark", "cf_roof_gravel")
    ak.prism(K, mk.rect(2, 1, 5, 3), ROOF, ROOF + 2.2, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    ak.skylight(K, mk.rect(-6, 0, 3, 3), ROOF, 0.4, "cf_glass_blue", "cf_trim_dark", rise=1.0)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS)


if __name__ == "__main__":
    main()
