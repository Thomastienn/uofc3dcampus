"""TI exterior with real depth and library PBR materials (models/_tools/REMODEL.md):
Taylor Institute for Teaching and Learning (Diamond Schmitt / Gibbs Gage, 2016). Spec: refpack/REFS.md.
Entrances (REFS.md): A = OSM main double (NE spine end), B = OSM main hinged (SW spine end), both [seen sv 2026].

Massing: a glazed spine (storefront entrances at both ends) under a glass box that cantilevers past
both ends, between a NW block and a SE block. The SE block has a raised middle that stops 5 m short
of the box. The blocks are clad in vertical strips of ~1.55 m between proud dark joint bars, each
strip laid in 0.4 m courses: charcoal, some brown, a few pale. FACES lists windows and pale courses
strip by strip, read off rectified photos of 2016-2026; the brown and mid-grey courses are random.
ROLLS lists the light and dark weathered membrane rolls of each roof, read off the Sep 2026 aerial.
The spine axis runs ~31 deg north of east; (u, n) below are metres along / across it.

Run inside Blender (headless is fine):
    import runpy; meta = runpy.run_path("/abs/models/TI/build.py")["main"]()
Env overrides (self-tests): MK_CODE, MK_OUT (output dir), MK_OUTLINES (outlines.json path).
Outputs in OUT: TI.blend, TI.glb (hi), TI_md.glb, TI_lo.glb, meta.json, renders/.
"""

import itertools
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
REFS = 3                         # committable reference photos in refs/

PANEL, GLASS, BOX_GLASS = "cf_trim_white", "cf_glass_dark", "cf_glass_skylight"      # PANEL: cladding, fins, copings, all by tint
FRAME, SILVER, WOOD, ROOF = "cf_mullion_bronze", "cf_mullion_silver", "cf_cedar", "cf_roof_white"
LO_MERGE = {ROOF: PANEL, FRAME: PANEL, SILVER: PANEL, WOOD: PANEL}   # lo: 3 materials

