"""Courtyard kinds: bench_grey, bench_grey_long, bench_block, bin_twin, bin_single, grit_box, ash_post,
chair_adirondack, table_red. Colours sampled from the survey photos; sizes: refpack/REFS.md. Frame as propkit
(front -Y: the way a sitter faces, or a bin's slot)."""

import propshapes as ps
from props_lamps import hexlook
from props_small import recycling
from propparts import GALV, boards, disc, smooth, slats, tilted_slats

GREY_SLAT, GREY_SLAT_DK = hexlook("8E8E88"), hexlook("7E7E79")   # Science B court benches
GREY_LONG, GREY_LONG_DK = hexlook("85847F"), hexlook("76756F")   # Social Sciences patio benches
LEG = hexlook("4A4C4C")
CONC, CONC_DK = ("white", (0.80, 0.79, 0.76)), ("white", (0.52, 0.51, 0.49))   # Admin west block benches, their joints
PLANK, PLANK_DK = hexlook("6F6760"), hexlook("5F5750")           # their weathered planks
GRIT, GRIT_DK = hexlook("E8B92A"), hexlook("C79A1E")
ASH_BLACK = hexlook("2E2F31")
ADIR, ADIR_DK = hexlook("C8202A"), hexlook("B01B25")
PATIO_RED, PATIO_RED_DK = hexlook("E0483F"), hexlook("C93D35")


def _slab_bench(P, w, d, n, looks):
    """Grey slat seat, top 0.45 m, on a dark box leg 0.14 m thick at each end (Science B, Social Sciences)."""
    ps.box(P.lo_only, -w, w, -d, d, 0.38, 0.45, looks[0], bottom=True)
    ps.box(P.md_only, -w, w, -d, d, 0.38, 0.45, looks[0], bottom=True)
    boards(P.hi, -w, w, -d, d, 0.4, 0.45, n, 0.012, looks, c=0.006)
    for s in (-1, 1):
        x0, x1 = sorted((s * (w - 0.02), s * (w - 0.16)))
        ps.box(P.lo, x0, x1, -d + 0.02, d - 0.02, 0, 0.385, LEG)
        ps.box(P.hi, x0, x1, -d + 0.015, d - 0.015, 0.384, 0.401, LEG)                          # bearer under the slats


def bench_grey(P):
    """Science B court bench 1.8 m: six grey slats on dark box legs, one wide back board bolted to two flat uprights."""
    looks = (GREY_SLAT, GREY_SLAT_DK)
    _slab_bench(P, 0.9, 0.24, 6, looks)
    a, b = (0.235, 0.58), (0.275, 0.82)
    ps.box(P.lo_only, -0.88, 0.88, 0.22, 0.27, 0.5, 0.82, GREY_SLAT, bottom=True)
    tilted_slats(P.md, -0.88, 0.88, a, b, 0.045, 1, 0, looks)
    for x in (-0.62, 0.62):
        tilted_slats(P.md, x - 0.06, x + 0.06, (0.255, 0.38), (0.315, 0.79), 0.02, 1, 0, (LEG,))   # upright behind the board
        for dx in (-0.025, 0.025):
            for z in (0.65, 0.75):
                disc(P.hi, (x + dx, 0.23 + (z - 0.58) / 6, z), 0.01, 6, LEG, v=(0, 0.164, 0.986))


def bench_grey_long(P):
    """Social Sciences patio bench 2.4 m, backless: seven grey slats on dark box legs."""
    _slab_bench(P, 1.2, 0.27, 7, (GREY_LONG, GREY_LONG_DK))


