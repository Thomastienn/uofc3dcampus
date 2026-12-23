"""Lamp kinds. Path lamps: a black pole, four slanted struts and a flat LED disc (lamp, lamp_banner_*). Road lights: a davit pole curving
into a flat LED head, galvanized on city roads (road_lamp), black on university ones (road_lamp_black, lamp_arc_*). Banner
artwork as it hangs in 2026. Sizes and looks: refpack/REFS.md. Frame as propkit (front -Y); road lights keep the pole origin (PIVOTS).
The viewer draws all path lamps in one batch and all road lights in another, and lights each batch at one lens spot
(viewer/src/map/ground/dressing.ts, life/light/lampPools.ts): keep the head of a group the same."""

import math

import propshapes as ps
from lettering import letters
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, LAMP_LENS, both, rtube

hexlook = lambda h: ("white", tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
WHITE, DARKRED = hexlook("FFFFFF"), hexlook("A8231F")
ORANGE = ("E5602A", "EB6A2C", "EF7A30", "F08A36")                     # bottom to top, as every cloth below
MAGENTA = ("D8213F", "DA2348", "DB2650", "DC2A58")
AMBER = ("EDA92B", "EDA42C", "EA9C2D", "E8942E")
FLAME = ("D5262C", "DA3A2B", "DF5A2C", "E2752F")


def _text(B, lines, u, z, h, look, align, step, max_w):
    """Print on both faces of a cloth (front y -0.012, back 0.012); u = the anchor from the cloth's middle as the reader sees it."""
    mid, off = u
    for y, r in ((-0.012, 1), (0.012, -1)):
        for i, t in enumerate(lines):
            letters(B, t, (mid + r * off, y, z - i * step), h, right=(r, 0), tint=look[1], align=align, weight=0.018, res=1, max_w=max_w)


def _strokes(B, x0, x1, z0, z1, look, lines, w=0.014):
    """Loose brush lines on both faces: polylines in cloth shares (u, v), each a ribbon w wide."""
    for y, s in ((-0.010, 1), (0.010, -1)):
        at = lambda u, v: ((x0 + u * (x1 - x0)) if s > 0 else (x1 - u * (x1 - x0)), z0 + v * (z1 - z0))
        for ln in lines:
            for a, b in zip(ln, ln[1:]):
                (xa, za), (xb, zb) = at(*a), at(*b)
                d = math.hypot(xb - xa, zb - za)
                nx, nz = -(zb - za) / d * w / 2, (xb - xa) / d * w / 2
                ps.face(B, [(xa - nx, y, za - nz), (xb - nx, y, zb - nz), (xb + nx, y, zb + nz), (xa + nx, y, za + nz)], look, (0, -s, 0))


SCRIBBLE = [[(.08, .95), (.35, .45), (.62, .22)], [(.10, .92), (.52, .38), (.80, .28)], [(.16, .97), (.30, .62), (.70, .36)],
            [(.30, .90), (.55, .58), (.92, .30)]]
LOOPS = [[(.72, .99), (.66, .84), (.38, .72)], [(.05, .74), (.35, .80), (.75, .78), (.97, .70)], [(.40, .79), (.44, .66), (.24, .50)],
         [(.80, .77), (.84, .62), (.66, .42)], [(.97, .62), (.80, .50), (.62, .28)]]


def _cloth(P, x0, x1, z0, z1, bands, art):
    """A 12 mm banner between two rods off the pole, colour running over four bands, print on both sides."""
    ps.box(P.lo_only, x0, x1, -0.006, 0.006, z0, z1, hexlook(bands[1]), bottom=True)
    dz = (z1 - z0) / 4
    ps.solid(P.md, [[(x0, -0.006, z0 + k * dz), (x1, -0.006, z0 + k * dz), (x1, 0.006, z0 + k * dz), (x0, 0.006, z0 + k * dz)] for k in range(5)],
             lambda k, i: hexlook(bands[max(0, min(k, 3))]), caps=(True, True))       # hi and md: the running colour
    s = 1 if x1 > 0 else -1
    for z in (z0 - 0.012, z1 + 0.012):
        ps.box(P.md, *sorted((0.03 * s, (x1 if s > 0 else x0) + 0.03 * s)), -0.012, 0.012, z - 0.012, z + 0.012, BLACK, bottom=True)
    mid, w, e = (x0 + x1) / 2, x1 - x0, 0.07
    if art == "crest":                                                # university crest over its name
        zc = z0 + 0.30
        for y, r in ((-0.012, 1), (0.012, -1)):
            sh = [(-0.055, 0.13), (-0.055, 0.03), (-0.035, -0.01), (0, -0.035), (0.035, -0.01), (0.055, 0.03), (0.055, 0.13)]
            ps.face(P.hi, [(mid + a, y, zc + b) for a, b in sh], DARKRED, (0, -r, 0))
            for q in ([(-.04, .115), (-.04, .085), (.04, .085), (.04, .115)], [(-.035, .065), (0, .015), (.035, .065), (0, .045)]):
                ps.face(P.hi, [(mid + a, y * 1.25, zc + b) for a, b in (q if len(q) == 4 else q)], hexlook(bands[1]), (0, -r, 0))
        _text(P.hi, ["UNIVERSITY OF"], (mid, 0), z0 + 0.195, 0.026, DARKRED, "CENTER", 0, 0.34)
        _text(P.hi, ["CALGARY"], (mid, 0), z0 + 0.13, 0.05, DARKRED, "CENTER", 0, 0.34)
        _strokes(P.hi, x0, x1, z0, z1, hexlook("DB5327"), SCRIBBLE)
    elif art == "start":                                              # Start something., white, right foot
        _text(P.hi, ["Start", "something."], (mid, w / 2 - e), z0 + 0.22, 0.06, WHITE, "RIGHT", 0.085, 0.42)
    elif art == "spark":                                              # the same in red after the round spark
        _text(P.hi, ["Start", "something."], (mid, -w / 2 + 0.17), z0 + 0.26, 0.05, DARKRED, "LEFT", 0.075, 0.37)
        for y, r in ((-0.012, 1), (0.012, -1)):
            cx, cz = mid - r * (w / 2 - 0.095), z0 + 0.30
            for k in range(8):                                        # eight spokes round an open middle
                a = math.pi * k / 4
                c, sn = math.cos(a), math.sin(a)
                ps.face(P.hi, [(cx + p * c - q * sn, y, cz + p * sn + q * c) for p, q in ((.02, -.009), (.058, -.013), (.058, .013), (.02, .009))],
                        DARKRED, (0, -r, 0))
        _strokes(P.hi, x0, x1, z0, z1, hexlook("D9BE45"), LOOPS, 0.02)
    elif art == "canada":
        _text(P.hi, ["Canada's", "entrepreneurial", "university."], (mid, -w / 2 + e), z0 + 0.42, 0.05, WHITE, "LEFT", 0.085, w - 2 * e)
        _strokes(P.hi, x0, x1, z0, z1, hexlook("C9402A"), SCRIBBLE)
    both(P.md_only, x0, x1, z0, z1, -0.006, 0.006, [(0.25, 0.8, 0.1, 0.19, WHITE if art in ("start", "canada") else DARKRED)])


def _path_lamp(P):
    """The campus path lamp, 4.5 m: slim black pole with a collar, four flat struts opening to a 0.62 m disc, LEDs under it."""
    ps.cyl(P.lo_only, 0, 0, [(0.07, 0), (0.05, 3.95)], BLACK, n=4, caps=(False, False))
    ps.cyl(P.lo_only, 0, 0, [(0.05, 3.95), (0.29, 4.4)], BLACK, n=4, caps=(False, False))
    ps.cyl(P.lo_only, 0, 0, [(0.31, 4.41), (0.22, 4.5)], lambda k, i: LAMP_LENS if k == -1 else BLACK, n=6, caps=(True, True))
    for B, n, ring in ((P.md_only, 6, 8), (P.hi, 10, 20)):
        fine = n > 8
        pole = [(0.13, 0), (0.13, 0.025), (0.085, 0.03), (0.08, 0.5), (0.062, 0.56), (0.055, 3.86), (0.075, 3.87), (0.075, 3.97), (0.05, 4.0)]
        ps.cyl(B, 0, 0, pole if fine else [(0.08, 0), (0.055, 3.88), (0.075, 3.98)], BLACK, n=n)
        for k in range(4):                                            # struts
            a = math.pi * (k / 2 + 0.25)
            c, s = math.cos(a), math.sin(a)
            sec = lambda r, z, t=0.011, w=0.02: [(r * c - s * q + c * p, r * s + c * q + s * p, z) for p, q in ((-t, -w), (t, -w), (t, w), (-t, w))]
            ps.solid(B, [sec(0.055, 3.92), sec(0.272, 4.41)], BLACK, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.2, 4.375), (0.2, 4.41)], LAMP_LENS, n=ring, caps=(True, False))
        ps.cyl(B, 0, 0, [(0.2, 4.405), (0.305, 4.405), (0.312, 4.42), (0.305, 4.44), (0.16, 4.485)] + ([(0.05, 4.5)] if fine else []), BLACK, n=ring)


