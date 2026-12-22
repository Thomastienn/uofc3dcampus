"""MFH (Murray Fraser Hall) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).
References: refpack/REFS.md, refs/SOURCES.md. Facades follow Sep 2026 photo spheres and Apple Look Around: two-storey
precast portico on the S and E faces, ribbon windows on the plaza, 3-light windows on the SW face and by the W corner
of the NW face, entrance recess in the NE corner of the SE block. models/BR_CHC_MFH imports PED*, TINT,
ped_face() and bars() from here: rebuild it after a change.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/MFH/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: MFH.blend, MFH.glb (hi), MFH_md.glb, MFH_lo.glb, meta.json, renders/.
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
LO_MERGE = {"cf_roof_white": "cf_precast_cream",
            "cf_pavement": "cf_precast_cream", "cf_rooftop_mech": "cf_precast_cream",
            "cf_mullion_silver": "cf_glass_clear", "cf_glass_skylight": "cf_glass_clear"}

# -------------------------------------------------------------------- BUILD ----
# z = 0: F01 floor at the E forecourt = viewer base for MFH (data/terrain.json -3.5 -> 1105.8 m asl),
# 0.15 m above the LiDAR datum. Roof levels [lidar]: 6.35 (F01 terraces), 10.75 (F02), 15.15 (F03),
# 19.55 (F04); penthouse 22.9. Floors [inferred from the roofs, 4.4 m storeys]: F02 6.0, F03 10.4, F04 14.8.
BASE = [-0.6, 6.9, 10.4, 14.8]   # wall bottom of F01 (below grade), F02 (precast runs up to its sill), F03, F04
SILL = [None, 7.0, 11.5, 15.9]   # window rows, one 2.6 m row per storey [la_mem1, la_mem2, sv_NW, all within 0.1]
HEAD = [None, 9.65, 14.05, 18.4]
ROOF = [6.35, 10.75, 15.15, 19.55]
PAR = 0.65                       # parapet above each roof
PLAZA_Z = 3.7                    # E plaza deck over the F01 rooms [lidar 3.7-4.3]
BRICK, CREAM, GLASS, FRAME = "cf_brick_buff", "cf_precast_cream", "cf_glass_clear", "cf_mullion_silver"
TAN = (0.93, 0.89, 0.84)         # F01 precast walls a shade darker than the piers [seen NE pano, Swann]
PED_GLASS = "cf_glass_skylight"  # pedway: light see-through glass, lit from both sides [BR_CHC_MFH sv_SE_zoom, sv_NW]
PED_PANE = (0.8, 1.0, 0.97)
PALE = (0.75, 1.0, 0.98)         # its opaque pale blue-green lower band, on cf_roof_white [BR_CHC_MFH sv_SE_zoom]
TINT = {BRICK: (1.0, 0.9, 1.0),                  # salmon brick, photo 1 : 0.80 : 0.72 [la_mem1]
        GLASS: (0.72, 1.0, 1.0),                 # pale teal transom lights [la_mem1, la_mem2]
        "cf_roof_white": (0.74, 0.74, 0.72)}     # neutral grey membrane [City aerial, Sep 2026]
VISION = (0.7, 0.88, 0.92)       # on top of it: the darker blue-teal panes below them
SHADOW = (0.3, 0.29, 0.27)       # open joints between precast bands

# Simplified plan outlines (column notches dropped; F02 without the pedway or the E-entrance notch).
# F02 has a point on the straight NW wall where F03 begins: only the part before it is a roof edge [sv_NW].
F02 = [(-10.8, 13.8), (-14.3, 19.0), (-22.5, 14.4), (-43.2, 2.6), (-29.3, -21.7), (-26.7, -26.2), (-20.1, -22.5),
       (-10.9, -27.8), (-11.0, -35.7), (22.75, -35.7), (22.75, -11.9), (16.1, -11.5), (16.2, 7.6),
       (10.5, 9.2), (6.0, 11.4), (1.9, 14.2), (-2.3, 18.4)]
F03 = [(-19.0, 8.9), (-22.5, 14.4), (-43.2, 2.6), (-26.7, -26.2), (-19.8, -22.6), (-10.9, -27.8),
       (-11.0, -35.7), (22.75, -35.7), (22.75, -11.9), (16.1, -11.5), (16.2, -2.0), (8.8, -0.2),
       (1.2, 3.3), (-5.5, 8.1), (-10.7, 13.6)]
# Pedway to Craigie Hall C, MFH half: same outline and levels as models/BR_CHC_MFH (which continues it SW).
PED = [(-27.5, -22.5), (-33.85, -25.45), (-32.05, -28.55), (-25.7, -25.6)]
PED_Z = (5.0, 6.0, 11.1)         # soffit, deck, roof as BR_CHC_MFH [roof: lidar 11.1, City 3D 1116.89 m asl]
PED_ROOF = (0.63, 0.59, 0.52)    # grey-beige gravel [City aerial, Sep 2026]
# Pedway windows, metres from the MFH wall along each long face; models/BR_CHC_MFH draws the rest of them.
PED_WIN = {"N": [(1.6, 6.4), (7.5, 12.0), (12.9, 17.2)],   # [sv_NW, Sep 2026]
           "S": [(2.6, 7.3), (8.15, 13.0)]}                # [BR_CHC_MFH sv_SE_zoom, Sep 2026]
PED_START = {"N": 1.54, "S": 1.1}                          # PED corner -> MFH wall along that face
# Rooms under the E plaza [plan F01]; W edges 0.3 m inside the MFH walls, N tip short of the PF link.
PLAZA = [(22.2, -21.9), (27.6, -22.0), (28.0, -23.4), (27.9, -7.8), (44.6, -1.8), (47.1, -8.8),
         (51.9, -4.5), (47.2, 0.7), (38.9, 15.0), (36.1, 20.0), (30.4, 17.8), (23.5, 16.4),
         (17.1, 16.7), (15.9, 17.0), (15.9, -12.2), (22.2, -12.2)]
# Ground (x, y, model z) just outside the walls [lidar DTM]; the plaza side uses PLAZA_Z.
GROUND = [(23, -36, 1.6), (23, -22, 0.0), (21, -12, 0.0), (11, 20, 0.0), (5, 25, 0.0), (2, 30, 1.4),
          (-1, 36, 2.5), (-18, 26, 2.5), (-38, 17, 2.3), (-34, 10, 2.6), (-43, 3, 2.2), (-28, -23, 0.6),
          (-26, -26, 0.4), (-10, -36, 1.3), (16, -36, 1.4)]
# Windows of the brick storeys: wall start (x, y) -> [(u0, u1, mullion positions)], per storey list.
R1 = (0.45, 8.35, (2.97, 4.5, 5.95))               # ribbons on the plaza face: wide end lights
R2 = (9.74, 17.86, (12.3, 13.85, 15.4))
SETBACK = 8.8                    # SW face: F04 stands flush on F03 up to here, then its arc leaves the wall [sv_NW]
SW = [(a, a + 4.75, (a + 1.55, a + 3.2)) for a in (0.85, 7.45, 14.0, 20.5, 27.05)]
E = [(0.9, 2.9, ()), (3.7, 5.6, ()), (9.7, 11.5, ()), (12.9, 14.7, ()), (20.2, 22.85, (21.5,))]
S = [(a, b, tuple(a + (b - a) * f for f in (0.33, 0.67))) for a, b in
     ((0.9, 6.3), (7.6, 12.9), (14.1, 19.4), (20.6, 25.9), (27.1, 32.7))]
WIN = {
    (16.1, -11.5): {1: [R1, R2], 2: [R1]},                                        # plaza ribbons [la_mem1, la_mem2]
    (22.8, -11.9): {k: [(1.2, 3.35, ()), (4.25, 6.4, ())] for k in (2, 3)},       # over the entrance [la_mem2]
    (16.2, 7.6): {1: [(0.45, 2.15, ()), (3.2, 5.2, ())]},                         # F02 terrace, E end [la_mem1]
    (1.9, 14.2): {1: [(0.2, 1.5, ()), (2.4, 4.3, ())]},                           # F02 terrace, W end [la_mem1]
    (16.2, -2.0): {2: [(0.8, 2.85, ()), (3.8, 5.3, ())]},                         # F03 terrace, E end [la_mem2]
    (-43.2, 2.6): {1: SW[:4], 2: SW,                                              # SW face [sv_NW]
                   3: [(0.85, 2.6, ()), (3.7, 5.35, ()), (6.45, 8.1, ())]},
    (-38.8, -5.0): {3: [(0.7, 2.4, ()), (4.0, 5.7, ())]},                         # F04 arc past the set-back [sv_NW]
    (-29.3, -21.7): {1: []},                                                      # pedway joins here
    (22.8, -35.7): {2: E, 3: E},                                                  # E face [sv_E_b, la_mem2]
    (-11.0, -35.7): {2: S},                                                       # S face [sv_S2]
}
WIN[(-20.1, -22.5)] = {1: [(0.5, 10.1, (2.1, 3.7, 5.3, 6.9, 8.5))]}               # over the SW corner [BR sv_SE]
WIN[(-19.8, -22.6)] = {2: [(0.5, 9.8, (2.05, 3.6, 5.15, 6.7, 8.25))]}             # [inferred from F02]
S_PIERS = [2.5, 9.0, 15.5]                       # portico piers on the S face (x), W of the corner [plan notches, sv_S2]
S_FLAT = [-10.4, -4.0]                           # the same bays W of the portico, piers nearly flush [sv_S2]
E_PIERS = [-29.6, -23.7, -17.7]                  # portico piers on the E face (y) [plan notches, la_mem2]
PORT_TOP = 11.1                                  # portico top, just under the F03 sills [la_mem2, sv_S2]
SE = [(-11.0, -35.7), (22.75, -35.7), (22.75, -11.9), (16.1, -11.5)]   # SE block walls that rise two storeys
# Stair penthouse, flush with the NW wall end; top [lidar], outline [City aerial, sv_NW Sep 2026]
PH = [(-22.47, 14.4), (-26.85, 11.85), (-24.4, 8.05), (-20.0, 10.6)]
PH_TOP = 22.9
# Roof units x, y, w, d, h, angle [City aerial, Sep 2026; heights inferred from their shadows]
UNITS = [(-33.5, 5.6, 3.4, 2.6, 1.2, 29.5), (16.0, -23.2, 2.2, 4.8, 1.1, 0), (-1.3, -17.4, 1.1, 2.6, 1.3, 0),
         (0.3, -17.4, 1.1, 2.6, 1.3, 0), (-17.7, -6.8, 1.5, 3.2, 1.2, 15), (-4.8, -13.7, 0.9, 2.0, 1.0, 0)]


# Entrances [OSM nodes near the footprint, tags in refpack/REFS.md; look inferred, trees hide them in every photo]:
# wall start -> (u0, u1, floor z, top above floor, ak.entrance kwargs), snapped to the nearest wall.
# The main plaza entrance (OSM node (16.2, -9.6), level 1) is entrance_bay(), where la_mem2 shows it.
ENT = {
    (47.1, -8.8): (1.58, 3.88, 0.0, 3.0, dict(doors=2, head=2.4, opener=(1.2, 0.9))),     # plaza room E, wheelchair
    (22.2, -21.9): (3.7, 5.2, 0.0, 3.0, dict(doors=1, head=2.4, opener=(1.1, 0.9))),      # plaza room S, wheelchair
    (-33.7, 9.7): (0.2, 1.5, 2.6, 2.4, dict(doors=1, head=2.1)),                        # NW arc facet, level unknown
}


def key(w):
    return round(w.a[0], 1), round(w.a[1], 1)


SE_KEYS = {key(w) for w in ak.walls(SE)[:3]}


def holed(K, w, tag, mat, z0, z1, holes):
    """Wall quads over u 0..L with the entrance hole (u0, u1, zbottom, ztop) left empty."""
    (a, b, zb, zt), = holes
    w.quad(K, tag, mat, 0, a, z0, z1)
    w.quad(K, tag, mat, b, w.L, z0, z1)
    w.quad(K, tag, mat, a, b, z0, zb)
    if zt < z1:
        w.quad(K, tag, mat, a, b, zt, z1)


def entrance(K, w):
    u0, u1, z, h, kw = ENT[key(w)]
    ak.entrance(K, w, u0, u1, z=z, top=z + h, glass=GLASS, frame=FRAME, wall=CREAM,
                stone="cf_pavement", **kw)


def ent_hole(w):
    u0, u1, z, h, _ = ENT[key(w)]
    return [(u0, u1, z, z + h)]


def ground(p):
    if 15.5 < p[0] < 24 and -12 < p[1] < 17.5:
        return PLAZA_Z
    return min(GROUND, key=lambda g: (g[0] - p[0]) ** 2 + (g[1] - p[1]) ** 2)[2]


def _seg_dist(p, a, b):
    ax, ay = b[0] - a[0], b[1] - a[1]
    t = max(0.0, min(1.0, ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / (ax * ax + ay * ay)))
    return math.hypot(p[0] - a[0] - t * ax, p[1] - a[1] - t * ay)


def covered(w, upper, tol=0.7):
    """True if the wall runs along the next floor's outline (flush face, no parapet there)."""
    if upper is None:
        return False
    return all(min(_seg_dist(w.p(w.L * f, 0, 0)[:2], upper[i], upper[(i + 1) % len(upper)])
                   for i in range(len(upper))) <= tol for f in (0.2, 0.5, 0.8))


