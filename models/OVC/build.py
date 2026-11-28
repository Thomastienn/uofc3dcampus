"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import modelkit as mk  # noqa: E402
import bmesh  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Olympic Volunteer Centre (Stamps House / Red & White Club), north end of McMahon Stadium.
# Main box = 4 OSM corners (way/4987383); the rest of the OSM ring is the field-side (SE)
# podium: an 8 m strip under the curved "TELUS Patio" canopy plus two end decks.
# Heights are [inferred] (no ground photo of a storey line): F01 4.2 m, F02 4.4 m.
A, B_, C, D = (-39.9, 21.8), (8.5, 44.7), (22.9, 14.4), (-25.9, -8.8)   # W, N, E, S corners
PODIUM = [D, (-18.9, -23.4), (-16.2, -21.2), (-15.8, -17.4), (-16.4, -13.3),
          (20.2, 4.3), (24.2, -0.3), (27.2, -0.4), (30.0, -0.4), C]
F1, ROOF, PAR = 4.2, 8.6, 0.6
HEIGHT = 11.0                   # top of the rooftop mechanical box


def _unit(p, q):
    L = math.dist(p, q)
    return ((q[0] - p[0]) / L, (q[1] - p[1]) / L)


def roof_px(px, py):
    """Pixel of refs/ref1_roof_soloviev.jpg (near-nadir drone, 597x768, NE face at top)
    to model xy. Box corners: N (68,183), E (345,183), W (70,620)."""
    ua, uc = _unit(B_, A), _unit(B_, C)
    sa, sc = math.dist(B_, A) / 437, math.dist(B_, C) / 277
    t, s = (py - 183) * sa, (px - 68) * sc
    return (B_[0] + ua[0] * t + uc[0] * s, B_[1] + ua[1] * t + uc[1] * s)


PH = [roof_px(92, 278), roof_px(92, 525), roof_px(156, 525), roof_px(156, 278)]   # mech box
PH_TOP = ROOF + 2.4

# Camera for the committable roof photo: corners of the parapet + mech box top.
_W = [(*B_, ROOF + PAR), (*C, ROOF + PAR), (*D, ROOF + PAR), (*A, ROOF + PAR)] + [(*p, PH_TOP) for p in PH]
_P = [(68, 183), (345, 183), (345, 620), (70, 620), (92, 278), (92, 525), (156, 525), (156, 278)]
_c = (-8.6, 18.0)
_ne = (0.904, 0.43)
CAMERAS = {
    "ref1_roof_soloviev": (mk.fit_camera(_W, _P, (597, 768),
                           guess=((_c[0] - 30 * _ne[0], _c[1] - 30 * _ne[1], 200.0), (*_c, 0.0), 99.0)), (597, 768)),
    "view_se": (((75.0, -95.0, 45.0), (-5.0, 10.0, 4.0), 35.0), (800, 500)),
}

PRECAST = (0.93, 0.90, 0.84)    # light beige precast [inferred colour from aerials]
RED = (0.80, 0.12, 0.12)
ROOF_TINT = (0.72, 0.78, 0.80)


def build():
    box, pod = mk.ring([A, B_, C, D]), mk.ring(PODIUM)
    B = mk.Builder()
    rng = random.Random(1)
    # main box: two storeys, precast with punched windows on the parking faces [inferred]
    mk.extrude(B, box, [(0, F1, "precast_punched_25", PRECAST), (F1, ROOF, "precast_punched_25", PRECAST)],
               roof=None, rng=rng, jit=(0.94, 1.0))
    mk.extrude(B, box, [(ROOF, ROOF + PAR - 0.25, "cream_precast", PRECAST), (ROOF + PAR - 0.25, ROOF + PAR, "neutral", RED)], roof=None)
    inr = mk.parapet(B, box, ROOF, h=PAR, t=0.3, outer=None, inner="cream_precast", cap="brick", roof=None)
    B.poly(inr, ROOF, "roof_membrane", tint=ROOF_TINT)                # pale blue-grey membrane [seen]
    mk.prism(B, mk.ring(PH), ROOF, PH_TOP, "louvre_mech", top=None, tint=(0.9, 0.9, 0.9))
    B.poly(mk.ring(PH), PH_TOP, "roof_membrane", tint=(0.9, 0.9, 0.9))
    # NW (parking) entrance [inferred]: storefront mid-face
    nw = mk.Wall(B, B_, A)
    nw.quad(24.0, 33.0, 0, 4.2, "storefront", off=0.03)

    # SE podium (F01, field side): dark recessed glazing on the long face, concrete elsewhere
    for W in mk.walls(B, pod):
        if W.L > 50:                                             # shared face with the box
            continue
        long_face = W.L > 30
        W.quad(0, None, 0, F1 - 0.6, "curtain_grey" if long_face else "concrete_board",
               tint=(0.85, 0.85, 0.85), stack=not long_face)
        W.quad(0, None, F1 - 0.6, F1, "concrete_board", tint=(0.9, 0.9, 0.9))
        W.quad(0, None, F1, F1 + 1.1, "metal_light" if long_face else "concrete_board", tint=(0.9, 0.9, 0.9))
    B.poly(pod, F1, "roof_membrane", tint=(0.75, 0.75, 0.75))     # deck (pavers)

    # F02 strip under the canopy: glazed face 6 m out from the box, balcony to 8 m, curved
    # canopy (white sign face, "TELUS Patio") from the parapet top to an eave at 8 m [seen roof]
    se = mk.Wall(B, D, C)                                   # box SE face, u from D, off = SE
    u0, u1 = se.L - 48.6, se.L - 4.8                        # canopy extent read off ref1
    p = se.p
    se.quad(u0, u1, F1, 7.8, "curtain_grey", off=6.0)
    for u, s in ((u0, -1), (u1, 1)):
        pts = [p(u, 0, F1), p(u, 6.0, F1), p(u, 6.0, 7.8), p(u, 0, 7.8)]
        B.face(pts, B.uv_flat("white", pts), facing=(se.d[0] * s, se.d[1] * s, 0))
    prof = [(0.0, ROOF + PAR), (3.5, ROOF + PAR - 0.1), (6.0, ROOF - 0.2), (7.6, 7.9), (8.0, 7.3)]
    for (o0, z0), (o1, z1) in zip(prof, prof[1:]):
        pts = [p(u0, o0, z0), p(u1, o0, z0), p(u1, o1, z1), p(u0, o1, z1)]
        B.face(pts, B.uv_flat("white", pts), facing=(se.n[0], se.n[1], 1))
    pts = [p(u0, 8.0, 7.3), p(u1, 8.0, 7.3), p(u1, 6.0, 7.8), p(u0, 6.0, 7.8)]
    B.face(pts, B.uv_flat("grey_mid", pts), facing=(0, 0, -1))          # soffit
    cap = [(0.0, 7.8), (6.0, 7.8)] + prof[::-1]
    for u, s in ((u0, -1), (u1, 1)):                                   # red canopy end caps
        f = B.face([p(u, o, z) for o, z in cap], B.uv_flat("brick", cap), facing=(se.d[0] * s, se.d[1] * s, 0))
        bmesh.ops.triangulate(B.bm, faces=[f])

    # F02 link toward the east grandstand [plan, F02 spur]: only the 5.5 m half nearest OVC
    lk = mk.Wall(B, (29.2, 2.8), (34.6, 3.9))
    lk.box(0, lk.L, F1 - 0.6, F1, -1.2, 1.2, "concrete")
    for o in (-1.2, 1.2):
        lk.quad(0, lk.L, F1, F1 + 1.1, "metal_light", off=o)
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