# -------------------------------------------------------------------- BUILD ----
# z = 0: ground-floor level = LiDAR datum + 0.4 m (1113.01 asl, the NE ground). Roofs [lidar] = DSM
# roof peak - 0.4, plus a 0.4 m parapet; ZB measured on the fitted ref1/ref2 cameras (REFS.md).
ZB = 5.2                         # glass box soffit
ZR, ZT = 14.3, 14.6              # glass box roof, coping
USOF, ZLOW = -25.4, 2.5          # SW timber soffit: starts at u = USOF, sweeps down to ZLOW at the SE block [sv_SWdoor 2026]
PAR = 0.4                        # block parapet height above the roof
BOX = (-27.9, 40.7, 7.6, 17.6)   # glass box u0, u1, n0, n1 [plan F02, lidar]
USW, UNE = -19.1, 27.8           # spine storefront lines [plan F01]
A = math.radians(31.0)
# tints on cf_trim_white
COAL, MID, BROWN = (0.4, 0.395, 0.385), (0.46, 0.455, 0.445), (0.455, 0.425, 0.39)
PALE, INFILL, BAR = (0.74, 0.735, 0.68), (0.6, 0.595, 0.57), (0.25, 0.235, 0.215)
FIN, COPING, RUST = (0.37, 0.34, 0.3), (0.8, 0.8, 0.77), (0.62, 0.32, 0.22)
CHEEK = (0.52, 0.37, 0.2)        # broad side of the timber cheeks at entrance A: orange-brown, not the rust of their front [sv_NW 2026]
PAD = (0.36, 0.36, 0.36)           # dark walkway strips on the roofs, on top of the roof tint
COURSE = 0.4
LOW, UP = (0.65, 4.6), (6.15, 9.6)   # window sill, head: lower (transom at 3.2) and upper storey
LOW_TOP = 6.05                   # a pale infill panel fills LOW head to here, and UP head to the coping
# (corner width at the start, at the end, strips left to right seen from outside). U / L = upper / lower window,
# a number = pale course with its foot at that z ("+" = double height). One line per face, with its photo.
FACES = {
    # NW block: NW face [sv_NW Jun 2026; strips 8, 9, 11 below z 5 are behind a tree], NE face [sv_NE May 2026],
    # SW end and wing [sv_W, sv_WN May 2026]
    "nw_nw": (0.55, 0.5, ["8 5.1", "U 4.7", "6.5 L", "U L", "8.5 L", "U 4.6 1.2", "10.5 L", "U 4.3", "U", "10+ 6.5", "U L",
                          "5.5", "8.1 L", "U 5.8", "U L", "7.7 3", "U 4.9 0.8", "10.5 L", "L", "U L", "U 5", "6.8 3 0.1"]),
    "nw_ne": (0, 0, ["4.1", "6.1 3.7", "5", "9.6 7.1 5 4.2", "7.1 2.5+", "U 4.6 3.2", "10.4+ 4.6", "U 5.6 3.6+ 1", "U 4 2.5",
                     "7.4 6.1", "9.9 7.4 2.1+", "U 2.5"]),
    "nw_sw": (0.3, 0.3, ["U", "6.5 4.6+", "U 3.1", "4.4 2.2+", "", "U", "U 4.6+ 2.8"]),
    "wing": (0.15, 0.15, ["8.4 4.3 2.6", "8.4 2.1+", "3.2+", "5.3 1.4", "7.1+ 5.3 2.1", "10.6+ 0.6"]),
    # SE block: NE face [ref1 2016, sv_NE May 2026; strips 1-3 lower part behind a tree], SW face [sv_SW Jun 2026;
    # strips 6-10 are behind a tree there, from ref2 2017], loading bay and pier [sv_SW], SE faces [sv_SE May, sv_SEmid Jun 2026]
    "se_ne": (0, 0, ["", "U", "U", "5.2 3.2", "L", "9.3 L", "8+ L", "U 3.6 1.4", "L", "U L", "5.3 2.1", "7.5 L", "U 3+",
                     "U 4.8 1.8", "L", "U L", "6.7 L", "10.9 7.5 4.4 3.2"]),
    "se_sw": (0, 0.5, ["9.8 7.3 0.9", "5.4+", "4.4 2.8", "8.2 7.4 5.2 4.4", "6.3 1.3", "4 1.7", "U L", "9.6 3.2", "U L",
                       "8.8 4.5 0.9", "4.5 1.4", "6.8 4"]),
    "bay": (0.35, 0.35, ["9.8 4.4", "8.2", "6.2+"]),
    "pier": (0, 0.6, ["5.1 3.4", "4.8 2.4+"]),
    "se_se": (0.5, 0.2, ["", "4.6", "7.4+", ""]),
    "mid_se": (0.2, 0.2, ["", "10.4", "8.2 5.4", "12.2", "7", "9.4+", "5.8", "11.4 8", "", "10.2 5", "7.4", "12", "U"]),
    "ne_se": (0, 0, ["", "4.7+ 3.6", "4.9", "", "", "", "L", "2.5+", ""]),
}
# Weathered membrane rolls along u, read off the rectified City aerial of Sep 2026: first (north) edge n, roll width, u0, u1, then one
# entry per roll: tone up to that u, ... to the end. D / M / L = dark / mid / light grey, "." = the plain pale roof.
TONES = {"D": 0.75, "M": 0.88, "L": 0.95, ".": 1.0}     # set on the render: 143, 165, 178, 191 in the aerial
ROLLS = {
    "box": (17.2, 0.92, -27.5, 40.3, "L -18 . / M -10 L / M -24 L -14 M -8 L 38 . / M -6 . 16 L / M -12 L -6 M 10 L 16 . 24 L"
            " / M -6 . -2 M 10 L 26 . 34 L / M -6 . -2 M 10 L 30 . 36 L / M -8 . -2 M 28 . 36 L / M 4 D 18 M 26 L / M 26 L"),
    "nw": (35.8, 1.15, -10.8, 23.5, ". 7 L / L / L 15 M / L -2 . / . / . / . / L 16 . / L / . -1 L / . / . -1 L"),
    "mid": (2.0, 0.877, -3.0, 16.1, "D -1 L 6 M 13 . / M 6 D 12 M / M 6 D 13 L / D / D 7 M / M 2 D 11 M / D 13 L / D / M 0 D / D / D 7 L"
            " / L 6 D / M 8 L / M 6 D / L / L / L 6 D 13 L / M / D 13 L / L / L / L / M 11 L / M 11 L / M / M 5 L"),
    "ne": (7.1, 0.874, 16.8, 29.9, ". / . / . / . / . / L 22 . / L / L / . / L / M / M / M / M / M / L / . / . / L / M / M / M / L / M / M"
           " / M / L / . / . / . / ."),     # u < 19 is in shadow there [inferred]
    "sw": (7.1, 0.932, -10.6, -3.8, ". / . / . / . / . / . / . / L / . / L / . / . / L / . / L / L / . / L / M"),
}


