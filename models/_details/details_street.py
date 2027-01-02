"""Kinds of models/_details (build_details.py) for streets and squares: boards, posts, planters, a curved bench, a pergola, a gravel bed.
Size of board_slate read from the City aerial of Sep 2026 (foot, posts and shadow at 57.3, 199.8 and 139.1, 241.3), of tub_concrete too;
the others are the usual ones. Each draw(P) as in models/_tools/PROPS.md."""

import math
import random

import propshapes as ps
from details_life import bar
from details_south import GRAVEL, STONES
from details_yard import LAVENDER, LEAF, SOIL, _tuft
from propparts import BLACK, BLACK_DK, STEEL, WHITE, WOOD, WOOD_DK, both, front, smooth
from props_lamps import hexlook

CONC, CONC_DK = ("concrete", (0.96, 0.96, 0.95)), ("concrete", (0.80, 0.79, 0.77))
SLATE, SLATE_LT, CHALK = hexlook("34383C"), hexlook("4A5056"), hexlook("C9CCC8")
POST_RED, POST_RED_DK, BAND = hexlook("B8272B"), hexlook("8E1C20"), hexlook("8FA3AE")
TIMBER, TIMBER_DK = hexlook("A07A55"), hexlook("84623F")
PALE, INK, SKY, FIELD = hexlook("E9E7DD"), hexlook("7C8284"), hexlook("9DBFD0"), hexlook("86A56C")
GRASS = [hexlook(h) for h in ("B7A765", "9AA35A", "C9BA7C")]
BUSH = [hexlook(h) for h in ("4F7A3A", "44692F", "5E8A45")]


def bush(B, x, y, z0, r, h, n, seed=0):
    """Lumpy low-poly shrub: rings of n points, each pushed in or out at random."""
    rng = random.Random(seed)
    levels = ((0.55, 0), (1.0, 0.38), (0.72, 0.78)) if n > 5 else ((0.75, 0), (1.0, 0.5))
    rings = [[(x + r * s * f * math.cos(a), y + r * s * f * math.sin(a), z0 + h * (t + (rng.uniform(-0.07, 0.07) if t else 0)))
              for k in range(n) for a, f in ((2 * math.pi * (k + 0.5) / n, rng.uniform(0.82, 1.14)),)] for s, t in levels]
    rings.append([(x + 0.12 * r * (px - x) / r, y + 0.12 * r * (py - y) / r, z0 + h) for px, py, _ in rings[-1]])
    ps.solid(B, rings, lambda k, i: BUSH[(k + i) % 3])


def trough(B, ring_out, ring_in, z, zs, look, soil=SOIL):
    """Rim and inner wall of a planter whose outer wall is drawn apart, filled to zs."""
    n = len(ring_out)
    for k in range(n):
        m = (k + 1) % n
        (ax, ay), (bx, by), (cx, cy), (dx, dy) = ring_out[k], ring_out[m], ring_in[m], ring_in[k]
        ps.face(B, [(ax, ay, z), (bx, by, z), (cx, cy, z), (dx, dy, z)], look, (0, 0, 1))
        ps.face(B, [(dx, dy, z), (cx, cy, z), (cx, cy, zs), (dx, dy, zs)], look, (-dx - cx, -dy - cy, 0))
    ps.face(B, [(x, y, zs) for x, y in ring_in], soil, (0, 0, 1))


