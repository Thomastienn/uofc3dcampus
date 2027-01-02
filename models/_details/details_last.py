"""Kinds of models/_details (build_details.py) the last check against the City aerial of Sep 2026 found missing: light_well (the square east of
Mathison Hall), trailer_flat (kept in Lot 10), slab_upright (the patio south of MacEwan Student Centre), box_red (by
MacEwan Hall's service way, models/MH/refs). Sizes off that aerial and its shadows;
the well's railing in Street View of Jun 2026 (models/MTH/refs). Each draw(P) as in models/_tools/PROPS.md."""

import math

import propshapes as ps
from props_lamps import hexlook

WHITE, SEAM, GLASS = hexlook("E6E5E0"), hexlook("3A3D3F"), hexlook("1B1F22")
STEEL, DECK, TYRE = hexlook("8D9091"), hexlook("A39C90"), hexlook("2A2B2C")
STONE, FOOT = hexlook("D9D6CE"), hexlook("A9A69E")
CRIMSON, GOLD, DARK = hexlook("B01E2E"), hexlook("F2B632"), hexlook("2F3236")


def light_well(P):
    """Light well 2.5 x 9.4 m, long side along Y: a white kerb 0.35 m high round dark glass just under its top."""
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.05, s * 1.25)), -4.7, 4.7, 0, 0.35, WHITE)
        ps.box(P.md, -1.05, 1.05, *sorted((s * 4.5, s * 4.7)), 0, 0.35, WHITE)
    ps.box(P.md, -1.05, 1.05, -4.5, 4.5, 0, 0.2, GLASS)
    ps.box(P.lo_only, -1.25, 1.25, -4.7, 4.7, 0, 0.35, WHITE)
    ps.box(P.lo_only, -1.05, 1.05, -4.5, 4.5, 0.35, 0.37, GLASS)
    for k in range(1, 6):
        ps.box(P.md, -1.05, 1.05, -4.5 + 1.5 * k - 0.04, -4.5 + 1.5 * k + 0.04, 0.2, 0.23, SEAM)


def trailer_flat(P):
    """Flat trailer, deck 2.1 x 5 m at 0.6 m along Y, low rails at its sides, two axles, its drawbar to the front (-Y) on a jockey wheel."""
    ps.box(P.lo, -1.05, 1.05, -2.5, 2.5, 0.48, 0.6, DECK, bottom=True)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.0, s * 1.08)), -2.5, 2.5, 0.6, 0.72, STEEL)
        for y in (0.1, 0.9):
            ps.box(P.md, *sorted((s * 1.1, s * 1.3)), y - 0.33, y + 0.33, 0.02, 0.66, TYRE)
        ps.box(P.hi, *sorted((s * 1.08, s * 1.34)), -0.35, 1.35, 0.7, 0.74, STEEL, bottom=True)
        ps.solid(P.md, [[(s * 0.75 - 0.05, -2.5, z), (s * 0.75 + 0.05, -2.5, z), (0.05 * s + 0.05, -3.9, z), (0.05 * s - 0.05, -3.9, z)] for z in (0.48, 0.56)], lambda k, i: STEEL, (True, True))
    ps.box(P.lo_only, -0.1, 0.1, -3.9, -2.5, 0.48, 0.56, STEEL)
    ps.box(P.lo_only, -1.2, 1.2, -0.23, 1.23, 0, 0.47, TYRE)
    ps.box(P.md, -0.06, 0.06, -3.75, -3.63, 0, 0.62, STEEL)
    for k in range(1, 8):
        ps.box(P.hi, -1.0, 1.0, -2.5 + 0.625 * k - 0.01, -2.5 + 0.625 * k + 0.01, 0.6, 0.605, SEAM)


def slab_upright(P):
    """Upright slab of pale stone, 2.3 x 0.35 m and 1.6 m high, on a low foot. What is on it is not known, so nothing is."""
    ps.box(P.md, -1.2, 1.2, -0.26, 0.26, 0, 0.08, FOOT)
    ps.box(P.lo, -1.15, 1.15, -0.175, 0.175, 0, 1.6, STONE)


def box_red(P):
    """Utility cabinet 3 x 1.6 x 2.1 m wrapped in red over a dark base, a gold sun on the front and the back."""
    ps.box(P.lo, -1.46, 1.46, -0.76, 0.76, 0, 0.5, DARK)
    ps.box(P.lo, -1.5, 1.5, -0.8, 0.8, 0.5, 2.1, CRIMSON, bottom=True)
    for s in (-1, 1):
        disc = lambda r, n, d, phase=0.5: [(x, s * (0.8 + d), 1.4 + y) for x, y, _ in ps.circle((0, 0, 0), r, n, "z", phase)]
        ps.face(P.lo, disc(0.34, 8, 0.004), GOLD, (0, s, 0))
        ps.face(P.md, disc(0.15, 8, 0.008), CRIMSON, (0, s, 0))
        for k in range(8):
            a = math.pi * k / 4
            u, v = math.cos(a), math.sin(a)
            ps.face(P.hi, [(0.32 * u - 0.07 * v, s * 0.806, 1.4 + 0.32 * v + 0.07 * u), (0.32 * u + 0.07 * v, s * 0.806, 1.4 + 0.32 * v - 0.07 * u),
                           (0.46 * u, s * 0.806, 1.4 + 0.46 * v)], GOLD, (0, s, 0))


KINDS = {"light_well": light_well, "trailer_flat": trailer_flat, "slab_upright": slab_upright, "box_red": box_red}
PIVOTS = ("trailer_flat",)
