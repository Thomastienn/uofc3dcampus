"""PF (Professional Faculties) exterior with real depth and library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/PF/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: PF.blend, PF.glb (hi), PF_md.glb, PF_lo.glb, meta.json, renders/.

PF (1994): two-storey podium (OSM way/4976658), third-storey wings on the F03 outline and a four-storey bar
(23.7 x 116 m, 44 deg) corner to corner on top. Pink-buff brick with three-light teal windows over a one-storey
precast base with proud piers every 6.5 m; the E corner is glass. Both ends of the bar have a two-storey
precast frame and a corner entrance cut out behind one free-standing column. Photo names and dates: refpack/REFS.md.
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
REFS = 1                        # committable reference photos in refs/

# -------------------------------------------------------------------- BUILD ----
# Heights: NRCan HRDEM 1 m LiDAR (2020), z = 0 is floor 01 at 1107.6 m asl (viewer base, data/terrain.json PF -1.7).
Z0 = 1.86                                          # floor 01 above the LiDAR datum (1105.74 m asl)
POD, F3R, BAR_SW, BAR_NE = (h - Z0 for h in (10.8, 15.2, 19.6, 21.0))  # roofs [lidar 10.9, 15.3, 19.7, 21.1 over datum]
PAR = 0.6                                          # parapet [inferred]
# Window rows F02..F04 [measured on sv_SWmain, Sep 2026, camera fitted on the corners; all within 0.1]
SILL, HEAD = (5.2, 9.62, 14.05), (7.85, 12.35, 16.65)
BASE = (3.25, 3.87, 5.15)                          # precast base: lintel foot, fascia foot, fascia top [la_W, la_N]
DECK = 1.9                                         # SW plaza deck = models/MFH PLAZA_Z [lidar DSM 3.8, sv_SWmain]
DOCK = -0.9                                        # ground at the E corner [lidar]
NE_Z = 3.8                                         # NE entrance floor [lidar ground 3.6 there; inferred]
BRICK, PRE, GLASS, FRAME = "cf_brick_buff", "cf_precast_cream", "cf_glass_clear", "cf_mullion_silver"
ROOFG, PALE, MECH, PAVE = "cf_roof_grey", "cf_glass_skylight", "cf_rooftop_mech", "cf_pavement"
LO_MERGE = {ROOFG: PRE, MECH: PRE, PALE: GLASS, FRAME: PRE, PAVE: PRE}
SHADOW = (0.3, 0.29, 0.27)                         # open joints between precast bands

# Corners [OSM ring, collinear vertices dropped]
_a, _b, _c, _d, _e, _f = (45.72, 21.74), (52.86, 28.76), (35.94, 45.78), (28.59, 38.67), (23.86, 47.28), (0.34, 34.01)
_g, _h, _i, _j, _k, _l = (6.5, 23.11), (-4.36, 16.66), (-0.57, 10.08), (-3.84, 6.85), (-7.98, 14.54), (-53.9, -11.31)
_m, _D, _A, _q, _r = (-42.91, -30.7), (-47.3, -34.99), (-30.46, -52.12), (-17.45, -39.59), (56.8, 2.36)
WING = (-49.17, -19.62)                            # where the F03 wing ends on wall l-m
FP = [_a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _D, _A, _q, _r]

BAY = 6.49                                         # pier pitch of both long faces, piers 1.2 m wide [plan 01 notches]
SE_PIERS = [1.86, 8.47, 14.97, 21.45, 27.95, 34.4, 39.42, 45.9, 52.4, 58.9, 65.4, 71.9, 78.4, 84.75]
NW_PIERS = [0.9, 7.2, 13.7, 20.2, 26.7, 33.2, 39.6, 46.1, 52.1]
RIBBON = 66.0                                      # F02 on the SE face is glass from here to the E corner [sv_SEface]


def wall(p, q):
    return ak.Wall(p, q)


def inset(w, d):
    """The same wall moved out by d metres (negative = into the building)."""
    return ak.Wall(w.p(0, d, 0)[:2], w.p(w.L, d, 0)[:2])


def three(a, b):
    """Mullions of the standard window: wide pane, narrow pale panel, wide pane [la_W, la_N, sv_Ecorner]."""
    return (a + (b - a) * 0.4, a + (b - a) * 0.6)


def windows(K, w, z0, z1, mat, ops, depth=0.2, rail=0.73, u0=0.0, u1=None):
    """Wall u0..u1 with recessed windows (u0, u1, z0, z1, mullion us[, panel material]). Two mullions = the pane between
    them is a pale panel. lo: the plain wall plus one glass quad per opening 2 cm in front."""
    u1 = w.L if u1 is None else u1
    keep = {k: len(v) for k, v in K.parts.items() if k[0] == "lo_only"}
    ak.punched(K, w, z0, z1, mat, [(a, b, za, zb, *m) for a, b, za, zb, _, *m in ops], GLASS, depth=depth, u0=u0, u1=u1)
    for k in [k for k in K.parts if k[0] == "lo_only"]:          # its lo bands join separate windows into one
        del K.parts[k][keep.get(k, 0):]
        del K.cols[k][keep.get(k, 0):]
    w.quad(K, "lo_only", mat, u0, u1, z0, z1)
    for a, b, za, zb, us, *m in ops:
        w.quad(K, "lo_only", m[0] if m else GLASS, a, b, za, zb, o=0.02)
        if not m:
            bars(K, w, a, b, za, zb, us, (zb - rail,), 0.03 - depth)
            if len(us) == 2:
                w.quad(K, "md", PALE, *us, za, zb, o=0.015 - depth)


def bars(K, w, a, b, za, zb, us, rails, o):
    """Aluminium frame drawn flat, just in front of the pane."""
    for u in us:
        w.quad(K, "md", FRAME, u - 0.04, u + 0.04, za, zb, o=o)
    for z in rails:
        w.quad(K, "md", FRAME, a, b, z - 0.035, z + 0.035, o=o + 0.005)
    for q0, q1, z0, z1 in ((a, a + 0.06, za, zb), (b - 0.06, b, za, zb), (a, b, za, za + 0.06), (a, b, zb - 0.06, zb)):
        w.quad(K, "hi", FRAME, q0, q1, z0, z1, o=o + 0.01)


def rows(cols, *floors):
    """Openings for window columns (u0, u1, mullion us) on the given floors (0 = F02 .. 2 = F04)."""
    return [(a, b, SILL[f], HEAD[f], us) for f in floors for a, b, us in cols]


def wide(centres, width=5.1):
    return [(c - width / 2, c + width / 2, three(c - width / 2, c + width / 2)) for c in centres]


def single(*spans):
    return [(a, b, ()) for a, b in spans]


def frame(K, w, u0, u1, foot, zs, piers, ops, door=None, back=0.28, proud=0.1, ends=(0.0, 0.0), sills=True, shade=(0.85, 0.75, 0.66)):
    """Precast frame: proud piers (a, b) and fascia, recessed wall with a lintel over each bay, brick under the windows.
    zs = lintel foot, fascia foot, fascia top; shade darkens the glass, which is blue only where it mirrors the sky
    [sv_SEface]. door = (u0, u1, floor z, top, ak.entrance kwargs)."""
    zl, zf, zt = zs
    r = inset(w, -back)
    parts = [(u0, u1)] if door is None else [(u0, door[0]), (door[1], u1)]
    panes = {k: len(v) for k, v in K.cols.items() if k[1] == GLASS}
    for a, b in parts:
        windows(K, r, foot, zf, PRE, [o for o in ops if a <= o[0] and o[1] <= b], depth=0.12, rail=0.55, u0=a, u1=b)
    for k in [k for k in K.cols if k[1] == GLASS]:
        n = panes.get(k, 0)
        K.cols[k][n:] = [shade] * (len(K.cols[k]) - n)
    if door:
        a, b, z, top, kw = door
        r.quad(K, "lo", PRE, a, b, foot, z)
        r.quad(K, "lo", PRE, a, b, top, zf)
        ak.entrance(K, r, a, b, z=z, top=top, glass=GLASS, frame=FRAME, wall=PRE, stone=PAVE, **kw)
    if sills:
        for a, b, za in {(o[0], o[1], o[2]) for o in ops if o[2] < 1}:
            r.quad(K, "lo", BRICK, a, b, foot, za, o=0.03)
    for a, b in piers:
        w.box(K, "lo", PRE, a, b, foot, zf, -back, proud)
    for (_, a), (b, _) in zip(piers, piers[1:]):
        w.box(K, "md", PRE, a, b, zl, zf, -back, -0.06)
    w.box(K, "lo", PRE, u0 + ends[0], u1 + ends[1], zf, zt, -back, proud)


def piers(centres, L, width=1.2):
    return [(max(0.0, c - width / 2), min(L, c + width / 2)) for c in centres]


def clear(ps):
    return [(a, b) for (_, a), (b, _) in zip(ps, ps[1:])]


def bays(ps, z0=0.55, z1=3.2, jamb=0.72):
    """One two-light window with a transom per bay between piers."""
    return [(a + jamb, b - jamb, z0, z1, ((a + b) / 2,)) for a, b in clear(ps) if b - a > 2.5]


def parapet(K, w, z, spans=None, mat=BRICK):
    """Parapet band z..z+PAR: outer face, inner face, wide cream coping [City aerial, Sep 2026]."""
    for a, b in spans or [(0, w.L)]:
        w.quad(K, "lo", mat, a, b, z, z + PAR)
        w.quad(K, "lo", BRICK, a, b, z, z + PAR, o=-0.45, facing=-1)
        w.box(K, "lo", PRE, a, b, z + PAR, z + PAR + 0.12, -0.45, 0.05)


def brick(K, w, z0, z1, cols, floors, u0=0.0, u1=None, extra=()):
    """Brick wall with its parapet; z1 = roof."""
    windows(K, w, z0, z1, BRICK, rows(cols, *floors) + list(extra), u0=u0, u1=u1)
    parapet(K, w, z1, [(u0, w.L if u1 is None else u1)])


def glazed(K, w, z0, z1, u0=0.0, u1=None):
    """Glass storey of the E corner: pale panes with 2 m dark ones, thin metal coping [sv_SEface, sv_Ecorner]."""
    u1 = w.L if u1 is None else u1
    n = max(round((u1 - u0) / 3.25), 1)
    p = (u1 - u0) / n
    top, head = z1 + PAR, z1 - 0.95
    w.quad(K, "lo", PALE, u0, u1, z0, top)
    for i in range(n):
        a = u0 + p * i + 0.15
        w.quad(K, "lo", GLASS, a, a + 2.05, z0 + 0.1, head, o=0.02)
        for u in (a, a + 2.05):
            w.quad(K, "md", FRAME, u - 0.03, u + 0.03, z0, top, o=0.04)
    for z in (z0 + 0.05, head - 0.73, head, z1 + 0.1):
        w.quad(K, "md", FRAME, u0, u1, z - 0.03, z + 0.03, o=0.045)
    w.quad(K, "lo", PALE, u0, u1, z1, top, o=-0.3, facing=-1)
    w.box(K, "lo", FRAME, u0, u1, top, top + 0.08, -0.3, 0.06)


# ---- podium -------------------------------------------------------------------
def podium_wall(K, p, q, foot, centres=None, roof=POD, floors=(0,), door=None, ends=(0.0, 0.0)):
    """Precast base, brick above with one wide window per bay; `roof` F3R where the F03 wing stands flush."""
    w = wall(p, q)
    n = max(round((w.L - 1.0) / BAY), 1)
    ps = piers(centres or [0.6 + (w.L - 1.2) * i / n for i in range(n + 1)], w.L)
    ops = [o for o in bays(ps) if foot < 0 and not (door and o[0] < door[1] and door[0] < o[1])]
    frame(K, w, 0, w.L, foot, BASE, ps, ops, door, ends=ends)
    cols = wide([(a + b) / 2 for a, b in clear(ps)], min(5.1, clear(ps)[0][1] - clear(ps)[0][0] - 0.2))
    brick(K, w, BASE[2], roof, cols, floors)


def se_face(K):
    """F01 frame along the whole face; brick F02+F03 to the bridge, brick F02 after it, then the glass ribbon."""
    w = wall(_q, _r)
    ps = piers(SE_PIERS, w.L)
    ps[-1] = (ps[-1][0], w.L)
    ops = [o for o in bays(ps) if not 35 < o[0] < 39]
    # pair of doors under the bridge, set back, light frames [sv_S Jul 2026, la_N]
    door = (35.75, 38.05, -0.3, 3.1, dict(doors=2, leaf=0.85, head=1.85, recess=0.8))
    frame(K, w, 0, w.L, -1.2, BASE, ps, ops, door, ends=(0.0, 0.1))
    door_rails(K, inset(w, -0.28), 36.9, 0.85, -0.3, -0.8)
    for i, text in enumerate(("PROFESSIONAL", "FACULTIES", "BUILDING")):   # on the transom over the left leaf [seen SV Jul 2026]
        letters(Pen(K, PRE), text, inset(w, -0.28).p(36.04, -0.74, 2.62 - 0.19 * i), 0.13, right=w.t,
                tint=(0.72, 0.86, 0.8), max_w=0.9, align="LEFT")
    c = [(a + b) / 2 for a, b in clear(ps)]
    brick(K, w, BASE[2], F3R, wide([0.0 + c[0], *c[1:5]]), (0, 1), u1=34.9)
    brick(K, w, BASE[2], POD, wide(c[6:10]), (0,), u0=34.9, u1=RIBBON)
    glazed(K, w, BASE[2], POD, u0=RIBBON)


def door_rails(K, w, at, leaf, z, o):
    """Light bottom and middle rails: these doors have two small panes each, not one tall one [la_N, sv_SWmain]."""
    for a, b in ((at - leaf, at - 0.03), (at + 0.03, at + leaf)):
        for z0, z1 in ((0.02, 0.4), (0.95, 1.2)):
            w.quad(K, "hi", FRAME, a + 0.03, b - 0.03, z + z0, z + z1, o=o + 0.072)


def e_face(K):
    w = wall(_r, _a)
    ps = [(0.0, 1.05), (9.0, 10.2), (14.6, 15.8), (21.4, w.L)]
    frame(K, w, 0, w.L, -1.4, BASE, ps, [(2.2, 5.1, 0.55, 3.2, ()), (5.12, 8.1, 0.55, 2.3, (6.6,)), (5.12, 8.1, 2.34, 3.2, (), MECH)],
          ends=(0.0, 0.0))
    glazed(K, w, BASE[2], POD, u1=10.07)
    glazed(K, w, BASE[2], F3R, u0=10.07)
    # brick service box with one rounded corner, steel doors, louvres [sv_Ecorner; outline City aerial]
    P = lambda u, o: w.p(u, o, 0)[:2]
    arc = [P(12.0 - 1.9 * math.cos(math.radians(t)), 1.5 + 1.9 * math.sin(math.radians(t))) for t in (0, 30, 60, 90)]
    ring = mk.ring([P(10.1, 0.05), *arc, P(14.3, 3.4), P(14.3, 0.05)])
    ak.prism(K, ring, -1.4, 3.9, BRICK, tag="md")
    ak.prism(K, ak.offset_ring(ring, 0.06), 3.9, 4.15, PRE, tag="md")
    f = inset(w, 3.4)
    with K.tinted((0.8, 0.8, 0.76)):
        f.quad(K, "md", PRE, 12.3, 14.0, DOCK, 1.3, o=0.02)


# ---- SW end and plaza -----------------------------------------------------------
def wing_wall(K):
    """Plaza side of the podium and the F03 wing: brick with two ribbons, blind precast and brick base [la_mem2, sv_SWmain]."""
    w = wall(_l, _m)
    L, e = w.L, 9.6
    base = [(0.5, 8.3), (10.3, 18.6), (19.6, 21.5)]
    windows(K, w, -2.0, BASE[2], PRE, [(a, b, DECK, 3.4, (), BRICK) for a, b in base], depth=0.25)
    with K.tinted(SHADOW):
        w.quad(K, "md", PRE, 0, L, 3.96, 4.07, o=0.015)
        for a, b in base:
            for u in ((a + b) / 2 - 2, (a + b) / 2 + 2) if b - a > 4 else ((a + b) / 2,):
                w.box(K, "hi", FRAME, u - 0.2, u + 0.2, 4.5, 4.65, 0, 0.32)          # wall lamps
    rib = lambda a, b: (a, b, tuple(a + (b - a) * t for t in (0.32, 0.51, 0.7)))
    cols = [rib(10.3, 18.6), (19.75, 21.4, ())]
    windows(K, w, BASE[2], POD, BRICK, rows([rib(0.5, 8.3), *cols], 0))
    windows(K, w, POD, F3R, BRICK, rows(cols, 1), u0=e)
    parapet(K, w, POD, [(0, e)])
    parapet(K, w, F3R, [(e, L)])


SW_WIN = single((0.85, 2.7), (3.6, 5.5), (6.75, 8.6), (9.6, 11.45), (12.7, 14.5), (15.7, 17.5), (18.7, 20.5), (21.45, 23.2))
FRAME_TOP = 9.57                                   # top of the precast at the bar ends, 5 cm under the F03 sills
ARCH = 7.4                                         # head of the two-storey openings at the SW end [la_mem2]


def sw_end(K):
    w, n = wall(_D, _A), wall(_m, _D)                # SW face; NW return beside the plaza
    L, top, back, col, r1 = w.L, 7.9, 2.5, 0.95, 5.5
    corner_entrance(K, w, n, col, r1, back, DECK, top, -2.0, n.L - back, n.L - col, zmid=4.2)
    # NW return: a tall narrow window beside the wing, singles above
    windows(K, n, -2.0, top, BRICK, [(0.7, 2.2, DECK + 0.4, HEAD[0], ())], u1=n.L - back)
    brick(K, n, top, BAR_SW, single((0.7, 2.2), (3.8, 5.5)), (1, 2))
    # brick over the entrance, then the precast frame, brick F03 and F04
    w.quad(K, "lo", BRICK, 0, r1, top, FRAME_TOP)
    ps = [(r1, 6.7), (11.4, 12.6), (17.35, 18.55), (21.8, L)]
    glz = [(7.0, 11.0), (13.0, 16.95)]
    zs = (ARCH, 7.95, FRAME_TOP)
    r = inset(w, -0.28)
    windows(K, r, -2.0, zs[1], PRE, [(a, b, 0.4, ARCH, ((a + b) / 2,)) for a, b in glz], u0=r1, u1=18.55, depth=0.2)
    for a, b in glz:                                 # floor edge behind the glass: a pale spandrel pane
        r.quad(K, "lo", PALE, a, b, 2.3, 4.4, o=0.03)
        for z in (2.3, 4.4):
            r.quad(K, "md", FRAME, a, b, z - 0.04, z + 0.04, o=0.045)
    for a, b in ps[:-1]:
        w.box(K, "lo", PRE, a, b, -2.0, zs[1], -0.28, 0.08)
    w.box(K, "lo", PRE, r1, L, zs[1], zs[2], -0.28, 0.08)
    for a, b in clear(ps)[:2]:
        w.box(K, "md", PRE, a, b, ARCH, zs[1], -0.28, -0.06)
    brick(K, w, FRAME_TOP, BAR_SW, SW_WIN, (1, 2))


def corner_entrance(K, w, n, col, r1, back, zf, top, foot, na, nb, zmid=None, guard=None, side=PRE, nfoot=None):
    """Two-sided recess at the start corner of wall w (n = the wall that ends there): free brick column, glazed back and
    side wall, pair of doors in the back wall. na..nb = opening in n; guard = top of a parapet in it."""
    P = lambda u, o: w.p(u, o, 0)[:2]
    w.quad(K, "lo", side, col, r1, foot, zf)
    w.quad(K, "lo", BRICK, 0, col, foot, top)
    nfoot = foot if nfoot is None else nfoot
    n.quad(K, "lo", BRICK, nb, n.L, nfoot, top)
    n.quad(K, "lo", BRICK, na, nb, nfoot, guard or zf)
    dn = n.L - nb                                    # column depth along n
    wall(P(col, 0), P(col, -dn)).quad(K, "lo", BRICK, 0, dn, zf, top)
    wall(P(col, -dn), P(0, -dn)).quad(K, "lo", BRICK, 0, col, zf, top)
    floor = [P(0, -back), P(0, 0), P(r1, 0), P(r1, -back)]
    K.poly("lo", PAVE, mk.ring(floor), zf + 0.01)
    K.poly("lo", PRE, mk.ring(floor), top, up=False)
    if guard:
        n.quad(K, "lo", BRICK, na, nb, zf, guard, o=-0.2, facing=-1)
        n.box(K, "md", PRE, na, nb, guard, guard + 0.08, -0.22, 0.03)
    s = wall(P(r1 - 0.03, -back), P(r1 - 0.03, 0))                 # side wall, facing the column
    s.quad(K, "lo", GLASS, 0, s.L, zf, top)
    bars(K, s, 0, s.L, zf, top, (s.L / 2,), () if zmid is None else (zmid,), 0.03)
    b = wall(P(0, -back), P(r1, -back))
    at, leaf = r1 / 2 + 0.2, 0.9
    d0, d1 = at - leaf - 0.25, at + leaf + 0.25
    for u0, u1, z0 in ((0, d0, zf), (d1, r1, zf), (d0, d1, zf + 2.95)):
        b.quad(K, "lo", GLASS, u0, u1, z0, top)
    bars(K, b, 0, r1, zf, top, (0.6, d0, d1), (), 0.03)
    for z in (zf + 2.95, *(() if zmid is None else (zmid + 0.75,))):
        b.quad(K, "md", FRAME, 0, r1, z - 0.04, z + 0.04, o=0.045)
    ak.entrance(K, b, d0, d1, z=zf, top=zf + 2.95, doors=2, leaf=leaf, head=zf + 2.2, recess=0.05, glass=GLASS, frame=FRAME,
                wall=FRAME, stone=PAVE)
    door_rails(K, b, at, leaf, zf, -0.05)


def arcade(K):
    """S corner: the ground storeys follow the podium line, F03 and F04 overhang them on precast columns
    [outline: plans 01 and 02; corner column sv_SWmain, sv_E of MFH; the two between them inferred]."""
    w, se = wall(_A, _q), wall(_q, _r)
    p1 = se.p(-18.7, 0, 0)[:2]
    r = wall(p1, _q)
    ps = piers([18.7 + SE_PIERS[0] - BAY * k for k in (3, 2, 1)] + [18.7], r.L)
    windows(K, r, -1.6, ARCH, PRE, [o for o in bays(ps)] +
            [(a + 0.2, b - 0.2, SILL[0], 7.2, three(a + 0.2, b - 0.2)) for a, b in clear(ps) if b - a > 2.5], depth=0.25)
    K.poly("lo", PRE, mk.ring([_A, _q, p1]), ARCH + 0.03, up=False)
    sw = wall(_D, _A)
    end = wall(sw.p(18.55, -0.28, 0)[:2], p1)
    end.quad(K, "lo", PRE, 0, end.L, -2.0, ARCH)
    w.box(K, "lo", PRE, 0.08, w.L, ARCH, FRAME_TOP, -0.28, 0.08)
    sw.quad(K, "lo", PRE, 18.55, sw.L, ARCH, 7.95)
    for u, a in ((0.0, 1.65), (6.0, 0.9), (12.0, 0.9)):
        w.box(K, "lo", PRE, u, u + a, -1.8, ARCH, -(2.2 if u == 0 else 0.9), 0.0, back=True)
    brick(K, w, FRAME_TOP, BAR_SW, single((1.7, 3.3)) + wide([6.95, 12.95]), (1, 2))


def deck(K):
    """Plaza paving between MFH's deck (models/MFH PLAZA) and the PF wing, over the F01 link rooms [plan 01, lidar, City aerial]."""
    n0, n1, s = (-58.98, -15.3), (-56.18, -20.3), (-47.88, -34.6)
    K.poly("lo", PAVE, mk.ring([n0, n1, s, _D, _m, _l]), DECK)
    w = wall(_l, n0)
    w.quad(K, "lo", PRE, 0, w.L, -2.0, DECK)
    ak.railing(K, [w.p(0, -0.1, 0)[:2], w.p(w.L, -0.1, 0)[:2]], DECK, FRAME, post=2.0)


