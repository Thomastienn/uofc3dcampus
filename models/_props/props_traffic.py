"""Road furniture kinds: signal_mast, ped_signal, signal_cabinet, stop_sign, yield_sign (signals
placed by SIGNALS in viewer/src/map/ground/furniture.ts, signs by roads.ts).
Sizes and looks: Apple Look Around of the campus junctions (refpack/REFS.md, "Road furniture"). Frame as propkit (front -Y);
every kind keeps its origin at the pole (PIVOTS). A mast's front faces the approaching driver, its arm reaching over the lanes
to the driver's left (-X); a ped signal's head faces across the crosswalk (-Y), its push button the waiting walker (+Y)."""

import math

import propshapes as ps
from lettering import letters
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, STEEL, WHITE, YELLOW, front, ycyl

SIGN_RED = ("white", (0.80, 0.16, 0.20))     # stop / yield red
SIGN_BACK = ("metal_light", (0.75, 0.76, 0.78))  # bare aluminium sign backs
# Every lens unlit (dim), each in a key colour viewer/src/life/light/signals.ts finds and lights in turn: keep them apart in
# hue (red, hand, amber by green/red; green; walk by blue) and darker than any other colour on these kinds.
LENS = {"r": ("white", (0.40, 0.06, 0.06)), "a": ("white", (0.42, 0.28, 0.03)), "g": ("white", (0.04, 0.34, 0.26)),
        "h": ("white", (0.44, 0.20, 0.03)), "w": ("white", (0.22, 0.30, 0.40))}   # h: 'don't walk' hand, w: walking person


def _head(P, cx, cz, vertical, yf=-0.15):
    """Yellow 3-light vehicle head on its yellow backplate, face at y = yf: horizontal (red left, green right as the driver sees it) or
    vertical (red on top). hi: round lenses under black visors, md: square lenses, lo: the plate only."""
    w, h = (0.5, 1.2) if vertical else (1.2, 0.5)
    ps.box(P.lo, cx - w / 2, cx + w / 2, yf + 0.02, yf + 0.045, cz - h / 2, cz + h / 2, YELLOW, bottom=True)   # backplate
    w, h = (0.34, 1.02) if vertical else (1.02, 0.34)
    ps.box(P.md, cx - w / 2, cx + w / 2, yf, yf + 0.2, cz - h / 2, cz + h / 2, YELLOW, bottom=True)
    for k, c in enumerate("rag"):
        x, z = (cx, cz + 0.33 * (1 - k)) if vertical else (cx + 0.33 * (k - 1), cz)
        ps.patch(P.md_only, front(x - 0.12, x + 0.12, z - 0.12, z + 0.12, yf), 0, 1, 0, 1, LENS[c])
        ps.face(P.hi, [(x + 0.142 * math.cos(a), yf - 0.003, z + 0.142 * math.sin(a)) for a in (2 * math.pi * i / 16 for i in range(16))], BLACK_DK, (0, -1, 0))
        ps.face(P.hi, [(x + 0.118 * math.cos(a), yf - 0.008, z + 0.118 * math.sin(a)) for a in (2 * math.pi * i / 16 for i in range(16))], LENS[c], (0, -1, 0))
        arc = [math.radians(-25 + 230 * i / 8) for i in range(9)]             # visor: open below, longer on top
        for a, b in zip(arc, arc[1:]):
            lip = lambda t: yf - 0.10 - 0.13 * max(0.0, math.sin(t))
            for r, s in ((0.146, 1), (0.136, -1)):
                m = (a + b) / 2
                ps.face(P.hi, [(x + r * math.cos(a), yf, z + r * math.sin(a)), (x + r * math.cos(b), yf, z + r * math.sin(b)),
                               (x + r * math.cos(b), lip(b), z + r * math.sin(b)), (x + r * math.cos(a), lip(a), z + r * math.sin(a))],
                        BLACK if s > 0 else BLACK_DK, (s * math.cos(m), 0, s * math.sin(m)))


# the ped symbols as convex pieces in face shares (u, v): a raised hand over a walking person
HAND = [[(.40, .62), (.60, .62), (.63, .76), (.38, .76)], [(.385, .77), (.43, .77), (.42, .90), (.385, .90)], [(.445, .77), (.495, .77), (.495, .945), (.445, .945)],
        [(.51, .77), (.56, .77), (.565, .93), (.515, .93)], [(.575, .77), (.625, .77), (.645, .88), (.60, .88)], [(.375, .74), (.37, .67), (.29, .78), (.32, .82)],
        [(.42, .55), (.58, .55), (.595, .61), (.405, .61)]]
WALKER = [[(.47, .43), (.50, .405), (.53, .43), (.53, .465), (.50, .49), (.47, .465)], [(.455, .235), (.525, .235), (.54, .395), (.46, .395)],
          [(.45, .39), (.45, .35), (.36, .27), (.34, .30)], [(.545, .39), (.545, .345), (.64, .29), (.65, .32)],
          [(.455, .23), (.49, .23), (.41, .07), (.36, .07)], [(.495, .23), (.53, .23), (.63, .09), (.585, .07)]]