def windows(K, w, z0, z1, mat, ops, depth=0.2, rails=(-0.9,)):
    """Wall with recessed windows (u0, u1, z0, z1, mullion us[, material]); `rails` = transom heights, from the
    head when negative. The lo stand-in is the plain wall plus one glass quad per opening 2 cm in front."""
    keep = {k: len(v) for k, v in K.parts.items() if k[0] == "lo_only"}
    ak.punched(K, w, z0, z1, mat, [(a, b, za, zb, *m) for a, b, za, zb, _, *m in ops], GLASS, depth=depth)
    for k in [k for k in K.parts if k[0] == "lo_only"]:
        del K.parts[k][keep.get(k, 0):]
        del K.cols[k][keep.get(k, 0):]
    w.quad(K, "lo_only", mat, 0, w.L, z0, z1)
    for a, b, za, zb, us, *m in ops:
        with K.tinted((1, 1, 1) if m else VISION):
            w.quad(K, "lo_only", m[0] if m else GLASS, a, b, za, zb, o=0.02)
        if m:
            continue
        bars(K, w, a, b, za, zb, us, rails, -depth)
        if rails == (-0.9,):                      # vision panes darker than the pale transom lights [la_mem1]
            with K.tinted(VISION):
                w.quad(K, "md", GLASS, a, b, za, zb - 0.9, o=0.02 - depth)


