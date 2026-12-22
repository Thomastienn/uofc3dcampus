"""BI exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/BI/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Facades follow the Street View of Jun-Jul 2026 (sill bands, proud fascia, split glazing, B1 rows), the roof follows
Esri z20 and the Sep 2026 city aerial. See refpack/REFS.md, "Remodel of 2026-12-21".
Outputs in OUT: BI.blend, BI.glb (hi), BI_md.glb, BI_lo.glb, meta.json, renders/.
"""

import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_tools"))
import archkit as ak  # noqa: E402
from lettering import Pen, letters  # noqa: E402
import modelkit as mk  # noqa: E402

CODE = os.environ.get("MK_CODE") or os.path.basename(HERE)
OUT = os.environ.get("MK_OUT") or HERE
O = mk.load_outlines(CODE, os.environ.get("MK_OUTLINES"))
REFS = 1                         # committable reference photos in refs/
CAMERAS = {}                     # committable photos
VIEWS = {}                       # view-only photos (renders/view_only/, only with MK_CAMS)
CREAM, GLASS, FRAME = "cf_precast_cream", "cf_glass_dark", "cf_mullion_black"
PAVERS, PH_WALL = "cf_pavement", "cf_ribbed_dark"
MECH, DOME = "cf_metal_white", "cf_glass_skylight"
LO_MERGE = {PH_WALL: GLASS, FRAME: GLASS, MECH: CREAM, DOME: GLASS}

# -------------------------------------------------------------------- BUILD ----
# Biological Sciences (1972, D.S. Stevens & Partners): beige concrete lab block, 5 storeys of
# recessed strip windows between deep spandrels, full-height piers, a tall blank fascia, four
# solid stair towers on the corners and a dark ribbed-metal penthouse. See refpack/REFS.md.
#
# Plan frame (a, b): a along the long axis (29.55 deg north of east, the floor-plan wall lines),
# b across it, centred on the plan-03 rectangle, shifted (-0.53, +0.59) m onto OSM [plan].
ANG = math.radians(29.55)
SHIFT = (4.87, 0.59)             # plan rectangle centre in the plan (u, v) frame + the OSM shift
A, B, AR, BR = 37.9, 30.3, 34.3, 20.0   # half length/width; short faces step in to AR where |b| > BR [plan]

# Heights. z = 0 = floor 01 = NE grade + 0.1 (1109.89 m asl; floor_levels: NE doors at grade).
# NRCan LiDAR (datum 1106.69): S-corner grade -3.3, NE/NW grade -0.1, roof 23.4, coping edge ~23.9,
# stair towers 26.9, penthouse roof 28.1, its four stacks 30.6 [lidar].
STOREY = 4.1                     # 5 rows over the NE grade, fascia ~1.1 storeys [Street View 2026, lidar]
ZB = -3.4                        # wall base, just under the S-corner grade
ZR, ZC = 23.4, 24.0              # roof, coping top
ZPIER, ZT, ZP, ZS = 24.4, 26.9, 28.1, 30.6
ROWS = [(k * STOREY + 0.8, k * STOREY + 3.15) for k in range(5)]   # floors 01-05 strip windows
B1ROW = (-3.3, -1.6)             # B1 windows on the downhill SW face, down to grade [seen sv_sw_s, Jul 2026]
B1SE = (-2.8, -1.6)              # the same row on the SE face, just over the lawn [seen sv_se_face, Jul 2026; sv_seB1, Jun 2026]
SILL = (-0.35, 0.8)              # projecting sill band under the floor-01 windows, SE and SW [seen sv_seB1, sv_sw_s]
ZF, FD = 21.6, 0.3               # top band of the fascia stands proud over a shadow line [seen sv_ne_wide, Jul 2026]
PW, PD = 1.6, 0.9                # pier width and projection [plan bumps, drone]
# pier centres along each face (a for the long faces, b for the short ones) [plan 03]
P_LONG = [-21.0, -9.95, 1.0, 11.95, 23.05]
P_NE = [-19.1, -8.5, -4.9, 4.2, 7.9, 19.1]
P_SW = [-19.1, -7.9, -4.3, 4.7, 8.4, 19.1]
TOWER = [(28.8, 27.8), (28.2, 30.08), (28.8, 32.36), (36.25, 32.36), (36.9, 30.08), (36.25, 27.8)]  # [plan P1]