def _ped_head(P, x, y, z, facing):
    """Black pedestrian head 0.45 m square, 0.22 deep, face towards -Y (facing 'y') or -X (facing 'x') under a hood: the orange hand
    over the white walking person, both on one face as on the Calgary heads."""
    if facing == "y":
        ps.box(P.md, x - 0.225, x + 0.225, y - 0.22, y, z - 0.225, z + 0.225, BLACK, bottom=True)
        q = front(x - 0.225, x + 0.225, z - 0.225, z + 0.225, y - 0.22)
        ps.box(P.hi, x - 0.235, x + 0.235, y - 0.33, y - 0.2, z + 0.228, z + 0.24, BLACK, bottom=True)
        for s in (-1, 1):
            ps.box(P.hi, *sorted((x + s * 0.228, x + s * 0.24)), y - 0.33, y - 0.2, z - 0.1, z + 0.228, BLACK, bottom=True)
    else:
        ps.box(P.md, x - 0.22, x, y - 0.225, y + 0.225, z - 0.225, z + 0.225, BLACK, bottom=True)
        q = [(x - 0.22, y + 0.225, z - 0.225), (x - 0.22, y - 0.225, z - 0.225), (x - 0.22, y - 0.225, z + 0.225),
             (x - 0.22, y + 0.225, z + 0.225)]
        ps.box(P.hi, x - 0.33, x - 0.2, y - 0.235, y + 0.235, z + 0.228, z + 0.24, BLACK, bottom=True)
        for s in (-1, 1):
            ps.box(P.hi, x - 0.33, x - 0.2, *sorted((y + s * 0.228, y + s * 0.24)), z - 0.1, z + 0.228, BLACK, bottom=True)
    ps.patch(P.md_only, q, 0.32, 0.65, 0.56, 0.92, LENS["h"])
    ps.patch(P.md_only, q, 0.42, 0.58, 0.08, 0.48, LENS["w"])
    n = (0, -1, 0) if facing == "y" else (-1, 0, 0)
    for look, parts in (("h", HAND), ("w", WALKER)):
        for part in parts:
            pts = [[a + u * (b - a) + v * (d - a) + 0.004 * k for a, b, d, k in zip(q[0], q[1], q[3], n)] for u, v in part]
            ps.face(P.hi, pts, LENS[look], n)


def _button(B, y):
    """Yellow push-button box 1.1 m up with the white instruction plate above it, on the pole's +Y side."""
    ps.box(B, -0.05, 0.05, y, y + 0.07, 0.95, 1.2, YELLOW, bottom=True)
    ps.box(B, -0.07, 0.07, y, y + 0.012, 1.24, 1.48, WHITE, bottom=True)
    ycyl(B, 0, 1.06, 0.032, y + 0.07, y + 0.085, STEEL, n=10)                # the button


def _base(P, r):
    """Concrete footing, bolted base plate and hand-hole door of a signal pole of radius r."""
    ps.cyl(P.hi, 0, 0, [(r + 0.2, 0), (r + 0.2, 0.05)], CONCRETE, n=14)
    ps.box(P.hi, -r - 0.09, r + 0.09, -r - 0.09, r + 0.09, 0.05, 0.085, GALV)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ps.cyl(P.hi, sx * (r + 0.055), sy * (r + 0.055), [(0.022, 0.085), (0.022, 0.135)], GALV, n=6)
    ps.box(P.hi, r - 0.04, r + 0.008, -0.05, 0.05, 0.4, 0.65, GALV, bottom=True)


def signal_mast(P):
    """Calgary mast-arm signal, 7.5 m galvanized pole, 7.5 m arm at 6 m over the lanes with two horizontal heads,
    a vertical head on the pole, two ped heads and a push button."""
    ps.cyl(P.lo_only, 0, 0, [(0.15, 0), (0.11, 7.5)], GALV, n=4, caps=(False, False))
    ps.box(P.lo_only, -7.5, 0, -0.05, 0.05, 5.95, 6.08, GALV)
    for B, n, m, xs in ((P.md_only, 8, 6, (0.1, 7.5)), (P.hi, 14, 10, (0.1, 1.2, 3.0, 5.0, 7.5))):
        ps.cyl(B, 0, 0, [(0.16, 0), (0.15, 0.4), (0.11, 7.5)] + ([(0.06, 7.54)] if n > 8 else []), GALV, n=n)
        ps.solid(B, [ps.circle((-x, 0, 5.98 + 0.05 * x - 0.0033 * x * x), 0.095 - 0.005 * x, m, "x") for x in xs], GALV, caps=(False, True))
    _base(P, 0.16)
    ps.cyl(P.hi, 0, 0, [(0.15, 5.84), (0.15, 6.12)], GALV, n=14, caps=(True, True))    # arm clamp
    for cx in (-3.4, -6.6):
        _head(P, cx, 5.7, False)
    for cx in (-3.4, -6.6):
        ps.box(P.hi, cx - 0.04, cx + 0.04, -0.05, 0.04, 5.88, 6.1, GALV, bottom=True)   # hangers under the arm
    _head(P, 0, 4.4, True, yf=-0.45)                                          # pole head, on a bracket in front
    ps.box(P.hi, -0.05, 0.05, -0.21, 0.0, 4.35, 4.45, GALV, bottom=True)
    _ped_head(P, 0.37, -0.16, 2.8, "y")                                    # across the cross road, to the near corner
    _ped_head(P, -0.16, 0.37, 2.8, "x")                                    # across the approach road
    ps.box(P.hi, 0.0, 0.16, -0.24, -0.16, 2.76, 2.84, GALV, bottom=True)      # their brackets
    ps.box(P.hi, -0.24, -0.16, 0.0, 0.16, 2.76, 2.84, GALV, bottom=True)
    _button(P.hi, 0.12)