def bench_block(P):
    """Block bench 2.0 m: a row of three light precast blocks 0.38 m tall under weathered planks that overhang 5 cm."""
    ps.box(P.lo, -0.95, 0.95, -0.25, 0.25, 0, 0.385, CONC)
    ps.box(P.lo_only, -1.0, 1.0, -0.3, 0.3, 0.38, 0.45, PLANK, bottom=True)
    ps.box(P.md_only, -1.0, 1.0, -0.3, 0.3, 0.38, 0.45, PLANK, bottom=True)
    boards(P.hi, -1.0, 1.0, -0.3, 0.3, 0.41, 0.45, 6, 0.012, (PLANK, PLANK_DK, hexlook("787068")), c=0.006)
    for x in (-0.8, -0.27, 0.27, 0.8):
        ps.box(P.hi, x - 0.035, x + 0.035, -0.28, 0.28, 0.384, 0.411, LEG, bottom=True)          # bearers in the shadow gap
        for k in range(6):
            disc(P.hi, (x, -0.251 + 0.1005 * k, 0.4525), 0.008, 5, GALV, v=(0, 1, 0))
    for x in (-0.32, 0.32):                                                                   # joints between the blocks
        for y0, y1 in ((-0.254, -0.248), (0.248, 0.254)):
            ps.box(P.hi, x - 0.006, x + 0.006, y0, y1, 0, 0.38, CONC_DK)


def bin_twin(P):
    """Yamnuska waste station: two bays of the campus station side by side, 1.3 m, each under its own grey lid."""
    recycling(P, 1.3, ("landfill", "beverage"), lids=2)


def bin_single(P):
    """Taylor Institute door bin: one bay of the campus station."""
    recycling(P, 0.62, ("landfill",))


def grit_box(P):
    """Yellow plastic sand / grit box 0.9 x 0.7 m: a tub narrowing to the ground with moulded ribs, an overhanging lid
    sloping to the front (0.62 m at the back), a dark latch and two hinges."""
    ring = lambda w, y0, y1, z0, z1: [(-w, y0, z0), (w, y0, z0), (w, y1, z1), (-w, y1, z1)]
    ps.solid(P.lo, [ring(0.39, -0.28, 0.29, 0, 0), ring(0.43, -0.32, 0.33, 0.44, 0.44)], GRIT)
    ps.solid(P.lo, [ring(0.45, -0.35, 0.35, 0.42, 0.42), ring(0.45, -0.35, 0.35, 0.47, 0.53), ring(0.38, -0.27, 0.28, 0.54, 0.62)], GRIT,
             caps=(True, True))
    for x in (-0.2, 0.0, 0.2):                                                                # ribs on the tub, a panel on the lid
        ps.solid(P.hi, [[(x - 0.03, -0.292, 0.02), (x + 0.03, -0.292, 0.02), (x + 0.03, -0.27, 0.02), (x - 0.03, -0.27, 0.02)],
                        [(x - 0.03, -0.329, 0.42), (x + 0.03, -0.329, 0.42), (x + 0.03, -0.3, 0.42), (x - 0.03, -0.3, 0.42)]], GRIT_DK)
    top = ring(0.38, -0.27, 0.28, 0.54, 0.62)
    ps.patch(P.hi, top, 0.1, 0.9, 0.14, 0.86, GRIT_DK, off=0.003)
    ps.patch(P.hi, top, 0.12, 0.88, 0.17, 0.83, GRIT, off=0.006)
    ps.box(P.hi, -0.06, 0.06, -0.375, -0.34, 0.385, 0.46, hexlook("3A3A3A"), bottom=True)      # latch
    for x in (-0.25, 0.25):
        ps.box(P.hi, x - 0.05, x + 0.05, 0.34, 0.365, 0.4, 0.5, hexlook("3A3A3A"), bottom=True)  # hinges


