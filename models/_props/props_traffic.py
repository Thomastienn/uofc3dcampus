"""Road furniture kinds: signal_mast, ped_signal, stop_sign, yield_sign (signals
placed by SIGNALS in viewer/src/map/ground/furniture.ts, signs by roads.ts).
Sizes and looks: Apple Look Around of the campus junctions (refpack/REFS.md, "Road furniture"). Frame as propkit (front -Y);
every kind keeps its origin at the pole (PIVOTS). A mast's front faces the approaching driver, its arm reaching over the lanes
to the driver's left (-X); a ped signal's head faces across the crosswalk (-Y), its push button the waiting walker (+Y)."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, GALV, WHITE, YELLOW, front, ycyl

SIGN_RED = ("white", (0.80, 0.16, 0.20))     # stop / yield red
SIGN_BACK = ("metal_light", (0.75, 0.76, 0.78))  # bare aluminium sign backs
# Every lens unlit (dim), each in a key colour viewer/src/life/light/signals.ts finds and lights in turn: keep them apart in
# hue (red, hand, amber by green/red; green; walk by blue) and darker than any other colour on these kinds.
LENS = {"r": ("white", (0.40, 0.06, 0.06)), "a": ("white", (0.42, 0.28, 0.03)), "g": ("white", (0.04, 0.34, 0.26)),
        "h": ("white", (0.44, 0.20, 0.03)), "w": ("white", (0.22, 0.30, 0.40))}   # h: 'don't walk' hand, w: walking person


def _head(P, cx, cz, vertical, yf=-0.15):
    """Yellow 3-light vehicle head 0.25 m deep, face at y = yf: horizontal (red left, green right as the driver sees it) or vertical
    (red on top). hi: round lenses, md: square ones, lo: the box only."""
    w, h = (0.36, 1.0) if vertical else (1.0, 0.36)
    ps.box(P.lo, cx - w / 2, cx + w / 2, yf, yf + 0.25, cz - h / 2, cz + h / 2, YELLOW, bottom=True)
    q = front(cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2, yf)
    ps.patch(P.md, q, 0.06, 0.94, 0.06, 0.94, BLACK_DK)
    for k, c in enumerate("rag"):
        x, z = (cx, cz + 0.32 * (1 - k)) if vertical else (cx + 0.32 * (k - 1), cz)
        ps.patch(P.md_only, front(x - 0.1, x + 0.1, z - 0.1, z + 0.1, yf - 0.004), 0, 1, 0, 1, LENS[c])
        ycyl(P.hi, x, z, 0.11, yf - 0.004, yf - 0.02, lambda k, i, c=c: LENS[c] if i == -1 else BLACK_DK, n=10)  # lit face only


def _ped_head(B, x, y, z, facing):
    """Black pedestrian head 0.45 m square, 0.22 deep, face towards -Y (facing 'y') or -X (facing 'x'): the orange hand
    over the white walking person, both on one face as on the Calgary heads."""
    if facing == "y":
        ps.box(B, x - 0.225, x + 0.225, y - 0.22, y, z - 0.225, z + 0.225, BLACK, bottom=True)
        q = front(x - 0.225, x + 0.225, z - 0.225, z + 0.225, y - 0.22)
    else:
        ps.box(B, x - 0.22, x, y - 0.225, y + 0.225, z - 0.225, z + 0.225, BLACK, bottom=True)
        q = [(x - 0.22, y + 0.225, z - 0.225), (x - 0.22, y - 0.225, z - 0.225), (x - 0.22, y - 0.225, z + 0.225),
             (x - 0.22, y + 0.225, z + 0.225)]
    ps.patch(B, q, 0.3, 0.7, 0.55, 0.9, LENS["h"])
    for u0, u1, v0, v1 in ((0.46, 0.54, 0.42, 0.48), (0.44, 0.56, 0.24, 0.41), (0.42, 0.48, 0.1, 0.24), (0.52, 0.58, 0.1, 0.24)):
        ps.patch(B, q, u0, u1, v0, v1, LENS["w"])                            # head, body, two legs


def _button(B, y):
    """Yellow push-button box 1.1 m up with the white instruction plate above it, on the pole's +Y side."""
    ps.box(B, -0.05, 0.05, y, y + 0.07, 0.95, 1.2, YELLOW, bottom=True)
    ps.box(B, -0.07, 0.07, y, y + 0.012, 1.24, 1.48, WHITE, bottom=True)