def ped_signal(P):
    """Slim 3 m galvanized ped pole: black head on a short bracket facing across the crosswalk, button facing the walker."""
    ps.cyl(P.lo_only, 0, 0, [(0.06, 0), (0.05, 3.0)], GALV, n=4, caps=(False, False))
    ps.box(P.lo_only, -0.2, 0.2, -0.42, -0.07, 2.35, 2.8, BLACK, bottom=True)
    for B, n in ((P.md_only, 6), (P.hi, 10)):
        ps.cyl(B, 0, 0, [(0.065, 0), (0.06, 0.1), (0.05, 3.0)], GALV, n=n)
    ps.cyl(P.hi, 0, 0, [(0.055, 3.0), (0.03, 3.03)], GALV, n=10)
    _base(P, 0.065)
    _ped_head(P, 0, -0.1, 2.58, "y")
    ps.box(P.hi, -0.03, 0.03, -0.1, -0.04, 2.5, 2.66, GALV, bottom=True)      # bracket
    _button(P.md, 0.05)


def _post(P, top):
    """Round galvanized post with a flat bracket up its front holding the sign plate (back at y = -0.05)."""
    ps.box(P.lo, -0.03, 0.03, -0.05, -0.03, 2.1, 2.62, GALV)
    ps.cyl(P.lo_only, 0, 0, [(0.04, 0), (0.04, top)], GALV, n=4, caps=(False, True))
    ps.cyl(P.md_only, 0, 0, [(0.04, 0), (0.04, top)], GALV, n=6)
    ps.cyl(P.hi, 0, 0, [(0.045, 0), (0.04, 0.05), (0.04, top), (0.03, top + 0.02)], GALV, n=10)


def _bolts(P, zc):
    for z in (zc - 0.2, zc + 0.2):
        ycyl(P.hi, 0, z, 0.012, -0.065, -0.078, STEEL, n=6)


def stop_sign(P):
    """Stop sign 0.75 m octagon, bottom 2 m up: white plate, red face inset 30 mm, white STOP; aluminium back."""
    _post(P, 2.7)
    zc, y0, y1 = 2.375, -0.065, -0.05
    oct_ = lambda r, y: [(r * math.cos(math.radians(22.5 + 45 * k)), y, zc + r * math.sin(math.radians(22.5 + 45 * k)))
                         for k in range(8)]
    R = 0.375 / math.cos(math.radians(22.5))
    ps.solid(P.lo, [oct_(R, y1), oct_(R, y0)], lambda k, i: SIGN_BACK if k == -1 else WHITE, caps=(True, True))
    ps.face(P.lo, oct_(R - 0.03 / math.cos(math.radians(22.5)), y0 - 0.004), SIGN_RED, (0, -1, 0))
    letters(P.hi, "STOP", (0, y0 - 0.008, zc - 0.125), 0.25, weight=0.02, max_w=0.56)
    _bolts(P, zc)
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
    _bolts(P, zc)


def signal_cabinet(P):
    """Traffic signal controller cabinet, 1.0 x 0.65 x 1.5 m: bare aluminium under a rain lid on a concrete pad, one door with a handle,
    lock and louvres to the front."""
    ps.box(P.lo, -0.6, 0.6, -0.42, 0.42, 0, 0.12, CONCRETE)
    ps.box(P.lo, -0.5, 0.5, -0.32, 0.32, 0.12, 1.55, STEEL)
    ps.box(P.md, -0.53, 0.53, -0.36, 0.35, 1.55, 1.6, STEEL, bottom=True)
    ps.box(P.md, -0.45, 0.45, -0.335, -0.32, 0.2, 1.48, GALV, bottom=True)                  # door
    for k in range(5):
        ps.box(P.hi, -0.3, 0.3, -0.342, -0.335, 0.32 + 0.045 * k, 0.342 + 0.045 * k, SIGN_BACK, bottom=True)
    ps.box(P.hi, 0.33, 0.36, -0.37, -0.335, 0.8, 0.98, BLACK, bottom=True)
    ycyl(P.hi, 0.345, 1.06, 0.018, -0.335, -0.345, BLACK, n=8)
    for z in (0.35, 0.85, 1.35):                                                            # hinges
        ps.cyl(P.hi, -0.46, -0.335, [(0.014, z - 0.05), (0.014, z + 0.05)], STEEL, n=6, caps=(True, True))