def xy(u, n):
    return (u * math.cos(A) - n * math.sin(A), u * math.sin(A) + n * math.cos(A))


def ring_un(pts):
    return mk.ring([xy(*p) for p in pts])


def rect(u0, u1, n0, n1):
    return ring_un([(u0, n0), (u1, n0), (u1, n1), (u0, n1)])


def walls_un(pts):
    return ak.walls(ring_un(pts))


def facing(w):
    nu = w.n[0] * math.cos(A) + w.n[1] * math.sin(A)
    nn = -w.n[0] * math.sin(A) + w.n[1] * math.cos(A)
    return ("+u" if nu > 0 else "-u") if abs(nu) > abs(nn) else ("+n" if nn > 0 else "-n")


def at(w, u, n):
    """Wall-local u of the model point (u, n) projected on wall w."""
    x, y = xy(u, n)
    return (x - w.a[0]) * w.t[0] + (y - w.a[1]) * w.t[1]


def cut(K, w, tag, a, b, za, zb, holes, o=0.0):
    """Flat panel patch a..b x za..zb, minus the door holes (u0, u1, z0, z1)."""
    for h in holes:
        if h[0] < b and h[1] > a and h[2] < zb and h[3] > za:
            rest = [x for x in holes if x is not h]
            cut(K, w, tag, a, b, za, h[2], rest, o) if h[2] > za else None
            cut(K, w, tag, a, b, h[3], zb, rest, o) if h[3] < zb else None
            z = (max(za, h[2]), min(zb, h[3]))
            cut(K, w, tag, a, h[0], *z, rest, o) if h[0] > a else None
            cut(K, w, tag, h[1], b, *z, rest, o) if h[1] < b else None
            return
    w.quad(K, tag, PANEL, a, b, za, zb, o)


def window(K, w, a, b, za, zb, transom=None):
    d = 0.2
    w.quad(K, "lo_only", GLASS, a, b, za, zb)
    w.quad(K, "md", GLASS, a, b, za, zb, -d)
    P, t = w.p, (*w.t, 0)
    with K.tinted(BAR):
        for u, f in ((a, t), (b, tuple(-c for c in t))):
            K.face("md", PANEL, [P(u, 0, za), P(u, -d, za), P(u, -d, zb), P(u, 0, zb)], f)
        K.face("md", PANEL, [P(a, 0, zb), P(b, 0, zb), P(b, -d, zb), P(a, -d, zb)], (0, 0, -1))
        if transom:
            w.box(K, "hi", PANEL, a, b, transom - 0.03, transom + 0.03, -d, -d + 0.06)
    with K.tinted(INFILL):
        K.face("md", PANEL, [P(a, 0, za), P(b, 0, za), P(b, -d, za), P(a, -d, za)], (0, 0, 1))


def clad(K, w, name, top, z0=0.0, holes=()):
    """Panel wall z0..top from FACES[name]: coloured courses (all tiers), windows, proud joint bars (md), lap lines (hi)."""
    c0, c1, strips = FACES[name]
    rng = random.Random(name)
    s = (w.L - c0 - c1) / len(strips)
    edges = [0.0, *(c0 + i * s for i in range(len(strips) + 1)), w.L]
    cols = [(a, b, spec) for a, b, spec in zip(edges, edges[1:], ["", *strips, ""]) if b - a > 0.05]
    for a, b, spec in cols:
        fixed = []                                      # (z0, z1, tint, or None for a window)
        for it in spec.split():
            if it == "U":
                fixed += [(*UP, None), (UP[1], top - 0.1, INFILL)]
            elif it == "L":
                fixed += [(*LOW, None), (LOW[1], LOW_TOP, INFILL)]
            else:
                z = float(it.rstrip("+"))
                fixed.append((z, min(z + (0.75 if "+" in it else 0.38), top - 0.1), PALE))
        z = z0
        for za, zb, tint in [*sorted(fixed, key=lambda f: f[0]), (top, top, None)]:
            while z < za - 0.01:                        # courses in random runs up to the next fixed item
                shade, n = rng.choice(((COAL, 5), (COAL, 4), (COAL, 7), (COAL, 3), (MID, 2), (BROWN, 1), (BROWN, 2), (BROWN, 3)))
                e = z + n * COURSE
                e = za if e > za - 0.3 else e
                with K.tinted(shade):
                    cut(K, w, "lo", a, b, z, e, holes)
                with K.tinted(BAR):
                    for i in range(1, round((e - z) / COURSE)):
                        zl = z + i * (e - z) / round((e - z) / COURSE)
                        cut(K, w, "hi", a, b, zl - 0.012, zl + 0.012, holes, 0.012)
                z = e
            if zb > za:
                if tint is None:
                    window(K, w, a, b, za, zb, 3.2 if za == LOW[0] else None)
                else:
                    with K.tinted(tint):
                        w.quad(K, "lo", PANEL, a, b, za, zb)
                z = zb
    with K.tinted(BAR):
        for u in edges[1:-1]:
            if 0.1 < u < w.L - 0.1:
                h = [h[3] for h in holes if h[0] < u < h[1]]
                w.box(K, "md", PANEL, u - 0.06, u + 0.06, max([z0, *h]), top - 0.12, 0, 0.13)