def board_slate(P):
    """Directional board 1.98 m high: a dark slate panel between two black posts on a round-ended concrete foot 1.75 x 0.42 m.
    The pale rows stand for the names, which nobody can read here."""
    foot = lambda n, r: [(s * 0.665 + r * math.sin(a) * s, -r * math.cos(a) * s) for s in (1, -1) for a in (math.pi * k / n for k in range(n + 1))]
    ps.box(P.lo_only, -0.87, 0.87, -0.2, 0.2, 0, 0.12, CONC)
    for B, n in ((P.md_only, 3), (P.hi, 7)):
        ps.solid(B, [[(x, y, 0) for x, y in foot(n, 0.21)], [(x, y, 0.12) for x, y in foot(n, 0.19)]], CONC)
    for s in (-1, 1):
        ps.box(P.lo, *sorted((s * 0.57, s * 0.66)), -0.045, 0.045, 0.11, 1.98, BLACK_DK)
        ps.box(P.hi, *sorted((s * 0.53, s * 0.7)), -0.09, 0.09, 0.115, 0.135, BLACK)
        for z in (0.95, 1.75):
            ps.box(P.hi, *sorted((s * 0.52, s * 0.585)), -0.035, 0.035, z, z + 0.07, STEEL, bottom=True)
    ps.solid(P.lo_only, [[(x, y, z) for x, y in ((-0.575, -0.02), (0.575, -0.02), (0.575, 0.02), (-0.575, 0.02))] for z in (0.76, 1.93)], SLATE, (False, False))
    ps.box(P.md, -0.575, 0.575, -0.02, 0.02, 0.76, 1.93, SLATE, bottom=True)
    ps.patch(P.lo_only, front(-0.57, 0.57, 0.76, 1.93, -0.02), 0.1, 0.8, 0.78, 0.86, CHALK)
    both(P.md_only, -0.57, 0.57, 0.76, 1.93, -0.02, 0.02, [(0.08, 0.6, 0.84, 0.91, CHALK)] + [(0.08, u, v, v + 0.035, CHALK) for u, v in
         ((0.78, 0.68), (0.66, 0.54), (0.84, 0.4), (0.6, 0.26), (0.74, 0.12))])
    rows = [(0.08, 0.6, 0.85, 0.91, CHALK), (0.08, 0.92, 0.795, 0.803, SLATE_LT)]
    for k, w in enumerate((0.5, 0.36, 0.56, 0.42, 0.3, 0.52, 0.4, 0.47)):
        v = 0.7 - 0.086 * k
        rows += [(0.08, 0.08 + w * 0.45, v, v + 0.03, CHALK), (0.1 + w * 0.45, 0.1 + w, v, v + 0.03, CHALK), (0.84, 0.9, v, v + 0.03, CHALK)]
    both(P.hi, -0.57, 0.57, 0.76, 1.93, -0.02, 0.02, rows)


def panel_info(P):
    """Low outdoor panel 0.95 x 0.62 m on two legs, tilted to a reader standing in front; a picture and rows of pale grey, no text."""
    lo, hi = (-0.28, 0.74), (0.24, 1.08)                          # (y, z) of the panel's lower and upper edge
    ln = math.hypot(hi[0] - lo[0], hi[1] - lo[1])
    dy, dz = (hi[0] - lo[0]) / ln, (hi[1] - lo[1]) / ln
    at = lambda x, t, d: (x, lo[0] + dy * ln * t + dz * d, lo[1] + dz * ln * t - dy * d)     # t up the panel, d into it
    face = [at(-0.475, 0, 0), at(0.475, 0, 0), at(0.475, 1, 0), at(-0.475, 1, 0)]
    ps.solid(P.lo, [[at(x, t, 0.045) for x, t in ((-0.475, 0), (0.475, 0), (0.475, 1), (-0.475, 1))], face], BLACK, (True, True))
    ps.patch(P.lo, face, 0.04, 0.96, 0.05, 0.95, PALE)
    ps.patch(P.lo_only, face, 0.08, 0.5, 0.3, 0.8, FIELD, off=0.01)
    ps.patch(P.md, face, 0.08, 0.5, 0.25, 0.5, FIELD, off=0.008)
    ps.patch(P.md, face, 0.08, 0.5, 0.5, 0.78, SKY, off=0.008)
    for v, u in ((0.85, 0.7), (0.68, 0.9), (0.56, 0.86), (0.44, 0.91), (0.32, 0.8)):
        ps.patch(P.md, face, 0.08 if v > 0.8 else 0.56, u, v, v + 0.045, INK, off=0.008)
    for v, u in ((0.2, 0.9), (0.12, 0.72)):
        ps.patch(P.hi, face, 0.08, u, v, v + 0.03, INK, off=0.008)
    for s in (-1, 1):
        y, z = 0.06, 0.74 + (0.06 + 0.28) * dz / dy
        ps.box(P.lo, *sorted((s * 0.34, s * 0.40)), y - 0.035, y + 0.035, 0, z - 0.02, BLACK_DK)
        ps.box(P.hi, *sorted((s * 0.31, s * 0.43)), y - 0.07, y + 0.07, 0, 0.015, BLACK)
        for dx in (-0.045, 0.045):
            for yy in (y - 0.052, y + 0.052):
                ps.cyl(P.hi, s * 0.37 + dx, yy, [(0.009, 0.014), (0.009, 0.028)], STEEL, n=6)
        bar(P.hi, (s * 0.37, -0.2, 0.755), (s * 0.37, 0.2, 1.01), 0.022, BLACK)


