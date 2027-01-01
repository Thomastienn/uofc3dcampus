"""Kinds of models/_details (build_details.py) for work yards and roofs: containers, a generator, a transformer, roof plant, a shed, a tent.
Sizes read from the City aerial of Sep 2026 (generator_box, roof_duct, garden_shed, tent_white), else the usual ones of the trade.
Each draw(P) as in models/_tools/PROPS.md."""

import math

import propshapes as ps
from details_life import bar, sheet
from propparts import BLACK_DK, GALV, STEEL, WHITE, back, disc, front, smooth
from props_lamps import hexlook

CONC = ("concrete", (0.96, 0.96, 0.95))
OFFWHITE, OFFWHITE_DK, SEAM = hexlook("F1EEE2"), hexlook("D9D6CA"), hexlook("A9A79E")
GRILLE, GRILLE_LT = hexlook("3B4046"), hexlook("A3A9AD")
UNIT, UNIT_DK, COIL = hexlook("D3CEBF"), hexlook("B5B0A2"), hexlook("4C4F50")
DUCT, DUCT_DK = hexlook("C3C8CC"), hexlook("949A9F")
DOME, DOME_LT = hexlook("DDE8EA"), hexlook("F2F7F7")
PAD_GREEN, PAD_GREEN_DK, PAD_GREEN_LT, LABEL = hexlook("3F6A4C"), hexlook("2F5139"), hexlook("4A7858"), hexlook("E3C52E")
SHED, SHED_DK, SHED_ROOF, SHED_ROOF_LT = hexlook("CFC7B4"), hexlook("A89F8C"), hexlook("4D4F53"), hexlook("64676C")
BARREL, BARREL_DK = hexlook("2F66AE"), hexlook("234E88")
TENT, TENT_DK, TENT_IN = hexlook("FBFBF8"), hexlook("E6E7E4"), hexlook("C9CCCB")


def side(s, x, y0, y1, z0, z1):
    """Quad on the side of a box facing s * X, wound for ps.patch (u along the side, v up)."""
    return [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)] if s > 0 else [(x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1)]


def top(x0, x1, y0, y1, z):
    return [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]


def stripes(B, q, n, look, w=0.35, v0=0.06, v1=0.94):
    """n dark upright bands on quad q: ribs or seams too fine to model."""
    for k in range(n):
        u = (k + 0.5) / n
        ps.patch(B, q, u - w / 2 / n, u + w / 2 / n, v0, v1, look)