WALL_T = (1.0, 1.0, 0.98)        # cream concrete: sunlit 222,216,185 [seen sv_seB1, Jun 2026]
ROOF_T = (1.0, 0.98, 0.91)       # grey-tan pavers: sunlit 175,170,157 [aerial Sep 2026]
PH_T = (0.95, 0.93, 0.72)        # olive-brown penthouse cladding [drone]


# Rooftop, traced in plan (a, b) on Esri z20 imagery corrected for its lean; the W part is the same on the Sep 2026
# aerial [seen]. Heights over the roof [inferred].
DUCTS = [  # (radius, centre height over the roof, plan points a, b)
    (0.5, 0.75, [(-10.2, 19.0), (-8.2, 18.4), (-8.6, 17.1), (-14.1, 17.1), (-24.0, 17.4), (-25.7, 16.5),
      (-25.7, 10.6), (-25.4, 6.3)]),
    (0.35, 0.55, [(-10.1, 16.9), (-21.7, 16.0), (-23.0, 15.0), (-23.1, 8.9), (-21.3, 8.9), (-20.6, 7.9),
      (-20.7, 2.6)]),
    (0.35, 0.75, [(-25.0, 9.7), (-24.0, 8.6), (-22.8, 8.1), (-21.3, 6.3), (-21.2, 2.6)]),
    (0.35, 0.55, [(-24.6, 6.6), (-22.5, 6.7), (-21.7, 5.5), (-21.8, 3.0)]),
    (0.4, 0.75, [(-25.7, 9.3), (-27.3, 9.7), (-29.5, 8.1), (-31.3, 8.4), (-37.7, 8.5)]),
    (0.3, 0.6, [(-21.9, 2.9), (-23.1, 3.9), (-30.5, 4.0), (-30.5, 8.1)]),
    (0.35, 0.75, [(-21.8, -1.4), (-21.0, -7.0), (-21.2, -8.2), (-22.9, -8.5), (-22.9, -15.3)]),
    (0.35, 0.55, [(-20.9, -1.7), (-21.3, -15.1), (-21.0, -16.4)]),
    (0.6, 0.8, [(-20.9, -16.4), (-10.7, -16.5), (-8.5, -16.2), (-8.5, -19.1), (-10.3, -18.8)]),
    (0.4, 0.7, [(-22.5, -4.1), (-25.0, -3.3), (-25.7, -4.9), (-29.8, -7.7), (-37.9, -7.8)]),
    (0.35, 0.55, [(-23.9, -6.2), (-24.4, -9.2), (-27.1, -9.6), (-29.5, -7.9)]),
    (0.4, 0.75, [(11.4, 19.5), (10.1, 18.5), (13.4, 15.6), (13.5, 11.4), (13.7, 10.0), (11.8, 10.1), (11.4, 5.9),
      (12.0, 2.2)]),
    (0.45, 0.75, [(12.3, 18.5), (15.5, 17.1), (15.9, 5.6), (13.0, 6.0), (12.5, 2.3)]),
    (0.35, 0.55, [(15.2, 10.2), (14.9, 7.4)]),
    (0.35, 0.6, [(12.6, 2.5), (14.5, 3.7), (17.9, 3.5)]),
    (0.35, 0.7, [(17.5, 2.5), (17.7, 4.6), (24.7, 4.8), (37.2, 4.8)]),
    (0.35, 0.7, [(16.7, 10.6), (27.0, 10.1), (29.4, 7.9), (37.4, 7.8)]),
    (0.35, 0.7, [(18.2, -0.2), (18.2, 2.3), (23.2, 2.6)]),
    (0.3, 0.5, [(13.5, 0.6), (17.5, 0.3)]),
    (0.35, 0.7, [(16.8, -3.5), (16.8, -1.8), (22.9, -1.9)]),
    (0.35, 0.7, [(13.0, -2.9), (16.3, -3.2), (15.7, -5.6), (16.7, -6.4), (26.9, -6.1), (29.1, -7.9), (37.2, -7.8)]),
    (0.35, 0.7, [(12.2, -8.8), (16.3, -10.1), (25.6, -10.5), (28.9, -7.8)]),
    (0.45, 0.75, [(11.7, -1.4), (11.5, -9.9), (13.7, -10.9), (13.7, -16.0), (11.6, -17.6)]),
    (0.35, 0.55, [(12.8, -1.5), (12.4, -7.4), (15.4, -8.2), (16.1, -15.2), (16.0, -18.1), (13.9, -20.4),
      (11.5, -19.5)]),
]
UNITS = [(-9.9, 19.1, 1.8, 1.6, 1.6), (-10.3, -18.8, 1.6, 1.6, 1.6), (11.6, 19.4, 1.8, 1.8, 1.6),
    (11.6, -18.8, 1.8, 1.8, 1.6), (17.5, 2.9, 1.3, 1.6, 1.4), (14.8, -4.1, 1.6, 1.8, 1.3),
      (15.8, -7.9, 1.4, 1.4, 1.4), (-20.8, 19.4, 2.6, 1.3, 1.4), (-19.6, -18.9, 2.4, 1.0, 1.3),
      (-24.3, 7.7, 1.3, 1.6, 1.3), (-27.2, 8.4, 1.4, 1.4, 1.2), (26.6, -18.7, 1.4, 1.4, 1.4)]
