"""ICT exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

2026-12-21: ends rebuilt on the plan lines, storey and module pattern of the tower glazing, N and SE doors, slots and
panel bay of the wedge, from Street View Jun/Jul 2026 and the 2013 Commons photos (refpack/REFS.md says which).
Later the same day: SE corner closed at F01, greyer reflective glass, buff wedge stone in the lo tier too.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/ICT/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: ICT.blend, ICT.glb (hi), ICT_md.glb, ICT_lo.glb, meta.json, renders/.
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
REFS = 5                         # committable reference photos in refs/
CAMERAS = {
    # poses solved from ring corners and roof lines (a few px rms), 2026-12-21: d155 is the NE corner, not the SW one
    "ref_d155": (((51.8, 37.7, 1.6), (20.2, 18.3, 16.6), 27.2), (768, 512)),       # E face + N end
    "ref_d139": (((26.4, -40.2, 1.6), (-0.9, -17.8, 20.3), 39.3), (512, 768)),     # SE corner
    "ref_d138": (((-41.8, -86.8, 1.6), (-24.3, -52.5, 12.3), 60.8), (534, 768)),   # S end from the SSW
    # hand-placed from the horizon and the SE corner: E face over the E wedge, from a window to the E
    "ref_badger": (((108.0, -6.0, 13.3), (50.2, -21.6, 15.4), 56.0), (768, 576)),
}
# Entrance review cameras, eye level (E annex ones are below the render ground plane: rendered from the .blend)
CAMERAS |= {
    "ent_W": (((-32.0, -14.0, 1.7), (-20.9, -9.6, 1.6), 24.0), (1024, 640)),
    "ent_N": (((17.0, 33.0, 1.7), (11.6, 20.0, 1.8), 24.0), (1024, 640)),
    "ent_S": (((14.0, -36.5, 1.7), (4.8, -23.5, 1.9), 24.0), (1024, 640)),
    "ent_Es": (((61.0, -24.0, 0.2), (57.4, -13.0, -0.4), 24.0), (1024, 640)),
    "ent_En": (((62.0, 1.0, 0.2), (57.4, -6.85, -0.4), 24.0), (1024, 640)),
}
# Street View (UC Geospatial, view-only), 1280 x 577 screenshots, URL y = vertical fov. SE and N poses solved
# from the ring corners: the SE and N URLs carry the true heading (+-2 deg).
VIEWS = {
    "vo_sv_se": ak.sv_cam(24.7, -38.8, 1.3, 333.7, 0, 80, (1280, 577)),     # sv_SE_a, Jun 2026
    "vo_sv_se2": ak.sv_cam(24.7, -38.8, 1.3, 19.4, 0, 60, (1280, 577)),     # sv_SE20, Jun 2026
    # Jul 2026; W: model heading = url heading - ~21 (hand-matched)
    "vo_sv_W": ak.sv_cam(-44.9, -7.4, 1.0, 69, 0, 60, (1280, 577)),
    "vo_sv_N": ak.sv_cam(22.2, 38.9, 2.0, 227.3, 0, 60, (1280, 577)),
    "chk_ne": (((75.0, 80.0, 60.0), (2.0, 5.0, 18.0), 40.0), (1024, 768)),
    "chk_s": (((-45.0, -75.0, 60.0), (-3.0, -20.0, 24.0), 45.0), (1024, 768)),
    "vo_top": (((-8.4, 0.0, 700.0), (-8.4, 0.01, 0.0), 175.0), (768, 480)),   # vs refs/view_only/esri_z19.jpg
}
LO_MERGE = {"cf_mullion_silver": "cf_metal_silver", "cf_trim_dark": "cf_metal_silver", "cf_trim_white": "cf_metal_silver",
            "cf_rooftop_mech": "cf_metal_silver", "cf_roof_gravel": "cf_sandstone"}     # roofs: see build()

# -------------------------------------------------------------------- BUILD ----
# z = 0: F01 floor = LiDAR datum + 1.5 m (ground on the N, S and W sides; the E side falls to -1.5).
G = 4.6                          # F01 storey [inferred]
ST = 4.5                         # F02-F07 [lidar: 7 storeys to the 31.6 m roof]
N = 7                            # F01-F07 [plan; seen badger: 6 rows above the E wedge]
ROOF = G + (N - 1) * ST          # 31.6 [lidar 33.1 above datum]
TOP = ROOF + 0.7                 # parapet
PH = 37.5                        # P1 penthouse spine and stair cores [lidar 38.9-39.0]
WING, WING_TOP = 11.4, 12.0      # W wing roof [lidar 12.9] and parapet
WEDGE, WEDGE_TOP = 7.0, 7.6      # E lecture wedge [lidar 8.5]
BASE = -1.6                      # E side ground [lidar E +0.0 above datum]
FLOORS = [G + i * ST for i in range(N - 1)]   # F02-F07 floor levels

SILVER, GLASS, MULL, WHITE = "cf_metal_silver", "cf_glass_clear", "cf_mullion_silver", "cf_trim_white"
ROOFM, BLOCK, MECH, DARK = "cf_roof_gravel", "cf_sandstone", "cf_rooftop_mech", "cf_trim_dark"
# tints of WHITE [seen d139, d155; same in sv_SE_a, sv_W 2026]
SILL, PALE, MAUVE = (0.9, 0.93, 0.95), (0.76, 0.79, 0.76), (0.46, 0.42, 0.47)
RED, CONC = (0.62, 0.13, 0.17), (0.72, 0.71, 0.68)
HEAD = 0.85                      # spandrel under each slab, above the window heads
STAIR_Z = 0.9                    # underside of the glass stair cores [seen sv_N_door 2026-07, d157]

TOWER = [(14.9, -23.3), (15.1, 22.0), (10.5, 22.0), (10.5, 28.0), (5.7, 28.0), (5.7, 33.1),
         (0.6, 33.1), (0.6, 30.5), (-8.0, 30.5), (-8.0, 28.0), (-12.7, 28.0), (-12.7, 24.5),
         (-17.2, 24.5), (-17.2, 22.1), (-22.1, 22.1), (-22.1, -14.3), (-21.7, -14.3),
         (-21.7, -23.0), (-18.6, -23.0), (-18.6, -25.8), (-14.2, -25.8), (-14.2, -29.6),
         (-12.8, -29.6), (-12.8, -34.4), (-7.5, -34.4), (-7.5, -31.8), (1.0, -31.8),
         (1.0, -29.3), (5.8, -29.3), (5.8, -25.8), (10.2, -25.8), (10.2, -23.3)]
WWING = [(-22.1, 5.9), (-22.1, 22.1), (-25.8, 22.1), (-25.8, 34.4), (-26.8, 34.4), (-26.8, 37.6),
         (-54.2, 37.6), (-54.2, 34.4), (-55.3, 34.4), (-55.3, 22.1), (-67.0, 22.1), (-67.0, 18.6),
         (-58.4, 16.3), (-58.7, 15.0)]
EWEDGE = [(14.9, -22.3), (21.7, -22.2), (21.7, -25.9), (28.4, -25.9), (28.4, -27.6), (38.6, -27.6),
          (38.6, -26.0), (45.3, -25.9), (45.3, -22.3), (48.9, -22.4), (48.9, -18.9), (50.9, -16.6),
          (51.3, -12.6), (54.05, -12.6), (54.05, -7.4), (52.7, -7.4), (36.2, -3.4), (17.9, 1.2),
          (15.0, 1.9)]
ETIP = [(54.1, -13.0), (62.9, -13.0), (62.9, -6.85), (54.1, -6.85)]    # lower E annex [lidar ~5.0]
SPINE = [(1.0, -31.8), (1.0, 30.2), (5.7, 30.2), (5.7, 33.1), (0.6, 33.1), (0.6, 30.5), (-8.0, 30.5), (-8.0, -25.2),
         (-14.2, -25.2), (-14.2, -29.6), (-12.8, -29.6), (-12.8, -34.4), (-7.5, -34.4), (-7.5, -31.8)]   # P1 [plan], on the F07 lines
SHAFT = [(-21.7, -23.0), (-15.7, -23.0), (-15.7, -14.3), (-21.7, -14.3)]                                 # P1, SW [plan]
# W tip bridges to ENA over a N-S passage (OSM 1174102422 tunnel=building_passage, 1174102423): open
# x0..x1, soffit = ENA F01 link floor (+2.7, graph rise) minus slab [plan 125Z/225Z tip corridor; inferred]
BRIDGE = (-63.8, -58.4, 2.35)    # x0 = ENA E face, x1 = wing S-face jog; ground -0.2 [dtm]


def convex(i):
    """Does TOWER turn left (an outer corner) at the end of edge i?"""
    a, b, c = TOWER[i], TOWER[(i + 1) % len(TOWER)], TOWER[(i + 2) % len(TOWER)]
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0


def column(K, x, y, z1, r=0.28, z0=0):
    """Round concrete column [seen d139, d155, sv_W, sv_N_door]."""
    c = [(x + r * math.cos(k * math.pi / 5), y + r * math.sin(k * math.pi / 5)) for k in range(10)]
    with K.tinted(CONC):
        for w in ak.walls(c):
            w.quad(K, "lo", WHITE, 0, w.L, z0, z1)


def skin(K, w, u0, u1, z0=G, module=False, ext=0.0, vent=None):
    """Tower glazing. Every storey, from the slab up: two pale rows (1.1 m), clear glass, mauve spandrel with a
    dark ledge under it [seen d139, d155, sv_SE_a 2026-06, sv_W 2026-07]. ext > 0: the wall ends at an outer corner,
    so its ledges and corner post turn it.
    module: the long faces repeat every 3 m a pale opaque strip, a narrow light with a red vent, a wide light
    [spacing measured in d155]. Otherwise plain mullions; vent = the cell that has the red vent."""
    rows = [(0, G - HEAD, 0), (G - HEAD, G, MAUVE)] if z0 == 0 else []
    for f in FLOORS:
        rows += [(f, f + 1.1, SILL), (f + 1.1, f + ST - HEAD, 0), (f + ST - HEAD, f + ST, MAUVE)]
    for za, zb, tint in rows + [(ROOF, TOP, SILL)]:
        with K.tinted(tint or (1, 1, 1)):
            w.quad(K, "lo", WHITE if tint else GLASS, u0, u1, za, zb)
    k = max(1, round((u1 - u0) / (3.0 if module else 1.2)))
    m = (u1 - u0) / k
    lines = [u0 + i * m for i in range(k + 1)]
    cells = [(u, u + m) for u in lines[:-1]][vent:vent + 1] if vent is not None else []
    if module:
        with K.tinted(PALE):
            for u in lines[:-1]:
                w.quad(K, "lo", WHITE, u, u + 0.24 * m, z0, TOP - 0.1, 0.05)
        cells = [(u + 0.24 * m, u + 0.48 * m) for u in lines[:-1]]
        lines += [u + q * m for u in lines[:-1] for q in (0.24, 0.48)]
    for u in lines:
        u = min(max(u, u0 + 0.035), u1 - 0.035)
        w.box(K, "md", MULL, u - 0.035, u + 0.035 + (0.14 if ext and u > u1 - 0.1 else 0), z0, TOP - 0.1, 0, 0.14)
    for f in FLOORS:
        for z, tag in ((f + 0.03, "md"), (f + 0.55, "hi"), (f + 1.1, "md")):
            w.box(K, tag, MULL, u0 + 0.01, u1 - 0.01, z - 0.03, z + 0.03, 0, 0.11)
        for a, b in cells:
            with K.tinted(RED):
                w.quad(K, "hi", WHITE, a + 0.03, b - 0.03, f + 1.14, f + 1.95, 0.06)
            w.quad(K, "hi", GLASS, a + 0.12, b - 0.12, f + 1.23, f + 1.86, 0.09)
    for z in [f + ST - HEAD for f in FLOORS] + ([G - HEAD] if z0 == 0 else []):
        w.box(K, "md", DARK, u0, u1 + ext, z - 0.1, z, 0, 0.32)
    for z in (1.1, 2.4) if z0 == 0 else ():
        w.box(K, "md", MULL, u0 + 0.01, u1 - 0.01, z - 0.03, z + 0.03, 0, 0.11)


def stair(K, w, u0, u1, ext=0.0):
    """Glazed stair core: pale green glass from 0.9 m over the ground up to the penthouse roof, a silver panel
    row at the foot, a dark ledge per floor [seen d138, d157, sv_N_door 2026-07]."""
    z1 = STAIR_Z + 0.9
    with K.tinted(SILL):
        w.quad(K, "lo", WHITE, u0, u1, STAIR_Z, z1)
    w.quad(K, "lo", GLASS, u0, u1, z1, PH)
    k = max(2, round((u1 - u0) / 1.6))
    for i in range(k + 1):
        u = min(max(u0 + i * (u1 - u0) / k, u0 + 0.035), u1 - 0.035)
        w.box(K, "md", MULL, u - 0.035, u + 0.035 + (0.14 if ext and i == k else 0), STAIR_Z, PH - 0.1, 0, 0.14)
    for f in [G - ST] + FLOORS + [ROOF]:
        for z in (f + 1.9, f + 2.4, f + 2.9):
            if z1 < z < PH - 0.3:
                w.box(K, "md", MULL, u0 + 0.01, u1 - 0.01, z - 0.03, z + 0.03, 0, 0.11)
    for z in [z1] + FLOORS + [ROOF, PH]:
        w.box(K, "md", DARK, u0, u1 + ext, z - 0.1, z, 0, 0.25)


def colonnade(K, w, u0, u1, back, cols, door=None, open_end=False):
    """F01 set back `back` m behind the facade line: glass wall, soffit, end returns, columns.
    door: (m0, m1) = glazing-mullion indices bounding an entrance bay pair (hole left for ak.entrance).
    open_end: the recess goes on round the corner at u1."""
    k = max(1, round((u1 - u0) / 1.6))
    mu = lambda i: u0 + i * (u1 - u0) / k
    spans = [(u0, u1)] if not door else [(u0, mu(door[0]) + 0.04), (mu(door[1]) - 0.04, u1)]
    for a, b in spans:
        w.quad(K, "lo", GLASS, a, b, 0, G - 0.5, o=-back)
        w.box(K, "md", MULL, a + 0.01, b - 0.01, 2.6, 2.68, -back, -back + 0.08)
    w.quad(K, "lo", SILVER, u0, u1, G - 0.5, G, o=-back)
    K.face("lo", SILVER, [w.p(u0, 0, G), w.p(u1, 0, G), w.p(u1, -back, G), w.p(u0, -back, G)], (0, 0, -1))
    for u, s in ((u0 + 0.02, 1), (u1 - 0.02, -1))[:1 if open_end else 2]:      # 2 cm off the walls behind them
        K.face("lo", SILVER, [w.p(u, 0, 0), w.p(u, -back, 0), w.p(u, -back, G), w.p(u, 0, G)], (*(s * c for c in w.t), 0))
    for i in range(1, k):                                   # glazing mullions
        if door and door[0] < i < door[1]:
            continue
        uc = mu(i)
        w.box(K, "md", MULL, uc - 0.04, uc + 0.04, 0, G - 0.5, -back, -back + 0.1)
    for u in cols:                                          # columns [seen d155, sv 2026]
        column(K, *w.p(u, -back + 0.55, 0)[:2], G)
    if door:                                                # two double-door pairs in the glazing plane [seen sv_W_door 2026-07; OSM node -22.0, -8.0]
        wc = ak.Wall(w.p(0, -back, 0)[:2], w.p(w.L, -back, 0)[:2])
        a, b, pw = mu(door[0]) + 0.04, mu(door[1]) - 0.04, 2.1
        for ua, ub in ((a, a + pw), (b - pw, b)):           # pair: 2 leaves, glazed upper, solid lower panel, transom band [seen sv_W_zoom]
            ak.entrance(K, wc, ua, ub, z=0.0, doors=2, leaf=0.95, head=2.4, top=G - 0.5, recess=0.12,
                        glass=GLASS, frame=MULL, wall=SILVER)
            for lf in (ua + 0.1, ua + 1.05):
                wc.box(K, "hi", MULL, lf + 0.1, lf + 0.8, 0.27, 0.95, -0.075, -0.05)
        wc.quad(K, "lo", GLASS, a + pw, b - pw, 0, G - 0.5, o=-0.12)    # glazed panel between the pairs [seen sv_W_door]
        w.box(K, "md", MULL, a + pw, b - pw, 2.4, 2.5, -back, -back + 0.1)



def storefront(K, w, u0, u1):
    """F01 glazing with a silver header, for the recesses under the tower ends."""
    w.quad(K, "lo", GLASS, u0, u1, 0, G - 0.5)
    w.quad(K, "lo", SILVER, u0, u1, G - 0.5, G)
    k = max(1, round((u1 - u0) / 1.4))
    for i in range(k + 1):
        u = min(max(u0 + i * (u1 - u0) / k, u0 + 0.04), u1 - 0.04)
        w.box(K, "md", MULL, u - 0.04, u + 0.04, 0, G - 0.5, 0, 0.1)
    w.box(K, "md", MULL, u0 + 0.01, u1 - 0.01, 2.55, 2.63, 0, 0.08)


def fin(K, x0, x1, y0, y1, z0=0):
    """Silver wall slab that runs to the ground between two overhangs [seen d139, sv_N_door; plan F01]."""
    for w in ak.walls([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]):
        w.quad(K, "lo", SILVER, 0, w.L, z0, G)


def under_north(K):
    """F01 under the N end, set back below the overhangs [plan F01; seen sv_N_door 2026-07, d155]."""
    K.poly("lo", SILVER, [(15.09, 19.6), (15.1, 22.0), (10.5, 22.0), (10.5, 28.0), (5.7, 28.0), (5.7, 22.3), (9.9, 22.3),
                          (9.9, 19.6)], G, up=False)
    column(K, 14.7, 21.6, G)
    # main N entrance: white double door in the glass wall [seen sv_N_door; OSM node 12.9, 22.1, wheelchair=yes]
    w = ak.Wall((14.0, 19.6), (9.9, 19.6))
    a, b = 0.5, 2.6
    for u0, u1 in ((0, a), (b, w.L)):
        storefront(K, w, u0, u1)
    w.quad(K, "lo", SILVER, a, b, G - 0.5, G)
    ak.entrance(K, w, a, b, z=0.0, doors=2, leaf=0.95, head=2.3, top=G - 0.5, recess=0.1, glass=GLASS, frame=WHITE,
                wall=MULL)
    storefront(K, ak.Wall((9.9, 19.6), (9.9, 22.3)), 0, 2.7)
    ak.Wall((9.9, 22.3), (5.7, 22.3)).quad(K, "lo", SILVER, 0, 4.2, 0, G)
    fin(K, 10.0, 10.5, 23.4, 26.2)
    # two dark service doors in the wall of the recess [seen sv_N_door, sv_N_zoom 2026-07]
    w = ak.Wall((5.7, 22.3), (5.7, 28.0))
    d = [0.25, 1.45, 4.3, 5.5]
    for u0, u1 in ((0, d[0]), (d[1], d[2]), (d[3], w.L)):
        w.quad(K, "lo", SILVER, u0, u1, 0, G)
    for u0, u1 in ((d[0], d[1]), (d[2], d[3])):
        w.quad(K, "lo", SILVER, u0, u1, 2.3, G)
        ak.entrance(K, w, u0, u1, z=0.0, doors=1, leaf=0.95, head=2.2, top=2.3, recess=0.1, glass=DARK, frame=DARK,
                    wall=SILVER, stone=SILVER)
    # NW overhang, same pattern as the SE one [plan F01; look inferred]
    K.poly("lo", SILVER, [(-8.0, 28.0), (-12.7, 28.0), (-12.7, 24.4), (-8.0, 24.4)], G, up=False)
    ak.Wall((-8.0, 28.0), (-8.0, 24.4)).quad(K, "lo", SILVER, 0, 3.6, 0, G)
    ak.Wall((-8.0, 24.4), (-12.7, 24.4)).quad(K, "lo", SILVER, 0, 4.7, 0, G)
    fin(K, -12.7, -12.3, 24.5, 26.8)


def under_south(K):
    """F01 under the S end [plan F01; seen d139, d157, sv_SE_a 2026-06]."""
    Z = -1.3                                                             # foot: the drawn terrain dips here
    K.poly("lo", SILVER, [(1.0, -29.3), (5.8, -29.3), (5.8, -25.8), (10.2, -25.8), (10.2, -23.3), (14.9, -23.3),
                          (14.9, -22.4), (4.4, -22.4), (4.4, -25.5), (1.0, -25.5)], G, up=False)
    ak.Wall((1.0, -29.3), (1.0, -25.5)).quad(K, "lo", SILVER, 0, 3.8, Z, G)
    ak.Wall((1.0, -25.5), (4.4, -25.5)).quad(K, "lo", SILVER, 0, 3.4, Z, G)
    fin(K, 5.3, 5.8, -28.0, -25.8, Z)
    # glazed single door beside a round column [seen d139, sv_SE_a 2026-06; plan position from the E-facing F01 wall]
    w = ak.Wall((4.4, -25.5), (4.4, -22.4))
    w.quad(K, "lo", SILVER, 0, 1.3, Z, G)
    w.quad(K, "lo", SILVER, 1.3, w.L, G - 0.3, G)
    w.quad(K, "lo", SILVER, 1.3, w.L, Z, 0)
    ak.entrance(K, w, 1.3, w.L, z=0.0, doors=1, leaf=0.95, at=1.95, head=2.3, top=G - 0.3, recess=0.1, glass=GLASS,
                frame=WHITE, wall=SILVER)
    for x, y in ((5.7, -22.8), (14.5, -22.9)):
        column(K, x, y, G, z0=Z)
    w = ak.Wall((4.4, -22.4), (14.9, -22.4))                             # block wall with a louvre band at its head
    w.quad(K, "lo", BLOCK, 0, w.L, Z, G)
    ak.Wall((14.9, -22.4), (14.9, -22.3)).quad(K, "lo", BLOCK, 0, 0.1, Z, G)   # return to the wedge wall
    w.quad(K, "lo", DARK, 2.0, 9.9, 3.2, G - 0.1, 0.05)
    for i in range(6):
        w.box(K, "hi", MULL, 2.0, 9.9, 3.24 + 0.21 * i, 3.32 + 0.21 * i, 0.05, 0.14)
    # the SW shaft foot stands back too [plan F01; seen d138]
    K.poly("lo", SILVER, [(-14.2, -29.6), (-12.8, -29.6), (-12.8, -25.8), (-14.2, -25.8)], G, up=False)
    ak.Wall((-12.8, -25.8), (-12.8, -29.6)).quad(K, "lo", SILVER, 0, 3.8, 0, G)
    ak.Wall((-14.2, -25.8), (-12.8, -25.8)).quad(K, "lo", SILVER, 0, 1.4, 0, G)


def tower(K):
    """F02-F07 on the plan lines: silver walls, and glass boxes round the outer corners of each step
    [which edge is glass: seen d138, d139, d155, d157, sv_SE_a, sv_N_door; the NW steps mirror the SW, inferred]."""
    W = ak.walls(TOWER)
    inner = ak.walls(mk.offset_ring(TOWER, -0.3))
    STAIR = {4: (2.2, 5.1), 5: (0, W[5].L), 6: (0, W[6].L), 22: (0, W[22].L), 23: (0, W[23].L), 24: (0, W[24].L)}
    # edge: (kind, u0, u1) runs; edges not listed are silver from the ground to TOP
    G_, S_, C_, M_ = "glass from F02", "silver from F02", "glass from the ground", "module"
    RUNS = {0: [(S_, 0, 0.8), (M_, 0.8, W[0].L - 0.4), (S_, W[0].L - 0.4, W[0].L)], 1: [(S_, 0, W[1].L)],
            2: [(G_, 0, 1.4), (S_, 1.4, 4.2), (G_, 4.2, W[2].L)], 3: [(G_, 0, W[3].L)],
            4: [("silver", 0, 2.2)], 9: [(G_, 0, W[9].L)], 10: [(G_, 0, 1.2), (S_, 1.2, W[10].L)],
            11: [(C_, 0, W[11].L)], 12: [(C_, 0, W[12].L)],
            14: [(S_, 0, 0.3), (M_, 0.3, W[14].L - 0.3), (S_, W[14].L - 0.3, W[14].L)],
            16: [("silver", 0, 0.7), (C_, 0.7, W[16].L)], 18: [(C_, 0, W[18].L)], 19: [(C_, 0, W[19].L)],
            20: [(S_, 0, W[20].L)], 21: [(S_, 0, W[21].L)], 27: [(G_, 0, W[27].L)],
            28: [(G_, 0, 1.3), (S_, 1.3, W[28].L)], 29: [(G_, 0, W[29].L)], 30: [(G_, 0, W[30].L)], 31: [(S_, 0, W[31].L)]}
    RAISED = {4, 5, 6, 7, 8, 16, 17, 20, 21, 22, 23, 24, 25, 26}         # a penthouse wall stands on this edge
    for i, w in enumerate(W):
        ext = 1.0 if convex(i) else 0.0
        if i in STAIR:
            stair(K, w, *STAIR[i], ext=0.25 * ext)
        if i not in STAIR or i == 4:
            for kind, u0, u1 in RUNS.get(i, [("silver", 0, w.L)]):
                if kind in ("silver", S_):
                    w.quad(K, "lo", SILVER, u0, u1, G if kind == S_ else 0, TOP)
                else:
                    skin(K, w, u0, u1, 0 if kind == C_ else G, kind == M_, 0.32 * ext if u1 > w.L - 0.01 else 0.0,
                         1 if i in (3, 19, 27, 29) else None)
                if i not in RAISED:
                    glass = kind not in ("silver", S_)                      # dark cap on glass, silver coping on walls
                    e = ext if u1 > w.L - 0.01 else 0
                    w.box(K, "lo", DARK if glass else MULL, u0, u1 + e * (0.2 if glass else 0.05), TOP - 0.1,
                          TOP + (0.05 if glass else 0.03), -0.3, 0.2 if glass else 0.05, back=True)
        if i not in RAISED:
            inner[i].quad(K, "lo", SILVER, 0, inner[i].L, ROOF, TOP - 0.1, facing=-1)
    K.poly("lo", ROOFM, TOWER, ROOF)
    w = W[0]
    w.box(K, "md", SILVER, 0.05, 0.6, G, TOP - 0.1, 0, 0.14)              # moulded corner trim [seen d139]
    colonnade(K, w, 25.2, 42.9, 1.0, [25.8, 35.0], open_end=True)          # F01 N of the wedge [plan, seen d155]
    w = W[14]                                                              # F01 colonnade y -14.3..5.9 [plan]
    c0 = w.L - 20.2
    colonnade(K, w, c0, w.L, 1.2, [c0 + 0.6 + i * (w.L - c0 - 1.2) / 3 for i in range(4)], door=(9, 12))
    under_north(K)
    under_south(K)
    # undersides and set-back feet of the stair cores
    K.poly("lo", SILVER, [(0.6, 30.5), (5.7, 30.2), (5.7, 33.1), (0.6, 33.1)], STAIR_Z, up=False)
    K.poly("lo", SILVER, [(-12.8, -34.4), (-7.5, -34.4), (-7.5, -31.8), (-12.8, -29.6)], STAIR_Z, up=False)
    with K.tinted((0.6, 0.6, 0.6)):
        for a, b in (((5.7, 30.2), (5.7, 31.2)), ((5.7, 31.2), (0.6, 31.2)), ((0.6, 31.2), (0.6, 30.5)),
                     ((-12.8, -29.6), (-12.8, -33.2)), ((-12.8, -33.2), (-7.5, -33.2)), ((-7.5, -33.2), (-7.5, -31.8))):
            w = ak.Wall(a, b)
            w.quad(K, "lo", SILVER, 0, w.L, 0, STAIR_Z)


def raised(K, ring, top):
    """Penthouse walls: from TOP where they stand on a tower wall (one smooth face), from the roof elsewhere;
    none where the stair-core glass goes up."""
    edges = ak.walls(TOWER)

    def on(p):
        for i, e in enumerate(edges):
            dx, dy = p[0] - e.a[0], p[1] - e.a[1]
            if abs(dx * e.n[0] + dy * e.n[1]) < 0.06 and -0.01 < dx * e.t[0] + dy * e.t[1] < e.L + 0.01:
                return i

    for w in ak.walls(ring):
        us = {0.0, w.L}
        for x, y in TOWER:
            dx, dy = x - w.a[0], y - w.a[1]
            u = dx * w.t[0] + dy * w.t[1]
            if abs(dx * w.n[0] + dy * w.n[1]) < 0.06 and 0.1 < u < w.L - 0.1:
                us.add(u)
        us = sorted(us)
        for u0, u1 in zip(us, us[1:]):
            i = on(w.p((u0 + u1) / 2, 0, 0))
            if i not in (4, 5, 6, 22, 23, 24):
                w.quad(K, "lo", SILVER, u0, u1, ROOF if i is None else TOP, top)
    K.poly("lo", ROOFM, ring, top)


def chimney(K, ring, top, end):
    """Solar chimney: silver, with a louvre and two glass rows round the outer end [lidar height, seen d138].
    end: index of the end wall; the glass turns 1.5 m into the W wall."""
    W = ak.walls(ring)
    west = next(i for i, w in enumerate(W) if w.n[0] < -0.9)
    g0, g1, l1 = top - 5.0, top - 2.6, top - 1.6
    for i, w in enumerate(W):
        a, b = {end: (0, w.L), west: (w.L - 1.5, w.L) if west == end - 1 or end == 0 else (0, 1.5)}.get(i, (0, 0))
        for u0, u1 in ((0, a), (b, w.L)) if b else ((0, w.L),):
            if u1 - u0 > 0.05:
                w.quad(K, "lo", SILVER, u0, u1, PH, top)
        if b:
            w.quad(K, "lo", SILVER, a, b, PH, g0)
            w.quad(K, "lo", GLASS, a, b, g0, g1)
            w.quad(K, "lo", MECH, a, b, g1, l1)
            w.quad(K, "lo", SILVER, a, b, l1, top)
            for z in (g0, (g0 + g1) / 2, g1, l1):
                w.box(K, "md", DARK, a, b, z - 0.06, z + 0.06, 0, 0.12)
    K.poly("lo", SILVER, ring, top)


def roof(K):
    raised(K, SPINE, PH)                                                  # [lidar 38.9 above datum]
    raised(K, SHAFT, 36.3)                                                # [lidar 37.8]
    # N core: the E wall rises as a sloped blade above a lower roof [seen d155, its height measured there; lidar roof 36.1]
    x, (y0, y1), (z0, z1), t = 5.7, (23.3, 30.2), (36.4, 39.4), 0.3
    zm = z0 + (28.0 - y0) / (y1 - y0) * (z1 - z0)
    K.face("lo", SILVER, [(x, y0, ROOF), (x, 28.0, ROOF), (x, 28.0, zm), (x, y0, z0)], (1, 0, 0))
    K.face("lo", SILVER, [(x, 28.0, TOP), (x, y1, TOP), (x, y1, z1), (x, 28.0, zm)], (1, 0, 0))
    K.face("lo", SILVER, [(x - t, y0, 36.0), (x - t, y1, 36.0), (x - t, y1, z1), (x - t, y0, z0)], (-1, 0, 0))
    K.face("lo", SILVER, [(x, y0, z0), (x, y1, z1), (x - t, y1, z1), (x - t, y0, z0)], (0, 0, 1))
    K.face("lo", SILVER, [(x, y1, PH), (x - t, y1, PH), (x - t, y1, z1), (x, y1, z1)], (0, 1, 0))
    K.face("lo", SILVER, [(1.0, y0, ROOF), (x, y0, ROOF), (x, y0, z0), (1.0, y0, z0)], (0, -1, 0))
    K.poly("lo", ROOFM, [(1.0, y0), (x - t, y0), (x - t, y1), (1.0, y1)], 36.1)
    for w in ak.walls(SPINE):
        if w.L > 50:                                                      # louvre band [inferred]
            w.box(K, "hi", MECH, 8.0, w.L - 8.0, PH - 3.2, PH - 0.8, 0, 0.12)
    chimney(K, [(-14.2, -29.6), (-10.4, -29.6), (-10.4, -25.4), (-14.2, -25.4)], 43.2, 0)
    chimney(K, [(-6.0, 19.6), (-2.0, 19.6), (-2.0, 28.2), (-6.0, 28.2)], 43.3, 2)     # N one: glass end [inferred]
    ak.prism(K, mk.rect(-16.8, -21.6, 1.8, 1.4), 36.3, 37.3, DARK, DARK, tag="hi")    # vent hood [seen d138, lidar]
    for c, s in (((7.0, 0.0), (4.0, 6.0)), ((7.5, -14.0), (3.0, 3.0)), ((-15.0, 5.0), (5.0, 3.5)),
                 ((-15.0, 15.0), (3.0, 3.0))):                          # rooftop units [inferred]
        ak.prism(K, mk.rect(*c, *s), ROOF, ROOF + 1.8, MECH, MECH, tag="hi")


def wing(K):
    """W wing, 2 tall storeys: glazed S diagonal face [seen sv 2026], silver elsewhere [inferred]."""
    ring = mk.ring(WWING)
    for i, w in enumerate(ak.walls(ring)):
        if i == 0:                                                       # shared with the tower
            continue
        if w.L > 30 and w.n[1] < 0:
            # pale plinth, glass to a thin dark cap, pairs of close transoms [seen sv_W 2026-07]
            with K.tinted(SILL):
                w.quad(K, "lo", WHITE, 0, w.L, 0, 0.6)
            with K.tinted((1, 0.96, 1)):                                  # bluer than the tower glass [seen sv_W 2026-07]
                ak.curtain(K, w, 0.6, WING_TOP - 0.1, GLASS, MULL, mullion=1.6, transoms=[2.6, G - 0.1, G + 0.6, 9.2, 9.9])
            w.box(K, "md", DARK, 0, w.L, WING_TOP - 0.3, WING_TOP - 0.12, 0, 0.25)
        elif abs(w.t[0]) > 0.5 and min(w.a[0], w.a[0] + w.t[0] * w.L) < BRIDGE[1]:   # N face, S diagonal
            u0, u1 = sorted((x - w.a[0]) / w.t[0] for x in BRIDGE[:2])
            w.quad(K, "lo", SILVER, 0, u0, 0, WING_TOP)
            w.quad(K, "lo", SILVER, u0, u1, BRIDGE[2], WING_TOP)
            w.quad(K, "lo", SILVER, u1, w.L, 0, WING_TOP)
        else:
            w.quad(K, "lo", SILVER, 0, w.L, 0, WING_TOP)
    x0, x1, soffit = BRIDGE
    ys = [18.6 + (x + 67.0) * (16.3 - 18.6) / 8.6 for x in (x0, x1)]   # S diagonal at the cut lines
    ak.Wall((x0, ys[0]), (x0, 22.1)).quad(K, "lo", SILVER, 0, 22.1 - ys[0], 0, soffit)
    ak.Wall((x1, 22.1), (x1, ys[1])).quad(K, "lo", SILVER, 0, 22.1 - ys[1], 0, soffit)
    K.poly("lo", SILVER, [(x0, ys[0]), (x1, ys[1]), (x1, 22.1), (x0, 22.1)], soffit, up=False)
    ak.parapet(K, ring, WING, WING_TOP - WING, SILVER, MULL, ROOFM)


def slot(K, w, u0, u1):
    """Full-height glass slot, 0.2 m proud: grey-blue panel on top, pale green glass, clear glass with two bars,
    a blue-grey ledge, clear glass, white sill [seen sv_SE_a, sv_SE20 2026-06]."""
    zs = [BASE, -1.15, 1.4, 3.5, 6.2, WEDGE_TOP]
    for za, zb, mat, tint in zip(zs, zs[1:], (WHITE, GLASS, GLASS, GLASS, WHITE),
                                 (SILL, (0.7, 0.8, 0.74), (0.7, 0.8, 0.74), (0.88, 1, 0.93), (0.6, 0.68, 0.76))):
        with K.tinted(tint):
            w.box(K, "lo", mat, u0, u1, za, zb, 0, 0.2)
    for z in (1.4, 6.2, WEDGE_TOP):
        w.box(K, "md", DARK, u0 - 0.04, u1 + 0.04, z - 0.05, z + 0.05, 0, 0.3)
    for z in (-1.15, 2.4, 2.9, 3.5, 6.7):
        w.box(K, "md", MULL, u0, u1, z - 0.03, z + 0.03, 0.2, 0.26)
    for u in (u0 + 0.04, u1 - 0.04):
        w.box(K, "md", MULL, u - 0.04, u + 0.04, BASE, WEDGE_TOP - 0.05, 0.2, 0.28)


def wedge(K):
    """E lecture wedge: buff split-face block; S side with four glass slots at the step corners and a bay of
    silver panels between two of them [seen sv_SE_a, sv_SE20 2026-06; d139, badger]."""
    ring = mk.ring(EWEDGE)
    for i, w in enumerate(ak.walls(ring)):
        if i == len(ring) - 1:                                           # shared with the tower
            continue
        x = round(w.a[0], 1) if w.n[1] < -0.9 else None
        slots, metal = {21.7: ([(0.15, 1.6)], None), 28.4: ([(0.1, 1.2), (8.7, 10.1)], (1.2, 8.7)),
                        38.6: ([(4.7, 6.55)], None)}.get(x, ([], None))
        if w.n[1] > 0.5 and w.L > 2:
            ak.curtain(K, w, BASE, WEDGE - 0.6, GLASS, MULL, mullion=1.6, transoms=[2.0])
            w.quad(K, "lo", SILVER, 0, w.L, WEDGE - 0.6, WEDGE_TOP)
        elif metal:
            w.quad(K, "lo", BLOCK, 0, metal[0], BASE, WEDGE_TOP)
            with K.tinted((0.8, 0.79, 0.76)):                             # smooth grey-beige panels, 1.25 x 1.5 m
                w.quad(K, "lo", WHITE, *metal, BASE, WEDGE_TOP)
            m0, m1 = metal
            with K.tinted((0.5, 0.49, 0.47)):
                for j in range(1, 6):
                    u = m0 + j * (m1 - m0) / 6
                    w.quad(K, "hi", WHITE, u - 0.012, u + 0.012, BASE, WEDGE_TOP - 0.1, 0.03)
                    w.quad(K, "hi", WHITE, m0, m1, BASE + 1.5 * j - 0.012, BASE + 1.5 * j + 0.012, 0.025)
            w.quad(K, "lo", BLOCK, metal[1], w.L, BASE, WEDGE_TOP)
        else:
            w.quad(K, "lo", BLOCK, 0, w.L, BASE, WEDGE_TOP)
        for s in slots:
            slot(K, w, *s)
    ak.parapet(K, ring, WEDGE, WEDGE_TOP - WEDGE, BLOCK, MULL, ROOFM)
    ak.prism(K, mk.rect(18.0, -20.6, 4.5, 2.4), WEDGE, WEDGE + 1.2, SILVER, MECH, tag="hi")   # roof unit [seen sv_SE_a, lidar]
    tip = mk.ring(ETIP)
    for w in ak.walls(tip):
        if w.n[0] > -0.7:                                                # W side is inside the wedge
            doors = {(0.0, -1.0): 3.3, (0.0, 1.0): 5.5}.get((round(w.n[0]), round(w.n[1])))  # S, N faces
            if doors is None:
                w.quad(K, "lo", BLOCK, 0, w.L, BASE, 3.5)
                continue
            u0, u1 = doors - 1.0, doors + 1.0                            # [OSM nodes 57.4, -13.0 / -6.9; look inferred, doors not visible in sv_SE 2026-06: unconfirmed; wall tan stone block [seen sv_SE_a]]
            w.quad(K, "lo", BLOCK, 0, u0, BASE, 3.5)
            w.quad(K, "lo", BLOCK, u1, w.L, BASE, 3.5)
            w.quad(K, "lo", BLOCK, u0, u1, 2.6, 3.5)
            ak.entrance(K, w, u0, u1, z=BASE + 0.05, doors=2, leaf=0.9, head=2.3, top=2.6, recess=0.3,
                        glass=GLASS, frame=MULL, wall=BLOCK, stone=SILVER)
    K.poly("lo", ROOFM, tip, 3.5)


def build():
    K = ak.Kit()
    K.tint[ROOFM] = (0.92, 0.9, 0.86)
    K.tint[GLASS] = (0.92, 1.0, 0.97)                        # grey-green tower glass [seen sv_N_door 2026-07, d155]
    K.tint[BLOCK] = (0.95, 0.96, 1.0)                        # pale buff split-face block [seen sv_SE20 2026-06]
    tower(K)
    roof(K)
    wing(K)
    wedge(K)
    # The lo tier has three materials: its roofs borrow the pale stone, darkened to the mean colour of the gravel.
    faces, cols = K.parts.pop(("lo", ROOFM)), K.cols.pop(("lo", ROOFM))
    K.parts["md", ROOFM], K.cols["md", ROOFM] = faces, cols
    K.parts["lo_only", ROOFM], K.cols["lo_only", ROOFM] = list(faces), [(0.7, 0.72, 0.81)] * len(faces)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Information and Communications Technology", storeys=N)


if __name__ == "__main__":
    main()
