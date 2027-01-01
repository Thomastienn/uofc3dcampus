"""Kinds of models/_details (build_details.py) for the west of the campus: play_roof and play_tower of the Child Development Centre
yard (Street View and City aerial, Sep 2026), log_pile south of Hawkings Field (City aerial, Sep 2026). Sources: refpack/west.md."""

import math
import random

import propshapes as ps
from propparts import BLACK, BLACK_DK
from props_lamps import hexlook

ROOF, ROOF_DK = hexlook("E2584A"), hexlook("B9402F")
PINK, BLUE, BLUE_DK = hexlook("E58FB0"), hexlook("2F5FC0"), hexlook("27498F")
RED, YEL, GRN, PALE = hexlook("C93A32"), hexlook("E8C24A"), hexlook("3F7F63"), hexlook("D5DAE2")
LOGS = [hexlook(c) for c in ("A39A8A", "8F8474", "B3AA99", "7C7163")]
CUT = hexlook("D9C7A2")


def play_roof(P):
    """Open shelter 6.4 x 3.2 m: red standing-seam hip roof with a black fascia on six black posts."""
    L, W, E, T = 3.2, 1.6, 2.35, 3.1
    rect = lambda x, y, z: [(-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    ps.solid(P.lo, [rect(L, W, E), rect(L, W, E + 0.12)], BLACK, caps=(False, False))
    ps.face(P.md, rect(L, W, E), BLACK_DK, (0, 0, -1))
    ps.solid(P.lo, [rect(L, W, E + 0.12), rect(L - 1.5, 0.05, T)], ROOF, caps=(False, False))
    ps.face(P.md, rect(L - 1.5, 0.05, T), ROOF, (0, 0, 1))
    for s in (-1, 1):
        for x in (-L + 0.25, L - 0.25):
            ps.cyl(P.lo_only, x, s * (W - 0.25), [(0.12, 0), (0.12, E)], BLACK, n=3, caps=(False, False))
        for x in (-L + 0.25, 0, L - 0.25):
            y = s * (W - 0.25)
            ps.box(P.md, x - 0.07, x + 0.07, y - 0.07, y + 0.07, 0, E + 0.01, BLACK)
        q = [(-s * -L, s * W, E + 0.12), (-s * L, s * W, E + 0.12), (-s * (L - 1.5), s * 0.05, T), (s * (L - 1.5), s * 0.05, T)]
        for i in range(1, 16):
            ps.patch(P.hi, q, i / 16 - 0.005, i / 16 + 0.005, 0.01, 0.99, ROOF_DK, off=0.03)


def _slope(B, x, w, y0, z0, y1, z1, t, look):
    """A board from (y0, z0) down to (y1, z1), w wide about x, t thick."""
    ps.solid(B, [[(x - w, y, z), (x + w, y, z), (x + w, y, z + t), (x - w, y, z + t)] for y, z in ((y0, z0), (y1, z1))], look, caps=(True, True))


def play_tower(P):
    """Climbing frame 4.6 x 3.9 m: two decks on coloured posts under a pink and a blue dome, a bridge, two slides and a climbing board."""
    for cx, deck, top, dome in ((-1.3, 1.25, 2.9, PINK), (1.3, 0.95, 2.6, BLUE)):
        for i, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
            x, y = cx + sx * 0.6, sy * 0.6
            ps.box(P.hi, x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0, top, (RED, YEL)[i % 2])
            ps.cyl(P.md_only, x, y, [(0.07, 0), (0.07, top)], (RED, YEL)[i % 2], n=3, caps=(False, False))
        ps.box(P.md, cx - 0.66, cx + 0.66, -0.66, 0.66, deck - 0.1, deck, GRN, bottom=False)
        ps.cyl(P.lo_only, cx, 0, [(0.85, top - 0.1), (0, top + 0.55)], dome, n=4, caps=(False, False))
        ps.cyl(P.md_only, cx, 0, [(0.85, top - 0.1), (0.6, top + 0.35), (0, top + 0.5)], dome, n=4, caps=(False, False))
        ps.cyl(P.hi, cx, 0, [(0.86, top - 0.1), (0.8, top + 0.15), (0.5, top + 0.42), (0, top + 0.52)], dome, n=10, caps=(True, False))
        for z in (0.3, 0.6):
            ps.box(P.hi, cx - 0.55, cx + 0.55, 0.57, 0.63, deck + z - 0.03, deck + z + 0.03, YEL, bottom=True)
    ps.box(P.md, -0.64, 0.64, -0.4, 0.4, 0.99, 1.07, BLUE_DK, bottom=True)                    # bridge
    for y in (-0.42, 0.42):
        ps.box(P.hi, -0.7, 0.7, y - 0.025, y + 0.025, 1.6, 1.66, YEL, bottom=True)
    for x, z in ((-1.3, 1.17), (1.3, 0.87)):                                                  # slides, to the front
        _slope(P.md, x, 0.27, -0.64, z, -1.95, 0.12, 0.05, BLUE)
        for s in (-1, 1):
            _slope(P.hi, x + s * 0.28, 0.03, -0.64, z + 0.02, -1.95, 0.14, 0.17, lambda k, e: None if e == 0 else BLUE_DK)
    _slope(P.md, -1.3, 0.5, 0.67, 1.1, 1.95, 0.0, 0.07, PALE)                                 # climbing board, at the back
    for i in range(3):
        y = 0.9 + 0.3 * i
        z = 1.1 * (1.95 - y) / 1.28 + 0.06
        x = -1.3 + (-0.25, 0.2, -0.05)[i % 3]
        ps.box(P.hi, x - 0.05, x + 0.05, y - 0.04, y + 0.04, z, z + 0.06, (RED, YEL)[i % 2])
    for i in range(4):                                                                        # ladder at the other end
        z = 0.2 + 0.22 * i
        ps.box(P.hi, 1.98, 2.3, -0.3, 0.3, z - 0.03, z + 0.03, RED, bottom=True)
    ps.box(P.lo_only, -2.3, 2.3, -0.6, 0.6, 0, 1.1, GRN)
    _slope(P.lo_only, 0, 1.5, -0.6, 1.0, -1.95, 0.0, 0.05, BLUE)
    for y in (-0.3, 0.3):
        ps.box(P.hi, 2.26, 2.3, y - 0.03, y + 0.03, 0, 1.0, RED)
    ps.box(P.hi, -2.3, -1.9, -0.25, 0.25, 0, 0.35, GRN)                                       # step


def log_pile(P):
    """Heap of grey logs about 8 x 6 m, thrown criss-cross, to 1.2 m."""
    def log(B, r, i):
        a, d = i * 2.4, 3.0 * math.sqrt((i + 0.5) / 24)                                        # a sunflower: even cover
        x, y, t = 1.25 * d * math.cos(a), 0.9 * d * math.sin(a), r.uniform(0, math.pi)
        h, w = r.uniform(0.9, 1.5), r.uniform(0.11, 0.19)
        x, y = max(-3.9 + h * abs(math.cos(t)), min(3.9 - h * abs(math.cos(t)), x)), max(-2.9 + h * abs(math.sin(t)), min(2.9 - h * abs(math.sin(t)), y))
        z, tilt = max(0, 0.9 * (1 - d / 3) + r.uniform(-0.1, 0.1)), r.uniform(-0.12, 0.12)
        ux, uy, nx, ny = h * math.cos(t), h * math.sin(t), -w * math.sin(t), w * math.cos(t)
        z = max(z, abs(tilt))
        end = lambda s: [(x + s * ux - nx, y + s * uy - ny, z + s * tilt), (x + s * ux + nx, y + s * uy + ny, z + s * tilt),
                         (x + s * ux + nx * 0.7, y + s * uy + ny * 0.7, z + s * tilt + 1.7 * w), (x + s * ux - nx * 0.7, y + s * uy - ny * 0.7, z + s * tilt + 1.7 * w)]
        skin = LOGS[i % 4]
        ps.solid(B, [end(-1), end(1)], lambda k, e: CUT if e == -1 else None if e == 0 else skin, caps=(True, True))
    r = random.Random(7)
    for i in range(24):
        log(P.hi, r, i)
    r = random.Random(7)
    for i in range(8):
        log(P.md_only, r, i * 3 + 1)
    ps.cyl(P.lo_only, 0, 0, [(3.4, 0), (2.0, 0.6), (0.6, 1.1)], LOGS[1], n=7)
    ps.cyl(P.md, 0, 0, [(2.8, 0), (1.5, 0.45), (0.4, 0.72)], LOGS[3], n=6)                     # the heart of the heap
    ps.box(P.md, -3.9, -1.5, 1.2, 1.45, 0, 0.25, LOGS[0])
    ps.box(P.md, 1.6, 3.9, -2.9, -2.65, 0, 0.25, LOGS[2])
    ps.box(P.md, -2.0, 0.2, -2.6, -2.3, 0, 0.28, LOGS[1])
    ps.box(P.md, 0.6, 2.9, 2.6, 2.9, 0, 0.26, LOGS[0])


KINDS = {"play_roof": play_roof, "play_tower": play_tower, "log_pile": log_pile}
