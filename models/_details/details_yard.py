"""Things of work yards, parking and plant beds: cones, pallets, a gas cage, a planter, a birdhouse. Things people leave out: details_life.py.
Each draw(P) as in models/_tools/PROPS.md; sizes and looks: refpack/life.md."""

import math

import propshapes as ps
from details_life import bar, sheet
from propparts import BLACK, BLACK_DK, CONCRETE, GALV, STEEL, WHITE, back, disc, front, obox, rtube, smooth, ycyl

ORANGE, ORANGE_DK = ("white", (0.97, 0.36, 0.08)), ("white", (0.80, 0.27, 0.06))
PRECAST = ("concrete", (0.96, 0.96, 0.95))
CEDAR = [("white", c) for c in ((0.70, 0.46, 0.28), (0.64, 0.41, 0.25), (0.74, 0.50, 0.31))]
SOIL = ("white", (0.25, 0.18, 0.13))
LEAF = [("white", c) for c in ((0.42, 0.58, 0.26), (0.34, 0.50, 0.24), (0.56, 0.66, 0.34))]
LAVENDER = ("white", (0.53, 0.42, 0.72))
PALLET = [("white", c) for c in ((0.80, 0.67, 0.48), (0.72, 0.59, 0.42), (0.66, 0.56, 0.43))]
SHADE = ("white", (0.20, 0.16, 0.12))
TANK = ("white", (0.90, 0.91, 0.90))
CART, CART_DK = ("white", (0.10, 0.33, 0.66)), ("white", (0.07, 0.25, 0.52))
TRAY, TRAY_IN = ("white", (0.16, 0.45, 0.27)), ("white", (0.12, 0.35, 0.21))
HOSE, HOSE_DK = ("white", (0.18, 0.56, 0.32)), ("white", (0.11, 0.38, 0.21))
EARTH = [("white", c) for c in ((0.60, 0.48, 0.34), (0.53, 0.41, 0.29), (0.66, 0.54, 0.39))]


def traffic_cone(P):
    """Work cone 0.71 m on a 0.36 m square foot, two white bands."""
    ps.box(P.lo, -0.18, 0.18, -0.18, 0.18, 0, 0.035, ORANGE_DK)
    r = lambda z: 0.135 - 0.105 * (z - 0.03) / 0.68
    zs = (0.03, 0.27, 0.36, 0.45, 0.60, 0.70)
    look = lambda k, i: WHITE if k in (1, 3) else ORANGE
    with smooth(P.hi, P.md):
        ps.cyl(P.hi, 0, 0, [(r(z), z) for z in zs] + [(0.022, 0.71)], look, n=16)
        ps.cyl(P.md_only, 0, 0, [(r(z), z) for z in zs], look, n=8)
    ps.cyl(P.lo_only, 0, 0, [(r(z), z) for z in (0.03, 0.27, 0.45, 0.7)], look, n=4)


def wheel_stop(P):
    """Precast parking stop 1.83 x 0.15 x 0.13 m: sloping sides, drain notches below, two steel pins."""
    prof = lambda x, z0=0.0: [(x, -0.075, z0), (x, 0.075, z0), (x, 0.075, 0.05), (x, 0.045, 0.125), (x, -0.045, 0.125), (x, -0.075, 0.05)]
    ps.solid(P.lo_only, [[p for i, p in enumerate(prof(x)) if i not in (2, 5)] for x in (-0.915, 0.915)], PRECAST, caps=(True, True))
    cuts = ((-0.915, 0), (-0.50, 0), (-0.47, 0.028), (-0.33, 0.028), (-0.30, 0), (0.30, 0), (0.33, 0.028), (0.47, 0.028), (0.50, 0), (0.915, 0))
    ps.solid(P.md, [prof(x, z) for x, z in cuts], lambda k, i: None if i == 0 else PRECAST, caps=(True, True))
    for x in (-0.62, 0.62):
        disc(P.hi, (x, 0, 0.128), 0.026, 10, BLACK_DK, v=(0, 1, 0))
        ps.cyl(P.hi, x, 0, [(0.014, 0.126), (0.014, 0.136), (0.008, 0.139)], STEEL, n=8)