def _container(P, c, dk, roof):
    """20 ft shipping container 2.44 x 6.06 x 2.59 m, doors at the front: ribbed walls between posts and rails, four lock rods."""
    X, Y, Z = 1.22, 3.03, 2.59
    mix = lambda a, t: (a[0], tuple((1 - t) * p + t * q for p, q in zip(a[1], dk[1])))
    far, far_roof = mix(c, 0.3), mix(roof, 0.5)                     # far off, flat walls get the mean shade of ribs and grooves
    for B in (P.lo_only, P.md_only):
        ps.box(B, -X, X, -Y, Y, 0, Z, lambda k, i: far_roof if i < 0 else far)
    for s in (-1, 1):
        stripes(P.lo_only, side(s, s * X, -Y, Y, 0, Z), 4, dk)
        stripes(P.md_only, side(s, s * X, -Y, Y, 0, Z), 12, dk)
    stripes(P.md_only, back(-X, X, 0, Z, Y), 5, dk)
    door = front(-X, X, 0, Z, -Y)
    ps.patch(P.lo_only, door, 0.49, 0.51, 0.05, 0.95, BLACK_DK)
    for u in (0.16, 0.36, 0.64, 0.84):
        ps.patch(P.md_only, door, u - 0.012, u + 0.012, 0.04, 0.96, STEEL)
    ps.patch(P.md_only, door, 0.493, 0.507, 0.04, 0.96, BLACK_DK)

    # hi: posts and rails stand proud of ribbed walls
    for sx in (-1, 1):
        for sy in (-1, 1):
            ps.box(P.hi, *sorted((sx * X, sx * 1.08)), *sorted((sy * Y, sy * 2.89)), 0, Z, c)
        for z0, z1 in ((0.01, 0.16), (2.47, 2.58)):
            ps.box(P.hi, *sorted((sx * 1.21, sx * 1.12)), -2.89, 2.89, z0, z1, c, bottom=True)
        n, pts = 12, []
        for k in range(n):
            y, w = -2.89 + 5.78 * k / n, 5.78 / n
            pts += [(1.195, y), (1.195, y + 0.4 * w), (1.15, y + 0.5 * w), (1.15, y + 0.9 * w)]
        for (xa, ya), (xb, yb) in zip(pts, pts[1:] + [(1.195, 2.89)]):
            ps.face(P.hi, [(sx * xa, ya, 0.16), (sx * xb, yb, 0.16), (sx * xb, yb, 2.47), (sx * xa, ya, 2.47)], dk if xa < 1.16 and xb < 1.16 else c, (sx, 0, 0))
    for y0, y1 in ((2.95, 3.02), (-3.02, -2.95)):
        for z0, z1 in ((0.01, 0.16), (2.47, 2.58)):
            ps.box(P.hi, -1.08, 1.08, y0, y1, z0, z1, c, bottom=True)
    ps.face(P.hi, front(-1.08, 1.08, 0.16, 2.47, -2.975), c, (0, -1, 0))
    wall = back(-1.08, 1.08, 0.16, 2.47, 2.975)
    ps.face(P.hi, wall, c, (0, 1, 0))
    stripes(P.hi, wall, 6, dk, v0=0, v1=1)
    lid = top(-1.12, 1.12, -2.96, 2.96, 2.55)
    ps.face(P.hi, lid, roof, (0, 0, 1))
    for k in range(14):
        ps.patch(P.hi, lid, 0.03, 0.97, (k + 0.3) / 14, (k + 0.7) / 14, dk)
    q = front(-1.08, 1.08, 0.16, 2.47, -2.975)
    ps.patch(P.hi, q, 0.494, 0.506, 0, 1, BLACK_DK)
    for x in (-0.82, -0.3, 0.3, 0.82):
        ps.box(P.hi, x - 0.018, x + 0.018, -3.01, -2.97, 0.1, 2.52, STEEL)
        ps.box(P.hi, *sorted((x, x + (0.26 if x in (-0.82, 0.3) else -0.26))), -3.028, -3.005, 1.02, 1.06, STEEL, bottom=True)


def container_grey(P):
    _container(P, hexlook("A7A9A6"), hexlook("858785"), hexlook("BDBAB0"))


def container_blue(P):
    _container(P, hexlook("2C5590"), hexlook("1F4072"), hexlook("31598F"))


def container_red(P):
    _container(P, hexlook("9C352C"), hexlook("7A2821"), hexlook("A13F35"))


def generator_box(P):
    """Generator in an off-white steel enclosure, 3.3 x 9 m on its pad, 3 m high. The front end is the air outlet: an open grille on
    top and in front. A dark exhaust outlet in the middle of the roof."""
    ps.box(P.lo, -1.65, 1.65, -4.5, 4.5, 0, 0.15, CONC)
    ps.box(P.lo, -1.55, 1.55, -2.75, 4.4, 0.14, 3.0, OFFWHITE)
    ps.box(P.lo, -1.5, 1.5, -4.35, -2.74, 0.14, 2.9, OFFWHITE_DK)
    out, grate = front(-1.5, 1.5, 0.14, 2.9, -4.35), top(-1.5, 1.5, -4.35, -2.75, 2.9)
    ps.patch(P.lo, grate, 0.06, 0.94, 0.08, 0.92, GRILLE)
    ps.patch(P.lo, out, 0.08, 0.92, 0.1, 0.9, GRILLE)
    for k in range(8):
        x = -1.2 + k * 2.4 / 7
        ps.box(P.md, x - 0.05, x + 0.05, -4.2, -2.9, 2.9, 2.95, GRILLE_LT)
    for k in range(7):
        ps.patch(P.hi, out, 0.09, 0.91, 0.17 + k * 0.1, 0.2 + k * 0.1, GRILLE_LT, off=0.008)
    ps.patch(P.lo_only, top(-1.55, 1.55, -2.75, 4.4, 3.0), 0.37, 0.63, 0.42, 0.53, GRILLE)
    ps.box(P.md, -0.42, 0.42, 0.2, 1.0, 2.99, 3.1, GRILLE)
    ps.cyl(P.hi, 0, 0.6, [(0.15, 3.1), (0.15, 3.24)], STEEL, n=8)
    disc(P.hi, (0, 0.6, 3.244), 0.11, 8, BLACK_DK, v=(0, 1, 0))
    for s in (-1, 1):
        q = side(s, s * 1.55, -2.75, 4.4, 0.14, 3.0)
        for u in (0.25, 0.5, 0.75):
            ps.patch(P.md, q, u - 0.003, u + 0.003, 0.04, 0.96, SEAM)
        for u in (0.07, 0.57):
            ps.patch(P.hi, q, u, u + 0.12, 0.2, 0.65, SEAM)
            for k in range(3):
                ps.patch(P.hi, q, u + 0.01, u + 0.11, 0.25 + k * 0.13, 0.31 + k * 0.13, GRILLE, off=0.008)
        for u in (0.28, 0.72):
            ps.box(P.hi, *sorted((s * 1.545, s * 1.6)), -2.75 + 7.15 * u - 0.03, -2.75 + 7.15 * u + 0.03, 1.3, 1.5, GRILLE, bottom=True)
    rear = back(-1.55, 1.55, 0.14, 3.0, 4.4)
    for u in (0.2, 0.497, 0.794):
        ps.patch(P.md, rear, u, u + 0.006, 0.05, 0.85, SEAM)
    ps.patch(P.hi, rear, 0.2, 0.8, 0.85, 0.856, SEAM, off=0.008)


