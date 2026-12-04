"""Banner lamp kinds: lantern post-tops with two banners (Swann Mall, Social Sciences) and slim arc poles with banners
(EEEL, Engineering NE). Banners are plain colours (a white crest square at most): no lettering. Sizes and looks:
refpack/REFS.md. Frame as propkit (front -Y); the arc poles keep the pole origin (PIVOTS)."""

import propshapes as ps
from propparts import BLACK, LAMP_LENS, WHITE, both, rtube

hexlook = lambda h: ("white", tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))


def _banner(P, x0, x1, z0, z1, look, crest=False):
    """A 15 mm cloth panel facing +-Y on two brackets (top and bottom) off the pole; crest: white square on both faces."""
    ps.box(P.lo, x0, x1, -0.008, 0.008, z0, z1, look, bottom=True)
    for z in (z0 + 0.04, z1 - 0.04):
        a, b = (0.03, x1 - 0.02) if x1 > 0 else (x0 + 0.02, -0.03)          # from inside the pole, short of the hem
        ps.box(P.md, a, b, -0.015, 0.015, z - 0.015, z + 0.015, BLACK, bottom=True)
    if crest:
        w, h = x1 - x0, z1 - z0
        s = 0.4 * w / h                                             # square, 40 % of the banner width
        both(P.md, x0, x1, z0, z1, -0.008, 0.008, [(0.3, 0.7, 0.62, 0.62 + s, WHITE)])


def _lantern(colours):
    """Swann Mall post-top, 4.6 m: black pole, glass lantern widening upwards under a black cone cap; two banners
    0.6 x 1.5 m (bottom 2.6 m) flanking the pole, `colours` = (left, right) as seen from the front."""
    left, right = (hexlook(c) for c in colours)

    def kind(P):
        ps.cyl(P.lo_only, 0, 0, [(0.07, 0), (0.05, 4.15)], BLACK, n=4, caps=(False, False))
        ps.cyl(P.lo_only, 0, 0, [(0.08, 4.15), (0.26, 4.45), (0.04, 4.64)], LAMP_LENS, n=4, caps=(True, True))
        for B, n in ((P.md_only, 8), (P.hi, 10)):
            pole = [(0.1, 0), (0.1, 0.35), (0.065, 0.45), (0.05, 4.1)] if n > 8 else [(0.09, 0), (0.05, 4.1)]
            ps.cyl(B, 0, 0, pole, BLACK, n=n, caps=(False, False))
            ps.cyl(B, 0, 0, [(0.06, 4.1), (0.09, 4.16)], BLACK, n=n, caps=(True, False))
            ps.cyl(B, 0, 0, [(0.09, 4.16), (0.25, 4.44)], LAMP_LENS, n=n, caps=(False, False))
            ps.cyl(B, 0, 0, [(0.28, 4.44), (0.28, 4.47), (0.06, 4.62), (0.02, 4.68)], BLACK, n=n, caps=(True, True))
        _banner(P, -0.7, -0.1, 2.6, 4.1, left)
        _banner(P, 0.1, 0.7, 2.6, 4.1, right)
    return kind


def _arc(colours, crest=False):
    """Slim black arc pole, 7 m: tapered pole, arm curving 1.2 m over the front to a small flat head; banners
    0.55 x 1.4 m (bottom 3 m): one on the right, or `colours` = (left, right)."""
    looks = [hexlook(c) for c in colours]

    def kind(P):
        ps.cyl(P.lo_only, 0, 0, [(0.08, 0), (0.05, 6.9)], BLACK, n=4, caps=(False, False))
        ps.box(P.lo_only, -0.12, 0.12, -1.45, -0.95, 6.82, 6.95, BLACK, bottom=True)
        for B, n, arm in ((P.md_only, 6, [(0, 0, 6.6), (0, -0.3, 6.95), (0, -1.0, 7.0)]),
                          (P.hi, 8, [(0, 0, 6.5), (0, -0.08, 6.78), (0, -0.3, 6.95), (0, -0.6, 7.01), (0, -1.0, 7.0)])):
            ps.cyl(B, 0, 0, [(0.1, 0), (0.09, 0.3), (0.06, 0.4), (0.045, 6.6)], BLACK, n=n + 2, caps=(False, True))
            rtube(B, arm, 0.035, n, BLACK)
            ps.box(B, -0.13, 0.13, -1.5, -0.95, 6.9, 7.04, BLACK, bottom=True)        # head
            ps.face(B, [(x, y, 6.895) for x, y in ((-0.1, -1.0), (0.1, -1.0), (0.1, -1.42), (-0.1, -1.42))], LAMP_LENS,
                    (0, 0, -1))
        sides = [(0.1, 0.65)] if len(looks) == 1 else [(-0.65, -0.1), (0.1, 0.65)]
        for (x0, x1), look in zip(sides, looks):
            _banner(P, x0, x1, 3.0, 4.4, look, crest)
    return kind


lamp_banner_om = _lantern(("F07A48", "D93957"))   # Swann Mall south: orange, magenta
lamp_banner_oy = _lantern(("EE8154", "DAAE54"))   # Swann Mall north: orange, mustard
lamp_banner_rr = _lantern(("BD5738", "BF3C4E"))   # Social Sciences: rust, red
lamp_arc_red = _arc(("B8323A",), crest=True)      # EEEL shared street: red with a white crest square
lamp_arc_campaign = _arc(("E8DFC8", "D8703F"))    # Engineering NE: cream, orange