def ash_post(P):
    """Smokers' post 1.0 m: a black bottle, round foot 0.3 m across, narrow neck, head with a ring of holes under its cap."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.15, 0.35), (0.05, 0.6), (0.06, 1.0)], ASH_BLACK, n=5)
    prof = [(0.15, 0), (0.155, 0.03), (0.155, 0.3), (0.14, 0.38), (0.1, 0.46), (0.06, 0.54), (0.045, 0.62), (0.045, 0.85),
            (0.065, 0.87), (0.065, 0.96), (0.05, 0.99), (0.015, 1.0)]
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [prof[i] for i in (0, 2, 4, 6, 7, 8, 9, 11)], ASH_BLACK, n=8)
        ps.cyl(P.hi, 0, 0, prof, ASH_BLACK, n=16)
        ps.cyl(P.hi, 0, 0, [(0.158, 0.31), (0.158, 0.322)], hexlook("1C1D1F"), n=16, caps=(True, True))   # seam of the canister
    for s in (-1, 1):
        disc(P.hi, (0, s * 0.0665, 0.915), 0.013, 6, hexlook("0F1011"), u=(-s, 0, 0))


def chair_adirondack(P):
    """Red adirondack chair 0.75 x 0.9 x 0.95 m: contoured slat seat sloping back, five fanned back boards with an arched top,
    wide flat arms on the front legs, side stringers running back to the ground."""
    seat = [(-0.3, -0.38, 0.36), (0.3, -0.38, 0.36), (0.3, 0.2, 0.26), (-0.3, 0.2, 0.26)]
    for B in (P.lo_only, P.md_only):
        ps.solid(B, [seat, [(x, y, z + 0.03) for x, y, z in seat]], ADIR, caps=(True, True))
        tilted_slats(B, -0.28, 0.28, (0.17, 0.28), (0.46, 0.93), 0.03, 1, 0, (ADIR,))
    for k in range(6):                                                                        # seat slats, the front one rolled over
        y = -0.385 + 0.098 * k
        z = 0.385 - 0.1 * k / 5 - (0.012 if k == 0 else 0)
        ps.box(P.hi, -0.3, 0.3, y, y + 0.085, z - 0.022, z, (ADIR, ADIR_DK)[k % 2], bottom=True)
    foot = (0.17, 0.27)
    dy, dz = 0.406, 0.914                                                                     # along the back, unit
    for k in range(5):
        u0, u1 = (k - 2) * 0.092, (k - 2) * 0.122                                              # narrower at the seat: a fan
        ln = 0.7 - 0.028 * (k - 2) ** 2
        top = lambda s, u, e: (u, foot[0] + dy * (s - e), foot[1] + dz * (s - e))
        e0, e1 = (0.03 if k < 2 else 0.012), (0.03 if k > 2 else 0.012)
        q = [(u0 - 0.041, *foot), (u0 + 0.041, *foot), top(ln, u1 + 0.055, e1), top(ln, u1, 0), top(ln, u1 - 0.055, e0)]
        ps.solid(P.hi, [q, [(x, y + 0.02 * dz, z - 0.02 * dy) for x, y, z in q]], (ADIR, ADIR_DK)[k % 2], caps=(True, True))
    for s in (-1, 1):
        a0, a1 = sorted((s * 0.27, s * 0.4))
        ps.box(P.lo_only, a0, a1, -0.42, 0.3, 0, 0.58, ADIR)                                   # side: arm and legs in one
        ps.box(P.md_only, a0, a1, -0.45, 0.33, 0.55, 0.575, ADIR, bottom=True)                  # arm
        arm = lambda z: [(s * x, y, z) for x, y in ((0.28, -0.42), (0.3, -0.45), (0.4, -0.45), (0.42, -0.42), (0.42, -0.15), (0.36, 0.33), (0.29, 0.33))]
        ps.solid(P.hi, [arm(0.553), arm(0.575)], ADIR, caps=(True, True))
        x0, x1 = sorted((s * 0.305, s * 0.33))
        ps.box(P.md, x0, x1, -0.4, -0.3, 0, 0.553, ADIR)                                        # front leg
        ps.solid(P.md, [[(x, -0.39, z) for x, z in ((x0 - s * 0.027, 0.24), (x1 - s * 0.027, 0.24), (x1 - s * 0.027, 0.355), (x0 - s * 0.027, 0.355))],
                        [(x, 0.44, z) for x, z in ((x0 - s * 0.027, 0), (x1 - s * 0.027, 0), (x1 - s * 0.027, 0.1), (x0 - s * 0.027, 0.1))]], ADIR_DK,
                 caps=(True, True))                                                            # stringer to the ground at the back
        ps.box(P.hi, *sorted((s * 0.285, s * 0.31)), 0.27, 0.33, 0.2, 0.553, ADIR_DK)            # arm support behind
        disc(P.hi, (s * 0.334, -0.35, 0.3), 0.011, 6, GALV, u=(0, s, 0))
    ps.box(P.hi, -0.33, 0.33, 0.33, 0.355, 0.5, 0.553, ADIR_DK, bottom=True)                    # crosspiece behind the back


def _folding_chair(P, s):
    """Red folding patio chair at the long side s (-1 front, 1 back), facing the table: slat seat and back on crossed legs."""
    y = lambda d: s * (0.52 + d)                                                              # d: metres away from the table
    seat = sorted((y(0.02), y(0.42)))
    ps.box(P.lo_only, -0.21, 0.21, *seat, 0.0, 0.45, PATIO_RED)
    ps.box(P.md_only, -0.21, 0.21, *seat, 0.43, 0.45, PATIO_RED, bottom=True)
    slats(P.hi, -0.2, 0.2, *seat, 0.432, 0.448, 7, 0.014, (PATIO_RED, PATIO_RED_DK))
    ps.box(P.lo_only, -0.21, 0.21, *sorted((y(0.42), y(0.46))), 0.45, 0.85, PATIO_RED)
    ps.box(P.md_only, -0.21, 0.21, *sorted((y(0.44), y(0.46))), 0.55, 0.85, PATIO_RED, bottom=True)
    for k in range(5):
        z = 0.56 + 0.062 * k
        d = 0.43 + 0.07 * k / 5
        ps.box(P.hi, -0.2, 0.2, *sorted((y(d), y(d + 0.012))), z, z + 0.045, (PATIO_RED, PATIO_RED_DK)[k % 2], bottom=True)
    for x in (-0.205, 0.205):
        ps.tube(P.md, [(y(0.05), 0), (y(0.4), 0.44), (y(0.5), 0.87)], 0.022, PATIO_RED, x=x, caps=(False, True))   # front foot to the back's top
        ps.tube(P.md, [(y(0.44), 0), (y(0.03), 0.44)], 0.02, PATIO_RED_DK, x=x * 0.9)


def table_red(P):
    """Social Sciences patio set: red sheet-metal table 1.6 x 0.8 m on two round pedestals, a red folding slat chair at each long side."""
    sq = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    ps.box(P.lo_only, -0.8, 0.8, -0.4, 0.4, 0.72, 0.745, PATIO_RED)
    ps.box(P.md, -0.8, 0.8, -0.4, 0.4, 0.72, 0.745, PATIO_RED, bottom=True)
    ps.solid(P.hi, [sq(0.8, 0.4, 0.745), sq(0.785, 0.385, 0.752)], PATIO_RED)                     # rolled edge
    ps.box(P.lo_only, -0.05, 0.05, -0.05, 0.05, 0, 0.71, PATIO_RED)
    for x in (-0.45, 0.45):
        with smooth(P.md):
            ps.cyl(P.md_only, x, 0, [(0.2, 0), (0.035, 0.03), (0.035, 0.72)], PATIO_RED, n=6, caps=(False, False))
            ps.cyl(P.hi, x, 0, [(0.23, 0), (0.23, 0.012), (0.05, 0.03), (0.035, 0.06), (0.035, 0.69), (0.12, 0.719)], PATIO_RED, n=14,
                   caps=(False, False))
    for s in (-1, 1):
        _folding_chair(P, s)