def roof_unit(P):
    """Packaged rooftop unit 2.4 x 1.5 x 1.4 m: curb, beige casing, condenser fan on top, coil at one end, rain hood at the other."""
    ps.box(P.lo, -0.95, 0.95, -0.65, 0.65, 0, 0.26, DUCT_DK)
    ps.box(P.lo, -1.0, 1.2, -0.75, 0.75, 0.25, 1.3, UNIT, bottom=True)
    lid, face = top(-1.0, 1.2, -0.75, 0.75, 1.3), front(-1.0, 1.2, 0.25, 1.3, -0.75)
    ps.solid(P.lo, [[(x, y, z) for x, z in ((-1.2, 0.55), (-0.99, 0.55), (-0.99, 1.15), (-1.2, 0.75))] for y in (-0.6, 0.6)], UNIT_DK, (True, True))
    ps.patch(P.lo_only, lid, 0.58, 0.9, 0.22, 0.78, COIL)
    ps.cyl(P.md_only, 0.65, 0, [(0.47, 1.29), (0.45, 1.38)], UNIT_DK, n=8, caps=(False, False))
    disc(P.md_only, (0.65, 0, 1.36), 0.46, 8, COIL, v=(0, 1, 0))
    with smooth(P.hi):
        ps.cyl(P.hi, 0.65, 0, [(0.48, 1.29), (0.45, 1.39)], UNIT_DK, n=16, caps=(False, False))
    disc(P.hi, (0.65, 0, 1.33), 0.47, 16, COIL, v=(0, 1, 0))
    for k in range(4):
        a = math.pi * k / 4
        bar(P.hi, (0.65 - 0.45 * math.cos(a), -0.45 * math.sin(a), 1.382 + 0.006 * k), (0.65 + 0.45 * math.cos(a), 0.45 * math.sin(a), 1.382 + 0.006 * k), 0.012, GALV)
    disc(P.hi, (0.65, 0, 1.415), 0.13, 8, UNIT_DK, v=(0, 1, 0))
    ps.patch(P.md, side(1, 1.2, -0.75, 0.75, 0.25, 1.3), 0.08, 0.92, 0.1, 0.9, COIL)
    for q in (face, back(-1.0, 1.2, 0.25, 1.3, 0.75)):
        u0 = 0.62 if q is face else 0.06
        ps.patch(P.md, q, u0, u0 + 0.32, 0.1, 0.9, COIL)
        for k in range(5):
            ps.patch(P.hi, q, u0 + 0.01, u0 + 0.31, 0.2 + k * 0.14, 0.23 + k * 0.14, UNIT_DK, off=0.008)
    for u in (0.3, 0.58):
        ps.patch(P.md, face, u - 0.004, u + 0.004, 0.04, 0.96, SEAM)
    for x in (-0.42, 0.18):
        ps.box(P.hi, x - 0.015, x + 0.015, -0.785, -0.745, 0.7, 0.86, GRILLE, bottom=True)
    ps.box(P.hi, -0.75, -0.25, -0.4, 0.4, 1.295, 1.34, UNIT_DK)


