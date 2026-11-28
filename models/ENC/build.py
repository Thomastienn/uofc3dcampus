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
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Massing from refpack/plans (B1, F01-F04) + OSM way/1174097740; see refpack/REFS.md.
# The ground falls to the north: B1 is at grade on the N and W (DSAI section, view only),
# so z = 0 is the B1 floor. S block: B1 + F01-F04 (1966 precast). Middle: one storey (B1
# only, F01 is void there). E strip: B1 + F01. NE box: 2016 north lecture theatre.
B1H = 4.5                       # B1 storey [inferred]; DSAI section reads ~5.8 m to the low roof
ST = 4.0                        # F01-F04 storey [inferred: no sections of the S block]
F01, F03 = B1H, B1H + 2 * ST    # 4.5, 12.5
TOP = B1H + 4 * ST              # 20.5, S block roof
MID = 5.5                       # middle roof [DSAI section ~5.8 m above N grade]
EAST_H = B1H + ST               # 8.5, E strip roof (F01 present) [plan]
BOX_H = 10.5                    # lecture theatre roof [DSAI section ~10.6 m]
MECH = 3.0                      # S block rooftop plant enclosure [aerial, view only]
HEIGHT = TOP + 0.8 + MECH
BEIGE = (0.94, 0.91, 0.85)      # 1960s precast panels (UCalgary photo of A/B blocks, view only)
CREAM = (1.0, 0.97, 0.9)

# Rings in the model frame [plan + OSM], simplified to the main jogs.
S_LOW = [(-43.0, -13.9), (-2.2, -13.9), (-2.2, -37.2), (-41.3, -37.2), (-41.3, -25.6), (-43.0, -25.6)]
S_UP = [(-43.0, -13.9), (-2.3, -13.9), (-2.3, -33.5), (-41.4, -33.5), (-41.4, -25.5), (-43.0, -25.5)]
MIDDLE = [(-21.6, -13.9), (-2.2, -13.9), (-2.2, -8.4), (7.5, -8.4), (7.5, 8.7), (8.4, 8.7),
          (8.4, 27.0), (-21.6, 27.0)]
EAST = [(7.5, -8.4), (17.2, -8.3), (17.2, -2.5), (20.2, -2.5), (20.2, 4.3), (17.3, 4.3),
        (17.3, 8.7), (7.5, 8.7)]
BOX = [(8.4, 8.7), (31.8, 8.7), (31.8, 37.0), (8.4, 37.0)]
BUMP = [(0.4, 13.9), (7.5, 13.9), (7.5, 21.4), (0.4, 21.4)]          # F01 room over the middle [plan]
PLANT = mk.rect(-31.0, -23.5, 14.0, 13.0)                            # [aerial, view only]


def build():
    B = mk.Builder()
    rng = random.Random(1)
    # S block: B1-F02 on the long outline, F03-F04 on the set-back one [plan]
    low = mk.ring(S_LOW)
    mk.extrude(B, low, [(0, B1H, "precast_punched_25", BEIGE)] + mk.storeys(F01, F03, 2, "precast_punched_25", BEIGE),
               roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    up = mk.ring(S_UP)
    mk.extrude(B, up, mk.storeys(F03, TOP, 2, "precast_punched_25", BEIGE), roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, up, TOP, h=0.8, t=0.3, outer="cream_precast", inner="concrete", cap="concrete",
               roof="roof_gravel")
    mk.prism(B, mk.ring(PLANT), TOP, TOP + 0.8 + MECH, "ribbed_metal", top="grey_mid", tint=(0.75, 0.76, 0.78))
    # middle: one storey on the N grade, punched precast [inferred]
    mid = mk.ring(MIDDLE)
    mk.extrude(B, mid, [(0, MID, "precast_punched_25", BEIGE)], roof=None, rng=rng, jit=(0.88, 0.96))
    mk.parapet(B, mid, MID, h=0.6, t=0.3, outer="cream_precast", inner="concrete", cap="concrete",
               roof="roof_membrane")
    mk.prism(B, mk.ring(BUMP), MID, EAST_H, "precast_punched_25", top="roof_membrane", tint=BEIGE)
    # E strip (lobby to the lecture theatre): glass on B1 and F01 [inferred]
    east = mk.ring(EAST)
    mk.extrude(B, east, mk.storeys(0, EAST_H, 2, "curtain_clear", (0.9, 0.92, 0.94)), roof=None)
    mk.parapet(B, east, EAST_H, h=0.6, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_membrane")
    # NE box: 2016 lecture theatre, solid cream precast, no windows [inferred]
    box = mk.ring(BOX)
    mk.extrude(B, box, [(0, BOX_H, "cream_precast", CREAM)], roof=None, rng=rng, jit=(0.93, 1.0))
    mk.parapet(B, box, BOX_H, h=0.5, t=0.3, outer="metal_panel_h", inner="metal_light",
               cap="metal_light", roof="roof_membrane")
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