def lane_post(P):
    """Flexible white lane post 0.9 m high on a black base, two reflective bands near the top."""
    r = 0.045
    zs, look = (0.03, 0.55, 0.62, 0.68, 0.75, 0.9), lambda k, i: BAND if k in (1, 3) else WHITE
    ps.cyl(P.lo_only, 0, 0, [(0.1, 0), (0.1, 0.05)], BLACK_DK, n=4)
    ps.cyl(P.lo_only, 0, 0, [(0.05, 0.04), (0.05, 0.55), (0.05, 0.72), (0.05, 0.9)], lambda k, i: BAND if k == 1 else WHITE, n=3)
    with smooth(P.md_only, P.hi):
        for B, n in ((P.md_only, 7), (P.hi, 14)):
            ps.cyl(B, 0, 0, [(0.11, 0), (0.1, 0.025), (0.06, 0.045)], BLACK_DK, n=n)
            ps.cyl(B, 0, 0, [(r, z) for z in zs], look, n=n)
    for s in (-1, 1):
        ps.cyl(P.hi, s * 0.08, 0, [(0.01, 0.03), (0.01, 0.046)], STEEL, n=6)


def guard_post_red(P):
    """Red steel guard post 0.14 m thick, 1.1 m high, rounded top, on a small concrete collar."""
    ps.cyl(P.lo_only, 0, 0, [(0.07, 0), (0.07, 1.05), (0.03, 1.1)], POST_RED, n=5)
    dome = [(0.07, 0.02), (0.07, 1.04), (0.06, 1.075), (0.035, 1.095)]
    with smooth(P.md_only, P.hi):
        for B, n in ((P.md_only, 8), (P.hi, 16)):
            ps.cyl(B, 0, 0, dome, POST_RED, n=n)
            ps.cyl(B, 0, 0, [(0.13, 0), (0.12, 0.03)], CONC_DK, n=n)
        ps.cyl(P.hi, 0, 0, [(0.073, 0.03), (0.073, 0.12)], POST_RED_DK, n=16, caps=(False, True))


def tub_concrete(P):
    """Round concrete tub 0.72 m across, 0.5 m high, wider at the rim, with a shrub to 1.05 m."""
    circ = lambda r, n: [p[:2] for p in ps.circle((0, 0, 0), r, n)]
    ps.cyl(P.lo_only, 0, 0, [(0.29, 0), (0.36, 0.5)], CONC, n=6, caps=(False, False))
    ps.face(P.lo_only, [(x, y, 0.49) for x, y in circ(0.36, 6)], SOIL, (0, 0, 1))
    bush(P.lo_only, 0, 0, 0.49, 0.36, 0.5, 4, 3)
    for B, n in ((P.md_only, 8), (P.hi, 20)):
        with smooth(B):
            ps.cyl(B, 0, 0, [(0.29, 0), (0.34, 0.4), (0.36, 0.41), (0.36, 0.5)] if B is P.hi else [(0.29, 0), (0.36, 0.5)], CONC, n=n, caps=(False, False))
            trough(B, circ(0.36, n), circ(0.3, n), 0.5, 0.45, CONC)
    bush(P.md_only, 0, 0, 0.44, 0.38, 0.6, 7, 3)
    for k, (x, y, r, h) in enumerate(((0, 0, 0.35, 0.58), (-0.2, -0.13, 0.17, 0.34), (0.22, -0.06, 0.16, 0.4), (0.03, 0.22, 0.17, 0.36))):
        bush(P.hi, x, y, 0.44, r, h, 7 if k else 10, 11 + k)