def roof_duct(P):
    """4 m run of galvanised duct along X, 0.65 m square on two stands, with the taller box at the right end where it drops into the roof."""
    ps.box(P.lo, -2.0, 1.3, -0.33, 0.33, 0.3, 0.92, DUCT, bottom=True)
    ps.box(P.lo, 1.28, 2.0, -0.4, 0.4, 0, 1.1, DUCT)
    ps.patch(P.lo, side(-1, -2.0, -0.33, 0.33, 0.3, 0.92), 0.1, 0.9, 0.1, 0.9, GRILLE)
    for x in (-0.9, 0.2):
        ps.box(P.md, x - 0.02, x + 0.02, -0.365, 0.365, 0.265, 0.955, DUCT_DK, bottom=True)   # standing seams
    for x in (-1.45, 0.75):
        for s in (-1, 1):
            ps.box(P.md, x - 0.025, x + 0.025, *sorted((s * 0.34, s * 0.39)), 0, 0.5, DUCT_DK)
        ps.box(P.hi, x - 0.03, x + 0.03, -0.45, 0.45, 0.25, 0.3 - 0.003, DUCT_DK, bottom=True)
        for s in (-1, 1):
            ps.box(P.hi, x - 0.12, x + 0.12, *sorted((s * 0.26, s * 0.5)), 0, 0.05, BLACK_DK)
    for x in (-1.97, 1.26):
        ps.box(P.hi, x - 0.02, x + 0.02, -0.36, 0.36, 0.27, 0.95, DUCT_DK, bottom=True)
    ps.box(P.hi, 1.24, 2.04, -0.44, 0.44, 0, 0.1, DUCT_DK)
    ps.box(P.hi, 1.25, 2.03, -0.43, 0.43, 1.06, 1.12, DUCT_DK, bottom=True)
    # cross-broken sheet: the faint X pressed into duct panels
    for x0, x1 in ((-1.95, -0.92), (-0.88, 0.18), (0.22, 1.24)):
        for y, r in ((-0.3, 0.006), (0.3, 0.011)):
            bar(P.hi, (x0 + 0.04, y, 0.92), (x1 - 0.04, -y, 0.92), r, DUCT_DK, n=4)


def roof_skylight(P):
    """Dome skylight 1.5 x 1.5 m, 0.62 m high: a pale acrylic pillow in a metal frame on a curb."""
    sq = lambda r, z: top(-r, r, -r, r, z)
    ps.box(P.lo, -0.68, 0.68, -0.68, 0.68, 0, 0.31, DUCT_DK)
    ps.box(P.lo, -0.75, 0.75, -0.75, 0.75, 0.3, 0.37, GALV, bottom=True)
    ps.solid(P.lo_only, [sq(0.68, 0.37), sq(0.36, 0.6)], DOME)
    with smooth(P.md_only, P.hi):
        ps.solid(P.md_only, [sq(0.68, 0.37), sq(0.58, 0.5), sq(0.3, 0.6)], DOME)
        # hi: a round-cornered pillow, 20 points a ring
        def ring(r, z, e):
            pts = [(2 * math.pi * (k + 0.5) / 20) for k in range(20)]
            p = lambda v: math.copysign(abs(v) ** e, v)
            return [(r * p(math.cos(a)), r * p(math.sin(a)), z) for a in pts]
        ps.solid(P.hi, [ring(0.7, 0.37, 0.35), ring(0.64, 0.47, 0.4), ring(0.48, 0.56, 0.55), ring(0.25, 0.61, 0.8)], lambda k, i: DOME if k < 2 else DOME_LT)
    for s in (-1, 1):
        for y in (-0.45, 0.45):
            ps.box(P.hi, *sorted((s * 0.745, s * 0.77)), y - 0.03, y + 0.03, 0.315, 0.355, DUCT_DK, bottom=True)