# ---- NE end ---------------------------------------------------------------------
def ne_end(K):
    """Mirror of the SW end: corner entrance [plan 02; opening seen on sv_Ecorner; doors inferred], precast frame over
    F02 and F03 on the N half, wide windows [sv_NEend]. The SE return stands over the loading dock [sv_Ecorner]."""
    w, n = wall(_b, _c), wall(_a, _b)
    top = 7.9
    corner_entrance(K, w, n, 0.75, 4.95, 4.0, NE_Z, top, -1.0, n.L - 3.1, n.L - 1.65, guard=SILL[0], side=BRICK, nfoot=NE_Z)
    dock = [(0.5, 2.4, 0.2, 2.6, (), MECH), (3.3, 5.9, 0.2, 3.1, (), MECH), (6.75, 9.0, 0.2, 2.9, (), MECH)]
    windows(K, n, -1.4, NE_Z, BRICK, dock)
    windows(K, n, NE_Z, top, BRICK, [(0.5, 5.65, SILL[0], HEAD[0], three(0.5, 5.65))], u1=n.L - 3.1)
    brick(K, n, top, BAR_NE, wide([3.08], 5.15) + single((6.95, 8.4)), (1, 2))
    # NE face, brick half and precast half
    h, zt = 12.0, SILL[2] - 0.1
    w.quad(K, "lo", BRICK, 0, 4.95, top, BASE[2] + 4.0)
    windows(K, w, -1.0, BASE[2] + 4.0, BRICK, rows(wide([9.0], 4.75), 0), u0=4.95, u1=h)
    windows(K, w, BASE[2] + 4.0, zt, BRICK, rows(wide([3.0, 9.0], 4.75), 1), u1=h)
    ps = [(h, 13.1), (17.6, 18.7), (23.0, w.L)]
    zs = (HEAD[1], 12.75, zt)
    frame(K, w, h, w.L, 1.0, zs, ps, [(a + 0.5, b - 0.5, 4.2, zs[0], ((a + b) / 2,)) for a, b in clear(ps)], sills=False, shade=(1, 1, 1))
    for a, b in clear(ps):
        r = inset(w, -0.28)
        r.quad(K, "lo", PALE, a + 0.5, b - 0.5, 7.9, SILL[1], o=-0.05)
    brick(K, w, zt, BAR_NE, wide([3.0, 9.0, 15.1, 21.0], 4.75), (2,))


