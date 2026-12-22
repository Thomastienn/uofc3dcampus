"""HP exterior (Central Heating and Cooling Plant) on archkit, library PBR materials (models/_tools/REMODEL.md).

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/HP/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).

Heating Plant, 1966 + 1970/73 expansions; cogeneration hall, office strip and green metal cladding about 2010-11.
Facades [seen sv] from Google Street View Jul-Aug 2026 (view only, refs/view_only/SHOTS.md), sizes fitted on
building corners; roof [aerial] from the City of Calgary aerial of Sep 2026. Details and doubts: refpack/REFS.md.
Heights [lidar] NRCan HRDEM 2020, datum = 10th pct ground (1107.05 m); z = 0 = datum + 0.15: tall hall 13.5, all
low parts 9.7, entrance portal 5.3, stack top 24.6.
Position: OSM way/271935039 (ODbL). LiDAR and aerial put the whole plant about 4 m farther E; the model keeps the
OSM position, as the floor plans and the map do.
OSM has no entrance node within 30 m of HP (osm_doors.py): every door is [seen sv].
[inferred]: the walls of the notch W of the link, and the hall's W wall N of the stack.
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
REFS = 1                         # committable reference photos in refs/

# Materials: the panels are white metal, tinted per part
PAN, CONC, GLASS, BLK, ROOF, MECH = ("cf_metal_white", "cf_concrete_grey", "cf_glass_dark",
                                     "cf_mullion_black", "cf_roof_white", "cf_rooftop_mech")
GREEN_D = (0.20, 0.42, 0.30)     # bands of the old plant [seen sv SE_stairs, SW_W Jul 2026]
GREEN_H = (0.24, 0.36, 0.30)     # hall and office panels [seen sv Aug 2026]
BLUE = (0.16, 0.30, 0.62)        # office accent piers [seen sv office_E_door_b Aug 2026]
RED = (0.62, 0.10, 0.14)         # accent piers, hall base, doors [seen sv Aug 2026]
PGREY = (0.60, 0.63, 0.68)       # office grey piers [seen sv Aug 2026]
NEAR_BLACK = (0.05, 0.06, 0.07)  # entrance portal [seen sv Aug 2026]
MINT = (0.70, 0.86, 0.74)        # opaque pale green panes [seen sv office_E_door_b Aug 2026]
SILVER = (0.80, 0.82, 0.84)      # window frames, louvre posts
BLADE = (0.66, 0.69, 0.71)       # louvre blades
STEEL = (0.70, 0.73, 0.76)       # galvanised stairs, stack
BROWN = (0.34, 0.20, 0.15)       # steel corner posts of the S hall [seen sv SE_stairs Jul 2026]
LIGHT = (0.70, 0.72, 0.72)       # light grey panels [seen sv SW_W Jul, W_face Aug 2026]
TAN = (0.88, 0.88, 0.85)         # smooth concrete base [seen sv SE_stairs Jul 2026]
LO_MERGE = {CONC: PAN, GLASS: BLK, MECH: ROOF}      # lo tier: 3 materials

TH, PH = 13.35, 0.6              # tall hall: top of parapet, parapet height [lidar]
TL, PL = 9.55, 0.5               # low blocks [lidar]
ZH, ZL = TH - PH, TL - PL
TP = 5.3                         # entrance portal [lidar 5.3]
LV0, LV1 = 4.6, 7.7              # hall louvre band [fitted sv hallE_long_N, office_E_door_b]

# Rings, CCW. The tall hall is only the part N of y 21.74; the strip S of it (y 16.3..21.74) is as low as the
# plant [lidar 9.6-9.9, step seen sv hallE_long_N], its E face in line with the hall's [aerial Sep 2026].
WEST, EAST = -31.6, 20.1
HALL = [(EAST, 21.74), (EAST, 34.1), (WEST, 34.1), (WEST, 21.74)]
LOW = [(-15.68, -37.05), (16.01, -37.01), (15.99, -14.54), (14.65, -14.54), (14.65, 16.3), (EAST, 16.3),
       (EAST, 21.74), (WEST, 21.74), (WEST, -6.84), (-11.99, -6.82), (-11.99, -13.6), (-15.68, -13.6)]
SR = [(-15.68, -37.05), (16.01, -37.01), (15.99, -13.6), (-15.68, -13.6)]   # S hall: upper part over a set-back base
SET = 0.4                        # set-back of that base [seen sv SE_stairs]
PORTAL = [(14.65, -14.54), (17.9, -14.54), (17.9, -5.49), (14.65, -5.49)]   # [plan 01 rooms 111, 114; aerial]
STACK = (-36.0, 25.4)            # beside the hall's W wall, r 4.1 [lidar, aerial, sv W_face]
# Rooftop plant [aerial Sep 2026; tops lidar]: cx, cy, w, d, base z, top z
UNITS = [(-25.7, 11.4, 5.6, 5.0, ZL, 10.4), (-16.7, 9.4, 2.2, 13.0, ZL, 10.0), (6.2, -3.3, 2.4, 4.6, ZL, 10.9),
         (-20.8, 18.6, 12.0, 1.0, ZL, 10.2), (-6.5, 19.4, 6.0, 2.6, ZL, 11.6), (-14.5, 28.1, 1.4, 3.6, ZH, 14.4),
         (-16.4, 25.8, 1.4, 3.4, ZH, 14.6), (4.1, -16.7, 4.8, 2.8, ZL, 11.0), (-4.5, -28.0, 4.2, 2.0, ZL, 10.6),
         (3.0, -31.0, 3.2, 3.6, ZL, 9.9), (-9.2, -30.3, 3.0, 2.0, ZL, 9.8)]
VENTS = [(-19.4, 6.4, 1.0, 11.8), (-11.6, 10.1, 1.0, 12.4), (-4.1, 10.0, 0.9, 11.8), (3.3, 10.1, 0.9, 11.8)]


def spans(w, others, h):
    """[(u0, u1, z0)] parts of wall w that show: z0 = height the neighbour rings in `others` hide."""
    n = max(1, round(w.L / 0.25))
    cuts = []
    for i in range(n):
        x, y, _ = w.p((i + 0.5) * w.L / n, 0.15, 0)
        z0 = max([hh for ring, hh in others if ak.inside((x, y), ring)], default=0.0)
        if z0 < h:
            if cuts and cuts[-1][2] == z0 and cuts[-1][1] == i:
                cuts[-1][1] = i + 1
            else:
                cuts.append([i, i + 1, z0])
    return [(a * w.L / n, b * w.L / n, z0) for a, b, z0 in cuts]


def clad(K, w, u0, u1, za, zb, tint, z0=0.0, holes=(), pz=0.0, pu=0.0, mat=PAN):
    """Flat panel cladding u0..u1 x za..zb (clipped above z0), none in the `holes` (a, b, top);
    shadow joints every pz m (horizontal, md) and pu m (vertical, hi), a darker shade 1 cm out of it."""
    za = max(za, z0)
    if za >= zb - 1e-3:
        return
    hs = sorted((a, b, t) for a, b, t in holes if b > u0 and a < u1 and t > za)
    u = u0
    with K.tinted(tint):
        for a, b, t in hs:
            w.quad(K, "lo", mat, u, a, za, zb)
            if t < zb:
                w.quad(K, "lo", mat, a, b, t, zb)
            u = b
        w.quad(K, "lo", mat, u, u1, za, zb)

    def free(z):                                   # u spans of this row that are not in a hole
        out, c = [], u0
        for a, b, t in hs:
            if t > z:
                out.append((c, a))
                c = b
        return out + [(c, u1)]
    z = (int(za / pz) + 1) * pz if pz else zb
    while z < zb - 0.1:
        for a, b in free(z):
            if b - a > 0.2:
                with K.tinted([0.45 * t for t in tint]):
                    w.quad(K, "md", PAN, a, b, z, z + 0.03, 0.01)
        z += pz
    if pu:
        for k in range(int(u0 / pu) + 1, int(u1 / pu) + 1):
            uj = k * pu
            if u0 + 0.1 < uj < u1 - 0.1 and not any(a - 0.05 < uj < b + 0.05 and t > za for a, b, t in hs):
                with K.tinted([0.45 * t for t in tint]):
                    w.quad(K, "hi", PAN, uj - 0.012, uj + 0.012, za, zb, 0.013)


def bars(K, w, us, zs, u0, u1, z0, z1, o0, o1, tint=SILVER, mat=PAN, b=0.06):
    """Glazing bars: vertical at us, horizontal at zs (1 cm shallower)."""
    with K.tinted(tint):
        for u in us:
            w.box(K, "md", mat, u - b / 2, u + b / 2, z0, z1, o0, o1)
        for z in zs:
            w.box(K, "md", mat, u0, u1, z - b / 2, z + b / 2, o0, o1 - 0.01)


def louvres(K, w, u0, u1):
    """Light grey horizontal blades in 1.75 m bays with slim posts, dark behind [seen sv hallE_long_N, N_face]."""
    with K.tinted((0.46, 0.49, 0.50)):
        w.quad(K, "lo_only", PAN, u0, u1, LV0, LV1)
    w.quad(K, "md", BLK, u0, u1, LV0, LV1)
    with K.tinted(BLADE):
        for i in range(18):
            z = LV0 + 0.08 + i * 0.168
            w.box(K, "md", PAN, u0, u1, z, z + 0.075, 0, 0.07)
    n = max(1, round((u1 - u0) / 1.75))
    bars(K, w, [u0 + 0.05 + i * (u1 - u0 - 0.1) / n for i in range(n + 1)], (), u0, u1, LV0, LV1, 0, 0.11, b=0.09)


NE = {0: (10.86, 12.36), 1: (0.0, 2.9)}      # black glazed corner, u on the hall's E and N wall [fitted sv hallE_long_N]
RED_E = (0.15, 7.76)                         # red base on the hall's E wall
E_DOORS = [(1.1, 5.0, 4.1), (6.4, 7.4, 2.2)]    # big door, man door in the red base
BUMP_DOOR = (1.55, 4.0, 2.4)                 # wide red door in the strip's E wall [seen sv office_E_door_b, hallE_long_N]
N_DOOR = (44.8, 49.8, 2.9)                   # wide red door near the NW corner [seen sv N_face; position approximate]


def hall_wall(K, w, u0, u1, z0, top):
    """Green base, louvre band, tall green cap; the hall's E wall has the red base [seen sv Aug 2026: E, N, W]."""
    tall = top == TH
    side = 0 if tall and w.n[0] > 0.9 else 1 if tall and w.n[1] > 0.9 else None
    ga, gb = NE.get(side, (u1, u1)) if z0 == 0 else (u1, u1)
    a, b = (u0, ga) if side != 1 else (gb, u1)
    pan = dict(pz=0.95, pu=1.75)
    if side == 0:
        clad(K, w, a, RED_E[0], 0, LV0, GREEN_H, z0)
        clad(K, w, *RED_E, 0, LV0, RED, z0, E_DOORS)
        clad(K, w, RED_E[1], b, 0, LV0, GREEN_H, z0, **pan)
    else:
        holes = [N_DOOR] if side == 1 else [BUMP_DOOR] if w.n[0] > 0.9 else []
        clad(K, w, a, b, 0, LV0, GREEN_H, z0, holes, **pan)
    if z0 < LV0:
        louvres(K, w, a, b)
    clad(K, w, u0, u1, LV1, top, GREEN_H, z0, **pan)
    if gb > ga:
        w.quad(K, "lo", GLASS, ga, gb, 0, LV1)
        us = (ga + 0.05,) if side == 0 else (1.5, gb - 0.05)
        bars(K, w, us, [0.08] + [0.95 * i for i in range(1, 9)], ga, gb, 0, LV1, 0, 0.08, (1, 1, 1), BLK, 0.09)
        c0, c1 = (gb - 0.22, gb + 0.1) if side == 0 else (0.0, 0.22)      # corner post
        w.box(K, "md", BLK, c0, c1, 0, LV1, 0, 0.1)


