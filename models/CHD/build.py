"""CHD (Craigie Hall Block D) exterior with real depth and library PBR materials
(models/_tools/REMODEL.md). References and [seen]/[plan]/[lidar]/[inferred] notes: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/CHD/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: CHD.blend, CHD.glb (hi), CHD_md.glb, CHD_lo.glb, meta.json, renders/.

Slab in the Craigie Hall bay (window field, rib, aggregate field, rib), tall F06 windows under projecting blocks, two glass
stairs, a brown shaft over the CHC roof and the split-stone tower [seen Street View May 2026, commons_1 2016, aerial 2026].
"""

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                         # committable reference photos in refs/

# Frame: no OSM ring for the block, so the origin is the centroid of the CHD plan outlines.
# z 0 = F01 floor = 1108.7 m asl (data/floor_levels.json), 1.6 m above the LiDAR datum.
# Geometry is laid out in slab coordinates: u along the slab (29.5 deg north of east, SW -> NE),
# v across it (towards NNW). The rotation keeps CCW rings CCW.
AXIS = math.radians(29.5)
_C, _S = math.cos(AXIS), math.sin(AXIS)


def xy(u, v):
    return (u * _C - v * _S, u * _S + v * _C)


def W(a, b):
    return ak.Wall(xy(*a), xy(*b))


def R(pts):
    return [xy(*p) for p in pts]


# ------------------------------------------------------------------ cameras ----
# ref1_jgcab: CHC's SE-face window columns at its coping (13.4 m) and at grade, shifted into the
# CHD frame, plus the P1 top corners and the slab's east fascia corner. mk.fit_camera on the
# coplanar CHC points alone lands too far SW (P1 too small); this is a local scipy fit
# (yaw/pitch/lens, roll 0) over all 13 points, rms 3.3 px. Extra points (u, v, z) -> px:
# P1 (19.8, -1, 30.2) -> (310, 437), (28.1, -1, 30.2) -> (400, 424); fascia (20.1, -8.15, 26.2) -> (306, 447).
CHC_D = (34.11, 27.93)
_CS, _CAX = (-8.027, -23.755), (0.869, 0.495)
_CU = [2.355 + 3.05 * k for k in range(5)]
_REF1_PX = [(369.5, 566.5), (404, 567.5), (436.5, 567), (475.5, 566.5), (511.5, 565.5),
            (373, 745), (411.5, 745), (452, 746.5), (491.5, 748), (537.5, 750)]
_REF1_W = [(_CS[0] + _CAX[0] * u + CHC_D[0], _CS[1] + _CAX[1] * u + CHC_D[1], z)
           for z in (13.4, 0.0) for u in _CU]
CAMERAS = {
    "ref1_jgcab": (((70.97, -37.91, 3.33), (36.34, -8.68, 24.45), 39.6), (614, 768)),
}
# Street View (UC Geospatial photospheres, May 2026), 1280 x 800 screenshots; z = LiDAR ground + 2.5.
VIEWS = {
    "sv_se": ak.sv_cam(-1.48, -28.8, 1.1, 345, 10, 75, (1280, 800)),
    "sv_east": ak.sv_cam(55.1, -8.8, 1.1, 289, 10, 80, (1280, 800)),   # pano yaw off ~11 deg
    "sv_se_mid": ak.sv_cam(-1.48, -29.0, 1.1, 335, 0, 80, (1280, 577)),
    "sv_east_b": ak.sv_cam(55.06, -8.85, 1.1, 289, 0, 80, (1280, 577)),
    "sv_wcore_a": ak.sv_cam(-29.85, -37.5, 1.1, 0, 0, 80, (1280, 577)),
    "commons_1": (((57.4, -28.0, 0.9), (29.0, -2.0, 15.5), 38.0), (768, 960)),   # commons_craigie_hall-1.jpg, by hand
    "sv_door": ak.sv_cam(30.19, -3.44, 1.1, 330, -5, 40, (1280, 800)),   # @51.0764172,-114.1291866,40y,330h,85t
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 280.0), (768, 768)),   # 90 m square, Esri crop
}
LO_MERGE = {"cf_trim_white": "cf_stucco", "cf_sandstone": "cf_stucco", "cf_mullion_black": "cf_glass_clear",
            "cf_rooftop_mech": "cf_roof_grey"}

