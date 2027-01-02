"""Kinds of models/_details (build_details.py) for things seen from above only whose use is not known: box_plain (by three walks), cover_green and
cover_red (the service yard north of the greenhouse), marker_white (the island of Campus Drive's south end). Their size and colour are off the City
aerial of Sep 2026 and its shadows, nothing says what they are: refpack/plain.md. Each draw(P) as in models/_tools/PROPS.md."""

import propshapes as ps
from props_lamps import hexlook

GREY, GREY_TOP, CONC = hexlook("8B8F90"), hexlook("B9BCBB"), hexlook("C9C6BD")
GREEN, GREEN_LT, RED, RED_LT = hexlook("44582B"), hexlook("5E733B"), hexlook("663428"), hexlook("7F4535")
WHITE = hexlook("E4E3DD")


def box_plain(P):
    """Plain grey box 0.42 x 0.34 x 1.75 m on a concrete pad, with nothing on it."""
    ps.box(P.md, -0.55, 0.55, -0.45, 0.45, 0, 0.05, CONC)
    ps.box(P.lo, -0.21, 0.21, -0.17, 0.17, 0, 1.7, GREY)
    ps.box(P.lo, -0.23, 0.23, -0.19, 0.19, 1.7, 1.75, GREY_TOP, bottom=True)


def cover_green(P):
    """Two long green halves 3.6 m long with a bar 6.6 m long between them, knee-high."""
    for s in (-1, 1):
        ring = lambda k, z, s=s: [(1.8 * k * x, s * (0.14 + 1.0 * k * y), z) for x, y in ((-1, 0), (1, 0), (0.72, 0.8), (0.3, 1), (-0.3, 1), (-0.72, 0.8))]
        ps.solid(P.md, [ring(1, 0), ring(1, 0.35), ring(0.8, 0.5)], lambda k, i: GREEN_LT if i == -1 or k else GREEN)
        ps.solid(P.lo_only, [[(x, s * y, z) for x, y in ((-1.7, 0.14), (1.7, 0.14), (0.9, 1.1), (-0.9, 1.1))] for z in (0, 0.45)], lambda k, i: GREEN_LT if i == -1 else GREEN)
    ps.box(P.lo, -3.3, 3.3, -0.08, 0.08, 0.42, 0.56, GREEN, bottom=True)


def cover_red(P):
    """Something round and dull red, 2.6 m across and knee-high, a little higher in its middle."""
    ps.cyl(P.lo_only, 0, 0, [(1.3, 0), (1.3, 0.4), (0.3, 0.55)], lambda k, i: RED_LT if k else RED, n=7)
    ps.cyl(P.md, 0, 0, [(1.3, 0), (1.3, 0.38), (0.3, 0.55)], lambda k, i: RED_LT if k else RED, n=12)


def marker_white(P):
    """Thin post 1.1 m high in a white block 0.4 m wide."""
    ps.box(P.lo, -0.2, 0.2, -0.2, 0.2, 0, 0.22, WHITE)
    ps.box(P.lo, -0.025, 0.025, -0.025, 0.025, 0.22, 1.1, GREY)


KINDS = {"box_plain": box_plain, "cover_green": cover_green, "cover_red": cover_red, "marker_white": marker_white}
PIVOTS = ()