# ---- bar above the lower roofs -----------------------------------------------------
def bar(K):
    se, nw = wall(_A, _b), wall(_c, _D)
    L = nw.L
    s_se, s_nw = 70.5, L - 77.5                    # the roof step runs across the bar at the podium angle [City aerial]
    cs = [109.1 - 6.0 * k for k in range(16)]      # wide windows, grid of the SE return [sv_Ecorner F04]
    def seg(w, u0, u1, z0, roof, cols, floors):
        brick(K, w, z0, roof, [c for c in cols if u0 + 0.2 < c[0] and c[1] < u1 - 0.2], floors, u0=u0, u1=u1)
    q, a = 18.06, se.L - 10.01
    w4 = wide(cs)
    seg(se, q, 54.0, F3R, BAR_SW, w4, (2,))
    seg(se, 54.0, 58.3, POD, BAR_SW, w4, (1, 2))
    seg(se, 58.3, s_se, F3R, BAR_SW, w4, (2,))
    seg(se, s_se, a, F3R, BAR_NE, w4, (2,))
    # NW face, t = metres from the W corner; single windows in pairs like the SW end [la_mem2], NE part inferred
    t = lambda x: L - x
    one = single(*((t(x + 1.75), t(x)) for k in range(19) for x in (0.6 + 6 * k, 3.7 + 6 * k)))
    c1, j, i, n3, d = 10.2, t(60.6), t(65.2), t(95.6), 10.2
    seg(nw, 0, c1, 2.0, BAR_NE, one, (0, 1, 2))
    seg(nw, c1, n3, POD, BAR_NE, one, (1, 2))
    seg(nw, n3, s_nw, F3R, BAR_NE, one, (2,))
    seg(nw, s_nw, i, F3R, BAR_SW, one, (2,))
    u0, u1 = i + 0.1, i + 2.3                      # NW notch door [OSM node (-2.2, 8.4); look inferred, ground lidar]
    ak.entrance(K, nw, u0, u1, z=0.7, top=3.4, doors=2, leaf=0.9, head=2.9, recess=0.25, glass=GLASS, frame=FRAME,
                wall=BRICK, stone=PAVE)
    nw.quad(K, "lo", BRICK, i, i + 0.1, -0.5, 3.4)
    nw.quad(K, "lo", BRICK, u0, u1, -0.5, 0.7)
    nw.quad(K, "lo", BRICK, u1, j, -0.5, 3.4)
    seg(nw, i, j, 3.4, BAR_SW, one, (1, 2))
    seg(nw, j, t(57.4), POD, BAR_SW, one, (1, 2))
    seg(nw, t(57.4), t(6.1), F3R, BAR_SW, one, (2,))
    # roofs with the step between them
    e, f = se.p(s_se, 0, 0)[:2], nw.p(s_nw, 0, 0)[:2]
    K.poly("lo", ROOFG, mk.ring([_A, e, f, _D]), BAR_SW)
    K.poly("lo", ROOFG, mk.ring([e, _b, _c, f]), BAR_NE)
    step = wall(f, e)
    step.quad(K, "lo", BRICK, 0, step.L, BAR_SW, BAR_NE + PAR)
    step.quad(K, "lo", BRICK, 0, step.L, BAR_NE, BAR_NE + PAR, o=-0.4, facing=-1)
    step.box(K, "lo", PRE, 0, step.L, BAR_NE + PAR, BAR_NE + PAR + 0.1, -0.4, 0.05)