def door(K, w, un, nn, z=0.0, steps=None, doors=1):
    """Plain grey flush door (opaque panel leaves, no glazing) at model (u, n); returns its clad hole."""
    c = at(w, un, nn)
    a, b = c - 0.1 - 0.45 * doors, c + 0.1 + 0.45 * doors
    grey = (PANEL, MID)
    ak.entrance(K, w, a, b, z=z, doors=doors, leaf=0.9, head=z + 2.2, top=z + 2.2, recess=0.15, glass=grey,
                frame=grey, steps=steps and steps | dict(u=(a - 0.3, b + 0.3)))
    return (a, b, z, z + 2.2)


def storefront(K, w, z1, u0=0.0, u1=None):
    ak.curtain(K, w, 0, z1, GLASS, FRAME, u0=u0, u1=u1, mullion=1.5, transoms=[2.6] if z1 > 3 else [])


def soffit_z(u):
    t = min(1.0, max(0.0, (u - USOF) / (-11.0 - USOF)))
    return ZLOW + (ZB - ZLOW) * (1 - t) ** 2


def pad(K, z, u0, u1, n0, n1):
    """Dark walkway strip lying on a roof at z, over its rolls."""
    with K.tinted(PAD):
        K.poly("md", ROOF, rect(u0, u1, n0, n1), z + 0.06)


def rolls(K, name, z):
    """Weathered rolls of ROLLS[name] on a roof at z; lo gets one patch in their mean tone."""
    n, width, u0, u1, spec = ROLLS[name]
    area = total = 0.0
    top = n
    with K.tinted(COPING):                              # the roof inside parapet() has this tint too
        for i, row in enumerate(r.split() for r in spec.split(" / ")):
            foot, seam = n - width, 0.95 if i % 2 else 1.0     # every other roll a touch darker: the rolls read one by one
            a = u0
            for tone, end in itertools.zip_longest(row[::2], row[1::2]):
                b = u1 if end is None else float(end)
                area, total = area + (b - a) * (n - foot), total + (b - a) * (n - foot) * TONES[tone]
                if tone != ".":
                    with K.tinted((TONES[tone] * seam,) * 3):
                        K.poly("md", ROOF, rect(a, b, foot, n), z + 0.03)
                a = b
            n = foot
        with K.tinted((total / area,) * 3):
            K.poly("lo_only", ROOF, rect(u0, u1, n, top), z + 0.03)


def parapet(K, ring, z):
    with K.tinted(COPING):
        ak.parapet(K, ring, z, PAR, PANEL, PANEL, ROOF)