def bars(K, w, a, b, za, zb, us, rails, o):
    """Pale aluminium frame: mullions, rails and a jamb-to-jamb edge."""
    for u in us:
        w.box(K, "md", FRAME, u - 0.035, u + 0.035, za, zb, o, o + 0.07)
    for r in rails:
        z = r if r > 0 else zb + r
        w.box(K, "md", FRAME, a, b, z - 0.03, z + 0.03, o, o + 0.05)
    for u0, u1, z0, z1 in ((a, a + 0.06, za, zb), (b - 0.06, b, za, zb), (a, b, za, za + 0.06), (a, b, zb - 0.06, zb)):
        w.quad(K, "hi", FRAME, u0, u1, z0, z1, o=o + 0.03)


def terrace(w):
    """NE-facing terrace wall over the lecture theatres (mostly blank brick) [seen Swann, NE pano]."""
    return w.n[1] > 0.3 and max(w.a[1], w.p(w.L, 0, 0)[1]) < 14.5


def nw_face(w):
    return w.n[1] > 0.8 and w.n[0] < -0.4 and w.L > 15


def parapet_edge(K, ring, i, z_roof, top, t=0.45, lip=0.05, cap=()):
    """Parapet inner face and wide cream coping on edge i of ring only (exposed roof edge) [City aerial, la_mem1].
    cap: ends (0 = start, 1 = end) where the coping stops against a flush wall and needs its lip closed."""
    inner, outer = ak.offset_ring(ring, -t), ak.offset_ring(ring, lip)
    j = (i + 1) % len(ring)
    ak.Wall(inner[i], inner[j]).quad(K, "lo", BRICK if z_roof > 7 else CREAM, 0,
                                     math.dist(inner[i], inner[j]), z_roof, top, facing=-1)
    ak.Wall(outer[i], outer[j]).quad(K, "lo", CREAM, 0, math.dist(outer[i], outer[j]), top - 0.3, top)
    K.face("lo", CREAM, [(*outer[i], top), (*outer[j], top), (*inner[j], top), (*inner[i], top)], (0, 0, 1))
    K.face("lo", CREAM, [(*outer[i], top - 0.3), (*outer[j], top - 0.3), (*ring[j], top - 0.3),
                         (*ring[i], top - 0.3)], (0, 0, -1))
    for e in cap:
        n = (i, j)[e]
        t = ak.Wall(ring[i], ring[j]).t
        K.face("lo", CREAM, [(*p, z) for p, z in ((ring[n], top - 0.3), (outer[n], top - 0.3), (outer[n], top), (ring[n], top))],
               ((2 * e - 1) * t[0], (2 * e - 1) * t[1], 0))