def planter_long(P):
    """Concrete planter 3 x 1 x 0.5 m: three shrubs with grasses and lavender between them."""
    rect = lambda a, b: [(-a, -b), (a, -b), (a, b), (-a, b)]
    for B in (P.lo_only, P.md):
        ps.solid(B, [[(x, y, z) for x, y in rect(1.5, 0.5)] for z in (0, 0.5)], CONC, (False, False))
    ps.face(P.lo_only, [(x, y, 0.495) for x, y in rect(1.5, 0.5)], SOIL, (0, 0, 1))
    trough(P.md, rect(1.5, 0.5), rect(1.38, 0.38), 0.5, 0.43, CONC)
    spots = ((-0.95, 0.03, 0.36, 0.5), (0.05, 0.05, 0.4, 0.62), (0.98, 0.0, 0.35, 0.46))
    for k, (x, y, r, h) in enumerate(spots):
        if k != 1:
            bush(P.lo_only, x * 0.8, y, 0.48, 0.48, 0.58, 3, k)
        bush(P.md_only, x, y, 0.42, r, h, 5, k)
        bush(P.hi, x, y, 0.42, r, h, 9, k)
    bush(P.hi, -0.62, -0.2, 0.42, 0.18, 0.28, 6, 8)
    bush(P.hi, 0.62, -0.18, 0.42, 0.19, 0.3, 6, 9)
    for k, x in enumerate((-1.28, -0.45, 0.45, 1.26)):
        _tuft(P.md, x, 0.1, 0.43, 5, 0.5, 0.22, LEAF if k % 2 else GRASS, w=0.025, seed=k)
        _tuft(P.hi, x, 0.1, 0.43, 4, 0.42, 0.26, GRASS if k % 2 else LEAF, seed=k + 5)
        _tuft(P.hi, x + 0.1, -0.24, 0.43, 5, 0.3, 0.14, [LEAF[0], LAVENDER], seed=k)
    for s in (-1, 1):
        for x in (-0.5, 0.5):                                       # joints between the cast panels
            q = front(-1.5, 1.5, 0, 0.5, -0.5) if s < 0 else [(1.5, 0.5, 0), (-1.5, 0.5, 0), (-1.5, 0.5, 0.5), (1.5, 0.5, 0.5)]
            ps.patch(P.hi, q, 0.5 + x / 3 - 0.002, 0.5 + x / 3 + 0.002, 0, 1, CONC_DK)


def bench_curved(P):
    """Backless bench on a 3 m arc of radius 3.5 m, 0.5 m deep, 0.45 m high: three bent wood slats on a concrete base.
    The hollow side is the front."""
    R, half, y0 = 3.5, 1.5 / 3.5, -3.35                             # y0: centre of the arc, so that the footprint's middle is the origin
    p = lambda r, t, z: (r * math.sin(t), y0 + r * math.cos(t), z)

    def arc(B, ra, rb, za, zb, n, look, trim=0.0, bottom=False):
        ts = [-half + trim + (2 * half - 2 * trim) * k / n for k in range(n + 1)]
        ps.solid(B, [[p(ra, t, za), p(rb, t, za), p(rb, t, zb), p(ra, t, zb)] for t in ts],
                 lambda k, i: None if i == 0 and not bottom else look, (True, True))

    arc(P.lo_only, R - 0.25, R + 0.25, 0.3, 0.45, 2, WOOD)
    arc(P.lo_only, R - 0.17, R + 0.17, 0, 0.31, 2, CONC, trim=0.03)
    arc(P.md_only, R - 0.17, R + 0.17, 0, 0.395, 5, CONC, trim=0.03)
    arc(P.hi, R - 0.17, R + 0.17, 0, 0.36, 10, CONC, trim=0.03)
    for k in range(2):
        arc(P.md_only, R - 0.25 + 0.255 * k, R - 0.005 + 0.255 * k, 0.385, 0.45, 5, (WOOD, WOOD_DK)[k], bottom=False)
    for k in range(3):
        arc(P.hi, R - 0.25 + 0.17 * k, R - 0.09 + 0.17 * k, 0.4, 0.45, 10, (WOOD, WOOD_DK)[k % 2], bottom=True)
    for k in range(5):                                              # steel bearers between base and slats
        t = (-0.8 + 0.4 * k) * half
        c, s = math.cos(t), math.sin(t)
        q = [(x * c + (y + R) * s, y0 + (y + R) * c - x * s) for x, y in ((-0.025, -0.22), (0.025, -0.22), (0.025, 0.22), (-0.025, 0.22))]
        ps.solid(P.hi, [[(*v, z) for v in q] for z in (0.35, 0.405)], BLACK, (True, False))


