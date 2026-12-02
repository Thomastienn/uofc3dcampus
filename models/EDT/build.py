"""EDT (Education Tower) mobile exterior on the shared trim sheet (models/_tools/TEMPLATE.md).

Run inside Blender (headless is fine), from any .blend:
    import runpy; ns = runpy.run_path("/abs/models/EDT/build.py"); result = ns["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: EDT.glb (textures referenced as ../_shared/*.webp), meta.json, renders/*.png.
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



def closer(fit, centre=(4.0, -2.0, 25.0), dist=1500.0):
    """Near-affine fits drift far out (beyond the 3000 m clip): slide the camera along its
    optical axis until the building is dist away and shorten the lens by the same factor."""
    fwd = [(t - l) / 50.0 for t, l in zip(fit["target"], fit["loc"])]
    zc = sum(f * (c - l) for f, c, l in zip(fwd, centre, fit["loc"]))
    if zc <= dist:
        return fit
    k = dist / zc
    loc = [l + f * zc * (1 - k) for l, f in zip(fit["loc"], fwd)]
    return {**fit, "loc": loc, "target": [l + f * 50 for l, f in zip(loc, fwd)], "lens": fit["lens"] * k}


# Cameras: name -> ((loc, target, lens_mm) or mk.fit_camera(...) dict, (w, h)).
CAMERAS = {}
# ref1 (Qyd aerial crop, 720 x 600): parapet tops W, S, E; S corner at mid height and ground.
CAMERAS["ref1_aerial_qyd"] = (closer(mk.fit_camera(
    [(-13.8, 5.9, 50.5), (1.9, -21.5, 50.5), (21.8, -10.3, 50.5), (1.9, -21.5, 25.0),
     (1.9, -21.5, 0.0)],
    [(175, 95), (345, 175), (440, 168), (321, 322), (298, 470)],
    (720, 600), guess=((-129, -1525, 1200), (4, -2, 25), 375))), (720, 600))
# View-only photos (all rights reserved): cmps go to renders/view_only/, never committed.
GW, GH = 640, 640
VO_CAMERAS = {}
# vo_flickr_97067591 (640 x 480, from the SW over EDC): SW face seen square-on; parapet ends
# and the same verticals 7 storeys down (24.5 m at the 0.15 m/px read from the window rows).
VO_CAMERAS["vo_flickr_97067591"] = (mk.fit_camera(
    [(-13.8, 5.9, 50.5), (1.9, -21.5, 50.5), (-13.8, 5.9, 26.0), (1.9, -21.5, 26.0)],
    [(241, 132), (450, 132), (241, 295), (450, 295)],
    (640, 480), guess=((-223, -132, 2), (-6, -8, 30), 93)), (640, 480))
# vo_group2_restack1 (night, entrance wing SE face, square-on): placed by hand.
VO_CAMERAS["vo_group2_restack1"] = (((-9.0, -25.5, 1.6), (-14.6, -12.5, 6.0), 30), (GW, GH))


# -------------------------------------------------------------------- BUILD ----
# Education Tower: 14-storey precast tower (F01-F14 plans) with a mechanical penthouse, a
# 3-storey glazed entrance wing joining the Education Classroom Block (EDC) on the SW, and a
# one-storey annex under the Scurfield Hall link on the NE. See refpack/REFS.md.
Z1 = 4.25                       # ground storey (01) [inferred]; also clears EDC's link roof (4.2)
STOREY = 3.5                    # 02-14 [inferred from City 3D height 53.6 m to the penthouse]
ZR = Z1 + 13 * STOREY           # main roof 49.75
PAR = 0.75
ZW = Z1 + 2 * STOREY            # entrance wing roof (F02, F03) 11.25
ZP = 53.6                       # penthouse roof = City of Calgary 3D rooftop - ground
HEIGHT = ZP
BAY = 1.75                      # window bay on the tower faces [seen vo photos, approximate]
# F15 (penthouse) sheet is misplaced: the Esri roof puts the penthouse on the tower centre.
F15_OFFSET = (-12.2, -2.45)
# EDC's NE wall (its F02 outline, in this frame): EDC models its link half from this wall out
# to 4.0 m at z 0-4.2, and its upper box behind it, so EDT stays on the NE side of it.
EDC_P0 = (4.70, -58.47)
EDC_N = (0.8684, 0.4959)        # unit normal, pointing NE (towards EDT)


def edc_dist(p):
    return (p[0] - EDC_P0[0]) * EDC_N[0] + (p[1] - EDC_P0[1]) * EDC_N[1]


def clip(poly, dmin):
    """Keep the part of poly with edc_dist >= dmin (Sutherland-Hodgman, one half-plane)."""
    out = []
    for i in range(len(poly)):
        a, b = poly[i - 1], poly[i]
        da, db = edc_dist(a) - dmin, edc_dist(b) - dmin
        if (da >= 0) != (db >= 0):
            t = da / (da - db)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        if db >= 0:
            out.append(b)
    return out


def ring_of(level):
    return mk.ring(O["floors"][level]["polygons"][0]["exterior"])


def into_tower(p, d=0.5):
    """Push a point on the tower SW face d metres into the tower (hidden overlap, no seam)."""
    return (p[0] + EDC_N[0] * d, p[1] + EDC_N[1] * d)


def punched(W, z0, z1, tile, tint):
    """One quad per storey with BAY-wide window bays (the tile holds two 3 m bays per 6 m)."""
    n = max(1, round(W.L / BAY))
    b, t = W.B.strip(tile)
    for k in range(round((z1 - z0) / STOREY) if z0 >= Z1 else 1):
        za = z0 + k * STOREY
        zb = min(z1, za + (STOREY if z0 >= Z1 else z1 - z0))
        W.B.face([W.p(0, 0, za), W.p(W.L, 0, za), W.p(W.L, 0, zb), W.p(0, 0, zb)],
                 [(0, b), (n / 2, b), (n / 2, t), (0, t)], tint)


def build():
    B = mk.Builder()
    rng = random.Random(1)
    tower = ring_of("04")                                # 31.6 x 23 m rectangle, F04-F14
    precast = (0.96, 0.93, 0.86)

    # tower walls: punched windows on SW, SE, NE; NW end blank precast with one groove
    for W in mk.walls(B, tower):
        k = rng.uniform(0.95, 1.0)
        tint = tuple(c * k for c in precast)
        if W.n[1] > 0.8:                                 # NW end (normal ~ (-0.50, 0.87))
            W.quad(0, None, 0, ZR, "cream_precast", tint=tint, stack=True)
            W.quad(W.L - 2.4, W.L - 2.1, 0, ZR, "grey_mid", off=0.02)
        else:
            punched(W, 0, Z1, "precast_punched_25", tint)
            punched(W, Z1, ZR, "precast_punched_25", tint)
    mk.parapet(B, tower, ZR, h=PAR, t=0.3, outer="cream_precast", inner="concrete", cap="white",
               roof="roof_membrane")

    # penthouse: roofed NW part and an open screened enclosure SE of it (Esri roof)
    ph = ring_of("15")
    cx = sum(p[0] for p in ph) / len(ph) + F15_OFFSET[0]
    cy = sum(p[1] for p in ph) / len(ph) + F15_OFFSET[1]
    ax, bx = (-0.497, 0.868), (0.868, 0.497)            # tower long axis (NNW), across

    def box(u0, u1, w):
        return mk.ring([(cx + ax[0] * u + bx[0] * v, cy + ax[1] * u + bx[1] * v)
                        for u, v in ((u0, -w), (u1, -w), (u1, w), (u0, w))])
    light = (0.96, 0.96, 0.95)
    mk.prism(B, box(-1.6, 9.6, 5.0), ZR, ZP, "metal_panel_h", top="roof_membrane", tint=light)
    mk.parapet(B, box(-9.6, -1.7, 5.0), ZR, h=3.0, t=0.2, outer="metal_panel_h",
               inner="metal_light", cap="white", roof=None)

    # entrance wing (F02/F03 outline): glazed 2-storey curtain over a glazed ground floor.
    # Upper part runs to EDC's wall; ground part stops 4.05 m off it (EDC models that half).
    A, Bp, C, D = (-10.7, 0.7), (-24.8, -7.1), (-20.8, -15.0), (-6.1, -7.2)
    upper = mk.ring(clip([into_tower(A), Bp, C, into_tower(D)], 0.05))
    mk.extrude(B, upper, [(Z1, ZW, "curtain_clear", (0.9, 0.9, 0.9))], roof=None)
    B.poly(upper, Z1, "concrete", up=False)
    mk.parapet(B, upper, ZW, h=0.5, t=0.2, outer="cream_precast", inner="concrete", cap="white",
               roof="roof_membrane")
    g01 = [(-10.7, 0.8), (-15.5, -1.9), (-16.0, -0.9), (-20.0, -3.2), (-20.6, -3.5),
           (-20.1, -4.5), (-24.9, -7.2), (-20.8, -15.0), (-6.1, -7.2)]
    # F01 draws the SE side 1.7 m further out; the night photo shows it flush with the curtain
    # wall above, so the SE side uses the F02 line (the F01 line is probably the porch edge).
    ground = mk.ring(clip([into_tower(g01[0])] + g01[1:-1] + [into_tower(g01[-1])], 4.05))
    mk.extrude(B, ground, [(0, Z1, "storefront")], roof="roof_membrane")

    # NE annex under the Scurfield Hall link (F01); BR_EDT_SH models the link above
    ne_in = (-0.868, -0.497)
    annex = mk.ring([(13.9 + ne_in[0] * 0.5, 3.2 + ne_in[1] * 0.5), (17.5, 4.0), (12.1, 13.3),
                     (9.6 + ne_in[0] * 0.5, 10.6 + ne_in[1] * 0.5)])
    mk.prism(B, annex, 0, 3.8, "curtain_grey", top="roof_membrane", tint=(0.9, 0.9, 0.9))
    return mk.finish(B, CODE)


# ----------------------------------------------------------------- pipeline ----
def main(render=True, max_tris=10000, max_bytes=250_000):
    mk.reset()
    obj = build()
    path = mk.export_glb(obj, os.path.join(OUT, f"{CODE}.glb"))
    meta = mk.write_meta(OUT, CODE, O, HEIGHT, mk.budget(path, max_tris, max_bytes), REFS,
                         name="Education Tower",
                         notes="F15 penthouse moved by (-12.2, -2.45) m to the Esri roof position; "
                               "entrance wing clipped against EDC; BR_EDT_SH models the NE link")
    if render:
        mk.render_setup()
        mk.render(os.path.join(OUT, "renders", "overview.png"), mk.overview_cam(O, HEIGHT))
        for name, (cam, size) in CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", f"{name}.png"), cam, size)
        for name, (cam, size) in VO_CAMERAS.items():
            mk.render(os.path.join(OUT, "renders", "view_only", f"{name}.png"), cam, size)
    return meta


if __name__ == "__main__":
    main()