def old_wall(K, w, u0, u1, z0, S=False, holes=()):
    """Old plant: concrete base, green band, light panels, green top band [seen sv SE_stairs, SW_W Jul 2026: S hall;
    sv W_face Aug 2026: W wall]; the notch W of the link copies them [inferred]. S hall base: see build()."""
    if not S:
        clad(K, w, u0, u1, 0, 4.25, TAN, z0, mat=CONC)
    clad(K, w, u0, u1, 4.25, STAIR_Z, GREEN_D, z0)
    clad(K, w, u0, u1, STAIR_Z, 5.3, GREEN_D, z0, holes)
    clad(K, w, u0, u1, 5.3, 7.95, LIGHT, z0, holes, pz=0.66, pu=1.45)
    clad(K, w, u0, u1, 7.95, TL, GREEN_D, z0, pz=0.8, pu=1.45)


# Office strip from its N end: (panes, pier after them, all panes mint) [seen sv office_E_door_b, office_E_door Aug 2026]
PANE = 1.015
BAYS = [(2, RED, True), (3, PGREY, True), (3, BLUE, False), (4, PGREY, False), (2, RED, False), (3, PGREY, False),
        (3, BLUE, False), (4, None, False)]


def office_wall(K, w):
    """Two window bands in green panels: silver frames, mint upper panes, dark glass, red, blue and grey piers
    between; the ground band stops at the entrance portal."""
    p1 = PORTAL[2][1] - PORTAL[1][1]
    n1 = w.L - 0.9
    rows = ((0.15, 3.8, p1), (5.7, 8.0, 0.8))
    for u0, za, zb in ((p1, 0, 0.15), (0, 3.8, 5.7), (0, 8.0, TL)):
        clad(K, w, u0, w.L, za, zb, GREEN_H, pz=0.95, pu=1.75)
    clad(K, w, 0, 0.8, 5.7, 8.0, GREEN_H)
    for z0, z1, start in rows:
        clad(K, w, n1, w.L, z0, z1, GREEN_H)
        with K.tinted(SILVER):
            w.box(K, "lo", PAN, start, n1, z0 - 0.06, z0, -0.12, 0.05)       # sill
            w.box(K, "lo", PAN, start, n1, z1, z1 + 0.05, -0.12, 0.03)       # head
        zm, u = z0 + 0.58 * (z1 - z0), n1
        for n, pier, mint in BAYS:
            a, b = max(u - n * PANE, start), u
            if b - a < 0.3:
                break
            if not mint:
                w.quad(K, "lo", GLASS, a, b, z0, zm, -0.12)
            with K.tinted(MINT):
                w.quad(K, "lo", PAN, a, b, z0 if mint else zm, z1, -0.12)
            k = round((b - a) / PANE)
            bars(K, w, [a + 0.03] + [a + i * (b - a) / k for i in range(1, k)] + [b - 0.03], (z0 + 0.03, zm, z1 - 0.03),
                 a, b, z0, z1, -0.12, -0.03)
            u = a
            if pier and u > start:
                width = 0.8 if pier == PGREY else 0.6
                with K.tinted(pier):
                    w.box(K, "lo", PAN, max(u - width, start), u, z0, z1, -0.12, 0.03)
                u -= width


