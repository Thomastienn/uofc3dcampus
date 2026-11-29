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
# No committable photo shows END, so both cameras are for view-only cmps (renders/view_only/).
# vo_top: near-vertical view for the Esri roof cmp (56 x 46 m around (2, 3)).
# vo_1983: UCalgary 1983 aerial (view only, 3187 x 2482 original, used at 1140 x 888) from the
# NNW; mk.fit_camera on 6 points (NE/NW/SW/SE parapet tops at 12.6, NW/SW wall bases at -4.5),
# rms 5.0 px (the old 11.4 / -1.0 heights gave 6.8 px).
CAMERAS = {"vo_top": (((2.0, 3.0, 1000.0), (2.0, 3.01, 0.0), 643.0), (512, 420)),
           "vo_1983": (((-234.7, 342.36, 99.85), (-206.98, 301.9, 90.12), 68.82), (1140, 888))}


# -------------------------------------------------------------------- BUILD ----
# 1960s three-storey block of the engineering complex (precast panels with vertical piers, as ENE).
# Footprint: OSM way/270493218 (plan IoU 0.92-0.94), trimmed where the neighbours stand:
#   W  x -13.35: CCIT's link to END ends at x -13.40 (CCIT/build.py)
#   S  y  -8.50: ENE's north wall is at y -8.56 (ENE/build.py)
#   E  x  17.33: ENG's west wall is at x 17.41 (y < 6.2) and ENC's S block at x 17.53 (y > 13.8)
# So the east wall sits ~1 m inside the OSM edge (x 18.3); that face is hidden by ENG and ENC.
STOREY = 4.0                    # as ENC/ENB (Blocks C and D share the 1966 cladding); total height below
N = 3                           # F01-F03 [plan; 3 window rows seen 1983]
ROOF = N * STOREY               # 12.0
PARA = 0.6
# Top 12.6 m: the 1983 aerial gives ~17 m from the NW grade to the parapet (affine ratio, and the
# camera fit is best at 12.6 / -4.5), and the Esri W-wall lean of 2.9-3.2 m at ENC's 0.18 m/m gives
# 16-18 m. So the N and W grade is at B1 level (ENC: B1 -4.5; ground falls north).
B1 = -4.5                       # exposed B1 storey on the N and W faces
PH_TOP = ROOF + PARA + 2.5      # elevator machine room over the plan lift core [aerial; height inferred]
HEIGHT = PH_TOP
BEIGE = (0.86, 0.82, 0.75)      # same precast tint as ENE (same 1960s cladding)
ROOF_SPLIT = 7.5                # Esri: pale membrane W of x 7.5, darker grey roof E of it (lean-corrected)
FP = mk.ring([(-13.35, -8.50), (17.33, -8.50), (17.33, 14.29), (-13.35, 14.29)])
PENTHOUSE = mk.ring([(-11.0, -2.9), (-5.9, -2.9), (-5.9, 0.6), (-11.0, 0.6)])   # Esri, lean-corrected; over the plan lift core


def build():
    B = mk.Builder()
    rng = random.Random(1)
    for W in mk.walls(B, FP):
        if W.n[1] > 0.9:        # N face B1 storey: windows as above [inferred, hidden by trees in 1983]
            W.quad(0, None, B1, 0.0, "precast_punched_25", tint=tuple(c * 0.92 for c in BEIGE))
        else:                   # W blank [seen 1983]; S and E mostly below grade or hidden
            W.quad(0, None, B1, 0.0, "concrete_board", tint=(0.8, 0.79, 0.77))
        if W.n[0] < -0.9:       # W end wall: mostly blank precast (1983 aerial)
            W.quad(0, None, 0.0, ROOF, "cream_precast", tint=BEIGE, stack=True)
        else:                   # N face [seen], S and E [inferred]: narrow windows between piers
            for z0, z1, t, tint in mk.storeys(0, ROOF, N, "precast_punched_25", BEIGE):
                W.quad(0, None, z0, z1, t, tint=tuple(c * j for c, j in zip(tint, mk.jitter(rng, 0.94, 1.0))))
        W.quad(0, None, ROOF, ROOF + PARA, "cream_precast", tint=BEIGE)
        if W.n[1] > 0.9:        # N face fins every 3.19 m [plan serrations, 1983 aerial]
            for k in range(9):
                u = 17.33 - (-11.3 + 3.19 * k)
                W.box(u - 0.12, u + 0.12, B1, ROOF + PARA, 0.0, 0.35, "concrete")
    inr = mk.parapet(B, FP, ROOF, h=PARA, t=0.3, outer=None, inner="concrete", cap="grey_mid", roof=None)
    (x0, y0), (x1, y1) = inr[0], inr[2]
    B.poly([(x0, y0), (ROOF_SPLIT, y0), (ROOF_SPLIT, y1), (x0, y1)], ROOF, "roof_membrane")
    B.poly([(ROOF_SPLIT, y0), (x1, y0), (x1, y1), (ROOF_SPLIT, y1)], ROOF, "roof_membrane", tint=(0.55, 0.56, 0.58))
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
