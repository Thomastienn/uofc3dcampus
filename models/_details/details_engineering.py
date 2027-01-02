"""Kinds of models/_details (build_details.py) for Engineering, ICT and Science B: intake_deck, shaft_tall, bed_green.
Sizes read from the City aerial of Sep 2026 (refpack/engineering.md). Each draw(P) as in models/_tools/PROPS.md."""

import random

import propshapes as ps
from details_north import DARK, PALE, VOID
from details_yard import LEAF
from props_lamps import hexlook

SLAB, SLAB_DK = ("concrete", (0.96, 0.95, 0.93)), ("concrete", (0.84, 0.82, 0.80))
GRATE, GRATE_LT = hexlook("3A3E42"), hexlook("5C6166")
GREEN = [hexlook(h) for h in ("5F7733", "516B2F", "6C8038")]


def intake_deck(P):
    """Concrete deck over a building's air intake, 12.4 x 6 m and 0.35 m high: a steel grating at each end and two in the middle."""
    ps.box(P.lo, -6.2, 6.2, -3.0, 3.0, 0, 0.35, SLAB)
    top = [(-6.2, -3.0, 0.35), (6.2, -3.0, 0.35), (6.2, 3.0, 0.35), (-6.2, 3.0, 0.35)]
    for x in (-5.45, -0.53, 0.53, 5.45):
        u0, u1 = (x - 0.42 + 6.2) / 12.4, (x + 0.42 + 6.2) / 12.4
        ps.patch(P.lo, top, u0, u1, 0.03, 0.97, GRATE)
        for k in range(1, 8):
            ps.patch(P.hi, top, u0, u1, 0.03 + 0.94 * k / 8 - 0.004, 0.03 + 0.94 * k / 8 + 0.004, GRATE_LT, off=0.008)
    for x in (-3.8, -2.2, 2.2, 3.8):
        ps.patch(P.md, top, (x - 0.02 + 6.2) / 12.4, (x + 0.02 + 6.2) / 12.4, 0.02, 0.98, SLAB_DK)


def shaft_tall(P):
    """Square concrete air shaft 2.6 m wide and 2.8 m high, open on top: dark a little under the pale rim."""
    sq = lambda h, z: [(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)]
    ps.solid(P.lo_only, [sq(1.3, 0), sq(1.3, 2.8)], PALE)
    ps.face(P.lo_only, sq(1.1, 2.82), VOID, (0, 0, 1))
    B = P.md
    ps.solid(B, [sq(1.3, 0), sq(1.3, 2.8)], PALE, caps=(False, False))
    for a, b in zip(range(4), (1, 2, 3, 0)):
        o, n, q = sq(1.3, 2.8), sq(1.12, 2.8), sq(1.12, 2.0)
        ps.face(B, [o[a], o[b], n[b], n[a]], PALE, (0, 0, 1))
        mid = [(n[a][k] + n[b][k]) / 2 for k in (0, 1)]
        ps.face(B, [n[a], n[b], q[b], q[a]], ("concrete", (0.6, 0.6, 0.6)), (-mid[0], -mid[1], 0))
    ps.face(B, sq(1.12, 2.0), VOID, (0, 0, 1))
    for k in range(-3, 4):
        ps.box(P.hi, -1.11, 1.11, k * 0.3 - 0.025, k * 0.3 + 0.025, 2.02, 2.07, DARK)
    for a, b in zip(range(4), (1, 2, 3, 0)):                       # the joint between two casts of concrete
        lo, hi = sq(1.304, 1.38), sq(1.304, 1.41)
        mid = [(lo[a][k] + lo[b][k]) / 2 for k in (0, 1)]
        ps.face(P.hi, [lo[a], lo[b], hi[b], hi[a]], ("concrete", (0.6, 0.6, 0.6)), (*mid, 0))


def bed_green(P):
    """Square tree bed 3 x 3 m a hand above the paving: low green plants in lumps to 0.3 m, over darker ones."""
    ps.box(P.lo, -1.5, 1.5, -1.5, 1.5, 0, 0.1, GREEN[1])
    rng = random.Random(7)
    for B, n, sides in ((P.md_only, 10, 5), (P.hi, 22, 6)):
        for k in range(n):
            r, h = rng.uniform(0.35, 0.55), rng.uniform(0.18, 0.34)
            ps.cyl(B, rng.uniform(r - 1.5, 1.5 - r), rng.uniform(r - 1.5, 1.5 - r), [(r, 0.09), (r * 0.5, h)], GREEN[k % 3], n=sides)
    for k in range(5):
        ps.cyl(P.hi, rng.uniform(-1.1, 1.1), rng.uniform(-1.1, 1.1), [(0.16, 0.2), (0.03, 0.42)], LEAF[1], n=5)


KINDS = {"intake_deck": intake_deck, "shaft_tall": shaft_tall, "bed_green": bed_green}
