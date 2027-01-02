"""Kinds of models/_details (build_details.py) for the southeast of campus: roof_pipe_bank (Art Parkade), post_low and sign_tall (south side
of 24 Avenue). Seen from above only: refpack/southeast.md. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from details_roof import GALV, rtube, smooth
from props_lamps import hexlook

PIPE, VALVE, STAND = hexlook("B4B6B2"), hexlook("4F5A4C"), hexlook("55585A")
WOOD, WOOD_TOP = hexlook("6B5B49"), hexlook("8A7A64")
PANEL, EDGE, POST = hexlook("5E6366"), hexlook("A9ABA8"), hexlook("3C3F41")


def roof_pipe_bank(P):
    """Five clad pipes side by side, 9 m along X, each turning to the front at the left end (nested corners); a green valve box at each right end."""
    z = 0.62
    ps.box(P.lo_only, -4.59, -0.8, -2.3, -1.6, 0, z + 0.18, lambda k, i: PIPE if i in (0, -1) else None)
    for i in range(5):
        y, x0 = 2.0 - 0.85 * i, -4.4 + 0.85 * i
        ps.box(P.lo_only, x0, 4.4, y - 0.18, y + 0.18, 0, z + 0.18, lambda k, i: PIPE if i in (0, 2, -1) else None)
        for B, n in ((P.md_only, 4), (P.hi, 8)):
            rtube(B, [(4.3, y, z), (x0, y, z), (x0, -2.3, z)], 0.19, n, PIPE, side=(0, 0, 1))
        ps.box(P.md, 4.1, 4.6, y - 0.26, y + 0.26, 0, z + 0.36, VALVE)
        ps.xcyl(P.hi, y, z, 0.23, 1.0, 1.08, GALV, n=8, caps=(True, True))
    for x in (-0.6, 1.9):
        ps.box(P.hi, x - 0.05, x + 0.05, -1.7, 2.3, z - 0.28, z - 0.18, STAND, bottom=True)
        for y in (-1.6, 0.3, 2.2):
            ps.box(P.hi, x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, z - 0.28, STAND)


def post_low(P):
    """Short square timber post 0.18 m thick, 0.65 m high."""
    ps.box(P.lo, -0.09, 0.09, -0.09, 0.09, 0, 0.65, lambda k, i: WOOD_TOP if i == -1 else WOOD)


def sign_tall(P):
    """Roadside sign 6 m high: a plain panel 2.8 m wide on a broad dark post. What is on it is not known, so nothing is."""
    ps.box(P.lo, -0.45, 0.45, -0.16, 0.16, 0, 1.8, POST)
    ps.box(P.lo, -1.4, 1.4, -0.2, 0.2, 1.8, 6.0, PANEL, bottom=True)
    for s in (-1, 1):
        ps.box(P.md, *sorted((s * 1.4, s * 1.46)), -0.24, 0.24, 1.74, 6.06, EDGE, bottom=True)
    for z in (1.74, 6.0):
        ps.box(P.md, -1.4, 1.4, -0.24, 0.24, z, z + 0.06, EDGE, bottom=True)
    ps.box(P.md, -0.7, 0.7, -0.5, 0.5, 0, 0.12, ("concrete", (1, 1, 1)))


KINDS = {f.__name__: f for f in (roof_pipe_bank, post_low, sign_tall)}