def _tuft(B, x, y, z, n, h, spread, look, w=0.014, seed=0):
    """Clump of bent leaf blades: each a tapering two-sided triangle."""
    for k in range(n):
        a = 2.4 * k + seed
        s = spread * (0.45 + 0.55 * ((k * 7 + seed) % 5) / 4)
        c, d = math.cos(a), math.sin(a)
        sheet(B, [(x - d * w + 0.03 * c, y + c * w + 0.03 * d, z), (x + d * w + 0.03 * c, y - c * w + 0.03 * d, z), (x + c * s, y + d * s, z + h * (1 - 0.35 * s / spread))],
              look[k % len(look)], t=0.001)


def planter_box(P):
    """Cedar planter 1.2 x 0.5 x 0.5 m: three boards a side between corner posts, grasses in the middle, lavender and herbs at the ends."""
    for B in (P.hi,):
        for k in range(3):
            ps.box(B, -0.585, 0.585, -0.235, 0.235, 0.03 + 0.155 * k, 0.178 + 0.155 * k, lambda _, i, k=k: CEDAR[(k + i) % 3] if i >= 0 else CEDAR[1])
        for x in (-0.57, 0.57):
            for y in (-0.22, 0.22):
                ps.box(B, x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0, 0.485, CEDAR[1])
        for s in (-1, 1):                                                                        # cap rail round the top
            ps.box(B, -0.62, 0.62, *sorted((s * 0.19, s * 0.27)), 0.483, 0.51, CEDAR[2], bottom=True)
            ps.box(B, *sorted((s * 0.54, s * 0.62)), -0.19, 0.19, 0.483, 0.509, CEDAR[2], bottom=True)
        ps.face(B, [(-0.54, -0.19, 0.49), (0.54, -0.19, 0.49), (0.54, 0.19, 0.49), (-0.54, 0.19, 0.49)], SOIL, (0, 0, 1))
    for B in (P.md_only, P.lo_only):
        ps.box(B, -0.6, 0.6, -0.25, 0.25, 0, 0.5, lambda k, i: CEDAR[i % 2] if i >= 0 else CEDAR[2])
        ps.patch(B, [(-0.6, -0.25, 0.5), (0.6, -0.25, 0.5), (0.6, 0.25, 0.5), (-0.6, 0.25, 0.5)], 0.06, 0.94, 0.14, 0.86, SOIL)
    for k, x in enumerate((-0.13, 0.13)):
        _tuft(P.hi, x, 0.03, 0.49, 17, 0.55, 0.24, LEAF, seed=k)
        _tuft(P.md_only, x, 0.03, 0.50, 9, 0.55, 0.24, LEAF, w=0.022, seed=k)
    for s in (-1, 1):
        for m in range(6):                                                                       # lavender spikes
            a = 1.05 * m
            x, y = s * 0.41 + 0.05 * math.cos(a), 0.05 * math.sin(a)
            tip = (x + 0.06 * math.cos(a), y + 0.07 * math.sin(a), 0.80 + 0.04 * (m % 3))
            bar(P.hi, (x + 0.035 * math.cos(a), y + 0.04 * math.sin(a), 0.69), tip, 0.014, LAVENDER, n=3, caps=(False, True))
        with smooth(P.B):
            ps.cyl(P.hi, s * 0.41, 0, [(0.08, 0.49), (0.15, 0.57), (0.13, 0.66), (0.03, 0.71)], LEAF[1], n=7)
            ps.cyl(P.md_only, s * 0.41, 0, [(0.13, 0.50), (0.12, 0.66), (0.03, 0.82)], lambda k, i: LAVENDER if k else LEAF[1], n=5, caps=(False, False))
    ps.cyl(P.lo_only, 0, 0, [(0.12, 0.5), (0.27, 0.85), (0.01, 0.98)], LEAF[0], n=4, caps=(False, False))