def blocks(K):
    # NW block [plan F02]: main block + SW wing behind deep fins, roof 11.1 [lidar]
    hnw = 11.1
    nw = [(24.0, 17.65), (23.9, 36.2), (-11.2, 36.3), (-11.2, 24.85), (-20.8, 24.9), (-20.8, 17.65)]
    w_ne, w_nw, w_sw, w_wing, w_fins, w_in = walls_un(nw)
    # narrow grey single door in the 4th strip of the NE face [seen sv_NE 2026-05]
    clad(K, w_ne, "nw_ne", hnw + PAR, holes=[door(K, w_ne, 24.0, 22.9)])
    clad(K, w_nw, "nw_nw", hnw + PAR)
    clad(K, w_sw, "nw_sw", hnw + PAR)
    clad(K, w_wing, "wing", hnw + PAR)
    ak.curtain(K, w_fins, 0, hnw, GLASS, FRAME, mullion=1.04, transoms=[ZB], bar=(0.06, 0.05))
    with K.tinted(COAL):
        w_fins.quad(K, "lo", PANEL, 0, w_fins.L, hnw, hnw + PAR)
        w_in.quad(K, "lo", PANEL, at(w_in, -20.8, 17.65), at(w_in, USW + 0.05, 17.65), 0, ZB)   # SW sliver beside the spine
    with K.tinted(FIN):                                 # 7 deep fins that rise past the coping [seen sv_W 2026-05, ref2]
        for i in range(7):
            u = 0.55 + i * 1.04
            w_fins.box(K, "lo", PANEL, u - 0.05, u + 0.05, 0, hnw + 0.9, 0.05, 0.6, back=True)
    parapet(K, ring_un(nw), hnw)
    rolls(K, "nw", hnw)
    pad(K, hnw, 15.6, 22.4, 18.0, 23.4)
    with K.tinted(COPING):
        ak.prism(K, rect(17.4, 20.7, 17.9, 21.5), hnw, 12.9, PANEL, ROOF)     # stair/lift penthouse [aerial 2026, lidar]

    # SE block: SW strip (roof 10.3), raised middle (13.1, juts 0.9 m on the SE face, stops at n 2.4), the rest (11.1) [lidar, aerial 2026]
    hsw, hhi, hne = 10.3, 13.1, 11.1
    sw = [(-11.0, -20.3), (-3.3, -20.3), (-3.3, 7.55), (-11.1, 7.55), (-11.0, -11.2), (-9.3, -11.2), (-9.3, -16.6), (-11.0, -16.6)]
    mid = [(-3.4, -21.2), (16.5, -21.2), (16.5, 2.4), (-3.4, 2.4)]
    ne = [(16.4, -20.4), (30.3, -20.4), (30.3, 7.55), (-3.4, 7.55), (-3.4, 2.3), (16.4, 2.3)]
    w_se, _, _, w_sw, jamb1, w_bay, jamb2, w_pier = walls_un(sw)
    # grey panel leaf + 3 concrete steps [seen sv_SE 2026-05]
    clad(K, w_se, "se_se", hsw + PAR, holes=[door(K, w_se, -8.1, -20.3, 0.5, dict(ground=0.0, n=3, landing=1.2))])
    clad(K, w_sw, "se_sw", hsw + PAR)
    clad(K, w_pier, "pier", hsw + PAR)
    bay_top = 2.7                                       # flush grey roll door across the loading bay [seen sv_SW 2026-06]
    clad(K, w_bay, "bay", hsw + PAR, z0=bay_top)
    with K.tinted(MID):
        w_bay.quad(K, "lo", PANEL, 0, w_bay.L, 0, bay_top)
    with K.tinted(BAR):
        for z in (0.55, 1.1, 1.65, 2.2):
            w_bay.quad(K, "hi", PANEL, 0.2, w_bay.L - 0.2, z - 0.012, z + 0.012, 0.012)
        w_bay.box(K, "md", PANEL, 0, w_bay.L, bay_top - 0.06, bay_top + 0.06, 0, 0.1)
    FACES["jamb"] = (0, 0, ["8.2 6 3.4"])                # pale courses of the pier wrap its corner
    clad(K, jamb2, "jamb", hsw + PAR)
    with K.tinted(COAL):
        jamb1.quad(K, "lo", PANEL, 0, jamb1.L, 0, hsw + PAR)
    parapet(K, ring_un(sw), hsw)
    rolls(K, "sw", hsw)
    pad(K, hsw, -4.8, -4.0, -9.5, 4.9)

    w_se, w_ne, w_in, w_step, *_ = walls_un(ne)
    # flush grey double leaf with a low landing [seen sv_SEmid 2026-06]
    clad(K, w_se, "ne_se", hne + PAR, holes=[door(K, w_se, 19.1, -20.4, doors=2)])
    clad(K, w_ne, "se_ne", hne + PAR)
    with K.tinted(COAL):                                # recess under the NE cantilever
        w_in.quad(K, "lo", PANEL, at(w_in, 30.3, 7.55), at(w_in, UNE - 0.05, 7.55), 0, ZB)
        w_step.quad(K, "lo", PANEL, 0, w_step.L, hsw, hne + PAR)     # step up from the SW strip's roof
    parapet(K, ring_un(ne), hne)
    rolls(K, "ne", hne)
    pad(K, hne, 18.3, 19.3, -17.2, 4.9)
    pad(K, hne, -3.0, 18.3, 4.1, 4.9)                   # joins the two walkways [aerial 2026]

    head = 2.6                                          # ground storey of the raised middle: one low glass strip [seen sv_SEmid]
    w_se, *upper = walls_un(mid)
    clad(K, w_se, "mid_se", hhi + PAR, z0=head)
    ak.curtain(K, w_se, 0.3, head, GLASS, FRAME, mullion=1.5)
    with K.tinted(MID):
        w_se.box(K, "lo", PANEL, 0, w_se.L, 0, 0.3, 0, 0.05)
    for w in upper:                                     # above the low roofs: grey panels between pale joints [seen ref2]
        with K.tinted(COAL):
            w.quad(K, "lo", PANEL, 0, w.L, hsw, hhi + PAR)
            if facing(w) == "+u":                     # sides of the 0.9 m jut, down to the ground
                w.quad(K, "lo", PANEL, 0, at(w, 16.5, -20.3), 0, hsw)
            elif facing(w) == "-u":
                w.quad(K, "lo", PANEL, at(w, -3.4, -20.2), w.L, 0, hsw)
        with K.tinted(INFILL):
            for i in range(1, round(w.L / 1.55)):
                u = i * w.L / round(w.L / 1.55)
                w.box(K, "md", PANEL, u - 0.05, u + 0.05, hsw + PAR, hhi + PAR - 0.12, 0, 0.06)
    parapet(K, ring_un(mid), hhi)
    rolls(K, "mid", hhi)
    pad(K, hhi, 5.6, 6.5, -19.0, 1.2)