def upper_wings(K):
    """Third-storey walls that stand back on the podium roof, and the wing roofs."""
    se = wall(_q, _r)
    s1, s2 = se.p(34.9, 0, 0)[:2], (8.3, -14.5)
    w1, n1, e0, e1 = (-6.1, 4.98), (21.3, 31.0), (11.4, -11.5), wall(_r, _a).p(10.07, 0, 0)[:2]
    w = wall(w1, WING)
    brick(K, w, POD, F3R, wide([3.4 + BAY * k for k in range(7)]), (1,))         # rhythm of the wall below [inferred]
    brick(K, wall(s1, s2), POD, F3R, wide([4.6]), (1,))                          # [inferred]
    w = wall(e0, e1)
    brick(K, w, POD, F3R, wide([3.6, 10.1]), (1,), u1=14.4)                      # cream coping up to here, metal after [City aerial]
    glazed(K, w, POD + 0.1, F3R, u0=14.4)
    n = wall(n1, _g)
    brick(K, n, POD, F3R, wide([4.0, 10.5]), (1,))                               # [inferred]
    for ring in ([_m, w1, WING], [_q, s1, s2], [e0, e1, _a], [_i, n1, _h]):
        K.poly("lo", ROOFG, mk.ring(ring), F3R)


# ---- bridge, skylights, roof units ---------------------------------------------------
def bridge(K):
    """Level-02 link to EDC: two precast beams with a gap line, brick with three big windows a side
    [la_N, sv_S, EDC sv_NW Jul 2026, sv_Ecorner; third window inferred]."""
    ring = mk.ring([(13.3, -22.4), (22.8, -39.0), (25.8, -37.3), (16.3, -20.7)])
    for i, w in enumerate(ak.walls(ring)):
        if w.L < 5:
            w.quad(K, "lo", BRICK, 0, w.L, 3.1, 9.0)
            continue
        w.box(K, "lo", PRE, 0, w.L, 3.95, BASE[2], -0.2, 0.12)
        w.quad(K, "lo", PRE, 0, w.L, 3.1, 3.95, o=-0.08)
        cols = [(1.5, 5.9), (7.3, 11.8), (13.2, 17.6)]
        windows(K, w, BASE[2], 9.0, BRICK, [(a, b, SILL[0] + 0.1, HEAD[0], three(a, b)) for a, b in cols], depth=0.12)
        w.box(K, "lo", PRE, 0, w.L, 9.0, 9.12, -0.4, 0.05)
    K.poly("lo", PRE, ring, 3.1, up=False)
    K.poly("lo", ROOFG, ring, 8.98)