def pallet_stack(P):
    """Six wooden pallets 1.22 x 1.02 m in a loose stack, 0.86 m: deck boards on top, stringers and dark gaps at the sides."""
    L, W, H = 1.22, 1.02, 0.143
    turn = (0, 0.03, -0.02, 0.015, -0.035, 0.05)
    for k, a in enumerate(turn):
        z, top = k * H, k == len(turn) - 1
        tone = PALLET[k % 3]
        c, s = math.cos(a), math.sin(a)
        for B in (P.hi, P.md_only):
            obox(B, 0, 0, z + 0.118, z + H - 0.001, L, W, a, tone if not (top and B is P.hi) else lambda q, i: tone if i >= 0 else SHADE, bottom=B is P.hi)
            if B is P.md_only:
                obox(B, 0, 0, z, z + 0.119, L - 0.06, W - 0.04, a, lambda q, i, t=tone: (SHADE if i % 2 else t) if i >= 0 else None)
        obox(P.hi, 0, 0, z, z + 0.02, L, W, a, lambda q, i, t=tone: t if i >= 0 else SHADE)
        for y in (-0.47, 0, 0.47):
            obox(P.hi, -s * y, c * y, z + 0.018, z + 0.12, L - 0.01, 0.045, a, lambda q, i: PALLET[(k + 1) % 3] if i >= 0 else None)
        if top:
            for m in range(7):
                x = -L / 2 + 0.07 + (L - 0.14) * m / 6
                obox(P.hi, c * x, s * x, z + H - 0.002, z + H + 0.018, 0.125, W, a, PALLET[m % 3])
    ps.box(P.lo_only, -L / 2, L / 2, -W / 2, W / 2, 0, 6 * H, lambda k, i: PALLET[1] if i < 0 else SHADE)
    for m in range(3):
        for q in (front(-L / 2, L / 2, 0, 6 * H, -W / 2), back(-L / 2, L / 2, 0, 6 * H, W / 2)):
            ps.patch(P.lo_only, q, 0, 1, 0.14 + m / 3, 0.30 + m / 3, PALLET[0], off=0.01)
        for s in (-1, 1):
            q = [(s * L / 2, -s * W / 2, 0), (s * L / 2, s * W / 2, 0), (s * L / 2, s * W / 2, 6 * H), (s * L / 2, -s * W / 2, 6 * H)]
            ps.patch(P.lo_only, q, 0, 1, 0.14 + m / 3, 0.30 + m / 3, PALLET[1], off=0.01)


def gas_cage(P):
    """Gas bottle cage 1.52 x 0.81 x 1.65 m: galvanized frame, barred double door, white bottles on two shelves, a plain red diamond."""
    w, d, h = 0.76, 0.405, 1.65
    for x in (-w + 0.02, w - 0.02):
        for y in (-d + 0.02, d - 0.02):
            ps.box(P.md, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0, h - 0.05, STEEL)
    ps.box(P.lo, -w, w, -d, d, h - 0.05, h, GALV, bottom=True)
    for z in (0.10, 0.84):
        ps.box(P.md, -w + 0.03, w - 0.03, -d + 0.03, d - 0.03, z, z + 0.03, GALV)
    ps.box(P.lo_only, -w, w, -d, d, 0, h - 0.04, lambda k, i: ("white", (0.50, 0.53, 0.55)))
    for z in (0.13, 0.87):
        for m in range(4):
            x = -0.55 + 0.367 * m
            with smooth(P.hi, angle=40):
                ps.cyl(P.hi, x, -0.15, [(0.152, z), (0.152, z + 0.30), (0.06, z + 0.38)], TANK, n=8)
                ps.cyl(P.hi, x, -0.15, [(0.085, z + 0.35), (0.085, z + 0.46)], STEEL, n=4)
        for x in (-0.36, 0.36):
            ps.box(P.md_only, x - 0.33, x + 0.33, -0.28, 0.28, z, z + 0.40, TANK)
        ps.patch(P.lo_only, front(-w, w, 0, h, -d), 0.06, 0.94, (z + 0.02) / h, (z + 0.42) / h, TANK)
    rails = (0.05, 0.80, 1.54)
    for z in rails:
        ps.box(P.hi, -w + 0.04, w - 0.04, -d, -d + 0.02, z, z + 0.03, STEEL, bottom=True)
    for m in range(13):
        x = -0.66 + 0.11 * m
        t = 0.02 if m == 6 else 0.006
        ps.face(P.hi, front(x - t, x + t, 0.06, 1.56, -d + 0.004), STEEL, (0, -1, 0))
        ps.face(P.hi, back(x - t, x + t, 0.06, 1.56, d - 0.004), STEEL, (0, 1, 0))
        if m % 2 == 0:
            ps.face(P.md_only, front(x - 0.01, x + 0.01, 0.06, 1.6, -d), STEEL, (0, -1, 0))
    for s in (-1, 1):
        for m in range(6):
            y = -0.30 + 0.12 * m
            ps.face(P.hi, [(s * (w - 0.006), y + t, z) for t, z in ((-0.006, 0.06), (0.006, 0.06), (0.006, 1.6), (-0.006, 1.6))], STEEL, (s, 0, 0))
    ps.box(P.hi, -0.05, 0.05, -d - 0.02, -d - 0.002, 0.84, 0.94, BLACK_DK, bottom=True)
    dia = lambda y, r: [(0.38 + a * r, y, 1.24 + b * r) for a, b in ((0, -1), (1, 0), (0, 1), (-1, 0))]
    ps.face(P.md, dia(-d - 0.006, 0.11), WHITE, (0, -1, 0))
    ps.face(P.md, dia(-d - 0.010, 0.095), ("white", (0.82, 0.12, 0.12)), (0, -1, 0))