def portal(K):
    """Black entrance box in front of the strip: glazed front set back 0.4 m with the door pair at its S end, a mint
    row above, glass canopy on dark brackets, white sign post [seen sv office_E_door, hallE_bump_redroll Aug 2026]."""
    S, w, N = ak.walls(mk.ring(PORTAL))[:3]
    a, b, top = 1.1, 8.1, 4.1
    with K.tinted(NEAR_BLACK):
        S.quad(K, "lo", PAN, 0, S.L, 0, TP)
        N.quad(K, "lo", PAN, 0, N.L, 0, TP)
        for q in ((0, a, 0, TP), (b, w.L, 0, TP), (a, b, top, TP)):
            w.quad(K, "lo", PAN, *q)
        for u, sgn in ((a, 1), (b, -1)):
            K.face("lo", PAN, [w.p(u, 0, 0), w.p(u, -0.4, 0), w.p(u, -0.4, top), w.p(u, 0, top)], (0, sgn, 0))
        K.face("lo", PAN, [w.p(a, 0, top), w.p(b, 0, top), w.p(b, -0.4, top), w.p(a, -0.4, top)], (0, 0, -1))
    ak.parapet(K, mk.ring(PORTAL), TP - 0.3, 0.3, BLK, BLK, ROOF, t=0.2)
    i = ak.walls([(x - 0.4 * (x > 15), y) for x, y in PORTAL])[1]
    d0, d1 = 1.4, 3.6
    light = (PAN, (0.70, 0.73, 0.75))
    ak.entrance(K, i, d0, d1, doors=2, leaf=0.95, head=2.2, top=2.6, recess=0.06, glass=GLASS, frame=light, wall=light,
                stone=(CONC, (0.8, 0.8, 0.8)))
    with K.tinted(PGREY):
        i.quad(K, "lo", PAN, a, d0, 0, 2.6)
        i.quad(K, "lo", PAN, a, b, 2.6, 3.1)
    i.quad(K, "lo", GLASS, d1, b, 0, 2.6)
    with K.tinted(MINT):
        i.quad(K, "lo", PAN, a, b, 3.1, top)
    bars(K, i, [d1 + 0.04 + k * (b - d1 - 0.08) / 5 for k in range(6)], (0.06, 0.95, 2.2), d1, b, 0, 2.6, 0, 0.07)
    bars(K, i, [a + 0.04 + k * (b - a - 0.08) / 6 for k in range(7)], (3.13, top - 0.03), a, b, 3.1, top, 0, 0.07)
    with K.tinted((0.50, 0.58, 0.57)):
        w.box(K, "md", PAN, 0.7, 7.5, 3.06, 3.10, 0.0, 2.1)            # glass plate, drawn opaque
    for k in range(6):
        u = 1.0 + k * 1.24
        ak.rod(K, "hi", BLK, w.p(u, -0.35, 2.82), w.p(u, 2.0, 2.98), 0.06)
        if k % 2:
            ak.rod(K, "hi", BLK, w.p(u, 0, 4.3), w.p(u, 1.5, 3.1), 0.02)
    with K.tinted(STEEL):
        ak.rod(K, "hi", PAN, w.p(0.7, 1.5, 2.86), w.p(7.5, 1.5, 2.86), 0.06)
    ak.prism(K, mk.rect(19.4, -14.0, 0.35, 0.95), 0, 1.95, PAN, PAN, tag="hi")


