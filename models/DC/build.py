"""DC (Dining Centre, 1965) on the archkit pipeline. Facts and sources: refpack/REFS.md.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/DC/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: DC.blend, DC.glb (hi), DC_md.glb, DC_lo.glb, meta.json, renders/.

Frame: metres, origin = vertex-mean centroid of OSM way/25603078; z = 0 is the NW entrance grade
(LiDAR datum 1107.31 m minus 0.1). Ground by side [lidar]: N +0.4, NE +1.6, E +1.9, SE +1.7,
S +1.5, SW +1.5, W +0.5, NW 0: the render ground is flat, so doors on those sides sit at that z.

Shape [lidar 2020 + City aerial Sep 2026]: regular octagons round C, first corner at 7.5 deg.
  Upper block: seven 3.33 m bays a side; roof 8.4, coping 8.85, raised rib from each corner to the drum.
  Faces 0-4 (NE, N, NW, W, SW): white piers, gabled windows under a folded-plate eave [seen sv_W, sv_NW; hero].
  Faces 5-7 (SSW, SSE, ESE): a block 7.2 m wider, roof 7.4, stucco panel walls
  [seen sv_SSW, sv_SSE Aug 2026, sv_dock]. Loading wing with three dock doors on its N face [seen sv_dock].
Entrances (OSM nodes, ids unavailable: Overpass blocked; positions from data/osm_paths.json):
  NW main (-15.8, 30.1) + (-19.6, 27.9) entrance=main: vestibule with two door pairs [seen hero].
  N annex (2.7, 29.0) yes, hinged, wheelchair [inferred look]; link (18.4, 24.2) yes, hinged,
  wheelchair [inferred look]; S (-6.5, -35.5) yes, level 0.5, between white fins [seen sv_SSW]; SW (-29.2, -12.6)
  exit, double [inferred look]; NE emergency (20.7, 20.1) and (31.0, 6.9) private [inferred look].
  Far emergency/main nodes (20.9, 39.1), (39.2, 37.5) are on the neighbour to the N: not modelled.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
CAMERAS = {}                     # filled below (they need the wall frames)
VIEWS = {}                       # view-only photos (renders/view_only/)
LO_MERGE = {"cf_trim_dark": "cf_glass_dark", "cf_glass_clear": "cf_glass_dark", "cf_rooftop_mech": "cf_roof_grey"}

GLASS, CLEAR, WHITE, DARK = "cf_glass_dark", "cf_glass_clear", "cf_trim_white", "cf_trim_dark"
WALL = WHITE                    # smooth painted stucco: cf_stucco and cf_precast_cream look blotchy beside the photos
ROOF, MECH = "cf_roof_grey", "cf_rooftop_mech"

# -------------------------------------------------------------------- BUILD ----
C = (-0.5, -1.1)                # octagon centre: fit of the drum and the upper roof edge in the DSM (IoU 0.96) [lidar]
RU, RD = 30.5, 12.9             # circumradius of the upper block and of the drum (aerial, less 0.6 m DSM smear)
AU = RU * math.cos(math.pi / 8)  # upper wall apothem
AL = 35.4                       # lower block wall apothem [lidar, aerial: 7.2 m strip]
SIDE = RU * math.sin(math.pi / 8)   # half a side of the upper block
ROOF_U, TOP_U = 8.4, 8.85       # upper roof and coping [lidar]
ROOF_L, TOP_L = 7.4, 7.95       # lower roof and coping [lidar]
ROOF_D, TOP_D = 11.75, 12.05    # drum [lidar]
BAYS = 7                        # per side: valley drains every 3.5 m on the eave edge [seen aerial 2026]
G = 2 * SIDE / BAYS
SILL = 3.85                     # upper window sill [seen sv_W]
SOF_V, SOF_R = 7.0, 7.6         # eave soffit at valleys and ridges [seen sv_W; lidar]
EAVE, EAVE_T = 1.85, 0.35       # eave projection and thickness [seen aerial 2026, sv_NW]
GRADE = {0: 1.6, 1: 0.4, 2: 0.0, 3: 0.5, 4: 1.5, 5: 1.6, 6: 1.7, 7: 1.9}      # [lidar]
JOINT = (0.72, 0.7, 0.68)        # shade of the panel joints
CONCRETE = (0.74, 0.73, 0.71)
JOINTS = (4.0, 5.96)            # horizontal panel joints of the stucco walls [seen sv_SSE]


def corner(k, r):
    a = math.radians(7.5 + 45 * k)
    return C[0] + r * math.cos(a), C[1] + r * math.sin(a)


def face(k, apothem, u0, u1):
    """Wall on face k (outward normal at 30 + 45k deg); u runs CCW from the middle of the face."""
    a = math.radians(30 + 45 * k)
    n = (math.cos(a), math.sin(a))
    return ak.Wall(*[(C[0] + n[0] * apothem - n[1] * u, C[1] + n[1] * apothem + n[0] * u) for u in (u0, u1)])


UP = mk.ring([corner(k, RU) for k in range(8)])
DRUM = mk.ring([corner(k, RD) for k in range(8)])
FW = [face(k, AU, -SIDE, SIDE) for k in range(8)]               # upper walls; u here = 0 at the CW end
LS = AL * math.tan(math.pi / 8)
SSW, SSE, ESE = face(5, AL, -SIDE, LS), face(6, AL, -LS, LS), face(7, AL, -LS, SIDE)      # lower walls
NW = FW[2]
VF = 5.6                                                         # vestibule front, from the NW wall [OSM; lidar]
VU = (SIDE - 4.4, SIDE + 4.8)                                    # vestibule sides [seen sv_NW, hero]
V = ak.Wall(NW.p(VU[0], VF, 0)[:2], NW.p(VU[1], VF, 0)[:2])
# Loading wing and the covered dock strip N of it, in the frame of the ESE wall.
WU = (LS - 13.6, LS - 6.7)
WING = [ESE.p(u, o, 0)[:2] for u, o in ((WU[0], 0), (WU[0], 13.2), (WU[1], 13.2), (WU[1], 0))]
DOCKW = ak.Wall(WING[2], ESE.p(WU[1], 1.7, 0)[:2])                # wing N face up to the strip
STRIP = [ESE.p(u, o, 0)[:2] for u, o in ((WU[1], 0), (WU[1], 1.7), (LS + 10.3, 1.7), (LS + SIDE - 0.02, 0))]
STRIPW = ak.Wall(STRIP[1], STRIP[2])
ANNEX = [(1.6, 26.7), (5.4, 25.7), (7.6, 33.9), (3.8, 34.8)]      # N vestibule (City 3D), top 3.3 [lidar]
LINK = [(17.4, 18.7), (20.4, 18.0), (22.2, 26.9), (19.2, 27.6)]   # half of the link to IH, top 5.8 [lidar]
ANNW, LINKW = ak.Wall(ANNEX[3], ANNEX[0]), ak.Wall(LINK[3], LINK[0])
# Doors in the piered faces: face -> (bay, u, leaves, leaf, solid, z), moved up to 1.8 m from the OSM node to sit in a bay clear of the link.
BAY_DOORS = {(4, 2): (SIDE - G, 2, 0.95, False, 1.5), (0, 5): (SIDE + 5.98, 1, 0.9, True, 1.6),
             (0, 0): (SIDE - 9.35, 1, 1.0, True, 1.6)}


def eye(w, u, out, du=0.0, z=1.7, tz=1.6):
    return ((w.p(u + du, out, z), w.p(u, 0, tz), 24.0), (1024, 640))


CAMERAS["ent_NW"] = eye(V, 4.0, 11.0, -3.0)
CAMERAS["ent_Nannex"] = eye(ANNW, 5.4, 9.0, -2.0, z=2.1)
CAMERAS["ent_link"] = eye(LINKW, 2.2, 9.0, -1.5, z=1.9)
CAMERAS["ent_S"] = eye(SSW, SIDE + 3.0, 11.0, -4.0, z=3.2, tz=3.2)
CAMERAS["ent_SW"] = eye(FW[4], SIDE - G, 12.0, -4.0, z=3.2, tz=3.6)
CAMERAS["ent_NE"] = eye(FW[0], SIDE + 5.98, 12.0, -4.0, z=3.3, tz=3.6)
CAMERAS["ent_dock"] = eye(DOCKW, 5.0, 16.0, -7.0, z=3.4, tz=4.4)
# ref1 (aerial, CC BY 2.5): upper roof corners k = 2..6 and drum corners k = 5..7 (coping and base).
_fit = mk.fit_camera(
    [(*corner(k, RU), TOP_U) for k in (2, 3, 4, 5, 6)] + [(*corner(k, RD), z) for z in (TOP_D, ROOF_U) for k in (5, 6, 7)],
    [(280, 78), (155, 107), (95, 190), (145, 285), (262, 296), (222, 216), (270, 227), (337, 212), (224, 225), (270, 239), (337, 222)],
    (720, 480), ((0, -1200, 900), (0, 0, 0), 200.0))
# The fit lands ~3.5 km out (near-orthographic aerial); pull it in so it stays inside the 3 km clip.
_fit["loc"] = tuple(0.5 * v for v in _fit["loc"])
_fit["lens"] *= 0.5
CAMERAS["ref1_aerial"] = (_fit, (720, 480))
VIEWS["vo_hero"] = ((V.p(5.6, 6.2, 1.6), V.p(4.0, 0, 2.35), 24.0), (768, 307))      # hand-set to the UCalgary hero photo
VIEWS["top"] = (((0, 0, 1500), (0, 0.01, 0), 450.0), (512, 512))                   # straight down vs the 2026 aerial
# Street View, from the pano lat/lon (refs/view_only/SHOTS.md).
VIEWS["vo_W"] = ak.sv_cam(-56.4, 27.2, 2.8, 120, 8, 60)
VIEWS["vo_NW"] = ak.sv_cam(-26.0, 39.9, 2.4, 158, 8, 45)
VIEWS["vo_SSW"] = ak.sv_cam(-24.9, -38.0, 3.6, 72, 6, 50)
VIEWS["vo_SSE"] = ak.sv_cam(30.6, -37.6, 3.6, 292, 5, 80)
VIEWS["vo_dock"] = ak.sv_cam(61.9, -4.3, 3.6, 252, 5, 40)


def folded(K, tag, inner, outer, t, top, soffit, edge):
    """Folded plate between two matching rows of soffit points (valley, ridge, valley, ...), t thick:
    top, soffit, front edge and both ends."""
    up = [(x, y, z + t) for x, y, z in inner], [(x, y, z + t) for x, y, z in outer]
    out = (outer[0][0] - inner[0][0], outer[0][1] - inner[0][1], 0)
    for i in range(len(inner) - 1):
        j = i + 1
        K.face(tag, soffit, [inner[i], inner[j], outer[j], outer[i]], (0, 0, -1))
        K.face(tag, top, [up[0][i], up[0][j], up[1][j], up[1][i]], (0, 0, 1))
        K.face(tag, edge, [outer[i], outer[j], up[1][j], up[1][i]], out)
    along = [b - a for a, b in zip(inner[0], inner[-1])]
    for i, s in ((0, -1), (-1, 1)):
        K.face(tag, edge, [inner[i], outer[i], up[1][i], up[0][i]], (s * along[0], s * along[1], 0))


def soffit(u, valley, ridge, g=G, u0=0.0):
    """Soffit height at u of folds with a valley at u0 + i g."""
    f = ((u - u0) / g) % 1.0
    return valley + (ridge - valley) * (1 - abs(2 * f - 1))


def gable_glass(K, w, tag, glass, a, b, z0, sof, o=0.0):
    """Glass from z0 up to the folded soffit `sof(u)`, split at the fold lines inside a..b."""
    cuts = [a] + [u for u in sof.folds if a < u < b] + [b]
    K.face(tag, glass, [w.p(a, o, z0), w.p(b, o, z0)] + [w.p(u, o, sof(u)) for u in reversed(cuts)], (*w.n, 0))
    return cuts


def slope_bar(K, w, tag, mat, u0, z0, u1, z1, h, o0, o1):
    """Bar h high under the sloped line (u0, z0) - (u1, z1): front and underside."""
    K.face(tag, mat, [w.p(u0, o1, z0 - h), w.p(u1, o1, z1 - h), w.p(u1, o1, z1), w.p(u0, o1, z0)], (*w.n, 0))
    K.face(tag, mat, [w.p(u0, o0, z0 - h), w.p(u1, o0, z1 - h), w.p(u1, o1, z1 - h), w.p(u0, o1, z0 - h)], (0, 0, -1))


def eave_sof(u):
    return soffit(u, SOF_V, SOF_R)


eave_sof.folds = [i * G / 2 for i in range(2 * BAYS + 1)]


def window_bay(K, k, i):
    """One bay of the piered faces [seen sv_W, sv_NW]: low 3-lite window, blank panel, tall gabled
    window of 3 x 2 lites under the eave fold. Low windows only where the ground leaves room."""
    w, a, b = FW[k], i * G, (i + 1) * G
    door = BAY_DOORS.get((k, i))
    behind = k == 2 and i in (2, 3, 4)                      # inside the NW vestibule: open to the hall [seen hero]
    ga, gb = a + 0.28, b - 0.28
    for p, q in ((a, ga), (gb, b)):                         # behind the pier edges
        w.quad(K, "lo", WALL, p, q, 0, SILL)
    if door:
        u, nd, leaf, solid, z = door
        d0, d1 = u - nd * leaf / 2 - 0.15, u + nd * leaf / 2 + 0.15
        for p, q, z0, z1 in ((ga, d0, 0, SILL), (d1, gb, 0, SILL), (d0, d1, 0, z), (d0, d1, z + 2.25, SILL)):
            w.quad(K, "lo", WALL, p, q, z0, z1)
        ak.entrance(K, w, d0, d1, z=z, doors=nd, leaf=leaf, head=z + 2.13, top=z + 2.25, recess=0.15,
                    glass=DARK if solid else CLEAR, frame=DARK if solid else WHITE, wall=WALL)
    else:
        g0, g1 = (0.0, 2.7) if behind else (0.65, 1.95)
        if GRADE[k] < 1.0:
            w.quad(K, "lo", WALL, ga, gb, 0, g0)
            w.quad(K, "lo", GLASS, ga, gb, g0, g1)
            w.quad(K, "lo", WALL, ga, gb, g1, SILL)
            if not behind:
                for j in range(4):
                    uc = min(max(ga + j * (gb - ga) / 3, ga + 0.04), gb - 0.04)
                    w.box(K, "md", DARK, uc - 0.04, uc + 0.04, g0, g1, 0, 0.07)
                for zz in (g0 + 0.04, g1 - 0.04):
                    w.box(K, "hi", DARK, ga, gb, zz - 0.04, zz + 0.04, 0, 0.055)
        else:
            w.quad(K, "lo", WALL, ga, gb, 0, SILL)
    gable_glass(K, w, "lo", GLASS, a, b, SILL, eave_sof)
    third = (gb - ga) / 3
    for u in (ga + 0.05, ga + third, gb - third, gb - 0.05):
        w.box(K, "md", DARK, u - 0.05, u + 0.05, SILL, eave_sof(u) - 0.02, 0, 0.1)
    w.box(K, "md", DARK, ga, gb, 6.05, 6.15, 0, 0.08)
    w.box(K, "md", DARK, ga, gb, SILL - 0.06, SILL + 0.06, 0, 0.14)
    m = (a + b) / 2
    slope_bar(K, w, "hi", DARK, ga, eave_sof(ga), m, SOF_R, 0.1, 0, 0.09)
    slope_bar(K, w, "hi", DARK, m, SOF_R, gb, eave_sof(gb), 0.1, 0, 0.09)


def piered_face(K, k):
    w = FW[k]
    for i in range(BAYS):
        window_bay(K, k, i)
    for i in range(BAYS + 1):
        u = i * G
        w.box(K, "md", WALL, max(u - 0.28, 0), min(u + 0.28, w.L), 0, SOF_V + 0.08, 0, 0.32)
        if k == 3 and 0 < i < BAYS:                         # black wall lights [seen sv_W]
            w.box(K, "hi", DARK, u - 0.07, u + 0.07, 5.0, 5.4, 0.32, 0.47)
    us = eave_sof.folds
    wide = (AU + EAVE) / AU                                 # the folds fan out so the corners meet
    zs = [eave_sof(u) for u in us]
    folded(K, "lo", [w.p(u, 0, z) for u, z in zip(us, zs)],
           [w.p(SIDE + (u - SIDE) * wide, EAVE, z) for u, z in zip(us, zs)], EAVE_T, ROOF, WALL, WALL)
    for u, v in zip(us, us[1:]):                            # fascia panels above the eave
        K.face("lo", WALL, [w.p(u, 0, eave_sof(u) + 0.2), w.p(v, 0, eave_sof(v) + 0.2), w.p(v, 0, TOP_U), w.p(u, 0, TOP_U)], (*w.n, 0))
        if u > 0:
            with K.tinted(JOINT):
                w.quad(K, "hi", WALL, u - 0.014, u + 0.014, eave_sof(u) + EAVE_T, TOP_U - 0.12, o=0.012)


def joints(K, w, zs, us, z0, z1, u0=0.0, u1=None):
    """Panel joints: thin dark lines 1 cm off a stucco wall (hi)."""
    with K.tinted(JOINT):
        for z in zs:
            w.quad(K, "hi", WALL, u0, w.L if u1 is None else u1, z - 0.014, z + 0.014, o=0.01)
        for u in us:
            w.quad(K, "hi", WALL, u - 0.014, u + 0.014, z0, z1, o=0.012)


def lower_block(K):
    """The lower block round the S side: stucco panel walls [seen sv_SSW, sv_SSE, sv_dock], flat roof behind a parapet."""
    ends = ak.Wall(corner(5, RU), SSW.a), ak.Wall(ESE.p(ESE.L, 0, 0)[:2], corner(0, RU))
    for w in ends:
        w.quad(K, "lo", WALL, 0, w.L, 0, TOP_L)
    # SSW: three dark windows with deep sills at the W end, entrance bay under the accordion canopy.
    wins = [(SIDE + a, SIDE + b, 4.55, 5.5) for a, b in ((-10.9, -9.1), (-8.3, -6.7), (-6.1, -4.7))]
    e0, e1, ez = SIDE - 0.1, SIDE + 8.5, 1.5
    ak.punched(K, SSW, 0, TOP_L, WALL, wins + [(e0, e1, ez, 5.05)], GLASS, depth=0.2)
    for a, b, z0, z1 in wins:
        SSW.box(K, "hi", DARK, a - 0.03, b + 0.03, z0 - 0.14, z0, 0, 0.12)
        for u in (a + 0.04, b - 0.04):
            SSW.box(K, "hi", DARK, u - 0.04, u + 0.04, z0, z1, -0.2, -0.13)
    s_entrance(K, e0, e1, ez)
    cuts = [SIDE + u for u in (-10.9, -9.1, -8.3, -6.7, -6.1, -4.7, -3.0, -1.6)]
    joints(K, SSW, (JOINTS[1],), cuts[6:] + [SIDE + 9.4, SIDE + 11.2, SIDE + 13.0], 1.6, TOP_L - 0.12)
    joints(K, SSW, (JOINTS[0],), cuts[:6], JOINTS[1], TOP_L - 0.12, 0, e0 - 0.3)
    joints(K, SSW, (), cuts[:6], 1.6, 4.4)
    # SSE: six tall white-framed windows, louvres below them near the lawn, blank panels to the E.
    six = [(LS + a, LS + a + 0.95, 4.0, 5.96) for a in (-11.1, -9.75, -8.4, -7.05, -5.7, -4.3)]
    ak.punched(K, SSE, 0, TOP_L, WALL, six, GLASS, depth=0.2)
    for a, b, z0, z1 in six:
        for u in (a + 0.05, b - 0.05):
            SSE.box(K, "md", WHITE, u - 0.05, u + 0.05, z0, z1, -0.2, -0.1)
        for z in (z0 + 0.05, z0 + 0.85, z1 - 0.05):
            SSE.box(K, "hi", WHITE, a, b, z - 0.045, z + 0.045, -0.2, -0.11)
    for a, b, z1 in ((-9.7, -8.8, 2.1), (-8.5, -7.6, 2.15), (-5.6, -4.7, 2.4), (-2.8, -1.25, 2.5), (-0.3, 1.4, 2.55)):
        n = round((z1 - 1.7) / 0.16)
        SSE.quad(K, "hi", DARK, LS + a, LS + b, 1.7, z1, o=0.01)
        for j in range(n):
            z = 1.7 + (z1 - 1.7) * (j + 0.5) / n
            SSE.box(K, "hi", WHITE, LS + a, LS + b, z - 0.04, z + 0.04, 0, 0.07)
    joints(K, SSE, JOINTS, [LS + u for u in (-12.6, -3.1, -0.5, 2.5, 4.95, 6.2, 8.7, 10.3, 12.45)], 1.75, TOP_L - 0.12)
    with K.tinted(CONCRETE):
        SSE.box(K, "hi", WHITE, LS + 8.0, LS + 14.0, 0, 2.25, 0, 3.0)             # terrace [seen sv_SSE]
    ESE.quad(K, "lo", WALL, 0, ESE.L, 0, TOP_L)
    # Roof and parapet; the ring runs 1 m into the upper block so no kerb shows along its wall.
    ring = [ends[0].p(-1.0, 0, 0)[:2], SSW.a, SSE.a, ESE.a, ends[1].a, ends[1].p(ends[1].L + 1.0, 0, 0)[:2],
            corner(7, RU - 1.2), corner(6, RU - 1.2)]
    ak.parapet(K, ring, ROOF_L, TOP_L - ROOF_L, WALL, WHITE, ROOF, t=0.35)
    for k in (6, 7):                                         # rib on across the lower roof [seen aerial]
        rib(K, corner(k, RU), corner(k, AL / math.cos(math.pi / 8) - 0.4), ROOF_L)


def s_entrance(K, e0, e1, z):
    """S entrance [seen sv_SSW]: glass between deep white fins under an accordion canopy of eight folds."""
    g = (e1 - e0) / 8
    door = e0 + 2 * g, e0 + 4 * g                            # two fin bays; the OSM node is 3.1 m from the middle
    SSW.box(K, "md", WALL, *door, z + 2.35, z + 2.5, -0.2, 0.0)
    ak.entrance(K, ak.Wall(SSW.p(door[0], 0, 0)[:2], SSW.p(door[1], 0, 0)[:2]), 0.08, 2 * g - 0.08, z=z, doors=2, leaf=0.88,
                head=z + 2.2, top=z + 2.35, recess=0.12, glass=CLEAR, frame=WHITE, wall=WALL)
    for i in range(9):
        if i != 3:
            u = min(max(e0 + i * g, e0 + 0.07), e1 - 0.07)
            SSW.box(K, "md", WHITE, u - 0.07, u + 0.07, z, 5.05, -0.2, 0.45)
    us = [e0 - 0.2 + i * (e1 - e0 + 0.4) / 16 for i in range(17)]
    zs = [5.05 + 0.3 * (i % 2) for i in range(17)]
    folded(K, "md", [SSW.p(u, 0, zz) for u, zz in zip(us, zs)], [SSW.p(u, 1.5, zz) for u, zz in zip(us, zs)], 0.14, WHITE, WHITE, WHITE)


def rib(K, p, q, z, h=0.22):
    w = ak.Wall(p, q)
    w.box(K, "lo", WHITE, 0, w.L, z - 0.02, z + h, -0.2, 0.2, back=True)


def nw_entrance(K):
    """Vestibule 9.2 x 5.6 m [seen hero, sv_NW]: two white door pairs 3.3 m apart, glazing between and to the
    right of them, clear gables up to a folded canopy of four bays with a charcoal edge on black posts."""
    def sof(u):
        return soffit(u, 2.85, 3.5)                          # same folds as the eave above
    sof.folds = eave_sof.folds
    x = VU[0]
    pairs = [(SIDE - 3.75 - x, SIDE - 1.85 - x), (SIDE - 0.42 - x, SIDE + 1.48 - x)]
    head = 2.25
    for a, b in pairs:
        ak.entrance(K, V, a, b, z=0.0, doors=2, leaf=0.86, head=2.13, top=head, recess=0.1, glass=CLEAR, frame=WHITE, wall=WHITE)
        for s in (0, 1):                                     # wide mid rail of each leaf: 2 x 2 lites per pair
            la = (a + b) / 2 - 0.86 + s * 0.86
            V.box(K, "hi", WHITE, la + 0.09, la + 0.77, 0.86, 1.08, -0.12, -0.055, back=True)
    for a, b in ((0, pairs[0][0]), (pairs[0][1], pairs[1][0]), (pairs[1][1], V.L)):
        ak.curtain(K, V, 0, head, CLEAR, WHITE, a, b, mullion=0.75, transoms=(1.0,), bar=(0.06, 0.08))
    V.box(K, "md", WHITE, 0, V.L, head, head + 0.09, 0, 0.09)
    top = ak.Wall(NW.p(0, VF, 0)[:2], NW.p(NW.L, VF, 0)[:2])
    gable_glass(K, top, "lo", CLEAR, *VU, head, sof)
    for u in [x + p for ab in pairs for p in ab] + [VU[0] + 0.04, VU[1] - 0.04, SIDE + 3.1]:
        top.box(K, "md", WHITE, u - 0.035, u + 0.035, head + 0.09, sof(u), 0, 0.07)
    for u, (o0, o1) in zip(VU, ((0, VF), (VF, 0))):
        w = ak.Wall(NW.p(u, o0, 0)[:2], NW.p(u, o1, 0)[:2])
        ak.curtain(K, w, 0, sof(u), CLEAR, WHITE, mullion=1.4, transoms=(1.0, head), bar=(0.06, 0.08))
    us = [SIDE + i * G / 2 for i in range(-4, 5)]            # ridge to ridge: half, three whole, half [seen aerial, sv_NW]
    folded(K, "lo", [NW.p(u, 0.02, sof(u)) for u in us], [NW.p(u, 6.2, sof(u)) for u in us], 0.3, ROOF, WHITE, DARK)
    for u in us[1::2]:
        NW.box(K, "md", DARK, u - 0.065, u + 0.065, 0, 2.9, 5.8, 5.93, back=True)


def small_entrances(K):
    ak.prism(K, mk.ring(ANNEX), 0.0, 3.3, WALL, ROOF)
    ak.prism(K, mk.ring(LINK), 0.0, 5.8, WALL, WALL)         # pale roof [seen aerial 2026]; walls inferred
    for w, u0, u1, nd, op in ((ANNW, 4.2, 6.5, 2, (6.8, 0.8)), (LINKW, 1.6, 2.8, 1, (1.3, 0.6))):
        ak.entrance(K, ak.Wall(w.p(0, 0.05, 0)[:2], w.p(w.L, 0.05, 0)[:2]), u0, u1, z=0.4, doors=nd, leaf=0.95, head=2.55, top=2.7,
                    recess=0.04, glass=CLEAR, frame=WHITE, wall=WHITE, opener=op,
                    canopy=dict(out=1.2, z=3.0, fascia=0.15, mat=WHITE) if nd == 2 else None)


def wing(K):
    """Loading wing: blank stucco E and S, dock doors on the N face and the covered strip along the ESE wall [seen sv_dock 2014, aerial 2026]."""
    ring = mk.ring(WING)
    for w in ak.walls(ring)[:2]:
        w.quad(K, "lo", WALL, 0, w.L, 0, TOP_L)
        joints(K, w, JOINTS, [w.L * i / 5 for i in range(1, 5)], 1.8, TOP_L - 0.12)
    ak.parapet(K, ring, TOP_L - 0.2, 0.2, WALL, WHITE, ROOF, t=0.35)
    # name board on the wing's end face, white on black [seen sv_dock, May 2014: "...CENTRE" legible, the rest behind a tree]
    w = ak.walls(ring)[1]
    with K.tinted((0.06, 0.06, 0.06)):
        w.box(K, "md", WHITE, w.L - 5.2, w.L - 1.0, 6.25, 6.95, 0.0, 0.05)
    letters(Pen(K, WHITE), "DINING CENTRE", w.p(w.L - 3.1, 0.06, 6.42), 0.36, right=w.t, tint=(0.9, 0.9, 0.9), max_w=3.8)
    door = lambda a, b: (a, b, 2.95, 5.35, DARK)
    ak.punched(K, DOCKW, 0, TOP_L, WALL, [door(5.4, 7.2), door(8.2, 10.4)], DARK, depth=0.15)
    DOCKW.quad(K, "lo", WALL, DOCKW.L, DOCKW.L + 1.7, 6.4, TOP_L)       # above the strip roof
    b0, b1, bo = 1.0, 5.0, 1.3                                # projecting dock shelter
    bump = ak.Wall(DOCKW.p(b0, bo, 0)[:2], DOCKW.p(b1, bo, 0)[:2])
    ak.punched(K, bump, 0, 6.5, WALL, [(0.5, 3.5, 2.95, 5.4, DARK)], DARK, depth=0.6)
    for u, s in ((b0, -1), (b1, 1)):
        K.face("lo", WALL, [DOCKW.p(u, 0, 0), DOCKW.p(u, bo, 0), DOCKW.p(u, bo, 6.5), DOCKW.p(u, 0, 6.5)], (s * DOCKW.t[0], s * DOCKW.t[1], 0))
    ak.slab(K, mk.ring([DOCKW.p(u, o, 0)[:2] for u, o in ((b0 - 0.25, 0.02), (b0 - 0.25, bo + 0.3), (b1 + 0.25, bo + 0.3), (b1 + 0.25, 0.02))][::-1]), 6.45, 6.9, WALL, WALL)
    # Covered strip along the ESE wall: window, door on a raised platform, ribbon window; thick eave band over all.
    ak.punched(K, STRIPW, 0, 6.5, WALL, [(2.3, 3.7, 3.9, 5.5), (6.1, 7.0, 3.0, 5.4, DARK), (8.0, 10.2, 4.7, 5.5)], GLASS, depth=0.12, mullion=0.75, frame=DARK)
    ak.Wall(STRIP[2], STRIP[3]).quad(K, "lo", WALL, 0, math.dist(STRIP[2], STRIP[3]), 0, 6.5)
    band = mk.ring([DOCKW.p(b1 + 0.26, 0.02, 0)[:2], DOCKW.p(b1 + 0.26, 0.4, 0)[:2], ESE.p(WU[1] + 0.4, 2.1, 0)[:2],
            ESE.p(LS + 10.5, 2.1, 0)[:2], ESE.p(LS + SIDE - 0.02, 0.25, 0)[:2], ESE.p(LS + SIDE - 0.02, 0.02, 0)[:2],
            ESE.p(WU[1] + 0.02, 0.02, 0)[:2]])
    ak.prism(K, band, 6.45, 6.9, WALL, ROOF)
    K.poly("lo", WALL, band, 6.45, up=False)
    with K.tinted(CONCRETE):
        STRIPW.box(K, "hi", WHITE, 0.02, 8.0, 0, 2.95, 0, 1.2)  # dock platform with a pipe rail
    ak.railing(K, [STRIPW.p(0.1, 1.12, 0)[:2], STRIPW.p(7.92, 1.12, 0)[:2]], 2.95, MECH)


def rooftop(K):
    """Units at the 2026 aerial positions, moved by its roof lean; the two DSM bumps E of the drum agree. Heights [inferred]."""
    rust = (0.86, 0.6, 0.48)
    for x, y, a, b, z, h, tint in (
            (1.9, 5.3, 1.6, 3.0, ROOF_D, 0.9, rust), (-10.0, 0.1, 1.2, 2.4, ROOF_D, 0.8, None), (-5.9, -4.9, 1.2, 2.8, ROOF_D, 0.8, None),
            (8.0, -5.4, 0.9, 1.7, ROOF_D, 0.7, None), (10.6, 7.4, 1.5, 4.0, ROOF_U, 1.0, None), (14.3, 4.9, 1.2, 3.0, ROOF_U, 0.9, None),
            (16.6, -0.9, 1.6, 1.4, ROOF_U, 1.0, rust), (14.4, -8.3, 2.4, 2.0, ROOF_U, 1.4, rust), (-13.6, -7.1, 2.6, 0.9, ROOF_U, 0.7, None)):
        deg = 30 if z == ROOF_U and x > 0 and y > 0 else 20
        with K.tinted(tint or (1, 1, 1)):
            ak.prism(K, mk.rect(x, y, a, b, deg), z, z + h, MECH, MECH, tag="hi")
    ak.prism(K, ak.circle((25.0, -0.9), 0.7, 10), ROOF_U, ROOF_U + 0.9, MECH, MECH, tag="hi")


def build():
    K = ak.Kit()
    K.tint[WHITE] = (0.97, 0.955, 0.92)
    K.tint[ROOF] = (1.0, 0.985, 0.95)
    for k in range(5):
        piered_face(K, k)
    for k in (5, 6, 7):
        FW[k].quad(K, "lo", WALL, 0, FW[k].L, ROOF_L, TOP_U)
    ak.parapet(K, UP, ROOF_U, TOP_U - ROOF_U, WALL, WHITE, ROOF, t=0.4)
    for k in range(8):
        rib(K, corner(k, RD - 0.1), corner(k, RU - 0.35), ROOF_U)
    ak.prism(K, DRUM, ROOF_U, TOP_D, WALL)
    ak.parapet(K, DRUM, ROOF_D, TOP_D - ROOF_D, WALL, WHITE, ROOF, t=0.35)
    mid = RD * math.cos(math.pi / 8) - 0.3
    rib(K, face(2, mid, 0, 1).a, face(6, mid, 0, 1).a, ROOF_D)      # across the drum roof, NW to SE [seen aerial]
    nw_entrance(K)
    lower_block(K)
    wing(K)
    small_entrances(K)
    rooftop(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  notes="Regular octagons fitted to the NRCan HRDEM LiDAR (2020) and the City aerial of Sep 2026: upper block "
                        "8.4 m, lower S block 7.4 m, drum 11.75 m; faces from Street View (May 2014, Aug 2026) and the "
                        "UCalgary entrance photo (2020).")


if __name__ == "__main__":
    main()
