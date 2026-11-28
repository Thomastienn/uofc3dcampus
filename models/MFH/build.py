"""MFH (Murray Fraser Hall) mobile exterior on the shared trim sheet. Standard pipeline
(models/_tools/TEMPLATE.md); refs in refpack/REFS.md.

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/MFH/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MFH.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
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

# -------------------------------------------------------------------- BUILD ----
# MFH: fan-shaped block. F01 fills the OSM ring; F02, F03 and F04 step back toward the SW
# (plan outlines), so the NE side over the lecture theatres is three curved roof terraces
# [plan + aerial]. F01 is a tall white-framed glazed base, F02-F04 salmon-pink smooth
# panels (precast or stucco) with punched windows [seen hero, view only; aerial].
Z1, Z2, Z3, Z4 = 5.0, 8.8, 12.6, 16.4      # top of F01..F04 (F01 is tall, M1 mezzanine inside)
PAR = 0.9                                  # parapet height
HEIGHT = Z4 + PAR
PINK = (1.0, 0.80, 0.76)                   # light precast tinted to the photo's salmon-pink
WHITE = (0.97, 0.97, 0.96)                 # white precast base frame

# F02 plan outline without the column notches and the SW pedway (modelled separately).
F02 = [(-11, 14), (-14, 19), (-43, 3), (-28.5, -23), (-20, -22), (-11, -28), (-11, -36), (23, -36),
       (23, -16), (19, -16), (19, -12), (16, -12), (16, 8), (11, 9), (6, 11), (2, 14), (-2, 18)]
# Level-02 pedway SW toward Craigie Hall C [plan F02], cladding unseen.
PED = [(-28.5, -22.5), (-49, -33), (-44.5, -39.5), (-27.5, -25)]


def _aerial_cam():
    """Fit on ref1_aerial (480 x 300). The photo is near-orthographic, so the fit drifts far
    away with a huge lens; pull the camera in along its ray to 1500 m and scale the lens."""
    zt = HEIGHT
    world = [(22, -36, zt), (22, -36, 0), (-43, 3, zt), (23, -12, zt), (-23, 14, zt)]
    px = [(282, 161), (283, 201), (122, 107), (280, 148), (152, 99)]
    f = mk.fit_camera(world, px, (480, 300), guess=((0, -1400, 520), (0, -10, 8), 370.0))
    tgt = (0.0, -10.0, 8.0)
    d = [a - b for a, b in zip(f["loc"], tgt)]
    dist = math.sqrt(sum(v * v for v in d))
    f["loc"] = [b + v * 1500 / dist for b, v in zip(tgt, d)]
    f["lens"] *= 1500 / dist
    return f


# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
CAMERAS = {"ref1_aerial": (_aerial_cam(), (480, 300))}
# View-only comparison views (renders/view_only/, never committed): hand-placed.
VIEW_ONLY = {
    "vo_hero": (((40.1, -39.5, 1.6), (18.6, -24.8, 16.6), 20.0), (768, 614)),
    "vo_top": (((0.0, 0.0, 400.0), (0.0, 0.01, 0.0), 120.0), (768, 768)),
}


def build():
    fp = mk.ring(O["osm_footprint"])
    f2 = mk.ring(F02)
    f3 = mk.ring(O["floors"]["03"]["polygons"][0]["exterior"])
    f4 = mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])
    B = mk.Builder()
    rng = random.Random(1)

    # F01: tall white-framed glazed base on the whole OSM ring [seen hero S + E faces].
    mk.extrude(B, fp, [(0, Z1, "precast_punched_60", WHITE), (Z1, Z1 + PAR, "cream_precast", WHITE)],
               roof=None, rng=rng, jit=(0.95, 1.0))
    mk.parapet(B, fp, Z1, h=PAR, outer=None, inner="cream_precast", cap="cream", roof="roof_membrane")

    # F02-F04: salmon-pink smooth panels with square punched windows, each on its plan outline, with a parapet and roof.
    for ring, z0, z1 in ((f2, Z1, Z2), (f3, Z2, Z3), (f4, Z3, Z4)):
        mk.extrude(B, ring, [(z0, z1, "precast_punched_25", PINK), (z1, z1 + PAR, "stucco", PINK)],
                   roof=None, rng=rng, jit=(0.94, 1.0))
        mk.parapet(B, ring, z1, h=PAR, outer=None, inner="stucco", cap="cream", roof="roof_membrane")

    mk.prism(B, mk.ring(PED), Z1, Z2, "curtain_grey", top="roof_membrane")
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
        for name, (cam, size) in VIEW_ONLY.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