def low_wall(i):
    return ak.walls(mk.ring(LOW))[i]


def office_E():
    return low_wall(3)


def hall_E():
    return ak.walls(mk.ring(HALL))[0]


def cam(w, u, du, out, lens=24.0, z=1.7):
    return ((w.p(u + du, out, z), w.p(u, 0, 1.6), lens), (1024, 640))


SV = (1280, 577)
CAMERAS = {
    "ref1_kv_e": (((34.1, -27.7, 1.6), (18.5, -40.2, 4.8), 26.0), (768, 432)),   # E face of the S hall, fitted on its corner
    "ent_E_office": cam(ak.walls(mk.ring(PORTAL))[1], 3.0, 3.0, 10.0),
    "ent_E_hall": cam(hall_E(), 4.0, 6.0, 15.0, 22.0),
}
VIEWS = {
    # Street View panos: heading and position fitted on building corners (the OSM footprint lies about 4 m W of the
    # LiDAR and aerial position, so pano positions are moved W by that much). 1280x577 screenshots.
    "sv_office_E_door": ak.sv_cam(27.1, -20.3, 2.5, 334.2, 0, 45, SV),
    "sv_office_E_door_b": ak.sv_cam(44.6, 5.0, 2.5, 264.5, 0, 45, SV),
    "sv_hallE_long_N": ak.sv_cam(28.4, 47.3, 2.5, 216.2, 0, 60, SV),
    "sv_SE_stairs_red": ak.sv_cam(19.8, -49.0, 2.5, 0, 0, 60, SV),
    "sv_N_face": ak.sv_cam(-3.9, 46.0, 2.5, 270, 0, 80, SV),
    "sv_W_face": ak.sv_cam(-44.6, 9.7, 2.2, 80, 5, 80, (1280, 720)),
}