HATCHES = [(-26.8, 19.2), (-26.8, -8.1), (-26.6, -19.1), (22.8, 8.3), (26.4, 8.2), (22.9, -8.0), (26.3, -8.0),
    (22.9, -18.9), (1.0, -18.6)]
VENTS = [(-28.7, 19.4), (-30.0, -9.7), (25.7, 13.5), (28.6, 10.9), (28.7, -19.0), (24.5, -20.3), (28.8, -10.4),
    (7.1, -24.7)]
STEPS = [(-35.1, 8.2), (-35.1, -8.2), (17.8, 10.1), (24.1, 4.5), (24.1, -5.3), (24.2, -10.8)]


def xy(a, b):
    """Plan (a, b) -> model frame."""
    u, v = a + SHIFT[0], b + SHIFT[1]
    return (u * math.cos(ANG) - v * math.sin(ANG), u * math.sin(ANG) + v * math.cos(ANG))


def ring_ab(pts):
    return [xy(a, b) for a, b in pts]


def bays(lo, hi, piers, margin=0.1):
    """Window spans between the wall ends lo..hi and the piers (centres) inside it."""
    edges = [lo] + [e for p in sorted(piers) if lo < p < hi for e in (p - PW / 2, p + PW / 2)] + [hi]
    return [(s + margin, e - margin) for s, e in zip(edges[::2], edges[1::2]) if e - s > 2 * margin + 0.5]


def glazing(K, w, s, e, za, zb, d=0.35):
    """Bars in front of the glass: lights ~1 m wide (hi), and in tall windows a bar at mid height with a dark
    opaque lower half (md) [seen sv_seB1, Jun 2026; sv_ne_wide, sv_se_face, Jul 2026]. Outer faces only."""
    n = max(1, round(e - s))
    for i in range(1, n):
        u = s + i * (e - s) / n
        w.quad(K, "hi", FRAME, u - 0.03, u + 0.03, za, zb, 0.07 - d)
        for du, f in ((-0.03, -1), (0.03, 1)):
            K.face("hi", FRAME, [w.p(u + du, o, z) for o, z in ((-d, za), (0.07 - d, za), (0.07 - d, zb), (-d, zb))],
                   (f * w.t[0], f * w.t[1], 0))
    if zb - za > 2.0:
        mid = (za + zb) / 2
        w.quad(K, "md", FRAME, s, e, za, mid, 0.05 - d)
        K.face("md", FRAME, [w.p(s, -d, mid), w.p(e, -d, mid), w.p(e, 0.05 - d, mid), w.p(s, 0.05 - d, mid)], (0, 0, 1))