def signal_mast(P):
    """Calgary mast-arm signal, 7.5 m galvanized pole, 7.5 m arm at 6 m over the lanes with two horizontal heads,
    a vertical head on the pole, two ped heads and a push button."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.11, 7.5)], GALV, n=4, caps=(False, False))
    ps.box(P.lo_only, -7.5, 0, -0.05, 0.05, 5.95, 6.08, GALV)
    for B, n, m in ((P.md_only, 8, 6), (P.hi, 12, 8)):
        ps.cyl(B, 0, 0, [(0.16, 0), (0.15, 0.4), (0.11, 7.5)], GALV, n=n)
        ps.solid(B, [ps.circle((x, 0, 6.0 + 0.02 * -x), r, m, "x") for x, r in ((-0.1, 0.09), (-7.5, 0.06))], GALV,
                 caps=(False, True))
    for cx in (-3.4, -6.6):
        _head(P, cx, 5.7, False)
    for cx in (-3.4, -6.6):
        ps.box(P.hi, cx - 0.04, cx + 0.04, -0.05, 0.05, 5.88, 6.02, GALV, bottom=True)   # hangers under the arm
    _head(P, 0, 4.4, True, yf=-0.45)                                          # pole head, on a bracket in front
    ps.box(P.hi, -0.05, 0.05, -0.21, 0.0, 4.35, 4.45, GALV, bottom=True)
    _ped_head(P.md, 0.37, -0.16, 2.8, "y")                                    # across the cross road, to the near corner
    _ped_head(P.md, -0.16, 0.37, 2.8, "x")                                    # across the approach road
    ps.box(P.hi, 0.0, 0.16, -0.24, -0.16, 2.76, 2.84, GALV, bottom=True)      # their brackets
    ps.box(P.hi, -0.24, -0.16, 0.0, 0.16, 2.76, 2.84, GALV, bottom=True)
    _button(P.hi, 0.12)


def ped_signal(P):
    """Slim 3 m galvanized ped pole: black head on a short bracket facing across the crosswalk, button facing the walker."""
    ps.cyl(P.lo_only, 0, 0, [(0.06, 0), (0.05, 3.0)], GALV, n=4, caps=(False, False))
    ps.box(P.lo_only, -0.2, 0.2, -0.42, -0.07, 2.35, 2.8, BLACK, bottom=True)
    for B, n in ((P.md_only, 6), (P.hi, 10)):
        ps.cyl(B, 0, 0, [(0.065, 0), (0.06, 0.1), (0.05, 3.0)], GALV, n=n)
    _ped_head(P.md, 0, -0.1, 2.58, "y")
    ps.box(P.hi, -0.03, 0.03, -0.1, -0.04, 2.5, 2.66, GALV, bottom=True)      # bracket
    _button(P.md, 0.05)


def _post(P, top):
    """Round galvanized post with a flat bracket up its front holding the sign plate (back at y = -0.05)."""
    ps.box(P.lo, -0.03, 0.03, -0.05, -0.03, 2.1, 2.62, GALV)
    ps.cyl(P.lo_only, 0, 0, [(0.04, 0), (0.04, top)], GALV, n=4, caps=(False, True))
    ps.cyl(P.md_only, 0, 0, [(0.04, 0), (0.04, top)], GALV, n=6)
    ps.cyl(P.hi, 0, 0, [(0.045, 0), (0.04, 0.05), (0.04, top), (0.03, top + 0.02)], GALV, n=10)


LETTERS = {  # STOP as block strokes (u0, u1, v0, v1) in a unit cell, non-overlapping
    "S": [(0, 1, .8, 1), (0, .3, .6, .8), (0, 1, .4, .6), (.7, 1, .2, .4), (0, 1, 0, .2)],
    "T": [(0, 1, .8, 1), (.35, .65, 0, .8)],
    "O": [(0, 1, .8, 1), (0, .3, .2, .8), (.7, 1, .2, .8), (0, 1, 0, .2)],
    "P": [(0, 1, .8, 1), (0, .3, .6, .8), (.7, 1, .6, .8), (0, 1, .4, .6), (0, .3, 0, .4)],
}


def stop_sign(P):
    """Stop sign 0.75 m octagon, bottom 2 m up: white plate, red face inset 30 mm, white block STOP; aluminium back."""
    _post(P, 2.7)
    zc, y0, y1 = 2.375, -0.065, -0.05
    oct_ = lambda r, y: [(r * math.cos(math.radians(22.5 + 45 * k)), y, zc + r * math.sin(math.radians(22.5 + 45 * k)))
                         for k in range(8)]
    R = 0.375 / math.cos(math.radians(22.5))
    ps.solid(P.lo, [oct_(R, y1), oct_(R, y0)], lambda k, i: SIGN_BACK if k == -1 else WHITE, caps=(True, True))
    ps.face(P.lo, oct_(R - 0.03 / math.cos(math.radians(22.5)), y0 - 0.004), SIGN_RED, (0, -1, 0))
    for j, ch in enumerate("STOP"):
        x0 = -0.27 + j * 0.14
        for u0, u1, v0, v1 in LETTERS[ch]:
            ps.patch(P.hi, front(x0, x0 + 0.115, zc - 0.085, zc + 0.085, y0 - 0.004), u0, u1, v0, v1, WHITE)
    ps.patch(P.md_only, front(-0.27, 0.27, zc - 0.07, zc + 0.07, y0 - 0.004), 0, 1, 0, 1, WHITE)   # STOP as a bar


def yield_sign(P):
    """Yield sign (Canada RA-2): 0.9 m inverted triangle, bottom point 2 m up, red border round a white middle; aluminium back."""
    _post(P, 2.7)
    y0, y1, s = -0.065, -0.05, 0.9
    zc = 2.0 + s / math.sqrt(3)                                               # centroid; k scales about it
    tri = lambda k, y: [(-k * s / 2, y, zc + k * s / (2 * math.sqrt(3))), (0, y, zc - k * s / math.sqrt(3)),
                        (k * s / 2, y, zc + k * s / (2 * math.sqrt(3)))]
    ps.solid(P.lo, [tri(1, y1), tri(1, y0)], lambda k, i: SIGN_BACK if k == -1 else SIGN_RED, caps=(True, True))
    ps.face(P.lo, tri(0.55, y0 - 0.004), WHITE, (0, -1, 0))
