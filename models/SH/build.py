"""SH (Scurfield Hall) exterior on archkit (models/_tools/REMODEL.md). Frame and evidence: refpack/REFS.md.

Scurfield Hall (1985, Haskayne School of Business): 4-storey rectangular slab 77.9 x 47.6 m, long axis
29.6 deg from +X. Cream precast bands with round columns behind them every 12 m, 3-band ribbon windows on the long
faces, one all-glass bay per end under the glazed gable skylight, the rest of the ends solid with shadow grooves.
A one-storey charcoal entrance annex on the SE face (2023, with Mathison Hall). Footprint: OSM way/4973048
(main rectangle + annex). z = 0 is floor 01 (= LiDAR datum + ~2.0 m); main roof 18.1 [lidar].
In reality the SE plaza and the main entrance are at floor 02, z 4.95 (sv_main and sv_annex_right show 3 storeys above
the plaza; plan F02 has the lobby). data/terrain.json draws the plaza at floor 01, so the annex stands at z 0 here and
the SE face shows one storey too many: once the terrain is right, lift the annex and its doors by 4.95.
Entrances (OSM nodes in the model frame, osm_doors.py; node ids not looked up on Overpass):
  main     annex front u 15.2 (17.49,-15.35) [seen SV 2026: two double doors in clear glass, transom, black fascia]
  annex 2  annex front u 23.7 (24.82,-11.02): NO DOOR, continuous frosted glazing [seen SV 2026 sv_annex_right]
  NE end   (27.97, 37.12) u 32.9 [position OSM; 4 leaves in a dark glazed box with a hipped metal roof, seen SV 2026 sv_ne]
  SW end   door (-39.6,-1.7) u 15.1, wheelchair, level 0 [OSM; the same box under the level-2 link
           (BR_EDT_SH), seen SV 2026 sv_sw_corner; leaf count as NE, inferred]
  SW stair door (-43.9, 6.0) u 6.3, level 0 [OSM; dark leaf under a small dark canopy seen SV 2026 sv_swS]
  SE exit  node (-20.3,-31.8) is 3.2 m off the wall; door put on the wall at u 1.7 [inferred]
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
REFS = 4                         # ref1-3 SE face (portal since removed), ref4 aerial ~2007
CAMERAS = {}
VIEWS = {}
LO_MERGE = {"cf_glass_clear": "cf_glass_dark", "cf_mullion_black": "cf_glass_dark", "cf_trim_dark": "cf_glass_dark",
            "cf_glass_skylight": "cf_glass_dark", "cf_concrete_grey": "cf_precast_cream"}

# -------------------------------------------------------------------- BUILD ----
CREAM, DOORGL, GLASS, SKY = "cf_precast_cream", "cf_glass_dark", "cf_glass_clear", "cf_glass_skylight"
MUL, DARK, CONC, ROOF = "cf_mullion_black", "cf_trim_dark", "cf_concrete_grey", "cf_roof_white"
C = (-1.35, 10.05)               # OSM rectangle centre; LEN x WID along ANG [OSM]
ANG, LEN, WID = 29.6, 77.9, 47.6
AX = (math.cos(math.radians(ANG)), math.sin(math.radians(ANG)))
BX = (-AX[1], AX[0])             # across, toward NW
Z_ROOF, PAR = 18.1, 0.6          # [lidar] flat roof 20.1 above datum; floor 01 = datum + 2.0
TOP = Z_ROOF + PAR               # parapet top [lidar edge cells 20.4-20.6]
Z_GL = 3.3                       # ground wall head at the entrance holes
Z_FASCIA, Z_ANX = 3.4, 4.85      # annex fascia underside / roof above its own floor [fit sv_main]
# Window rows (sill, head) of floors 01-04 [fit sv_main + sv_annex_right, rms 1.1 px, with the top at 18.7; sv_ne and sv_a2 agree]
ROW = [(0.35, 2.9), (4.46, 7.47), (9.05, 12.16), (13.63, 16.74)]
DEEP = 0.5                       # glass behind the band face [seen sv_annex_right]
COLS = [8.9 + 12 * k for k in range(6)]                  # round columns, long faces [plan notches; fit]
ENDC = [11.9, 23.8, 35.7]                                # the same on the short faces
RIDGE = Z_ROOF + 4.2             # skylight ridge [lidar 24.3 above datum]
ANNEX = [(-1.04, -17.07), (4.39, -23.0), (29.14, -8.19), (28.58, -7.34), (25.15, -2.14)]  # OSM annex, CCW
ATRIUM, FROST = (0.5, 0.52, 0.52), (0.95, 1.0, 0.92)    # tints: GLASS over a dark room; SKY as the frosted panes of the annex
JOINT = (0.6, 0.6, 0.6)


def L(u, v, z):
    """Local (u along the long axis from the centre, v toward NW) -> model xyz."""
    return (C[0] + AX[0] * u + BX[0] * v, C[1] + AX[1] * u + BX[1] * v, z)


def wall(K, w, u0, u1, ops, z0=0.0, z1=TOP, sill=None):
    """Cream wall with openings (a, b, sill, head, back material), DEEP into the wall."""
    ak.punched(K, w, z0, z1, CREAM, ops, DARK, depth=DEEP, sill=sill, u0=u0, u1=u1)


def at_rows(a, b, mat, rows=range(4)):
    return [(a, b, *ROW[r], mat) for r in rows]


def column(K, w, u, rows=range(4), r=0.65, n=6):
    """Round column in the window rows; the bands between them run past it, flush [seen sv_annex_right, sv_ne]."""
    for s, h in (ROW[i] for i in rows):
        q = [(u + r * math.cos(a), r * math.sin(a) - r - 0.03) for a in (math.pi * i / n for i in range(n + 1))]
        for (a, oa), (b, ob) in zip(q, q[1:]):
            m = (a + b) / 2 - u, (oa + ob) / 2 + r + 0.03
            K.face("md", CREAM, [w.p(a, oa, s), w.p(b, ob, s), w.p(b, ob, h), w.p(a, oa, h)],
                   (w.t[0] * m[0] + w.n[0] * m[1], w.t[1] * m[0] + w.n[1] * m[1], 0))


def bars(K, w, a, b, s, h, us, zs):
    """Dark frames in front of the glass: mullions at us, transoms at zs."""
    for u in us:
        if a + 0.4 < u < b - 0.4:
            w.box(K, "md", MUL, u - 0.035, u + 0.035, s, h, -DEEP, -DEEP + 0.13)
    for z in zs:
        w.box(K, "md", MUL, a, b, z - 0.03, z + 0.03, -DEEP, -DEEP + 0.11)


def office(K, w, a, b, rows, lights):
    """Ribbon of 3 bands: dark panel, clear strip, dark panel; lights of 3 m [seen sv_annex_right, sv_main, ref1]."""
    for s, h in (ROW[r] for r in rows):
        z0, z1 = s + 0.28 * (h - s), s + 0.77 * (h - s)
        w.quad(K, "md", GLASS, a, b, z0, z1, -DEEP + 0.05)
        bars(K, w, a, b, s, h, lights, (z0, z1))


def clear(K, w, a, b, rows, lights=(), split=(1 / 3, 2 / 3)):
    """Clear glass full height: the atrium bays with 4 lights and 3 pane rows [seen sv_ne, sv_a2], the narrow windows
    near the corners with one transom [seen sv_nwA, sv_sw_corner]."""
    for s, h in (ROW[r] for r in rows):
        with K.tinted(ATRIUM):
            w.quad(K, "md", GLASS, a, b, s, h, -DEEP + 0.05)
        bars(K, w, a, b, s, h, lights, [s + (h - s) * f for f in split])


def groove(K, w, u0, u1, a, b, rows=range(4), z0=0.0):
    """Shadow recess in the window rows of a solid stretch: beside the corners and around the columns [seen sv_nwA, sv_f]."""
    wall(K, w, u0, u1, at_rows(a, b, CREAM, rows), z0)


def joints(K, w, spans):
    """Panel joints: along the sills and heads of the solid stretches [seen sv_f, sv_a2], and up each band at the columns."""
    with K.tinted(JOINT):
        for a, b in spans:
            for z in (z for r in ROW[1:] for z in r):
                w.quad(K, "hi", CREAM, a, b, z - 0.02, z + 0.02, 0.012)
        for u in COLS if w.L > 60 else ENDC:
            for z0, z1 in zip([h for _, h in ROW], [s for s, _ in ROW[1:]] + [TOP - 0.12]):
                w.quad(K, "hi", CREAM, u - 0.02, u + 0.02, z0 + 0.03, z1 - 0.03, 0.012)


def door(K, w, u0, u1, **kw):
    """Entrance hole u0..u1 x 0..Z_GL."""
    ak.entrance(K, w, u0, u1, z=0.0, head=2.3, top=Z_GL, glass=DOORGL, frame=MUL, wall=MUL, stone=CONC, transom=(0.3, 0.3, 0.35), **kw)


def long_face(K, w, a, b, annex=None):
    """SE/NW: ribbons a..b through all bays behind the round columns, solid corners with a groove.
    annex = (ua, ub) stands before floor 01 of SE."""
    L_, lights = w.L, [8.9 + 3 * k for k in range(-2, 23) if k % 4]
    ends = [(0.0, 3.0, 0.65, 1.2), (L_ - 2.4, L_, L_ - 1.2, L_ - 0.65)]
    if not annex:
        for e in ends:
            groove(K, w, *e)
        wall(K, w, 3.0, L_ - 2.4, at_rows(a, b, DARK))
        office(K, w, a, b, range(4), lights)
    else:
        z, up = 3.7, (1, 2, 3)                                # z: foot of the storeys that run past the annex
        for e in ends:
            groove(K, w, *e, rows=up, z0=z)
        wall(K, w, 3.0, L_ - 2.4, at_rows(a, b, DARK, up), z)
        office(K, w, a, b, up, lights)
        for u0, u1 in ((0.0, 1.0), (2.6, 3.0), (L_ - 2.4, L_)):
            w.quad(K, "lo", CREAM, u0, u1, 0.0, z)
        w.quad(K, "lo", CREAM, 1.0, 2.6, Z_GL, z)
        for u0, u1, g0, g1 in ((3.0, annex[0], a, annex[0] - 0.6), (annex[1], L_ - 2.4, COLS[4] + 0.66, b)):
            wall(K, w, u0, u1, at_rows(g0, g1, DARK, (0,)), 0.0, z)
            office(K, w, g0, g1, (0,), lights)
    for c in COLS:
        r0 = 1 if annex and annex[0] - 1 < c < annex[1] + 1 else 0
        column(K, w, c, range(r0, 4))
        w.quad(K, "lo_only", CREAM, c - 0.62, c + 0.62, ROW[r0][0], ROW[3][1], 0.02)


def vestibule(K, w, uc, top, half=1.95, out=1.5):
    """Dark glazed box with a hipped grey-green metal roof and 4 leaves [seen sv_ne, sv_sw_corner; depth inferred]."""
    a, b, e = uc - half, uc + half, 2.95
    f = ak.Wall(w.p(a, out, 0)[:2], w.p(b, out, 0)[:2])
    ak.entrance(K, f, 0.0, f.L, z=0.0, doors=4, leaf=0.86, head=2.2, top=e, recess=0.08, glass=DOORGL, frame=MUL,
                wall=MUL, stone=CONC, transom=(0.45, 0.45, 0.5))
    for s, u in ((-1, a), (1, b)):
        K.face("lo", DOORGL, [w.p(u, 0, 0), w.p(u, out, 0), w.p(u, out, e), w.p(u, 0, e)], (w.t[0] * s, w.t[1] * s, 0))
    a, b, o, z = a - 0.1, b + 0.1, out + 0.1, e + 0.15
    with K.tinted((0.5, 0.53, 0.5)):
        w.box(K, "lo", CONC, a, b, e, e + 0.14, 0.0, o)
        p = [w.p(a, o, z), w.p(b, o, z), w.p(b - 1.1, 0.35, top), w.p(a + 1.1, 0.35, top),
             w.p(a, 0, z), w.p(b, 0, z), w.p(b - 1.1, 0, top), w.p(a + 1.1, 0, top)]
        for q, n in (((0, 1, 2, 3), (*w.n, 1)), ((3, 2, 6, 7), (0, 0, 1)),
                     ((4, 0, 3, 7), (-w.t[0], -w.t[1], 1)), ((1, 5, 6, 2), (*w.t, 1))):
            K.face("md", CONC, [p[i] for i in q], n)


def end_face(K, w, ne):
    """NE/SW: solid precast, one all-glass bay under the skylight gable, narrow windows near both corners."""
    L_, (c0, c1, c2) = w.L, ENDC
    up, lights = (1, 2, 3), [11.9 + 3 * k for k in range(12) if k % 4]
    groove(K, w, 0.0, 3.0, 0.65, 1.2)
    groove(K, w, 44.5, L_, L_ - 1.2, L_ - 0.65)
    if ne:
        wall(K, w, 3.0, 8.5, at_rows(5.0, 6.4, DARK, up), sill=CONC)
        clear(K, w, 5.0, 6.4, up, split=(0.5,))
        groove(K, w, 8.5, 14.0, c0 - 0.85, c0 + 0.85)
        wall(K, w, 14.0, 38.5, at_rows(17.9, c2 + 0.85, DARK, up) + [(c1 - 0.8, 30.05, *ROW[0], DARK)], sill=CONC)
        clear(K, w, c1, c2, up, lights)
        clear(K, w, c1, 30.05, (0,), lights)
        for s, h in (ROW[r] for r in up):                     # metal louvres left of the column [seen sv_ne]
            for i in range(9):
                z = s + 0.15 + i * (h - s - 0.3) / 8
                w.box(K, "hi", DARK, 17.95, 23.2, z - 0.05, z + 0.05, -DEEP, -DEEP + 0.1)
            for u in (19.25, 20.6, 21.95):
                w.box(K, "md", MUL, u - 0.04, u + 0.04, s, h, -DEEP, -DEEP + 0.16)
        fill, cols = [(c1 - 0.8, c1, (0,)), (c2, c2 + 0.85, up)], [(c0, range(4)), (c1, range(4)), (c2, up)]
        wall(K, w, 38.5, 44.5, at_rows(41.2, 42.6, DARK), sill=CONC)
        clear(K, w, 41.2, 42.6, range(4), split=(0.5,))
        solid = [(1.3, 4.9), (6.5, c0 - 0.9), (c0 + 0.9, 17.8), (c2 + 0.9, 41.1), (42.7, L_ - 1.3)]
    else:
        for u0, u1 in ((3.0, 5.4), (7.2, 9.0)):
            w.quad(K, "lo", CREAM, u0, u1, 0.0, Z_GL)
        wall(K, w, 3.0, 9.0, at_rows(5.0, 6.4, DARK, up), Z_GL, sill=CONC)
        clear(K, w, 5.0, 6.4, up, split=(0.5,))
        # floor 02 left of u 17.9 is the end of the skybridge (BR_EDT_SH), floor 01 there the vestibule
        wall(K, w, 9.0, 26.0, at_rows(c0 - 0.85, c1 + 0.85, DARK, (2, 3)) + at_rows(18.0, c1 + 0.85, DARK, (0, 1)), sill=CONC)
        clear(K, w, c0, c1, (2, 3), lights)
        clear(K, w, 18.0, c1, (0, 1), lights)
        fill, cols = [(c0 - 0.85, c0, (2, 3)), (c1, c1 + 0.85, range(4))], [(c0, (2, 3)), (c1, range(4)), (c2, up)]
        # service door and wall hatch [seen sv_f; u within 1 m]
        wall(K, w, 26.0, 39.0, at_rows(c2 - 0.85, c2 + 0.85, CREAM, up) + [(30.4, 31.1, 1.5, 2.65, DARK), (32.5, 35.2, 0.0, 2.75, CONC)])
        wall(K, w, 39.0, 44.5, at_rows(41.2, 42.6, DARK, up), sill=CONC)
        clear(K, w, 41.2, 42.6, up, split=(0.5,))             # [seen ref4]
        solid = [(1.3, 4.9), (6.5, c0 - 0.9), (c1 + 0.9, c2 - 0.9), (c2 + 0.9, 41.1), (42.7, L_ - 1.3)]
    for a, b, rows in fill:                                   # concrete back of the recess on the blind side of a column
        for s, h in (ROW[r] for r in rows):
            w.quad(K, "md", CREAM, a, b, s, h, -DEEP + 0.05)
    for c, rows in cols:
        column(K, w, c, rows)
        w.quad(K, "lo_only", CREAM, c - 0.62, c + 0.62, ROW[min(rows)][0], ROW[3][1], 0.02)
    joints(K, w, solid)


def annex(K, se):
    """One-storey charcoal entrance annex [seen SV 2026]: charcoal panel, two double doors in clear glass, frosted glazing, deep fascia."""
    ring = [p for p in ANNEX]
    ws = ak.walls(ring)[:4]                                  # the 5th wall is SE's own face
    for w in (ws[0], ws[2], ws[3]):
        w.quad(K, "lo", DARK, 0, w.L, 0.0, Z_ANX)
    f = ws[1]
    f.quad(K, "lo", DARK, 0, 12.0, 0.0, Z_FASCIA)             # charcoal panel left of the doors
    ak.curtain(K, f, 0.0, Z_FASCIA, DOORGL, MUL, 12.0, 13.3, mullion=1.3, transoms=[2.3])
    ak.entrance(K, f, 13.3, 17.1, z=0.0, doors=4, leaf=0.84, at=15.2, head=2.2, top=Z_FASCIA, recess=0.15, glass=DOORGL,
                frame=MUL, wall=DARK, stone=CONC, transom=(0.6, 0.6, 0.65), opener=(12.6, 0.8))
    ak.curtain(K, f, 0.0, Z_FASCIA, DOORGL, MUL, 17.1, 18.5, mullion=1.4, transoms=[2.3])
    f.quad(K, "lo", DARK, 18.5, f.L, 0.0, 0.3)                # plinth under the frosted panes
    with K.tinted(FROST):                                     # no second door [seen sv_annex_right]
        ak.curtain(K, f, 0.3, Z_FASCIA, SKY, MUL, 18.5, f.L, mullion=1.25, transoms=[2.3])
    f.quad(K, "lo", DARK, 0, f.L, Z_FASCIA, Z_ANX)
    f.box(K, "md", DARK, 0, f.L, Z_FASCIA, Z_ANX, 0.0, 0.45)   # deep overhanging fascia [seen sv_main, sv_annex_right]
    K.poly("lo", CONC, ring, Z_ANX)                           # grey membrane [seen aerial_2026]
    for w in (ws[0], ws[3]):                                  # coping on the roof edge
        w.box(K, "hi", CONC, 0, w.L, Z_ANX, Z_ANX + 0.08, 0.0, 0.1)


def signs(K, ne, annex_wall):
    """Name lettering with its red square: dark grey on the NE band right of the column, white on the annex's
    charcoal panel [seen SV, May 2026]."""
    with K.tinted((0.62, 0.05, 0.06)):
        ne.quad(K, "md", ROOF, 23.96, 24.22, 8.24, 8.72, 0.04)
        annex_wall.quad(K, "md", ROOF, 7.53, 7.68, 2.22, 2.52, 0.04)
    for w, mat, tint, u, rows in (
            (ne, CONC, (0.42, 0.42, 0.42), 24.45, (("Scurfield Hall", 8.33, 0.38, 2.8),
                                                   ("Haskayne School of Business", 7.85, 0.29, 4.45))),
            (annex_wall, ROOF, (0.95, 0.98, 1.0), 7.77, (("Haskayne School of Business", 2.29, 0.18, 2.82),
                                                         ("Mathison Hall", 2.05, 0.14, None),
                                                         ("Scurfield Hall", 1.82, 0.14, None)))):
        for text, z, h, width in rows:
            letters(Pen(K, mat), text, w.p(u, 0.04, z), h, right=w.t, tint=tint, max_w=width, align="LEFT")


def skylight(K):
    """Glazed gable over the atrium, full length, ridge at v 5.5 [lidar transect]; panes 1.2 m x 5 rows, glazed ends
    [seen aerial_2026, sv_nwA, sv_a2]."""
    h = LEN / 2 - 0.3
    a0, a1, mid = -1.0, 12.0, 5.5
    zc = Z_ROOF + 0.4
    pane = (0.5, 0.52, 0.52)
    ak.prism(K, [L(-h, a0, 0)[:2], L(h, a0, 0)[:2], L(h, a1, 0)[:2], L(-h, a1, 0)[:2]], Z_ROOF, zc, DARK, None)

    def strip(tag, p, q, half, facing):                       # flat glazing bar p -> q; half = half-width vector
        K.face(tag, CONC, [[c + s * e for c, e in zip(r, half)] for r, s in ((p, -1), (q, -1), (q, 1), (p, 1))], facing)

    n = round(2 * h / 1.2)
    for v0, s in ((a0, -1), (a1, 1)):
        up, k = (BX[0] * s, BX[1] * s, 1), (RIDGE - zc) / (mid - v0)
        with K.tinted(pane):
            K.face("lo", SKY, [L(-h, v0, zc), L(h, v0, zc), L(h, mid, RIDGE), L(-h, mid, RIDGE)], up)
        for i in range(n + 1):
            u = -h + 0.04 + i * (2 * h - 0.08) / n
            strip("hi", L(u, v0, zc + 0.04), L(u, mid, RIDGE + 0.04), (0.035 * AX[0], 0.035 * AX[1], 0), up)
        for j in range(5):
            v = v0 + (j + 0.02) * (mid - v0) / 5
            z = zc + k * (v - v0) + 0.06
            strip("md", L(-h, v, z), L(h, v, z), (0.045 * BX[0], 0.045 * BX[1], 0.045 * k), up)
    ak.rod(K, "md", MUL, L(-h, mid, RIDGE + 0.04), L(h, mid, RIDGE + 0.04), 0.07)
    for u, s in ((-h, -1), (h, 1)):                           # glazed gables, dark grid
        with K.tinted(pane):
            K.face("lo", SKY, [L(u, a0, zc), L(u, a1, zc), L(u, mid, RIDGE)], (AX[0] * s, AX[1] * s, 0))
        o = u + 0.03 * s
        for i in range(1, 11):
            v = a0 + i * (a1 - a0) / 11
            ak.rod(K, "hi", MUL, L(o, v, zc), L(o, v, zc + (RIDGE - zc) * (1 - abs(v - mid) / 6.5)), 0.03)
        for z in (0.95, 1.9, 2.85):
            d = 6.5 * (1 - z / (RIDGE - zc))
            ak.rod(K, "hi", MUL, L(o, mid - d, zc + z), L(o, mid + d, zc + z), 0.03)
        for v in (a0, a1):
            ak.rod(K, "md", MUL, L(o, v, zc), L(o, mid, RIDGE), 0.06)


def roof(K):
    """Four walled mechanical wells in the corners with red-brown ducts, paver strip along the skylight [seen aerial_2026; heights inferred]."""
    for su in (-1, 1):
        for sv in (-1, 1):
            def ring(u0, u1, v0, v1):
                r = [L(su * u, sv * v, 0)[:2] for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
                return r if su * sv > 0 else r[::-1]
            r = ring(34.9, 38.5, 17.0, 23.3)
            with K.tinted((0.62, 0.62, 0.62)):
                for w in ak.walls(r):
                    w.quad(K, "md", CONC, 0, w.L, Z_ROOF, Z_ROOF + 0.9)
                ak.parapet(K, r, Z_ROOF + 0.06, 0.84, CONC, CONC, DARK, t=0.35, lip=0.03, tag="md")
            with K.tinted((0.55, 0.42, 0.38)):
                for *q, z in ((35.5, 37.6, 17.7, 19.4, 0.75), (36.0, 36.9, 19.45, 22.6, 0.6), (37.2, 37.9, 20.0, 22.4, 0.5)):
                    ak.prism(K, ring(*q), Z_ROOF + 0.06, Z_ROOF + z, CREAM, CREAM, tag="hi")
    K.poly("hi", CONC, [L(u, v, 0)[:2] for u, v in ((-38.3, -2.4), (38.3, -2.4), (38.3, -1.1), (-38.3, -1.1))], Z_ROOF + 0.03)


def build():
    K = ak.Kit()
    K.tint[CREAM] = (0.93, 0.91, 0.87)     # sunlit (188,179,143) in sv_annex_right, (208,195,175) in sv_a2
    K.tint[ROOF] = (0.76, 0.73, 0.65)       # beige gravel (169,162,146) [seen aerial_2026]; the gravel material is too dark for it
    R = mk.rect(C[0], C[1], LEN, WID, ANG)                    # walls: 0 SE, 1 NE, 2 NW, 3 SW
    se, ne, nw, sw = ak.walls(R)
    ua = (ANNEX[0][0] - se.a[0]) * se.t[0] + (ANNEX[0][1] - se.a[1]) * se.t[1]
    ub = (ANNEX[4][0] - se.a[0]) * se.t[0] + (ANNEX[4][1] - se.a[1]) * se.t[1]
    ua, ub = sorted((ua, ub))

    long_face(K, se, 4.65, 73.25, (ua, ub))                   # E end [seen sv_annex_right], S end its mirror [inferred, ref4]
    long_face(K, nw, 6.45, 71.45)                             # N end [seen sv_nwA], W end its mirror [inferred]
    joints(K, se, [(1.3, 4.55), (73.35, LEN - 1.3)])
    joints(K, nw, [(1.3, 6.35), (71.55, LEN - 1.3)])
    end_face(K, ne, True)
    end_face(K, sw, False)
    door(K, se, 1.0, 2.6, doors=1, leaf=0.9, recess=0.12)     # SE exit [inferred]
    vestibule(K, ne, 32.9, 3.75)                              # NE end [seen SV 2026 sv_ne]
    # ramp handrail beside the door [seen sv_ne; geometry inferred]
    ak.rod(K, "hi", MUL, ne.p(29.4, 0.9, 0.95), ne.p(26.0, 0.9, 0.75), 0.022)
    for u, h in ((29.4, 0.95), (27.7, 0.85), (26.0, 0.75)):
        ak.rod(K, "hi", MUL, ne.p(u, 0.9, 0.0), ne.p(u, 0.9, h), 0.02)
    door(K, sw, 5.4, 7.2, doors=1, leaf=0.9, recess=0.3,      # stair door [seen SV 2026 sv_swS: dark leaf, small dark canopy]
         canopy=dict(out=1.1, z=Z_GL, thick=0.2, fascia=0.25, mat=DARK))
    vestibule(K, sw, 15.1, 3.6)                               # wheelchair door under the skybridge [seen sv_sw_corner, sv_a2]

    ak.parapet(K, R, Z_ROOF, PAR, CREAM, DARK, ROOF, t=0.3)
    skylight(K)
    roof(K)
    annex(K, se)
    signs(K, ne, ak.walls(ANNEX)[1])
    return K


# ref4 (aerial crop, 768x468, ~2007, before the annex): roof corners S E W N at the parapet top, ground S E W.
def _corners(z):
    h, w = LEN / 2, WID / 2
    return [L(u, v, z) for u, v in ((-h, -w), (h, -w), (h, w), (-h, w))]   # S, E, N, W


_S, _E, _N, _W = _corners(TOP)
_Sg, _Eg, _Ng, _Wg = _corners(0.0)
CAMERAS["ref4_aerial"] = (mk.fit_camera(
    [_S, _Sg, _E, _Eg, _W, _N, _Wg],
    [(317, 298), (327, 362), (578, 213), (568, 260), (171, 193), (432, 102), (178, 250)], (768, 468)), (768, 468))


def _eye(w, u, du, out, lens=24.0):
    return ((w.p(u + du, out, 1.7), w.p(u, 0, 1.6), lens), (1024, 640))


_ws = ak.walls(ANNEX)
_R = ak.walls(mk.rect(C[0], C[1], LEN, WID, ANG))
CAMERAS["ent_main"] = _eye(_ws[1], 15.2, 3.0, 12.0)           # annex front, main doors
CAMERAS["ent_ne"] = _eye(_R[1], 32.9, 3.0, 11.0)
CAMERAS["ent_sw"] = _eye(_R[3], 11.0, 3.0, 12.0)              # stair door + wheelchair double door
CAMERAS["ent_exit"] = _eye(_R[0], 1.8, 3.0, 9.0)

# Street View (view only), fitted on column axes and window rows: x, y, z, heading, pitch, vertical fov (rms 1-3 px, sv_f 6).
# The SE pair is lowered 4.95 m to the drawn plaza (see the docstring): its upper rows sit one storey off the photo.
_SV = (1024, 462)
VIEWS.update({
    "sv_main": ak.sv_cam(27.59, -32.01, 2.29, 326.5, -0.6, 47.1, _SV),
    "sv_ne_sign": ak.sv_cam(49.64, 44.01, 1.51, 238.6, 13.4, 15.0, (1024, 640)),
    "sv_annex_sign": ak.sv_cam(27.59, -32.01, 2.29, 308.5, 0.4, 20.0, (1024, 640)),
    "sv_annex_right": ak.sv_cam(27.59, -32.01, 2.29, 348.3, -1.2, 48.7, _SV),
    "sv_ne": ak.sv_cam(49.64, 44.01, 1.51, 237.6, 3.4, 61.0, _SV),
    "sv_nwA": ak.sv_cam(33.3, 69.65, 2.7, 177.3, -1.1, 66.7, _SV),
    "sv_a2": ak.sv_cam(-64.53, -29.89, 3.53, 11.2, 6.75, 72.6, (1024, 640)),   # Google car May 2023
    "sv_f": ak.sv_cam(-35.27, -38.45, 2.39, 321.4, 8.7, 85.8, (1024, 640)),    # Jun 2026
})


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Scurfield Hall",
                  storeys=4, notes="z=0 floor 01; roof/annex heights LiDAR; see refpack/REFS.md")


if __name__ == "__main__":
    main()