def on_se(w):
    """F01 wall under the SE block, which portico() and entrance_bay() draw over two storeys."""
    x, y = w.p(w.L / 2, 0, 0)[:2]
    return (x > -11 and y < -35.5) or x > 22.5 or (x > 16.3 and -12.5 < y < -11.4)


def plaza_wall(K, w, z1):
    """F01 on the plaza: two precast bands with open joints, brick set back below, piers at the ends, wall lamps
    [la_mem1, la_mem2]; the 2 m window is near the N end."""
    north = w.p(w.L, 0, 0)[1] > 10
    ops = []
    if north:
        ops = [(0.55, 5.7, PLAZA_Z, 5.2, (), BRICK), (5.72, 7.65, PLAZA_Z + 0.05, 5.2, ())]
    elif w.L > 4:
        ops = [(0.4, w.L - 0.4, PLAZA_Z, 5.2, (), BRICK)]
    windows(K, w, BASE[0], z1, CREAM, ops, depth=0.25, rails=(-0.65,))
    end = w.L - 1.5 if north else w.L
    with K.tinted(SHADOW):
        w.quad(K, "md", CREAM, 0.0, end, 5.76, 5.87, o=0.01)
        if ops:
            w.quad(K, "md", CREAM, 0.3, end, 5.2, 5.26, o=0.01)
        for u in ak.spaced(w.L, 0.42, 4.6, 0.6):
            w.box(K, "hi", FRAME, *u, 6.3, 6.45, 0, 0.32)