def spine(K):
    # ground storey: storefront entrances under both cantilevers [plan F01, ref1, ref2]
    zsw = soffit_z(USW)
    for w in walls_un([(USW, 8.5), (-11.05, 8.5), (-11.05, 7.6), (UNE, 7.6), (UNE, 17.6), (USW, 17.6)]):
        f = facing(w)
        if f == "-u" and w.L > 5:                       # entrance B: door pair under the soffit [seen sv 2026-07]
            c = at(w, USW, 13.9)
            storefront(K, w, zsw, 0, c - 1.4)
            storefront(K, w, zsw, c + 1.4)
            ak.entrance(K, w, c - 1.4, c + 1.4, doors=2, leaf=0.95, head=2.4, top=zsw, recess=0.3, glass=GLASS, frame=FRAME)
        elif f == "+u":                                 # entrance A: double leaf, sidelights, header [seen sv_NEdoor_z 2026-05]
            c = at(w, UNE, 12.8)
            a, b, zh = c - 1.8, c + 1.8, 3.0
            storefront(K, w, zh, 0, a)
            storefront(K, w, zh, b)
            ak.entrance(K, w, a, b, doors=2, leaf=0.95, head=2.4, top=zh, recess=1.0, glass=GLASS, frame=FRAME)
            screen(K, w, zh)
        elif f == "-n" and w.L < 12:                    # side glass below the swept soffit
            storefront(K, w, zsw)


def screen(K, w, zh):
    """Glazed screen above entrance A, leaning out up into the open box, between two rust-brown timber cheeks [seen
    sv_NE, sv_NEdoor_z May 2026; the cheek's broad side sv_NW Jun 2026]."""
    lean, zt = 1.0, ZR - 0.3
    P, o = w.p, lambda z: lean * z / ZB if z < ZB else lean
    n = (*w.n, 0)
    for za, zb in ((zh, ZB), (ZB, zt)):
        with K.tinted((0.6, 0.6, 0.6)):
            K.face("lo", BOX_GLASS, [P(0, o(za) - 0.3, za), P(w.L, o(za) - 0.3, za), P(w.L, o(zb) - 0.3, zb), P(0, o(zb) - 0.3, zb)], n)
        for i in range(1, 7):
            u = i * w.L / 7
            ak.rod(K, "md", FRAME, P(u, o(za) - 0.27, za), P(u, o(zb) - 0.27, zb), 0.08)
    w.box(K, "md", FRAME, 0, w.L, zh - 0.1, zh + 0.05, 0, o(zh) - 0.25)
    for u0, u1 in ((1.0, 1.45), (w.L - 1.45, w.L - 1.0)):
        for za, zb in ((0, ZB), (ZB, zt)):
            fa, fb = o(za), o(zb)
            with K.tinted(RUST):
                K.face("lo", PANEL, [P(u0, fa, za), P(u1, fa, za), P(u1, fb, zb), P(u0, fb, zb)], n)
            with K.tinted(CHEEK):
                for u, s in ((u0, -1), (u1, 1)):
                    K.face("lo", PANEL, [P(u, -3.8, za), P(u, fa, za), P(u, fb, zb), P(u, -3.8, zb)], (w.t[0] * s, w.t[1] * s, 0))


