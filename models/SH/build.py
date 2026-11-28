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

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 4                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {}


# -------------------------------------------------------------------- BUILD ----
# Scurfield Hall (1985): 4-storey rectangular slab, cream precast spandrel bands with
# continuous ribbon windows, proud precast pilasters every 12 m, glazed gable skylight
# over a full-length atrium. Frame and evidence: refpack/REFS.md.
C = (-1.35, 10.05)              # centre of the OSM rectangle (model frame)
ANG = 29.6                      # long axis bearing from +X (deg)
LEN, WID = 77.9, 47.6           # OSM rectangle
AX = (math.cos(math.radians(ANG)), math.sin(math.radians(ANG)))
BX = (-AX[1], AX[0])            # across, toward NW

# Band heights read from ref1 (storey 3.8 m = 145 px at the facade): ground glazing,
# then cream spandrel / glass ribbon pairs, parapet band on top.
BANDS = [(0.0, 3.3, "curtain_grey"), (3.3, 5.3, "cream"), (5.3, 7.7, "glass_pale"),
         (7.7, 9.1, "cream"), (9.1, 11.5, "glass_pale"), (11.5, 12.9, "cream"),
         (12.9, 15.3, "glass_pale"), (15.3, 16.9, "cream")]
Z_G = 4.5                       # F02 floor (link level)
Z_ROOF = 16.3
PAR = 0.6
HEIGHT = Z_ROOF + 2.5           # skylight ridge
CREAM = (0.93, 0.92, 0.88)      # precast spandrel / pilaster tint
GLASS = (0.72, 0.74, 0.74)      # greyer than glass_pale, matches ref1
RED = (0.80, 0.14, 0.16)        # entrance portal (white swatch x tint)


def L(u, v):
    """Local (u along the long axis from the centre, v toward NW) -> model xy."""
    return (C[0] + AX[0] * u + BX[0] * v, C[1] + AX[1] * u + BX[1] * v)


def pilasters(W, us, z1=Z_ROOF + PAR, z0=0.0, w=1.3, d=0.6):
    for u in us:
        W.box(u - w / 2, u + w / 2, z0, z1, 0.0, d, "cream")


def tbox(W, u0, u1, z0, z1, o0, o1, tint, sw="white"):
    """W.box with a vertex tint (box() has none): front, ends, top on one swatch."""
    p, B = W.p, W.B
    W.quad(u0, u1, z0, z1, sw, off=o1, tint=tint)
    for u, s in ((u0, -1), (u1, 1)):
        pts = [p(u, o0, z0), p(u, o1, z0), p(u, o1, z1), p(u, o0, z1)]
        B.face(pts, B.uv_flat(sw, pts), tint, facing=(W.d[0] * s, W.d[1] * s, 0))
    pts = [p(u0, o0, z1), p(u0, o1, z1), p(u1, o1, z1), p(u1, o0, z1)]
    B.face(pts, B.uv_flat(sw, pts), tint, facing=(0, 0, 1))


def _corners(z):
    h, w = LEN / 2, WID / 2
    return [(*L(u, v), z) for u, v in ((-h, -w), (h, -w), (h, w), (-h, w))]   # S, E, N, W


# ref4 (aerial crop, 768x468): roof corners S E W N at the parapet top, ground S E W.
_S, _E, _N, _W = _corners(Z_ROOF + PAR)
_Sg, _Eg, _Ng, _Wg = _corners(0.0)
CAMERAS["ref4_aerial"] = (mk.fit_camera(
    [_S, _Sg, _E, _Eg, _W, _N, _Wg],
    [(317, 298), (327, 362), (578, 213), (568, 260), (171, 193), (432, 102), (178, 250)], (768, 468)), (768, 468))


# ref1 (Thivierr, 768x573): SE face entrance bay, pilasters u 44.9 / 56.9, red portal columns.
def _se(u, z, off=0.0):
    return (*L(u - LEN / 2, -WID / 2 - off), z)


# Coplanar points let the fit slide to a far long-lens solution (rms 9.7 px either way), so
# the camera is set by hand: 12 m pilaster bay = 435 px at 35 mm puts it 21 m out.
CAMERAS["ref1_entrance"] = ((_se(51.4, 1.6, 21.0), _se(51.4, 4.5), 35.0), (768, 573))