def f01_wall(K, w, z1):
    """Precast base with deep windows [seen NE pano, sv_NW, BR_CHC_MFH sv_SE]; the N wing's NW walls are brick [sv_NW]."""
    x, y = w.p(w.L / 2, 0, 0)[:2]
    g = max(ground((x, y)), 0.0)
    if x > 15.9 and -12 < y < 17.5:
        return plaza_wall(K, w, z1)
    if key(w) == (-42.9, 2.6):                    # SW face N of the pedway: under the F02 windows [sv_NW]
        cols, zs, zh = [(a + 0.55, a + 4.2) for a, _, _ in SW[:4]], 3.2, 5.2
    elif key(w) == (-26.4, -26.0):                # S of the pedway [BR_CHC_MFH sv_SE]
        cols, zs, zh = [(0.7, 3.9), (6.9, 10.1)], g + 0.3, 5.1
    elif w.n[1] < -0.95:                          # S face of the low SW corner
        cols, zs, zh = [(0.85, 3.35), (5.05, 9.35)], g + 0.3, 5.1
    else:
        cols = ak.spaced(w.L, 3.0, 6.0, 1.0) or ([(0.5, min(w.L - 0.5, 3.5))] if w.L > 2.4 else [])
        cols, zs, zh = cols if 5.0 - g > 1.2 else [], g + 0.4, 5.4      # short arc facets: one each
    brick = w.n[0] < -0.3 and y > 8.5 and x < -8
    ops = [(a, b, zs, zh, ((a + b) / 2,)) for a, b in cols]
    with K.tinted((1, 1, 1) if brick else TAN):
        if key(w) in ENT:
            holed(K, w, "lo", CREAM, BASE[0], z1, ent_hole(w))
            entrance(K, w)
        else:
            windows(K, w, BASE[0], z1, BRICK if brick else CREAM, ops, depth=0.35)


def upper_wall(K, w, k, z0, z1, idx):
    """Brick storey k (1 = F02) with the windows of WIN; faces no photo shows follow their neighbours [inferred]."""
    L = w.L
    if key(w) in WIN:
        ops = WIN[key(w)].get(k, [])
    elif nw_face(w):                                           # blank but for one stack by the W corner [sv_NW]
        ops = [(L - 6.3, L - 1.15, (L - 4.4, L - 3.05))]
    elif terrace(w):
        sparse = k == 1 or (k == 2 and idx % 2) or L < 3.5     # F04 one per facet, F03 every other [seen NE pano]
        ops = [] if sparse else [(L / 2 - 0.85, L / 2 + 0.85, ())]
    elif w.n[1] > 0.8 and w.n[0] < -0.4:                       # short NW walls: blank [sv_NW]
        ops = []
    elif k == 3:                                               # F04 arc: single windows [sv_NW]
        ops = [(a, b, ()) for a, b in ak.spaced(L, 1.95, 3.25, 0.6)]
    else:
        ops = [(a, b, (a + 1.55, a + 3.2)) for a, b in ak.spaced(L, 4.75, 6.55, 0.8)]
    windows(K, w, z0, z1, BRICK, [(a, b, SILL[k], HEAD[k], us) for a, b, us in ops])


def portico(K, w, bays, u1, piers):
    """Two-storey precast frame on wall w up to u1 [la_mem2, sv_S2]: bays (u0, u1, zbottom, mullion us[, infill
    material]) stand back between piers (u0, u1, proud) under a header; glazed bays have a pale panel at the F02 floor."""
    windows(K, ak.Wall(w.a, w.p(u1, 0, 0)[:2]), BASE[0], BASE[2], CREAM,
            [(a, b, z, 9.65, *rest) for a, b, z, *rest in bays], depth=0.4, rails=(2.3, 4.2, 5.1, 7.0))
    for a, b, z, us, *m in bays:
        if not m:
            with K.tinted((0.52, 0.68, 0.66)):
                w.quad(K, "md", CREAM, a, b, 5.12, 6.98, o=-0.38)
            with K.tinted(VISION):
                for za, zb in ((z, 5.12), (6.98, 9.65)):
                    w.quad(K, "md", GLASS, a, b, za, zb, o=-0.38)
    for a, b, out in piers:
        w.box(K, "md", CREAM, a, b, BASE[0], 10.2, 0, out)
    for out in sorted({o for *_, o in piers}):
        mine = [x for a, b, o in piers if o == out for x in (a, b)]
        w.box(K, "md", CREAM, min(mine), max(mine), 10.2, PORT_TOP, 0, out)


