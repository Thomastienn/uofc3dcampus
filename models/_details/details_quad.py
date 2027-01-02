"""Kinds of models/_details (build_details.py): quad. Each draw(P) as in models/_tools/PROPS.md. Sources: refpack/quad.md."""

import propshapes as ps
from props_lamps import hexlook

YELLOW, YELLOW_DK, BLACK = hexlook("DDB52E"), hexlook("A98A26"), hexlook("2A2A28")
PLATE, POST = hexlook("B9BCBA"), hexlook("6A6E70")


def curb_yellow(P):
    """Low precast kerb block along X, 3.2 x 0.45 x 0.4 m, painted yellow: sloped sides, two drain slots at its foot, a lifting socket near each end."""
    prof = [(-0.225, 0), (0.225, 0), (0.15, 0.4), (-0.15, 0.4)]
    fine = [(-0.225, 0), (0.225, 0), (0.225, 0.08), (0.16, 0.37), (0.13, 0.4), (-0.13, 0.4), (-0.16, 0.37), (-0.225, 0.08)]
    for B, pr in ((P.lo_only, prof), (P.md_only, prof), (P.hi, fine)):
        ps.solid(B, [[(x, y, z) for y, z in pr] for x in (-1.6, 1.6)], lambda k, i: None if i == 0 else YELLOW, (True, True))
    for x in (-0.8, 0.8):
        for s in (-1, 1):
            ps.box(P.hi, x - 0.15, x + 0.15, *sorted((s * 0.2, s * 0.229)), 0, 0.07, BLACK)
        ps.cyl(P.hi, x * 1.4, 0, [(0.035, 0.399), (0.035, 0.403)], YELLOW_DK, 8)


def sign_blank(P):
    """Small road sign 2.3 m high: a plain grey plate 0.45 x 0.6 m on a post. Seen from above only, so nothing is on it."""
    ps.box(P.lo, -0.03, 0.03, -0.03, 0.03, 0, 2.25, POST)
    ps.box(P.lo, -0.225, 0.225, -0.05, -0.03, 1.7, 2.3, PLATE, bottom=True)


KINDS = {"curb_yellow": curb_yellow, "sign_blank": sign_blank}
PIVOTS = ()