def facade(K, w, spans, rows, extra=(), u0=0.0, u1=None, z0=ZB, z1=ZC):
    """Strip windows in every span x row plus extra openings, recessed 0.35 m, with their glazing bars."""
    ops = [(s, e, a, b) for a, b in rows for s, e in spans] + list(extra)
    ak.punched(K, w, z0, z1, CREAM, ops, GLASS, depth=0.35, u0=u0, u1=u1)
    for op in ops:
        glazing(K, w, *op)


def sill_band(K, w, u0, u1):
    """Projecting band under the floor-01 windows, a touch darker than the wall, over a shadow line."""
    with K.tinted((0.96, 0.94, 0.88)):
        w.box(K, "md", CREAM, u0, u1, *SILL, 0, 0.2)


def tube(K, pts, r, z, mat=MECH, n=6):
    """Round duct along the plan points (a, b), centre height z, mitred at the bends, open at the ends."""
    P = [xy(*p) for p in pts]
    rings = []
    for i, p in enumerate(P):
        ds = [(q[0] - o[0], q[1] - o[1]) for o, q in zip(P[max(i - 1, 0):i + 1], P[max(i - 1, 0) + 1:i + 2])]
        ds = [(x / math.hypot(x, y), y / math.hypot(x, y)) for x, y in ds]
        tx, ty = sum(d[0] for d in ds), sum(d[1] for d in ds)
        L = math.hypot(tx, ty)
        k = 1 / max(0.6, (tx * ds[0][0] + ty * ds[0][1]) / L)            # mitre: wider across the bend
        sx, sy = ty / L * k, -tx / L * k
        rings.append([(p[0] + sx * r * math.cos(t), p[1] + sy * r * math.cos(t), z + r * math.sin(t))
                      for t in (2 * math.pi * (j + 0.5) / n for j in range(n))])
    for i, (R, Q) in enumerate(zip(rings, rings[1:])):
        for j in range(n):
            m = (j + 1) % n
            face = [R[j], R[m], Q[m], Q[j]]
            c = [(P[i][k] + P[i + 1][k]) / 2 for k in (0, 1)] + [z]
            K.face("md", mat, face, [sum(v[k] for v in face) / 4 - c[k] for k in range(3)])


def entrance(K, w, u0, u1, **kw):
    """Glazed double door, sidelights, recess 0.35 m in the facade's own materials."""
    ak.entrance(K, w, u0, u1, doors=2, glass=GLASS, frame=FRAME, wall=CREAM, stone=(CREAM, (0.7, 0.7, 0.7)),
                recess=0.35, **kw)