def entrance_bay(K, n, e, e0):
    """Main plaza entrance: two-storey recess cut into the NE corner of the SE block, one square brick column on the
    corner, glazed back walls, door pair [la_mem2]. n, e = N and E walls (e runs S to N), e0 = where the portico ends."""
    n0, n1, e1, e2, z0, z1 = 1.2, 3.35, 20.2, 22.85, PLAZA_Z, 9.65
    holed(K, n, "lo", BRICK, BASE[0], BASE[2], [(n0, n1, z0, z1)])
    for a, b, za, zb in ((e0, e1, BASE[0], BASE[2]), (e2, e.L, BASE[0], BASE[2]), (e1, e2, BASE[0], z0), (e1, e2, z1, BASE[2])):
        e.quad(K, "lo", BRICK, a, b, za, zb)
    cx, cy = n.p(n0, 0, 0)[0], e.p(e2, 0, 0)[1]             # column inner corner
    bx, by = n.p(n1, 0, 0)[0], e.p(e1, 0, 0)[1]             # recess back corner
    ex, ny = e.a[0], n.p(n0, 0, 0)[1]
    K.face("lo", BRICK, [(cx, cy, z0), (cx, ny, z0), (cx, ny, z1), (cx, cy, z1)], (-1, 0, 0))
    K.face("lo", BRICK, [(cx, cy, z0), (ex, cy, z0), (ex, cy, z1), (cx, cy, z1)], (0, -1, 0))
    floor = [(bx, by), (ex, by), (ex, n.a[1]), n.p(n1, 0, 0)[:2]]
    K.poly("lo", "cf_pavement", floor, z0 + 0.01)
    K.poly("lo", CREAM, floor, z1, up=False)
    back = ak.Wall((ex, by), (bx, by))
    with K.tinted(VISION):
        back.quad(K, "lo", GLASS, 0, back.L, z0, z1)
    bars(K, back, 0, back.L, z0, z1, (back.L / 3, 2 * back.L / 3), (6.1, 7.9), 0)
    door = ak.Wall((bx, by), n.p(n1, 0, 0)[:2])
    ak.entrance(K, door, 0.02, door.L - 0.02, z=z0, top=z1, at=2.5, doors=2, head=2.3, recess=0.05, glass=GLASS,
                frame=FRAME, wall=BRICK, stone="cf_pavement", opener=(1.2, 0.8))


def f01_roof(ring):
    """F01 roof without the SE block, whose recessed bays rise past it."""
    keep = [p for p in ring if not (p[0] > 16.5 and p[1] < -11.4 or p[1] < -35 and p[0] > -10.9)]
    i = keep.index((-11.0, -35.7)) + 1
    return keep[:i] + [(-11.0, -33.5), (19.0, -33.5), (19.0, -16.5), (16.2, -16.5)] + keep[i:]


def floors(K):
    rings = [mk.ring(O["osm_footprint"]), mk.ring(F02), mk.ring(F03),
             mk.ring(O["floors"]["04"]["polygons"][0]["exterior"])]
    # F02 starts at x -11 on the S face: move the OSM vertex there so the F01 parapet ends with it
    rings[0] = [(-11.0, -35.7) if (round(x, 1), round(y, 1)) == (-10.3, -35.7) else (x, y) for x, y in rings[0]]
    a, b = F03[2], F03[3]
    back = tuple(p + (q - p) * SETBACK / math.dist(a, b) for p, q in zip(a, b))
    snap = {(22.6, -11.9): (22.75, -11.9), (22.5, -35.5): (22.75, -35.7),     # F04 stands flush on F03 there [sv_S]
            (-43.2, 2.6): a, (-43.2, 2.7): a, (-39.2, -3.7): back}            # and at the W corner [sv_NW]
    rings[3] = [snap.get((round(x, 1), round(y, 1)), (x, y)) for x, y in rings[3]]
    for k, ring in enumerate(rings):
        upper = rings[k + 1] if k < 3 else None
        top = ROOF[k] + PAR
        for i, w in enumerate(ak.walls(ring)):
            if (k == 0 and on_se(w)) or (k == 1 and key(w) in SE_KEYS):
                continue                              # two-storey SE block walls, below
            cov = covered(w, upper) or (k == 2 and key(w) == F03[2])
            z1 = BASE[k + 1] if cov else top
            if k == 0:
                f01_wall(K, w, z1)
            else:
                upper_wall(K, w, k, BASE[k], z1, i)
                if k == 1 and not covered(w, rings[0]):   # behind an F01 roof: brick down to it
                    w.quad(K, "lo", BRICK, 0, w.L - (11.4 if nw_face(w) else 0), ROOF[0] - 0.05, BASE[1])
            if not cov:
                parapet_edge(K, ring, i, ROOF[k], top, cap=(1,) if k == 1 and key(w) == F02[1] else ())
            elif k == 2 and key(w) == F03[2]:             # free roof edge only past the set-back
                w.quad(K, "lo", BRICK, SETBACK, w.L, BASE[3], top)
                parapet_edge(K, ring[:i + 1] + [back] + ring[i + 1:], i + 1, ROOF[k], top, cap=(0,))
        K.poly("lo", "cf_roof_white", f01_roof(ring) if k == 0 else ring, ROOF[k])
    s, e, n = (ak.Wall(a, b) for a, b in zip(SE, SE[1:]))
    us = [0.6] + [x - s.a[0] for x in S_FLAT[1:] + S_PIERS] + [s.L - 0.6]
    glazed = [(a + 0.9, b - 0.9, 1.5, ((a + b) / 2,)) for a, b in zip(us, us[1:])]
    portico(K, s, glazed, s.L, [(u - 0.6, u + 0.6, 0.15) for u in us[:2]] +
            [(us[2] - 0.6, us[2] + 0.6, 0.5)] + [(u - 0.6, u + 0.6, 0.5) for u in us[3:-1]] + [(us[-1] - 0.6, s.L + 0.5, 0.5)])
    ue = [0.6] + [y - e.a[1] for y in E_PIERS]
    bays = [(ue[0] + 0.9, ue[1] - 0.9, 0.3, ((ue[0] + ue[1]) / 2,))]
    bays += [(a + 0.9, b - 0.9, 0.3, (), BRICK) for a, b in zip(ue[1:], ue[2:])]
    portico(K, e, bays, ue[-1] + 0.6, [(max(u - 0.6, 0), u + 0.6, 0.5) for u in ue])
    entrance_bay(K, n, e, ue[-1] + 0.6)


