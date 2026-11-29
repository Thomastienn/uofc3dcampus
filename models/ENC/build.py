"""ENC (Engineering Block C) mobile exterior on the shared trim sheet; standard pipeline
(models/_tools/TEMPLATE.md), massing notes in refpack/REFS.md.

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
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {"vo_esri_top": (((-5.0, 0.0, 600.0), (-5.0, 0.01, 0.0), 180.0), (600, 550)),   # vs Esri crop
           "ne_oblique": (((70.0, 70.0, 35.0), (-10.0, -5.0, 0.0), 35.0), (640, 480))}


# -------------------------------------------------------------------- BUILD ----
# Massing from refpack/plans (B1, F01-F04) + OSM way/1174097740 + Esri aerial + DSAI north and
# east elevations (all view only); see refpack/REFS.md.
# z = 0 is the F01 floor, as in ENA/ENB/END: the S block roof then sits at 16.0 m, level with
# ENB's F04 roof (one surface on the aerial). The ground falls ~6.7 m to the north (City of
# Calgary 3D Buildings): B1 (z -4.5) is at grade on the N and W, F01 on the S.
B1 = -4.5                       # B1 floor = N grade [DSAI section, elevation]
ST = 4.0                        # F01-F04 storey [inferred]; roof matches ENB F04 (16.0)
TOP = 4 * ST                    # 16.0, S block roof
PARA = 0.9                      # S block parapet, as ENB
MID = 2.0                       # middle roof: 6.5 m above N grade [DSAI N elevation ~7.3 m with parapet]
EAST_H = ST                     # 4.0, E strip roof (B1 + F01) [plan; DSAI E elevation ~ box height]
BOX_H = 6.0                     # lecture theatre roof, 10.5 m above N grade [DSAI section, aerial lean]
MECH = 5.5                      # S block W plant penthouse above the roof [DSAI N elevation ~6 m]
HEIGHT = TOP + MECH
BEIGE = (0.94, 0.91, 0.85)      # 1960s precast panels (UCalgary photos of A/B blocks, view only)
CREAM = (1.0, 0.97, 0.9)

# Rings in the model frame [plan + OSM], simplified to the main jogs. The S block stops at
# y -33.6, 10 cm short of ENG's north wall (-33.7); east wall at x -2.2, 6 cm from ENB (-2.14).
S_BLK = [(-43.0, -13.9), (-2.2, -13.9), (-2.2, -33.6), (-41.3, -33.6), (-41.3, -25.6), (-43.0, -25.6)]
# Middle and E strip: S edges 5-6 cm off the S block (y -13.9) and ENB's N wall (y -8.33).
MIDDLE = [(-21.6, -13.85), (-2.2, -13.85), (-2.2, -8.27), (7.5, -8.27), (7.5, 8.7), (8.4, 8.7),
          (8.4, 27.0), (-21.6, 27.0)]
EAST = [(7.5, -8.27), (17.2, -8.27), (17.2, -2.5), (20.2, -2.5), (20.2, 4.3), (17.3, 4.3),
        (17.3, 8.7), (7.5, 8.7)]
BOX = [(8.4, 8.7), (31.8, 8.7), (31.8, 37.0), (8.4, 37.0)]
BUMP = [(0.4, 13.9), (7.5, 13.9), (7.5, 21.4), (0.4, 21.4)]          # F01 room over the middle [plan]
PLANT = mk.rect(-30.0, -25.0, 14.0, 13.0)                            # [aerial lean-corrected, DSAI N elev.]
UNIT = mk.rect(-3.6, -24.2, 2.0, 5.5)                                # roof unit by the ENB joint [aerial]


def build():
    B = mk.Builder()
    rng = random.Random(1)
    # S block: B1 + F01-F04, beige 1960s precast with punched windows [seen DSAI N elevation]
    s = mk.ring(S_BLK)
    mk.extrude(B, s, [(B1, 0, "precast_punched_25", BEIGE)] + mk.storeys(0, TOP, 4, "precast_punched_25", BEIGE),
               roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, s, TOP, h=PARA, t=0.3, outer="cream_precast", inner="concrete", cap="concrete",
               roof="roof_gravel")
    mk.prism(B, mk.ring(PLANT), TOP, TOP + MECH, "louvre_mech", top="grey_mid", tint=(0.85, 0.86, 0.88))
    mk.prism(B, mk.ring(UNIT), TOP, TOP + 1.5, "louvre_mech", top="grey_mid", tint=(0.85, 0.86, 0.88))
    # middle: one storey on the N grade, punched precast [inferred]
    mid = mk.ring(MIDDLE)
    mk.extrude(B, mid, [(B1, MID, "precast_punched_25", BEIGE)], roof=None, rng=rng, jit=(0.88, 0.96))
    mk.parapet(B, mid, MID, h=0.7, t=0.3, outer="cream_precast", inner="concrete", cap="concrete",
               roof="roof_membrane")
    mk.prism(B, mk.ring(BUMP), MID, EAST_H, "precast_punched_25", top="roof_membrane", tint=BEIGE)
    # E strip (lobby): two glazed storeys [DSAI E elevation]
    east = mk.ring(EAST)
    mk.extrude(B, east, mk.storeys(B1, EAST_H, 2, "curtain_clear", (0.9, 0.92, 0.94)), roof=None)
    mk.parapet(B, east, EAST_H, h=0.6, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_membrane")
    # NE box: 2016 north lecture theatre. N and E faces glazed above a dark base [DSAI N and E
    # elevations]; S and W faces cream precast [inferred]
    box = mk.ring(BOX)
    for i, W in enumerate(mk.walls(B, box)):
        if i in (1, 2):                                # E (x 31.8) and N (y 37) faces
            W.quad(0, None, B1, -0.3, "dark_band")
            W.quad(0, None, -0.3, BOX_H + 0.5, "curtain_grey", stack=True)
        else:
            W.quad(0, None, B1, BOX_H + 0.5, "cream_precast", tint=tuple(c * rng.uniform(0.93, 1.0) for c in CREAM),
                   stack=True)
    mk.parapet(B, box, BOX_H, h=0.5, t=0.3, outer=None, inner="metal_light", cap="metal_light",
               roof="roof_membrane")
    return mk.finish(B, CODE)

# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/1174097740", name="Engineering Block C")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
