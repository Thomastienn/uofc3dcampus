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
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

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
Z_ROOF = 16.3
PAR = 0.6
HEIGHT = Z_ROOF + 2.5           # skylight ridge
CREAM = (0.93, 0.92, 0.88)      # precast spandrel / pilaster tint
GLASS = (0.72, 0.74, 0.74)      # greyer than glass_pale, matches ref1
RED = (0.80, 0.14, 0.16)        # entrance portal (white swatch x tint)
GREY_INK = (0.35, 0.36, 0.38)   # wall lettering


def L(u, v):
    """Local (u along the long axis from the centre, v toward NW) -> model xy."""
    return (C[0] + AX[0] * u + BX[0] * v, C[1] + AX[1] * u + BX[1] * v)


def pilasters(W, us, z1=Z_ROOF + PAR, z0=0.0, w=1.3, d=0.6):
    for u in us:
        W.box(u - w / 2, u + w / 2, z0, z1, 0.0, d, "cream")


# Entrance annex on the SE face, built with Mathison Hall (after the 2020 LiDAR): one storey,
# floor = floor 01 = the plaza. OSM ring u 25.8-56.5, 7.8 m deep; SW end slanted, 0.3-0.7 m off
# the MTH link. Street View Jun 2026: charcoal panel + fascia, storefront doors, grey curtain
# glazing; fascia top level with the first spandrel top. The 1985 red portal is gone.
ANNEX = [(26.1, 0.0), (28.2, 7.5), (56.15, 7.5), (56.15, 0.0)]   # (u from S corner, off SE face)
Z_ANX, Z_FASCIA = 5.3, 3.8
CHARCOAL = (0.55, 0.55, 0.58)  # grey_dark tint: near-black panels


def annex(B, se):
    ring = [se.p(u, o, 0.0)[:2] for u, o in ANNEX]       # CCW; the 4th wall is SH's own face
    end_sw, front, end_ne, _ = mk.walls(B, ring)
    for W in (end_sw, end_ne):
        W.quad(0, None, 0.0, Z_ANX, "grey_dark", tint=CHARCOAL)
    front.quad(0, 12.9, 0.0, Z_FASCIA, "grey_dark", tint=CHARCOAL)
    front.quad(12.9, 16.3, 0.0, Z_FASCIA, "storefront")
    front.quad(16.3, None, 0.0, Z_FASCIA, "glass_pale", tint=GLASS)
    front.quad(0, None, Z_FASCIA, Z_ANX, "grey_dark", tint=CHARCOAL)
    B.poly(ring, Z_ANX, "roof_membrane")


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
    with mt.tier(B, "md"):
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

    annex(B, se)

    # name on the NE (east) face, second-storey band, with the small red square [2026 survey]
    with mt.tier(B, "hi"):
        letters(B, "Scurfield Hall", ne.p(17.9, 0.03, 4.45), 0.55, right=ne.d, tint=GREY_INK, max_w=9.0)
        letters(B, "Haskayne School of Business", ne.p(17.9, 0.03, 3.7), 0.34, right=ne.d, tint=GREY_INK, max_w=9.0)
    ne.quad(12.7, 13.2, 4.45, 4.95, "white", off=0.03, tint=RED)

    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods)
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