def wedge(K, r0, r1, e0, e1, f0, f1, base_e, base_f, n):
    """Triangular skylight: ridge r0-r1, long glass slope down to e0-e1, steep white-framed strip down to f0-f1."""
    up = lambda p, z: (p[0], p[1], z)
    e0, e1, f0, f1 = up(e0, base_e), up(e1, base_e), up(f0, base_f), up(f1, base_f)
    side = lambda p, q: (p[0] - q[0], p[1] - q[1], 0.6)
    along = (r1[0] - r0[0], r1[1] - r0[1], 0)
    with K.tinted((0.75, 0.68, 0.6)):                # grey-green from above [City aerial]
        K.face("lo", PALE, [r0, r1, e1, e0], side(e1, r1))
        K.face("lo", GLASS, [r0, r1, f1, f0], side(f1, r1))
        K.face("lo", PALE, [r1, e1, f1], along)
        K.face("lo", PALE, [r0, e0, f0], tuple(-v for v in along))
    mix = lambda p, q, s: tuple(p[i] + (q[i] - p[i]) * s for i in range(3))
    for a0, a1 in ((r0, r1), (f0, f1), (e0, e1)):
        ak.rod(K, "md", PRE, a0, a1, 0.12)
    for s in (0.25, 0.5, 0.75):
        ak.rod(K, "hi", PRE, mix(r0, e0, s), mix(r1, e1, s), 0.05)
    for i in range(n + 1):
        s = i / n
        ak.rod(K, "hi", PRE, mix(r0, r1, s), mix(f0, f1, s), 0.07)
        ak.rod(K, "hi", PRE, mix(r0, r1, s), mix(e0, e1, s), 0.05)


