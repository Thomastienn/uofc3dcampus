"""SA (Science A) mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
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
REF1_SIZE = (614, 768)
# ref1 (614x768): from an upper floor of Earth Sciences, ~110 m NNW, looking SSE at the NW face.
# Points: 3rd-storey block top corners, NW parapet line and lower window sills at bays 0, 4, 8, 11
# (bay centres u = 2.38, 21.39, 40.40, 54.67 m from the NE corner).
REF1_PTS = [((14.96, 41.11, 13.0), (98.2, 628.9)), ((2.25, 33.75, 13.0), (230.2, 628.9)),
            ((17.49, 44.09, 9.0), (76.7, 663.2)), ((0.96, 34.70, 9.0), (246.8, 663.2)),
            ((-15.57, 25.32, 9.0), (431.0, 663.2)), ((-27.98, 18.28, 9.0), (577.1, 663.2)),
            ((17.49, 44.09, 0.8), (76.7, 745.5)), ((-27.98, 18.28, 0.8), (577.1, 745.5)),
            ((0.96, 34.70, 0.8), (246.8, 745.5))]
CAMERAS = {"ref1_jgcab_ms": (mk.fit_camera([w for w, _ in REF1_PTS], [p for _, p in REF1_PTS], REF1_SIZE,
                                           guess=((-62.0, 114.0, 28.0), (-7.5, 30.1, 35.3), 56.0)), REF1_SIZE)}


# -------------------------------------------------------------------- BUILD ----
# Science A (1960). Two storeys over a basement on the OSM footprint, plus a partial 3rd
# storey along the NW side: an opaque precast headhouse/office block and a rooftop greenhouse
# (rooms 310A-D) with a taller glass house behind it (the hatched area of the F03 plan).
STOREY = 4.2                    # [inferred] lab floor-to-floor; 2 storeys seen in ref1 and vo
N = 2
Z_ROOF = N * STOREY             # 8.4
PARAPET = 0.6
Z3 = Z_ROOF + 4.2               # 3rd storey roof
GH_TOP = Z_ROOF + 3.6           # greenhouse eaves
HEIGHT = Z3 + 0.4 + 2.4         # mechanical box on the 3rd storey roof
PIER = (0.93, 0.92, 0.88)       # light precast piers (ref1 beige in low sun, vo white-grey)
BAY = 4.75                      # bay pitch on the long faces, from ref1 (16 bays on the NW face)

# F03 sheet is misplaced in data/layout.json: its elevator and stair cores (319X, 332X, 343Y)
# sit at world (-8.7, +12.45) from the same cores on 01/02/B1 (141X, 132V, 143Y), same scale and
# rotation. Shifted by model (+8.71, +12.38) m; rings below are that outline, split by shapely
# into the greenhouse strip (310A-D), the hatched hole (tall glass house) and the rest.
F03_SHIFT = (8.71, 12.38)
GH = [(2.25, 33.75), (5.96, 27.18), (-27.97, 7.99), (-31.68, 14.55)]
HOLE = [(-18.09, 13.51), (5.65, 26.94), (7.19, 24.25), (5.82, 23.47), (4.91, 20.14), (6.02, 18.2),
        (-14.22, 6.76)]
REST = [(32.43, 10.47), (19.61, 3.22), (17.74, 6.46), (16.96, 7.24), (16.2, 6.81), (13.13, 12.17),
        (12.36, 11.82), (9.52, 16.78), (11.05, 17.83), (7.93, 22.96), (7.31, 22.62), (6.63, 20.12),
        (12.28, 10.59), (-23.54, -9.69), (-28.38, -1.26), (-15.63, 5.95), (-19.24, 12.24), (-17.86, 13.02),
        (-14.24, 6.69), (6.09, 18.18), (4.96, 20.15), (5.86, 23.44), (7.26, 24.23), (5.96, 26.49),
        (6.78, 26.95), (2.71, 34.16), (14.96, 41.11)]     # outline - GH(+0.6) - HOLE, 0.5 m opening
NW = (-0.4936, 0.8696)          # outward normal of the NW long face


def bays(W, z0, z1, tile, off=0.04):
    """Glazed bays (half the pitch wide) centred on an even pitch along one wall."""
    n = round(W.L / BAY)
    if n < 2:
        return
    p = W.L / n
    for i in range(n):
        c = (i + 0.5) * p
        W.quad(c - p * 0.25, c + p * 0.25, z0, z1, tile, off=off)


def build():
    fp = mk.ring(O["osm_footprint"])
    B = mk.Builder()
    rng = random.Random(1)
    # main block: precast piers, glazed bays per storey, parapet and roof
    mk.extrude(B, fp, [(0, Z_ROOF, "cream_precast", PIER)], roof=None, rng=rng, jit=(0.95, 1.0))
    mk.parapet(B, fp, Z_ROOF, h=PARAPET, t=0.3, outer="cream_precast", inner="cream_precast",
               cap="grey_mid", roof="roof_membrane")
    for W in mk.walls(B, fp):
        for k in range(N):
            bays(W, k * STOREY + 0.3, (k + 1) * STOREY, "curtain_grey")
    # entrances [plan]: SE face notch near the E end, SW end centre
    W = max(mk.walls(B, fp), key=lambda w: w.L if w.n[1] < -0.5 else 0)          # SE long face
    W.quad(W.L - 14.0, W.L - 9.5, 0, 3.0, "storefront", off=0.07)
    W = max(mk.walls(B, fp), key=lambda w: w.L if w.n[0] < -0.5 else 0)          # SW end
    W.quad(W.L / 2 - 2.2, W.L / 2 + 2.2, 0, 3.0, "storefront", off=0.07)
    # 3rd storey: opaque block (blank precast on the NW face [seen], windows elsewhere [inferred])
    rest = mk.ring(REST)
    for W in mk.walls(B, rest):
        blank = W.n[0] * NW[0] + W.n[1] * NW[1] > 0.95
        W.quad(0, None, Z_ROOF, Z3, "cream_precast" if blank else "precast_punched_25", tint=PIER, stack=blank)
    mk.parapet(B, rest, Z3, h=0.4, t=0.25, outer="cream_precast", inner="cream_precast",
               cap="grey_mid", roof="roof_membrane")
    # greenhouses [seen ref1, plan]: glass walls, light glazed tops
    mk.prism(B, mk.ring(GH), Z_ROOF, GH_TOP, "curtain_clear", top="glass_pale")
    mk.prism(B, mk.ring(HOLE), Z_ROOF, GH_TOP + 0.8, "curtain_clear", top="glass_pale")
    # mechanical box on the 3rd storey roof [seen ref1, size inferred]
    mk.prism(B, mk.ring(mk.rect(17.0, 31.0, 7.0, 5.0, 29.6)), Z3, HEIGHT, "louvre_mech", top="grey_mid")
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         notes=f"F03 plan shifted by {F03_SHIFT} m (misplaced sheet, matched on cores)")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