def trellis(P):
    """Timber pergola bay 3 x 2.4 m, 2.55 m high: four posts, a beam along each long side, rafters across."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 1.25, sy * 0.95
            ps.box(P.md, x - 0.07, x + 0.07, y - 0.07, y + 0.07, 0, 2.22, TIMBER_DK)
            ps.cyl(P.lo_only, x, y, [(0.1, 0), (0.1, 2.3)], TIMBER_DK, n=3, caps=(False, False))
            ps.box(P.hi, x - 0.09, x + 0.09, y - 0.09, y + 0.09, 0, 0.1, BLACK_DK)
            for s in (-1, 1):                                       # knee braces along the beam
                if s != sx:
                    bar(P.hi, (x + s * 0.05, y, 1.75), (x + s * 0.5, y, 2.22), 0.045, TIMBER_DK)
    for sy in (-1, 1):
        ps.box(P.md, -1.5, 1.5, sy * 0.95 - 0.045, sy * 0.95 + 0.045, 2.2, 2.4, TIMBER, bottom=True)
    for k in range(3):                                              # lo: three wide flats stand for the rafters
        x = -1.2 + 1.2 * k
        ps.face(P.lo_only, [(x - 0.2, -1.2, 2.55), (x + 0.2, -1.2, 2.55), (x + 0.2, 1.2, 2.55), (x - 0.2, 1.2, 2.55)], TIMBER, (0, 0, 1))
    for sy in (-1, 1):
        y = sy * 0.95
        for f in (-1, 1):
            ps.face(P.lo_only, [(-1.5, y + f * 0.045, 2.3), (1.5, y + f * 0.045, 2.3), (1.5, y + f * 0.045, 2.5), (-1.5, y + f * 0.045, 2.5)], TIMBER, (0, f, 0))
    for k in range(5):
        x = -1.35 + 2.7 * k / 4
        ps.box(P.md_only, x - 0.04, x + 0.04, -1.2, 1.2, 2.38, 2.55, TIMBER)
    for k in range(9):                                              # hi: rafters with ends cut back below
        x = -1.38 + 2.76 * k / 8
        prof = [(-1.05, 2.39), (1.05, 2.39), (1.2, 2.47), (1.2, 2.55), (-1.2, 2.55), (-1.2, 2.47)]
        ps.solid(P.hi, [[(xx, y, z) for y, z in prof] for xx in (x - 0.025, x + 0.025)], (TIMBER, TIMBER_DK)[k % 2], (True, True))


def gravel_bed(P):
    """Flat 4 x 2 m bed of gravel, 4 cm proud of the ground: field stones and clumps of dry grass. Beds laid side by side join."""
    ps.box(P.lo, -2, 2, -1, 1, 0, 0.04, GRAVEL)
    rng = random.Random(4)

    def stone(B, x, y, r, n):
        look, turn, flat = rng.choice(STONES), rng.random() * 6.3, rng.uniform(0.5, 0.75)
        at = lambda k, s, z: (x + s * r * math.cos(turn + 2 * math.pi * k / n), y + 0.8 * s * r * math.sin(turn + 2 * math.pi * k / n), z)
        ps.solid(B, [[at(k, s, z) for k in range(n)] for s, z in ((0.9, 0.03), (1, 0.03 + 0.35 * r * flat), (0.55, 0.03 + r * flat))][0 if n > 4 else 1:], look)

    big = ((-1.25, 0.35, 0.3), (0.35, -0.3, 0.34), (1.4, 0.4, 0.27))
    for x, y, r in big:
        ps.solid(P.lo_only, [[(x + s * r * math.cos(a), y + 0.8 * s * r * math.sin(a), z) for a in (0.4, 2.5, 4.6)] for s, z in ((1, 0.03), (0.5, 0.03 + 0.6 * r))], STONES[0])
        stone(P.md, x, y, r, 5)
    for x, y, r in ((-0.85, 0.05, 0.17), (0.85, -0.55, 0.19), (-1.6, -0.55, 0.16)):
        stone(P.md, x, y, r, 3 if r < 0.17 else 4)
    for k in range(9):
        stone(P.hi, -1.75 + 0.43 * k, rng.choice((-1, 1)) * rng.uniform(0.55, 0.85), rng.uniform(0.07, 0.12), 4)
    for k, (x, y) in enumerate(((-0.35, 0.5), (1.0, 0.05), (-1.15, -0.45), (1.65, -0.5))):
        _tuft(P.md_only, x, y, 0.04, 5, 0.55, 0.28, GRASS, w=0.03, seed=k)
        _tuft(P.hi, x, y, 0.04, 11, 0.5, 0.32, GRASS, seed=k + 3)
        if k < 2:
            for a in (0.3, 2.4):
                ps.face(P.lo_only, [(x - 0.2 * math.cos(a), y - 0.2 * math.sin(a), 0.04), (x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), 0.04), (x, y, 0.5)], GRASS[0], (math.sin(a), -math.cos(a), 0))


KINDS = {"board_slate": board_slate, "panel_info": panel_info, "lane_post": lane_post, "guard_post_red": guard_post_red,
         "tub_concrete": tub_concrete, "planter_long": planter_long, "bench_curved": bench_curved, "trellis": trellis, "gravel_bed": gravel_bed}