def glass_box(K):
    # curtain wall in rows of 3.2 / 2.1 / 0.7 / 3.1 m [ref1, ref2 fits; sv_SWdoor 2026], thin silver frame, light coping
    u0, u1, n0, n1 = BOX
    box = rect(u0, u1, n0, n1)
    for w in ak.walls(box):
        ak.curtain(K, w, ZB, ZT - 0.25, BOX_GLASS, SILVER, mullion=1.65, transoms=[8.4, 10.45, 11.15], bar=(0.06, 0.1))
        with K.tinted(COPING):
            w.quad(K, "lo", PANEL, 0, w.L, ZT - 0.25, ZT)
    with K.tinted(COPING):
        ak.parapet(K, box, ZR, ZT - ZR, PANEL, PANEL, ROOF, t=0.25)
    rolls(K, "box", ZR)
    pad(K, ZR, -8.0, 17.6, 14.1, 15.0)

    # NE cantilever: open below, so its inside shows: pale glass walls with white mullions, white ceiling [seen ref1, sv_NE 2026]
    tip = rect(UNE, u1 - 0.1, n0 + 0.1, n1 - 0.1)      # inset on all three sides, or the rims' ends lie in the glass
    s, e, n, _ = ak.walls(tip)
    for w in (s, e, n):
        with K.tinted((0.8, 0.88, 0.84)):              # daylight through the glass: a light panel, not a dark mirror
            w.quad(K, "lo", PANEL, 0, w.L, ZB, ZR - 0.2, facing=-1)
        with K.tinted(COPING):
            w.box(K, "lo", PANEL, 0, w.L, ZB - 0.02, ZB + 0.3, -0.45, -0.02, back=True)       # bottom rim
            for i in range(1, round(w.L / 1.65)):
                u = i * w.L / round(w.L / 1.65)
                w.box(K, "hi", PANEL, u - 0.06, u + 0.06, ZB + 0.3, ZR - 0.2, -0.25, -0.02, back=True)
    with K.tinted(COPING):
        K.poly("lo", PANEL, tip, ZR - 0.2, up=False)

    # SW cantilever: flat pale soffit at the tip, then timber sweeping down to the storefront, with timber sides [seen sv_SWdoor 2026]
    with K.tinted(COPING):
        K.poly("lo", PANEL, rect(u0, USOF, n0, n1), ZB, up=False)
    us = [USOF + (-11.0 - USOF) * i / 10 for i in range(11)]
    side_n = (-math.sin(A), math.cos(A), 0)
    for tag, mat, tint in (("md", WOOD, (1, 1, 1)), ("lo_only", PANEL, (0.6, 0.42, 0.26))):
        with K.tinted(tint):
            for a, b in zip(us, us[1:]):
                far = n1 if b < -19 else 8.5            # past the storefront only the strip beside it is outside
                K.face(tag, mat, [(*xy(a, n0), soffit_z(a)), (*xy(b, n0), soffit_z(b)), (*xy(b, far), soffit_z(b)),
                                  (*xy(a, far), soffit_z(a))], (0, 0, -1))
                for nn, sgn, end in ((n0, -1, -11.0), (n1, 1, -20.7)):
                    if a < end - 0.1:
                        K.face(tag, mat, [(*xy(a, nn), ZB), (*xy(b, nn), ZB), (*xy(b, nn), soffit_z(b)), (*xy(a, nn), soffit_z(a))],
                               tuple(c * sgn for c in side_n))


