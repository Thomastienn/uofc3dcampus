"""Site kinds from the census of the south and west campus: dumpster, dumpster_grey, sign_fire_lane, pay_kiosk, mailbox_red,
scooter, boat_rack, player_shelter, bleacher_small, planter_drum, height_bar, cabinet_green.
Seen on the City aerial of 2026 (0.09 m/px) and in Street View of Jul 2026: refpack/REFS.md "South-west census".
Frame as propkit (front -Y)."""

import math

import propshapes as ps
from lettering import letters
from props_lamps import hexlook
from propparts import BLACK, BLACK_DK, GALV, PANE, STEEL, WHITE, both, front, rtube

BIN_YELLOW, BIN_YELLOW_DK = hexlook("E3C52E"), hexlook("BFA324")
BIN_GREY, BIN_GREY_DK = hexlook("A9ABA4"), hexlook("8B8D87")
SIGN_RED = hexlook("C8202A")
KIOSK, KIOSK_DK = hexlook("D9431F"), hexlook("34373A")
POST_RED, POST_BASE, POST_BLUE = hexlook("B3182C"), hexlook("4C5058"), hexlook("1F4E8C")
TEAL = hexlook("3FA7A3")
DUGOUT = hexlook("8E2A2A")
SOIL = hexlook("8A7F66")
DRUM = ("concrete", (0.92, 0.91, 0.88))
CAB = hexlook("4F6B52")
HULLS = [hexlook(c) for c in ("C9503F", "D8765E", "D8B23A", "B8323A", "2F4A7A")]


def _slab(B, x0, x1, pts, look):
    """Prism along X over a (y, z) outline."""
    ps.solid(B, [[(x, y, z) for y, z in pts] for x in (x0, x1)], look, caps=(True, True))


def _dumpster(paint, dark):
    def kind(P):
        """Front-load dumpster 1.9 x 1.6 m, 1.5 m at the back, lid sloping to the front in two black halves, fork pockets."""
        body = [(-0.8, 0.12), (0.8, 0.12), (0.8, 1.42), (-0.8, 1.12)]
        _slab(P.lo, -0.95, 0.95, body, paint)
        lid = [(-0.84, 1.115), (0.82, 1.43), (0.82, 1.5), (-0.84, 1.185)]
        _slab(P.lo_only, -0.97, 0.97, lid, BLACK)
        ps.box(P.lo_only, -0.85, 0.85, -0.7, 0.7, 0, 0.12, BLACK_DK)
        for s in (-1, 1):
            a0, a1 = sorted((s * 0.015, s * 0.97))
            _slab(P.md, a0, a1, lid, BLACK)
            f0, f1 = sorted((s * 0.945, s * 1.06))
            ps.box(P.md, f0, f1, -0.6, 0.6, 0.6, 0.78, dark, bottom=True)              # fork pocket
            for y in (-0.62, 0.62):
                ps.box(P.md, s * 0.78 - 0.07, s * 0.78 + 0.07, y - 0.08, y + 0.08, 0, 0.13, BLACK_DK)   # castor
            for x in (0.3, 0.62):                                                       # ribs pressed into the lid
                r0, r1 = sorted((s * x, s * (x + 0.05)))
                _slab(P.hi, r0, r1, [(-0.78, 1.19), (0.76, 1.482), (0.76, 1.515), (-0.78, 1.223)], BLACK_DK)
        q = front(-0.95, 0.95, 0.12, 1.12, -0.8)
        ps.patch(P.hi, q, 0.0, 1.0, 0.9, 1.0, dark)                                    # top rail
        for u in (0.25, 0.5, 0.75):
            ps.box(P.hi, -0.95 + 1.9 * u - 0.03, -0.95 + 1.9 * u + 0.03, -0.83, -0.795, 0.14, 1.0, dark, bottom=True)
        ps.patch(P.hi, q, 0.55, 0.7, 0.45, 0.7, WHITE)                                 # notice
    return kind


dumpster = _dumpster(BIN_YELLOW, BIN_YELLOW_DK)
dumpster_grey = _dumpster(BIN_GREY, BIN_GREY_DK)


def _ring(B, cz, y, r0, r1, look, n=20):
    c = lambda r, k: (r * math.cos(2 * math.pi * k / n), y, cz + r * math.sin(2 * math.pi * k / n))
    for k in range(n):
        ps.face(B, [c(r0, k), c(r1, k), c(r1, k + 1), c(r0, k + 1)], look, (0, -1, 0))