# -------------------------------------------------------------------- BUILD ----
PANEL, WHITE, STONE = "cf_stucco", "cf_trim_white", "cf_sandstone"
GLASS, BLACK = "cf_glass_clear", "cf_mullion_black"
ROOF_M, MECH = "cf_roof_grey", "cf_rooftop_mech"

# Craigie Hall precast, same values in CHC and CHD [seen sv May 2026]: rib 0.32 m every half bay of 3.05 m.
BAY, RIB, RIB_D, REVEAL = 3.05, 0.32, 0.3, 0.12
CREAM = (1.0, 0.985, 0.9)       # on WHITE: ribs, coping [photo sun 238,242,208]
FOOT = (0.88, 0.87, 0.78)       # on WHITE: concrete plinth
AGG = (0.86, 0.85, 0.76)        # on PANEL: exposed aggregate, grey-beige [photo sun 176,169,131 to 211,212,179]
PANE, DARK = (0.95, 0.92, 0.84), (0.36, 0.38, 0.38)   # on GLASS: pale blinds behind the sashes; dark panes

ST = 4.35                        # storey: roof deck 26.0 / 6 [lidar]; CHC uses the same 4.35 [CHC fit]
ZF = [ST * i for i in range(7)]
ROOF = 26.0                      # gravel roof deck [lidar 27.6 above datum]
TOP = 26.6                       # parapet / tooth tops [inferred]
TEETH = (25.25, TOP - 0.02, 0.7) # aggregate block over every field: bottom, top, depth [seen commons_1 2016, sv_east 2026]
TALL = (22.4, 25.25)             # F06: dark window nearly a storey high in every half bay [seen, same photos]
BELOW = -1.8                     # SE ground is 1.6 m under F01 [lidar]; walls run a little lower
ROWS = [(ST * i + 1.5, ST * i + 3.3) for i in range(5)]    # sash sill, head F01-F05 [measured on sv_se_mid]
LEDGES = [ST * i + 0.2 for i in range(1, 5)]               # half way between two window rows [seen sv_se_mid]
FOOT_TOP = -0.1                  # plinth top [measured on sv_se_mid]

# Slab: wall plane v -7.65 (SE) / 5.95 (NW), ribs proud of it, 3.05 m bay [plan]
U_W, U_E = -21.3, 20.1
V_S, V_N = -7.65, 5.95
SE_COLS = [-18.85 + BAY * k for k in range(13)]        # window columns [plan F01 saw-tooth; the 13th seen commons_1]
NW_COLS = [-15.8 + BAY * k for k in range(12)]         # [plan F04 saw-tooth, approx.]

# West core (glass stair on its SE face) [plan F04, seen SV]; west face 5 cm short of CHE.
U_WW, V_WS, V_WN, U_WB = -25.65, -4.3, 9.3, -18.6
U_VEST, V_VEST = -21.1, 12.3     # F01 vestibule NW of the core [plan F01]

# East core: glass stair on the SE face, stone behind; F04-F06 overhang over the CHC roof and the
# P1 stone tower above [plan F04/P1, seen SV, ref1, fl]. East line stays 5+ cm off CHC.
E_SE, E_NE = (24.66, -7.1), (24.30, 7.65)
V_STAIR, V_P1S, V_CORE_N = -7.1, -1.0, 7.65
U_CORE_W, U_P1E = 19.8, 28.1
OVER_Z0 = 12.4                   # overhang walls start under the CHC roof deck (12.7 in this frame): no gap
P1_ROOF, P1_TOP = 29.9, 30.2     # [lidar 31.8-31.9 above datum]