def build():
    K = ak.Kit()
    K.tint[CREAM] = WALL_T
    K.tint[PH_WALL] = PH_T
    K.tint[PAVERS] = ROOF_T
    K.tint[MECH] = (0.8, 0.82, 0.83)                  # galvanized ducts and hoods, bright in the sun [seen Esri]
    body = ring_ab([(-AR, -B), (AR, -B), (AR, -BR), (A, -BR), (A, BR), (AR, BR), (AR, B), (-AR, B),
                    (-AR, BR), (-A, BR), (-A, -BR), (-AR, -BR)])
    w = ak.walls(body)
    tw = 28.25                                        # tower edge on the long faces (|a|)
    six = [B1ROW] + ROWS
    # long faces: SE (w0, runs a = -AR..AR) and NW (w6, a = AR..-AR); towers cover the ends.
    # SE B1 row only on the downhill SW half (grade rises 3 m to the E corner) [lidar]
    se = [(s + AR, e + AR) for s, e in bays(-tw, tw, P_LONG)]
    # SE B1 entrance [OSM node a -23.9, plan frame; level 0]: the whole first bay is a recessed dark glazed front with a
    # double door, no step [seen sv_seB1, Jun 2026]. Its head is 1.9-2.2 m under F01 in the photo; here 1.05 m, as the
    # viewer's terrain is about 1 m higher at the door (-3.0) than the photo's grade.
    h0, h1, zf = se[0][0], se[0][1], -3.1
    facade(K, w[0], se, ROWS, u0=AR - tw, u1=AR + tw, z0=0.0)
    b1 = [(s, e, *B1SE) for s, e in se[1:] if s < AR + 5]
    facade(K, w[0], [], [], b1, u0=h1, u1=AR + tw, z1=0.0)
    facade(K, w[0], [], [], u0=AR - tw, u1=h0, z1=0.0)
    facade(K, w[0], [], [], u0=h0, u1=h1, z1=zf)
    facade(K, w[0], [], [], u0=h0, u1=h1, z0=-1.05, z1=0.0)
    entrance(K, w[0], h0, h1, z=zf, at=AR - 23.9, head=-1.1, top=-1.05)
    # low concrete wall between the walk and the door [seen sv_seB1, Jun 2026, placed by rays from the fitted camera]
    ak.prism(K, ring_ab([(-30.8, -37.9), (-21.8, -37.9), (-21.8, -37.55), (-30.8, -37.55)]), -3.9, -2.5, CREAM, CREAM)
    for s, e in se:
        sill_band(K, w[0], s - 0.1, e + 0.1)
    facade(K, w[6], [(AR - e, AR - s) for s, e in bays(-tw, tw, P_LONG)], ROWS, u0=AR - tw, u1=AR + tw)
    ak.piers(K, w[0], [p + AR for p in P_LONG], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    ak.piers(K, w[6], [AR - p for p in P_LONG], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    # short faces: NE (w3, b = -BR..BR) and SW (w9, b = BR..-BR)
    facade(K, w[3], [(s + BR, e + BR) for s, e in bays(-BR, BR, P_NE)], ROWS)
    sw = [(BR - e, BR - s) for s, e in bays(-BR, BR, P_SW)]
    facade(K, w[9], sw, six)
    for s, e in sw:
        sill_band(K, w[9], s - 0.1, e + 0.1)
    ak.piers(K, w[3], [p + BR for p in P_NE], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    ak.piers(K, w[9], [BR - p for p in P_SW], PW, ZB, ZPIER, PD, CREAM, tag="lo")
    # recessed corner bays (7.8 m visible up to the tower): one wide window per floor [Street View]
    vis = 27.8 - BR
    win, far = [(1.6, vis - 1.0)], [(B - 27.8 + 1.0, B - BR - 1.6)]
    facade(K, w[1], far, ROWS, u0=B - 27.8)
    # NE entrance [OSM node at u 2.8 on this face, level 1; glazed bay [seen sv Jul 2026, low res]; double door, transom, canopy [inferred]:
    # double door + sidelights under the transom, hole u 1.6..6.8 x 0..3.15 under the old canopy
    d0, d1 = 1.6, vis - 1.0
    facade(K, w[5], win, ROWS[1:], u1=vis, z0=3.15)
    facade(K, w[5], [], [], u0=0.0, u1=d0, z1=3.15)
    facade(K, w[5], [], [], u0=d1, u1=vis, z1=3.15)
    facade(K, w[5], [], [], u0=d0, u1=d1, z1=0.0)
    entrance(K, w[5], d0, d1, z=0.0, at=3.0, head=2.4, top=3.15,
             canopy=dict(out=1.4, z=3.6, thick=0.45, u=(0.6, vis), mat=CREAM))
    # "BIO SCIENCES": dark bar with white letters under the floor-02 window, left, clear of the NE pier [seen sv Jul 2026]
    w[5].box(K, "md", FRAME, d0 + 0.7, d0 + 3.7, 4.13, 4.67, 0, 0.08)
    letters(Pen(K, MECH), "BIO SCIENCES", w[5].p(d0 + 2.2, 0.1, 4.26), 0.28, right=w[5].t, max_w=2.6)
    # low stepped concrete wall ~1 m high in front of the bay [seen sv Jul 2026]
    ak.prism(K, [w[5].p(u, o, 0)[:2] for u, o in ((d0, 2.2), (d1, 2.2), (d1, 2.7), (d0, 2.7))], 0.0, 1.0, CREAM, CREAM)
    facade(K, w[7], far, six, u0=B - 27.8)
    # SW corner bay: the B1 row runs through to the tower [seen sv_sw_s, Jul 2026]
    facade(K, w[11], win, six, u1=vis)
    sill_band(K, w[11], 0.0, vis)
    for i in (2, 4, 8, 10):                           # short blank returns at the steps
        w[i].quad(K, "lo", CREAM, 0, w[i].L, ZB, ZC)
    ak.parapet(K, body, ZR, ZC - ZR, CREAM, CREAM, PAVERS, t=0.35)
    # fascia: the top 2.4 m stands proud all round [seen NE; other faces inferred]
    out = mk.offset_ring(body, FD)
    for wo, a, b, c, d in zip(ak.walls(out), body, body[1:] + body[:1], out, out[1:] + out[:1]):
        wo.quad(K, "lo", CREAM, 0, wo.L, ZF, ZC - 0.03)
        for z, up in ((ZF, -1), (ZC - 0.03, 1)):
            K.face("lo", CREAM, [(*q, z) for q in (a, c, d, b)], (0, 0, up))
    # corner stair towers: solid concrete, chamfered ends, two dome skylights each [drone, plan P1]
    for sa in (-1, 1):
        for sb in (-1, 1):
            t = [(sa * a, sb * b) for a, b in TOWER]
            ring = ring_ab(t if sa * sb > 0 else t[::-1])
            if sa == sb == -1:                        # S tower: a narrow solid door in its W chamfer [seen sv_sw_s, Jul 2026]
                for i, wt in enumerate(ak.walls(ring)):
                    if i != 4:
                        wt.quad(K, "lo", CREAM, 0, wt.L, ZB, ZT)
                        continue
                    u0, u1, zg, zh = 0.68, 1.72, -3.35, -1.4
                    for a0, a1, z0, z1 in ((0, wt.L, zh, ZT), (0, u0, ZB, zh), (u1, wt.L, ZB, zh), (u0, u1, ZB, zg)):
                        wt.quad(K, "lo", CREAM, a0, a1, z0, z1)
                    ak.entrance(K, wt, u0, u1, z=zg, doors=1, leaf=0.8, head=zh - 0.05, top=zh, glass=FRAME, frame=FRAME,
                                wall=CREAM, stone=(CREAM, (0.7, 0.7, 0.7)), recess=0.2)
                K.poly("lo", CREAM, ring, ZT)
            else:
                ak.prism(K, ring, ZB, ZT, CREAM, CREAM)
            for a in (30.6, 34.4):
                c = xy(sa * a, sb * 30.08)
                ak.prism(K, ak.circle(c, 0.85, 10), ZT, ZT + 0.15, MECH, MECH, tag="hi")
                ak.dome(K, c, 0.75, ZT + 0.15, 0.5, DOME, n=10, steps=2, tag="hi")
    # penthouse (plan P1): dark olive ribbed metal, light grey roof [plan, drone, lidar]
    ph = ring_ab([(-19.9, -15.0), (11.15, -15.0), (11.15, 14.56), (-19.9, 14.56)])
    ak.prism(K, ph, ZR, ZP, PH_WALL, None)
    ak.parapet(K, ph, ZP - 0.5, 0.5, PH_WALL, MECH, PAVERS, t=0.25)
    # two louvred tan stacks on the roof edges, two fan units on the side walls [lidar centres, Esri]
    for cx, cy in ((-1.5, 12.5), (1.7, -13.0)):
        with K.tinted((0.86, 0.8, 0.7)):
            ak.prism(K, mk.rect(cx, cy, 3.0, 3.4, math.degrees(ANG)), ZP - 0.5, ZS, CREAM, CREAM, tag="md")
    for cx, cy in ((15.7, 8.5), (-12.7, -7.5)):
        c = mk.rect(cx, cy, 3.0, 3.4, math.degrees(ANG))
        ak.prism(K, c, ZR, ZS, PH_WALL, MECH, tag="md")
        for q in c:
            ak.prism(K, ak.circle(((q[0] + cx) / 2, (q[1] + cy) / 2), 0.55, 8), ZS, ZS + 0.12, FRAME, FRAME, tag="hi")
    # rooftop: round silver ducts, hoods, hatches, vents and blue crossover steps [traced on Esri; W part same Sep 2026]
    for r, z, pts in DUCTS:
        tube(K, pts, r, ZR + z)
    for a, b, sx, sy, h in UNITS:
        ak.prism(K, mk.rect(*xy(a, b), sx, sy, math.degrees(ANG)), ZR, ZR + h, MECH, MECH, tag="hi")
    for a, b in HATCHES:
        ak.prism(K, mk.rect(*xy(a, b), 1.7, 1.5, math.degrees(ANG)), ZR, ZR + 0.45, MECH, MECH, tag="hi")
    for a, b in VENTS:
        ak.prism(K, ak.circle(xy(a, b), 0.42, 8), ZR, ZR + 1.1, MECH, MECH, tag="hi")
    with K.tinted((0.4, 0.55, 0.8)):
        for a, b in STEPS:
            lo, hi = (mk.rect(*xy(a, b), 1.0, d, math.degrees(ANG)) for d in (3.4, 1.3))
            ak.loft(K, "hi", MECH, lo, ZR, hi, ZR + 1.5)
            K.poly("hi", MECH, hi, ZR + 1.5)
    return K


def _pull_in(fit, dist=1800.0):
    """Near-orthographic fit lands past clip_end: slide the camera along its axis, scale the lens."""
    loc, tgt = np.array(fit["loc"]), np.array(fit["target"])
    fwd = (tgt - loc) / np.linalg.norm(tgt - loc)
    d0 = float(-loc @ fwd)
    return {**fit, "loc": (loc + fwd * (d0 - dist)).tolist(), "target": (tgt + fwd * (d0 - dist)).tolist(),
            "lens": fit["lens"] * dist / d0}


# ref1: crop of the Commons campus aerial (high, from the SSW). Points: outer tower corners W/N/E
# at the tower tops, S at the coping, S/W/E at grade (old pixel picks, LiDAR heights).
_W, _N, _E, _S = (-45.0, 10.6), (22.4, 48.9), (52.7, -5.1), (-13.9, -42.9)
CAMERAS["ref1_qyd_aerial"] = (_pull_in(mk.fit_camera(
    [(*_W, ZT), (*_N, ZT), (*_E, ZT), (*_S, ZC), (*_S, -3.3), (*_W, -3.1), (*_E, -0.4)],
    [(55, 75), (157, 50), (238, 102), (128, 123), (133, 177), (60, 125), (230, 148)],
    (300, 200), guess=((-600, -1600, 1100), (0, 0, 0), 400))), (300, 200))
# entrance review cameras (eye level, 12 m out); ent_NE doubles as the before/after pair, ent_SE sits at B1 grade
CAMERAS["ent_NE"] = (((*xy(AR + 12.0, BR + 0.5), 1.7), (*xy(AR, BR + 3.0), 1.8), 24.0), (1024, 640))
CAMERAS["ent_SE"] = (((*xy(-26.0, -B - 12.0), -1.1), (*xy(-23.9, -B), -1.9), 24.0), (1024, 640))
# view only: Street View Jul 2026 (UC Geospatial pano on Campus Drive, NE face); ground +0.75
VIEWS["sv_ne1"] = ak.sv_cam(69.4, 35.8, 3.4, 240.4, 6, 90, (1280, 800))  # fitted: 6 pier tops + 2 rows, rms ~2 px
VIEWS["sv_seB1"] = ak.sv_cam(6.2, -54.6, -2.1, 335, 0, 35, (1280, 577))  # Street View Jun 2026, entrance 1; URL in refpack/REFS.md
VIEWS["sv_ne_wide"] = ak.sv_cam(67.5, 34.1, 1.2, 258.9, 0.2, 80, (1280, 577))  # Street View Jul 2026, NE face; fitted, rms ~1.5 px
VIEWS["sv_sw_s"] = ak.sv_cam(-22.5, -51.8, -2.0, 17.7, 0, 80, (1280, 577))  # Street View Jul 2026, SW face; fitted (MK_GROUND=-3.3)
VIEWS["vo_sv_sign"] = ak.sv_cam(59.1 - 1.2, 39.7 + 2.0, 3.0, 267, 4, 15, (1280, 800))  # Street View Jul 2026, the name
VIEWS["vo_top"] = (((2.0, 0.0, 700.0), (2.0, 0.01, 0.0), 36.0 * 700 / 110.0), (768, 768))


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Biological Sciences", storeys=6,
                  notes="z 0 = floor 01 (1109.89 m asl); B1 exposed on the SE/SW faces")


if __name__ == "__main__":
    main()