def roof_parts(K):
    # two mirrored wedges [plan: City aerial Sep 2026; ridge heights lidar 20.3-24.3 and 23.0-25.4 over datum]
    wedge(K, (-34.3, -24.0, 18.9), (-16.6, -14.3, 24.0 - Z0), (-34.5, -22.5), (-18.6, -7.1), (-32.8, -26.6), (-15.0, -16.7),
          BAR_SW + 0.1, BAR_SW + 0.05, 14)
    wedge(K, (33.6, 14.6, 22.8 - Z0), (16.3, 4.2, 25.2 - Z0), (34.6, 11.0), (19.4, -3.6), (32.0, 17.0), (15.0, 6.9),
          BAR_NE + 0.1, BAR_NE + 0.05, 14)
    # shaft with a light rim, two sloped hatches, fan cowls [City aerial; heights lidar 21.3-22.8]
    ang = 29.5
    ak.prism(K, mk.rect(4.2, 1.6, 3.4, 4.2, ang), BAR_SW, 22.6 - Z0, PRE, MECH, tag="md")
    for x, y in ((2.0, -8.6), (8.8, -4.9)):
        ak.prism(K, mk.rect(x, y, 2.9, 3.9, ang), BAR_SW, BAR_SW + 0.9, MECH, MECH, tag="hi")
    for x, y in ((6.4, 7.2), (-7.4, -1.0), (-4.0, -14.8), (13.6, -0.6), (1.4, 5.0), (-14.4, -11.2)):
        ak.cylinder(K, (x, y), 0.65, BAR_SW, BAR_SW + 1.3, MECH, MECH, n=8, tag="hi")