V_SHAFT, U_SHAFT = -4.0, 27.9    # front of the shaft beside the stair, over the CHC roof [aerial 2026, seen sv_east]

TOWER = (0.93, 0.92, 0.88)       # on STONE: coursed split stone of the tower [seen sv_east 2026]
CORE_W = (0.88, 0.87, 0.86)       # on STONE: west core end wall [seen sv_wcore_a 2026, sun 165,155,122]
JAMB = (0.82, 0.81, 0.74)        # on STONE: stair jambs [seen sv_stair_door_zoom 2026, sun 149,137,103]
BROWN = (0.42, 0.35, 0.29)       # on STONE: dark side wall of the stair [seen sv_east 2026]
SHAFT = (0.43, 0.36, 0.28)       # on PANEL: dark brown shaft panel [seen sv_east 2026]
SPANDREL = (0.56, 0.62, 0.57)    # on WHITE: pale grey-green rows of the stair glazing [seen sv_east 2026]
DOOR = (0.8, 0.82, 0.83)         # on WHITE: grey aluminium door frames [seen sv_stair_door_zoom]
CREAM_T, TOWER_T = (WHITE, CREAM), (STONE, TOWER)


# Entrances (OSM nodes in data/osm_paths.json, within ~3 m of the plan walls; no photo shows a door):
#  ent_NW: F01 vestibule NW front, OSM node (-24.8, -3.2) {entrance: yes} [position inferred: the node
#          sits on the core line, the vestibule front is the only F01 wall facing out; look inferred]:
#          2 leaves + sidelights, transom, silver frames, cream piers.
#  ent_SE: east glass stair SE face, OSM node (22.8, 4.8) {permissive, hinged, level 0} [seen sv 2026-07
#          sv_stair_door_zoom]: 3 leaves (single + pair), silver/grey frames, sidelights both sides, 3-pane
#          transom, flat grey lintel then dark glazing, stone jambs, low black rails both sides [seen sv 2026-07].
#          Sloped paved landing and rail run lengths [inferred]; the ground plane hides the 1.6 m drop.
#  ent_NE: NE F01 bump NW face, OSM node (15.3, 18.4) {permissive, hinged, level 0} [look inferred]:
#          single leaf, stone surround.
# Other OSM nodes within 60 m belong to CHE/CHC/CHF.
_VW = ak.walls(R([(-25.65, 9.3), (-21.1, 9.3), (-21.1, 12.3), (-25.65, 12.3)]))[2]
_ST = W((20.1, -7.1), (24.66, -7.1))
_NB = ak.walls(R([(19.9, 7.65), (24.3, 7.65), (24.3, 8.9), (19.9, 8.9)]))[2]


def eye(w, u, out, du, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), 24.0), (1024, 640))


CAMERAS |= {"ent_NW": eye(_VW, 2.275, 10.0, -2.0), "ent_SE": eye(_ST, 2.28, 10.0, 2.0),
            "ent_NE": eye(_NB, 2.4, 8.0, 2.0)}

HALVES = sorted(ZF[1:6] + [z + ST / 2 for z in ZF[:6]])   # transoms: floors and mid-storeys


def e_at(v):
    return E_SE[0] + (E_NE[0] - E_SE[0]) * (v - E_SE[1]) / (E_NE[1] - E_SE[1])


def within(zs, z0, z1):
    return [z for z in zs if z0 + 0.1 < z < z1 - 0.1]