def ped_face(K, w, c, sgn, wins, u0, u1, dz=0.0, trusses=()):
    """One long face of the pedway between u0 and u1: concrete beam, brick, ribbon windows given in metres s from
    the MFH wall (u = c + sgn * s) with a pale panel in the lowest third and the steel diagonals behind the glass
    [BR_CHC_MFH sv_SE_zoom, sv_NW]. Shared with models/BR_CHC_MFH, whose z = 0 is dz lower."""
    zb, zs, zm, zh, zt = (z + dz for z in (6.9, SILL[1], 8.1, HEAD[1], PED_Z[2]))
    w.box(K, "lo", CREAM, u0, u1, PED_Z[0] + dz, zb, 0, 0.12)
    ops, u = [], u0
    for a, b in sorted(sorted((c + sgn * s, c + sgn * t)) for s, t in wins):
        a2, b2 = max(a, u0), min(b, u1)
        if b2 - a2 > 0.05:
            ops.append((a2, b2, a, b))
    w.quad(K, "lo", BRICK, u0, u1, zb, zs)
    w.quad(K, "lo", BRICK, u0, u1, zh, zt)
    for a, b, full0, full1 in ops:
        w.quad(K, "lo", BRICK, u, a, zs, zh)
        u, d = b, -0.18
        with K.tinted(PED_PANE):
            w.quad(K, "lo", PED_GLASS, a, b, zs, zh, o=d)
        with K.tinted(PALE):
            w.quad(K, "lo", "cf_roof_white", a, b, zs, zm, o=d + 0.02)
        P, t = w.p, w.t
        for v, true, f in ((a, a == full0, 1), (b, b == full1, -1)):
            if true:
                K.face("lo", BRICK, [P(v, 0, zs), P(v, d, zs), P(v, d, zh), P(v, 0, zh)], (t[0] * f, t[1] * f, 0))
        K.face("lo", BRICK, [P(a, 0, zh), P(b, 0, zh), P(b, d, zh), P(a, d, zh)], (0, 0, -1))
        K.face("lo", BRICK, [P(a, 0, zs), P(b, 0, zs), P(b, d, zs), P(a, d, zs)], (0, 0, 1))
        step = (full1 - full0) / 4
        bars(K, w, a, b, zs, zh, [m for m in (full0 + step * i for i in (1, 2, 3)) if a < m < b], (zm, zh - 0.8), d)
    w.quad(K, "lo", BRICK, u, u1, zs, zh)
    for s, t in trusses:
        with K.tinted((0.8, 0.84, 0.84)):
            for p, q in ((s + 0.25, (s + t) / 2 - 0.1), (t - 0.25, (s + t) / 2 + 0.1)):
                ak.rod(K, "hi", FRAME, w.p(c + sgn * p, -0.13, zh - 0.05), w.p(c + sgn * q, -0.13, zm + 0.05), 0.07)


def pedway(K):
    ped = mk.ring(PED)
    soffit, _, roof = PED_Z
    for w in ak.walls(ped):
        if w.L < 5:
            continue                              # SW end (BR_CHC_MFH continues) and the NE end inside MFH
        if w.n[1] > 0:
            ped_face(K, w, PED_START["N"], 1, PED_WIN["N"], 1.4, w.L, trusses=PED_WIN["N"][:1])
        else:
            ped_face(K, w, w.L - PED_START["S"], -1, PED_WIN["S"], 0, w.L - 0.95, trusses=PED_WIN["S"][:1])
    with K.tinted(PED_ROOF):
        K.poly("lo", "cf_roof_white", ped, roof)
    K.poly("lo", CREAM, ped, soffit, up=False)


def plaza(K):
    ring, fp = mk.ring(PLAZA), mk.ring(O["osm_footprint"])
    for w in ak.walls(ring):
        if ak.inside(w.p(w.L / 2, 1.0, 0)[:2], fp):
            continue                              # edges against MFH
        if key(w) in ENT:
            with K.tinted(TAN):
                holed(K, w, "lo", CREAM, BASE[0], PLAZA_Z, ent_hole(w))
            entrance(K, w)
        else:
            with K.tinted(TAN):
                w.quad(K, "lo", CREAM, 0, w.L, BASE[0], PLAZA_Z)
        ak.railing(K, [w.p(0, -0.1, 0)[:2], w.p(w.L, -0.1, 0)[:2]], PLAZA_Z, FRAME, post=2.0)
    K.poly("lo", "cf_pavement", ring, PLAZA_Z)