def build():
    K = ak.Kit()
    K.tint[BRICK] = (1.0, 0.91, 0.95)              # pink-buff, as models/MFH [sunlit sv_Ecorner, la_mem2]
    K.tint[PRE] = (0.95, 0.93, 0.95)               # beige precast, less yellow than the library cream [la_N]
    K.tint[GLASS], K.tint[PALE] = (0.6, 0.85, 0.9), (0.72, 0.85, 0.85)   # teal panes, pale spandrels [la_W, sv_Ecorner]
    se_face(K)
    e_face(K)
    ne_end(K)
    podium_wall(K, _d, _e, 2.0)
    podium_wall(K, _e, _f, 2.0)
    podium_wall(K, _f, _g, 2.0)
    podium_wall(K, _g, _h, 1.5, roof=F3R, floors=(0, 1))
    podium_wall(K, _h, _i, -0.5, roof=F3R, floors=(0, 1))
    podium_wall(K, _j, _k, -0.5)
    # W door in the sunken court, last bay of the NW face [glimpsed sv_Wpath_E, Sep 2026; look inferred]
    podium_wall(K, _k, _l, -2.0, NW_PIERS, door=(48.95, 51.2, -1.6, 1.4, dict(doors=2, head=0.8, recess=0.3)))
    wing_wall(K)
    sw_end(K)
    arcade(K)
    deck(K)
    bar(K)
    upper_wings(K)
    K.poly("lo", ROOFG, FP, POD)
    bridge(K)
    roof_parts(K)
    return K