def build():
    B = mk.Builder()
    rng = random.Random(1)
    R = mk.rect(C[0], C[1], LEN, WID, ANG)      # walls: 0 SE, 1 NE, 2 NW, 3 SW
    se, ne, nw, sw = mk.walls(B, R)

    # Long faces: ribbon bands all along [seen SE: ref1-4; NW inferred].
    for W in (se, nw):
        for z0, z1, tile in BANDS:
            k = rng.uniform(0.94, 1.0)
            W.quad(0, None, z0, z1, tile, tint=tuple(c * k for c in (CREAM if tile == "cream" else GLASS)))
    # Short faces: solid precast, ribbon bands only in the 8 m end bays [aerial, SW only].
    for W in (ne, sw):
        for z0, z1, tile in BANDS:
            if tile == "cream":
                W.quad(0, None, z0, z1, tile, tint=CREAM)
                continue
            W.quad(0, 8.0, z0, z1, tile, tint=GLASS)
            W.quad(W.L - 8.0, W.L, z0, z1, tile, tint=GLASS)
            W.quad(8.0, W.L - 8.0, z0, z1, "cream", tint=CREAM)
    mk.parapet(B, R, Z_ROOF, h=PAR, t=0.3, outer=None, inner="cream", cap="grey_mid", roof="roof_membrane")

    # Pilasters [plan: F02/F03 wall notches every 12 m from u = 8.9].
    bay = [8.9 + 12 * k for k in range(6)]
    pilasters(nw, bay)
    pilasters(se, bay)
    pilasters(ne, [11.9, 23.8, 35.7])
    pilasters(sw, [11.9, 23.8, 35.7])

    # Atrium skylight: glazed gable over v 0..11.9 along the whole length [plan F03/F04 holes].
    h = LEN / 2 - 0.3
    a0, a1, rz = 0.0, 11.9, Z_ROOF + 2.5
    p = lambda u, v, z: (*L(u, v), z)
    B.face([p(-h, a0, Z_ROOF), p(h, a0, Z_ROOF), p(h, (a0 + a1) / 2, rz), p(-h, (a0 + a1) / 2, rz)],
           B.uv_flat("glass_black", [0] * 4), facing=(BX[0] * -1, BX[1] * -1, 1))
    B.face([p(-h, a1, Z_ROOF), p(h, a1, Z_ROOF), p(h, (a0 + a1) / 2, rz), p(-h, (a0 + a1) / 2, rz)],
           B.uv_flat("glass_black", [0] * 4), facing=(BX[0], BX[1], 1))
    for u, s in ((-h, -1), (h, 1)):
        B.face([p(u, a0, Z_ROOF), p(u, a1, Z_ROOF), p(u, (a0 + a1) / 2, rz)],
               B.uv_flat("metal_light", [0] * 3), facing=(AX[0] * s, AX[1] * s, 0))

    # Main entrance, SE face bay u 44.9-56.9 (from the S corner): red portal frame [seen ref1-4].
    se.quad(46.0, 55.8, 0.0, 3.2, "storefront", off=0.03)
    for u in (44.0, 57.8):
        tbox(se, u - 0.55, u + 0.55, 0.0, 5.3, 2.1, 3.2, RED)
        for z in (3.6, 5.0):
            tbox(se, u - 0.1, u + 0.1, z, z + 0.15, 0.6, 2.1, RED)
    se.box(47.6, 54.8, 3.6, 5.2, 0.03, 0.6, "grey_dark")      # HASKAYNE sign box       # HASKAYNE sign box

    # Level-2 link to the Education Tower [plan F02; cladding inferred from the aerial].
    link = mk.ring([(-38.7, -3.6), (-41.0, 0.5), (-60.1, -10.3), (-64.9, -2.0),
                    (-84.9, -13.4), (-82.5, -17.6), (-66.7, -8.6), (-61.9, -16.8)])
    for W in mk.walls(B, link):
        m = W.p(W.L / 2, 0, 0)
        if abs((m[0] - C[0]) * AX[0] + (m[1] - C[1]) * AX[1] + LEN / 2) < 0.6:
            continue                                   # end glued to the SW face
        W.quad(0, None, Z_G - 0.6, Z_G + 3.8, "ribbon_window", tint=CREAM)
    B.poly(link, Z_G + 3.8, "roof_membrane")
    B.poly(link, Z_G - 0.6, "cream", up=False, tint=(0.8, 0.8, 0.8))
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
