"""OVC exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Olympic Volunteer Centre (1988), north end of McMahon Stadium. OSM way/4987383, no OSM entrance node.
Pale grey metal box, red stripes that step up with the berm, ground floor set back under F02 on the NW side,
and on the field (SE) side a tall black glass wall under an open patio with a white vaulted canopy between two
round concrete stair blocks. Sources and dates per part: refpack/REFS.md.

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
from lettering import Pen, letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                         # committable reference photos in refs/
TRIM, DARK, PALE = "cf_trim_white", "cf_glass_dark", "cf_glass_clear"
GREY = (0.80, 0.81, 0.79)   # smooth pale grey metal siding: its fine ribs do not show from 25 m [seen sv_nw, sv_w]
CONC, PAVE, ROOF, RUBBLE = "cf_stucco", "cf_pavement", "cf_roof_white", "cf_aggregate"
LO_MERGE = {CONC: TRIM, PAVE: TRIM, ROOF: TRIM, RUBBLE: TRIM}

# -------------------------------------------------------------------- BUILD ----
B_, A, D, C = (8.46, 44.67), (-39.9, 21.83), (-25.9, -8.85), (22.95, 14.44)   # N, W, S, E corners [OSM]
LU = 54.1                                               # length of the SE face, D -> C
E_ = ((C[0] - D[0]) / LU, (C[1] - D[1]) / LU)           # along the SE face
N_ = (E_[1], -E_[0])                                    # out of it (toward the field)
Z_NW, SLOPE = 7.8, 2.45 / 33.5   # roof membrane rises 7.8 -> 10.25 m from the NW to the SE edge [lidar]
T_NW, T_SLOPE = 8.4, 2.2 / 33.5  # top of the red coping, 8.4 -> 10.6 [lidar, seen sv_nw]
F1T = 2.5                        # soffit of F02 / head of the ground-floor glass [seen sv_nw, sv_w]
Z1, Z2, Z3, Z4 = 4.2, 4.7, 5.25, 7.4   # red stripe: NW level, between the F02 windows, after them, on the berm [seen]
DECK = 7.3                       # patio and round terraces, level with the berm top [lidar]
G_NW = -31.75                    # ground-floor wall plane under the NW overhang [plan F01, seen]
RED, BLACK = (0.72, 0.11, 0.13), (0.10, 0.10, 0.11)     # [seen]
SILVER, STONE = (0.92, 0.93, 0.94), (0.95, 0.96, 0.98)
MEMBRANE = (0.70, 0.76, 0.80)    # pale blue-grey [seen ref1]


def P(u, o, z=None):
    """SE-face frame (u along D -> C, o out toward the field) -> model xy (or xyz)."""
    x, y = D[0] + E_[0] * u + N_[0] * o, D[1] + E_[1] * u + N_[1] * o
    return (x, y) if z is None else (x, y, z)


def out_of(p):
    return (p[0] - D[0]) * N_[0] + (p[1] - D[1]) * N_[1]


def zroof(p):
    return Z_NW + (out_of(p) + 33.5) * SLOPE


def ztop(p):
    return T_NW + (out_of(p) + 33.5) * T_SLOPE


def ccw(pts):
    a = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
    return pts if a > 0 else pts[::-1]


def tq(K, tag, rgb, w, u0, u1, z0, z1, o=0.0, facing=1):
    with K.tinted(rgb):
        w.quad(K, tag, TRIM, u0, u1, z0, z1, o, facing)


def gface(K, pts, facing=None):
    with K.tinted(GREY):
        K.face("lo", TRIM, pts, facing)


def tb(K, tag, rgb, w, *box, **kw):
    with K.tinted(rgb):
        w.box(K, tag, TRIM, *box, **kw)


def stripe(K, w, u0, u1, z):
    tb(K, "lo" if z > F1T else "md", RED, w, u0, u1, z, z + 0.22, 0, 0.05)


def upright(K, w, u, z0, z1):
    tb(K, "md", RED, w, u - 0.07, u + 0.07, z0, z1, 0, 0.06)


def upper_wall(K, w, zb):
    """Siding from zb up to the sloping coping, with the 0.38 m red band at its top."""
    za, zz = ztop(w.p(0, 0, 0)), ztop(w.p(w.L, 0, 0))
    gface(K, [w.p(0, 0, zb), w.p(w.L, 0, zb), w.p(w.L, 0, zz - 0.38), w.p(0, 0, za - 0.38)], (*w.n, 0))
    with K.tinted(RED):
        K.face("lo", TRIM, [w.p(0, 0, za - 0.38), w.p(w.L, 0, zz - 0.38), w.p(w.L, 0, zz), w.p(0, 0, za)], (*w.n, 0))


def side_wall(K, w, ops, z1):
    """SW / NE wall: windows below z1, sloping siding above it, red window frames."""
    with K.tinted(GREY):
        ak.punched(K, w, 0, z1, TRIM, ops, DARK, depth=0.14)
    upper_wall(K, w, z1)
    for a, b, za, zb in ops:
        for q in ((a - 0.02, b + 0.02, za - 0.02, za + 0.07), (a - 0.02, b + 0.02, zb - 0.07, zb + 0.02),
                  (a - 0.02, a + 0.06, za + 0.07, zb - 0.07), (b - 0.06, b + 0.02, za + 0.07, zb - 0.07)):
            tb(K, "md", RED, w, *q, -0.13, 0.03)


def plaque(K, w, u0, u1, z0, z1, o=0.0):
    tb(K, "md", (0.95, 0.94, 0.90), w, u0, u1, z0, z1, o, o + 0.14)                  # sign panel


def emblem(K, w, u0, u1, z0, z1):
    """Calgary 1988 snowflake over the five Olympic rings on a sign panel [seen Street View sv_nw, sv_w, Jun 2024].
    The small caption under the rings is unreadable and left out."""
    W, H = u1 - u0, z1 - z0

    def line(pts, hw, rgb, o):
        with K.tinted(rgb):
            for (au, az), (bu, bz) in zip(pts, pts[1:]):
                d = math.hypot(bu - au, bz - az)
                nu, nz = -(bz - az) / d * hw, (bu - au) / d * hw
                K.face("md", TRIM, [w.p(u, o, z) for u, z in
                                    ((au - nu, az - nz), (bu - nu, bz - nz), (bu + nu, bz + nz), (au + nu, az + nz))], (*w.n, 0))
    cu, cz, r = u0 + W / 2, z0 + 0.7 * H, 0.37 * W

    def at(a, ro, side=0.0):                                    # angle a from straight up, ro out, side across
        return cu + ro * math.sin(a) + side * math.cos(a), cz + ro * math.cos(a) - side * math.sin(a)
    for i in range(5):
        a, b = math.tau * i / 5, math.tau * (i + 1) / 5
        for s in (1, -1):                                       # one side of a narrow arm, and the barb by its tip
            line([at(a, r * (0.24 + 0.76 * t / 8), s * r * 0.18 * math.sin(math.pi * t / 8)) for t in range(9)],
                 0.028, RED, 0.145)
            line([at(a, r * 0.93, s * r * 0.06), at(a, r * 0.8, s * r * 0.25), at(a, r * 0.7, s * r * 0.17)],
                 0.024, RED, 0.146)
        line([at(a, r * 0.52, r * 0.17), at(b, r * 0.52, -r * 0.17)], 0.028, RED, 0.147)    # joins it to the next arm
        line([at(a, r * 0.24), at(b, r * 0.24)], 0.028, RED, 0.147)                         # middle star
    line([(cu, z0 + 0.47 * H), (cu, z0 + 0.39 * H)], 0.04, RED, 0.145)
    for i, (fu, fz, rgb) in enumerate(((0.255, 0.255, (0.05, 0.25, 0.6)), (0.385, 0.185, (0.95, 0.65, 0.05)),
                                       (0.5, 0.255, BLACK), (0.615, 0.185, (0.05, 0.45, 0.2)),
                                       (0.745, 0.255, RED))):
        ring = [(u0 + fu * W + 0.115 * W * math.cos(math.tau * j / 20), z0 + fz * H + 0.115 * W * math.sin(math.tau * j / 20))
                for j in range(21)]
        line(ring, 0.022, rgb, 0.143 + 0.001 * i)


def nw_face(K):
    """Parking face [seen sv_nw, sv_w Jun 2024; plan F01/F02]: F02 bends in ~1.1 m toward a bowed centre bay and
    overhangs the ground floor, which runs straight behind it between fins."""
    ends = (30.8, -32.45), (24.0, -32.45)
    bay = [(30.2 - 5.6 * i / 8, -32.4 - 0.75 * math.sin(math.pi * i / 8)) for i in range(9)]
    wl, wr = ak.Wall(B_, P(*ends[0])), ak.Wall(P(*ends[1]), A)
    for w in (wl, wr):
        upper_wall(K, w, F1T)
    stripe(K, wl, 0.05, wl.L - 0.02, Z1)
    stripe(K, wr, 0.02, wr.L - 4.65, Z1)
    stripe(K, wr, wr.L - 0.75, wr.L + 0.04, Z1)
    for a, b in zip(bay, bay[1:]):
        w = ak.Wall(P(*a), P(*b))
        upper_wall(K, w, F1T)
        for z in (Z1, 6.05):
            tq(K, "lo", RED, w, 0, w.L, z, z + 0.22, 0.05)
            for zz, up in ((z, -1), (z + 0.22, 1)):
                with K.tinted(RED):
                    K.face("hi", TRIM, [w.p(0, 0, zz), w.p(w.L, 0, zz), w.p(w.L, 0.05, zz), w.p(0, 0.05, zz)], (0, 0, up))
    sign = ak.Wall(P(30.2, -33.12), P(24.6, -33.12))
    plaque(K, sign, 2.0, 3.9, 3.0, 5.5)
    emblem(K, sign, 2.0, 3.9, 3.0, 5.5)
    letters(Pen(K, TRIM), "CENTRE DES BÉNÉVOLES OLYMPIQUES", wr.p(2.2, 0.04, 3.55), 0.21, right=wr.t, tint=RED,
            max_w=3.5)                                        # [seen sv_nw Jun 2024]

    g = ak.Wall(P(LU, G_NW), P(0, G_NW))                 # ground-floor plane, u from the N corner
    fins = [(4.2, 4.8), (11.7, 12.2), (23.3, 23.9), (29.5, 30.1), (49.3, 49.8)]
    line = [(0.03, out_of(B_)), (23.3, ends[0][1]), (30.1, ends[1][1]), (53.53, out_of(A))]   # o of F02 at u

    def front(u):
        for (ua, oa), (ub, ob) in zip(line, line[1:]):
            if u <= ub:
                return G_NW - (oa + (ob - oa) * (u - ua) / (ub - ua))
    for a, b in fins[:2] + fins[4:]:
        tb(K, "md", GREY, g, a, b, 0, F1T, 0, min(front(a), front(b)) - 0.02)
    for a, b in fins[2:4]:                                # bay pilasters, full height, 0.2 m proud of F02
        tb(K, "lo", GREY, g, a, b, 0, ztop(P(LU - a, -32.45)) - 0.37, 0, 0.9)
        tb(K, "lo", RED, g, a, b, ztop(P(LU - a, -32.45)) - 0.37, ztop(P(LU - a, -32.45)) + 0.01, 0, 0.92)
    tb(K, "md", GREY, g, 0.04, 0.6, 0, F1T, 0, front(0.6) - 0.02)                  # N corner pier [seen]
    soffit = [P(LU, G_NW), B_, P(*ends[0]), *[P(*q) for q in bay], P(*ends[1]), A, P(0.57, G_NW)]
    K.poly("lo", CONC, ccw(soffit), F1T, up=False)
    # glazing: near-black ribbon, thin dark mullions, red foot line on a rubble plinth
    for a, b in ((4.8, 11.7), (12.2, 23.3), (30.1, 49.3)):
        with K.tinted((0.92, 0.9, 0.88)):
            g.quad(K, "lo", RUBBLE, a, b, 0, 0.45, 0.02)
        g.quad(K, "lo", DARK, a, b, 0.45, F1T, 0)
        tb(K, "md", RED, g, a, b, 0.45, 0.54, 0, 0.09)
        n = round((b - a) / 1.42)
        for i in range(1, n):
            u = a + (b - a) * i / n
            tb(K, "hi", BLACK, g, u - 0.025, u + 0.025, 0.54, F1T - 0.01, 0, 0.05)
    tq(K, "lo", GREY, g, 0.6, 1.4, 0, F1T, 0)                                     # N end: dark loading opening [seen]
    g.quad(K, "lo", DARK, 1.4, 3.9, 0, F1T, 0)
    tq(K, "lo", GREY, g, 3.9, 4.2, 0, F1T, 0)
    w = ak.Wall(P(LU - 23.9, -32.3), P(LU - 29.5, -32.3))                             # bay window, red frame all round
    tq(K, "lo", GREY, w, 0, w.L, 0, 0.45, 0)
    w.quad(K, "lo", DARK, 0, w.L, 0.45, F1T, 0)
    for q in ((0, w.L, 0.45, 0.55), (0, w.L, F1T - 0.08, F1T - 0.005), (0, 0.08, 0.55, F1T - 0.08), (w.L - 0.08, w.L, 0.55, F1T - 0.08)):
        tb(K, "md", RED, w, *q, 0, 0.08)
    for u in (1.5, 2.8, 4.1):
        tb(K, "hi", BLACK, w, u - 0.025, u + 0.025, 0.55, F1T - 0.08, 0, 0.05)
    # W-corner entrance: dark double door under the cut-away corner, no canopy, no steps
    ak.entrance(K, g, 49.8, 53.0, z=0.0, doors=2, at=51.5, head=2.3, top=F1T, recess=0.0, glass=DARK,
                frame=(TRIM, BLACK), wall=(TRIM, GREY), stone=PAVE)
    tq(K, "lo", GREY, g, 53.0, 53.5, 0, F1T, 0)
    # red louvre on F02 over the entrance, two dividers
    L = wr.L
    tb(K, "lo", (0.5, 0.08, 0.09), wr, L - 4.6, L - 0.8, 3.7, 6.5, 0, 0.03)
    for u in (L - 4.6, L - 3.2, L - 2.05, L - 0.9):
        tb(K, "md", RED, wr, u, u + 0.1, 3.7, 6.5, 0.03, 0.14)
    for i in range(14):
        tb(K, "hi", RED, wr, L - 4.5, L - 0.9, 3.72 + i * 0.2, 3.80 + i * 0.2, 0.03, 0.11)


def sw_face(K):
    """[seen sv_w Jun 2024]. Lower corner cut away at the entrance; SE half behind the berm."""
    w = ak.Wall(A, D)
    lower = [(2.45, 3.65), (4.4, 5.6), (6.25, 7.45), (8.2, 9.4)]
    c = ak.Wall(w.p(1.0, 0, 0)[:2], D)
    side_wall(K, c, [(a - 1, b - 1, 0.55, 2.45) for a, b in lower], F1T)
    zt = ztop(A)
    gface(K, [w.p(0, 0, F1T), w.p(1.0, 0, F1T), w.p(1.0, 0, ztop(w.p(1, 0, 0)) - 0.38), w.p(0, 0, zt - 0.38)], (*w.n, 0))
    with K.tinted(RED):
        K.face("lo", TRIM, [w.p(0, 0, zt - 0.38), w.p(1.0, 0, ztop(w.p(1, 0, 0)) - 0.38), w.p(1.0, 0, ztop(w.p(1, 0, 0))), w.p(0, 0, zt)], (*w.n, 0))
    gface(K, [w.p(1.0, 0, 0), w.p(1.0, -0.3, 0), w.p(1.0, -0.3, F1T), w.p(1.0, 0, F1T)], (-w.t[0], -w.t[1], 0))
    tq(K, "lo", GREY, w, 1.0, 2.0, 0, F1T, -0.3, facing=-1)                       # back of the corner pillar
    upper_windows(K, w, [(12.6, 13.8), (14.4, 15.5)], 3.8, 5.7)
    for a, b in zip([1.0] + [q[1] for q in lower], [q[0] for q in lower]):
        stripe(K, w, a + (0.02 if a > 1 else 0), b - 0.02, 0.95)
    for a, b, z in ((-0.04, 12.55, Z1), (13.85, 14.35, Z2), (15.55, 19.2, Z3), (19.3, w.L - 0.05, Z4)):
        stripe(K, w, a, b, z)
    upright(K, w, 19.25, 4.0, 8.0)
    plaque(K, w, 3.4, 5.3, 5.05, 7.4)
    emblem(K, w, 3.4, 5.3, 5.05, 7.4)


def upper_windows(K, w, us, z0, z1):
    """F02 windows set on the siding: dark glass in a red frame."""
    for a, b in us:
        w.quad(K, "lo", DARK, a, b, z0, z1, 0.02)
        for q in ((a - 0.05, b + 0.05, z0 - 0.05, z0 + 0.04), (a - 0.05, b + 0.05, z1 - 0.04, z1 + 0.05),
                  (a - 0.05, a + 0.04, z0 + 0.04, z1 - 0.04), (b - 0.04, b + 0.05, z0 + 0.04, z1 - 0.04)):
            tb(K, "md", RED, w, *q, 0, 0.09)


def ne_face(K):
    """[seen sv_ne Jun 2023], SE half behind the berm."""
    w = ak.Wall(C, B_)
    side_wall(K, w, [(28.1, 29.5, 0.55, 2.45), (30.1, 31.5, 0.55, 2.45)], F1T)
    upper_windows(K, w, [(20.65, 21.8), (22.25, 23.4)], 3.85, 5.8)
    for a, b, z in ((25.2, 28.07, 0.95), (29.53, 30.07, 0.95), (31.53, w.L, 0.95), (23.46, w.L - 0.05, Z1),
                    (21.86, 22.19, Z2), (12.5, 20.59, Z3), (0.05, 12.3, Z4)):
        stripe(K, w, a, b, z)
    upright(K, w, 12.4, 4.7, 7.8)
    w.quad(K, "md", PALE, 21.4, 23.4, 1.35, 2.4, 0.02)                                # small 3 x 2 pane window
    for q in ((21.35, 23.45, 1.3, 1.38), (21.35, 23.45, 1.84, 1.9), (21.35, 23.45, 2.37, 2.45)):
        tb(K, "hi", BLACK, w, *q, 0, 0.07)
    for u in (21.35, 22.03, 22.7, 23.37):
        tb(K, "hi", BLACK, w, u, u + 0.08, 1.38, 2.37, 0, 0.06)
    plaque(K, w, 28.9, 30.7, 4.9, 7.1)


def roof(K):
    ring = [B_, P(30.8, -32.45), *[P(30.2 - 5.6 * i / 8, -32.4 - 0.75 * math.sin(math.pi * i / 8)) for i in range(9)],
            P(24.0, -32.45), A, D, C]
    inner = mk.offset_ring(ring, -0.3)
    with K.tinted(MEMBRANE):
        K.face("lo", ROOF, [(x, y, zroof((x, y))) for x, y in inner], (0, 0, 1))
    for a, b, ia, ib in zip(ring, ring[1:] + ring[:1], inner, inner[1:] + inner[:1]):
        gface(K, [(*ib, zroof(ib)), (*ia, zroof(ia)), (*ia, ztop(ia)), (*ib, ztop(ib))])
        with K.tinted(RED):
            K.face("lo", TRIM, [(*a, ztop(a)), (*b, ztop(b)), (*ib, ztop(ib)), (*ia, ztop(ia))], (0, 0, 1))

    # open plant trough: NW screen, sloped SE screen, low ends; units on the roof between them [seen ref1 2024; lidar]
    u0, u1, r = 12.0, 42.2, lambda o: Z_NW + (o + 33.5) * SLOPE
    ak.prism(K, ccw([P(u0, -30.3), P(u1, -30.3), P(u1, -29.9), P(u0, -29.9)]), 7.9, 10.1, TRIM, TRIM)
    K.face("lo", TRIM, [P(u0, -22.6, r(-22.6)), P(u1, -22.6, r(-22.6)), P(u1, -24.7, 11.3), P(u0, -24.7, 11.3)], (*N_, 1))
    K.face("lo", TRIM, [P(u0, -24.9, 8.3), P(u1, -24.9, 8.3), P(u1, -24.7, 11.3), P(u0, -24.7, 11.3)], (-N_[0], -N_[1], 0))
    for u, s in ((u0, -1), (u1, 1)):
        K.face("lo", TRIM, [P(u, -24.9, 8.3), P(u, -22.6, r(-22.6)), P(u, -24.7, 11.3)], (E_[0] * s, E_[1] * s, 0))
        ak.prism(K, ccw([P(u, -29.9), P(u - s * 0.15, -29.9), P(u - s * 0.15, -24.9), P(u, -24.9)]), 8.0, 9.6, TRIM, TRIM, tag="md")

    def unit(ua, ub, oa, ob, zt, fans, tag="md"):
        with K.tinted((0.72, 0.73, 0.74)):
            ak.prism(K, ccw([P(ua, oa), P(ub, oa), P(ub, ob), P(ua, ob)]), r(oa) - 0.05, zt, TRIM, TRIM, tag=tag)
        with K.tinted(BLACK):
            for u, o in fans:
                K.poly("hi", TRIM, ak.circle(P(u, o), 0.42, 8), zt + 0.02)
    for u in (37.4, 14.5):
        unit(u, u + 2.4, -29.7, -27.5, 9.7, [(u + 1.2, -29.1), (u + 0.6, -28.1), (u + 1.8, -28.1)])
        unit(u - 0.4, u + 1.7, -26.8, -25.3, 9.8, [(u + 0.1, -26.0), (u + 1.2, -26.0)])
    unit(25.4, 30.0, -28.4, -26.8, 9.6, [])                                             # air handler
    for u, o in ((49.7, -27.6), (51.4, -13.8), (51.4, -4.9), (8.4, -28.8), (2.6, -13.8), (2.5, -6.4)):   # vents
        unit(u - 0.4, u + 0.4, o - 0.4, o + 0.4, r(o) + 0.7, [], "hi")

    def run(ua, oa, ub, ob, rgb, h=0.25):
        with K.tinted(rgb):
            ak.rod(K, "hi", TRIM, P(ua, oa, r(oa) + h), P(ub, ob, r(ob) + h), 0.1)
    for u, v, w, o in ((39.1, 37.0, 52.8, -14.0), (15.2, 16.2, 2.8, -15.6)):          # black pipe runs
        for q in ((u, -22.7, u, o - 0.7 if u > 30 else o - 0.7), (v, -22.7, v, o), (u, o - 0.7, w, o - 0.7), (v, o, w, o)):
            run(*q, BLACK)
    for q in ((26.9, -17.8, 30.0, -17.8), (26.9, -15.4, 30.0, -15.4), (26.9, -17.8, 26.9, -15.4), (30.0, -17.8, 30.0, -15.4)):
        run(*q, (1, 1, 1), 0.5)                                                       # guard rail round the hatch


class Draped:
    """letters() pen that lays its faces on the canopy: x = u, height = way up the vault from its front foot."""

    def __init__(self, K, prof, rgb):
        self.K, self.rgb = K, rgb
        self.at = [(0.0, *prof[0])]                              # (way up, o, z) at each fold
        for (oa, za), (ob, zb) in zip(prof, prof[1:]):
            self.at.append((self.at[-1][0] + math.hypot(ob - oa, zb - za), ob, zb))

    def uv_flat(self, *_):
        return None

    def face(self, q, *_, **__):
        for (s0, o0, z0), (s1, o1, z1) in zip(self.at, self.at[1:]):
            part = [(x, z) for x, _, z in q]
            for keep, cut in ((1, s0), (-1, s1)):                # the piece of the face between two folds
                new = []
                for (xa, za), (xb, zb) in zip(part, part[1:] + part[:1]):
                    if keep * (za - cut) >= 0:
                        new.append((xa, za))
                    if (za - cut) * (zb - cut) < 0:
                        new.append((xa + (xb - xa) * (cut - za) / (zb - za), cut))
                part = new
            if len(part) < 3:
                continue
            no, nz = (z1 - z0) / (s1 - s0), (o0 - o1) / (s1 - s0)
            on = lambda x, h: P(x, o0 + (o1 - o0) * (h - s0) / (s1 - s0) + 0.03 * no, z0 + (z1 - z0) * (h - s0) / (s1 - s0) + 0.03 * nz)
            with self.K.tinted(self.rgb):
                self.K.face("md", TRIM, [on(*p) for p in part], (N_[0] * no, N_[1] * no, nz))


# team logo, traced from the drone photos: arcs and marks in units of its radius [seen ref1 2024, ref2 May 2024]
TEAM_LOGO = [((-1.1, 0.2), (-1.0, -0.15), (-0.86, -0.5), (-0.48, -0.82), (-0.11, -0.95), (-0.07, -0.8), (-0.48, -0.48), (-0.88, -0.24)),
             ((-0.48, 0.8), (-0.18, 0.8), (0.18, 0.85), (0.18, 0.98), (-0.3, 0.93)),
             ((0.74, 0.22), (0.76, -0.15), (0.85, -0.26), (0.92, 0.0), (0.81, 0.37)),
             ((0.44, -0.6), (0.56, -0.7), (0.69, -0.6), (0.56, -0.48)),
             ((-0.15, -0.18), (0.02, -0.31), (0.15, -0.18))]


def canopy_sign(K, prof):
    """"TELUS Patio" between two team logos on the canopy front [seen ref1 2024, ref2 May 2024, sv_se_sphere Oct 2022;
    places measured on ref1, +-0.3 m]."""
    foot = 0.85
    for text, u0, u1, rgb, wt, sp in (("TELUS", 12.6, 28.9, (0.33, 0.24, 0.47), 0.03, 1.75),
                                      ("Patio", 32.3, 42.1, (0.38, 0.38, 0.42), -0.012, 1.4)):
        letters(Draped(K, prof, rgb), text, ((u0 + u1) / 2, 0, foot), 3.0, max_w=u1 - u0, weight=wt, spacing=sp)
    for u in (9.1, 45.9):
        for m in TEAM_LOGO:
            Draped(K, prof, RED).face([(u + 1.4 * x, 0, foot + 1.5 + 1.5 * z) for x, z in m])


def canopy_and_patio(K):
    """Field side [seen sv_se_sphere Oct 2022, commons aerial May 2024]: open patio at 7.3 m, box wall behind it."""
    se, zt = ak.Wall(D, C), ztop(D)
    tq(K, "lo", GREY, se, 0, se.L, DECK, zt - 0.38)
    tq(K, "lo", RED, se, 0, se.L, zt - 0.38, zt, 0)
    u0, u1 = 5.1, 49.2
    prof = [(0.0, zt - 0.1), (1.2, 11.2), (2.2, 11.6), (3.2, 11.98), (4.2, 12.22), (5.2, 12.3), (6.2, 12.15), (7.0, 11.75),
            (7.6, 11.0), (7.9, 10.0)]
    for (oa, za), (ob, zb) in zip(prof, prof[1:]):
        K.face("lo", TRIM, [P(u0, oa, za), P(u1, oa, za), P(u1, ob, zb), P(u0, ob, zb)],
               (N_[0] * (za - zb), N_[1] * (za - zb), ob - oa))
    canopy_sign(K, prof[::-1])
    with K.tinted((0.55, 0.55, 0.56)):
        K.face("lo", TRIM, [P(u0, 0, 10.0), P(u1, 0, 10.0), P(u1, 7.9, 10.0), P(u0, 7.9, 10.0)], (0, 0, -1))
    f = ak.Wall(P(0, 7.4), P(LU, 7.4))
    tb(K, "md", (0.33, 0.33, 0.34), f, u0, u1, 9.65, 9.98, 0, 0.3, back=True)                  # dark eaves beam
    for i in range(8):                                                                # posts every 5.95 m
        u = 6.0 + 5.95 * i
        tb(K, "md", (0.5, 0.5, 0.5), f, u - 0.08, u + 0.08, DECK, 9.65, 0.07, 0.23, back=True)
    for u, s in ((u0, -1), (u1, 1)):
        K.face("lo", TRIM, [P(u, 0, 10.0)] + [P(u, o, z) for o, z in prof], (E_[0] * s, E_[1] * s, 0))
        with K.tinted(RED):                                                          # red edge line of the end arch
            for (oa, za), (ob, zb) in zip(prof[1:], prof[2:]):
                K.face("hi", TRIM, [P(u + s * 0.02, oa, za), P(u + s * 0.02, ob, zb), P(u + s * 0.02, ob - 0.12, zb - 0.12), P(u + s * 0.02, oa - 0.08, za - 0.14)],
                       (E_[0] * s, E_[1] * s, 0))

    # tall black glass wall, set back under the patio; middle part 1.2 m deeper [plan F01, seen]
    ub = LU - 6.2
    parts = [(6.6, 12.7, 6.1), (12.7, 42.3, 4.9), (42.3, ub, 6.1)]
    for a, b, o in parts:
        w = ak.Wall(P(a, o), P(b, o))
        w.quad(K, "lo", CONC, 0, w.L, 0, 0.6, 0.03)
        w.quad(K, "lo", DARK, 0, w.L, 0.6, 6.1, 0)
        for z in (0.6, 2.15, 3.7):
            tb(K, "lo", RED, w, 0, w.L, z, z + 0.08, 0, 0.05)
        for i in range(1, round(w.L / 3.0)):
            u = w.L * i / round(w.L / 3.0)
            tb(K, "hi", BLACK, w, u - 0.03, u + 0.03, 0.68, 6.1, 0, 0.04)
        with K.tinted((0.95, 0.93, 0.9)):                                             # rubble bank at its foot
            K.face("lo_only", RUBBLE, [P(a, o, 0.55), P(b, o, 0.55), P(b, 10.2, 0.16), P(a, 10.2, 0.16)], (0, 0, 1))
            n = round(b - a)                                                          # uneven stones: a 1 m grid of tilted facets
            z = lambda i, j: 0.55 - 0.09 * j + (0.24 * abs(math.sin(12.99 * i + 78.2 * j + a)) if 0 < i < n and 0 < j < 4 else 0)
            pt = lambda i, j: P(a + (b - a) * i / n, o + (10.2 - o) * j / 4, z(i, j))
            for i in range(n):
                for j in range(4):
                    for t in ((pt(i, j), pt(i + 1, j), pt(i + 1, j + 1)), (pt(i, j), pt(i + 1, j + 1), pt(i, j + 1))):
                        K.face("md", RUBBLE, t, (0, 0, 1))
    for u, s in ((12.7, 1), (42.3, -1)):
        K.face("lo", DARK, [P(u, 4.9, 0.6), P(u, 6.1, 0.6), P(u, 6.1, 6.1), P(u, 4.9, 6.1)], (E_[0] * s, E_[1] * s, 0))
    ak.Wall(P(6.6, 10.2), P(ub, 10.2)).box(K, "lo", CONC, 0, ub - 6.6, 0, 0.25, 0, 0.2, back=True)
    # patio slab: pale concrete band 1.2 m deep, silver rail
    e = ak.Wall(P(0, 9.0), P(LU, 9.0))
    with K.tinted(STONE):
        e.quad(K, "lo", CONC, 6.6, ub, 6.1, DECK, 0)
        K.face("lo", CONC, [P(6.6, 4.9, 6.1), P(ub, 4.9, 6.1), P(ub, 9.0, 6.1), P(6.6, 9.0, 6.1)], (0, 0, -1))
    for text, a, b in (("OLYMPIC VOLUNTEER CENTRE", 17.5, 25.4), ("CENTRE DES BÉNÉVOLES OLYMPIQUES", 28.6, 38.7)):    # [seen ref2]
        letters(Pen(K, TRIM), text, e.p((a + b) / 2, 0.04, 6.5), 0.45, right=e.t, tint=RED, max_w=b - a)
    rail(K, [P(6.4, 8.9), P(ub + 0.2, 8.9)], 3.0)


def rail(K, pts, post, panel=None):
    """Silver guard rail 1.1 m high: top and bottom rail, posts, optional pale green glass panels."""
    for a, b in zip(pts, pts[1:]):
        w = ak.Wall(a, b)
        n = max(1, round(w.L / post))
        for z0, z1, t in ((DECK + 1.02, DECK + 1.1, 0.05), (DECK + 0.1, DECK + 0.16, 0.03)):
            tb(K, "md", SILVER, w, 0, w.L, z0, z1, -t - 0.01, t + 0.01, back=True)
        for i in range(n + 1):
            u = min(max(w.L * i / n, 0.03), w.L - 0.03)
            tb(K, "md", SILVER, w, u - 0.03, u + 0.03, DECK, DECK + 1.02, -0.035, 0.035, back=True)
        if panel:
            tb(K, "md", panel, w, 0.05, w.L - 0.05, DECK + 0.2, DECK + 0.98, -0.01, 0.01, back=True)


def end_block(K, side):
    """Round stair block with a terrace on top, and the straight window wall that runs on into the berm with the
    stair behind it [seen sv_se_sphere Oct 2022, ref1 and commons aerial 2024; plan F01, F02]. side 0 = S end, 1 = E end."""
    a, b, oc = (6.6, 6.2)[side], 7.2, 9.0
    q = (lambda u, o: P(LU - u, o)) if side else P
    xyz = lambda u, o, z: (*q(u, o), z)
    # curve from the balcony (u = a, o = oc) to the straight wall (u = 0, o = 16.2), cut at window and pier edges
    fine = [(a * math.cos(t), oc + b * math.sin(t)) for t in (math.pi / 2 * i / 200 for i in range(201))]
    acc = [0.0]
    for p0, p1 in zip(fine, fine[1:]):
        acc.append(acc[-1] + math.dist(p0, p1))
    cuts, n = [0.0, 0.75], 5
    pitch = (acc[-1] - 0.9) / n
    for i in range(n):
        cuts += [0.75 + pitch * (i + 1) - 0.5, 0.75 + pitch * (i + 1)]
    cuts[-1] = acc[-1]
    pts = [fine[min(range(201), key=lambda i: abs(acc[i] - c))] for c in cuts]
    sills = (1.3, 1.9, 2.5, 3.0, 3.4)
    with K.tinted(STONE):
        for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
            w = ak.Wall(q(*p0), q(*p1)) if side else ak.Wall(q(*p1), q(*p0))
            if i % 2:                                    # odd facets are windows, even ones piers
                ak.punched(K, w, 0, DECK, CONC, [(0, w.L, sills[i // 2], 6.0)], PALE, depth=0.2)
            else:
                w.quad(K, "lo", CONC, 0, w.L, 0, DECK, 0)
        ring = [(0, 0), (a, 0), (a, oc), *pts[1:], (0, 0)]
        for p0, p1 in ((ring[1], ring[2]), ((0, 16.2), (0, 0))):
            w = ak.Wall(q(*p0), q(*p1)) if side else ak.Wall(q(*p1), q(*p0))
            w.quad(K, "lo", CONC, 0, w.L, 0, DECK, 0)
    K.poly("lo", PAVE, ccw([q(*p) for p in [(0, 0), (a, 0), (a, oc), *pts[1:]]]), DECK)
    rail(K, [q(u * 0.98, oc + (o - oc) * 0.985) for u, o in pts[0:1] + pts[1::2]], 1.2, (0.62, 0.80, 0.72))

    # straight wall into the berm: five windows whose sills climb with the grass
    foot = [(0, 0), (-4, 0), (-6, 0.7), (-10.4, 3.8)]      # follows the drawn ground, 0.4 m under it
    zf = lambda u: next(za + (zb - za) * (u - ua) / (ub - ua) for (ua, za), (ub, zb) in zip(foot, foot[1:]) if u >= ub - 1e-9)
    wall_o = lambda u: 16.2 + 0.04 * u
    nrm = lambda s: (N_[0] * s, N_[1] * s, 0)
    us = [0.0]
    wins = []
    for i in range(5):
        wins.append((us[-1] - 0.35, us[-1] - 1.85, (3.6, 4.0, 4.45, 4.95, 5.35)[i]))
        us += [wins[-1][0], wins[-1][1]]
    us += [-10.4]

    def panel(tag, mat, ua, ub, za, zb, d=0.0, n=1):       # za, zb: height or function of u
        f = lambda z, u: z(u) if callable(z) else z
        K.face(tag, mat, [xyz(u, wall_o(u) - d, z) for u, z in ((ua, f(za, ua)), (ub, f(za, ub)), (ub, f(zb, ub)), (ua, f(zb, ua)))], nrm(n))
    knots = sorted({*us, -4, -6}, reverse=True)
    with K.tinted(STONE):
        for ua, ub in zip(knots, knots[1:]):
            win = next((w for w in wins if w[0] >= ua and w[1] <= ub), None)
            if win:
                panel("lo", CONC, ua, ub, zf, win[2])
                panel("lo", CONC, ua, ub, 6.0, DECK)
                panel("lo", PALE, ua, ub, win[2], 6.0, 0.2)
                K.face("md", CONC, [xyz(ua, wall_o(ua), win[2]), xyz(ub, wall_o(ub), win[2]), xyz(ub, wall_o(ub) - 0.2, win[2]), xyz(ua, wall_o(ua) - 0.2, win[2])], (0, 0, 1))
                K.face("md", CONC, [xyz(ua, wall_o(ua), 6.0), xyz(ub, wall_o(ub), 6.0), xyz(ub, wall_o(ub) - 0.2, 6.0), xyz(ua, wall_o(ua) - 0.2, 6.0)], (0, 0, -1))
            else:
                panel("lo", CONC, ua, ub, zf, DECK)
        for ua, ub, z in wins:
            for u, s in ((ua, -1), (ub, 1)):
                s *= -1 if side else 1
                K.face("md", CONC, [xyz(u, wall_o(u), z), xyz(u, wall_o(u) - 0.2, z), xyz(u, wall_o(u) - 0.2, 6.0), xyz(u, wall_o(u), 6.0)], (E_[0] * s, E_[1] * s, 0))
        # wall top, inner face, end, and the planter wall on the concourse side
        end = -10.4
        K.face("lo", CONC, [xyz(0, 16.2, DECK), xyz(end, wall_o(end), DECK), xyz(end, wall_o(end) - 0.5, DECK), xyz(0, 15.7, DECK)], (0, 0, 1))
        K.face("lo", CONC, [xyz(0, 15.7, 4.2), xyz(end, wall_o(end) - 0.5, 4.2), xyz(end, wall_o(end) - 0.5, DECK), xyz(0, 15.7, DECK)], nrm(-1))
        s = 1 if side else -1
        K.face("lo", CONC, [xyz(end, wall_o(end), 3.8), xyz(end, wall_o(end) - 0.5, 3.8), xyz(end, wall_o(end) - 0.5, DECK), xyz(end, wall_o(end), DECK)], (E_[0] * s, E_[1] * s, 0))
        lo = [(0, 7.0), (-4, 8.6), (-6, 9.4), (-9.2, 10.7), (-9.2, 13.3)]                  # planter wall, then its end
        for (ua, oa), (ub, ob) in zip(lo, lo[1:]):
            m = (-(ob - oa), ub - ua) if ub != ua else (-1, 0)                        # out of the planter, in (u, o)
            m = (m[0] * (-1 if side else 1), m[1])
            K.face("lo", CONC, [xyz(ua, oa, zf(ua)), xyz(ub, ob, zf(ub)), xyz(ub, ob, DECK), xyz(ua, oa, DECK)],
                   (E_[0] * m[0] + N_[0] * m[1], E_[1] * m[0] + N_[1] * m[1], 0))
        K.face("lo", CONC, [xyz(0, 7.0, DECK), xyz(-9.2, 10.7, DECK), xyz(-9.0, 11.1, DECK), xyz(0, 7.45, DECK)], (0, 0, 1))
        K.face("lo", CONC, [xyz(-9.2, 10.7, DECK), xyz(-9.2, 13.2, DECK), xyz(-8.9, 13.2, DECK), xyz(-8.9, 11.1, DECK)], (0, 0, 1))
        K.face("lo", CONC, [xyz(0, 13.0, 6.9), xyz(-9.2, 13.0, 6.9), xyz(-9.2, 13.3, 6.9), xyz(0, 13.3, 6.9)], (0, 0, 1))     # stair cheek wall
        K.face("lo", CONC, [xyz(0, 13.3, 4.2), xyz(-9.2, 13.3, 4.2), xyz(-9.2, 13.3, 6.9), xyz(0, 13.3, 6.9)], nrm(1))
    K.face("lo", RUBBLE, [xyz(0, 7.45, 6.6), xyz(-9.0, 11.1, 6.8), xyz(-9.0, 13.0, 6.8), xyz(0, 13.0, 6.0)], (0, 0, 1))
    n, o0, o1 = 12, 13.3, 15.62                            # stair down from the berm top (6.4) to F02 (4.4)
    flat = lambda tag, ua, ub, z: K.face(tag, PAVE, [xyz(ua, o0, z), xyz(ub, o0, z), xyz(ub, o1 - 0.2, z), xyz(ua, o1, z)], (0, 0, 1))
    K.face("lo_only", PAVE, [xyz(-1.5, o0, 4.4), xyz(-9.2, o0, 6.4), xyz(-9.2, o1 - 0.2, 6.4), xyz(-1.5, o1, 4.4)], (0, 0, 1))
    flat("lo", 0, -1.5, 4.4)
    for i in range(n):
        ua, ub, z = -1.5 - i * 0.64, -1.5 - (i + 1) * 0.64, 4.4 + (i + 1) * 2.0 / n
        flat("md", ua, ub, z)
        K.face("md", PAVE, [xyz(ua, o0, z - 2.0 / n), xyz(ua, o1, z - 2.0 / n), xyz(ua, o1, z), xyz(ua, o0, z)], (E_[0] * (-1 if side else 1), E_[1] * (-1 if side else 1), 0))
    s = 1 if side else -1
    with K.tinted(STONE):
        K.face("lo", CONC, [xyz(-9.2, 13.3, zf(-9.2)), xyz(-9.2, o1, zf(-9.2)), xyz(-9.2, o1, 6.4), xyz(-9.2, 13.3, 6.4)], (E_[0] * s, E_[1] * s, 0))
    # dark door from the stair into the block, under the terrace
    K.face("md", DARK, [xyz(-0.02, 13.7, 4.42), xyz(-0.02, 15.2, 4.42), xyz(-0.02, 15.2, 6.7), xyz(-0.02, 13.7, 6.7)], (E_[0] * s, E_[1] * s, 0))


def build():
    K = ak.Kit()
    nw_face(K)
    sw_face(K)
    ne_face(K)
    roof(K)
    canopy_and_patio(K)
    K.poly("lo", PAVE, ccw([P(6.6, 0), P(LU - 6.2, 0), P(LU - 6.2, 9.0), P(6.6, 9.0)]), DECK)
    end_block(K, 0)
    end_block(K, 1)
    return K


# ------------------------------------------------------------------ cameras ----
_ne, _c = (0.904, 0.43), (-8.6, 18.0)
_W = [(*B_, T_NW), (*C, 10.6), (*D, 10.6), (*A, T_NW), P(12.0, -30.1, 10.1), P(42.2, -30.1, 10.1),
      P(LU, 16.2, 1.0), P(0, 16.2, 1.0)]
# ref1 pixels (597x768, NE face at top): box corners N, E, S, W, trough corners, outer foot of the round blocks
_PX = [(68, 183), (345, 183), (345, 620), (70, 620), (92, 525), (92, 278), (494, 186), (494, 616)]
# field-side aerial (720x400): roof corners W, S, E, N, canopy front corners, patio edge ends, block, foot of the block walls
_W2 = [(*A, T_NW), (*D, 10.6), (*C, 10.6), (*B_, T_NW), P(5.1, 7.9, 10), P(49.2, 7.9, 10), P(47.9, 9, 7.3),
       P(54.1, 16.2, 7.3), P(6.6, 9, 7.3), P(6.6, 9.2, 0.3), P(47.9, 9.2, 0.3)]
_PX2 = [(171, 29), (63, 85), (600, 160), (641, 119), (90, 122), (529, 176), (499, 216), (551, 245), (94, 148), (96, 216), (493, 277)]
CAMERAS = {
    "ref1_roof_soloviev": (mk.fit_camera(_W, _PX, (597, 768),
                           guess=((40, -60, 200), (30, -30, 0), 60)), (597, 768)),
    "ref2_field_side_soloviev": (mk.fit_camera(_W2, _PX2, (720, 400), guess=((60, -330, 110), (-3, 5, 5), 300)), (720, 400)),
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
    # photo sphere on the field, fitted: canopy end foot and crest, patio rail end, wall corner, foot of the block
    "sv_se_sphere": (mk.fit_camera([P(49.2, 7.9, 10), P(49.2, 5.2, 12.3), P(47.9, 9, 8.4), P(LU, 16.2, 7.3), P(47.9, 9.2, 0.3)],
                                   [(1049, 286.5), (1040, 267), (1036, 312), (1138, 324.7), (1038, 404)], (1280, 800),
                                   guess=((46, -96.8, 2), (22, -10, 3), 35)), (1280, 800)),
    "close_sw": (((-50.0, 27.0, 1.7), (-37.5, 17.5, 3.0), 26.0), (1024, 640)),
    "close_field": ((P(22.0, 30.0, 9.0), P(3.0, 9.0, 4.0), 28.0), (1024, 640)),
    "vo_canopy": ((P(27.0, 75.0, 26.0), P(27.0, 6.0, 9.5), 48.0), (1400, 600)),
    "close_block": ((P(75.0, 30.0, 16.0), P(56.0, 10.0, 6.0), 32.0), (1024, 640)),
    "vo_top": (((-8.0, 12.0, 700.0), (-8.0, 12.01, 0.0), 300.0), (600, 600)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Olympic Volunteer Centre", storeys=2,
                  notes="Sloping roof and canopy heights from NRCan HRDEM LiDAR; facades from Street View 2023-24, field side from photos of 2022 and 2024")


if __name__ == "__main__":
    main()