# ref1_aerial (CC BY 2.5): winter oblique from the SSW; fitted on the bar's roof corners + S corner at grade.
A, B, C, D = (-30.7, -52.2), (52.7, 28.4), (36.1, 45.3), (-47.4, -35.2)
_A_W = [(*A, BAR_SW + PAR), (*D, BAR_SW + PAR), (*B, BAR_NE + PAR), (*C, BAR_NE + PAR), (*A, 0.2 - Z0)]
_A_PX = [(120, 180), (80, 150), (276, 75), (245, 55), (122, 218)]


def eye(p, q, z, tz):
    return (((*p, z), (*q, tz), 24.0), (1024, 640))


# Set MK_GROUND to the ground of the view: 1.85 for the SW ones, -0.35 S, -0.9 Ecorner, 3.5 NE.
CAMERAS = {"ref1_aerial": (mk.fit_camera(_A_W, _A_PX, (400, 260), guess=(
    (-252.9, -1105.5, 826.1 - Z0), (-243.5, -1066.0, 796.8 - Z0), 280.0), iters=8), (400, 260)),
           "ent_SW": eye((-55.0, -45.0), (-43.5, -36.0), 3.6, 4.4),
           "ent_W": eye((-54.5, -1.5), (-51.0, -9.6), 0.1, -0.1),
           "ent_NE": eye((56.0, 38.0), (50.0, 30.5), 5.5, 5.6),
           "ent_NW": eye((-3.9, 11.5), (-1.4, 9.2), 2.4, 2.0),
           "ent_S": eye((12.0, -33.0), (14.6, -21.5), 1.4, 1.3)}
# View only (renders/view_only/), fitted to the photos on corners and piers (rms 2-7 px): the reported pano positions are
# 2-10 m off. sv_* = Street View UC Geospatial 2026, la_* = Apple Look Around, seen Dec 2026.
VIEWS = {"vo_sv_swmain": ak.sv_cam(-55.7, -45.8, 4.63, 45, 0, 80, (1280, 577)),
         "vo_la_mem2": ak.sv_cam(-71.9, -41.7, 3.9, 75.1, 0, 54.9, (768, 525)),
         "vo_la_W": ak.sv_cam(14.6, -37.6, 1.5, 318, 0, 54.9, (768, 525)),
         "vo_la_N": ak.sv_cam(12.1, -36.8, 1.8, 12.5, 0, 54.9, (768, 525)),
         "vo_la_terrace": ak.sv_cam(-66.2, 0.9, 3.1, 79.2, 0, 54.9, (768, 525)),
         "vo_sv_ecorner": ak.sv_cam(69.3, 1.2, 2.4, 297.2, 8, 80, (1280, 577)),
         "vo_sv_ne": ak.sv_cam(87.6, 46.8, 5.0, 245, 5, 80, (1280, 577)),
         "vo_sv_se": ak.sv_cam(40.0, -14.0, 1.4, 8, 0, 80, (1280, 577)),
         "vo_sv_s": ak.sv_cam(15.0, -30.0, 1.4, 0, 0, 80, (1280, 577)),
         "vo_sv_s_sign": ak.sv_cam(15.0, -30.0, 1.4, 350, 3, 45, (1024, 640)),   # Jul 2026
         "vo_ne_air": (((150.0, 120.0, 90.0), (15.0, 10.0, 5.0), 45.0), (1024, 700)),
         "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 150.0), (768, 768))}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Professional Faculties",
                  storeys=4, notes="z0 = floor 01 (1107.6 m asl, viewer base); SW plaza deck +1.9, S/E grade -0.3..-1.0, N/NE +2.6..3.6")


if __name__ == "__main__":
    main()