def sign_fire_lane(P):
    """No parking, fire lane: white 0.3 x 0.45 m plate at 1.75-2.2 m on a galvanized post; red ring and bar over a black P."""
    ps.box(P.lo_only, -0.025, 0.025, -0.025, 0.025, 0, 2.2, GALV)
    ps.box(P.md_only, -0.025, 0.025, -0.025, 0.025, 0, 2.2, GALV)
    ps.cyl(P.hi, 0, 0, [(0.028, 0), (0.028, 2.2)], GALV, n=8)
    ps.box(P.lo, -0.15, 0.15, -0.04, -0.03, 1.75, 2.2, lambda k, i: WHITE, bottom=True)
    y = -0.043
    ps.patch(P.md_only, front(-0.15, 0.15, 1.75, 2.2, -0.04), 0.2, 0.8, 0.45, 0.88, SIGN_RED)
    _ring(P.hi, 2.065, y - 0.002, 0.075, 0.098, SIGN_RED)
    a, c = math.radians(45), 2.065
    d, w = 0.08, 0.011                                                                # bar from upper left to lower right
    ps.face(P.hi, [(-d * math.cos(a) + s * w * math.sin(a), y - 0.004, c + d * math.sin(a) + s * w * math.cos(a)) for s in (-1, 1)]
            + [(d * math.cos(a) + s * w * math.sin(a), y - 0.004, c - d * math.sin(a) + s * w * math.cos(a)) for s in (1, -1)],
            SIGN_RED, (0, -1, 0))
    letters(P.hi, "P", (0, y, 2.018), 0.095, tint=(0.1, 0.1, 0.1), weight=0.02)
    for text, z in (("FIRE", 1.89), ("LANE", 1.83)):
        letters(P.hi, text, (0, y, z), 0.042, tint=SIGN_RED[1])
    ps.patch(P.hi, front(-0.09, 0.09, 1.785, 1.797, -0.04), 0, 1, 0, 1, BLACK)       # arrow shaft
    for s in (-1, 1):
        ps.face(P.hi, [(s * 0.12, y - 0.001, 1.791), (s * 0.085, y - 0.001, 1.77), (s * 0.085, y - 0.001, 1.812)], BLACK, (0, -1, 0))


def pay_kiosk(P):
    """Parking pay machine 1.95 m: orange-red cabinet, dark front with a screen, keypad and slots, tilted solar panel on top."""
    ps.box(P.lo, -0.19, 0.19, -0.15, 0.15, 0, 1.55, KIOSK)
    ps.box(P.lo, -0.2, 0.2, -0.17, 0.16, 1.55, 1.75, KIOSK_DK, bottom=True)
    panel = [(-0.27, 1.76), (0.24, 1.92), (0.24, 1.96), (-0.27, 1.8)]
    _slab(P.lo, -0.24, 0.24, panel, BLACK_DK)
    q = front(-0.19, 0.19, 0, 1.55, -0.15)
    ps.patch(P.md, q, 0.1, 0.9, 0.62, 0.97, KIOSK_DK)
    ps.patch(P.md, front(-0.2, 0.2, 1.55, 1.75, -0.17), 0.15, 0.85, 0.2, 0.8, WHITE)          # P header plate
    letters(P.hi, "P", (0, -0.176, 1.6), 0.1, tint=(0.1, 0.25, 0.6), weight=0.02)
    for u0, u1, v0, v1, look in ((0.2, 0.8, 0.86, 0.94, PANE), (0.2, 0.52, 0.76, 0.83, STEEL), (0.6, 0.8, 0.76, 0.83, WHITE),
                                 (0.2, 0.8, 0.66, 0.7, STEEL), (0.25, 0.75, 0.4, 0.52, WHITE)):
        ps.patch(P.hi, q, u0, u1, v0, v1, look, off=0.008)
    for i in range(4):                                                                # keypad
        for j in range(3):
            ps.patch(P.hi, q, 0.22 + i * 0.072, 0.27 + i * 0.072, 0.765 + j * 0.022, 0.78 + j * 0.022, BLACK, off=0.012)
    ps.box(P.hi, -0.24, 0.24, -0.2, 0.2, 0, 0.03, KIOSK_DK)