def roof_parts(K):
    r = ak.offset_ring(PH, 0.06)                  # just proud of the F04 parapet it stands on
    ak.prism(K, r, ROOF[3], PH_TOP, BRICK)
    ak.parapet(K, r, PH_TOP - 0.4, 0.4, BRICK, CREAM, "cf_roof_white", t=0.2)
    for x, y, w, d, h, a in UNITS:
        ak.prism(K, mk.rect(x, y, w, d, a), ROOF[3], ROOF[3] + h, "cf_rooftop_mech", "cf_rooftop_mech", tag="hi")
    lad = ak.Wall(F02[13], F02[14])               # caged ladder on the F02 terrace wall [la_mem1], simplified
    with K.tinted((0.8, 0.55, 0.5)):
        for u in (0.1, 0.65):
            ak.rod(K, "hi", FRAME, lad.p(u, 0.15, ROOF[0]), lad.p(u, 0.15, 12.3), 0.05)
        for i in range(9):
            lad.box(K, "hi", FRAME, 0.1, 0.65, 6.9 + 0.55 * i, 6.94 + 0.55 * i, 0.13, 0.17)
        for z in (8.6, 9.8, 11.0, 12.2):
            lad.box(K, "hi", FRAME, 0.0, 0.75, z, z + 0.05, 0.1, 0.8)


def build():
    K = ak.Kit()
    K.tint.update(TINT)
    floors(K)
    pedway(K)
    plaza(K)
    roof_parts(K)
    return K


def _aerial_cam():
    """ref1_aerial (480 x 300, near-orthographic): fit, then pull in along the ray to 1500 m."""
    world = [(22, -36, 20.2), (22, -36, 1.5), (-43, 3, 20.2), (23, -12, 20.2), (-23, 14, 20.2)]
    px = [(282, 161), (283, 201), (122, 107), (280, 148), (152, 99)]
    f = mk.fit_camera(world, px, (480, 300), guess=((0, -1400, 520), (0, -10, 10), 370.0))
    tgt = (0.0, -10.0, 10.0)
    d = [a - b for a, b in zip(f["loc"], tgt)]
    dist = math.sqrt(sum(v * v for v in d))
    f["loc"] = [b + v * 1500 / dist for b, v in zip(tgt, d)]
    f["lens"] *= 1500 / dist
    return f


CAMERAS = {"ref1_aerial": (_aerial_cam(), (480, 300)),
           "ent_e": (((53.5, -13.5, 1.7), (48.8, -6.6, 1.6), 24.0), (1024, 640)),
           "ent_s": (((29.0, -31.0, 1.7), (26.0, -22.0, 1.6), 24.0), (1024, 640)),
           "ent_plaza": (((27.0, -3.0, 5.4), (20.5, -13.0, 6.0), 24.0), (1024, 640)),
           "ent_nw": (((-41.5, 5.3, 4.3), (-34.2, 9.4, 3.4), 24.0), (1024, 640))}
# View-only (renders/view_only/), fitted to the photos on wall corners and roof lines (Dec 2026): the reported
# pano positions are 2-15 m off. la_* = Apple Look Around (768 x 525), sv_* = UC Geospatial photo spheres.
VIEWS = {
    "la_mem1": ak.sv_cam(29.1, 11.3, 5.75, 267.3, 0, 54.9, (768, 525)),       # survey_la_mem_1.jpg
    "la_mem2": ak.sv_cam(29.1, 11.3, 5.75, 215.0, 0, 54.9, (768, 525)),       # survey_la_mem_2.jpg
    "sv_NW": ak.sv_cam(-70.0, 19.5, 4.8, 115.8, 0, 80, (1280, 577)),
    "sv_E_b": ak.sv_cam(43.6, -28.1, 5.5, 240, 0, 80, (1280, 577)),
    "sv_S": ak.sv_cam(43.6, -28.1, 5.5, 297, 0, 80, (1280, 577)),
    "sv_S2": ak.sv_cam(17.1, -53.4, 4.7, 350, 7, 75, (1280, 800)),
    "sw_high": (((-60.0, -60.0, 28.0), (-10.0, -10.0, 8.0), 32.0), (1024, 640)),
    "ne_high": (((35.0, 55.0, 30.0), (0.0, 5.0, 7.0), 30.0), (1024, 640)),
    "nw_high": (((-75.0, 30.0, 30.0), (-15.0, -5.0, 8.0), 30.0), (1024, 640)),        # checks, no photo
    "se_high": (((60.0, -65.0, 35.0), (5.0, -10.0, 8.0), 32.0), (1024, 640)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.01, 0.0), 180.0), (700, 700)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Murray Fraser Hall", storeys=4,
                  notes="F01 precast base (with mezzanine) under three brick storeys stepping back to the NE")


if __name__ == "__main__":
    main()
