"""RU: Rundle Hall, 1965 Y-plan residence (twin of Kananaskis Hall, KA), archkit build.
Three 7-storey wings (roof about 21 m) around a hexagonal core (about 25 m) with a set-back penthouse (about
26.6 m). Cream pier-and-spandrel precast over a half-sunk basement row; blank panelled wing ends; red and
blue-grey stair glazing in the notch of each wing end and over the NE door; open roof terrace on the west.
References and [seen]/[inferred] tags: refpack/REFS.md. Photos: Street View Jun-Aug 2026, City aerial Sep 2026.

OSM way/25619424 ring (outlines.json osm_footprint), vertex ids below are indices into that ring.
Entrances (OSM positions from data/osm_paths.json; node ids not looked up, Overpass blocked):
  W junction (7,13), entrance=yes at (-10.4, 2.1): main entrance [look seen sv 2026-06]
  NE junction (34,0), entrance=yes at (5.3, 6.4): courtyard entrance [look seen sv 2026-06]
  SW wing end notch (17,19), entrance=exit at (-21.8, -27.0): stair exit [look from the same notch of the E wing,
    seen sv_face_NE_wing 2026-06]
z = 0 is the ground at the entrances (LiDAR ground is within 0.2 m all round).
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # ref1_qyd_aerial.jpg (distant winter aerial)
PRE, GLS, CON, ROOFM = "cf_precast_cream", "cf_glass_blue", "cf_concrete_grey", "cf_roof_grey"
BRZ, AGG = "cf_mullion_bronze", "cf_aggregate"
LO_MERGE = {CON: PRE, AGG: PRE, BRZ: GLS}


def _cam(w, u, du, out, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), 24.0), (1024, 640))


_P = [tuple(p) for p in O["osm_footprint"]]
_W = ak.walls([_P[i] for i in (7, 13)] + [(0, 0)])[0]      # W junction chord, for the camera only
_NE = ak.walls([_P[i] for i in (34, 0)] + [(0, 0)])[0]
_X = ak.walls([_P[17], _P[19], (0, 0)])[0]
CAMERAS = {"ent_W": _cam(_W, 5.16, 3.0, 11.0), "ent_NE": _cam(_NE, 5.3, 3.0, 11.0),
           "ent_exit": _cam(_X, 1.3, 2.5, 9.0)}
VIEWS = {"sv_W": ak.sv_cam(-32, 1.4, 2.6, 90, 0, 45, (768, 346)),          # panos: refs/view_only/SHOTS.md
         "sv_W_close": ak.sv_cam(-32, 1.4, 2.6, 90, 0, 20, (768, 346)),
         "sv_NE": ak.sv_cam(20.8, 24.6, 2.6, 220, 0, 40, (768, 346)),
         "sv_NE_close": ak.sv_cam(20.8, 24.6, 2.6, 220, 0, 18, (768, 346)),
         "sv_face_NE_wing": ak.sv_cam(20.8, 24.6, 2.6, 170, 0, 80, (768, 346)),
         "sv_face_SW_wing": ak.sv_cam(-36, -20, 2.6, 60, 0, 80, (768, 346)),
         "sv_E": ak.sv_cam(45, -9.2, 2.6, 270, 0, 80, (768, 346)),
         "top": (((-1, 2, 160), (-1, 2.01, 0), 60.0), (768, 480)),
         "terrace": (((-46, 14, 44), (-6, 0, 22), 50.0), (768, 480)),
         "ends": (((60, 28, 22), (14, 0, 10), 32.0), (768, 480))}

# ------------------------------------------------------------ heights ----
# metres above z = 0 [lidar: HRDEM DSM minus ground: wing roof 21.2, core 24.9, penthouse 26.7, terrace 21.3]
BASE = 1.65                      # half-sunk basement row with low windows [seen sv 2026-06]
STOREY = 2.75                    # 7 window rows over it [seen sv_face_NE_wing 2026-06]
ROOF = 21.2                      # wing roof: flat, slab rim, no parapet [lidar; aerial 2026-09]
CORE_TOP = 24.8
PENT_TOP = 26.6
Z0 = -0.3                        # wall foot: viewer ground along the ring varies -0.23..+0.06

# tints: [sampled sv_face_NE_wing 2026-06 and aerial 2026-09]
END = (1.0, 0.99, 0.98)          # wing ends: exposed aggregate, pinkish grey-beige
RED, BLUE, DARK = (0.90, 0.31, 0.36), (1.0, 1.0, 1.0), (0.50, 0.55, 0.66)   # red is PRE, the others GLS
GRAVEL, SLAB, SHEET, EDGE = (1.0, 0.96, 0.87), (0.76, 0.75, 0.73), (0.72, 0.76, 0.85), (0.5, 0.6, 0.7)
BROWN, LEAF, RUBBLE = (0.55, 0.38, 0.30), (0.40, 0.31, 0.27), (0.60, 0.55, 0.50)

CORE = [7, 13, 21, 24, 34, 0]
WINGS = [[0, 1, 2, 3, 4, 5, 6, 7], [13, 14, 15, 16, 17, 19, 20, 21], [24, 25, 26, 27, 28, 31, 32, 34]]
LONG = {(0, 1), (6, 7), (13, 14), (20, 21), (24, 25), (32, 34)}
NOTCH = {(4, 5): None, (17, 19): "exit", (28, 31): "exit"}
R, D = RED, DARK
# stair glazing per window row, from the 1st to the 7th storey; the rows between are blue-grey
END_ROWS = [(D, R), (R, R), (D, R), (D, R), (R, R), (D, R), (D, R)]          # [seen sv_face_NE_wing 2026-06]
NE_ROWS = [(R, D, R), (D, R, D), (R, D, R), (R, R, D), (D, R, R), (D, R, D), (R, D, R)]  # 1, 4, 5, 6 seen; 2, 3, 7 [inferred]


def win_rows(k0=0):
    return [(BASE + k * STOREY + 0.85, BASE + k * STOREY + 2.25) for k in range(k0, 7)]


def windows(K, w, ops):
    """Bronze bars of each window: a wide pane between narrow vents [seen sv_NE 2026-06]."""
    for a, b, z0, z1 in ops:
        for f in ((0.2, 0.8) if b - a < 2.5 else (0.17, 0.3, 0.8)) if z1 - z0 > 0.8 else (0.33, 0.67):
            u = a + f * (b - a)
            w.quad(K, "md", BRZ, u - 0.035, u + 0.035, z0, z1, -0.12)


def wall(K, w, ops, u0=0.0, u1=None, z0=Z0, sill=None):
    ak.punched(K, w, z0, ROOF, PRE, ops, GLS, depth=0.16, frame=BRZ, sill=sill, u0=u0, u1=u1)
    windows(K, w, ops)


def bow(K, w, mat, a, b, z0, z1, d):
    """Spandrel that bows out between two piers [seen sv_face_NE_wing, sv_W 2026-06; depth about 0.12 m]."""
    s = 0.27 * (b - a)
    pts = [(a, 0), (a + s, d), (b - s, d), (b, 0)]
    for (ua, oa), (ub, ob) in zip(pts, pts[1:]):
        K.face("hi", mat, [w.p(ua, oa, z0), w.p(ub, ob, z0), w.p(ub, ob, z1), w.p(ua, oa, z1)], (*w.n, 0))
    for z, up in ((z0, False), (z1, True)):
        K.poly("hi", mat, [w.p(u, o, 0)[:2] for u, o in pts], z, up)


def long_face(K, w):
    n = max(1, round(w.L / 3.75))
    bay = w.L / n
    rw = win_rows()
    ops = [(i * bay + 0.26, (i + 1) * bay - 0.26) for i in range(n)]
    wall(K, w, [(a, b, z0, z1) for a, b in ops for z0, z1 in [(0.2, 0.95)] + rw])
    lows = [0.95] + [z1 for _, z1 in rw]
    highs = [z0 for z0, _ in rw] + [ROOF - 0.15]
    for a, b in ops:
        for z0, z1 in zip(lows, highs):
            bow(K, w, PRE, a, b, z0 + 0.01, z1 - 0.01, 0.12)
        with K.tinted(EDGE):
            bow(K, w, BRZ, a, b, ROOF - 0.15, ROOF + 0.01, 0.17)
    us = [min(max(i * bay, 0.23), w.L - 0.23) for i in range(n + 1)]
    ak.piers(K, w, us, 0.45, Z0 + 0.01, ROOF - 0.13, 0.28, PRE)
    for u in us:
        w.quad(K, "lo_only", PRE, u - 0.22, u + 0.22, Z0, ROOF - 0.15, 0.06)


def end_face(K, w):
    """Blank cast panels with open joints: 1.38 m high, about 2 m wide [seen sv_E, sv_exit 2026-06, aerial 2026-09]."""
    n, g = max(1, round(w.L / 2.1)), 0.02
    zs = [Z0] + [BASE + k * STOREY / 2 for k in range(14)] + [ROOF]
    with K.tinted(END):
        w.quad(K, "lo_only", AGG, 0, w.L, Z0, ROOF)
        for z0, z1 in zip(zs, zs[1:]):
            for i in range(n):
                w.quad(K, "md", AGG, i * w.L / n + (g if i else 0), (i + 1) * w.L / n - (g if i < n - 1 else 0), z0 + g, z1 - g)
        with K.tinted((0.45, 0.45, 0.45)):
            for z0, z1 in zip(zs, zs[1:]):
                w.quad(K, "md", AGG, 0, w.L, z1 - g, z1 + (g if z1 < ROOF else 0))
                for i in range(1, n):
                    w.quad(K, "md", AGG, i * w.L / n - g, i * w.L / n + g, z0 + g, z1 - g)
            w.quad(K, "md", AGG, 0, w.L, Z0, Z0 + g)


def stair_glass(K, w, u0, u1, rows):
    """Red and dark panels at the window rows, blue-grey between them, bronze bars; z from the door up."""
    n, rw = len(rows[0]), win_rows()
    cu = [u0 + i * (u1 - u0) / n for i in range(n + 1)]
    bands = [(*rw[k], rows[k]) for k in range(7)] + [(rw[k][1], rw[k + 1][0], (BLUE,) * n) for k in range(6)]
    for z0, z1, cols in bands:
        for a, b, c in zip(cu, cu[1:], cols):
            with K.tinted(c):
                w.quad(K, "lo", PRE if c == RED else GLS, a, b, z0, z1)
    for u in cu:
        c = min(max(u, u0 + 0.035), u1 - 0.035)
        w.box(K, "md", BRZ, c - 0.035, c + 0.035, rw[0][0], rw[6][1], 0, 0.06)
    for z in [z for z0, z1 in rw for z in (z0, z1)]:
        w.quad(K, "md", BRZ, u0, u1, z - 0.03, z + 0.03, 0.03)
    w.quad(K, "lo", PRE, u0, u1, rw[6][1], ROOF)


def dark_door(K, w, u0, u1, z, head, top, doors, at=None, **kw):
    """Brown leaves glazed in the upper part, dark glass over them [seen sv_NE_close, sv_W_close 2026-06]."""
    at = (u0 + u1) / 2 if at is None else at
    ak.entrance(K, w, u0, u1, z=z, doors=doors, leaf=0.95, at=at, head=head, top=top, recess=0.2, glass=(GLS, DARK),
                frame=(BRZ, BROWN), wall=(BRZ, BROWN), stone=(CON, (0.8, 0.8, 0.8)), **kw)
    with K.tinted(LEAF):
        for i in range(doors):
            c = at + (i - (doors - 1) / 2) * 0.95
            w.quad(K, "md", CON, c - 0.38, c + 0.38, z + 0.1, z + 1.2, -0.18)
    with K.tinted((0.7, 0.7, 0.7)):
        w.quad(K, "lo", CON, u0, u1, Z0, z)


def notch(K, w, door):
    """Stair glazing in the notch between a long face and the wing end. The door is seen on the E wing and mapped
    on the SW wing; the NW notch keeps dark glass at the foot [inferred]."""
    u0, u1, foot = 0.35, w.L - 0.06, win_rows()[0][0]
    for a, b in ((0, u0), (u1, w.L)):
        w.quad(K, "lo", PRE, a, b, Z0, ROOF)
    w.box(K, "md", PRE, 0.0, 0.3, Z0 + 0.01, ROOF - 0.13, 0, 0.12)
    if door:
        dark_door(K, w, u0, u1, 0.0, 2.1, foot, 1, u0 + 0.75)
    else:
        with K.tinted(DARK):
            w.quad(K, "lo", GLS, u0, u1, Z0, foot)
    stair_glass(K, w, u0, u1, END_ROWS)


def junction(K, w, kind):
    """Face between two wings: three equal window columns between slim piers [seen sv_W 2026-06; S: pier shadows and
    no strip in the aerial 2026-09, windows as on the twin, KA sv_faceN 2026-08]. NE: the middle one is the stair glazing over the door [seen sv_NE 2026-06]."""
    c, p = w.L / 2, min(2.7, (w.L - 1.5) / 3)
    h, rw = p / 2 - 0.27, win_rows()
    for s in (-1, 1):
        a, b = c + s * p - h, c + s * p + h
        ops = [(a, b, z0, z1) for z0, z1 in ([(2.5, 3.4)] + rw[1:] if kind == "W" else [(0.2, 0.95)] + rw)]
        wall(K, w, ops, *((0.0, c - h) if s < 0 else (c + h, w.L)), sill=PRE)
    if kind == "S":
        wall(K, w, [(c - h, c + h, z0, z1) for z0, z1 in [(0.2, 0.95)] + rw], c - h, c + h, sill=PRE)
    elif kind == "W":
        wall(K, w, [(c - h, c + h, z0, z1) for z0, z1 in rw[1:]], c - h, c + h, z0=3.35, sill=PRE)
        main_door(K, w, c, p, h)
    else:
        dark_door(K, w, c - h, c + h, 0.0, 2.05, rw[0][0], 2)
        stair_glass(K, w, c - h, c + h, NE_ROWS)
    ak.piers(K, w, [0.23] + [c + f * p for f in (-1.5, -0.5, 0.5, 1.5)] + [w.L - 0.23], 0.45,
             Z0 + 0.06, ROOF - 0.13, 0.26, PRE)
    if kind != "W":
        w.quad(K, "lo", PRE, 0, w.L, ROOF, CORE_TOP)
    if kind == "NE":                 # slots under the core roof [seen aerial 2026-09 as a dark line; 3 groups as on KA, sv 2026-08]
        gap = (w.L - 1.2) / 3
        with K.tinted(DARK):
            for i in range(3):
                w.quad(K, "md", GLS, 0.85 + i * gap, 0.35 + (i + 1) * gap, 23.4, 24.3, 0.03)


def main_door(K, w, c, p, h):
    """W main door [seen sv_W, sv_W_close 2026-06]: canopy over all three columns, a window over a rubble panel on each
    side, platform with 3 steps between low rubble walls."""
    dark_door(K, w, c - h, c + h, 0.4, 2.75, 3.35, 2,
              canopy=dict(out=1.7, z=3.8, thick=0.15, fascia=0.3, u=(c - 1.5 * p - 0.3, c + 1.5 * p + 0.3), mat=PRE),
              steps=dict(ground=0.0, n=3, run=0.33, landing=1.1, u=(c - 2.4, c + 2.4)))
    for s in (-1, 1):
        far = 1.5 * p + 0.3
        a, b = sorted((c + s * 2.41, c + s * far))
        w.box(K, "hi", CON, a, b, Z0, 0.39, 0.0, 1.05)
        with K.tinted(RUBBLE):
            w.box(K, "md", CON, c + s * p - h, c + s * p + h, 0.4, 2.4, 0.0, 0.05)
            w.box(K, "hi", CON, a, b, Z0, 0.75, 1.05, 1.45, back=True)
        w.box(K, "hi", CON, a - 0.04, b + 0.04, 0.76, 0.84, 1.0, 1.5, back=True)


def flat_roof(K, ring, z, rim, skip_last=False):
    """Roof flush with the wall head: thin dark edge, light slab rim, gravel-grey field [seen aerial 2026-09]."""
    outer, inner = mk.offset_ring(ring, 0.05), mk.offset_ring(ring, -rim)
    n = len(ring)
    for i in range(n):
        j = (i + 1) % n
        with K.tinted(SLAB):
            K.face("lo", PRE, [(*outer[i], z), (*outer[j], z), (*inner[j], z), (*inner[i], z)], (0, 0, 1))
        if not (skip_last and i == n - 1):
            w = ak.walls(outer)[i]
            with K.tinted(EDGE):
                w.quad(K, "lo", BRZ, 0, w.L, z - 0.13, z)
                K.face("md", BRZ, [(*outer[i], z - 0.13), (*outer[j], z - 0.13), (*ring[j], z - 0.13), (*ring[i], z - 0.13)], (0, 0, -1))
    with K.tinted(GRAVEL):
        K.poly("lo", ROOFM, inner, z)


# core roof plan [aerial 2026-09, checked with lidar]: A..D bound the covered part, west of it is the open terrace
T_A, T_B, T_C, T_D = (-5.0, 9.08), (-6.0, 4.4), (-6.95, -1.2), (-8.3, -6.76)
PENT = [(-4.6, 4.5), (-6.6, -1.0), (-3.9, -4.6), (-3.2, -7.0), (3.0, -5.6), (2.8, -2.4), (3.6, 0.9), (-0.6, 5.3)]
CANOPY = [(-10.6, 1.3), (-11.5, -0.5), (-9.0, -3.4), (-7.5, -2.8), (-7.0, -1.3), (-6.65, 0.8)]


def terrace(K, P):
    """Open terrace behind a concrete frame of three bays with a solid rail [seen sv_face_SW_wing 2026-08, aerial 2026-09]."""
    with K.tinted(GRAVEL):
        K.poly("lo", ROOFM, [P[7], P[13], T_D, T_C, T_B, T_A], ROOF)
    w, n, s = ak.walls([P[7], P[13], P[21]])[0], ak.walls([T_A, P[7], P[13]])[0], ak.walls([P[13], T_D, P[24]])[0]
    p = min(2.7, (w.L - 1.5) / 3)
    posts = [0.25, w.L / 2 - p / 2, w.L / 2 + p / 2, w.L - 0.25]
    w.box(K, "lo", PRE, 0, w.L, CORE_TOP - 0.42, CORE_TOP, -0.3, 0.24, back=True)
    for u in posts:
        w.box(K, "lo", PRE, u - 0.22, u + 0.22, ROOF, CORE_TOP - 0.42, -0.28, 0.22, back=True)
    for side, u in ((n, n.L / 2), (s, s.L / 2)):
        side.box(K, "lo", PRE, 0, side.L, CORE_TOP - 0.4, CORE_TOP - 0.02, -0.3, 0.0, back=True)
        side.box(K, "md", PRE, u - 0.18, u + 0.18, ROOF, CORE_TOP - 0.4, -0.28, -0.02, back=True)
    with K.tinted((0.95, 0.90, 0.90)):
        for a, b in zip(posts, posts[1:]):
            w.box(K, "lo", CON, a + 0.22, b - 0.22, ROOF, ROOF + 1.25, -0.1, 0.0, back=True)
    with K.tinted(EDGE):
        w.box(K, "md", BRZ, 0, w.L, ROOF - 0.13, ROOF + 0.02, 0.0, 0.3)
    with K.tinted(SHEET):
        ak.prism(K, CANOPY, 23.35, 23.5, PRE, PRE, tag="md")
        K.poly("md", PRE, CANOPY, 23.35, up=False)


def core(K, P):
    for e, kind in (((7, 13), "W"), ((21, 24), "S"), ((34, 0), "NE")):
        junction(K, ak.walls([P[e[0]], P[e[1]], (0, 0)])[0], kind)
    ring = [T_D, P[21], P[24], P[34], P[0], T_A, T_B, T_C]
    for k, w in enumerate(ak.walls(ring)):
        if k not in (1, 3):                              # the S and NE junctions run up by themselves
            w.quad(K, "lo", PRE, 0, w.L, ROOF, CORE_TOP)
    ak.prism(K, PENT, CORE_TOP, PENT_TOP, PRE)
    flat_roof(K, ring, CORE_TOP, 0.5)
    flat_roof(K, PENT, PENT_TOP, 0.3)
    terrace(K, P)


def build():
    K = ak.Kit()
    P = [tuple(p) for p in O["osm_footprint"]]
    for ids in WINGS:
        ring = [P[i] for i in ids]
        assert mk.area(ring) > 0 and mk.area(PENT) > 0, "rings must be CCW"
        for k, w in enumerate(ak.walls(ring)[:-1]):          # the closing edge lies on the core
            e = (ids[k], ids[k + 1])
            if e in LONG:
                long_face(K, w)
            elif e in NOTCH:
                notch(K, w, NOTCH[e])
            else:
                end_face(K, w)
        flat_roof(K, ring, ROOF, 0.9, skip_last=True)
    core(K, P)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Rundle Hall",
                  storeys=7, notes="1965 twin of KA; levels from NRCan HRDEM; facades from Street View Jun-Aug 2026")


if __name__ == "__main__":
    main()
