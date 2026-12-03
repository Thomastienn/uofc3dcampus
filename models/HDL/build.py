"""<CODE> mobile exterior on the shared trim sheet. Copy to models/<CODE>/build.py and edit
the BUILD section; everything else is the standard pipeline (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/<CODE>/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: <CODE>.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import mktiers as mt  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                        # committable reference photos in refs/

# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
# Fit one per committable photo; the overview is always rendered.
CAMERAS = {
    # hand-placed views matching the view-only photos (no committable photos exist)
    "vo_ne": (((72.0, 26.0, 1.7), (20.0, 4.0, 6.0), 20.0), (900, 368)),     # Kasian high-density-library-1
    "vo_n": (((-2.0, 95.0, 1.7), (-2.0, 5.0, 5.0), 26.0), (1000, 420)),     # CANA phase II (mirror it)
}


# -------------------------------------------------------------------- BUILD ----
# Footprint: plan F02 outer ring (outlines.json), not OSM. Satellite proportions match the
# plan (wing depth 24 m, main block depth 42.6 m), OSM is 3.5 m short on the wing.
# Below the L2 slab the ring has the NE loading recess and the N entrance inset (plan F01).
# Roofs step up southward in three strips (Esri shadows; NRCan HRDEM 2020 LiDAR heights).
H_WING, H_MID, H_S = 12.0, 12.7, 13.5   # wing, storage block north strip, south strip [LiDAR]
Y_STEP = -20.8                  # mid/south strip edge, at the E notch (Esri, LiDAR rows) [seen]
L2 = 5.0                        # wing level 2 / loading recess soffit [seen, approx]
HEIGHT = 15.7                   # top of the rooftop unit [LiDAR 15.7]

GREY = (0.80, 0.81, 0.83)       # light grey metal panels of the storage block (neutral x tint)
DARK = (0.36, 0.37, 0.40)       # charcoal standing-seam metal of the wing (metal_seam x tint)
ORANGE = (0.95, 0.58, 0.24)     # orange horizontal cladding at the entrance (neutral x tint)

HI = [(-51.5, 2.5), (-51.33, Y_STEP), (-51.2, -39.2), (55.7, -38.4), (55.6, -20.7), (47.2, -20.8), (47.2, -19.6),
      (55.6, -19.2), (55.4, 3.4), (26.8, 3.2), (26.8, 5.7), (24.3, 5.7), (24.1, 27.3),
      (-33.6, 26.8), (-33.5, 2.7)]
LO = HI[:12] + [(24.2, 18.8), (13.8, 18.8), (13.7, 27.2), (3.5, 27.1), (3.5, 25.0), (0.6, 25.0),
                (0.6, 26.9)] + HI[13:]

# North face windows, read from the CANA phase II photo (published mirrored): x model.
# Upper row z 5.6-8.6, lower row z 0.5-3.8. Pixel spans of the 588 px wing (57.7 m).
_PX_UP = [(271, 282), (290, 315), (328, 342), (358, 368), (398, 413), (423, 437), (487, 496),
          (515, 525), (556, 583), (600, 607), (619, 634), (652, 679), (695, 702), (712, 720),
          (733, 748), (768, 776), (807, 817)]
_PX_LO = [(490, 500), (545, 553), (657, 686), (714, 724), (772, 784), (797, 810)]


def _x(px):
    return 24.1 - (px - 243) / 588 * 57.7


def _wall_tile(W):
    mid_y = W.a[1] + W.d[1] * W.L / 2
    return ("metal_seam", DARK) if mid_y > 3.6 else ("neutral", GREY)


def _roof_z(W):
    mid_y = W.a[1] + W.d[1] * W.L / 2
    return H_WING if mid_y > 3.6 else H_S if mid_y < Y_STEP + 0.3 else H_MID


def _windows(W, spans, z0, z1):
    """Window quads on wall W at world-x spans (wall runs along x)."""
    for xa, xb in spans:
        u0, u1 = sorted((W.u_of((xa, W.a[1])), W.u_of((xb, W.a[1]))))
        if u0 > -0.1 and u1 < W.L + 0.1:
            W.quad(max(u0, 0.3), min(u1, W.L - 0.3), z0, z1, "curtain_grey", off=0.03)


def build():
    B = mk.Builder()
    hi, lo = mk.ring(HI), mk.ring(LO)
    for ring, z0, z1 in ((lo, -0.5, L2), (hi, L2, None)):
        for W in mk.walls(B, ring):
            tile, tint = _wall_tile(W)
            W.quad(0, None, z0, z1 or _roof_z(W), tile, tint=tint, stack=tile == "neutral")
    roof = (0.85, 0.85, 0.86)
    B.poly(HI[9:], H_WING, "roof_membrane", tint=roof)
    B.poly(HI[:2] + HI[5:10] + HI[14:], H_MID, "roof_membrane", tint=roof)
    B.poly(HI[1:6], H_S, "roof_membrane", tint=roof)
    # north-facing steps between the strips
    mk.Wall(B, HI[9], HI[14]).quad(0, None, H_WING, H_MID, "neutral", tint=GREY)
    mk.Wall(B, HI[5], HI[1]).quad(0, None, H_MID, H_S, "neutral", tint=GREY)
    # soffits over the NE loading recess and the N entrance inset
    B.poly([(24.2, 18.8), (24.1, 27.3), (13.7, 27.2), (13.8, 18.8)], L2, "grey_dark", up=False)
    B.poly([(3.5, 25.0), (3.5, 27.1), (0.6, 26.9), (0.6, 25.0)], L2, "grey_dark", up=False)

    def wall_at(ring, a):
        return next(W for W in mk.walls(B, ring) if math.dist(W.a, a) < 0.05)

    # wing north face: windows, orange entrance panel, glazed entrance inset [seen]
    _windows(wall_at(hi, (24.1, 27.3)), [(_x(a), _x(b)) for a, b in _PX_UP], 5.6, 8.6)
    n_lo = wall_at(lo, (0.6, 26.9))
    _windows(n_lo, [(_x(a), _x(b)) for a, b in _PX_LO], 0.5, 3.8)
    wall_at(lo, (13.7, 27.2)).quad(0, None, 0.0, 4.6, "neutral", off=0.04, tint=ORANGE)
    for a in ((3.5, 27.1), (3.5, 25.0), (0.6, 25.0)):
        wall_at(lo, a).quad(0, None, 0.0, 3.6, "storefront", off=0.02)
    # NE loading recess: dock door on the back wall facing east [seen]
    wall_at(lo, (13.8, 18.8)).quad(2.5, 6.0, 0.0, 3.6, "garage_door", off=0.03, fit=True)
    # wing east face: two upper windows at the N end, one low window, low dark enclosure [seen]
    e_hi = wall_at(hi, (24.3, 5.7))
    e_hi.quad(13.0, 14.4, 6.0, 8.8, "curtain_grey", off=0.03)
    e_hi.quad(16.0, 18.6, 6.6, 9.4, "curtain_grey", off=0.03)
    e_lo = wall_at(lo, (24.3, 5.7))
    e_lo.quad(8.0, 9.4, 3.0, 4.0, "curtain_grey", off=0.03)
    e_lo.box(1.0, 11.0, -0.5, 2.6, 0.0, 2.0, "grey_dark")
    # wing west face [inferred]: four upper windows like the north face
    w_hi = wall_at(hi, (-33.6, 26.8))
    for u in (4.0, 9.0, 14.0, 19.0):
        w_hi.quad(u, u + 1.4, 5.6, 8.6, "curtain_grey", off=0.03)
    # storage block north face, east part: ground glazing from the NE corner, white overhead door [seen]
    n_e = wall_at(lo, (55.4, 3.4))
    n_e.quad(0.6, 19.0, 0.0, 3.6, "glass_pale", off=0.03)
    n_e.quad(23.5, 26.5, 0.0, 4.0, "garage_door", off=0.03, fit=True, tint=(0.95, 0.95, 0.95))
    # storage block west part north face: small glazed bit at the W end [seen, far]
    wall_at(lo, (-33.5, 2.7)).quad(13.0, 17.5, 0.0, 3.6, "glass_pale", off=0.03)
    # rooftop unit on the middle strip, east end (satellite) [seen, view-only]
    mk.prism(B, mk.rect(41.0, -13.6, 14.0, 9.6, 0.0), H_MID, HEIGHT, "ribbed_metal", top="roof_membrane",
             tint=(0.8, 0.8, 0.8))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    bud, lods = mt.export(obj, OUT, CODE, max_tris, max_bytes)        # also _md/_lo.glb and <CODE>.blend
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, bud, REFS, lods=lods,
                         name="Taylor Family High Density Library", footprint="plan F02 outer ring (OSM way/307470170 is ODbL, used for the origin)",
                         notes="Spy Hill campus. No free-licence photos found; massing from view-only photos and satellite.")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