def mailbox_red(P):
    """Canada Post street letter box 0.72 x 0.62 x 1.3 m: red body with a sloped shoulder on a dark plinth, blue label band."""
    ps.box(P.lo, -0.34, 0.34, -0.29, 0.29, 0, 0.32, POST_BASE)
    out = [(-0.31, 0.32), (0.31, 0.32), (0.31, 1.3), (-0.12, 1.3), (-0.31, 1.12)]
    _slab(P.lo, -0.36, 0.36, out, POST_RED)
    slope = [(-0.36, -0.31, 1.12), (0.36, -0.31, 1.12), (0.36, -0.12, 1.3), (-0.36, -0.12, 1.3)]
    ps.patch(P.md, slope, 0.1, 0.9, 0.25, 0.8, BLACK_DK)                                       # chute
    ps.patch(P.hi, slope, 0.14, 0.86, 0.82, 0.92, STEEL)                                      # handle
    q = front(-0.36, 0.36, 0.32, 1.12, -0.31)
    ps.patch(P.md, q, 0, 1, 0.84, 0.98, POST_BLUE)
    ps.patch(P.hi, q, 0.08, 0.6, 0.88, 0.94, WHITE, off=0.007)
    ps.patch(P.hi, q, 0.3, 0.7, 0.3, 0.62, WHITE)                                             # collection notice
    ps.patch(P.hi, q, 0.34, 0.66, 0.5, 0.58, POST_BLUE, off=0.007)
    ps.box(P.hi, 0.26, 0.29, -0.325, -0.305, 0.6, 0.7, STEEL, bottom=True)                    # lock


def scooter(P):
    """Shared e-scooter parked on its stand, 1.15 m long and 1.15 m high: dark deck and wheels, teal stem, black bars."""
    ps.box(P.lo, -0.08, 0.08, -0.38, 0.42, 0.12, 0.19, BLACK, bottom=True)
    ps.tube(P.lo_only, [(-0.45, 0.12), (-0.3, 1.1)], 0.06, TEAL)
    ps.tube(P.md, [(-0.47, 0.2), (-0.32, 1.08)], 0.055, TEAL)
    ps.box(P.lo, -0.25, 0.25, -0.335, -0.295, 1.07, 1.12, BLACK, bottom=True)
    for y in (-0.49, 0.47):
        ps.xcyl(P.lo_only, y, 0.12, 0.12, -0.03, 0.03, BLACK_DK, 5)
        ps.xcyl(P.md_only, y, 0.12, 0.12, -0.03, 0.03, BLACK_DK, 8, caps=(True, True))
        ps.xcyl(P.hi, y, 0.12, 0.12, -0.03, 0.03, BLACK_DK, 14, caps=(True, True))
        ps.xcyl(P.hi, y, 0.12, 0.05, -0.036, 0.036, STEEL, 10, caps=(True, True))
    ps.box(P.hi, -0.05, 0.05, 0.36, 0.58, 0.245, 0.265, BLACK, bottom=True)                   # rear mudguard
    ps.box(P.hi, -0.05, 0.05, -0.36, -0.3, 1.11, 1.17, BLACK_DK, bottom=True)                 # display
    ps.box(P.hi, -0.03, 0.03, -0.41, -0.37, 0.92, 0.98, WHITE, bottom=True)                   # headlight
    rtube(P.hi, [(-0.07, 0.05, 0.13), (-0.2, 0.05, 0.015)], 0.012, 4, STEEL, side=(0, 1, 0))    # kick stand
    ps.box(P.hi, -0.07, 0.07, -0.34, 0.36, 0.188, 0.196, BLACK_DK)                            # grip mat


def _hull(B, x, z, length, look, n, rings):
    """Boat lying keel up along Y: a pointed half-oval loft."""
    loops = []
    for k in range(rings + 1):
        t = -1 + 2 * k / rings
        w = max(0.02, 0.36 * (1 - t * t) ** 0.6)
        h = max(0.02, 0.27 * (1 - t * t) ** 0.4)
        loops.append([(x + w * math.cos(math.pi * i / (n - 1)), t * length / 2, z + h * math.sin(math.pi * i / (n - 1)) + 0.08 * t * t)
                      for i in range(n)])
    ps.solid(B, loops, look, caps=(True, True))