def bays(K, w, cols, rows, z0, top, ledges, tall=None):
    """Craigie Hall precast (CHC, CHD draw it the same): cream ribs every half bay, window fields at `cols` with a
    white-framed sash (one horizontal meeting rail) per `rows`, windowless aggregate fields with a ledge per storey
    between them. tall = (sill, head): one more dark window in every field [seen sv 2026]."""
    edges = [RIB / 2, w.L - RIB / 2]
    edges += [e for c in cols for e in (c - BAY / 4, c + BAY / 4) if 0.5 < e < w.L - 0.5]
    edges = sorted(edges)
    with K.tinted(CREAM):
        for e in edges:
            w.box(K, "lo", WHITE, e - RIB / 2, e + RIB / 2, z0, top, -REVEAL, RIB_D)
    for p, q in zip(edges, edges[1:]):
        a, b = p + RIB / 2, q - RIB / 2
        win = any(p < c < q for c in cols)
        ops = ([(*r, False) for r in rows] if win else []) + ([(*tall, True)] if tall else [])
        with K.tinted(AGG):
            for za, zb in zip([z0] + [o[1] for o in ops], [o[0] for o in ops] + [top]):
                w.quad(K, "lo", PANEL, a, b, za, zb)
            if not win:
                for z in ledges:
                    w.box(K, "md", PANEL, a, b, z, z + 0.12, 0, 0.09)
        for s, h, dark in ops:
            window(K, w, a, b, s, h, dark)


def window(K, w, a, b, s, h, dark=False):
    """Sash that fills the field a..b between two ribs (the ribs are its jambs)."""
    P, d, f, o = w.p, -REVEAL, 0.05 if dark else 0.08, 0.04 - REVEAL
    with K.tinted(DARK if dark else PANE):
        w.quad(K, "lo_only", GLASS, a, b, s, h)
        w.quad(K, "md", GLASS, a, b, s, h, o=d)
    with K.tinted(AGG):
        K.face("md", PANEL, [P(a, 0, h), P(b, 0, h), P(b, d, h), P(a, d, h)], (0, 0, -1))
    K.face("md", WHITE, [P(a, 0, s), P(b, 0, s), P(b, d, s), P(a, d, s)], (0, 0, 1))
    for u0, u1, za, zb in ((a, a + f, s, h), (b - f, b, s, h), (a + f, b - f, s, s + f), (a + f, b - f, h - f, h)):
        w.quad(K, "md", WHITE, u0, u1, za, zb, o=o)
    if not dark:
        m = (s + h) / 2
        w.box(K, "hi", WHITE, a + f, b - f, m - 0.04, m + 0.04, d, o + 0.02)
        w.box(K, "hi", WHITE, a, b, s - 0.07, s, 0, 0.05)


def plinth(K, w, z0, z1, out, wins=()):
    """Cream concrete foot, `out` m proud of the wall, with basement windows (u0, u1) under its lip [seen sv 2026]."""
    p = ak.Wall(w.p(0, out, 0)[:2], w.p(w.L, out, 0)[:2])
    with K.tinted(FOOT):
        ak.punched(K, p, z0, z1, WHITE, [(a, b, z1 - 0.75, z1 - 0.2) for a, b in wins], GLASS, depth=0.2)
        P = w.p
        K.face("lo", WHITE, [P(0, 0, z1), P(w.L, 0, z1), P(w.L, out, z1), P(0, out, z1)], (0, 0, 1))
        for u, s in ((0, -1), (w.L, 1)):
            K.face("lo", WHITE, [P(u, 0, z0), P(u, out, z0), P(u, out, z1), P(u, 0, z1)], (w.t[0] * s, w.t[1] * s, 0))


def stones(K, w, tint, u0, u1, z0, z1, n, size, seed):
    """n stones standing 3-7 cm out of a stone wall, each in its own shade; size = (min, max) width, (min, max) height."""
    rnd = random.Random(seed)
    (wa, wb), (ha, hb) = size
    for _ in range(n):
        a, b = rnd.uniform(wa, wb), rnd.uniform(ha, hb)
        u, z, s = rnd.uniform(u0, u1 - a), rnd.uniform(z0, z1 - b), rnd.uniform(0.78, 1.08)
        with K.tinted(tuple(min(1.0, c * s) for c in tint)):
            w.box(K, "hi", STONE, u, u + a, z, z + b, 0, rnd.uniform(0.03, 0.07))


