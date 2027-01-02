"""Kinds of models/_details (build_details.py): two small buildings OpenStreetMap lacks, hut_gable (Physical Plant yard) and hut_flat (trees north
of 24 Avenue). Seen from above only, heights from their shadows; the walls are plain, what is on them is unknown. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

WALL, CLAY, SHEET, SHEET_DK = hexlook("8F7A68"), hexlook("A86E5C"), hexlook("5F6468"), hexlook("4B5054")
BRICK, RIM, GRAVEL = hexlook("8A7868"), hexlook("6E6359"), hexlook("A79C8C")


def hut_gable(P):
    """Hut 6 x 5.2 m, 3.1 m to the ridge (along X): a clay-red roof in front (-Y), dark ribbed sheet behind."""
    ps.solid(P.lo, [[(x, y, z) for y, z in ((-2.4, 0.0), (2.4, 0.0), (2.4, 2.1), (0.0, 2.95), (-2.4, 2.1))] for x in (-2.85, 2.85)], lambda k, i: WALL, (True, True))
    for s, look in ((-1, CLAY), (1, SHEET)):
        a, b = (s * 2.6, 2.08), (0.0, 3.1)
        ps.solid(P.lo, [[(x, a[0], a[1]), (x, b[0], b[1]), (x, b[0], b[1] - 0.1), (x, a[0], a[1] - 0.1)] for x in (-3.0, 3.0)], lambda k, i, lk=look: lk, (True, True))
    for k in range(10):
        x = -2.7 + 0.6 * k
        ps.solid(P.hi, [[(v, 2.58, 2.1), (v, 0.02, 3.11), (v, 0.02, 3.08), (v, 2.58, 2.07)] for v in (x - 0.04, x + 0.04)], lambda k, i: SHEET_DK, (True, True))


def hut_flat(P):
    """Flat-roofed brick hut 10.2 x 10.4 m, 3 m high, gravel inside a low rim."""
    ps.box(P.lo, -5.0, 5.0, -5.1, 5.1, 0, 2.9, lambda k, i: GRAVEL if i == -1 else BRICK)
    for x0, x1, y0, y1 in ((-5.1, 5.1, -5.2, -4.95), (-5.1, 5.1, 4.95, 5.2), (-5.1, -4.85, -4.95, 4.95), (4.85, 5.1, -4.95, 4.95)):
        ps.box(P.md, x0, x1, y0, y1, 2.75, 3.05, RIM)


KINDS = {"hut_gable": hut_gable, "hut_flat": hut_flat}