def cart_blue(P):
    """Blue recycling cart on two wheels, 0.6 x 0.74 x 1.08 m: tapering tub, domed lid with a front lip, handle bar at the back; no mark on it."""
    ring = lambda w, y0, y1, z: [(-w, y0, z), (w, y0, z), (w, y1, z), (-w, y1, z)]
    ps.solid(P.lo_only, [ring(0.21, -0.25, 0.20, 0), ring(0.28, -0.35, 0.29, 0.97), ring(0.29, -0.37, 0.33, 0.98), ring(0.24, -0.30, 0.28, 1.07)],
             lambda k, i: CART_DK if k > 0 else CART)
    c = 0.05
    def soft(w, y0, y1, z):                                         # corners cut, so the tub shades round
        return [(-w + c, y0, z), (w - c, y0, z), (w, y0 + c, z), (w, y1 - c, z), (w - c, y1, z), (-w + c, y1, z), (-w, y1 - c, z), (-w, y0 + c, z)]
    with smooth(P.hi, angle=46):
        ps.solid(P.hi, [soft(0.21, -0.25, 0.20, 0), soft(0.27, -0.335, 0.28, 0.88), soft(0.295, -0.36, 0.305, 0.89), soft(0.295, -0.36, 0.305, 0.965)], CART)
        ps.solid(P.hi, [soft(0.305, -0.385, 0.32, 0.968), soft(0.305, -0.385, 0.32, 0.995), soft(0.27, -0.33, 0.30, 1.045), soft(0.15, -0.20, 0.20, 1.07)], CART_DK)
    ps.solid(P.md_only, [ring(0.21, -0.25, 0.20, 0), ring(0.28, -0.35, 0.29, 0.965)], CART)
    ps.solid(P.md_only, [ring(0.305, -0.385, 0.32, 0.968), ring(0.305, -0.385, 0.32, 0.995), ring(0.20, -0.26, 0.24, 1.07)], CART_DK, caps=(True, True))
    bar(P.md, (-0.24, 0.375, 0.965), (0.24, 0.375, 0.965), 0.016, CART_DK, n=5, caps=(True, True))
    for s in (-1, 1):
        ps.box(P.hi, s * 0.20 - 0.02, s * 0.20 + 0.02, 0.29, 0.385, 0.945, 0.985, CART_DK, bottom=True)
        x0, x1 = sorted((s * 0.235, s * 0.295))
        with smooth(P.B):
            ps.xcyl(P.hi, 0.235, 0.125, 0.125, x0, x1, BLACK_DK, n=14, caps=(True, True), phase=-3.5)
            ps.xcyl(P.hi, 0.235, 0.125, 0.065, *sorted((s * 0.29, s * 0.302)), ("white", (0.45, 0.47, 0.50)), n=8, caps=(s < 0, s > 0))
            ps.xcyl(P.md_only, 0.235, 0.125, 0.125, x0, x1, BLACK_DK, n=8, caps=(True, True), phase=-2)
    bar(P.hi, (-0.25, 0.235, 0.125), (0.25, 0.235, 0.125), 0.012, STEEL)
    ps.box(P.hi, -0.17, 0.17, -0.315, -0.28, 0.50, 0.53, CART_DK, bottom=True)                     # lift bar on the front
    for x in (-0.1, 0.1):
        ps.box(P.hi, x - 0.012, x + 0.012, -0.32, -0.24, 0.56, 0.86, CART_DK)


