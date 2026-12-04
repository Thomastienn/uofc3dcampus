"""Courtyard kinds: bench_grey, bench_grey_long, bench_block, bin_twin, bin_single, grit_box, ash_post,
chair_adirondack, table_red. Colours sampled from the survey photos; sizes: refpack/REFS.md. Frame as propkit
(front -Y: the way a sitter faces, or a bin's slot)."""

import propshapes as ps
from props_lamps import hexlook
from propparts import slats, tilted_slats

GREY_SLAT, GREY_SLAT_DK = hexlook("8E8E88"), hexlook("7E7E79")   # Science B court benches
GREY_LONG, GREY_LONG_DK = hexlook("7A7A78"), hexlook("6C6C6A")   # Social Sciences patio benches
LEG = hexlook("4A4C4C")
CONC = ("white", (0.80, 0.79, 0.76))                             # Admin west block benches
WALNUT, WALNUT_DK = hexlook("6B4C36"), hexlook("5A3F2D")
BIN, BIN_DK, BIN_CAP = hexlook("2A2C2E"), hexlook("1C1D1F"), hexlook("B5B2AA")
GRIT = hexlook("E8C23A")
ASH_BLACK = hexlook("2E2F31")
ADIR = hexlook("C8202A")
PATIO_RED = hexlook("E0483F")


def bench_grey(P):
    """Science B court bench 1.8 m: grey composite slats, seat and a back, on dark steel side frames."""
    looks = (GREY_SLAT, GREY_SLAT_DK)
    ps.box(P.lo_only, -0.9, 0.9, -0.25, 0.2, 0.42, 0.46, GREY_SLAT, bottom=True)
    ps.box(P.lo_only, -0.9, 0.9, 0.2, 0.25, 0.5, 0.85, GREY_SLAT, bottom=True)
    ps.box(P.md_only, -0.9, 0.9, -0.25, 0.2, 0.42, 0.46, GREY_SLAT, bottom=True)
    tilted_slats(P.md_only, -0.9, 0.9, (0.2, 0.5), (0.26, 0.86), 0.03, 1, 0, looks)
    slats(P.hi, -0.9, 0.9, -0.25, 0.2, 0.42, 0.46, 4, 0.02, looks)
    tilted_slats(P.hi, -0.9, 0.9, (0.2, 0.5), (0.26, 0.86), 0.03, 3, 0.03, looks)
    for x in (-0.72, 0.72):
        ps.box(P.lo_only, x - 0.03, x + 0.03, -0.2, 0.2, 0, 0.43, LEG)
        ps.tube(P.md, [(-0.2, 0), (-0.2, 0.42), (0.2, 0.42), (0.2, 0)], 0.05, LEG, x=x, caps=(False, False))
        ps.tube(P.md, [(0.2, 0.42), (0.24, 0.84)], 0.04, LEG, x=x, caps=(False, True))


def bench_grey_long(P):
    """Social Sciences patio bench 2.4 m, backless: four wide grey slats on two dark frames."""
    ps.box(P.lo_only, -1.2, 1.2, -0.22, 0.22, 0.42, 0.46, GREY_LONG, bottom=True)
    ps.box(P.md_only, -1.2, 1.2, -0.22, 0.22, 0.42, 0.46, GREY_LONG, bottom=True)
    slats(P.hi, -1.2, 1.2, -0.22, 0.22, 0.42, 0.46, 4, 0.015, (GREY_LONG, GREY_LONG_DK))
    for x in (-0.95, 0.95):
        ps.box(P.lo_only, x - 0.03, x + 0.03, -0.18, 0.18, 0, 0.43, LEG)
        ps.tube(P.md, [(-0.18, 0), (-0.18, 0.42), (0.18, 0.42), (0.18, 0)], 0.05, LEG, x=x, caps=(False, False))


def bench_block(P):
    """Block bench 2.0 m: light precast concrete base 0.38 m tall under a walnut slat top that overhangs 5 cm."""
    for B in (P.lo_only, P.md):
        ps.box(B, -0.95, 0.95, -0.25, 0.25, 0, 0.39, CONC)
    ps.box(P.lo_only, -1.0, 1.0, -0.3, 0.3, 0.38, 0.45, WALNUT, bottom=True)
    ps.box(P.md_only, -1.0, 1.0, -0.3, 0.3, 0.38, 0.45, WALNUT, bottom=True)
    slats(P.hi, -1.0, 1.0, -0.3, 0.3, 0.38, 0.45, 5, 0.012, (WALNUT, WALNUT_DK))


def _bin(P, x):
    """One black slatted bin module 0.6 x 0.5 x 0.9 m under a grey cap with a dark slot on the front."""
    ps.box(P.lo, x - 0.3, x + 0.3, -0.25, 0.25, 0, 0.89, BIN)
    ps.box(P.lo, x - 0.32, x + 0.32, -0.27, 0.27, 0.88, 0.95, BIN_CAP, bottom=True)
    ps.box(P.md, x - 0.18, x + 0.18, -0.275, -0.265, 0.9, 0.93, BIN_DK)           # slot on the cap front
    for k in range(5):                                                            # vertical slat grooves
        u = x - 0.24 + k * 0.12
        ps.box(P.hi, u - 0.012, u + 0.012, -0.262, -0.246, 0.08, 0.82, BIN_DK)


