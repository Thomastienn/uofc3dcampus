"""KA: Kananaskis Hall (1965 Y-plan residence) on the archkit pipeline (models/_tools/REMODEL.md).
References, sources and the [seen]/[lidar]/[inferred] ledger: refpack/REFS.md.

Run inside Blender:  import runpy; runpy.run_path("/abs/models/KA/build.py")["main"]()

Frame: +X east, +Y north, +Z up, metres; origin = vertex mean of OSM way/25619423 (outlines.json);
z = 0 = grade at the main (east) entrance. Heights [lidar] NRCan HRDEM 1 m, datum + 0.3 = z 0.

Facades follow Street View of Jul-Aug 2026: bowed spandrels between piers, bronze windows with a wide pane, blank
aggregate wing ends, red and grey-blue panel strips in the notch beside each long face and in the SW junction. The core
top is open on the east and north-east (well, pierced screen): City aerial Sep 2026 and ref1 (about 2006).

OSM entrance nodes (osm_doors.py; Overpass blocked, so no node ids, positions from osm_paths.json):
  east junction vertex 25 (10.8, -1.3) entrance=yes  -> main entrance [seen sv Jul-Aug 2026 + ref1], position OSM
  SW junction vertex 10 (-3.9, -6.8)   entrance=yes  -> second entrance, at the foot of the panel strip 1.7 m west of
                                          the node [strip and dark foot seen sv_entSW_d Aug 2026; door look: twin RU]
  south wing end vertex 23 (15.1, -26.6) entrance=exit -> exit at the foot of the notch strip, 2.6 m south of the node
                                          [strip seen sv_exitE; door inferred from RU, whose OSM exit node is there]
  (-43.0, 26.3) access=private entrance=yes lies 18 m off the footprint: not modelled (not seen in sv Aug 2026).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or "KA"
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 2                          # ref1_grizzwald (PD), ref2_qyd_aerial (CC BY 2.5)
LO_MERGE = {"cf_concrete_grey": "cf_precast_cream", "cf_glass_dark": "cf_glass_blue",
            "cf_mullion_bronze": "cf_precast_cream", "cf_metal_white": "cf_precast_cream"}

# ------------------------------------------------------------------ heights (z 0 = entrance grade) ----
SK = -0.4                         # wall foot, under the render ground [lidar: ground +0.0..+0.3 above datum]
BASE = 1.65                       # half-sunk basement
STOREY = 2.75                     # 7 window rows [seen ref1; osm levels=7]
ROOF = BASE + 7 * STOREY          # 20.9 wing roof [lidar 21.0]
WING_TOP = ROOF + 0.3             # wing parapet
CORE_Z = 24.6                     # hexagonal centre [lidar 24.9 - 0.3]
CORE_ROOF = CORE_Z - 0.2
WELL = 22.0                       # floor of the open well on the east side of the core [lidar 22.2, inferred +-0.5]
PENT_TOP = 26.6                   # raised centre roof [lidar 26.9 - 0.3]
LOW = (0.2, 0.95)                 # basement slot
ROWS = [(BASE + k * STOREY + 0.85, BASE + k * STOREY + 2.25) for k in range(7)]
DOOR_TOP = 2.45                   # doors at the foot of a panel strip

WALL, GLASS, STONE = "cf_precast_cream", "cf_glass_blue", "cf_concrete_grey"
FRAME, DARK, PANEL, GRAVEL = "cf_mullion_bronze", "cf_glass_dark", "cf_metal_white", "cf_roof_gravel"
K_WALL = (0.92, 0.95, 1.0)        # pale grey-cream [seen sv_exitE, Aug 2026: sunlit (210, 211, 200)]
AGG = (0.84, 0.83, 0.86)          # aggregate end walls, greyer [seen sv_faceW, Aug 2026]
RUBBLE = (0.74, 0.67, 0.62)       # brown stone panels and planter walls [seen sv_entE_door, Jul 2026]
LEAF = (0.27, 0.17, 0.13)         # dark brown door leaves [seen sv_exitE_zoom, Aug 2026]
K_GLASS = (0.88, 0.84, 0.82)       # dark and neutral in the shade [seen sv_exitE2, sv_faceN, Aug 2026]
IN_WELL = (0.55, 0.55, 0.55)      # walls in the well: the holes of the screen read dark [seen ref1]
RED, PANE = (0.85, 0.18, 0.21), (0.40, 0.50, 0.54)   # strip panels [seen sv_exitE: red (190, 40, 45), glass (64, 87, 100)]
# strip rows beside the windows, top to bottom; R = red, D = dark glass [seen sv_exitE, Aug 2026: south wing]
STRIP = ["DR", "RR", "DR", "RR", "RR", "DR", "RR"]

# OSM ring indices
CORE = [7, 13, 24, 26, 35, 38]
WINGS = [[38, 0, 1, 2, 3, 5, 6, 7], [13, 15, 16, 18, 19, 21, 22, 24], [26, 27, 28, 29, 30, 33, 34, 35]]
LONG = {(38, 0), (6, 7), (13, 15), (22, 24), (26, 27), (34, 35)}
NOTCH = {(3, 5), (19, 21), (30, 33)}              # wall set back about 1 m between the end wall and a long face

# core roof plan [seen City aerial Sep 2026, lean removed; heights lidar]
A, B, C, D, E = (3.9, -7.75), (6.46, 8.94), (6.46, 4.2), (5.4, 3.0), (4.35, -2.9)   # west rim of the well
PENT = [E, D, (3.5, 4.75), (2.6, 8.2), (-3.5, 6.3), (-3.3, 0.05), (0.6, -4.1)]
MASTS = [(-2.9, 2.6, 80), (4.6, -0.2, 80), (0.0, 7.0, 15)]                          # antenna groups on its edges

# eye-level cameras; ent_* from the junction chords, see build()
CAMERAS = {"ref1_grizzwald": ({"loc": [100.24, -19.85, 1.6], "euler": [1.6921, -0.0079, 1.4028], "lens": 46.75},
                              (768, 576))}   # old fit: 6 points, eye 1.6 m, rms 6.9 px; junction = east one [inferred]

# view-only Street View matches (pano lat/lon -> model frame, eye 2.5 m; (c) Google, never committed)
VIEWS = {"sv_entE": ak.sv_cam(24.38, -0.98, 2.5, 270, 0, 80, (1280, 577)),
         "sv_entE_door": ak.sv_cam(24.38, -0.98, 2.5, 245, 0, 60, (1280, 577)),
         "sv_exitE": ak.sv_cam(34.71, -10.29, 2.5, 268, 0, 80, (1280, 577)),
         "sv_exitE2": ak.sv_cam(34.71, -10.29, 2.5, 232, 0, 40, (1280, 577)),
         "sv_faceN": ak.sv_cam(7.83, 32.11, 2.7, 196, 0, 80, (1280, 577)),
         "sv_faceW": ak.sv_cam(-45.32, 9.49, 2.3, 90, 0, 80, (1280, 577)),
         "sv_entSW_d": ak.sv_cam(-43.7, -24.16, 2.4, 70, 0, 80, (1280, 577)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 299.0), (900, 900)),     # City aerial Sep 2026
         "vo_air_E": (((70, -30, 62), (2, 1, 14), 38.0), (1024, 700))}


BAYS, HALF = (-2.65, 0.0, 2.65), 1.03             # junction columns [seen sv_entSW_d, sv_faceN Aug 2026; ref1]


def frames(K, w, a, b, za, zb, o, cuts=(0.15, 0.31, 0.69, 0.85)):
    """Bronze window frame just in front of the glass: wide pane between narrow vents [seen sv_exitE2, Aug 2026]."""
    n = len(cuts)
    for i, c in enumerate(cuts):
        u = a + c * (b - a)
        w.quad(K, "md" if 0 < i < n - 1 or n < 3 else "hi", FRAME, u - 0.035, u + 0.035, za, zb, o=o + 0.05)
    for z in (za, zb - 0.07):
        w.quad(K, "hi", FRAME, a, b, z, z + 0.07, o=o + 0.06)


def wing_long(K, w):
    """Piers, spandrels that bow out 0.1 m and windows from pier to pier, 6 bays [seen sv_faceN, sv_exitE2, Aug 2026]."""
    n, g, P = 6, -0.12, w.p
    bay = w.L / n
    zs = [SK, *(z for r in [LOW, *ROWS] for z in r), WING_TOP]
    for k in range(0, len(zs), 2):                          # spandrels
        za, zb = zs[k], zs[k + 1]
        w.quad(K, "lo_only", WALL, 0, w.L, za, zb)
        for i in range(n):
            a, b = i * bay, (i + 1) * bay
            plan = [(a, 0), (a + bay * 0.3, 0.1), (b - bay * 0.3, 0.1), (b, 0)]
            for (p, op), (q, oq) in zip(plan, plan[1:]):
                K.face("md", WALL, [P(p, op, za), P(q, oq, za), P(q, oq, zb), P(p, op, zb)], (*w.n, 0))
            for z, up in ((za, -1), (zb, 1)):
                if SK < z < WING_TOP:
                    K.face("md", WALL, [P(u, o, z) for u, o in [(a, g), *plan, (b, g)]], (0, 0, up))
    for za, zb in [LOW, *ROWS]:
        w.quad(K, "lo_only", GLASS, 0, w.L, za, zb)
        for i in range(n):
            a, b = i * bay + 0.25, (i + 1) * bay - 0.25
            w.quad(K, "md", GLASS, a - 0.05, b + 0.05, za, zb, o=g)
            frames(K, w, a, b, za, zb, g)
    for i in range(n + 1):                                  # piers reach back to the glass
        u = min(max(i * bay, 0.25), w.L - 0.25)
        w.box(K, "md", WALL, u - 0.25, u + 0.25, SK, WING_TOP - 0.12, g, 0.2)
        w.quad(K, "lo_only", WALL, u - 0.25, u + 0.25, LOW[0], WING_TOP - 0.12, o=0.06)


def blank(K, w, z0=SK, z1=WING_TOP):
    """End wall: aggregate panels, half a storey high, one upright joint [seen sv_faceW, Aug 2026]."""
    with K.tinted(AGG):
        w.quad(K, "lo", WALL, 0, w.L, z0, z1)
    with K.tinted((0.6, 0.6, 0.6)):
        for k in range(1, 15):
            z = BASE + k * STOREY / 2 - 0.3
            w.quad(K, "hi", WALL, 0.02, w.L - 0.02, z, z + 0.035, o=0.012)
        if w.L > 4:
            w.quad(K, "hi", WALL, w.L / 2 - 0.018, w.L / 2 + 0.018, z0, z1 - 0.12, o=0.02)


def strip(K, w, c, half, mirror=False):
    """Two columns of panels in a recess: beside each window a red / dark row, beside each spandrel two grey panes
    [seen sv_exitE, sv_entSW_d, Aug 2026]. The wall opening itself comes from ak.punched."""
    edges = [z for r in ROWS for z in r]
    for k, row in enumerate(reversed(STRIP)):
        z0, z1 = edges[2 * k], edges[2 * k + 1]
        bands = [(z0, z1, row[::-1] if mirror else row)]
        if k < 6:
            bands.append((z1, edges[2 * k + 2], "GG"))
        for za, zb, two in bands:
            for i, kind in enumerate(two):
                a = c - half if i == 0 else c
                mat, tint = {"R": (PANEL, RED), "D": (DARK, (1, 1, 1)), "G": (PANEL, PANE)}[kind]
                with K.tinted(tint):
                    w.quad(K, "md", mat, a + 0.04, a + half - 0.04, za + 0.03, zb - 0.03, o=-0.1)
                    if kind != "D":
                        w.quad(K, "lo_only", mat, a, a + half, za, zb, o=0.05)


def door(K, w, c, half, leaves):
    """Dark door in the foot of a panel strip, no canopy [seen on the twin RU, sv_NE Jun 2026; on KA hidden]."""
    ak.entrance(K, w, c - half, c + half, z=0.0, doors=leaves, leaf=0.85, head=2.2, top=DOOR_TOP, recess=0.3,
                glass=DARK, frame=FRAME, wall=WALL, stone=STONE)
    w.quad(K, "lo", WALL, c - half, c + half, SK, 0.0)


def notch(K, w, leaves=0):
    """Set-back wall next to a long face, with the panel strip [seen sv_exitE, sv_exitE2, Aug 2026: south wing]."""
    half = 0.9
    c = w.L - half - 0.12
    ak.punched(K, w, DOOR_TOP, WING_TOP, WALL, [(c - half, c + half, DOOR_TOP, ROWS[-1][1], DARK)], GLASS)
    for a, b in ((0, c - half), (c + half, w.L)):
        w.quad(K, "lo", WALL, a, b, SK, DOOR_TOP)
    strip(K, w, c, half)
    if leaves:
        door(K, w, c, half, leaves)
    else:
        w.quad(K, "lo", DARK, c - half, c + half, SK, DOOR_TOP)
        w.quad(K, "hi", FRAME, c - 0.04, c + 0.04, SK, DOOR_TOP, o=0.02)
    return c


def slots(c):
    """Louvre slots under the core roof, one over each bay [seen sv_entSW_d, Aug 2026]."""
    return [(c + d - 1.1, c + d + 1.1, 23.15, 24.05, DARK) for d in BAYS]


def window_ops(c, bays, rows):
    return [(c + d - HALF, c + d + HALF, *r) for d in bays for r in rows]


def junction(K, w, kind):
    """Chamfer between two wings: three equal columns of windows; runs up into the core.
    kind "sw": the middle column is a panel strip over a door [seen sv_entSW_d, Aug 2026];
    "n": windows only [seen sv_faceN, Aug 2026]; "e": over the main door, windows only [seen ref1, about 2006, and the
    twin RU, sv_W Jun 2026], open screen on top."""
    c, L = w.L / 2, w.L
    side = (BAYS[0], BAYS[2])
    kw = dict(depth=0.15)
    if kind == "sw":
        ops = window_ops(c, side, ROWS)
        ak.punched(K, w, DOOR_TOP, CORE_Z, WALL, ops + slots(c) + [(c - HALF, c + HALF, DOOR_TOP, ROWS[-1][1], DARK)],
                   GLASS, **kw)
        for a, b, d in ((0, c - HALF, side[0]), (c + HALF, L, side[1])):
            ak.punched(K, w, SK, DOOR_TOP, WALL, window_ops(c, [d], [LOW]), GLASS, u0=a, u1=b, **kw)
        strip(K, w, c, HALF, mirror=True)
        door(K, w, c, HALF, 2)
        ops += window_ops(c, side, [LOW])
    elif kind == "n":
        ops = window_ops(c, BAYS, [LOW, *ROWS])
        ak.punched(K, w, SK, CORE_Z, WALL, ops + slots(c), GLASS, **kw)
    else:
        ops = window_ops(c, BAYS, ROWS[1:])
        ak.punched(K, w, 4.2, 21.5, WALL, ops, GLASS, **kw)
        main_entrance(K, w, c)
        screen(K, w, 0.0, L)
    for a, b, za, zb in ops:
        frames(K, w, a, b, za, zb, -0.15, cuts=(0.2, 0.75))
    if kind != "e":
        for a, b, za, zb, _ in slots(c):
            for i in (1, 2, 3):
                u = a + i * (b - a) / 4
                w.box(K, "hi", WALL, u - 0.06, u + 0.06, za, zb, -0.15, -0.02)
    for u in (0.25, c - 1.33, c + 1.33, L - 0.25):
        w.box(K, "md", WALL, u - 0.2, u + 0.2, SK + 0.05, ROOF, 0, 0.15)
    for u in (c - 1.33, c + 1.33):                          # keeps the three columns apart in lo
        w.quad(K, "lo_only", WALL, u - 0.3, u + 0.3, 4.2 if kind == "e" else SK, ROOF, o=0.06)
    w.box(K, "md", FRAME, 0.0, L, ROOF + 0.2, ROOF + 0.28, 0, 0.04)     # flashing line runs on from the wing roofs


def screen(K, w, u0, u1):
    """Core wall open to the well behind it: posts, top beam, pierced panels [seen ref1, about 2006; the frame and the
    open well also in the City aerial, Sep 2026]."""
    z0, z1, pw = 21.5, 24.25, 0.22
    w.quad(K, "lo_only", WALL, u0, u1, z0, CORE_Z)
    w.quad(K, "md", WALL, u0, u1, z1, CORE_Z)
    w.quad(K, "md", WALL, u0, u1, z1, CORE_Z, o=-0.3, facing=-1)
    w.quad(K, "md", WALL, u0, u1, WELL, z0, o=-0.3, facing=-1)
    P = w.p
    for z, up in ((z0, 1), (z1, -1)):
        K.face("md", WALL, [P(u0, 0, z), P(u1, 0, z), P(u1, -0.3, z), P(u0, -0.3, z)], (0, 0, up))
    bay = (u1 - u0 - pw) / 3
    for i in range(4):
        u = u0 + i * bay
        w.box(K, "md", WALL, u, u + pw, z0, z1, -0.3, 0.0, back=True)
    m, r = 7, 7
    for i in range(3):
        a = u0 + i * bay + pw
        du, dz = (bay - pw) / m, (z1 - z0) / r
        for x in range(m):
            for y in range(r):
                if (x + y) % 2 == 0:
                    for f in (1, -1):
                        w.quad(K, "md", WALL, a + x * du, a + (x + 1) * du, z0 + y * dz, z0 + (y + 1) * dz, o=-0.15, facing=f)


def main_entrance(K, w, c):
    """East junction: dark brown double door between two bays of rubble stone with a low window over it, thin slab
    canopy across all three bays, 3 steps, stone planter walls [seen sv_entE_door Jul 2026, sv_exitE_zoom Aug 2026, a tree
    in the way; canopy width and side bays from the twin RU, sv_W Jun 2026]. Leaf width, recess, step size [inferred]."""
    a, b, h, fl, top = c - 3.75, c + 3.75, 1.1, 0.45, 3.9
    for u0, u1 in ((0, a), (b, w.L)):
        w.quad(K, "lo", WALL, u0, u1, SK, 4.2)
    w.quad(K, "lo", WALL, a, b, top, 4.2)
    w.quad(K, "lo", WALL, c - h, c + h, SK, fl)
    for u0, u1, d in ((a, c - h, BAYS[0]), (c + h, b, BAYS[2])):
        with K.tinted(RUBBLE):
            ak.punched(K, w, SK, top, STONE, [(c + d - HALF, c + d + HALF, 2.9, top - 0.05)], GLASS, u0=u0, u1=u1)
        frames(K, w, c + d - HALF, c + d + HALF, 2.9, top - 0.05, -0.15, cuts=(0.5,))
    ak.entrance(K, w, c - h, c + h, z=fl, doors=2, leaf=0.95, head=2.9, top=top, recess=0.3, glass=GLASS, frame=FRAME,
                wall=WALL, stone=STONE, canopy=dict(out=1.3, z=4.15, thick=0.18, u=(c - 4.1, c + 4.1), mat=WALL, soffit=WALL),
                steps=dict(ground=0.0, n=3, run=0.33, landing=1.3, u=(c - 3.5, c + 1.5)))
    with K.tinted(LEAF):                                    # solid lower part of the leaves
        for u in (c - 0.87, c + 0.1):
            w.box(K, "md", PANEL, u, u + 0.77, fl + 0.05, 1.75, -0.29, -0.21)
    for u0, u1, o in ((c + 1.55, c + 3.9, 2.0), (c - 3.9, c - 3.55, 2.3)):
        with K.tinted(RUBBLE):
            w.box(K, "md", STONE, u0, u1, -0.2, 0.95, 0.0, o)
        w.box(K, "md", STONE, u0 - 0.05, u1 + 0.05, 0.95, 1.03, 0.0, o + 0.05, bottom=STONE)


def core_roof(K, hexa):
    """Gravel roof with a raised centre; the east side is an open well [seen City aerial Sep 2026]."""
    c7, c13, c24, c26, c35, c38 = hexa
    ak.parapet(K, hexa, CORE_ROOF, 0.2, WALL, WALL, GRAVEL, tag="lo_only")
    west = [c7, c13, A, E, D, C, B, c35, c38]
    K.poly("md", GRAVEL, west, CORE_ROOF)
    K.poly("md", GRAVEL, [A, c24, c26, B, C, D, E], WELL)
    for p, q in ((A, E), (E, D), (D, C), (C, B)):
        w = ak.Wall(p, q)
        with K.tinted(IN_WELL):
            w.quad(K, "md", WALL, 0, w.L, WELL, CORE_ROOF)
    inner, outer = ak.offset_ring(hexa, -0.3), ak.offset_ring(hexa, 0.04)
    for i in range(6):
        j = (i + 1) % 6
        K.face("md", WALL, [(*outer[i], CORE_Z), (*outer[j], CORE_Z), (*inner[j], CORE_Z), (*inner[i], CORE_Z)], (0, 0, 1))
        ak.Wall(outer[i], outer[j]).quad(K, "md", FRAME, 0, ak.Wall(outer[i], outer[j]).L, CORE_Z - 0.1, CORE_Z)
        if i not in (2, 3):
            w = ak.Wall(inner[i], inner[j])
            w.quad(K, "md", WALL, 0, w.L, WELL if i == 1 else CORE_ROOF, CORE_Z, facing=-1)
    ak.prism(K, PENT, CORE_ROOF, PENT_TOP, WALL, GRAVEL)
    ak.prism(K, mk.rect(8.5, 1.9, 3.4, 2.9, -14), WELL, 25.0, PANEL, PANEL, tag="md")   # white unit in the well
    for x, y, d in MASTS:                                   # antennas, top [lidar 29.1..29.5 - 0.3]
        (ax, ay), (bx, by) = ak.rotate([(x - 0.9, y), (x + 0.9, y)], d, (x, y))
        for px, py in ((ax, ay), (bx, by)):
            ak.rod(K, "hi", FRAME, (px, py, PENT_TOP), (px, py, 29.1), 0.05)
            ak.prism(K, mk.rect(px, py, 0.32, 0.2, d), 27.7, 28.9, PANEL, PANEL, tag="hi")
        for z in (27.4, 28.3):
            ak.rod(K, "hi", FRAME, (ax, ay, z), (bx, by, z), 0.04)


def pavers(K, a, b, o0, o1):
    """Row of pale pavers on a wing roof along the wall a -> b [seen City aerial Sep 2026]."""
    w = ak.Wall(a, b)
    with K.tinted((0.86, 0.85, 0.84)):
        K.face("md", STONE, [w.p(0.4, -o0, ROOF + 0.05), w.p(w.L - 0.4, -o0, ROOF + 0.05),
                             w.p(w.L - 0.4, -o1, ROOF + 0.05), w.p(0.4, -o1, ROOF + 0.05)], (0, 0, 1))


def build():
    K = ak.Kit()
    K.tint[WALL], K.tint[GLASS] = K_WALL, K_GLASS
    ring = mk.ring(O["osm_footprint"])
    cams = {}
    for ids in WINGS:
        wr = [ring[i] for i in ids]
        assert mk.area(wr) > 0
        for i, j in zip(ids, ids[1:]):
            w = ak.Wall(ring[i], ring[j])
            if (i, j) in LONG:
                wing_long(K, w)
            elif (i, j) in NOTCH:
                u = notch(K, w, leaves=1 if i == 19 else 0)     # south wing: exit
                if i == 19:
                    cams["ent_exit"] = ((w.p(u + 2, 9, 1.7), w.p(u, 0, 1.5), 24.0), (1024, 640))
            else:
                blank(K, w)
        ak.parapet(K, wr, ROOF, WING_TOP - ROOF, WALL, WALL, GRAVEL)
        for w in ak.walls(ak.offset_ring(wr, 0.06)):        # thin dark flashing [seen sv_entSW_d, ref1]
            w.quad(K, "md", FRAME, 0, w.L, WING_TOP - 0.07, WING_TOP)
    for i, j, mid in ((38, 0, 6.3), (13, 15, 6.0), (34, 35, 6.3)):
        pavers(K, ring[i], ring[j], 0.4, 1.3)
        pavers(K, ring[i], ring[j], mid, mid + 0.7)
    hexa = [ring[i] for i in CORE]
    assert mk.area(hexa) > 0
    for k, kind in enumerate(("sw", None, "e", "screen", "n", None)):
        w = ak.Wall(hexa[k], hexa[(k + 1) % 6])
        if kind == "screen":                                # over the north-east wing roof, open as far as the well
            u = ak.Wall(hexa[k], B).L
            w.quad(K, "lo", WALL, 0, w.L, ROOF, 21.5)
            w.quad(K, "lo", WALL, u, w.L, 21.5, CORE_Z)
            screen(K, w, 0.0, u)
        elif kind:
            junction(K, w, kind)
        else:
            w.quad(K, "lo", WALL, 0, w.L, ROOF, CORE_Z)
        if kind == "e":
            cams["ent_east"] = ((w.p(w.L / 2 + 3, 11, 1.7), w.p(w.L / 2, 0, 1.6), 24.0), (1024, 640))
        elif kind == "sw":
            cams["ent_sw"] = ((w.p(w.L / 2 + 2, 10, 1.7), w.p(w.L / 2, 0, 1.6), 24.0), (1024, 640))
    core_roof(K, hexa)
    CAMERAS.update(cams)
    return K


def main(render=True):
    K = build()
    return ak.run(K, CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Kananaskis Hall", storeys=7,
                  levels={"roof_z": ROOF, "core_z": CORE_Z, "pent_z": PENT_TOP},
                  notes="1965 Y-plan hall; z 0 = east entrance grade; heights [lidar]")


if __name__ == "__main__":
    main()