def ladder(P):
    """Aluminium ladder 3.0 m lying on its side along a wall: one rail on the ground, the other 0.42 m up, ten rungs between."""
    for z in (0.0, 0.38):
        ps.box(P.md, -1.5, 1.5, -0.03, 0.03, z, z + 0.04, GALV, bottom=z > 0)
        ps.box(P.lo_only, -1.5, 1.5, -0.03, 0.03, z, z + 0.05, GALV, bottom=z > 0)
        ps.box(P.hi, -1.5, 1.5, -0.045, 0.045, *((-0.0, 0.006) if z == 0 else (0.418, 0.426)), GALV, bottom=z > 0)        # rail flange
        for x in (-1.5, 1.5):
            ps.box(P.hi, x - 0.05, x + 0.05, -0.048, 0.048, z - (0 if z == 0 else 0.004), z + 0.05, ORANGE if x < 0 else BLACK, bottom=True)
    for k in range(10):
        x = -1.35 + 0.3 * k
        with smooth(P.hi):
            bar(P.hi, (x, 0, 0.03), (x, 0, 0.39), 0.016, STEEL, n=6)
        bar(P.md_only, (x, 0, 0.03), (x, 0, 0.39), 0.018, STEEL, n=3)
    for x in (-1.0, -0.33, 0.33, 1.0):
        sheet(P.lo_only, [(x - 0.03, 0, 0.04), (x + 0.03, 0, 0.04), (x, 0, 0.4)], STEEL)


def wheelbarrow(P):
    """Garden wheelbarrow 1.45 m: green tray sloping to the one wheel in front, wooden handles, two steel legs."""
    rim = [(-0.33, 0.35, 0.60), (0.33, 0.35, 0.60), (0.27, -0.55, 0.66), (-0.27, -0.55, 0.66)]
    floor = [(-0.20, 0.18, 0.33), (0.20, 0.18, 0.33), (0.17, -0.25, 0.33), (-0.17, -0.25, 0.33)]
    for B in (P.md, P.lo_only):
        for i in range(4):
            j = (i + 1) % 4
            sheet(B, [floor[i], floor[j], rim[j], rim[i]], TRAY, t=0.003)
        sheet(B, floor, TRAY_IN, t=0.003)
    for i in range(4):
        bar(P.hi, rim[i], rim[(i + 1) % 4], 0.012, TRAY)
    for s in (-1, 1):
        rail = [(0.045 * s, -0.56, 0.19), (0.19 * s, 0.05, 0.315), (0.28 * s, 0.72, 0.60)]
        for a, b in zip(rail, rail[1:]):
            bar(P.hi, a, b, 0.021, CEDAR[0], caps=(True, True))
        bar(P.md_only, rail[0], rail[2], 0.022, CEDAR[0], n=3)
        sheet(P.lo_only, [rail[0], (rail[2][0], rail[2][1], 0.57), rail[2]], CEDAR[0])
        bar(P.hi, (0.2635 * s, 0.60, 0.549), (0.283 * s, 0.745, 0.611), 0.027, BLACK_DK, n=6, caps=(True, True))
        leg = [(0.19 * s, 0.04, 0.32), (0.21 * s, 0.10, 0.012), (0.21 * s, 0.20, 0.012), (0.215 * s, 0.28, 0.40)]
        for a, b in zip(leg, leg[1:]):
            bar(P.hi, a, b, 0.012, STEEL)
        sheet(P.md_only, [leg[0], leg[1], leg[3]], STEEL, t=0.004)
        sheet(P.lo_only, [leg[0], leg[1], leg[3]], STEEL)
    with smooth(P.B):
        xc = lambda B, r, w, look, n: ps.xcyl(B, -0.56, 0.19, r, -w, w, look, n=n, caps=(True, True), phase=-n / 4)
        ps.solid(P.hi, [ps.circle((x, -0.56, 0.19), r, 16, "x", -4) for x, r in ((-0.04, 0.16), (-0.02, 0.19), (0.02, 0.19), (0.04, 0.16))], BLACK_DK, caps=(True, True))
        xc(P.hi, 0.10, 0.044, ("white", (0.85, 0.70, 0.20)), 10)
        xc(P.md_only, 0.19, 0.035, BLACK_DK, 8)
        xc(P.lo_only, 0.19, 0.035, BLACK_DK, 4)