STAIR_Z = 4.9                    # top landing and door sill


def steel_stair(K, w, at, sgn, k=1.0):
    """Galvanised switchback stair on wall w: top landing at u = `at`, flights running off to `sgn`, length scale k
    [seen sv SE_stairs, SW_W Jul 2026; sv W_face Aug 2026]."""
    mid = 3.0

    def P(s, o, z):
        return w.p(at + sgn * k * s, o, z)

    def box(tag, s0, s1, *a, **kw):
        w.box(K, tag, PAN, *sorted((at + sgn * k * s0, at + sgn * k * s1)), *a, back=True, **kw)

    def rail(s0, z0, s1, z1, o0, o1):
        L = max(abs(s1 - s0) * k, abs(o1 - o0))
        n = max(2, round(L / 0.3))
        for h, r in ((1.07, 0.03), (0.12, 0.02)):
            ak.rod(K, "hi", PAN, P(s0, o0, z0 + h), P(s1, o1, z1 + h), r)
        for i in range(n + 1):
            t = i / n
            s, o, z = s0 + t * (s1 - s0), o0 + t * (o1 - o0), z0 + t * (z1 - z0)
            ak.rod(K, "hi", PAN, P(s, o, z), P(s, o, z + 1.07), 0.012)
    with K.tinted(STEEL):
        box("md", 0, 2.1, STAIR_Z - 0.15, STAIR_Z, 0.02, 2.45)          # top landing
        box("md", 6.0, 7.0, mid - 0.15, mid, 0.1, 2.45)                 # mid landing
        for s0, z0, s1, z1, o in ((2.1, STAIR_Z, 6.0, mid, 0.15), (1.7, 0.0, 6.0, mid, 1.35)):
            n = round(abs(z1 - z0) / 0.18)
            for i in range(n):
                t = (i + 0.5) / n
                s, z = s0 + t * (s1 - s0), z0 + t * (z1 - z0)
                box("hi", s - 0.15, s + 0.15, z - 0.03, z, o, o + 1.1)
            for oo in (o, o + 1.1):
                ak.rod(K, "md", PAN, P(s0, oo, z0 - 0.02), P(s1, oo, z1 - 0.02), 0.07)      # stringer
                rail(s0, z0, s1, z1, oo, oo)
        rail(0.05, STAIR_Z, 2.1, STAIR_Z, 2.42, 2.42)
        rail(0.05, STAIR_Z, 0.05, STAIR_Z, 0.1, 2.42)
        rail(6.95, mid, 6.95, mid, 0.1, 2.42)
        for s in (0.1, 2.05):
            ak.rod(K, "md", PAN, P(s, 2.36, 0), P(s, 2.36, STAIR_Z - 0.1), 0.07)
        for s in (6.05, 6.9):
            ak.rod(K, "md", PAN, P(s, 2.36, 0), P(s, 2.36, mid - 0.1), 0.05)