def slab_face(K, w, cols, basement):
    """Slab face: Craigie bays F01-F05, tall F06 windows, aggregate blocks as the roof edge, concrete foot."""
    bays(K, w, cols, ROWS, FOOT_TOP, TEETH[0], LEDGES, tall=TALL)
    edges = sorted([RIB / 2, w.L - RIB / 2] + [e for c in cols for e in (c - BAY / 4, c + BAY / 4)])
    with K.tinted(AGG):
        for a, b in zip(edges, edges[1:]):
            w.box(K, "lo", PANEL, a + 0.1, b - 0.1, TEETH[0], TEETH[1], 0, TEETH[2])
    with K.tinted(CREAM):                                      # rib heads in the gaps between the blocks
        w.box(K, "lo", WHITE, 0, w.L, TEETH[0], TOP - 0.04, 0, RIB_D)
        w.box(K, "md", WHITE, 0, w.L, TALL[0] - 0.14, TALL[0] - 0.01, 0, RIB_D - 0.03)
    plinth(K, w, BELOW, FOOT_TOP, 0.4, [(c - 0.5, c + 0.5) for c in cols] if basement else ())


def stone_wall(K, w, z0, z1, u0=0.0, u1=None, tint=TOWER):
    with K.tinted(tint):
        w.quad(K, "lo", STONE, u0, w.L if u1 is None else u1, z0, z1)


def glazing(K, w, u0, u1, z0, z1, mullions, transoms, pale=(), bar=0.07):
    """Dark stair glazing in the wall plane; the transom rows whose lower edge is in `pale` are grey-green spandrels."""
    zs = [z0, *transoms, z1]
    for za, zb in zip(zs, zs[1:]):
        lit = za in pale
        with K.tinted(SPANDREL if lit else DARK):
            w.quad(K, "lo", WHITE if lit else GLASS, u0, u1, za, zb)
    for u in (u0 + bar / 2, *mullions, u1 - bar / 2):
        w.box(K, "md", WHITE, u - bar / 2, u + bar / 2, z0, z1, 0, 0.1)
    for z in (z0 + bar / 2, *transoms, z1 - bar / 2):
        w.box(K, "md", WHITE, u0, u1, z - bar / 2, z + bar / 2, 0, 0.08)


def stair_wall(K, w, jamb, mat, tint, z0, z1):
    """Solid jambs, base and head around a stair's glazing (u jamb..L - jamb, z0..z1)."""
    with K.tinted(tint):
        w.quad(K, "lo", mat, 0, jamb, BELOW, TOP)
        w.quad(K, "lo", mat, w.L - jamb, w.L, BELOW, TOP)
        w.quad(K, "lo", mat, jamb, w.L - jamb, BELOW, z0)
        w.quad(K, "lo", mat, jamb, w.L - jamb, z1, TOP)


def east_stair(K):
    """Glass stair on the SE face with the main door: one mullion near the W side, rows of dark glass and pale
    spandrels by turns [seen sv_east 2026, commons_1 2016]."""
    w, jamb, door = W((U_E, V_STAIR), E_SE), 0.5, 3.0
    stair_wall(K, w, jamb, STONE, JAMB, 0.0, 26.1)
    stones(K, w, JAMB, w.L - jamb + 0.06, w.L, 0, 13.0, 60, ((0.2, 0.42), (0.06, 0.16)), 6)    # ledge stone [seen]
    pale = [23.05 - 4.3 * k for k in range(5)]
    glazing(K, w, jamb, w.L - jamb, door, 26.1, [jamb + 0.95], sorted(pale + [z + 1.75 for z in pale]),
            [z for k, z in enumerate(pale) if k != 1])          # the second row from the top is dark glass in 2026
    ak.entrance(K, w, jamb, w.L - jamb, doors=3, head=2.4, top=door, recess=0.3, glass=GLASS, frame=(WHITE, DOOR),
                wall=(STONE, JAMB), stone=(STONE, JAMB))
    for u in (jamb + 0.1, w.L - jamb - 0.1):                    # low black rails each side of the landing [seen sv]
        w.box(K, "hi", BLACK, u - 0.025, u + 0.025, 0.85, 0.9, 0.5, 2.5)
        for o in (0.5, 1.5, 2.45):
            w.box(K, "hi", BLACK, u - 0.025, u + 0.025, 0.0, 0.9, o, o + 0.05)