def build():
    K = ak.Kit()
    K.tint[ROOF] = (0.95, 0.94, 0.91)                  # weathered light grey [aerial 2026-09]
    K.tint[BOX_GLASS] = (0.9, 0.91, 0.85)                # pale green-grey [sv_SWdoor 2026, ref2]
    K.tint[WOOD] = (0.95, 0.75, 0.5)                    # honey-brown timber [sv_SWdoor_z2 2026]
    blocks(K)
    spine(K)
    glass_box(K)
    return K


# Cameras. Committable photos: mk.fit_camera on (u, n, z) -> px correspondences at the committed size
# (REF1's last one is a joint bar of the SE block's NE face; REF2's points are from the previous model).
def _fit(pts, size, guess):
    return mk.fit_camera([(*xy(u, n), z) for (u, n, z), _ in pts], [q for _, q in pts], size, guess)


REF1 = [((40.7, 7.6, 14.6), (434.9, 147.9)), ((40.7, 7.6, 5.2), (434.9, 284.2)), ((40.7, 17.6, 14.6), (496, 187.9)),
        ((40.7, 17.6, 5.2), (496, 299.8)), ((30.3, 7.6, 0), (319.8, 368.5)), ((30.3, 7.6, 11.5), (317, 220.9)),
        ((30.3, -3.32, 11.5), (198.8, 183.2))]
REF2 = [((-27.9, 17.6, 14.5), (113, 54)), ((-27.9, 7.6, 14.5), (258, 44)), ((-11.0, -20.4, -0.5), (632, 263)),
        ((-20.8, 24.9, -0.5), (72, 273)), ((-20.8, 17.8, -0.5), (150, 272))]


def _lift(fit, dz):
    """Camera fitted below the z = 0 render ground (street below the plaza): raise it for the render."""
    up = lambda p: (p[0], p[1], p[2] + dz)
    return (up(fit["loc"]), up(fit["target"]), fit["lens"])


CAMERAS = {
    "ref1_east": (_lift(_fit(REF1, (768, 469), ((61.7, 10.5, -0.6), (17.3, 29.5, 12.2), 25.3)), 1.0), (768, 469)),
    "ref2_sw": (_lift(_fit(REF2, (768, 432), ((-56.0, -36.0, 1.6), (0.0, 5.0, 6.0), 26.0)), 1.0), (768, 432)),
}
# View-only: Street View / UC Geospatial panos (refs/view_only/sv/, 1280x800 screenshots), z = LiDAR ground + 2.5
VIEWS = {
    "sv_sw": ak.sv_cam(-47.96, -18.90, 1.6, 55.61, 0, 75, (1280, 800)),
    "sv_n": ak.sv_cam(-13.3, 47.4, 2.6, 150, 8, 90, (1280, 800)),
    "sv_w": ak.sv_cam(-43.6, 13.1, 2.0, 60, 10, 90, (1280, 800)),
    "sv_nedoor": ak.sv_cam(34.1, 39.8, 2.5, 239, -2, 30, (1280, 534)),   # entrance A, pano 2026-05
    "sv_swdoor": ak.sv_cam(-23.06, -19.4, 2.2, 345, -3, 30, (1280, 534)),
    "sv_nw": ak.sv_cam(-2.29, 68.19, 3.3, 170, 0, 40, (1280, 534)),       # NW + NE faces, pano 2026-06 (centre crop of sv_NW.png)
    "sv_wing": ak.sv_cam(-43.9, 10.7, 2.0, 60, 5, 90, (1280, 720)),       # SW end, wing, fins, pano 2026-05 (sv_W.png)
    "sv_ne": ak.sv_cam(34.5, 39.5, 1.6, 239, 0, 80, (1280, 534)),         # NE end, pano 2026-05 (sv_NE.png)
    "sv_semid": ak.sv_cam(27.4, -17.8, 2.4, 330, 5, 90, (1280, 720)),     # SE faces, pano 2026-06 (sv_SEmid.png)
    "nw_close": (((-2.0, 53.0, 3.5), (-6.0, 40.0, 4.5), 24.0), (1024, 640)),
    "s_corner": (((8.0, -44.0, 9.0), (6.0, -15.0, 5.0), 24.0), (1024, 640)),
    "vo_top": (((0.0, 0.0, 700.0), (0.0, 0.001, 0.0), 252.0), (768, 768)),
}


def main(render=True):
    return ak.run(build(), CODE, OUT, O, REFS, LO_MERGE, CAMERAS, render, views=VIEWS,
                  name="Taylor Institute for Teaching and Learning", storeys=2)


if __name__ == "__main__":
    main()