def boat_rack(P):
    """Canoe and kayak rack of the Outdoor Centre: two bars at two heights on three posts each, ten hulls stored keel up."""
    for y in (-1.0, 1.0):
        for z in (0.45, 1.15):
            ps.box(P.md, -2.1, 2.1, y - 0.04, y + 0.04, z - 0.08, z, GALV, bottom=True)
        for x in (-2.06, 0, 2.06):
            ps.box(P.md, x - 0.04, x + 0.04, y - 0.045, y + 0.045, 0, 1.6, GALV)
    ps.box(P.lo_only, -2.1, 2.1, -0.9, 0.9, 0, 0.45, BLACK_DK)
    for j, z in enumerate((0.45, 1.15)):
        for i in range(5):
            x, look, ln = -1.64 + i * 0.82, HULLS[(i * 2 + j) % 5], 4.2 + 0.25 * ((i + j) % 3)
            if j:
                ps.box(P.lo_only, x - 0.3, x + 0.3, -1.9, 1.9, z, z + 0.25, look)
            _hull(P.md_only, x, z, ln, look, 3, 2)
            _hull(P.hi, x, z, ln, look, 6, 7)


def player_shelter(P):
    """Team shelter at the turf field 4.0 x 1.5 x 2.1 m: dark frame, clear back and roof, one long bench, red base rail."""
    ps.box(P.lo, -2.0, 2.0, 0.68, 0.72, 0.15, 1.95, PANE, bottom=True)
    roof = [(-0.75, 2.08), (0.75, 1.93), (0.75, 1.98), (-0.75, 2.13)]
    _slab(P.lo, -2.03, 2.03, roof, PANE)
    ps.box(P.lo, -1.85, 1.85, 0.2, 0.55, 0.42, 0.47, GALV, bottom=True)
    ps.box(P.lo, -2.03, 2.03, 0.7, 0.76, 0, 0.15, DUGOUT)
    for x in (-2.0, 2.0):
        ps.box(P.md, x - 0.03, x + 0.03, -0.7, 0.72, 0, 0.1, DUGOUT)
        _slab(P.md, x - 0.012, x + 0.012, [(-0.2, 0.1), (0.68, 0.1), (0.68, 1.93), (-0.2, 2.02)], PANE)
    for x in (-2.0, -0.67, 0.67, 2.0):
        ps.box(P.md, x - 0.03, x + 0.03, 0.72, 0.78, 0, 1.96, BLACK)
        _slab(P.hi, x - 0.03, x + 0.03, [(-0.77, 2.125), (0.78, 1.975), (0.78, 2.02), (-0.77, 2.17)], BLACK)
        ps.box(P.hi, x * 0.85 - 0.025, x * 0.85 + 0.025, 0.25, 0.5, 0, 0.42, BLACK)
    for x in (-2.0, 2.0):
        ps.box(P.md, x - 0.03, x + 0.03, -0.75, -0.69, 0, 2.08, BLACK)
    ps.box(P.hi, -2.03, 2.03, -0.79, -0.74, 2.07, 2.14, BLACK, bottom=True)


def bleacher_small(P):
    """Portable aluminium stand 5.2 m, five rows: seat planks, foot planks, an aisle, a back rail; front row to -Y."""
    n, run, rise = 5, 0.62, 0.36
    y0 = -n * run / 2
    for k in range(n):
        y, z = y0 + k * run, 0.42 + k * rise
        ps.box(P.md, -2.6, 2.6, y, y + 0.27, z - 0.04, z, GALV, bottom=True)
        if k:
            ps.box(P.md, -2.6, 2.6, y - 0.32, y - 0.04, z - 0.4, z - 0.37, STEEL, bottom=True)
    top = 0.42 + (n - 1) * rise
    _slab(P.lo_only, -2.6, 2.6, [(y0, 0.38), (-y0 - 0.35, top - 0.05), (-y0 - 0.35, top), (y0, 0.42)], GALV)
    for x in (-2.3, 2.3):
        ps.box(P.lo_only, x - 0.03, x + 0.03, -y0 - 0.5, -y0 - 0.44, 0, 1.8, STEEL)
    for x in (-2.3, 0.0, 2.3):
        ps.box(P.md, x - 0.03, x + 0.03, y0, -y0, 0, 0.06, STEEL)
        for k in range(n):
            y = y0 + k * run + 0.13
            ps.box(P.md if k == n - 1 else P.hi, x - 0.025, x + 0.025, y - 0.025, y + 0.025, 0.05, 0.39 + k * rise, STEEL)
    y = -y0 - 0.2
    _slab(P.lo_only, -2.6, 2.6, [(y, top), (y + 0.04, top), (y + 0.04, top + 0.95), (y, top + 0.95)], STEEL)
    for x in (-2.58, -1.29, 0.0, 1.29, 2.58):
        ps.box(P.md, x - 0.025, x + 0.025, y, y + 0.05, top - 0.4, top + 0.95, STEEL)
    for z in (0.5, 0.93):
        ps.box(P.md, -2.6, 2.6, y + 0.005, y + 0.045, top + z, top + z + 0.045, STEEL, bottom=True)
    ps.box(P.hi, -0.55, 0.55, y0 + 0.02, y0 + 0.24, 0.42, 0.426, STEEL)                       # aisle treads
    for k in range(1, n):
        yy, z = y0 + k * run, 0.42 + k * rise
        ps.box(P.hi, -0.55, 0.55, yy + 0.02, yy + 0.24, z, z + 0.006, STEEL)