def hose_reel(P):
    """Hose reel 0.6 m high: green garden hose wound on a drum between two grey side frames, crank at the right, the end trailing in front."""
    cy, cz = 0.0, 0.33
    grey = ("white", (0.50, 0.52, 0.54))
    with smooth(P.B, angle=70):
        n = 14
        xs = [(-0.16, 0.19)]
        for k in range(5):                                          # five turns of hose side by side
            x = -0.16 + 0.064 * k
            xs += [(x + 0.032, 0.215), (x + 0.064, 0.19)]
        ps.solid(P.hi, [ps.circle((x, cy, cz), r, n, "x") for x, r in xs], lambda k, i: HOSE if k % 2 == 0 else HOSE_DK, caps=(False, False))
        ps.xcyl(P.md_only, cy, cz, 0.21, -0.16, 0.16, HOSE, n=8, caps=(False, False))
        ps.xcyl(P.lo_only, cy, cz, 0.22, -0.17, 0.17, lambda k, i: HOSE if i >= 0 else grey, n=5, caps=(True, True))
        for s in (-1, 1):
            x0, x1 = sorted((s * 0.158, s * 0.172))
            ps.xcyl(P.hi, cy, cz, 0.255, x0, x1, BLACK, n=14, caps=(True, True))
            ps.xcyl(P.md_only, cy, cz, 0.255, x0, x1, BLACK, n=8, caps=(True, True))
    for s in (-1, 1):
        x = s * 0.20
        for y in (-0.22, 0.22):
            bar(P.hi, (x, y, 0.014), (x, 0.03 * (y > 0) - 0.03 * (y < 0), 0.60), 0.016, grey)
            sheet(P.lo_only, [(x, y - 0.03, 0), (x, y + 0.03, 0), (x, 0, 0.6)], grey)
            bar(P.md_only, (x, y, 0.014), (x, 0, 0.60), 0.016, grey, n=3)
        bar(P.hi, (x, -0.27, 0.016), (x, 0.27, 0.016), 0.018, grey, caps=(True, True))
    bar(P.hi, (-0.22, 0, 0.60), (0.22, 0, 0.60), 0.018, grey, caps=(True, True))
    bar(P.hi, (0.17, 0, cz), (0.25, 0, cz), 0.014, STEEL)
    bar(P.hi, (0.245, 0, cz), (0.245, -0.09, cz + 0.07), 0.012, STEEL)
    bar(P.hi, (0.24, -0.09, cz + 0.07), (0.33, -0.09, cz + 0.07), 0.018, BLACK_DK, n=6, caps=(True, True))
    trail = [(-0.05, -0.20, 0.25), (-0.05, -0.24, 0.05), (-0.06, -0.29, 0.014), (-0.02, -0.33, 0.013), (0.10, -0.33, 0.013)]
    for a, b in zip(trail, trail[1:]):
        bar(P.hi, a, b, 0.012, HOSE)
    bar(P.hi, trail[-1], (0.20, -0.33, 0.016), 0.016, ("white", (0.90, 0.68, 0.16)), n=5, caps=(True, True))


