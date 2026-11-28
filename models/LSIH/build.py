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
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Life Sciences Innovation Hub (former Shell Technology Centre Calgary), University Research Park.
# Massing from the floor plans (refpack/REFS.md): F01 = whole OSM footprint, F02 = bar + N wing +
# W lobe + E block, F03 = bar + E block, F04 = mechanical penthouse on the bar. Upper rings come
# from the F02-F04 screenshots (refpack/plans/upper_rings.json); those sheets sit in a different
# frame from F01's layout entry and were corrected by scale 0.96 about the origin + (1.0, 3.5) m.
import json  # noqa: E402
import math  # noqa: E402

GF, UF = 4.5, 4.2                       # ground / upper floor-to-floor [inferred, photo ratio]
H1, H2, H3 = GF, GF + UF, GF + 2 * UF   # roofs of the 1-, 2-, 3-storey parts
PAR = 1.2                               # top parapet [seen vo1]
PH = 4.5                                # penthouse height above H3 [inferred]
HEIGHT = H3 + PH
SILL, HEAD = 1.0, 2.4                   # ribbon window band within a storey [seen vo1]
BRICK = (0.82, 0.66, 0.62)
GLASS = (0.55, 0.55, 0.6)               # ribbon glass reads dark in vo1
PH_TINT = (0.38, 0.36, 0.34)            # dark brown-grey metal penthouse cladding [seen vo1]
UP = json.load(open(os.path.join(HERE, "refpack", "plans", "upper_rings.json")))


def ribbon_storey(z0, z1):
    """Red brick storey with one dark ribbon window (vo1)."""
    return [(z0, z0 + SILL, "brick_red", BRICK), (z0 + SILL, z0 + HEAD, "curtain_grey", GLASS),
            (z0 + HEAD, z1, "brick_red", BRICK)]


def build():
    fp = mk.ring(O["osm_footprint"])
    f2, f3, f4 = (mk.ring(UP[k]) for k in ("F02", "F03", "F04"))
    B = mk.Builder()
    rng = random.Random(1)
    # Stacked: each level's walls follow its own ring; its roof covers the ring (hidden under higher parts).
    mk.extrude(B, fp, ribbon_storey(0.0, H1), roof="roof_gravel", rng=rng, jit=(0.9, 1.0))
    mk.extrude(B, f2, ribbon_storey(H1, H2), roof="roof_membrane", rng=rng, jit=(0.9, 1.0))
    mk.extrude(B, f3, ribbon_storey(H2, H3), roof=None, rng=rng, jit=(0.9, 1.0))
    mk.parapet(B, f3, H3, h=PAR, t=0.3, outer="brick_red", inner="brick_red", cap="grey_mid",
               roof="roof_membrane")
    mk.prism(B, f4, H3, H3 + PH, "metal_seam", top="roof_membrane", tint=PH_TINT)
    # Shell Atrium entrance: glazed ground storey on the N wing's ESE and NE faces (dark in vo1)
    for W in mk.walls(B, fp):
        if any(math.dist(W.a, q) < 0.1 for q in ((4.43, 26.17), (7.49, 34.8))):
            W.quad(1.0, W.L - 1.0, 0.0, GF, "storefront", off=0.03)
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
