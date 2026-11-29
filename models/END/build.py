"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# No committable photo shows END, so there is nothing to fit. vo_top is a near-vertical view for
# the view-only Esri roof cmp (56 x 46 m around (2, 3); Esri z20 mosaic at 0.094 m/px).
# vo_1983: view-only UCalgary 1983 aerial (1140 x 888) from the NNW; mk.fit_camera from 5 points
# (NE top, NW top/bottom, SW top/bottom of the N and W faces), rms 6.6 px. Few points, so the
# distance/lens pair is weakly determined.
CAMERAS = {"vo_top": (((2.0, 3.0, 1000.0), (2.0, 3.01, 0.0), 643.0), (512, 420)),
           "vo_1983": (((-59.66, 87.22, 25.32), (-31.44, 46.08, 21.9), 17.93), (1140, 888))}


# -------------------------------------------------------------------- BUILD ----
# 1960s three-storey block of the engineering complex (precast panels with vertical piers, as ENE).
# Footprint: OSM way/270493218 (plan IoU 0.92-0.94), trimmed where the neighbours stand:
#   W  x -13.35: CCIT's link to END ends at x -13.40 (CCIT/build.py)
#   S  y  -8.50: ENE's north wall is at y -8.56 (ENE/build.py)
#   E  x  17.33: ENG's west wall is at x 17.41 (y < 6.2) and ENC's S block at x 17.53 (y > 13.8)
# So the east wall sits ~1 m inside the OSM edge (x 18.3); that face is hidden by ENG and ENC.
STOREY = 3.6                    # [inferred]; Esri roof lean 3.0-3.5 m at 0.33 m/m -> 9-10.6 m
N = 3                           # F01-F03 [plan]; B1, B2 below grade [inferred]
ROOF = N * STOREY               # 10.8
PARA = 0.6
PLINTH = -1.5                   # ground falls to the north (City 3D data, 1983 aerial); concrete base [inferred]
PH_TOP = ROOF + 2.5             # elevator machine room over the plan lift core [aerial; height inferred]
HEIGHT = PH_TOP
BEIGE = (0.86, 0.82, 0.75)      # same precast tint as ENE (same 1960s cladding)
FP = mk.ring([(-13.35, -8.50), (17.33, -8.50), (17.33, 14.29), (-13.35, 14.29)])
PENTHOUSE = mk.ring([(-10.6, -2.1), (-6.2, -2.1), (-6.2, 1.4), (-10.6, 1.4)])


def build():
    B = mk.Builder()
    rng = random.Random(1)
    for W in mk.walls(B, FP):
        W.quad(0, None, PLINTH, 0.0, "concrete_board", tint=(0.8, 0.79, 0.77))
        if W.n[0] < -0.9:       # W end wall: mostly blank precast (1983 aerial)
            W.quad(0, None, 0.0, ROOF, "cream_precast", tint=BEIGE, stack=True)
        else:                   # N face [seen], S and E [inferred]: narrow windows between piers
            for z0, z1, t, tint in mk.storeys(0, ROOF, N, "precast_punched_25", BEIGE):
                W.quad(0, None, z0, z1, t, tint=tuple(c * j for c, j in zip(tint, mk.jitter(rng, 0.94, 1.0))))
        W.quad(0, None, ROOF, ROOF + PARA, "cream_precast", tint=BEIGE)
        if W.n[1] > 0.9:        # N face fins every 3.19 m [plan serrations, 1983 aerial]
            for k in range(9):
                u = 17.33 - (-11.3 + 3.19 * k)
                W.box(u - 0.12, u + 0.12, PLINTH, ROOF + PARA, 0.0, 0.35, "concrete")
    mk.parapet(B, FP, ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof="roof_membrane")
    mk.prism(B, PENTHOUSE, ROOF, PH_TOP, "cream_precast", top="roof_membrane", tint=BEIGE)
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
