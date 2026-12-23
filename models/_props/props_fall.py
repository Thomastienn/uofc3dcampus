"""Fall (autumn) dressing kinds: pumpkin, straw_bale (leaf piles: props_leaves.py). Sizes and looks: refpack/REFS.md (Seasonal).
Frame as propkit (front -Y); both are round or symmetric, so the front does not matter."""

import math

import propshapes as ps
from propparts import smooth

PUMPKIN = ("white", (0.851, 0.400, 0.122))     # #d9661f field pumpkin
PUMPKIN_DK = ("white", (0.749, 0.337, 0.098))  # #bf5619 rib grooves
STEM = ("white", (0.361, 0.353, 0.180))        # #5c5a2e brown-green stem
STRAW = ("white", (0.847, 0.749, 0.416))       # #d8bf6a straw
STRAW_DK = ("white", (0.769, 0.663, 0.341))    # #c4a957 cut ends
STRAW_LT = ("white", (0.93, 0.85, 0.55))      # loose straws
TWINE = ("white", (0.541, 0.435, 0.227))       # #8a6f3a twine bands


def _pumpkin_body(B, n, prof):
    """Ribbed body: n points a ring, every other one pulled in (n / 2 ribs) in proportion to the ring's rib depth;
    prof = [(r, z, rib)] bottom to top. Groove faces (odd i) darker."""
    ring = lambda r, z, rib: [(r * (1 - rib * (k % 2)) * math.cos(2 * math.pi * k / n),
                               r * (1 - rib * (k % 2)) * math.sin(2 * math.pi * k / n), z) for k in range(n)]
    ps.solid(B, [ring(*p) for p in prof], lambda k, i: PUMPKIN if i < 0 or i % 2 == 0 else PUMPKIN_DK)


def pumpkin(P):
    """Plain field pumpkin 0.4 m across, 0.29 m tall, ten rounded ribs dipping to the stem, curved brown-green stem (no carved face)."""
    _pumpkin_body(P.lo_only, 6, [(0.12, 0, 0), (0.2, 0.13, 0), (0.06, 0.28, 0)])
    with smooth(P.md, angle=60):
        _pumpkin_body(P.md_only, 12, [(0.1, 0, 0), (0.2, 0.12, 0.08), (0.16, 0.24, 0.06), (0.05, 0.28, 0)])
    n = 40                                                                                    # four points a rib
    dip = lambda k: (1, 0.35, 0, 0.35)[k % 4]
    ring = lambda r, z, rib: [(r * (1 - rib * dip(k)) * math.cos(math.tau * k / n), r * (1 - rib * dip(k)) * math.sin(math.tau * k / n), z) for k in range(n)]
    prof = [(0.08, 0, 0.1), (0.15, 0.02, 0.1), (0.192, 0.075, 0.1), (0.203, 0.135, 0.1), (0.187, 0.2, 0.11), (0.14, 0.25, 0.14), (0.085, 0.268, 0.18),
            (0.03, 0.255, 0)]
    with smooth(P.hi, angle=75):
        ps.solid(P.hi, [ring(*p) for p in prof], lambda k, i: PUMPKIN_DK if i % 4 in (0, 3) else PUMPKIN, caps=(False, True))
        ps.solid(P.hi, [ps.circle((0.0, 0.0, 0.25), 0.032, 6), ps.circle((0.0, 0.0, 0.275), 0.019, 6), ps.circle((0.01, 0.0, 0.31), 0.015, 6),
                        ps.circle((0.03, 0.0, 0.335), 0.017, 6)], STEM)
    ps.solid(P.md_only, [ps.circle((0.0, 0.0, 0.26), 0.022, 4), ps.circle((0.012, 0.0, 0.34), 0.016, 4)], STEM)


def _bale_prof(off, chamfer):
    """(y, z) cross-section of the bale, grown `off` outwards (a twine band); bottom edge first so look i == 0 skips it."""
    w, h, c = 0.225 + off, 0.35 + off, chamfer
    return [(-w + c, 0), (w - c, 0), (w, c), (w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, c)] if c else \
        [(-w, 0), (w, 0), (w, h), (-w, h)]


def _bale(B, x0, x1, prof, look):
    ps.solid(B, [[(x, y, z) for y, z in prof] for x in (x0, x1)], lambda k, i: None if i == 0 else look(k, i), caps=(True, True))


def straw_bale(P):
    """Small square straw bale 0.9 x 0.45 x 0.35 m, rounded long edges, darker cut ends, two twine bands at x = +-0.22."""
    side = lambda k, i: STRAW_DK if i < 0 else STRAW
    ps.box(P.lo_only, -0.45, 0.45, -0.225, 0.225, 0, 0.35, STRAW)
    _bale(P.md_only, -0.45, 0.45, _bale_prof(0, 0), side)
    _bale(P.hi, -0.45, 0.45, _bale_prof(0, 0.03), side)
    for x in (-0.22, 0.22):
        _bale(P.md_only, x - 0.012, x + 0.012, _bale_prof(0.004, 0), lambda k, i: TWINE)
        _bale(P.hi, x - 0.012, x + 0.012, _bale_prof(0.004, 0.03), lambda k, i: TWINE)
    for k in range(70):                                                                       # loose straws lying on the faces and sticking out
        u, v, t = math.sin(k * 12.99) * 0.42, math.sin(k * 7.23), 0.35 * math.sin(k * 5.1)
        ln, w = 0.05 + 0.03 * math.sin(k * 3.3), 0.003
        c, s = math.cos(t), math.sin(t)
        q = [(a * c - b * s, a * s + b * c) for a, b in ((-ln, -w), (ln, -w), (ln, w), (-ln, w))]
        look = (STRAW_LT, STRAW_DK)[k % 2]
        if k % 3 == 0:
            ps.face(P.hi, [(u + a, 0.18 * v + b, 0.353 + 0.02 * (a > 0) * (k % 5 == 0)) for a, b in q], look, (0, 0, 1))
        else:
            f = 1 if k % 3 == 1 else -1
            ps.face(P.hi, [(u + a, f * (0.228 + 0.02 * (a > 0) * (k % 5 == 0)), 0.175 + 0.12 * v + b) for a, b in q], look, (0, f, 0))
