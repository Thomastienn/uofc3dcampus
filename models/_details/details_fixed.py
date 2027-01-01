"""Kinds of models/_details (build_details.py) fixed to the ground and to walls: lid_square, valve_cap, trench_drain, irrigation_box,
tree_grate, mat_grille; wall_light, camera_dome, hose_connection, hose_bib, wall_vent, downspout, meter_box, gas_meter, wall_horn.
Roofs: details_roof.py. Sizes and looks: refpack/fixed.md. Ground pieces end 8 to 15 mm over the paving, with nothing under it.
Wall pieces have the wall at y = 0, no back, their front to -Y and their lowest point at z = 0."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, STEEL, WHITE, YELLOW, disc, front, rtube, smooth, ycyl

IRON = ("grey_dark", (0.80, 0.76, 0.72))       # as the manhole of models/_props
IRON_DK = ("grey_dark", (0.45, 0.43, 0.42))
IRON_LT = ("grey_mid", (0.74, 0.72, 0.70))     # worn bright by feet
VALVE_BLUE = ("white", (0.20, 0.40, 0.62))
BOX_GREEN = ("white", (0.25, 0.42, 0.27))
BOX_GREEN_LT = ("white", (0.34, 0.52, 0.35))
SOIL = ("white", (0.33, 0.25, 0.19))
CARPET = ("white", (0.20, 0.20, 0.22))
BRONZE = ("white", (0.27, 0.24, 0.21))         # the usual dark bronze of outdoor fittings
BRONZE_LT = ("white", (0.37, 0.33, 0.29))
LENS = ("white", (1.0, 0.95, 0.80))
LENS_DK = ("white", (0.80, 0.74, 0.58))
BRASS = ("white", (0.80, 0.62, 0.28))
BRASS_DK = ("white", (0.60, 0.45, 0.19))
CAP_RED = ("white", (0.78, 0.13, 0.11))
CAP_RED_DK = ("white", (0.52, 0.07, 0.07))
BOX_GREY = ("white", (0.66, 0.68, 0.69))
BOX_GREY_DK = ("white", (0.48, 0.50, 0.51))
METER_GREY = ("white", (0.76, 0.78, 0.78))
GLASS = ("white", (0.20, 0.25, 0.30))
ALU = ("white", (0.72, 0.74, 0.75))            # painted, not mirror-like: GALV goes dark away from the sky
ALU_DK = ("white", (0.56, 0.58, 0.60))
UP = (0, 0, 1)


def flat(B, x0, x1, y0, y1, z, look):
    """Rectangle facing up."""
    ps.face(B, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], look, UP)


def spot(B, x, y, z, r, n, look):
    """Round patch facing up."""
    ps.face(B, ps.circle((x, y, z), r, n), look, UP)


def plate(B, x0, x1, z0, z1, y, look):
    """Rectangle facing away from the wall."""
    ps.face(B, front(x0, x1, z0, z1, y), look, (0, -1, 0))


def wbox(B, x0, x1, y0, z0, z1, look, y1=0.0):
    """Box on the wall from y1 out to y0, with no back."""
    ps.box(B, x0, x1, y0, y1, z0, z1, lambda k, i: None if i == 2 else look, bottom=True)


# ---------------------------------------------------------------- ground ----
def lid_square(P):
    """Steel access lid 0.62 m square in an angle frame: diamond tread plate, two hinges, a sunk lift handle."""
    ps.box(P.lo, -0.34, 0.34, -0.34, 0.34, 0, 0.007, IRON_DK)
    flat(P.lo, -0.305, 0.305, -0.305, 0.305, 0.011, IRON_LT)
    for n, B, r in ((4, P.md_only, 0.05), (8, P.hi, 0.027)):
        p = 0.58 / n
        for i in range(n):
            for j in range(n):
                x, y, s = (i - (n - 1) / 2) * p, (j - (n - 1) / 2) * p, 1 if (i + j) % 2 else -1
                if B is P.hi and j < 2 and 2 < i < 5:
                    continue                                                                # the handle's place
                a, b = r * 0.707, r * 0.25
                ps.face(B, [(x - a + b, y - s * (a + b), 0.0135), (x + a + b, y + s * (a - b), 0.0135),
                            (x + a - b, y + s * (a + b), 0.0135), (x - a - b, y - s * (a - b), 0.0135)], IRON, UP)
    flat(P.hi, -0.07, 0.07, -0.26, -0.18, 0.0135, BLACK_DK)
    ps.box(P.hi, -0.05, 0.05, -0.228, -0.212, 0.0135, 0.015, GALV)
    for x in (-0.19, 0.19):
        ps.box(P.hi, x - 0.045, x + 0.045, 0.28, 0.335, 0.0075, 0.0148, IRON)


def valve_cap(P):
    """Water valve box: iron cap 0.15 m across, worn blue, with a raised bar and two pick holes, in an iron ring and a concrete collar."""
    ps.cyl(P.lo_only, 0, 0, [(0.2, 0), (0.2, 0.006)], CONCRETE, n=6)
    spot(P.lo_only, 0, 0, 0.011, 0.1, 6, VALVE_BLUE)
    for B, n in ((P.md_only, 10), (P.hi, 20)):
        ps.cyl(B, 0, 0, [(0.21, 0), (0.2, 0.006)], CONCRETE, n=n)
        spot(B, 0, 0, 0.0085, 0.105, n, IRON_DK)
        ps.cyl(B, 0, 0, [(0.084, 0.0085), (0.078, 0.013)], VALVE_BLUE, n=n)
    flat(P.md, -0.055, 0.055, -0.009, 0.009, 0.015, IRON_LT)
    for y in (-0.045, 0.045):
        spot(P.hi, 0, y, 0.015, 0.013, 6, BLACK_DK)


def trench_drain(P):
    """Slotted drain 2 m long (along X) and 0.2 m wide: four cast grates between two steel edges; pieces meet end to end."""
    ps.box(P.lo, -1.0, 1.0, -0.1, 0.1, 0, 0.007, IRON)
    flat(P.lo_only, -0.98, 0.98, -0.06, 0.06, 0.011, IRON_DK)
    flat(P.md, -1.0, 1.0, -0.085, 0.085, 0.010, IRON_LT)
    for B, n, w in ((P.md_only, 24, 0.022), (P.hi, 48, 0.0115)):
        for k in range(n):
            x = -1 + (k + 0.5) * 2 / n
            flat(B, x - w, x + w, -0.062, 0.062, 0.013, BLACK_DK)
    for x in (-0.5, 0, 0.5):
        flat(P.hi, x - 0.003, x + 0.003, -0.085, 0.085, 0.0145, BLACK_DK)
    for x in (-0.25, 0.25, -0.75, 0.75):
        for y in (-0.074, 0.074):
            spot(P.hi, x, y, 0.013, 0.008, 6, GALV)


def _round_rect(w, d, r, z, n):
    """Rectangle with rounded corners, n points to a corner."""
    return [(sx * (w / 2 - r) + r * math.cos(a), sy * (d / 2 - r) + r * math.sin(a), z)
            for q, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))) for a in (math.pi / 2 * (q + k / (n - 1)) for k in range(n))]


def irrigation_box(P):
    """Sprinkler valve box: green plastic lid 0.45 x 0.33 m with rounded corners in a black rim, cross ribs, a bolt, a finger hole."""
    ps.box(P.lo_only, -0.25, 0.25, -0.185, 0.185, 0, 0.008, BLACK)
    flat(P.lo_only, -0.222, 0.222, -0.16, 0.16, 0.012, BOX_GREEN)
    for B, n in ((P.md_only, 3), (P.hi, 5)):
        ps.solid(B, [_round_rect(0.50, 0.37, 0.06, 0, n), _round_rect(0.49, 0.36, 0.055, 0.008, n)], BLACK)
        ps.solid(B, [_round_rect(0.455, 0.325, 0.045, 0.008, n), _round_rect(0.447, 0.317, 0.041, 0.0125, n)], BOX_GREEN)
    for k in range(9):
        x = -0.16 + 0.04 * k
        for y0, y1 in ((-0.13, -0.035), (0.035, 0.13)):
            flat(P.hi, x - 0.011, x + 0.011, y0, y1, 0.0145, BOX_GREEN_LT)
    flat(P.md_only, -0.17, 0.17, -0.13, -0.035, 0.0145, BOX_GREEN_LT)
    flat(P.md_only, -0.17, 0.17, 0.035, 0.13, 0.0145, BOX_GREEN_LT)
    spot(P.hi, -0.19, 0, 0.0145, 0.016, 6, GALV)
    flat(P.hi, 0.165, 0.205, -0.014, 0.014, 0.0145, BLACK_DK)


def tree_grate(P):
    """Cast-iron tree grate 1.2 m square in two halves: three rings of slots round a 0.46 m opening with soil (a trunk stands in it)."""
    ps.box(P.lo, -0.6, 0.6, -0.6, 0.6, 0, 0.007, IRON)
    flat(P.lo, -0.58, 0.58, -0.58, 0.58, 0.010, IRON_LT)
    spot(P.lo_only, 0, 0, 0.013, 0.23, 8, SOIL)
    for B, n in ((P.md_only, 12), (P.hi, 24)):
        spot(B, 0, 0, 0.0125, 0.25, n, IRON)
        spot(B, 0, 0, 0.015, 0.23, n, SOIL)
    slot = lambda B, r0, r1, a, w: ps.face(B, [(r * math.cos(a) - s * w * math.sin(a), r * math.sin(a) + s * w * math.cos(a), 0.0125)
                                                for r, s in ((r0, -1), (r1, -1), (r1, 1), (r0, 1))], BLACK_DK, UP)
    for k in range(20):
        slot(P.md_only, 0.3, 0.54, math.radians(18 * k + 9), 0.016)
    for r0, r1, n in ((0.285, 0.36, 24), (0.385, 0.46, 32), (0.485, 0.56, 40)):
        for k in range(n):
            slot(P.hi, r0, r1, 2 * math.pi * (k + 0.5) / n, 0.011)
    for sx in (-1, 1):
        for sy in (-1, 1):                                                                  # the corners outside the rings
            for t in (0.62, 0.70):
                slot(P.hi, t - 0.01, t + 0.05, math.atan2(sy, sx), 0.012)
        flat(P.md, *sorted((sx * 0.245, sx * 0.58)), -0.004, 0.004, 0.0145, BLACK_DK)            # where the halves meet


def mat_grille(P):
    """Foot grille 1.8 x 1.2 m outside a door: aluminium rails along X with dark wiper strips between, in an aluminium frame."""
    ps.box(P.lo, -0.9, 0.9, -0.6, 0.6, 0, 0.008, ALU)
    flat(P.lo, -0.87, 0.87, -0.57, 0.57, 0.011, CARPET)
    for B, n, w in ((P.lo_only, 5, 0.03), (P.md_only, 12, 0.014), (P.hi, 24, 0.009)):
        for k in range(n):
            y = -0.57 + (k + 0.5) * 1.14 / n
            flat(B, -0.87, 0.87, y - w, y + w, 0.014, ALU_DK if k % 2 else ALU)
    flat(P.hi, -0.004, 0.004, -0.57, 0.57, 0.015, BLACK_DK)                                  # two halves, to lift out


# ---------------------------------------------------------------- walls ----
def wall_light(P):
    """Wall pack 0.38 m wide, 0.25 high, 0.19 deep: bronze housing over a ribbed glass that slopes down and out."""
    prof = [(0, 0), (-0.055, 0), (-0.165, 0.115), (-0.165, 0.15), (-0.09, 0.25), (0, 0.25)]       # edge 1 is the glass, 5 the wall
    sides = lambda w0, w1: [[(x * s, y, z) for (y, z), s in zip(prof, (w0, w0, 1, 1, w1, w1))] for x in (-0.18, 0.18)]
    ps.solid(P.lo, sides(0.9, 0.9), lambda k, i: None if i == 5 else LENS if i == 1 else BRONZE, (True, True))
    wbox(P.md, -0.19, 0.19, -0.19, 0.117, 0.145, BRONZE_LT)                                    # the rim
    for k in range(9):
        x = -0.128 + 0.032 * k
        ps.face(P.hi, [(x - 0.004, -0.068, 0.006), (x + 0.004, -0.068, 0.006), (x + 0.004, -0.161, 0.1035), (x - 0.004, -0.161, 0.1035)],
                LENS_DK, (0, -1, -1))
    for k in range(5):                                                                        # cooling fins
        x = -0.11 + 0.055 * k
        ps.solid(P.hi, [[(x + s, -0.155, 0.15), (x + s, -0.088, 0.24), (x + s, -0.1, 0.258), (x + s, -0.17, 0.166)] for s in (-0.005, 0.005)],
                 lambda k, i: None if i == 0 else BRONZE_LT, (True, True))
    for x in (-0.165, 0.165):
        disc(P.hi, (x, -0.194, 0.131), 0.008, 6, GALV)


def camera_dome(P):
    """Dome camera 0.17 m across hanging from a white arm on a wall plate: white shroud, smoked bubble."""
    y = -0.24
    wbox(P.lo, -0.055, 0.055, -0.016, 0.13, 0.29, WHITE)
    ps.box(P.lo_only, -0.02, 0.02, y, -0.016, 0.21, 0.25, lambda k, i: None if i in (0, 2) else WHITE)
    ps.cyl(P.lo_only, 0, y, [(0.05, 0), (0.085, 0.07)], GLASS, n=4, caps=(True, False))
    ps.cyl(P.lo_only, 0, y, [(0.085, 0.07), (0.04, 0.2)], WHITE, n=4)
    with smooth(P.md):
        for B, n in ((P.md_only, 8), (P.hi, 16)):
            rtube(B, [(0, -0.016, 0.235), (0, y + 0.04, 0.235), (0, y, 0.2), (0, y, 0.16)], 0.021, 6, WHITE)
            ps.cyl(B, 0, y, [(0.085, 0.07), (0.085, 0.13), (0.06, 0.16), (0.022, 0.175)], WHITE, n=n, caps=(False, False))
        ps.cyl(P.md_only, 0, y, [(0.04, 0.0), (0.072, 0.07)], GLASS, n=8, caps=(True, False))
        ps.cyl(P.hi, 0, y, [(0.02, 0.0), (0.05, 0.016), (0.068, 0.042), (0.073, 0.07)], GLASS, n=16, caps=(True, False))
    ps.cyl(P.hi, 0, y, [(0.073, 0.066), (0.085, 0.07)], BLACK, n=16, caps=(False, False))
    for x in (-0.04, 0.04):
        for z in (0.145, 0.275):
            disc(P.hi, (x, -0.019, z), 0.007, 6, GALV)


def hose_connection(P):
    """Fire department connection: polished brass plate 0.42 x 0.24 m with two brass inlets under red caps, each cap with lugs on a chain."""
    wbox(P.lo, -0.21, 0.21, -0.012, 0, 0.24, BRASS)
    for x in (-0.1, 0.1):
        ps.solid(P.lo_only, [[(x + sx * 0.055, yy, 0.11 + sz * 0.055) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for yy in (-0.012, -0.1)], CAP_RED)
        with smooth(P.md):
            for B, n in ((P.md_only, 8), (P.hi, 12)):
                ycyl(B, x, 0.11, 0.05, -0.012, -0.066, BRASS_DK, n, caps=(False, False))
                ycyl(B, x, 0.11, 0.062, -0.060, -0.1, CAP_RED, n, caps=(True, True))
            ycyl(P.hi, x, 0.11, 0.07, -0.012, -0.022, BRASS, 12)
        for s in (-1, 1):                                                                     # lugs to turn the cap by
            ps.box(P.hi, *sorted((x + s * 0.058, x + s * 0.08)), -0.092, -0.07, 0.1, 0.12, CAP_RED_DK, bottom=True)
        disc(P.hi, (x, -0.1035, 0.11), 0.035, 8, CAP_RED_DK)
        rtube(P.hi, [(x, -0.016, 0.205), (x + 0.03, -0.045, 0.19), (x + 0.03, -0.075, 0.17)], 0.005, 3, STEEL, side=(0.7, 0, 0.7))
    for x in (-0.19, 0.19):
        for z in (0.02, 0.22):
            disc(P.hi, (x, -0.0155, z), 0.009, 6, BRASS_DK)
    plate(P.hi, -0.11, 0.11, 0.208, 0.228, -0.0155, BRASS_DK)                                 # the raised word, too small to read


def hose_bib(P):
    """Frost-free garden tap: round brass flange, brass body and spout, red wheel handle 0.07 m across."""
    plate(P.lo_only, -0.035, 0.035, 0.03, 0.1, -0.008, BRASS)
    ps.box(P.lo_only, -0.014, 0.014, -0.09, -0.008, 0.055, 0.083, BRASS_DK, bottom=True)
    ps.box(P.lo_only, -0.012, 0.012, -0.075, -0.05, 0, 0.055, BRASS)
    disc(P.lo_only, (0, -0.1, 0.07), 0.038, 6, CAP_RED)
    with smooth(P.md):
        for B, n in ((P.md_only, 6), (P.hi, 12)):
            ycyl(B, 0, 0.07, 0.036, 0, -0.01, BRASS, n)
            ycyl(B, 0, 0.07, 0.016, -0.01, -0.095, BRASS_DK, n, caps=(False, False))
            rtube(B, [(0, -0.05, 0.065), (0, -0.064, 0.035), (0, -0.064, 0.02)], 0.011, n, BRASS)
            ps.cyl(B, 0, -0.064, [(0.016, 0), (0.016, 0.024)], BRASS, n=n, caps=(True, True))
            ycyl(B, 0, 0.07, 0.038, -0.095, -0.106, CAP_RED, n, caps=(True, True))
    for k in range(4):                                                                        # the gaps between the wheel's spokes
        a = math.pi / 2 * k + math.pi / 4
        disc(P.hi, (0.021 * math.cos(a), -0.1095, 0.07 + 0.021 * math.sin(a)), 0.009, 6, CAP_RED_DK)
    disc(P.hi, (0, -0.1095, 0.07), 0.009, 6, GALV)


def wall_vent(P):
    """Louvred outlet 0.6 x 0.5 m: aluminium frame, eight sloped blades with dark gaps."""
    wbox(P.lo_only, -0.3, 0.3, -0.04, 0, 0.5, ALU)
    for k in range(4):
        plate(P.lo_only, -0.265, 0.265, 0.045 + 0.11 * k, 0.095 + 0.11 * k, -0.044, GLASS)
    plate(P.md, -0.27, 0.27, 0.03, 0.47, -0.006, BLACK_DK)
    for x0, x1, z0, z1 in ((-0.3, -0.265, 0, 0.5), (0.265, 0.3, 0, 0.5), (-0.265, 0.265, 0, 0.035), (-0.265, 0.265, 0.465, 0.5)):
        wbox(P.md, x0, x1, -0.045, z0, z1, ALU)
    for B, n in ((P.md_only, 6), (P.hi, 8)):
        p = 0.43 / n
        for k in range(n):
            z = 0.035 + p * k
            ps.face(B, [(-0.265, -0.04, z + 0.012), (0.265, -0.04, z + 0.012), (0.265, -0.01, z + p * 0.95), (-0.265, -0.01, z + p * 0.95)], ALU, (0, -1, 1))
            plate(B, -0.265, 0.265, z, z + 0.012, -0.04, ALU_DK)                               # the blade's turned-down lip
    for x in (-0.283, 0.283):
        for z in (0.06, 0.25, 0.44):
            disc(P.hi, (x, -0.0485, z), 0.007, 6, GALV)


def downspout(P):
    """Rain pipe 0.1 x 0.08 m, 3.2 m tall: box head at the top, ribbed front, three straps, a shoe that kicks out over a concrete splash block."""
    path = [(-0.06, 3.04), (-0.06, 0.24), (-0.2, 0.11)]
    ring = lambda y, z, dy, dz: [(-0.05, y - dy, z + dz), (0.05, y - dy, z + dz), (0.05, y + dy, z - dz), (-0.05, y + dy, z - dz)]
    ps.solid(P.lo, [ring(*path[0], 0.04, 0), ring(*path[1], 0.04, 0.014), ring(*path[2], 0.028, 0.034)],
             lambda k, i: BLACK_DK if k == 2 else ALU, (False, True))
    wbox(P.lo_only, -0.13, 0.13, -0.15, 3.02, 3.2, ALU)
    ps.solid(P.md, [[(-w, -d, z), (w, -d, z), (w, 0, z), (-w, 0, z)] for w, d, z in ((0.055, 0.105, 2.96), (0.13, 0.15, 3.06), (0.13, 0.15, 3.17), (0.14, 0.16, 3.18), (0.14, 0.16, 3.2))],
             lambda k, i: None if i == 2 else BLACK_DK if k == 4 else ALU, (True, True))
    for z in (0.5, 1.6, 2.7):
        wbox(P.md, -0.085, 0.085, -0.008, z, z + 0.05, ALU_DK)
        wbox(P.md, -0.055, 0.055, -0.106, z, z + 0.05, ALU_DK, y1=-0.008)
        for x in (-0.07, 0.07):
            disc(P.hi, (x, -0.0115, z + 0.025), 0.008, 6, BLACK)
    for x in (-0.026, 0, 0.026):
        for z0, z1 in ((0.26, 0.5), (0.55, 1.6), (1.65, 2.7), (2.75, 2.96)):
            plate(P.hi, x - 0.006, x + 0.006, z0, z1, -0.1035, ALU_DK)
    block = lambda x, y0, y1, z0, z1: [(x, y0, 0), (x, y1, 0), (x, y1, z1), (x, y0, z0)]
    for B in (P.lo_only, P.md_only):
        ps.solid(B, [block(x, -0.72, -0.1, 0.035, 0.07) for x in (-0.15, 0.15)], lambda k, i: None if i in (0, 1, 3) else CONCRETE, (True, True))
        plate(B, -0.15, 0.15, 0, 0.035, -0.72, CONCRETE)
    for x0, x1 in ((-0.15, -0.1), (0.1, 0.15)):
        ps.solid(P.hi, [block(x, -0.72, -0.1, 0.055, 0.09) for x in (x0, x1)], lambda k, i: None if i == 0 else CONCRETE, (True, True))
    ps.solid(P.hi, [block(x, -0.72, -0.12, 0.02, 0.055) for x in (-0.1, 0.1)], lambda k, i: CONCRETE if i in (2, 3) else None, (False, False))


def meter_box(P):
    """Electricity meter: grey steel box 0.3 x 0.45 m with a round glass meter in a steel ring, a seal, conduit up and down."""
    wbox(P.lo, -0.15, 0.15, -0.12, 0.25, 0.7, BOX_GREY)
    for z0, z1 in ((0, 0.25), (0.7, 0.95)):
        ps.box(P.lo_only, -0.03, 0.03, -0.09, -0.03, z0, z1, lambda k, i: None if k != 0 or i == 2 else ALU_DK)
        with smooth(P.md):
            for B, n in ((P.md_only, 6), (P.hi, 10)):
                ps.cyl(B, 0, -0.06, [(0.03, z0), (0.03, z1)], ALU_DK, n=n, caps=(False, False))
            ps.cyl(P.hi, 0, -0.06, [(0.042, abs(z0 - 0.225)), (0.042, abs(z0 - 0.225) + 0.025)] if not z0 else [(0.042, 0.7), (0.042, 0.725)], GALV, n=10, caps=(True, True))
        wbox(P.hi, -0.055, 0.055, -0.094, z0 + 0.1, z0 + 0.125, GALV)
    disc(P.lo_only, (0, -0.124, 0.53), 0.1, 8, GLASS)
    with smooth(P.md):
        for B, n in ((P.md_only, 10), (P.hi, 20)):
            ycyl(B, 0, 0.53, 0.1, -0.12, -0.145, GALV, n)
            ycyl(B, 0, 0.53, 0.084, -0.145, -0.205, GLASS, n)
    plate(P.md, -0.055, 0.055, 0.5, 0.59, -0.209, WHITE)                                    # the face behind the glass
    plate(P.hi, -0.042, 0.042, 0.545, 0.575, -0.2125, GLASS)                                 # the digits' window
    for x in (-0.03, 0, 0.03):
        plate(P.hi, x - 0.009, x + 0.009, 0.512, 0.528, -0.2125, BOX_GREY_DK)
    plate(P.hi, -0.142, 0.142, 0.4, 0.405, -0.1235, BOX_GREY_DK)                              # cover joint
    plate(P.hi, -0.05, 0.05, 0.31, 0.37, -0.1235, YELLOW)                                     # blank warning label
    plate(P.hi, -0.015, 0.015, 0.262, 0.285, -0.1235, BLACK_DK)                               # latch


def gas_meter(P):
    """Gas meter set 0.8 m wide, 1.05 m tall: yellow riser with a valve and a round regulator, grey meter with a dial, pipe back to the wall."""
    y = -0.2
    meter = lambda w, z: [(0.1 - w, y - 0.13, z), (0.1 + w, y - 0.13, z), (0.1 + w, y + 0.13, z), (0.1 - w, y + 0.13, z)]
    ps.solid(P.lo_only, [meter(0.17, 0.28), meter(0.17, 0.57), meter(0.13, 0.66)], METER_GREY, (False, True))
    ps.solid(P.md, [meter(0.15, 0.28), meter(0.17, 0.33), meter(0.17, 0.56), meter(0.13, 0.66)], METER_GREY, (False, True))
    for x0, x1, z0, z1 in ((-0.35, -0.31, 0, 0.86), (-0.31, 0.04, 0.82, 0.86)):
        ps.box(P.lo_only, x0, x1, y - 0.02, y + 0.02, z0, z1, lambda k, i: YELLOW if k == 0 and i in (0, 3) else YELLOW if x1 > 0 and k == 1 else None)
    ps.box(P.lo_only, 0.15, 0.19, y - 0.02, y + 0.02, 0.66, 1.0, lambda k, i: None if i == 2 else YELLOW)
    with smooth(P.md):
        for B, n in ((P.md_only, 4), (P.hi, 6)):
            rtube(B, [(-0.33, y, 0), (-0.33, y, 0.84), (0.03, y, 0.84), (0.03, y, 0.66)], 0.022, n, YELLOW, side=(0, 1, 0))
            rtube(B, [(0.17, y, 0.66), (0.17, y, 1.0), (0.17, 0, 1.0)], 0.022, n, YELLOW)
        for B, n in ((P.md_only, 8), (P.hi, 14)):                                              # the regulator: a flat can with a bonnet
            ycyl(B, -0.15, 0.84, 0.095, y + 0.027, y - 0.03, BOX_GREY, n, caps=(True, True))
            ycyl(B, -0.15, 0.84, 0.04, y - 0.03, y - 0.1, BOX_GREY_DK, n)
        for x in (0.03, 0.17):
            ps.cyl(P.hi, x, y, [(0.034, 0.65), (0.034, 0.70)], GALV, n=8)                        # union nuts
        for x, z in ((-0.33, 0.84), (0.17, 1.0)):
            ps.cyl(P.hi, x, y, [(0.03, z - 0.07), (0.03, z - 0.045)], YELLOW, n=8, caps=(True, True))
    ps.box(P.hi, -0.365, -0.295, y - 0.035, y + 0.035, 0.36, 0.43, BOX_GREY_DK, bottom=True)     # shut-off valve
    ps.box(P.hi, -0.34, -0.32, y - 0.05, y - 0.035, 0.35, 0.47, CAP_RED, bottom=True)
    plate(P.md, 0.02, 0.18, 0.44, 0.54, y - 0.134, WHITE)                                      # index
    plate(P.hi, 0.035, 0.165, 0.495, 0.525, y - 0.137, BLACK)
    for x in (0.06, 0.1, 0.14):
        disc(P.hi, (x, y - 0.137, 0.465), 0.014, 8, BLACK)
    for z in (0.33, 0.56):                                                                    # seams of the case
        plate(P.hi, -0.07, 0.27, z - 0.006, z + 0.006, y - 0.1335, BOX_GREY_DK)
    wbox(P.hi, 0.11, 0.23, -0.01, 0.94, 1.05, GALV)


def wall_horn(P):
    """Fire alarm horn with strobe 0.13 x 0.15 m: red box on a red back box, slotted horn, clear flash lens."""
    wbox(P.lo, -0.065, 0.065, -0.05, 0, 0.15, CAP_RED)
    ps.solid(P.lo, [[(-0.05, -0.05, z0), (0.05, -0.05, z0), (0.05, -0.05, z1), (-0.05, -0.05, z1)] if k == 0 else
                    [(-0.035, -0.078, z0 + 0.008), (0.035, -0.078, z0 + 0.008), (0.035, -0.078, z1 - 0.008), (-0.035, -0.078, z1 - 0.008)]
                    for k in (0, 1) for z0, z1 in ((0.095, 0.138),)], WHITE)
    plate(P.md_only, -0.045, 0.045, 0.015, 0.08, -0.054, CAP_RED_DK)
    for k in range(5):
        plate(P.hi, -0.045, 0.045, 0.016 + 0.0135 * k, 0.0235 + 0.0135 * k, -0.0535, BLACK_DK)
    plate(P.hi, -0.012, 0.012, 0.109, 0.124, -0.0815, LENS_DK)                                 # the flash tube
    for x in (-0.057, 0.057):
        for z in (0.008, 0.142):
            disc(P.hi, (x, -0.0535, z), 0.004, 6, GALV)
    wbox(P.hi, -0.072, 0.072, -0.02, 0.004, 0.146, CAP_RED_DK)


PIVOTS = ["wall_light", "camera_dome", "hose_connection", "hose_bib", "wall_vent", "downspout", "meter_box", "gas_meter", "wall_horn"]
KINDS = {f.__name__: f for f in (lid_square, valve_cap, trench_drain, irrigation_box, tree_grate, mat_grille, wall_light, camera_dome,
                                 hose_connection, hose_bib, wall_vent, downspout, meter_box, gas_meter, wall_horn)}