S_AT, W_AT = 31.6, 20.84                # stair ends: u on the S wall of LOW (x + 15.68) and its W wall (21.74 - y)
S_UP, W_UP = (29.5, 30.5, 7.1), (21.7, 22.7, 7.1)       # upper steel doors
S_RED = (28.9, 29.9, 2.4)               # red ground door, u on the S base wall


def doors(K):
    """Flush steel doors [seen sv, dates above]; no OSM entrance node near HP."""
    red, dark = (PAN, (0.55, 0.05, 0.08)), (PAN, NEAR_BLACK)
    stone = (CONC, (0.8, 0.8, 0.8))
    N = ak.walls(mk.ring(HALL))[1]
    base = ak.walls(mk.offset_ring(mk.ring(SR), -SET))[0]
    for w, (a, b, t) in ((hall_E(), E_DOORS[0]), (hall_E(), E_DOORS[1]), (low_wall(5), BUMP_DOOR), (N, N_DOOR),
                         (base, S_RED)):
        ak.entrance(K, w, a, b, doors=1, leaf=b - a - 0.3, head=t - 0.1, top=t, recess=0.1, glass=red, frame=red,
                    wall=red, stone=stone)
    for w, (a, b, t) in ((low_wall(0), S_UP), (low_wall(7), W_UP)):
        ak.entrance(K, w, a, b, z=STAIR_Z, doors=1, leaf=0.8, head=t - 0.1, top=t, recess=0.1, glass=dark,
                    frame=(BLK, (1, 1, 1)), wall=(PAN, LIGHT), stone=(PAN, STEEL))
    steel_stair(K, low_wall(0), S_AT, -1, 0.86)
    steel_stair(K, low_wall(7), W_AT, 1)


