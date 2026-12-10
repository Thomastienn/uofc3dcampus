"""OVC exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/OVC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: OVC.blend, OVC.glb (hi), OVC_md.glb, OVC_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
LO_MERGE = {"cf_rooftop_mech": "cf_metal_white", "cf_precast_cream": "cf_metal_white",
            "cf_mullion_silver": "cf_metal_white", "cf_pavement": "cf_roof_white"}

# -------------------------------------------------------------------- BUILD ----
# Olympic Volunteer Centre (built for the 1988 Winter Olympics, now "Stamps House"), north end
# of McMahon Stadium. Box = 4 OSM corners (way/4987383); the rest of the OSM ring is the
# field-side (SE) podium: an 8 m two-storey strip under the curved "TELUS Patio" canopy and two
# rounded stair/deck blocks at its ends. Heights from NRCan HRDEM LiDAR (refpack/REFS.md).
B_, A, D, C = (8.46, 44.67), (-39.9, 21.83), (-25.9, -8.85), (22.95, 14.44)   # N, W, S, E corners
E_ = ((C[0] - D[0]) / 54.1, (C[1] - D[1]) / 54.1)     # along the SE face, D -> C
N_ = (E_[1], -E_[0])                                    # out of the SE face (toward the field)
F2 = 4.4                         # F02 floor (red stripe at 4.5-4.7) [seen sv_nw]
Z_NW, SLOPE = 8.5, 1.9 / 33.5    # roof rises 8.5 -> 10.4 m from the NW to the SE edge [lidar]
PAR = 0.4                        # parapet above the roof plane; NW wall top 8.9 [lidar, seen]
DECK = 7.3                       # end blocks: deck 7.3, rail to 8.1 [lidar]
GREY = (0.84, 0.83, 0.81)        # light grey metal panels [seen]
RED = (0.72, 0.11, 0.13)         # red stripes, coping, frames [seen]
CREAM = (0.97, 0.95, 0.90)


def P(u, o, z=None):
    """SE-face frame (u along D -> C, o out toward the field) -> model xy (or xyz)."""
    x, y = D[0] + E_[0] * u + N_[0] * o, D[1] + E_[1] * u + N_[1] * o
    return (x, y) if z is None else (x, y, z)


def zroof(p):
    o = (p[0] - D[0]) * N_[0] + (p[1] - D[1]) * N_[1]
    return Z_NW + (o + 33.5) * SLOPE


def ztop(p):
    return zroof(p) + PAR


def ccw(pts):
    a = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
    return pts if a > 0 else pts[::-1]


def slope_quad(K, tag, mat, w, u0, u1, zb, zt_of, dz=0.0):
    """Wall patch from flat zb up to the sloping top zt_of(u) - dz."""
    K.face(tag, mat, [w.p(u0, 0, zb), w.p(u1, 0, zb), w.p(u1, 0, zt_of(u1) - dz), w.p(u0, 0, zt_of(u0) - dz)],
           (*w.n, 0))


def stripe(K, w, z0, z1, u0=0.05, u1=None, d=0.05):
    with K.tinted(RED):
        ak.band(K, w, z0, z1, d, "cf_metal_white", u0, w.L - 0.05 if u1 is None else u1)


def red_frames(K, w, ops, d=0.12):
    """Red mullions every ~2.4 m in each wide opening, standing on the recessed glass (hi)."""
    with K.tinted(RED):
        for a, b, za, zb in ops:
            k = max(1, round((b - a) / 2.4))
            for i in range(1, k):
                uc = a + i * (b - a) / k
                w.box(K, "hi", "cf_metal_white", uc - 0.04, uc + 0.04, za, zb, -d, -d + 0.07)


def box_walls(K, w, ops, zt_of, top0, ents=()):
    """Grey panel wall with recessed openings to top0, sloping infill, red band under a light cap lip.
    `ents`: ak.entrance specs (u=(a, b), top, kwargs): their holes stay empty and the wall closes over them."""
    cuts = [0.0] + [u for e in ents for u in e["u"]] + [w.L]
    with K.tinted(GREY):
        for lo, hi in zip(cuts[::2], cuts[1::2]):
            seg = [o for o in ops if lo - 1e-6 <= o[0] and o[1] <= hi + 1e-6]
            ak.punched(K, w, 0, top0, "cf_metal_white", seg, "cf_glass_dark", depth=0.12, u0=lo, u1=hi)
        for e in ents:
            w.quad(K, "lo", "cf_metal_white", *e["u"], e["top"], top0)
        slope_quad(K, "lo", "cf_metal_white", w, 0, w.L, top0, zt_of, dz=0.35)
    for e in ents:
        a, b = e["u"]
        ak.entrance(K, w, a, b, z=0.0, glass=e.get("glass", "cf_glass_dark"), frame=("cf_metal_white", RED),
                    wall=("cf_metal_white", GREY), stone=("cf_precast_cream", (0.8, 0.8, 0.78)),
                    **{k: v for k, v in e.items() if k not in ("u", "glass")})
    for z0, z1, rgb in ((0.35, 0.12, RED), (0.12, 0.0, (0.92, 0.92, 0.91))):   # red band, light cap lip
        with K.tinted(rgb):
            K.face("lo", "cf_metal_white", [w.p(0, 0, zt_of(0) - z0), w.p(w.L, 0, zt_of(w.L) - z0),
                                            w.p(w.L, 0, zt_of(w.L) - z1), w.p(0, 0, zt_of(0) - z1)], (*w.n, 0))
    red_frames(K, w, [o for o in ops if o[1] - o[0] > 3])


def ellipse(cu, co, a, b, t0, t1, n=7):
    return [(cu + a * math.sin(math.radians(t)), co + b * math.cos(math.radians(t)))
            for t in (t0 + (t1 - t0) * i / n for i in range(n + 1))]


def end_block(K, uo):
    """Rounded stair/deck block (cream concrete) at one end of the strip [seen sv_se, ref1]."""
    ring = ccw([P(u, o) for u, o in uo])
    with K.tinted(CREAM):
        ak.prism(K, ring, 0, DECK + 0.8, "cf_precast_cream")
        ak.parapet(K, ring, DECK, 0.8, "cf_precast_cream", "cf_precast_cream", "cf_pavement", t=0.25)
    for w in ak.walls(ring):                  # vertical slot windows on the curved field-side faces
        if 1.0 < w.L < 3.0 and w.n[0] * N_[0] + w.n[1] * N_[1] > 0.3:
            w.box(K, "hi", "cf_glass_dark", w.L / 2 - 0.3, w.L / 2 + 0.3, 1.0, DECK - 0.8, 0.0, 0.03)


def build():
    K = ak.Kit()
    K.tint["cf_roof_white"] = (0.62, 0.68, 0.72)          # pale blue-grey membrane [seen ref1]
    box = [B_, A, D, C]                                   # CCW: NW face, SW face, SE (hidden), NE face
    nw, sw, _, ne = ak.walls(box)

    # NW (parking) face [seen sv_nw Jun 2024]: plinth, ground ribbon glazing with red frames,
    # red stripe at F02, centre bay between pilasters with a third stripe and a plain sign panel
    L = nw.L
    b0, b1 = 23.2, 29.4                                   # centre bay
    rib = [(0.9, b0 - 0.4, 0.6, 2.7), (b0 + 0.4, b1 - 0.4, 0.6, 2.7), (b1 + 0.4, L - 4.0, 0.6, 2.7),
           ]
    nw_e = dict(u=(L - 3.3, L - 0.7), top=2.7, doors=2, head=2.3, recess=1.0)   # W-corner door pair, deep dark recess, no canopy/steps [seen sv_w Jun 2024; leaf frame colour dark, inferred]
    box_walls(K, nw, rib, lambda u: Z_NW + PAR, 8.55, [nw_e])
    with K.tinted(GREY):
        ak.piers(K, nw, [b0, b1], 0.7, 0, 8.45, 0.25, "cf_metal_white")
        ak.band(K, nw, 0, 0.6, 0.06, "cf_metal_white", 0.05, L - 3.6)                  # plinth
    stripe(K, nw, 4.5, 4.7)
    n = 12                                              # curved red stripe over the centre bay [seen sv_nw Jun 2024]
    with K.tinted(RED):
        for i in range(n):
            ua, ub = b0 + 0.35 + (b1 - b0 - 0.7) * i / n, b0 + 0.35 + (b1 - b0 - 0.7) * (i + 1) / n
            za, zb = (6.3 + 0.35 * math.sin(math.pi * t) for t in (i / n, (i + 1) / n))
            K.face("md", "cf_metal_white", [nw.p(ua, 0.05, za), nw.p(ub, 0.05, zb), nw.p(ub, 0.05, zb + 0.2),
                                            nw.p(ua, 0.05, za + 0.2)], (*nw.n, 0))
    stripe(K, nw, 2.7, 2.85)
    with K.tinted((0.95, 0.95, 0.94)):
        nw.box(K, "md", "cf_metal_white", 25.4, 27.2, 4.9, 6.9, 0, 0.08)               # sign panel, no text
    with K.tinted(RED):                                    # red louvre panel near the W corner [seen sv_w]
        nw.box(K, "md", "cf_metal_white", L - 3.8, L - 1.2, 5.2, 7.6, 0, 0.04)
        for i in range(8):
            z = 5.35 + i * 0.29
            nw.box(K, "hi", "cf_metal_white", L - 3.7, L - 1.3, z, z + 0.06, 0.04, 0.12)

    # SW face [seen sv_w Jun 2024]: four tall windows, two upper windows;
    # its SE half is buried in the stadium berm (modelled down to z 0)
    sw_ops = [*[(5.0 + i * 2.2, 6.0 + i * 2.2, 0.6, 2.8) for i in range(4)],
              (19.0, 19.8, 5.4, 7.4), (20.6, 21.4, 5.4, 7.4)]
    box_walls(K, sw, sw_ops, lambda u: ztop(sw.p(u, 0, 0)), 8.55)   # no door on the SW face [seen sv_w]
    stripe(K, sw, 4.5, 4.7, 0.05, 22.0)
    with K.tinted((0.95, 0.95, 0.94)):
        sw.box(K, "md", "cf_metal_white", 6.4, 8.0, 5.1, 7.1, 0, 0.08)                 # sign panel

    # NE face [seen sv_ne Jun 2023]: two upper windows, two ground windows and a grille near the N end
    # two red-framed ground windows ~1 x 1.2 m, sill 0.8 [seen sv_ne Jun 2023]; no doors on this face
    ne_ops = [(19.6, 20.6, 5.6, 7.6), (21.3, 22.3, 5.6, 7.6), (27.2, 28.2, 0.8, 2.0), (29.4, 30.4, 0.8, 2.0)]
    box_walls(K, ne, ne_ops, lambda u: ztop(ne.p(u, 0, 0)), 8.55)
    stripe(K, ne, 4.5, 4.7)
    with K.tinted((0.45, 0.46, 0.47)):
        ne.box(K, "md", "cf_metal_white", 20.3, 22.3, 0.3, 1.6, 0, 0.05)              # grille

    # SE face of the box above the end-block parapets (strip and end blocks cover it below)
    se, zt = ak.Wall(D, C), ztop(D)
    with K.tinted(GREY):
        se.quad(K, "lo", "cf_metal_white", 0, se.L, DECK + 0.8, zt - 0.35)
    with K.tinted(RED):
        se.quad(K, "lo", "cf_metal_white", 0, se.L, zt - 0.35, zt)

    # sloping roof inside a 0.3 m parapet with a red cap [lidar slope, seen ref1]
    inner = mk.offset_ring(box, -0.3)
    K.face("lo", "cf_roof_white", [(x, y, zroof((x, y))) for x, y in inner], (0, 0, 1))
    for a, b, ia, ib in zip(box, box[1:] + box[:1], inner, inner[1:] + inner[:1]):
        with K.tinted(GREY):
            K.face("lo", "cf_metal_white", [(*ib, zroof(ib)), (*ia, zroof(ia)), (*ia, ztop(ia)), (*ib, ztop(ib))])
        with K.tinted(RED):
            K.face("lo", "cf_metal_white", [(*a, ztop(a)), (*b, ztop(b)), (*ib, ztop(ib)), (*ia, ztop(ia))], (0, 0, 1))

    # rooftop mechanical box with exhaust fans [seen ref1; height lidar]
    mech = ccw([P(u, o) for u, o in ((12.2, -30.6), (42.5, -30.6), (42.5, -22.9), (12.2, -22.9))])
    ak.prism(K, mech, 8.6, 10.6, "cf_rooftop_mech", "cf_metal_white")             # white top [seen ref1]
    for u in (15.0, 17.2, 37.6, 39.8):
        ak.prism(K, ccw([P(u + du, o) for du, o in ((0, -29.8), (1.6, -29.8), (1.6, -28.2), (0, -28.2))]),
                 10.6, 11.3, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")

    # SE strip, u 6.6-47.3, o 0-8.1 [OSM, lidar]: F01 at field level, F02 hall glazed behind a
    # balcony, white curved canopy (sign band) from the roof edge to a 12.3 m crest [seen sv_se Oct 2022]
    u0, u1 = 6.6, 47.3
    f1 = ak.Wall(P(u0, 8.1), P(u1, 8.1))
    with K.tinted(GREY):
        ak.punched(K, f1, 0, F2, "cf_metal_white", [(0.8, f1.L - 0.8, 0.4, 3.2)], "cf_glass_dark",
                   depth=0.2, mullion=2.0, frame="cf_mullion_silver")
        ak.band(K, f1, 3.6, F2 + 0.05, 0.08, "cf_metal_white", 0, f1.L)              # balcony edge
    K.poly("lo", "cf_pavement", ccw([P(u0, 6.0), P(u1, 6.0), P(u1, 8.1), P(u0, 8.1)]), F2)
    gl = ak.Wall(P(u0, 6.0), P(u1, 6.0))
    ak.curtain(K, gl, F2, 10.0, "cf_glass_dark", "cf_mullion_silver", mullion=2.5, transoms=[F2 + 2.8])
    ak.railing(K, [P(u0 + 0.1, 8.0), P(u1 - 0.1, 8.0)], F2, "cf_mullion_silver", h=1.07, post=2.0)
    with K.tinted(GREY):                                  # hall end walls above the end-block parapets
        for u, s in ((u0, -1), (u1, 1)):
            K.face("lo", "cf_metal_white", [P(u, 0, DECK + 0.8), P(u, 6.0, DECK + 0.8), P(u, 6.0, 10.0),
                                            P(u, 0, 10.0)], (E_[0] * s, E_[1] * s, 0))

    cu0, cu1 = 5.5, 50.5                                  # canopy ends [lidar, ref1]
    prof = [(0, zt), (1.5, 11.45), (3.0, 11.95), (4.5, 12.22), (6.0, 12.3), (7.2, 12.12),
            (8.1, 11.65), (8.6, 10.9), (8.7, 10.0)]
    for (oa, za), (ob, zb) in zip(prof, prof[1:]):
        nz, no = ob - oa, -(zb - za)                       # outward normal in (o, z)
        K.face("lo", "cf_metal_white", [P(cu0, oa, za), P(cu1, oa, za), P(cu1, ob, zb), P(cu0, ob, zb)],
               (N_[0] * no, N_[1] * no, nz))
    K.face("lo", "cf_metal_white", [P(cu0, 0, 10.0), P(cu1, 0, 10.0), P(cu1, 8.7, 10.0), P(cu0, 8.7, 10.0)],
           (0, 0, -1))                                    # soffit
    for u, s in ((cu0, -1), (cu1, 1)):
        K.face("lo", "cf_metal_white", [P(u, 0, 10.0)] + [P(u, o, z) for o, z in prof], (E_[0] * s, E_[1] * s, 0))
    with K.tinted(RED):                                   # thin red edge along the canopy foot
        ak.Wall(P(cu0, 8.7), P(cu1, 8.7)).box(K, "hi", "cf_metal_white", 0, cu1 - cu0, 9.95, 10.1, 0.0, 0.05)

    # rounded end blocks (stairs + upper decks) [OSM wedges, plan stairs, lidar 7.3-8.1]
    end_block(K, [(0, 0), (u0, 0)] + ellipse(0, 8.1, u0, 8.1, 90, 0))
    end_block(K, [(u1, 0), (54.1, 0)] + ellipse(54.1, 8.1, -6.8, 8.4, 0, 90))
    return K


# ------------------------------------------------------------------ cameras ----
_ne, _c = (0.904, 0.43), (-8.6, 18.0)
_mech = [P(12.2, -30.6), P(42.5, -30.6), P(42.5, -22.9), P(12.2, -22.9)]
_W = [(*B_, Z_NW + PAR), (*C, ztop(C)), (*D, ztop(D)), (*A, Z_NW + PAR)] + [(*p, 10.6) for p in _mech]
# ref1 pixels (597x768, NE face at top): box corners N, E, S, W, then the mech box corners
_PX = [(68, 183), (345, 183), (345, 620), (70, 620), (92, 525), (92, 278), (156, 278), (156, 525)]
CAMERAS = {
    "ref1_roof_soloviev": (mk.fit_camera(_W, _PX, (597, 768),
                           guess=((_c[0] - 30 * _ne[0], _c[1] - 30 * _ne[1], 200.0), (*_c, 0.0), 99.0)), (597, 768)),
}


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    """Eye-level camera `out` m in front of wall w, looking at u."""
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


_nw, _sw, _, _ne = ak.walls([B_, A, D, C])
CAMERAS |= {
    "ent_NW": eye(_nw, _nw.L - 2.0, 9.0, -3.0),
}
VIEWS = {                                                # Street View screenshots, 1280x800 [view only]
    "sv_nw": ak.sv_cam(-23.2, 49.1, 2.6, 150, 2, 75, (1280, 800)),
    "sv_w": ak.sv_cam(-63.3, 30.9, 2.6, 122, 2, 75, (1280, 800)),
    "sv_ne": ak.sv_cam(39.3, 51.3, 2.6, 227, 2, 75, (1280, 800)),
    "sv_se_sphere": ak.sv_cam(46.0, -96.8, 2.0, 337.6, 0, 35, (1280, 800)),
    "vo_top": (((-8.0, 12.0, 700.0), (-8.0, 12.01, 0.0), 300.0), (600, 600)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Olympic Volunteer Centre", storeys=2,
                  notes="Sloping roof and canopy heights from NRCan HRDEM LiDAR; facades from Street View 2023-24")


if __name__ == "__main__":
    main()