def bin_twin(P):
    """Yamnuska twin waste bin: two slatted modules side by side, 1.3 m."""
    _bin(P, -0.33)
    _bin(P, 0.33)


def bin_single(P):
    """Taylor Institute door bin: one slatted module."""
    _bin(P, 0)


def grit_box(P):
    """Yellow sand / grit box 0.9 x 0.7 m: a box 0.5 m tall with a lid sloping down to the front (0.6 m at the back)."""
    sec = lambda x: [(x, -0.35, 0), (x, 0.35, 0), (x, 0.35, 0.6), (x, -0.35, 0.5)]
    ps.solid(P.lo, [sec(-0.45), sec(0.45)], GRIT, caps=(True, True))
    ps.box(P.md, -0.46, 0.46, -0.37, 0.37, 0.48, 0.5, GRIT, bottom=True)          # lid lip
    ps.box(P.hi, -0.1, 0.1, -0.39, -0.34, 0.43, 0.475, hexlook("3A3A3A"))          # latch


def ash_post(P):
    """Ash post: a black cylinder 1.0 m tall, 0.25 m across, domed top."""
    ps.cyl(P.lo_only, 0, 0, [(0.125, 0), (0.125, 0.95), (0.06, 1.0)], ASH_BLACK, n=5)
    for B, n in ((P.md_only, 8), (P.hi, 12)):
        ps.cyl(B, 0, 0, [(0.125, 0), (0.125, 0.92), (0.11, 0.97), (0.06, 1.0), (0.02, 1.01)], ASH_BLACK, n=n)


def chair_adirondack(P):
    """Red adirondack chair 0.75 x 0.9 x 0.95 m: seat sloping back, raked back, flat wide arms."""
    seat = [(x, y, z) for x, y, z in ((-0.3, -0.38, 0.38), (0.3, -0.38, 0.38), (0.3, 0.2, 0.3), (-0.3, 0.2, 0.3))]
    ps.solid(P.lo, [seat, [(x, y, z + 0.04) for x, y, z in seat]], ADIR, caps=(True, True))
    tilted_slats(P.lo_only, -0.3, 0.3, (0.2, 0.3), (0.48, 0.95), 0.03, 1, 0, (ADIR,))
    tilted_slats(P.md_only, -0.3, 0.3, (0.2, 0.3), (0.48, 0.95), 0.03, 1, 0, (ADIR,))
    for k in range(5):                                                            # five back boards, fanned top
        x = -0.24 + k * 0.12
        tilted_slats(P.hi, x - 0.05, x + 0.05, (0.2, 0.3), (0.48 + 0.02 * (2 - abs(k - 2)), 0.95), 0.03, 1, 0, (ADIR,))
    for s in (-1, 1):
        a0, a1 = sorted((s * 0.3, s * 0.42))
        ps.box(P.lo_only, a0, a1, -0.42, 0.3, 0, 0.58, ADIR)                      # side: arm and legs in one
        ps.box(P.md, a0, a1, -0.42, 0.3, 0.55, 0.58, ADIR, bottom=True)            # arm
        x0, x1 = sorted((s * 0.305, s * 0.345))
        ps.box(P.md, x0, x1, -0.4, -0.34, 0, 0.56, ADIR)                           # front leg
        ps.box(P.md, x0, x1, 0.14, 0.2, 0, 0.56, ADIR)                             # back leg, up to the arm


def table_red(P):
    """Social Sciences patio set: red table 1.6 x 0.8 m on four legs, a red slatted chair at each long side."""
    ps.box(P.md, -0.8, 0.8, -0.4, 0.4, 0.71, 0.75, PATIO_RED, bottom=True)
    ps.box(P.lo_only, -0.8, 0.8, -0.4, 0.4, 0.71, 0.75, PATIO_RED)                 # lo: top on one post
    ps.box(P.lo_only, -0.05, 0.05, -0.05, 0.05, 0, 0.71, PATIO_RED)
    for x in (-0.74, 0.74):
        for y in (-0.34, 0.34):
            ps.box(P.md, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, 0.72, PATIO_RED)
    for s in (-1, 1):                                                             # chairs face the table
        y0, y1 = (0.55, 0.95) if s > 0 else (-0.95, -0.55)
        yb = y1 if s > 0 else y0
        ps.box(P.md, -0.22, 0.22, y0, y1, 0.43, 0.46, PATIO_RED, bottom=True)
        ps.box(P.md, -0.22, 0.22, yb - 0.02, yb + 0.02, 0.45, 0.85, PATIO_RED, bottom=True)
        ps.box(P.lo_only, -0.22, 0.22, y0, y1, 0, 0.46, PATIO_RED)                 # lo: solid seat and back
        ps.box(P.lo_only, -0.22, 0.22, yb - 0.02, yb + 0.02, 0.46, 0.85, PATIO_RED)
        for x in (-0.2, 0.2):
            for y in (y0 + 0.02, y1 - 0.02):
                ps.box(P.md, x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0, 0.44, PATIO_RED)
