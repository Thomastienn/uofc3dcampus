"""URC exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
University Research Centre, ex Esso / Imperial Oil Research Centre (CANA, 1990). Notes: refpack/REFS.md.
Looks as in Street View of 2026-07 (refs/view_only/SHOTS.md) and the City aerial of 2026-09: white panel walls, N office
storeys that step out towards the ground, gabled red portals, the university crest and name on the N and E walls, red window heads on the lab sides, white-gridded atrium roofs.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/URC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: URC.blend, URC.glb (hi), URC_md.glb, URC_lo.glb, meta.json, renders/.
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402
from lettering import letters  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 0                         # committable reference photos in refs/
CREAM, GLASS, DARK, MULL, ROOF, METAL, MECH = ("cf_trim_white", "cf_glass_clear", "cf_ribbed_dark", "cf_mullion_silver",
                                                "cf_roof_white", "cf_metal_white", "cf_rooftop_mech")
WHITE = (0.96, 0.96, 0.95)       # trim_white x WHITE: the near-white precast panels [seen sv_*, 2026-07]
TAN = (0.73, 0.71, 0.64)         # white membrane x TAN: roof #A8A18B on the 2026-09 aerial
TEAL = (0.72, 0.87, 0.90)        # clear glass x TEAL [seen sv_NE_h233]
SKY = (0.72, 0.70, 0.74)         # glass on the atrium roofs, darker [seen aerial]
RED = (0.85, 0.13, 0.12)         # metal_white x RED: portals, window heads, rails, fascia [seen]
BLUE = (0.10, 0.36, 0.78)        # yard doors [seen sv_SW_h45]
PV = (0.16, 0.27, 0.52)          # solar panels [seen aerial]
RIBS = "cf_ribbed_silver"        # yard shed cladding [seen sv_S_h345]
LO_MERGE = {METAL: CREAM, RIBS: CREAM, MECH: ROOF, DARK: GLASS, MULL: GLASS}   # lo tier: white (red by tint), glass, gravel

# -------------------------------------------------------------------- BUILD ----
# Footprint: OSM way/23647430 (refpack/plans/outlines.json). z = 0 is the N entrance floor, about 0.3 m above
# the LiDAR ground datum (NRCan HRDEM 2020, lidar_heights.py). Heights are LiDAR 0.5 m profiles minus 0.3;
# plan positions of roof parts are the City aerial of 2026-09 (T/audit/aerial/URC.jpg) minus its lean
# (0.23 m east per metre of height, none N-S). Facades: Street View 2026-07, refs/view_only/SHOTS.md.
R1Z, R2Z, R3Z = 21.1, 17.3, 15.6     # roof surfaces: N offices, lab wings, core
EAVE = 19.8                          # top of the vertical N wall [measured on sv_NE_h233, sv_NW_h146]; a white slope 3 m deep rises to R1Z
END_TOP = 18.3                       # W and E end walls
NE_CUT, NE_TOP = 16.6, 18.5          # E end wall: top at its N corner and S of y 30.7 [sv_NE_h233; lidar]
YARD = 5.7                           # S annex roof and solar terrace
VESTIBULE_TOP = 10.7                 # [lidar] (12, 48) DSM 11.0
XW, XWI, XEI, XE = -51.7, -48.0, 65.8, 68.22      # W end wall, W/E inner lines of the end strips, E end wall
# N office segments: x0, x1, wall y, ribbon x0, x1 (the ribbon storeys step out 5 m to the ground)
N_SEG = [(XWI, -20.96, 51.0, -47.4, -23.8), (-20.96, 20.64, 45.83, -19.7, 3.8),
         (20.64, 44.54, 38.9, 21.6, 41.6), (44.54, XEI, 33.43, 46.0, 65.4)]
# spandrel foot, sill, head per storey: measured on sv_NE_h233 and sv_NW_h172 (storeys 2-4); storey 1 is behind trees [inferred]
N_ROWS = [(0.0, 0.6, 2.3), (2.3, 4.4, 6.2), (6.2, 8.3, 10.1), (10.1, 12.1, 13.9)]
STEP = 1.35                          # each storey steps back by STEP [sv_NE_h233; aerial: 5 bars over 5.5 m; lidar: 2.8 m per m]
S_BANDS = [(0.9, 2.5), (6.6, 8.2), (12.3, 13.9)]     # S, E, W ribbons, each with a red head strip [measured on sv_E, sv_SW_h26, sv_SW3]
CORE_BANDS = [(7.0, 8.6), (11.5, 13.1)]              # core S side, no red [seen sv_SW_h45, sv_S]
CAGES = [(-33.3, -22.5, 13.2, 21.4, 22.0), (18.9, 29.5, 3.2, 11.4, 22.0), (43.0, 53.7, -4.8, 3.6, 22.0)]   # open fan cages
W_WALL = ak.Wall((-51.51, 51.0), (-51.96, -4.44))    # main block W end wall (OSM ring)
E_WALL = ak.Wall((XE, -12.35), (XE, 33.43))

CAMERAS = {
    "ent_N": (((0.5, 62.0, 1.7), (11.7, 49.5, 2.2), 24.0), (1024, 640)),
}
SV = (1280, 800)
VIEWS = {
    "chk_NE": (((130.0, 110.0, 75.0), (5.0, 5.0, 8.0), 35.0), (768, 576)),
    "chk_corner": (((86.0, 55.0, 26.0), (66.0, 30.0, 16.0), 35.0), (1024, 640)),
    "chk_entN": (((-6.0, 72.0, 9.0), (12.0, 46.0, 11.5), 28.0), (1024, 640)),
    "chk_NW": (((-110.0, 120.0, 60.0), (-10.0, 10.0, 8.0), 35.0), (768, 576)),
    "chk_S": (((-20.0, -120.0, 60.0), (5.0, -5.0, 6.0), 35.0), (1024, 640)),
    "chk_roof": (((20.0, -40.0, 70.0), (-5.0, 18.0, 14.0), 35.0), (1024, 640)),
    # view-only CANA photo of 1990, fit from the old build: 12 points, rms 12.5 px
    "vo_cana": (((-72.77, 139.68, 1.56), (-47.12, 97.12, 7.07), 42.81), (1084, 450)),
    "vo_top": (((6.0, 8.0, 900.0), (6.0, 8.01, 0.0), 216.0), (900, 760)),   # roof check against the aerial
    # Street View, 2026-07 (refs/view_only/SHOTS.md): z = LiDAR ground at the pano + 2.2
    "sv_NE": ak.sv_cam(127.1, 78.1, 0.8, 240, 4, 40, SV),
    "sv_NE_h233": ak.sv_cam(127.1, 78.1, 0.8, 233, 6, 18, SV),
    "sv_NW_h146": ak.sv_cam(-43.4, 148.4, 4.0, 146, 4, 16, SV),
    "sv_NW_h172": ak.sv_cam(-43.4, 148.4, 4.0, 172, 3, 20, SV),
    "sv_S": ak.sv_cam(-6.9, -85.0, 1.3, 0, 4, 30, SV),
    "sv_SW_h45": ak.sv_cam(-67.8, -85.3, 1.8, 45, 5, 18, SV),
    "sv_SW2": ak.sv_cam(-98.0, -85.2, 2.0, 45, 4, 35, SV),
    "sv_E": ak.sv_cam(126.6, 6.9, 0.2, 265, 5, 40, SV),
}


def extrude(K, x0, x1, prof, mats, west=None, east=None, end=CREAM):
    """Block with the N-S section `prof` [(y, z), ...] (N foot to S foot) run from x0 to x1. mats: one per section
    side (None skips it). west / east: base z of the end walls (None: no end wall)."""
    for (ya, za), (yb, zb), m in zip(prof, prof[1:], mats):
        if m:
            K.face("lo", m, [(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], (0, za - zb, ya - yb + 1e-6))
    for x, base, s in ((x0, west, -1), (x1, east, 1)):
        if base is not None:
            pts = [(prof[0][0], base)] + [(y, max(z, base)) for y, z in prof] + [(prof[-1][0], base)]
            K.face("lo", end, [(x, *p) for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]], (s, 0, 0))


def rail(K, pts, z):
    """Thin red roof-edge rail [seen sv_S, sv_SW]."""
    with K.tinted(RED):
        ak.railing(K, pts, z, METAL, h=0.9, post=3.0)


def offices(K):
    """Four N office segments: battered ribbon storeys, a louvre row, a white eave slope, and the sloped atrium roofs."""
    # x0, x1, wall y (None: hidden N side), S edge of the flat roof, atrium foot (y, z), base there, west / east end bases
    for x0, x1, yn, ys, yf, zf, base, we, ea in [
            (XWI, -24.2, 51.0, 36.2, 30.4, R2Z, R2Z, 15.5, None), (-24.2, -20.96, 51.0, 31.1, 25.3, 17.9, R3Z, R2Z, 0.0),
            (-20.96, 17.2, 45.83, 31.1, 25.3, 17.9, R3Z, None, None), (17.2, 20.64, 45.83, 24.3, 18.6, 17.6, R3Z, R3Z, 0.0),
            (20.64, 44.54, 38.9, 24.3, 18.6, 17.6, R2Z, None, 0.0), (44.54, XEI, 33.43, 18.9, 13.1, 17.6, R2Z, R2Z, 15.5)]:
        extrude(K, x0, x1, [(yn, 0.0), (yn, EAVE), (yn - 3.0, R1Z), (ys, R1Z), (yf, zf), (yf, base)],
                [None, METAL, ROOF, METAL, CREAM if zf > base else None], we, ea)
    # glass on the white atrium slopes [seen aerial 2026-09]: x0, x1, slope top (y), slope foot (y, z)
    for x0, x1, ys, yf, zf in [(-46.0, -25.6, 36.2, 30.4, R2Z), (-22.4, 16.6, 31.1, 25.3, 17.9),
                               (21.4, 42.0, 24.3, 18.6, 17.6), (45.2, 65.2, 18.9, 13.1, 17.6)]:
        def P(x, t, up=0.0):
            return (x, ys + (yf - ys) * t, R1Z + (zf - R1Z) * t + up)
        t0, t1 = 0.13, 0.87
        with K.tinted(SKY):
            K.face("lo", GLASS, [P(x0, t0, 0.05), P(x1, t0, 0.05), P(x1, t1, 0.05), P(x0, t1, 0.05)], (0, 0, 1))
        n = round((x1 - x0) / 1.25)
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            K.face("md", METAL, [P(x - 0.07, t0, 0.1), P(x + 0.07, t0, 0.1), P(x + 0.07, t1, 0.1), P(x - 0.07, t1, 0.1)], (0, 0, 1))
        for t in (t0, 0.5, t1):
            K.face("md", METAL, [P(x0, t - 0.012, 0.12), P(x1, t - 0.012, 0.12), P(x1, t + 0.012, 0.12), P(x0, t + 0.012, 0.12)], (0, 0, 1))
    for x0, x1, y, ra, rb in N_SEG:
        w = ak.Wall((x1, y), (x0, y))
        for a, b in ((0.0, x1 - rb), (x1 - ra, w.L)):
            if b > a and (a, y) != (0.0, 45.83):             # vestibule() draws the wall round the N entrance
                w.quad(K, "lo", CREAM, a, b, 0, EAVE)
        ribbon_block(K, w, x1 - rb, x1 - ra)
    w = ak.Wall((44.54, 38.9), (20.64, 38.9))
    slot(K, w, 0.9, 2.1, 0.0, 14.6)                          # [seen sv_NW_h146]


def slot(K, w, a, b, z0, z1):
    """Tall dark grille slot with a white frame [seen: N corners, S towers]."""
    w.quad(K, "lo", DARK, a, b, z0, z1, o=0.04)
    for u in (a - 0.12, b):
        w.box(K, "hi", CREAM, u, u + 0.12, z0, z1 + 0.12, 0.0, 0.16)
    for i in range(1, 5):
        w.box(K, "hi", MULL, a, b, z0 + (z1 - z0) * i / 5, z0 + (z1 - z0) * i / 5 + 0.08, 0.04, 0.1)


def louvre(K, w, u0, u1, z0, z1, n):
    """Louvre of n horizontal slats over a dark back; one mean grey in lo [seen sv_S_h10, sv_NE_h233]."""
    with K.tinted((0.6, 0.61, 0.62)):
        w.quad(K, "lo_only", CREAM, u0, u1, z0, z1, o=0.03)
    with K.tinted((0.3, 0.31, 0.32)):
        w.quad(K, "md", CREAM, u0, u1, z0, z1, o=0.03)
    d = (z1 - z0) / n
    with K.tinted((0.8, 0.82, 0.83)):
        for i in range(n):
            z = z0 + d * i
            K.face("md", CREAM, [w.p(u0, 0.12, z), w.p(u1, 0.12, z), w.p(u1, 0.05, z + d * 0.7), w.p(u0, 0.05, z + d * 0.7)], (*w.n, 0.5))


def ribbon_block(K, w, a, b):
    """Four ribbon storeys that step out towards the ground (white spandrel, upright glass, shelf); louvre row on top."""
    n = max(2, round((b - a) / 1.3))
    for i, (z0, sill, head) in enumerate(N_ROWS):
        o = 0.9 + STEP * (3 - i)
        w.quad(K, "lo", CREAM, a, b, z0, sill, o=o)
        w.quad(K, "lo", GLASS, a, b, sill, head, o=o - 0.12)
        K.face("md", CREAM, [w.p(a, o, sill), w.p(b, o, sill), w.p(b, o - 0.12, sill), w.p(a, o - 0.12, sill)], (0, 0, 1))
        w.box(K, "lo", CREAM, a, b, head, head + 0.14, o - 0.45, o, back=True)              # white edge of the shelf
        K.face("lo", DARK, [w.p(a, o - 0.4, head + 0.02), w.p(b, o - 0.4, head + 0.02), w.p(b, max(o - STEP, 0), head + 0.02),
                            w.p(a, max(o - STEP, 0), head + 0.02)], (0, 0, 1))
        for k in range(1, n):                                # mullions
            u = a + (b - a) * k / n
            w.box(K, "hi" if k % 3 else "md", MULL, u - 0.05, u + 0.05, sill, head, o - 0.12, o - 0.04)
        for u, s in ((a, -1), (b, 1)):                       # ends: white below, glass return at the corner
            f = (w.t[0] * s, w.t[1] * s, 0)
            for m, za, zb in ((CREAM, z0, sill), (GLASS, sill, head)):
                K.face("lo", m, [w.p(u, 0, za), w.p(u, o, za), w.p(u, o, zb), w.p(u, 0, zb)], f)
    foot = N_ROWS[-1][2]
    w.quad(K, "lo", CREAM, a, b, foot, EAVE)
    m = round((b - a) / 3.3)
    for k in range(m):                                       # louvre panels between white piers
        louvre(K, w, a + (b - a) * k / m + 0.25, a + (b - a) * (k + 1) / m - 0.25, 16.4, 19.1, 13)
        w.box(K, "md", CREAM, a + (b - a) * k / m - 0.2, a + (b - a) * k / m + 0.2, 16.4, 19.1, 0.0, 0.2)
    w.box(K, "md", CREAM, a - 0.2, b + 0.2, 19.1, 19.4, 0.0, 0.22)


def labs(K):
    """Flat lab roofs, raised plant blocks with chamfered edges, S towers and the S, W and E walls."""
    ww = [(W_WALL.p((51.0 - y) / 55.44, 0, 0)[0], y) for y in (30.4, -4.42)]
    K.poly("lo", ROOF, [ww[1], (-21.0, -4.0), (-21.0, 30.4), ww[0]], R2Z)
    K.poly("lo", ROOF, mk.rect(30.92, 5.54, 27.24, 26.12), R2Z)                              # x 17.3..44.54
    K.poly("lo", ROOF, mk.rect(56.38, 0.375, 23.68, 25.45), R2Z)                              # x 44.54..68.22
    K.poly("lo", ROOF, mk.rect(67.01, 16.0, 2.42, 5.8), R2Z)
    K.poly("lo", ROOF, [(-21.0, 1.0), (-5.5, 1.0), (-5.5, -9.2), (17.3, -9.2), (17.3, 25.3), (-21.0, 25.3)], R3Z)
    ak.Wall((17.3, 18.6), (17.3, 13.8)).quad(K, "lo", CREAM, 0, 4.8, R3Z, R2Z)
    ak.Wall((-21.0, 23.7), (-21.0, 25.4)).quad(K, "lo", CREAM, 0, 1.7, R3Z, R2Z)
    K.poly("lo", ROOF, mk.rect((XW + XWI) / 2, 31.0, XWI - XW, 1.2), R2Z)                    # up to the W portal cheek
    # NW corner unit behind the W wall
    K.face("lo", ROOF, [(XW + 0.1, 48.6, END_TOP), (XW + 0.1, 36.9, END_TOP), (XWI, 36.9, END_TOP), (XWI, 48.6, END_TOP)], (0, 0, 1))
    K.face("lo", METAL, [(XW + 0.2, 51.0, 16.2), (XWI, 51.0, 16.2), (XWI, 48.6, END_TOP), (XW + 0.2, 48.6, END_TOP)], (0, 1, 1))
    # E end strip: a white slope rises from the end wall to the N roof; the N corner is cut lower [seen sv_NE_h233, lidar]
    K.face("lo", CREAM, [(XE, 18.9, 0), (XE, 33.43, 0), (XE, 33.43, NE_CUT), (XE, 30.7, NE_TOP), (XE, 18.9, NE_TOP)], (1, 0, 0))
    K.face("lo", CREAM, [(XE, 18.9, NE_TOP), (XE, 30.7, NE_TOP), (XEI, 30.4, R1Z), (XEI, 18.9, R1Z)], (1, 0, 1))
    K.face("lo", CREAM, [(XE, 33.43, NE_CUT), (XEI, 30.4, R1Z), (XE, 30.7, NE_TOP)], (0, 1, 1))
    K.face("lo", CREAM, [(XE, 33.43, NE_CUT), (XEI, 33.43, NE_CUT), (XEI, 30.4, R1Z)], (0, 1, 1))
    K.face("lo", CREAM, [(XE, 18.9, R2Z), (XE, 18.9, NE_TOP), (XEI, 18.9, R1Z), (XEI, 18.9, R2Z)], (0, -1, 0))
    for x0, x1, y, top, a, b in ((XW + 0.2, XWI, 51.0, 16.2, 1.0, 2.9), (XEI, XE, 33.43, NE_CUT, 0.3, 1.7)):
        w = ak.Wall((x1, y), (x0, y))
        w.quad(K, "lo", CREAM, 0, w.L, 0, top)
        slot(K, w, a, b, 0.0, 15.8)
    # raised blocks: N and S edges sloped white [seen aerial, sv_S; lidar]
    for x0, x1, ya, yb, we, ea in [(XWI, -21.0, 23.8, 10.2, R2Z, R3Z), (17.9, 41.3, 13.8, 0.0, None, R2Z), (41.3, XEI, 6.3, -7.7, R2Z, R2Z)]:
        extrude(K, x0, x1, [(ya, R3Z), (ya, 19.4), (ya - 2.2, 22.0), (yb + 2.2, 22.0), (yb, 19.4), (yb, R2Z)],
                [CREAM, METAL, ROOF, METAL, CREAM], we, ea)
    for x0, x1, ya, yb, cut in [(-21.0, -15.6, 13.5, 1.0, 1.4), (11.5, 17.9, 14.0, -0.3, 1.8)]:    # two tall plant towers
        lo, hi = [mk.ring([(x0 + d, yb + d), (x1 - d, yb + d), (x1 - d, ya - d), (x0 + d, ya - d)]) for d in (0, cut)]
        ak.prism(K, lo, YARD if yb > 0 else R3Z, 23.6, CREAM)
        ak.loft(K, "lo", METAL, lo, 23.6, hi, 25.6)
        K.poly("lo", ROOF, hi, 25.6)
    for x in (-19.2, -17.4):                                 # exhaust drums [seen aerial]
        ak.cylinder(K, (x, 5.0), 0.7, 25.6, 27.4, MECH, MECH, n=8)
    # S towers, sloped at the S edge, with a grille slot [seen sv_S, sv_SW]
    for x0, x1, ya, yb, foot, base in [(-25.4, -21.0, 10.2, -4.3, 0.0, 0.0), (17.4, 21.5, 0.0, -9.2, 0.0, 6.0), (40.36, 45.2, -7.0, -14.19, 0.0, 0.0)]:
        extrude(K, x0, x1, [(ya, R2Z), (ya, 20.8), (yb + 2.2, 20.8), (yb, 18.4), (yb, 0.0)], [CREAM, ROOF, METAL, CREAM], 0.0, 0.0)
        w = ak.Wall((x0, yb), (x1, yb))
        slot(K, w, w.L / 2 - 0.8, w.L / 2 + 0.8, max(base, 0.5), 17.8)
    # walls: a -> b, base, top, ribbon runs, red heads
    for a, b, z0, top, uu, red in [
            ((-51.96, -4.44), (-25.4, -4.05), 0.0, 17.75, [(1.2, 25.6)], True),
            ((21.5, -7.53), (40.36, -7.53), 0.0, 17.75, [(0.8, 18.1)], True),
            ((45.2, -12.35), (XE, -12.35), 0.0, 17.75, [(0.8, 21.8)], True),
            ((-5.5, -9.2), (17.4, -9.2), YARD, 16.05, [(0.8, 22.1)], False),
            ((-15.6, 1.0), (-5.5, 1.0), YARD, 16.05, [(0.8, 9.3)], False),
            ((-5.5, 1.0), (-5.5, -9.2), YARD, 16.05, [(0.8, 9.4)], False),
            ((-51.51, 51.0), (-51.96, -4.44), 0.0, END_TOP, [(28.5, 38.5), (45.5, 54.4)], True),
            ((XE, -12.35), (XE, 18.9), 0.0, 18.0, [(0.8, 16.8)], True)]:
        wall(K, ak.Wall(a, b), z0, top, uu, red)
    rail(K, [(-50.9, -4.2), (-25.6, -3.8)], 17.75)
    rail(K, [(-5.3, -9.0), (17.2, -9.0)], 16.05)
    rail(K, [(21.7, -7.3), (40.2, -7.3)], 17.75)
    rail(K, [(45.4, -12.1), (67.9, -12.1)], 17.75)


def wall(K, w, z0, top, runs, red):
    """Precast wall with ribbon windows in `runs` and an optional red strip over each; thin parapet on top."""
    ops = [(a, b, s, h) for a, b in runs for s, h in (S_BANDS if red else CORE_BANDS)]
    lim = [0.0, w.L]
    if top == END_TOP:                                       # W end wall: the N corner is cut like the roof slope
        lim[0] = 2.4
        K.face("lo", CREAM, [w.p(0, 0, 0), w.p(2.4, 0, 0), w.p(2.4, 0, top), w.p(0, 0, 16.2)], (*w.n, 0))
    ak.punched(K, w, z0, top, CREAM, ops, GLASS, depth=0.15, mullion=1.5, frame=MULL, u0=lim[0], u1=lim[1], mtag="hi")
    if red:
        with K.tinted(RED):
            for a, b, _, h in ops:
                w.box(K, "lo", METAL, a - 0.1, b + 0.1, h, h + 0.35, 0.0, 0.1)
    w.quad(K, "lo", CREAM, lim[0], lim[1], top - 1.0, top, o=-0.3, facing=-1)
    K.face("lo", CREAM, [w.p(lim[0], 0, top), w.p(lim[1], 0, top), w.p(lim[1], -0.3, top), w.p(lim[0], -0.3, top)], (0, 0, 1))


def plant(K):
    """Rooftop plant [seen aerial 2026-09]: open cages of white bars round fans, ribbed units and white ducts on the core."""
    for x0, x1, y0, y1, z in CAGES:
        zt, d = 24.9, 1.9
        K.poly("lo", MECH, [(x0 + d, y0 + d), (x1 - d, y0 + d), (x1 - d, y1 - d), (x0 + d, y1 - d)], z + 0.9)
        ak.prism(K, [(x0 + d, y0 + d), (x1 - d, y0 + d), (x1 - d, y1 - d), (x0 + d, y1 - d)], z, z + 0.9, MECH, tag="md")
        for dy in (-0.9, 0.9):
            ak.cylinder(K, ((x0 + x1) / 2 + 1.2, (y0 + y1) / 2 + dy), 0.65, z + 0.9, z + 1.7, MECH, DARK, n=8)
        lo, hi = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [(x0 + d, y0 + d), (x1 - d, y0 + d), (x1 - d, y1 - d), (x0 + d, y1 - d)]
        for k in range(4):
            p, q, r, s = lo[k], lo[(k + 1) % 4], hi[k], hi[(k + 1) % 4]
            for h in (0.1, 1.0, 2.0, 2.9):                   # side rails
                ak.rod(K, "md" if h > 2.5 else "hi", METAL, (*p, z + h), (*q, z + h), 0.07)
            ak.rod(K, "md", METAL, (*r, zt), (*s, zt), 0.07)
            n = 7 if k % 2 == 0 else 5
            for i in range(n):
                t = i / n
                a = tuple(p[j] + (q[j] - p[j]) * t for j in (0, 1))
                b = tuple(r[j] + (s[j] - r[j]) * t for j in (0, 1))
                ak.rod(K, "md" if i == 0 else "hi", METAL, (*a, z), (*a, zt), 0.07)
                ak.rod(K, "hi", METAL, (*a, zt), (*b, zt), 0.05)
    # units on the core roof: x0, x1, y0, y1, top, material
    for x0, x1, y0, y1, t, m in [(-19.0, -8.5, 14.5, 18.4, 18.7, MECH), (-12.8, -5.9, 19.4, 21.6, 17.4, METAL), (-2.4, 4.3, 19.4, 21.6, 17.4, METAL),
                                 (-1.6, 2.6, 3.6, 16.6, 18.6, MECH), (-12.6, -6.2, 8.2, 10.4, 17.2, METAL),
                                 (6.4, 8.6, 13.5, 19.6, 16.8, METAL), (6.4, 8.6, 3.6, 10.0, 16.8, METAL)]:
        ak.prism(K, mk.rect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0), R3Z, t, m, m, "md")
    for x, y in [(-34.6, 40.6), (-4.6, 38.0), (-1.4, 35.2), (8.0, 34.8), (33.4, 28.4)]:                # hatches on the N roof
        ak.prism(K, mk.rect(x, y, 2.0 if x != -4.6 else 3.4, 1.8), R1Z, R1Z + 1.0, METAL, METAL, "hi")


def portal(K, w, y0, y1):
    """Full-height gabled red frame round a glazed stair slot on an end wall w, y0..y1 [seen sv_E, aerial]."""
    u0, u1 = sorted(((y - w.a[1]) / w.t[1] for y in (y0, y1)))
    um, f, ez, pz = (u0 + u1) / 2, 1.1, 19.2, 22.3
    K.face("lo", GLASS, [w.p(u0 + f, 0.05, 0), w.p(u1 - f, 0.05, 0), w.p(u1 - f, 0.05, ez - 0.6), w.p(um, 0.05, pz - 1.4), w.p(u0 + f, 0.05, ez - 0.6)], (*w.n, 0))
    for i in range(1, 6):
        u = u0 + f + (u1 - u0 - 2 * f) * i / 6
        w.box(K, "md", METAL, u - 0.06, u + 0.06, 0, ez - 0.6 + 2 * (0.5 - abs(i / 6 - 0.5)) * 2.0, 0.05, 0.16)
    for z in (3.7, 7.6, 11.5, 15.4, 18.5):
        w.box(K, "md", METAL, u0 + f, u1 - f, z, z + 0.14, 0.05, 0.14)
    gable(K, w, u0, u1, 0.0, ez, pz, f, -3.6, 1.1)
    for u, s in ((u0, -1), (u1, 1)):                         # cheeks behind the wall, down to the lab roof [inferred]
        K.face("lo", CREAM, [w.p(u, -3.6, R2Z), w.p(u, 0, R2Z), w.p(u, 0, ez - 0.6 * f), w.p(u, -3.6, ez - 0.6 * f)], (w.t[0] * s, w.t[1] * s, 0))


def gable(K, w, u0, u1, z0, ez, pz, f, o0, o1):
    """Red gabled frame: two posts and two rafters of width f, o0..o1 deep, with its roof."""
    um = (u0 + u1) / 2
    with K.tinted(RED):
        for a, b in ((u0, u0 + f), (u1 - f, u1)):
            w.box(K, "lo", METAL, a, b, z0, ez - f * 0.6, max(o0, -0.05), o1, back=o0 > -0.05)
        for a, s in ((u0, 1), (u1, -1)):
            n = (w.t[0] * -s, w.t[1] * -s, 1.0)
            out = [(a, ez), (um, pz)]
            inn = [(a, ez - f * 0.6), (a + s * f, ez - f * 0.6), (um, pz - f * 1.2)]
            for o, k in ((o1, 1), (o0, -1)):
                K.face("lo", METAL, [w.p(u, o, z) for u, z in inn + out[::-1]], (w.n[0] * k, w.n[1] * k, 0))
            K.face("lo", METAL, [w.p(a, o0, ez), w.p(a, o1, ez), w.p(um, o1, pz), w.p(um, o0, pz)], n)
            K.face("md", METAL, [w.p(a + s * f, o0, ez - f * 0.6), w.p(a + s * f, o1, ez - f * 0.6), w.p(um, o1, pz - f * 1.2), w.p(um, o0, pz - f * 1.2)],
                   (-n[0], -n[1], -1.0))
            K.face("lo", METAL, [w.p(a, o0, ez - f * 0.6), w.p(a, o1, ez - f * 0.6), w.p(a, o1, ez), w.p(a, o0, ez)], (n[0], n[1], 0))


def annex(K):
    """S annex (blank panel walls, blue yard doors), the solar terrace, the W shed and the buildings that close the S yard."""
    ring = mk.ring([(-19.88, -4.0), (-19.87, -15.84), (-13.86, -15.83), (-13.85, -23.38), (-4.1, -23.37), (-4.09, -34.48),
                    (17.67, -34.46), (17.65, -9.2), (-5.5, -9.2), (-5.5, 1.0), (-21.0, 1.0), (-21.0, -4.0)])
    K.poly("lo", ROOF, ring, YARD)
    for w in [ak.walls(ring)[i] for i in (*range(7), 11)]:                           # the other edges stand against the main block
        w.quad(K, "lo", CREAM, 0, w.L, 0, YARD + 0.4)
        w.quad(K, "lo", CREAM, 0, w.L, YARD, YARD + 0.4, o=-0.3, facing=-1)
        K.face("lo", CREAM, [w.p(0, 0, YARD + 0.4), w.p(w.L, 0, YARD + 0.4), w.p(w.L, -0.3, YARD + 0.4), w.p(0, -0.3, YARD + 0.4)], (0, 0, 1))
    ak.prism(K, mk.rect(6.05, -12.3, 23.0, 6.2), YARD, 6.8, CREAM, ROOF)
    rail(K, [(-19.6, -4.2), (-19.6, -15.5), (-13.6, -15.5), (-13.6, -23.1), (-4.4, -23.1)], YARD + 0.4)
    door = [(ak.Wall((-13.86, -15.83), (-13.85, -23.38)), 2.4, 5.2, 3.2), (ak.Wall((-4.1, -23.37), (-4.09, -34.48)), 1.8, 3.0, 2.3)]
    with K.tinted(BLUE):
        for w, a, b, h in door:
            w.quad(K, "lo", METAL, a, b, 0, h, o=0.03)
    # five tilted solar panels in red frames, turned 45 degrees over the terrace [seen aerial, sv_SW_h45]
    for x, y in [(-16.4, -2.6), (-14.0, -5.0), (-16.6, -7.6), (-11.6, -7.6), (-16.8, -12.4)]:
        q = [(x + a * 0.7071 - b * 0.7071, y + a * 0.7071 + b * 0.7071, 8.2 + 0.5 * a / 1.6) for a, b in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6))]
        with K.tinted(PV):
            K.face("lo", METAL, q, (0, 0, 1))
            K.face("hi", METAL, q, (0, 0, -1))
        with K.tinted(RED):
            for i in range(4):
                ak.rod(K, "md", METAL, q[i], q[(i + 1) % 4], 0.09)
                ak.rod(K, "md", METAL, (*q[i][:2], YARD), q[i], 0.07)
    # W shed: white roof slope to a red fascia on the W side [seen sv_SW2, aerial]
    for x0, x1, y0, y1, hz in [(-56.85, -48.44, -27.6, -7.08, 0), (-17.1, 13.7, -57.6, -51.0, 1)]:
        ring = mk.ring([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        s, e, n, w = ak.walls(ring)
        low, eave, top = (w, 3.0, 4.7) if not hz else (s, 3.2, 5.2)
        run = 4.6 if not hz else 3.9
        for q in (s, e, n, w):
            if q is not low and abs(q.n[0] * low.n[0] + q.n[1] * low.n[1]) < 0.5:      # the two ends
                near = 0.0 if abs((q.a[0] - low.a[0]) * low.n[0] + (q.a[1] - low.a[1]) * low.n[1]) < 0.01 else q.L
                far = q.L - near
                m = near + (run if near == 0 else -run)
                K.face("lo", CREAM, [q.p(near, 0, 0), q.p(far, 0, 0), q.p(far, 0, top), q.p(m, 0, top), q.p(near, 0, eave)], (*q.n, 0))
            else:
                q.quad(K, "lo", CREAM, 0, q.L, 0, eave if q is low else top)
        K.face("lo", METAL, [low.p(0, 0.15, eave), low.p(low.L, 0.15, eave), low.p(low.L, -run, top), low.p(0, -run, top)], (low.n[0], low.n[1], 1))
        d = abs((x1 - x0) if not hz else (y1 - y0))
        K.poly("lo", ROOF, mk.ring([low.p(0, -run, 0)[:2], low.p(low.L, -run, 0)[:2], low.p(low.L, -d, 0)[:2], low.p(0, -d, 0)[:2]]), top)
        with K.tinted(RED):
            low.box(K, "lo", METAL, 0, low.L, eave - 0.45, eave, 0.0, 0.12)
        if hz:
            for u in range(1, 8):                            # panel ribs and louvres on the street side [seen sv_S]
                low.box(K, "md", CREAM, u * 3.85 - 0.2, u * 3.85 + 0.2, 0, eave - 0.45, 0.0, 0.2)
            for u in (1.35, 5.2, 12.9, 16.75):
                louvre(K, low, u, u + 1.15, 0.9, 1.9, 10)
    ring = [(-24.1, -57.4, 4.8), (-17.1, -57.4, 5.4), (-17.1, -44.8, 5.4), (-24.1, -44.8, 4.8)]     # shed W of it, ribbed steel [seen sv_S_h345, aerial]
    for p, q, f in zip(ring, ring[1:] + ring[:1], ((0, -1, 0), (1, 0, 0), (0, 1, 0), (-1, 0, 0))):
        K.face("lo", RIBS, [(*p[:2], 0), (*q[:2], 0), q, p], f)
    K.face("lo", METAL, ring, (0, 0, 1))
    w = ak.Wall((-28.0, -57.6), (-17.1, -57.6))              # concrete panel wall in front of it
    w.box(K, "lo", CREAM, 0, w.L, 0, 2.6, -0.1, 0.1, back=True)
    for u in (3.9, 7.9):
        w.box(K, "md", CREAM, u - 0.2, u + 0.2, 0, 2.7, 0.1, 0.25)
    fence = [(13.8, -57.3), (23.0, -57.3), (23.0, -19.0)]    # precast yard wall [seen sv_S, aerial]
    for a, b in zip(fence, fence[1:]):
        ak.Wall(a, b).box(K, "lo", CREAM, 0, ak.Wall(a, b).L, 0, 2.9, -0.1, 0.1, back=True)


def vestibule(K):
    """N entrance [seen sv_NW_h146; no OSM entrance node]: glazed vestibule (plan F02 bump) in a gabled recess with a thin red
    frame, then a glazed walkway to the berm stair with two lower red arches. Door look [inferred]."""
    ring = mk.ring([(9.4, 44.7), (14.0, 44.7), (14.0, 49.5), (9.4, 49.5)])
    top = VESTIBULE_TOP
    _, e, n, wv = ak.walls(ring)
    bars = [3.6, 7.2]
    for w in (e, wv):
        ak.curtain(K, w, 0, top, GLASS, MULL, mullion=1.5, transoms=bars)
    u0, u1 = 1.15, 3.45                                  # hole over the door pair, centred on the N face
    ak.curtain(K, n, 0, top, GLASS, MULL, 0, u0, mullion=1.2, transoms=bars)
    ak.curtain(K, n, 0, top, GLASS, MULL, u1, n.L, mullion=1.2, transoms=bars)
    ak.curtain(K, n, 3.4, top, GLASS, MULL, u0, u1, mullion=1.2, transoms=[7.2])
    ak.entrance(K, n, u0, u1, z=0.0, doors=2, leaf=1.0, head=2.5, top=3.4, recess=0.3, glass=GLASS,
                frame=MULL, wall=MULL, stone=CREAM)
    K.poly("lo", ROOF, ring, top)
    # white wall with a gabled recess: splayed white reveal, thin red frame, glass [measured on sv_NW_h146]
    w, c = ak.Wall((20.64, 45.83), (3.8, 45.83)), 8.94
    path = [[w.p(c + h * s, o, z) for s, z in ((-1, 0), (-1, e), (0, pk), (1, e), (1, 0))]
            for h, e, pk, o in ((4.5, 14.0, 16.5, 0.0), (3.75, 13.6, 15.7, -1.0), (3.3, 13.35, 15.15, -1.0), (3.3, 13.35, 15.15, -1.15))]
    K.face("lo", CREAM, [w.p(0, 0, 0), path[0][0], path[0][1], path[0][2], w.p(c, 0, EAVE), w.p(0, 0, EAVE)], (0, 1, 0))
    K.face("lo", CREAM, [w.p(w.L, 0, 0), path[0][4], path[0][3], path[0][2], w.p(c, 0, EAVE), w.p(w.L, 0, EAVE)], (0, 1, 0))
    for p, q, red in zip(path, path[1:], (False, True, True)):
        with K.tinted(RED if red else (1, 1, 1)):
            for i, f in enumerate(((-1, 0), (-1, -1), (1, -1), (1, 0))):
                K.face("lo", METAL if red else CREAM, [p[i], p[i + 1], q[i + 1], q[i]], (0, 1, 0) if q is path[2] else (w.t[0] * -f[0], 0.2, f[1]))
    K.face("lo", GLASS, path[3], (0, 1, 0))
    K.face("md", CREAM, [(*p[:2], 0.02) for p in (path[0][0], path[0][4], path[3][4], path[3][0])], (0, 0, 1))
    for i in range(1, 6):
        u = 6.6 * (i / 6 - 0.5)
        w.box(K, "md", METAL, c + u - 0.05, c + u + 0.05, top, 15.15 - 1.8 * abs(u) / 3.3, -1.15, -1.06)
    w.box(K, "md", METAL, c - 3.3, c + 3.3, 12.0, 12.12, -1.15, -1.07)
    sign(K, w, 9.64, 17.7, 4.64, 17.75, 1.8)
    # glazed gabled walkway out to the berm, level, under two red gables [measured on sv_NW_h146; lidar, aerial]. The real roof
    # bends W at its N end; the S gable stands at y 48.5, here just N of the vestibule.
    ya, yb, xm, ze, zr = 49.6, 62.5, 13.0, 7.0, 8.7
    for s, x in ((-1, xm - 2.4), (1, xm + 2.4)):
        K.face("lo", GLASS, [(x, ya, ze), (x, yb, ze), (xm, yb, zr), (xm, ya, zr)], (s, 0, 1))
        K.face("md", GLASS, [(x, ya, ze - 0.02), (x, yb, ze - 0.02), (xm, yb, zr - 0.02), (xm, ya, zr - 0.02)], (-s, 0, -1))
        ak.rod(K, "md", METAL, (x, ya, ze), (x, yb, ze), 0.12)
        for i in range(11):
            y = ya + 0.05 + (yb - ya - 0.1) * i / 10
            ak.rod(K, "hi", METAL, (x, y, ze + 0.05), (xm, y, zr + 0.05), 0.05)
    ak.rod(K, "md", METAL, (xm - 2.4, yb, ze), (xm + 2.4, yb, ze), 0.12)
    for y in (50.2, 54.3):
        gable(K, ak.Wall((xm + 2.85, y), (xm - 2.85, y)), 0.0, 5.7, 0.0, 8.2, 10.0, 0.6, -0.3, 0.3)


class Pen:
    """lettering.letters() draws into an mk.Builder; this forwards its faces to the Kit."""
    def __init__(self, K):
        self.K = K

    def uv_flat(self, *_):
        return None

    def face(self, pts, _uv, tint, facing=None):
        with self.K.tinted(tint):
            self.K.face("md", CREAM, pts, facing)


def sign(K, w, u, z, uc, zc, h):
    """University name (two lines 6 m wide, centred on u, foot z) and crest (centre uc, foot zc, height h) [seen sv_NE_h233, sv_NW_h146]."""
    for text, dz, cap in (("UNIVERSITY OF", 1.23, 0.55), ("CALGARY", 0.0, 1.0)):
        letters(Pen(K), text, w.p(u, 0.05, z + dz), cap, right=w.t, tint=(0.12, 0.14, 0.15), max_w=6.0)

    def patch(rgb, o, pts):
        with K.tinted(rgb):
            K.face("md", CREAM, [w.p(uc + a * h, o, zc + b * h) for a, b in pts], (*w.n, 0))

    def both(pts):                                           # left half, top to foot -> closed symmetric outline
        return pts + [(-a, b) for a, b in reversed(pts) if a]
    red, gold, white, ink = (0.72, 0.14, 0.13), (1.0, 0.74, 0.38), (0.97, 0.97, 0.97), (0.22, 0.24, 0.32)
    outer = [(-0.47, 0.44), (-0.4, 0.22), (-0.22, 0.07), (0, 0), (0.22, 0.07), (0.4, 0.22), (0.47, 0.44)]
    inner = [(-0.385, 0.53), (-0.3, 0.33), (-0.16, 0.19), (0, 0.125), (0.16, 0.19), (0.3, 0.33), (0.385, 0.53)]
    for i in range(6):                                       # motto ribbon with a dark edge
        p, q, r, s_ = outer[i], outer[i + 1], inner[i + 1], inner[i]
        patch(white, 0.06, [p, q, r, s_])
        patch(ink, 0.03, [(p[0] * 1.05, p[1] - 0.03), (q[0] * 1.05, q[1] - 0.03), (r[0], r[1] + 0.03), (s_[0], s_[1] + 0.03)])
    patch(red, 0.08, both([(-0.335, 1.0), (-0.335, 0.55), (-0.27, 0.38), (-0.14, 0.25), (0, 0.18)]))
    patch(gold, 0.11, both([(-0.16, 0.79), (-0.31, 0.74), (-0.31, 0.55), (-0.25, 0.4), (-0.13, 0.28), (0, 0.215)]))
    patch(white, 0.11, [(0.07, 0.9), (0.035, 0.96), (-0.035, 0.96), (-0.07, 0.9), (-0.035, 0.84), (0.035, 0.84)])
    for k in (-1, 1):
        patch(white, 0.11, [(k * a, b) for a, b in ((0.12, 0.85), (0.28, 0.85), (0.28, 0.96), (0.12, 0.96))])
        patch(red, 0.14, [(k * a, b) for a, b in ((0.29, 0.62), (0.15, 0.5), (0.13, 0.36), (0.22, 0.42))])
    patch(ink, 0.14, both([(-0.15, 0.7), (-0.07, 0.6), (-0.045, 0.46)]))


def build():
    K = ak.Kit()
    K.tint[CREAM], K.tint[ROOF], K.tint[GLASS] = WHITE, TAN, TEAL
    offices(K)
    labs(K)
    plant(K)
    annex(K)
    vestibule(K)
    portal(K, W_WALL, 31.4, 41.8)      # [seen aerial]
    portal(K, E_WALL, 13.7, 23.7)      # [seen sv_E]
    sign(K, E_WALL, 40.45, 11.8, 40.45, 15.05, 2.75)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="University Research Centre", storeys=4,
                  notes="ex Esso/Imperial Oil Research Centre (CANA, 1990); heights from NRCan LiDAR 2020 (z = 0 at the N entrance floor, about 0.3 m above the ground datum); facades from Street View 2026-07, roofs from the City aerial of 2026-09 (both view-only); no free photos; refpack/REFS.md")


if __name__ == "__main__":
    main()