def birdhouse(P):
    """Nest box on a 2.2 m post: pale cedar, roof sloping to the front, a round hole."""
    wood, post = ("white", (0.82, 0.64, 0.42)), ("white", (0.50, 0.44, 0.37))
    ps.box(P.md, -0.045, 0.045, 0.01, 0.09, 0, 2.05, post)
    ps.box(P.lo_only, -0.05, 0.05, 0.0, 0.10, 0, 1.95, post)
    side = lambda x: [(x, -0.10, 1.82), (x, 0.07, 1.82), (x, 0.07, 2.16), (x, -0.10, 2.10)]
    ps.solid(P.lo, [side(-0.08), side(0.08)], wood, caps=(True, True))
    roof = lambda x: [(x, -0.17, 2.082), (x, 0.10, 2.178), (x, 0.10, 2.20), (x, -0.17, 2.104)]
    ps.solid(P.lo, [roof(-0.11), roof(0.11)], ("white", (0.42, 0.37, 0.33)), caps=(True, True))
    disc(P.hi, (0, -0.103, 2.0), 0.030, 12, post)
    disc(P.hi, (0, -0.106, 2.0), 0.022, 12, BLACK_DK)
    disc(P.md_only, (0, -0.104, 2.0), 0.03, 6, BLACK_DK)
    ycyl(P.hi, 0, 1.92, 0.006, -0.15, -0.09, post, n=5, caps=(True, False))
    for x in (-0.06, 0.06):
        for z in (1.845, 2.06):
            disc(P.hi, (x, -0.103, z), 0.005, 5, STEEL)


def gopher_mound(P):
    """Burrow of a Richardson's ground squirrel: a fan of dug earth 1.0 x 0.8 x 0.12 m, the hole at its back."""
    hx, hy = 0.0, 0.10
    wob = lambda a: 1 + 0.09 * math.sin(3 * a + 1) + 0.05 * math.sin(7 * a)
    def ring(t, z, n, lump):
        """t = 0 at the hole's rim .. 1 at the foot."""
        pts = []
        for k in range(n):
            a = 2 * math.pi * (k + 0.5) / n
            far = (0.48 * wob(a) * math.cos(a), 0.02 + 0.39 * wob(a) * math.sin(a))
            rim = (hx + 0.085 * math.cos(a), hy + 0.07 * math.sin(a))
            pts.append((*(p + (q - p) * t for p, q in zip(rim, far)), max(0.0, z * (1 - 0.35 * math.sin(a)) + lump * math.sin(5 * a + 9 * t))))
        return pts
    for B, n, zs in ((P.hi, 20, ((1, 0), (0.78, 0.035), (0.55, 0.075), (0.32, 0.11), (0.14, 0.115), (0, 0.095))),
                     (P.md_only, 10, ((1, 0), (0.55, 0.07), (0.18, 0.115), (0, 0.095))), (P.lo_only, 6, ((1, 0), (0.2, 0.12)))):
        with smooth(B):
            rings = [ring(t, z, n, 0 if t in (0, 1) else 0.008) for t, z in zs]
            for k, (a, b) in enumerate(zip(rings, rings[1:])):
                for i in range(n):
                    j = (i + 1) % n
                    ps.face(B, [a[i], a[j], b[j], b[i]], EARTH[(i * 7 + k * 5) % 3], (0, 0, 1))
            if n == 6:
                ps.face(B, rings[-1], BLACK_DK, (0, 0, 1))
                continue
            deep = [(hx + (x - hx) * 0.8, hy + 0.02 + (y - hy) * 0.8, 0.02) for x, y, _ in rings[-1]]
            for i in range(n):
                j = (i + 1) % n
                mid = [c - (p + q) / 2 for c, p, q in zip((hx, hy, 0.05), rings[-1][i], rings[-1][j])]
                ps.face(B, [rings[-1][i], rings[-1][j], deep[j], deep[i]], ("white", (0.28, 0.20, 0.14)), mid)
            ps.face(B, deep, ("white", (0.10, 0.07, 0.05)), (0, 0, 1))
    for k in range(9):                                              # clods down the fan
        a, t = 2.4 * k, 0.5 + 0.06 * (k % 5)
        x, y, s = 0.48 * t * math.cos(a), 0.02 + 0.39 * t * math.sin(a), 0.014 + 0.004 * (k % 3)
        ps.cyl(P.hi, x, y, [(s * 1.3, 0.02), (s, 0.07 + s * 0.8)], EARTH[k % 3], n=4)


KINDS = {"traffic_cone": traffic_cone, "wheel_stop": wheel_stop, "planter_box": planter_box, "pallet_stack": pallet_stack, "gas_cage": gas_cage,
         "cart_blue": cart_blue, "ladder": ladder, "wheelbarrow": wheelbarrow, "hose_reel": hose_reel, "birdhouse": birdhouse,
         "gopher_mound": gopher_mound}