def planter_drum(P):
    """Mac Hall south plaza: cast concrete drum 4.3 m across, 0.6 m high, a broad rim round bare tan soil."""
    for B, n in ((P.lo_only, 8), (P.md_only, 16), (P.hi, 36)):
        R = [(2.15, 0), (2.15, 0.6)] if n < 36 else [(2.15, 0), (2.15, 0.56), (2.11, 0.6)]
        ps.cyl(B, 0, 0, R, DRUM, n=n, caps=(False, False))
        o, i, s = (ps.circle((0, 0, z), r, n) for r, z in ((R[-1][0], 0.6), (1.9, 0.6), (1.9, 0.5)))
        for k in range(n):
            m = (k + 1) % n
            ps.face(B, [o[k], o[m], i[m], i[k]], DRUM, (0, 0, 1))
            mid = [i[k][c] + i[m][c] for c in (0, 1)]
            ps.face(B, [i[k], i[m], s[m], s[k]], DRUM, (-mid[0], -mid[1], 0))
        ps.face(B, s, SOIL, (0, 0, 1))


def height_bar(P):
    """Parkade ramp height bar: two posts 9.6 m apart, a beam at 2.6 m and a yellow and black clearance bar hung below it."""
    for x in (-4.8, 4.8):
        ps.box(P.lo, x - 0.08, x + 0.08, -0.08, 0.08, 0, 2.75, GALV)
        ps.box(P.hi, x - 0.17, x + 0.17, -0.17, 0.17, 0, 0.03, STEEL)
    ps.box(P.lo, -4.72, 4.72, -0.06, 0.06, 2.6, 2.74, GALV, bottom=True)
    ps.box(P.lo, -4.3, 4.3, -0.05, 0.05, 2.2, 2.35, BIN_YELLOW, bottom=True)
    both(P.md, -4.3, 4.3, 2.2, 2.35, -0.05, 0.05, [(k / 12 + 0.04, k / 12 + 0.08, 0, 1, BLACK) for k in range(12)])
    for x in (-3.9, -0.3, 0.3, 3.9):
        ps.box(P.hi, x - 0.01, x + 0.01, -0.01, 0.01, 2.34, 2.61, STEEL)                       # chains


def cabinet_green(P):
    """Pad-mounted electrical cabinet 1.1 x 0.7 x 1.2 m: green steel, two doors, vents, on a concrete pad."""
    ps.box(P.lo, -0.65, 0.65, -0.45, 0.45, 0, 0.12, ("concrete", (1, 1, 1)))
    ps.box(P.lo, -0.55, 0.55, -0.35, 0.35, 0.11, 1.15, CAB)
    ps.box(P.md, -0.58, 0.58, -0.38, 0.38, 1.15, 1.2, CAB, bottom=True)
    q = front(-0.55, 0.55, 0.12, 1.15, -0.35)
    ps.patch(P.md, q, 0.495, 0.505, 0.03, 0.97, BLACK_DK)
    ps.patch(P.hi, q, 0.6, 0.72, 0.55, 0.68, hexlook("E3C52E"))                              # warning label
    ps.box(P.hi, -0.08, -0.05, -0.375, -0.345, 0.55, 0.75, STEEL, bottom=True)                # handle
    for u in (0.12, 0.62):
        for k in range(4):
            ps.patch(P.hi, q, u, u + 0.26, 0.84 + k * 0.03, 0.855 + k * 0.03, BLACK_DK)
