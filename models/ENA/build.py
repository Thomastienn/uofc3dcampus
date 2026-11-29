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
REFS = 1                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# ref1: the Jgcab SE photo (768 x 469), also ENG's ref1. Its camera (fitted in models/ENG,
# rms 7.6 px) moved into this frame by the ENG origin offset (-46.35, -11.29) m.
CAMERAS = {"ref1_jgcab_se": (((67.05, -110.89, 1.7), (-9.15, -84.19, 19.8), 21.5), (768, 469))}


# -------------------------------------------------------------------- BUILD ----
# Engineering Block A (1966-68 precast block, east wing of the engineering complex).
# Footprint: OSM way/270493217 minus the wedge west of x -9.9 that Block G (models/ENG) covers
# on its floors 02-04 (ENG's east face is x -9.95 here; 5 cm gap). Storeys from plans F01-F04,
# heights from the Esri roof lean and photo ratios; see refpack/REFS.md.
STOREY = 4.0
ROOF = 3 * STOREY               # 12.0, south block (F01-F03) [plan]
NROOF = 2 * STOREY              # 8.0, north wing (F01-F02) [plan]
PARA = 0.6
PENT_TOP = 16.2                 # F04 penthouse roof [plan + aerial lean]
B1 = -4.0                       # ground falls north/east: B1 exposed at the north wing [inferred]
BASE = -2.0                     # south block plinth below floor 01 on the east side [inferred]
HEIGHT = PENT_TOP + 0.4
CREAM = (0.93, 0.9, 0.84)       # 1960s cream precast (photos)
PIER = (0.9, 0.88, 0.83)

X0 = -9.9                       # clip line: ENG east face -9.95
SOUTH = [(X0, -29.2), (3.7, -29.1), (3.7, -35.2), (11.6, -35.3), (11.9, 0.2), (11.9, 10.1), (X0, 10.1)]
NORTH = [(X0, 10.15), (9.1, 10.15), (9.1, 14.4), (9.2, 36.0), (X0, 36.0)]
PENT = [(-9.65, -28.85), (0.1, -28.85), (0.1, -15.8), (-9.65, -15.8)]     # plan F04, set in 0.25 m
STAIR = [(4.2, 30.0), (8.85, 30.0), (8.85, 35.75), (4.2, 35.75)]          # aerial dark box [seen]
MECH = [(-8.0, -1.5), (-2.0, -1.5), (-2.0, 9.5), (-8.0, 9.5)]             # aerial [seen]


def is_south(W):
    return W.n[1] < -0.9


def facade(W, rng, z0, z1, blank):
    """Storeys of punched precast; blank cream panels where the photos show no windows."""
    if blank:
        W.quad(0, None, z0, z1, "cream_precast", tint=CREAM, stack=True)
        return
    W.quad(0, None, z0, 0.0, "cream_precast", tint=PIER, stack=True)
    for a, b, t, tint in mk.storeys(0.0, z1, round(z1 / STOREY), "precast_punched_25", CREAM):
        W.quad(0, None, a, b, t, tint=mk.jitter(rng, 0.92, 1.0))


def build():
    B = mk.Builder()
    rng = random.Random(1)
    south, north = mk.ring(SOUTH), mk.ring(NORTH)
    for W in mk.walls(B, south):
        # the S faces carry the blank cream panels with the Schulich logo (vo_ad16)
        facade(W, rng, BASE, ROOF, blank=is_south(W) or W.L < 1.0)
    mk.parapet(B, south, ROOF, h=PARA, t=0.3, outer="cream_precast", inner="concrete", cap="grey_mid",
               roof="roof_membrane")
    for W in mk.walls(B, north):
        facade(W, rng, B1, NROOF, blank=False)
    mk.parapet(B, north, NROOF, h=PARA, t=0.3, outer="cream_precast", inner="concrete", cap="grey_mid",
               roof="roof_gravel")
    for W in mk.walls(B, mk.ring(PENT)):
        W.quad(0, None, ROOF, PENT_TOP + 0.4, "cream_precast", tint=CREAM, stack=True)
    B.poly(mk.ring(PENT), PENT_TOP + 0.4, "roof_membrane")
    mk.prism(B, mk.ring(STAIR), NROOF, NROOF + 3.5, "cream_precast", top="roof_membrane", tint=PIER)
    mk.prism(B, mk.ring(MECH), ROOF, ROOF + 2.0, "louvre_mech", top="metal_light")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         osm="way/270493217", name="Engineering Block A")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