def transformer_box(P):
    """Pad-mounted transformer 1.5 m each way: a low cable cabinet with a sloping lid in front, the tank with cooling fins behind."""
    ps.box(P.lo, -0.75, 0.75, -0.75, 0.75, 0, 0.12, CONC)
    prof = [(-0.68, 0.11), (0.0, 0.11), (0.0, 1.5), (-0.56, 1.42), (-0.68, 1.3)]
    ps.solid(P.lo, [[(x, y, z) for y, z in prof] for x in (-0.7, 0.7)], lambda k, i: None if i == 0 else PAD_GREEN_LT if i in (2, 3) else PAD_GREEN, (True, True))
    ps.box(P.lo, -0.6, 0.6, -0.01, 0.56, 0.11, 1.3, PAD_GREEN_DK)
    q = front(-0.7, 0.7, 0.11, 1.3, -0.68)
    ps.patch(P.lo, q, 0.12, 0.34, 0.6, 0.82, LABEL)
    ps.patch(P.md, q, 0.494, 0.506, 0.03, 0.98, BLACK_DK)
    for s in (-1, 1):
        for k in range(5):
            y = 0.07 + 0.1 * k
            ps.box(P.hi, *sorted((s * 0.59, s * 0.69)), y, y + 0.03, 0.3, 1.15, PAD_GREEN, bottom=True)
        ps.patch(P.md_only, side(s, s * 0.6, -0.01, 0.56, 0.11, 1.3), 0.15, 0.85, 0.15, 0.88, PAD_GREEN)
    for k in range(9):
        x = -0.5 + 0.12 * k
        ps.box(P.hi, x, x + 0.03, 0.55, 0.69, 0.3, 1.15, PAD_GREEN, bottom=True)
        if k % 2 == 0:
            ps.box(P.md_only, x, x + 0.05, 0.55, 0.69, 0.3, 1.15, PAD_GREEN)
    ps.box(P.hi, -0.1, -0.05, -0.72, -0.675, 0.62, 0.86, STEEL, bottom=True)
    ps.box(P.hi, 0.04, 0.12, -0.715, -0.675, 0.68, 0.78, BLACK_DK, bottom=True)
    for z in (0.3, 1.1):
        for s in (-1, 1):
            ps.box(P.hi, *sorted((s * 0.64, s * 0.695)), -0.7, -0.675, z, z + 0.09, PAD_GREEN_DK, bottom=True)


def garden_shed(P):
    """Garden shed 2.3 x 2.3 m, 2.35 m to the ridge (along X), double door in the front under the eave; pale walls, dark roof."""
    gable = lambda y, z: [(-y, 0.0), (y, 0.0), (y, z), (0.0, 2.27), (-y, z)]
    ps.solid(P.lo, [[(x, y, z) for y, z in gable(1.03, 1.83)] for x in (-1.06, 1.06)], lambda k, i: SHED if i in (-1, 1, 4) else None, (True, True))
    for s, look in ((-1, SHED_ROOF_LT), (1, SHED_ROOF)):
        a, b = (s * 1.15, 1.8), (0.0, 2.33)
        ps.solid(P.lo, [[(x, a[0], a[1]), (x, b[0], b[1]), (x, b[0], b[1] - 0.05), (x, a[0], a[1] - 0.05)] for x in (-1.15, 1.15)],
                 lambda k, i, lk=look: None if i == 1 else lk, (True, True))
    q = front(-1.06, 1.06, 0, 1.83, -1.03)
    ps.patch(P.lo, q, 0.2, 0.8, 0.02, 0.9, SHED_DK)
    ps.patch(P.md, q, 0.496, 0.504, 0.02, 0.9, BLACK_DK, off=0.008)
    for s in (-1, 1):
        w = side(s, s * 1.06, -1.03, 1.03, 0, 1.83)
        for k in range(5):
            ps.patch(P.md, w, 0, 1, 0.155 + 0.17 * k, 0.168 + 0.17 * k, SHED_DK)
        ps.box(P.hi, *sorted((s * 1.02, s * 1.075)), -1.045, -0.99, 0, 1.78, WHITE)
        ps.box(P.hi, *sorted((s * 1.02, s * 1.075)), 0.99, 1.045, 0, 1.78, WHITE)
        ps.patch(P.hi, q, 0.5 + s * 0.15 - 0.1, 0.5 + s * 0.15 + 0.1, 0.1, 0.42, SHED, off=0.008)
        ps.patch(P.hi, q, 0.5 + s * 0.15 - 0.1, 0.5 + s * 0.15 + 0.1, 0.5, 0.82, SHED, off=0.008)
        ps.box(P.hi, *sorted((s * 0.03, s * 0.055)), -1.07, -1.035, 0.82, 0.98, GRILLE, bottom=True)
    w = back(-1.06, 1.06, 0, 1.83, 1.03)
    for k in range(5):
        ps.patch(P.md, w, 0, 1, 0.155 + 0.17 * k, 0.168 + 0.17 * k, SHED_DK)
    ps.box(P.hi, -1.16, 1.16, -0.06, 0.06, 2.31, 2.35, SHED_ROOF, bottom=True)
    for s in (-1, 1):                                            # shingle courses
        slope = [(-1.15 * -s, s * 1.15, 1.8), (1.15 * -s, s * 1.15, 1.8), (1.15 * -s, 0, 2.33), (-1.15 * -s, 0, 2.33)]
        for k in range(4):
            ps.patch(P.hi, slope, 0, 1, 0.18 + 0.2 * k, 0.195 + 0.2 * k, BLACK_DK)
    ps.box(P.hi, -0.66, 0.66, -1.13, -1.02, 0, 0.03, CONC)


