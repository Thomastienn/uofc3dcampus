"""Seating kinds: bench, bench_backless, picnic_table, shelter_bench, patio_table, lounger, beach_umbrella. Sizes and looks: refpack/REFS.md.
Frame as propkit (front -Y: the way a sitter faces)."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, GALV, RED, SH_FRAME, WHITE, WOOD, WOOD_DK, boards, disc, rtube, slats, smooth, tilted_slats

FRAME_X = (-0.75, 0.75)
BACK = ((0.203, 0.569), (0.271, 0.892))       # back boards: lower and upper edge (y, z), in front of the frame upright
WOOD_LT = ("white", (0.82, 0.62, 0.43))       # third plank tone, so a row of boards does not read as one sheet
TONES = (WOOD, WOOD_DK, WOOD_LT)


def _side_plate(B, x, pts, look, t=0.05):
    """Lo stand-in for a side frame: a convex (y, z) outline extruded t along X, no face on the ground."""
    ring = lambda xx: [(xx, y, z) for y, z in pts]
    ps.solid(B, [ring(x - t / 2), ring(x + t / 2)], lambda k, i: None if i == 0 else look, caps=(True, True))


def _bench(P, back):
    """Campus bench 1.8 m: wooden boards on two black steel frames, seat top 0.46 m; with `back` a three-board back
    leaning 10 degrees and armrests (south courtyard), without it heavier planks (Swann Mall). Carriage bolts hold every board."""
    seat_z = (0.42, 0.46) if back else (0.42, 0.47)
    outline = [(-0.22, 0), (0.2, 0), (0.34, 0.9), (0.29, 0.9), (-0.22, 0.42)] if back else \
        [(-0.22, 0), (0.2, 0), (0.2, 0.43), (-0.22, 0.43)]
    ps.box(P.lo_only, -0.9, 0.9, -0.24, 0.22, *seat_z, WOOD, bottom=True)
    for x in FRAME_X:
        _side_plate(P.lo_only, x, outline, BLACK)
    ps.box(P.md_only, -0.9, 0.9, -0.24, 0.22, *seat_z, WOOD, bottom=True)
    n = 5 if back else 3
    boards(P.hi, -0.9, 0.9, -0.24, 0.22, *seat_z, n, 0.014, TONES, c=0.008)
    if back:
        tilted_slats(P.lo_only, -0.9, 0.9, *BACK, 0.03, 1, 0)
        tilted_slats(P.md_only, -0.9, 0.9, *BACK, 0.03, 1, 0)
        tilted_slats(P.hi, -0.9, 0.9, *BACK, 0.03, 3, 0.025, TONES)
    w = 0.46 / n
    for x in FRAME_X:
        for k in range(n):
            disc(P.hi, (x, -0.24 + w * (k + 0.5), seat_z[1] + 0.003), 0.011, 6, GALV, v=(0, 1, 0))
        if back:
            for k in range(3):                                                            # bolts on the back boards' faces
                t = (k + 0.5) / 3
                y, z = (p + (q - p) * t for p, q in zip(*BACK))
                disc(P.hi, (x, y - 0.004, z), 0.011, 6, GALV, v=(0, 0.206, 0.979))
            ps.tube(P.md_only, [(-0.2, 0), (-0.2, 0.40), (0.18, 0.40), (0.24, 0.50), (0.32, 0.88)], 0.05, BLACK, x=x, caps=(False, True))
            ps.tube(P.md_only, [(0.18, 0), (0.18, 0.42)], 0.045, BLACK, x=x)
            with smooth(P.hi):                                                            # bent tube frame, one sweep
                rtube(P.hi, [(x, y, z) for y, z in ((-0.22, 0.01), (-0.2, 0.34), (-0.17, 0.39), (-0.1, 0.4), (0.12, 0.4), (0.19, 0.43),
                                                    (0.23, 0.5), (0.32, 0.9))], 0.024, 6, BLACK, caps=(False, True))
                rtube(P.hi, [(x, y, z) for y, z in ((0.27, 0.01), (0.2, 0.3), (0.17, 0.4))], 0.022, 6, BLACK)
                xa = x + (0.03 if x > 0 else -0.03)
                rtube(P.hi, [(xa, y, z) for y, z in ((-0.2, 0.39), (-0.225, 0.58), (-0.2, 0.635), (-0.14, 0.655), (0.27, 0.655))], 0.018, 6,
                      BLACK, caps=(True, True))
            ps.box(P.hi, xa - 0.03, xa + 0.03, -0.17, 0.2, 0.668, 0.69, WOOD_DK, bottom=True)       # wooden arm pad
        else:
            ps.tube(P.md, [(-0.2, 0), (-0.2, 0.40), (0.2, 0.40), (0.2, 0)], 0.05, BLACK, x=x)
        for y in ((-0.22, 0.27) if back else (-0.2, 0.2)):
            ps.box(P.hi, x - 0.045, x + 0.045, y - 0.05, y + 0.05, 0, 0.012, BLACK)          # foot pads
            disc(P.hi, (x + 0.032, y - 0.032, 0.015), 0.009, 5, GALV, v=(0, 1, 0))
    if not back:                                                                         # stretcher between the frames
        ps.box(P.hi, -0.74, 0.74, -0.02, 0.02, 0.37, 0.41, BLACK, bottom=True)


def bench(P):
    _bench(P, True)


def bench_backless(P):
    _bench(P, False)


def _strut(B, x, a, b, t, look):
    """Slanted square leg in the YZ plane at x from a (y, z) on the ground to b, with horizontal ends."""
    sq = lambda y, z: [(x - t / 2, y - t * 0.65, z), (x + t / 2, y - t * 0.65, z), (x + t / 2, y + t * 0.65, z),
                       (x - t / 2, y + t * 0.65, z)]
    ps.solid(B, [sq(*a), sq(*b)], look, caps=(False, False))


def picnic_table(P):
    """Wooden picnic table: 1.8 m top at 0.76 m, two boards a side at 0.46 m, A-frame legs, seat bearers, long braces, bolts."""
    ps.box(P.lo_only, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, WOOD, bottom=True)
    for s in (-1, 1):
        ps.box(P.lo_only, -0.9, 0.9, *sorted((s * 0.34, s * 0.71)), 0.42, 0.46, WOOD, bottom=True)
        ps.box(P.md_only, -0.9, 0.9, *sorted((s * 0.45, s * 0.71)), 0.42, 0.46, WOOD, bottom=True)
        boards(P.hi, -0.9, 0.9, *sorted((s * 0.45, s * 0.71)), 0.42, 0.46, 2, 0.015, (WOOD_LT, WOOD))
    ps.box(P.md_only, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, WOOD, bottom=True)
    boards(P.hi, -0.9, 0.9, -0.38, 0.38, 0.71, 0.76, 5, 0.012, TONES)
    for x in (-0.65, 0.65):
        for s in (-1, 1):
            _strut(P.lo_only, x, (s * 0.72, 0), (s * 0.12, 0.73), 0.07, lambda k, i: WOOD_DK if i in (1, 3) else None)
            _strut(P.md, x, (s * 0.72, 0), (s * 0.12, 0.73), 0.07, WOOD_DK)
            for y in (0.505, 0.645):                                                          # carriage bolts in the seats
                disc(P.hi, (x, s * y, 0.463), 0.012, 6, GALV, v=(0, 1, 0))
        for k in range(5):
            disc(P.hi, (x, -0.304 + 0.152 * k, 0.763), 0.012, 6, GALV, v=(0, 1, 0))
        out = 1 if x > 0 else -1
        for y, z in ((-0.44, 0.39), (0.44, 0.39), (-0.2, 0.69), (0.2, 0.69)):                 # leg bolts on the outside
            disc(P.hi, (x + out * 0.039, y, z), 0.018, 6, GALV, u=(0, out, 0))
        ps.box(P.md, x - 0.03, x + 0.03, -0.75, 0.75, 0.36, 0.425, WOOD_DK, bottom=True)    # seat bearer
        ps.box(P.md, x - 0.03, x + 0.03, -0.36, 0.36, 0.66, 0.715, WOOD_DK, bottom=True)    # top cleat
        a, b = sorted((x, x * 0.12))                                                          # long brace up to the top's middle
        za, zb = (0.42, 0.7) if x < 0 else (0.7, 0.42)
        ps.solid(P.hi, [[(a, y, za + dz) for y, dz in ((-0.035, -0.03), (0.035, -0.03), (0.035, 0.03), (-0.035, 0.03))],
                        [(b, y, zb + dz) for y, dz in ((-0.035, -0.03), (0.035, -0.03), (0.035, 0.03), (-0.035, 0.03))]], WOOD_DK)


SEAT_GREY = ("white", (0.50, 0.53, 0.54))     # grey seat of the terminal shelter


def shelter_bench(P):
    """Bench inside a bus shelter (bus_shelter), drawn at the shelter's origin as viewer/src/map/ground/dressing.ts:
    2.2 x 0.4 m grey seat 0.49 m high in front of the back glass (y 0.25..0.65) with a rolled front edge, on two steel pedestals."""
    ps.box(P.lo_only, -1.1, 1.1, 0.25, 0.65, 0.41, 0.49, SEAT_GREY, bottom=True)
    ps.box(P.md_only, -1.1, 1.1, 0.25, 0.65, 0.44, 0.49, SEAT_GREY, bottom=True)
    prof = [(0.65, 0.455), (0.65, 0.485), (0.45, 0.475), (0.3, 0.49), (0.265, 0.48), (0.25, 0.455), (0.255, 0.42), (0.27, 0.42), (0.285, 0.455)]
    rings = [[(x, y, z) for y, z in prof] for x in (-1.1, 1.1)]
    with smooth(P.hi):
        ps.solid(P.hi, rings, SEAT_GREY, caps=(False, False))
    for x, s in ((-1.1, -1), (1.1, 1)):                                                        # end plates
        ps.box(P.hi, *sorted((x, x + s * 0.012)), 0.245, 0.655, 0.415, 0.495, SH_FRAME, bottom=True)
    for k in range(10):                                                                       # drain slots
        x = -0.99 + 0.22 * k
        ps.face(P.hi, [(x - 0.07, 0.36, 0.488), (x + 0.07, 0.36, 0.488), (x + 0.07, 0.375, 0.488), (x - 0.07, 0.375, 0.488)], BLACK_DK, (0, 0, 1))
        ps.face(P.hi, [(x - 0.07, 0.53, 0.484), (x + 0.07, 0.53, 0.484), (x + 0.07, 0.545, 0.484), (x - 0.07, 0.545, 0.484)], BLACK_DK, (0, 0, 1))
    for x in (-0.8, 0.8):
        ps.box(P.lo, x - 0.03, x + 0.03, 0.38, 0.52, 0, 0.42, SH_FRAME)
        ps.box(P.hi, x - 0.03, x + 0.03, 0.29, 0.64, 0.415, 0.455, SH_FRAME, bottom=True)    # seat bracket
        ps.box(P.hi, x - 0.08, x + 0.08, 0.32, 0.58, 0, 0.012, SH_FRAME)                     # foot plate
        for y in (0.35, 0.55):
            disc(P.hi, (x + 0.055, y, 0.016), 0.012, 6, BLACK_DK, v=(0, 1, 0))


COMPOSITE = ("white", (0.62, 0.62, 0.61))       # grey composite patio furniture (Scurfield Hall)
COMPOSITE_DK = ("white", (0.55, 0.55, 0.54))
COMP = (COMPOSITE, COMPOSITE_DK)


def patio_table(P):
    """Scurfield Hall patio table (Street View 2023, Esri aerial): grey composite top 4.8 x 0.8 m at 0.76 m on three
    leg frames, and a separate 4.8 m backless bench 0.35 m wide each side, seat 0.46 m."""
    ps.box(P.lo_only, -2.4, 2.4, -0.4, 0.4, 0.71, 0.76, COMPOSITE, bottom=True)
    ps.box(P.md_only, -2.4, 2.4, -0.4, 0.4, 0.71, 0.76, COMPOSITE, bottom=True)
    for x0, x1 in ((-2.4, -0.004), (0.004, 2.4)):                                                 # boards butt over the middle frame
        boards(P.hi, x0, x1, -0.4, 0.4, 0.725, 0.76, 6, 0.01, COMP, c=0.005)
    for y0, y1 in ((-0.38, -0.34), (0.34, 0.38)):
        ps.box(P.hi, -2.3, 2.3, y0, y1, 0.66, 0.724, COMPOSITE_DK, bottom=True)                    # apron
    for s in (-1, 1):
        y0, y1 = sorted((s * 0.6, s * 0.95))
        ps.box(P.lo_only, -2.4, 2.4, y0, y1, 0.41, 0.46, COMPOSITE, bottom=True)
        ps.box(P.md_only, -2.4, 2.4, y0, y1, 0.41, 0.46, COMPOSITE, bottom=True)
        for x0, x1 in ((-2.4, -0.004), (0.004, 2.4)):
            boards(P.hi, x0, x1, y0, y1, 0.425, 0.46, 3, 0.01, COMP, c=0.005)
        for x in (-2.0, 0.0, 2.0):
            ps.box(P.md, x - 0.04, x + 0.04, y0 + 0.05, y1 - 0.05, 0, 0.41, COMPOSITE_DK)        # bench leg
            ps.box(P.hi, x - 0.045, x + 0.045, y0 + 0.02, y1 - 0.02, 0.38, 0.426, COMPOSITE_DK, bottom=True)
    for x in (-2.0, 0.0, 2.0):
        ps.box(P.lo_only, x - 0.04, x + 0.04, -0.3, 0.3, 0, 0.71, lambda k, i: COMPOSITE_DK if i in (1, 3) else None)
        ps.box(P.md_only, x - 0.04, x + 0.04, -0.3, 0.3, 0, 0.71, COMPOSITE_DK)                  # table leg frame
        for y in (-0.28, 0.28):
            ps.box(P.hi, x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, 0.724, COMPOSITE_DK)
        for z0, z1 in ((0.12, 0.2), (0.64, 0.722)):
            ps.box(P.hi, x - 0.03, x + 0.03, -0.27, 0.27, z0, z1, COMPOSITE_DK, bottom=True)


def lounger(P):
    """Scurfield Hall patio lounger (Street View 2023, Esri aerial): grey composite reclining chair 2.0 x 0.7 m, flat bed
    at 0.36 m on two side rails, backrest at the +Y end raised to 0.95 m; front -Y is the way the sitter faces."""
    ps.box(P.lo_only, -0.35, 0.35, -1.0, 0.35, 0.3, 0.36, COMPOSITE, bottom=True)
    ps.box(P.md_only, -0.35, 0.35, -1.0, 0.35, 0.3, 0.36, COMPOSITE, bottom=True)
    slats(P.hi, -0.35, 0.35, -1.0, 0.35, 0.33, 0.36, 10, 0.014, COMP)
    for B, n in ((P.lo_only, 1), (P.md_only, 1), (P.hi, 6)):
        tilted_slats(B, -0.35, 0.35, (0.35, 0.36), (0.85, 0.95), 0.03, n, 0.014 if n > 1 else 0, COMP)
    for x in (-0.31, 0.31):
        ps.box(P.lo_only, x - 0.03, x + 0.03, -0.95, 0.8, 0, 0.3, lambda k, i: COMPOSITE_DK if i in (1, 3) else None)
        ps.box(P.md_only, x - 0.03, x + 0.03, -0.95, 0.8, 0, 0.3, COMPOSITE_DK)
        ps.box(P.hi, x - 0.025, x + 0.025, -0.97, 0.8, 0.22, 0.332, COMPOSITE_DK, bottom=True)   # side rail
        for y in (-0.9, 0.73):
            ps.box(P.hi, x - 0.04, x + 0.04, y - 0.045, y + 0.045, 0, 0.222, COMPOSITE_DK)       # legs
        ps.tube(P.hi, [(0.66, 0.3), (0.72, 0.76)], 0.035, COMPOSITE_DK, x=x * 0.9)                # back prop
        tilted_slats(P.hi, x - 0.02, x + 0.02, (0.39, 0.345), (0.875, 0.92), 0.04, 1, 0, (COMPOSITE_DK,))


def beach_umbrella(P):
    """Open beach umbrella 2.1 m (Bermuda Shorts Day, life/seasonal.ts): canopy 2 m across in red and white
    stripes, sagging between its eight ribs over a short valance, on a dark pole; the viewer tints the white stripes per instance."""
    look = lambda k, i: WHITE if i < 0 else (RED, WHITE)[i % 2]
    ps.cyl(P.lo_only, 0, 0, [(1.0, 1.74), (0.03, 2.02)], look, n=8, caps=(True, True))
    ps.cyl(P.md_only, 0, 0, [(1.0, 1.72), (0.6, 1.92), (0.03, 2.03)], look, n=8, caps=(True, True))
    # hi: 24 points a ring, a rib at every third one; gores alternate red and white
    gore = lambda k, i: (RED, WHITE)[(i // 3) % 2]
    ring = lambda r, z, sag: [((r * (1 - sag * (0 if j % 3 == 0 else 1))) * math.cos(math.tau * j / 24),
                              (r * (1 - sag * (0 if j % 3 == 0 else 1))) * math.sin(math.tau * j / 24), z) for j in range(24)]
    prof = [(1.0, 1.66, 0.03), (1.0, 1.74, 0.03), (0.78, 1.87, 0.02), (0.45, 1.975, 0.01), (0.03, 2.03, 0)]
    with smooth(P.hi, angle=40):
        ps.solid(P.hi, [ring(*p) for p in prof], gore)
    inner = [ring(r - 0.012, z - 0.012, s) for r, z, s in prof[:-1]] + [ring(0.03, 2.01, 0)]
    for k, (a, b) in enumerate(zip(inner, inner[1:])):                                            # underside
        for i in range(24):
            q = [a[i], a[(i + 1) % 24], b[(i + 1) % 24], b[i]]
            m = [sum(c) / 4 for c in zip(*q)]
            ps.face(P.hi, q, gore(k, i), (-m[0], -m[1], -0.3 if k else 0))
    for j in range(8):                                                                         # stretchers up to the ribs
        c, s = math.cos(math.tau * j / 8), math.sin(math.tau * j / 8)
        rtube(P.hi, [(0.03 * c, 0.03 * s, 1.55), (0.6 * c, 0.6 * s, 1.9)], 0.007, 3, GALV, side=(-s, c, 0))
    ps.cyl(P.lo_only, 0, 0, [(0.02, 0), (0.02, 1.74)], BLACK, n=4, caps=(False, False))
    with smooth(P.md, angle=65):
        ps.cyl(P.md, 0, 0, [(0.02, 0), (0.02, 2.0)], BLACK, n=6, caps=(False, False))            # pole
        ps.cyl(P.md, 0, 0, [(0.012, 2.02), (0.012, 2.1)], BLACK, n=6)                             # finial
        ps.cyl(P.hi, 0, 0, [(0.034, 1.52), (0.034, 1.58)], BLACK, n=6, caps=(True, True))         # runner