def lamp(P):
    _path_lamp(P)


def _pair(left, right):
    """The path lamp with two 0.55 x 1.5 m banners (foot 2.2 m); left and right (bands, art) as seen from the front."""
    def kind(P):
        _path_lamp(P)
        _cloth(P, -0.67, -0.12, 2.2, 3.7, *left)
        _cloth(P, 0.12, 0.67, 2.2, 3.7, *right)
        for z in (2.19, 3.71):                                        # bracket clamps
            ps.cyl(P.hi, 0, 0, [(0.075, z - 0.05), (0.075, z + 0.05)], BLACK, n=8, caps=(True, True))
    return kind


def _davit(P, look):
    """Road light, 8 m: tapered pole whose top bends in one smooth curve 1.9 m over the road (front) to a flat LED head."""
    ps.cyl(P.lo_only, 0, 0, [(0.11, 0), (0.07, 6.2)], look, n=4, caps=(False, False))
    ps.tube(P.lo_only, [(0.0, 6.1), (-0.55, 7.5), (-1.95, 8.0)], 0.09, look)
    ps.box(P.lo_only, -0.16, 0.16, -2.75, -1.9, 7.92, 8.03, lambda k, i: LAMP_LENS if k == -1 else look, bottom=True)
    arc = lambda n: [(0, -1.95 * (1 - math.cos(math.pi / 2 * k / n)), 6.0 + 2.0 * math.sin(math.pi / 2 * k / n)) for k in range(n + 1)]
    for B, n, m in ((P.md_only, 6, 4), (P.hi, 12, 10)):
        ps.cyl(B, 0, 0, [(0.105, 0), (0.06, 6.0)], look, n=n, caps=(False, False))
        rtube(B, arc(m), 0.052, n, look)
    ps.cyl(P.hi, 0, 0, [(0.24, 0), (0.24, 0.06)], CONCRETE, n=14)                          # footing
    ps.cyl(P.hi, 0, 0, [(0.17, 0.06), (0.17, 0.16), (0.115, 0.24)], look, n=12)             # base cover
    ps.box(P.hi, 0.07, 0.112, -0.045, 0.045, 0.55, 0.8, look, bottom=True)                 # hand-hole door
    for z in (0.58, 0.77):
        ps.box(P.hi, 0.11, 0.118, -0.008, 0.008, z - 0.008, z + 0.008, BLACK_DK, bottom=True)
    ps.cyl(P.hi, 0, 0, [(0.075, 5.98), (0.075, 6.04)], look, n=12, caps=(True, True))       # arm joint
    # LED head: (y, half width, bottom z, top z) back to front, flat and rounded in plan
    heads = [(-1.88, 0.06, 7.95, 8.05), (-2.02, 0.10, 7.94, 8.06), (-2.12, 0.165, 7.94, 8.05), (-2.6, 0.17, 7.94, 8.03), (-2.72, 0.13, 7.945, 8.015),
             (-2.76, 0.07, 7.95, 8.0)]
    sec = lambda y, w, zb, zt: [(-w, y, zb), (w, y, zb), (w, y, zt - 0.02), (0.8 * w, y, zt), (-0.8 * w, y, zt), (-w, y, zt - 0.02)]
    ps.solid(P.md, [sec(*h) for h in heads], look, caps=(True, True))
    ps.face(P.md, [(x, y, 7.935) for x, y in ((-0.13, -2.18), (0.13, -2.18), (0.13, -2.58), (-0.13, -2.58))], LAMP_LENS, (0, 0, -1))
    ps.cyl(P.hi, 0, -2.2, [(0.035, 8.03), (0.035, 8.1)], BLACK_DK, n=8)                     # photocell


def road_lamp(P):
    _davit(P, GALV)


def road_lamp_black(P):
    _davit(P, BLACK)


def _arc(bands, art):
    """The black road light with one 0.6 x 1.8 m banner (foot 3 m) on its right."""
    def kind(P):
        _davit(P, BLACK)
        _cloth(P, 0.14, 0.74, 3.0, 4.8, bands, art)
        for z in (2.99, 4.81):
            ps.cyl(P.hi, 0, 0, [(0.1, z - 0.05), (0.1, z + 0.05)], BLACK, n=10, caps=(True, True))
    return kind


lamp_banner_om = _pair((ORANGE, "crest"), (MAGENTA, "start"))   # Swann Mall south, Social Sciences south walk
lamp_banner_oy = _pair((ORANGE, "crest"), (AMBER, "spark"))     # Swann Mall north
lamp_banner_rr = _pair((AMBER, "spark"), (FLAME, "canada"))     # Social Sciences east
lamp_arc_red = _arc(MAGENTA, "start")                           # EEEL shared street
lamp_arc_campaign = _arc(AMBER, "spark")                        # EEEL shared street west end, Engineering NE