def stack(K):
    """Wide steel stack: ringed drum r 4.1, collar, cone and narrow top [seen sv N_face, hallE_long_N, W_face
    Aug 2026; r and top lidar]."""
    ring = lambda r: ak.circle(STACK, r, 20)
    with K.tinted(STEEL):
        ak.loft_stack(K, "lo", PAN, [(ring(4.1), 0), (ring(4.1), 19.0), (ring(3.4), 19.1), (ring(3.4), 20.4),
                                     (ring(2.2), 22.7), (ring(2.2), 24.45)], cap=False)
        for r, z in ((4.1, 4.6), (4.1, 9.4), (4.1, 14.2), (4.1, 18.8), (3.4, 20.3)):
            ak.loft_stack(K, "md", PAN, [(ring(r), z - 0.12), (ring(r + 0.18), z), (ring(r), z + 0.12)], cap=False)
    K.poly("lo", BLK, ring(2.2), 24.45)


def build():
    K = ak.Kit()
    low, hall = mk.ring(LOW), mk.ring(HALL)
    for w in ak.walls(hall):
        for u0, u1, z0 in spans(w, [(low, TL)], TH):
            hall_wall(K, w, u0, u1, z0, TH)
    for i, w in enumerate(ak.walls(low)):
        if i == 3:
            office_wall(K, w)
        elif i in (4, 5):                                  # strip S of the hall
            hall_wall(K, w, 0, w.L, 0.0, TL)
        elif i == 7:
            hall_wall(K, w, 0, 5.9, 0.0, TL)
            old_wall(K, w, 5.9, w.L, 0.0, holes=[W_UP])
        elif i != 6:                                       # 6 lies against the hall
            old_wall(K, w, 0, w.L, 0.0, S=i in (0, 1, 2, 10, 11), holes=[S_UP] if i == 0 else ())
    base = mk.offset_ring(mk.ring(SR), -SET)
    for i, w in enumerate(ak.walls(base)):
        clad(K, w, 0, w.L, 0, 4.25, TAN, holes=[S_RED] if i == 0 else (), mat=CONC)
    with K.tinted(TAN):
        K.poly("lo", CONC, mk.ring(SR), 4.25, up=False)
    with K.tinted(BROWN):
        for x, y in ((15.5, -36.5), (-15.2, -36.5), (15.5, -15.2)):
            ak.prism(K, mk.rect(x, y, 0.45, 0.45), 0, 4.25, PAN, tag="md")
    portal(K)
    doors(K)
    for ring, z, h in ((hall, ZH, PH), (low, ZL, PL)):     # green coping round a white roof [aerial Sep 2026]
        with K.tinted(GREEN_H):
            ak.parapet(K, ring, z - 0.3, h + 0.3, PAN, PAN, PAN)
        K.poly("lo", ROOF, mk.offset_ring(ring, -0.3), z)
    for cx, cy, w_, d, z, top in UNITS:
        ak.prism(K, mk.rect(cx, cy, w_, d), z, top, MECH, MECH, tag="hi")
    for x, y, r, top in VENTS:
        with K.tinted(STEEL):
            ak.loft(K, "md", PAN, ak.circle((x, y), r, 10), ZL, ak.circle((x, y), r, 10), top)
        K.poly("md", BLK, ak.circle((x, y), r, 10), top)
    stack(K)
    return K


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS, name="Heating Plant",
                  storeys=2, notes="Heights [lidar]; OSM has no entrance nodes near HP; facades fitted to Street View Jul-Aug 2026")


if __name__ == "__main__":
    main()