def shaft(K, a):
    """Shaft E of the stair, over the CHC roof: aggregate strip, projecting dark brown panel, cream strip [seen sv_east]."""
    f = W(a, (U_SHAFT, V_SHAFT))
    e = W((U_SHAFT, V_SHAFT), (U_SHAFT, V_P1S))
    with K.tinted(AGG):
        f.quad(K, "lo", PANEL, 0, 1.6, OVER_Z0, TOP)
        e.quad(K, "lo", PANEL, 1.9, e.L, OVER_Z0, TOP)
    with K.tinted(CREAM):
        f.box(K, "md", WHITE, 1.45, 1.6, OVER_Z0, TOP - 0.05, 0, 0.1)
        e.box(K, "md", WHITE, 1.9, 2.05, OVER_Z0, TOP - 0.05, 0, 0.1)
        e.box(K, "md", WHITE, e.L - 0.15, e.L, OVER_Z0, TOP - 0.05, 0, 0.1)
    with K.tinted(SHAFT):
        f.quad(K, "lo", PANEL, 1.6, f.L, OVER_Z0, TOP)
        e.quad(K, "lo", PANEL, 0, 1.9, OVER_Z0, TOP)


def build():
    K = ak.Kit()
    K.tint[ROOF_M] = (1.0, 0.98, 0.94)                          # grey gravel [aerial 2026]

    # Slab faces [plan; SE seen sv 2026; NW: teeth seen aerial 2026, the bays inferred from the SE face].
    slab_face(K, W((U_W, V_S), (U_E, V_S)), [c - U_W for c in SE_COLS], True)
    slab_face(K, W((U_CORE_W, V_N), (U_WB, V_N)), [U_CORE_W - c for c in reversed(NW_COLS)], False)
    with K.tinted(CREAM):                                       # slab ends, NW bump of the west core
        W((U_W, V_WS), (U_W, V_S)).quad(K, "lo", WHITE, 0, V_WS - V_S, BELOW, TOP)
        W((U_E, V_S), (U_E, V_STAIR)).quad(K, "lo", WHITE, 0, V_STAIR - V_S, BELOW, TOP)
        W((U_WB, V_N), (U_WB, V_WN)).quad(K, "lo", WHITE, 0, V_WN - V_N, BELOW, TOP)

    # West core: glass stair on the SE face [seen sv_se_mid], split-stone W end wall with a cream strip at its NW
    # corner [seen sv_wcore_a 2026], cream NW face [inferred].
    ws = W((U_WW, V_WS), (U_W, V_WS))
    stair_wall(K, ws, 0.45, *CREAM_T, 0.0, 25.2)
    glazing(K, ws, 0.45, ws.L - 0.45, 0.0, 25.2, [0.45 + 1.15 * k for k in (1, 2)], within(HALVES, 0.0, 25.2))
    ww = W((U_WW, V_WN), (U_WW, V_WS))
    stone_wall(K, ww, BELOW, TOP, 1.5, ww.L, CORE_W)
    stones(K, ww, CORE_W, 1.5, ww.L, 7.5, TOP - 0.1, 160, ((0.4, 1.3), (0.12, 0.25)), 1)
    wn = W((U_WB, V_WN), (U_WW, V_WN))
    vest = R([(U_WW, V_WN), (U_VEST, V_WN), (U_VEST, V_VEST), (U_WW, V_VEST)])
    vw = ak.walls(vest)                                         # F01 vestibule [plan F01]: glazed NW front [inferred]
    with K.tinted(CREAM):
        ww.quad(K, "lo", WHITE, 0, 1.5, BELOW, TOP)
        wn.quad(K, "lo", WHITE, 0, wn.L, BELOW, TOP)
        vw[1].quad(K, "lo", WHITE, 0, vw[1].L, BELOW, 4.0)
        vw[3].quad(K, "lo", WHITE, 0, vw[3].L, BELOW, 4.0)
        vw[2].quad(K, "lo", WHITE, 0, vw[2].L, BELOW, 0.0)
        vw[2].quad(K, "lo", WHITE, 0, vw[2].L, 3.3, 4.0)
        vw[2].quad(K, "lo", WHITE, 0, 0.35, 0.0, 3.3)           # piers either side of the entrance hole
        vw[2].quad(K, "lo", WHITE, vw[2].L - 0.35, vw[2].L, 0.0, 3.3)
        ak.parapet(K, vest, 3.7, 0.3, WHITE, WHITE, ROOF_M)
    ak.entrance(K, vw[2], 0.35, vw[2].L - 0.35, doors=2, head=2.4, top=3.3, recess=0.3, glass=GLASS,
                frame=(WHITE, DOOR), wall=CREAM_T, stone=CREAM_T)

    # East core: glass stair with its dark side wall, shaft over the CHC roof [seen sv_east 2026, commons_1].
    east_stair(K)
    side = (e_at(V_SHAFT), V_SHAFT)
    stone_wall(K, W(E_SE, side), BELOW, TOP, tint=BROWN)
    stone_wall(K, W(side, E_NE), BELOW, OVER_Z0 + 0.3)          # behind CHC (hidden)
    shaft(K, side)
    # Stone tower: E face with a dark vertical joint [seen commons_1, sv_east]; NW face with a full-height glass
    # strip [seen fl 2011].
    te = W((U_P1E, V_P1S), (U_P1E, V_CORE_N))
    stone_wall(K, te, OVER_Z0, P1_TOP)
    stone_wall(K, W((U_SHAFT, V_P1S), (U_P1E, V_P1S)), OVER_Z0, ROOF)
    stones(K, te, TOWER, 0, 5.2, 14.0, P1_TOP - 0.3, 130, ((0.5, 1.6), (0.12, 0.25)), 2)
    stones(K, te, TOWER, 5.8, te.L, 14.0, P1_TOP - 0.3, 65, ((0.5, 1.6), (0.12, 0.25)), 3)
    te.quad(K, "md", BLACK, 5.3, 5.65, OVER_Z0, P1_TOP - 0.3, o=0.02)
    wcn = W((U_P1E, V_CORE_N), (U_CORE_W, V_CORE_N))
    g0, g1, gz0, gz1 = wcn.L - 3.8, wcn.L - 0.8, 4.4, 29.0      # strip at u 20.6..23.6
    stone_wall(K, wcn, OVER_Z0, P1_TOP, 0, U_P1E - E_NE[0])
    stone_wall(K, wcn, BELOW, P1_TOP, U_P1E - E_NE[0], g0)
    stone_wall(K, wcn, BELOW, P1_TOP, g1, wcn.L)
    stone_wall(K, wcn, BELOW, gz0, g0, g1)
    stone_wall(K, wcn, gz1, P1_TOP, g0, g1)
    glazing(K, wcn, g0, g1, gz0, gz1, [(g0 + g1) / 2], within(HALVES + [ROOF, 27.5], gz0, gz1))
    stone_wall(K, W((U_CORE_W, V_CORE_N), (U_CORE_W, V_N)), BELOW, P1_TOP)
    stone_wall(K, W((U_CORE_W, V_N), (U_CORE_W, V_P1S)), ROOF, P1_TOP)
    # SE face above the roof: plant louvre of dark vertical fins, a little higher than the stone [seen commons_1, sv_east].
    p1s = W((U_CORE_W, V_P1S), (U_P1E, V_P1S))
    stone_wall(K, p1s, ROOF, P1_TOP)
    for u0, u1, seed in ((0, 1.9, 4), (5.2, p1s.L, 5)):
        stones(K, p1s, TOWER, u0, u1, TOP, P1_TOP - 0.3, 22, ((0.5, 1.5), (0.12, 0.25)), seed)
    with K.tinted((0.45, 0.36, 0.3)):
        p1s.box(K, "md", MECH, 2.0, 5.1, ROOF, P1_TOP + 0.1, 0, 0.1)
        ak.piers(K, ak.Wall(p1s.p(0, 0.1, 0)[:2], p1s.p(p1s.L, 0.1, 0)[:2]), [2.1 + 0.18 * k for k in range(17)], 0.07,
                 ROOF, P1_TOP + 0.35, 0.25, MECH, tag="hi")
    p1 = R([(U_CORE_W, V_P1S), (U_P1E, V_P1S), (U_P1E, V_CORE_N), (U_CORE_W, V_CORE_N)])
    with K.tinted(TOWER):
        ak.parapet(K, p1, P1_ROOF, P1_TOP - P1_ROOF, STONE, STONE, ROOF_M, t=0.25)

    # Main roof: gravel inside a cream coping [aerial 2026]; one ring for slab, cores, stair and shaft.
    roof = R([(U_W, V_S), (U_E, V_S), (U_E, V_STAIR), E_SE, side, (U_SHAFT, V_SHAFT), (U_SHAFT, V_P1S),
              (U_CORE_W, V_P1S), (U_CORE_W, V_N), (U_WB, V_N), (U_WB, V_WN), (U_WW, V_WN), (U_WW, V_WS), (U_W, V_WS)])
    with K.tinted(CREAM):
        ak.parapet(K, roof, ROOF, TOP - ROOF, WHITE, WHITE, ROOF_M)
        # Long glazed ridge strip on the slab roof, SE of the centre line, framed by cross bars [aerial 2026].
        ak.skylight(K, R([(-13.0, -2.7), (16.5, -2.7), (16.5, -1.3), (-13.0, -1.3)]), ROOF, 0.45, GLASS, WHITE)
        sw = W((-13.0, -2.7), (16.5, -2.7))
        for k in range(1, 20):
            u = k * sw.L / 20
            sw.box(K, "hi", WHITE, u - 0.12, u + 0.12, ROOF + 0.44, ROOF + 0.52, -1.4, 0, back=True)
    # NE F01 bump on the east core [plan F01].
    nb = R([(U_CORE_W + 0.1, V_CORE_N), (E_NE[0], V_CORE_N), (E_NE[0], 8.9), (U_CORE_W + 0.1, 8.9)])
    for i, w in enumerate(ak.walls(nb)[1:]):
        if i != 1:
            stone_wall(K, w, BELOW, 4.2)
            continue
        a, b = 1.1, 2.7                                         # entrance hole in the NW face
        stone_wall(K, w, BELOW, 4.2, 0, a)
        stone_wall(K, w, BELOW, 4.2, b, w.L)
        stone_wall(K, w, BELOW, 0.0, a, b)
        stone_wall(K, w, 2.5, 4.2, a, b)
        ak.entrance(K, w, a, b, doors=1, head=2.3, top=2.5, recess=0.2, glass=GLASS, frame=BLACK,
                    wall=TOWER_T, stone=TOWER_T)
    K.poly("lo", ROOF_M, nb, 4.2)
    return K


def main(render=True):
    K = build()
    cams = {"overview": (ak.overview(K, 140, 28), (640, 480)), **CAMERAS}   # from the SE: street face and tower
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, cams, render, views=VIEWS,
                  name="Craigie Hall Block D", storeys=6,
                  osm_crosscheck="way/4973053 (Craigie Hall, whole complex)",
                  footprint="UCalgary plan outlines CHD F01-F06, P1 placed by data/layout.json",
                  notes="Block D only; ends 5 cm short of CHE (W) and CHC (E); the F04-F06 "
                        "overhang, shaft and P1 stand on the CHC roof (walls from 12.4 m, no soffit).")


if __name__ == "__main__":
    main()