def barrel_blue(P):
    """Blue plastic drum 0.58 m across, 0.88 m high, two rolling hoops, two bungs."""
    ps.cyl(P.lo_only, 0, 0, [(0.28, 0), (0.28, 0.88)], BARREL, n=7)
    with smooth(P.md_only, P.hi):
        ps.cyl(P.md_only, 0, 0, [(0.25, 0), (0.285, 0.07), (0.285, 0.8), (0.25, 0.88)], BARREL, n=12)
        ps.cyl(P.hi, 0, 0, [(0.25, 0), (0.28, 0.05), (0.28, 0.27), (0.292, 0.29), (0.292, 0.32), (0.28, 0.34), (0.28, 0.56), (0.292, 0.58),
                            (0.292, 0.61), (0.28, 0.63), (0.28, 0.81), (0.262, 0.84)], BARREL, n=18, caps=(False, False))
    for z in (0.29, 0.57):
        ps.cyl(P.md_only, 0, 0, [(0.292, z), (0.292, z + 0.04)], BARREL_DK, n=12, caps=(False, False))
    ps.cyl(P.hi, 0, 0, [(0.27, 0.838), (0.27, 0.88)], BARREL_DK, n=18, caps=(False, False))
    disc(P.hi, (0, 0, 0.872), 0.27, 18, BARREL, v=(0, 1, 0))
    for s in (-1, 1):
        ps.cyl(P.hi, s * 0.17, 0, [(0.035, 0.87), (0.035, 0.892)], BLACK_DK, n=8)


def tent_white(P):
    """Pop-up canopy 3.05 x 3.05 m: four white legs, a valance from 2.0 to 2.25 m, a peaked roof 3.1 m high."""
    R, c = 1.525, (0, 0, 3.1)
    ring = lambda r, z: top(-r, r, -r, r, z)
    a, b, v = ring(R, 2.25), ring(0.55, 2.78), ring(R, 2.0)
    for k in range(4):
        m, look = (k + 1) % 4, TENT if k % 2 == 0 else TENT_DK
        sheet(P.lo, [v[k], v[m], a[m], a[k]], look, back=TENT_IN)
        sheet(P.lo_only, [a[k], a[m], c], look, back=TENT_IN)
        sheet(P.md, [a[k], a[m], b[m], b[k]], look, back=TENT_IN)
        sheet(P.md, [b[k], b[m], c], look, back=TENT_IN)
        x, y = v[k][0] * 0.975, v[k][1] * 0.975
        bar(P.md, (x, y, 0), (x, y, 2.24), 0.025, STEEL)
        ps.box(P.hi, x - 0.055, x + 0.055, y - 0.055, y + 0.055, 0, 0.02, GRILLE)
        ps.box(P.hi, x - 0.035, x + 0.035, y - 0.035, y + 0.035, 1.15, 1.24, GRILLE, bottom=True)
        # scissor truss between two legs, under the valance
        p, q = (x, y), (v[m][0] * 0.975, v[m][1] * 0.975)
        at = lambda t, z: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z)
        for t in (0, 0.5):
            bar(P.hi, at(t, 1.92), at(t + 0.5, 2.2), 0.012, STEEL)
            bar(P.hi, at(t, 2.2), at(t + 0.5, 1.92), 0.017, GALV)
        bar(P.hi, (x, y, 2.16), (x * 0.03, y * 0.03, 2.93), 0.015, STEEL)
    for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):            # lo legs: flat slivers
        sheet(P.lo_only, [(x * 1.49 - 0.04, y * 1.49, 0), (x * 1.49 + 0.04, y * 1.49, 0), (x * 1.49, y * 1.49, 2.1)], STEEL)


KINDS = {"container_grey": container_grey, "container_blue": container_blue, "container_red": container_red, "generator_box": generator_box,
         "roof_unit": roof_unit, "roof_duct": roof_duct, "roof_skylight": roof_skylight, "transformer_box": transformer_box,
         "garden_shed": garden_shed, "barrel_blue": barrel_blue, "tent_white": tent_white}
