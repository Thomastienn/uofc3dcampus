"""Things people leave out on campus: parked bikes, lawn things, a terrace table. Yard and bed things: details_yard.py.
Each draw(P) as in models/_tools/PROPS.md; sizes and looks: refpack/life.md."""

import math

import propshapes as ps
from propparts import BLACK, BLACK_DK, GALV, STEEL, WHITE, disc, rtube, smooth

TYRE = ("white", (0.13, 0.13, 0.14))
SADDLE = ("white", (0.20, 0.17, 0.15))
GRIP = ("white", (0.34, 0.24, 0.17))
DECK = ("white", (0.80, 0.56, 0.32))
WHEEL_ORANGE = ("white", (0.93, 0.42, 0.12))
PLAID = (("white", (0.96, 0.91, 0.82)), ("white", (0.82, 0.32, 0.28)), ("white", (0.58, 0.10, 0.12)))    # no, one, two stripes
TEAL, NAVY = ("white", (0.13, 0.62, 0.62)), ("white", (0.14, 0.22, 0.42))
CORD = ("white", (0.86, 0.80, 0.66))
LIME = ("white", (0.74, 0.92, 0.20))
CUP, SLEEVE = ("white", (0.96, 0.94, 0.90)), ("white", (0.62, 0.44, 0.28))
PAPER = ("white", (0.95, 0.92, 0.84))
COVERS = [("white", c) for c in ((0.16, 0.38, 0.60), (0.85, 0.55, 0.15), (0.20, 0.47, 0.32), (0.66, 0.16, 0.20))]
CANOPY, CANOPY_DK = ("white", (0.90, 0.24, 0.24)), ("white", (0.80, 0.18, 0.19))
FLASK = ("white", (0.16, 0.42, 0.30))


def _normal(pts):
    a, b, c = pts[:3]
    u, v = [q - p for p, q in zip(a, b)], [q - p for p, q in zip(a, c)]
    n = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    ln = math.sqrt(sum(k * k for k in n))
    return [k / ln for k in n]


def sheet(B, pts, look, t=0.002, back=None):
    """Thin flat convex plate seen from both sides (the trim material culls back faces): two faces 2t apart, no rim."""
    n = _normal(pts)
    for s, lk in ((1, look), (-1, back or look)):
        ps.face(B, [tuple(p + s * t * k for p, k in zip(q, n)) for q in pts], lk, [s * k for k in n])


def bar(B, a, b, r, look, n=4, caps=(False, False)):
    """Straight n-gon rod from a to b, any direction."""
    d = [q - p for p, q in zip(a, b)]
    ln = math.sqrt(sum(k * k for k in d))
    k = min(range(3), key=lambda i: abs(d[i]))
    e = [1.0 if i == k else 0.0 for i in range(3)]
    side = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]
    m = math.sqrt(sum(c * c for c in side))
    assert ln > 0 and m > 0
    rtube(B, [a, b], r, n, look, side=[c / m for c in side], caps=caps)


def _wheel(P, y, r=0.34):
    """Bicycle wheel in the plane x = 0: hi a tyre with a silver rim inside and five spoke pairs, md a flat ring, lo six slivers."""
    at = lambda rr, a, x=0.0: (x, y + rr * math.cos(a), r + rr * math.sin(a))
    n = 16
    rings = [[at(r, a), at(r - 0.036, a, 0.015), at(r - 0.036, a, -0.015)] for a in (2 * math.pi * k / n for k in range(n + 1))]
    ps.solid(P.hi, rings, lambda k, i: STEEL if i == 1 else TYRE, caps=(False, False))
    for k in range(5):
        a = math.pi * (k + 0.3) / 5
        sheet(P.hi, [at(r - 0.034, a + b) for b in (-0.012, 0.012, math.pi - 0.012, math.pi + 0.012)], STEEL)
    bar(P.hi, (-0.055, y, r), (0.055, y, r), 0.02, STEEL, caps=(True, True))
    m = 10
    for k in range(m):
        a, b = 2 * math.pi * (k + 0.5) / m, 2 * math.pi * (k + 1.5) / m
        sheet(P.md_only, [at(r, a), at(r, b), at(r - 0.045, b), at(r - 0.045, a)], TYRE, t=0.008)
    for k in range(6):
        a, b = 2 * math.pi * (k + 0.5) / 6, 2 * math.pi * (k + 1.5) / 6
        sheet(P.lo_only, [at(r, a), at(r, b), at(r - 0.07, a)], TYRE, t=0.01)


def _bike(P, tubes, post, steer, reach, r):
    """tubes: frame lines ((y, z), (y, z)) in the middle plane; post: seat tube foot to saddle; steer: fork crown to stem top;
    reach: where the bar sits. The frame is near-white: the instance colour paints it, the rest stays dark."""
    front, rear, bb = (-0.51, 0.34), (0.51, 0.34), (0.07, 0.28)
    at = lambda p, x=0.0: (x, *p)
    for y in (front[0], rear[0]):
        _wheel(P, y)
    sad = post[1]
    for a, b in tubes:
        bar(P.hi, at(a), at(b), r, WHITE)
        bar(P.md_only, at(a), at(b), r * 1.2, WHITE, n=3)
    seat_top = tuple(a + 0.80 * (b - a) for a, b in zip(*post))
    bar(P.hi, at(post[0]), at(seat_top), r, WHITE)
    bar(P.hi, at(seat_top), (0, sad[0], sad[1] + 0.03), 0.012, STEEL)
    bar(P.md_only, at(post[0]), (0, sad[0], sad[1] + 0.03), r, WHITE, n=3)
    bar(P.hi, at(steer[0]), at(steer[1]), r * 1.15, WHITE)
    bar(P.hi, at(steer[1]), at(reach), 0.014, BLACK)
    bar(P.md_only, at(front), at(reach), r, WHITE, n=3)
    join = tuple(a + 0.72 * (b - a) for a, b in zip(*post))
    for s in (-1, 1):
        bar(P.hi, at(bb, 0.03 * s), at(rear, 0.05 * s), 0.011, WHITE)
        bar(P.hi, at(join, 0.02 * s), at(rear, 0.05 * s), 0.009, WHITE)
        bar(P.hi, at(steer[0], 0.035 * s), at(front, 0.05 * s), 0.012, WHITE)
        foot = (bb[0] - 0.10 * s, bb[1] - 0.13 * s)                                       # cranks at seven o'clock
        bar(P.hi, at(bb, 0.06 * s), at(foot, 0.07 * s), 0.011, STEEL, n=3)
        ps.box(P.hi, *sorted((0.07 * s, 0.16 * s)), foot[0] - 0.04, foot[0] + 0.04, foot[1] - 0.011, foot[1] + 0.011, BLACK_DK, bottom=True)
    for x, v in ((0.052, (0, 1, 0)), (0.046, (0, -1, 0))):
        disc(P.hi, at(bb, x), 0.085, 10, BLACK, u=v, v=(0, 0, 1))
    for a in ((bb, rear), (join, rear)):
        bar(P.md_only, at(a[0]), at(a[1]), 0.012, WHITE, n=3)
    rings = [[(-w, y, sad[1] + 0.02), (w, y, sad[1] + 0.02), (w * 0.7, y, sad[1] + h), (-w * 0.7, y, sad[1] + h)]
             for w, y, h in ((0.018, sad[0] - 0.15, 0.045), (0.035, sad[0] - 0.03, 0.05), (0.08, sad[0] + 0.11, 0.065))]
    ps.solid(P.hi, rings, SADDLE, caps=(True, True))
    ps.solid(P.md_only, [rings[0][:2] + rings[0][3:], rings[2][:2] + rings[2][3:]], SADDLE, caps=(False, True))
    line = lambda a, b, w: sheet(P.lo_only, [at(a), at((b[0] - w, b[1] - (0 if w else 0.05))), at((b[0] + w, b[1] + (0 if w else 0.05)))], WHITE, t=0.012)
    line(front, steer[1], 0.05)
    line(bb, sad, 0.06)
    line(steer[0], tubes[0][1], 0.0)
    line(rear, tubes[0][1], 0.06)
    sheet(P.lo_only, [(-0.25, reach[0], reach[1]), (0.25, reach[0], reach[1]), (0, reach[0] + 0.1, reach[1] - 0.03)], BLACK)
    sheet(P.lo_only, [(-0.07, sad[0] + 0.12, sad[1] + 0.05), (0.07, sad[0] + 0.12, sad[1] + 0.05), (0, sad[0] - 0.14, sad[1] + 0.04)], SADDLE)


def bike_upright(P):
    """City bike, 1.7 m: step-through frame, swept bar with brown grips, mudguards, a rear rack."""
    with smooth(P.B):
        _bike(P, [((-0.385, 0.74), (0.14, 0.50)), ((-0.39, 0.67), (0.07, 0.28))], ((0.07, 0.28), (0.235, 0.94)),
              ((-0.40, 0.64), (-0.355, 0.86)), (-0.34, 1.01), 0.018)
        path = [(-0.31, -0.08, 1.05), (-0.25, -0.24, 1.06), (-0.05, -0.34, 1.01), (0.05, -0.34, 1.01), (0.25, -0.24, 1.06), (0.31, -0.08, 1.05)]
        rtube(P.hi, path, 0.014, 4, lambda k, i: GRIP if k in (-1, 0, 4, 5) else STEEL, side=(0, 0, 1))
        rtube(P.md_only, [path[0], path[1], path[4], path[5]], 0.016, 3, BLACK, side=(0, 0, 1))
        for y, a0, a1 in ((-0.51, 20, 125), (0.51, 15, 150)):
            arc = [math.radians(a0 + (a1 - a0) * k / 4) for k in range(5)]
            ps.solid(P.hi, [[(x, y + rr * math.cos(a), 0.34 + rr * math.sin(a)) for x, rr in ((-0.026, 0.355), (0, 0.372), (0.026, 0.355))]
                            for a in arc], BLACK, caps=(False, False))
        ps.box(P.hi, -0.06, 0.06, 0.33, 0.74, 0.735, 0.75, BLACK, bottom=True)
        for s in (-1, 1):
            bar(P.hi, (0.05 * s, 0.62, 0.737), (0.05 * s, 0.51, 0.35), 0.006, BLACK, n=3)


def bike_drop(P):
    """Road bike, 1.7 m: level top tube, drop bar, a bottle on the down tube."""
    with smooth(P.B):
        _bike(P, [((-0.375, 0.82), (0.20, 0.80)), ((-0.395, 0.72), (0.07, 0.28))], ((0.07, 0.28), (0.25, 0.98)),
              ((-0.41, 0.66), (-0.37, 0.86)), (-0.46, 0.93), 0.017)
        bar(P.hi, (-0.2, -0.46, 0.93), (0.2, -0.46, 0.93), 0.014, BLACK)
        bar(P.md_only, (-0.21, -0.48, 0.92), (0.21, -0.48, 0.92), 0.016, BLACK, n=3)
        for s in (-0.2, 0.2):
            hook = [(s, -0.46, 0.93), (s, -0.56, 0.925), (s, -0.605, 0.86), (s, -0.56, 0.79), (s, -0.45, 0.78)]
            rtube(P.hi, hook, 0.015, 4, BLACK_DK, caps=(True, True))
            sheet(P.md_only, [hook[0], hook[2], hook[3]], BLACK_DK, t=0.008)
        bar(P.hi, (0, -0.235, 0.60), (0, -0.11, 0.48), 0.036, LIME, n=6, caps=(True, True))


def longboard(P):
    """Longboard 1.0 x 0.24 m on its wheels: pintail wooden deck, two dark stripes, orange wheels."""
    half = ((-0.50, 0.04), (-0.44, 0.085), (-0.25, 0.118), (0.10, 0.12), (0.32, 0.095), (0.45, 0.055), (0.50, 0.015))
    dip = lambda x: 0.108 + 0.045 * (x / 0.5) ** 2
    for B, st in ((P.hi, half), (P.md_only, half[1:5] + half[6:]), (P.lo_only, (half[0], half[3], half[6]))):
        ps.solid(B, [[(x, -w, dip(x)), (x, w, dip(x)), (x, w, dip(x) + 0.014), (x, -w, dip(x) + 0.014)] for x, w in st], DECK, caps=(True, True))
    for s in (-1, 1):
        q = [(half[k][0], s * half[k][1] * 0.30, dip(half[k][0]) + 0.0165) for k in range(1, 6)]
        for a, b in zip(q, q[1:]):
            ps.face(P.hi, [a, b, (b[0], b[1] + s * 0.018, b[2]), (a[0], a[1] + s * 0.018, a[2])], BLACK_DK, (0, 0, 1))
    for x in (-0.33, 0.30):
        bar(P.hi, (x, -0.10, 0.036), (x, 0.10, 0.036), 0.012, STEEL)
        ps.box(P.md, x - 0.03, x + 0.03, -0.035, 0.035, 0.036, dip(x) + 0.002, STEEL)
        for s in (-1, 1):
            y0, y1 = sorted((s * 0.075, s * 0.125))
            for B, n in ((P.hi, 10), (P.md_only, 5)):
                with smooth(B):
                    ring = lambda y: [(px, y, pz) for px, _, pz in ((x + 0.036 * math.sin(a), 0, 0.036 - 0.036 * math.cos(a)) for a in (2 * math.pi * k / n for k in range(n)))]
                    ps.solid(B, [ring(y0), ring(y1)], WHEEL_ORANGE, caps=(True, True))
        ps.box(P.lo_only, x - 0.03, x + 0.03, -0.12, 0.12, 0, 0.1, WHEEL_ORANGE)


def picnic_blanket(P):
    """Plaid blanket 1.6 x 1.6 m with slight folds; a flask, a plate with two apples. hi cells are the stripes of the plaid."""
    wave = lambda x, y: 0.012 + 0.011 * math.sin(5.1 * x + 2.2 * y) + 0.008 * math.sin(3.1 * y - 4.0 * x + 1)
    for B, n in ((P.hi, 11), (P.md_only, 7), (P.lo_only, 3)):
        side = [-0.8]
        for k in range(n):                                         # the coloured stripes narrower than the ground between
            side.append(side[-1] + (0.085 if k % 2 == (n == 3) else 0.1625))
        scale = 1.6 / (side[-1] + 0.8)
        side = [-0.8 + (c + 0.8) * scale for c in side]
        z = lambda x, y: 0.005 if max(abs(x), abs(y)) > 0.79 else max(0.012, wave(x, y) + 0.008)
        with smooth(B):
            for i in range(n):
                for j in range(n):
                    q = [(x, y, z(x, y)) for x, y in ((side[i], side[j]), (side[i + 1], side[j]), (side[i + 1], side[j + 1]), (side[i], side[j + 1]))]
                    ps.face(B, q, PLAID[(i % 2) + (j % 2)], (0, 0, 1))
    for B, n in ((P.hi, 10), (P.md_only, 5)):
        with smooth(B):
            ps.cyl(B, 0.28, 0.20, [(0.13, 0.03), (0.15, 0.052)], WHITE, n=n)
            ps.cyl(B, -0.30, 0.34, [(0.042, 0.005), (0.042, 0.21), (0.036, 0.22), (0.034, 0.28)][::3 if n == 5 else 1],
                   lambda k, i: STEEL if k >= 2 else FLASK, n=6 if n == 10 else 4)
    for x, y, c in ((0.25, 0.17, (0.78, 0.12, 0.10)), (0.33, 0.235, (0.55, 0.74, 0.20))):
        with smooth(P.hi):
            ps.cyl(P.hi, x, y, [(0.02, 0.05), (0.038, 0.075), (0.033, 0.105), (0.008, 0.11)], ("white", c), n=5)


def hammock(P):
    """Nylon camping hammock slung along X, its ends at x = +-2, z = 1.5 (no posts: the trees hold it); a book in the grass below."""
    half = 1.38
    low = lambda x: 0.55 + 0.55 * (x / half) ** 2
    for B, n, m in ((P.hi, 10, 4), (P.md_only, 6, 3), (P.lo_only, 3, 2)):
        rows = []
        for k in range(n + 1):
            x = half * (2 * k / n - 1)
            f = max(0.0, 1 - (x / half) ** 2) ** 0.6
            w, d = 0.04 + 0.44 * f, 0.03 + 0.24 * f                # half width of the mouth, how far the belly hangs under the rim
            rows.append([(x, w * math.sin(a) / math.sin(1.25), low(x) + d * (1 - math.cos(a)) / (1 - math.cos(1.25)))
                         for a in (1.25 * (2 * j / m - 1) for j in range(m + 1))])
        with smooth(B):
            for a, b in zip(rows, rows[1:]):
                for j in range(m):
                    sheet(B, [a[j], b[j], b[j + 1], a[j + 1]], NAVY if m > 2 and j in (0, m - 1) else TEAL, t=0.003)
    for s in (-1, 1):
        a, b = (s * (half - 0.01), 0, low(half) + 0.011), (s * 2, 0, 1.5)
        bar(P.hi, a, b, 0.012, CORD)
        bar(P.md_only, a, b, 0.014, CORD, n=3)
        sheet(P.lo_only, [a, (b[0], 0, b[2] - 0.02), (b[0], 0, b[2] + 0.02)], CORD)
    _book(P.md, 0.35, 0.55, 0, 0.5, COVERS[1])
    ps.box(P.lo_only, 0.25, 0.45, 0.45, 0.6, 0, 0.03, COVERS[1])


def _ico():
    """Unit icosahedron: 12 corners, its 20 faces as index triples."""
    g = (1 + math.sqrt(5)) / 2
    v = [p for a in (-1, 1) for b in (-g, g) for p in ((0, a, b), (a, b, 0), (b, 0, a))]
    near = lambda p, q: abs(math.dist(p, q) - 2) < 1e-6
    tris = [(i, j, k) for i in range(12) for j in range(i + 1, 12) for k in range(j + 1, 12)
            if near(v[i], v[j]) and near(v[j], v[k]) and near(v[i], v[k])]
    return [tuple(c / math.hypot(1, g) for c in p) for p in v], tris


def ball_soccer(P):
    """Size 5 ball, 0.22 m: twelve dark pentagons, twenty white hexagons."""
    r = 0.11
    v, tris = _ico()
    put = lambda p, z=0.0: tuple(c * r + (r + z if i == 2 else 0) for i, c in enumerate(p))
    unit = lambda p: tuple(c / math.sqrt(sum(q * q for q in p)) for c in p)
    cut = lambda i, j: unit([a + (b - a) * 0.34 for a, b in zip(v[i], v[j])])
    pent = []
    for i in range(12):
        nb = [j for j in range(12) if j != i and math.dist(v[i], v[j]) < 1.1]
        ring = [nb[0]]
        while len(ring) < 5:
            ring.append(next(j for j in nb if j not in ring and math.dist(v[j], v[ring[-1]]) < 1.1))
        pent.append(([cut(i, j) for j in ring], BLACK_DK))
    hexa = [([cut(i, j), cut(j, i), cut(j, k), cut(k, j), cut(k, i), cut(i, k)], WHITE) for i, j, k in tris]
    with smooth(P.B):
        for loop, look in pent + hexa:
            mid = unit([sum(c) for c in zip(*loop)])
            for a, b in zip(loop, loop[1:] + loop[:1]):
                ps.face(P.hi, [put(mid), put(a), put(b)], look, mid)
            ps.face(P.md_only, [put(p) for p in loop], look, mid)
        for t in tris:
            p = [v[i] for i in t]
            ps.face(P.lo_only, [put(q, -0.0163) for q in p], BLACK if t[0] in (0, 3) else WHITE, [sum(c) for c in zip(*p)])


def flying_disc(P):
    """Flying disc 0.27 m lying in the grass: rolled rim, flat top with a ring."""
    look = lambda k, i: WHITE if k == 3 else WHEEL_ORANGE
    for B, n in ((P.hi, 20), (P.md_only, 10)):
        with smooth(B):
            ps.cyl(B, 0, 0, [(0.131, 0), (0.135, 0.014), (0.118, 0.027), (0.085, 0.031), (0.07, 0.0312)], look, n=n)
    ps.cyl(P.lo_only, 0, 0, [(0.135, 0), (0.11, 0.03)], WHEEL_ORANGE, n=6)


def coffee_cup(P):
    """Paper cup 0.15 m with a brown sleeve and a white sip lid."""
    rz = [(0.029, 0), (0.033, 0.045), (0.036, 0.046), (0.040, 0.098), (0.038, 0.099), (0.041, 0.128), (0.045, 0.13), (0.044, 0.140), (0.038, 0.142), (0.037, 0.150)]
    look = lambda k, i: SLEEVE if k in (1, 2, 3) else CUP if k in (0, 4) else WHITE
    with smooth(P.hi, angle=35):
        ps.cyl(P.hi, 0, 0, rz, look, n=14)
    ps.box(P.hi, -0.006, 0.006, -0.030, -0.024, 0.149, 0.1512, BLACK_DK)
    ps.cyl(P.md_only, 0, 0, [(0.029, 0), (0.034, 0.045), (0.040, 0.1), (0.044, 0.13), (0.038, 0.15)], lambda k, i: SLEEVE if k == 1 else WHITE, n=8)
    ps.cyl(P.lo_only, 0, 0, [(0.029, 0), (0.034, 0.045), (0.040, 0.1), (0.042, 0.15)], lambda k, i: SLEEVE if k == 1 else WHITE, n=4)


def _book(B, x, y, z, ang, cover, l=0.26, w=0.19, h=0.035):
    """Closed book: two boards and a spine round a paper block that stands back at three sides."""
    c, s = math.cos(ang), math.sin(ang)
    def slab(u0, u1, v0, v1, z0, z1, look):
        sq = lambda zz: [(x + c * u - s * v, y + s * u + c * v, zz) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        ps.solid(B, [sq(z0), sq(z1)], look, (z0 > 0, True))
    slab(-l / 2, l / 2, -w / 2, w / 2, z, z + 0.004, cover)
    slab(-l / 2 + 0.006, l / 2 - 0.006, -w / 2 + 0.006, w / 2 - 0.002, z + 0.003, z + h - 0.003, PAPER)
    slab(-l / 2, l / 2, -w / 2, w / 2, z + h - 0.004, z + h, cover)
    e = l / 2 + 0.0015
    sq = lambda v: [(x + c * u - s * v, y + s * u + c * v, zz) for u, zz in ((-e, z + 0.0015), (e, z + 0.0015), (e, z + h + 0.0015), (-e, z + h + 0.0015))]
    ps.solid(B, [sq(w / 2 - 0.004), sq(w / 2 + 0.005)], cover, (False, True))


def books(P):
    """Three closed books in a loose pile and an open one beside it, plain covers."""
    for B in (P.hi, P.md_only):
        for k, (ang, h) in enumerate(((0.1, 0.040), (-0.25, 0.028), (0.35, 0.034))[:3 if B is P.hi else 2]):
            _book(B, -0.19, 0, (0, 0.0405, 0.069)[k], ang, COVERS[k], l=0.27 - 0.02 * k, h=h)
    ps.box(P.lo_only, -0.32, -0.06, -0.1, 0.1, 0, 0.09, COVERS[0])
    for s in (-1, 1):                                               # open book: pages rise from the gutter and fall to the edge
        xs = [(0.0, 0.010), (0.03, 0.026), (0.09, 0.024), (0.155, 0.010)]
        for (a, za), (b, zb) in zip(xs, xs[1:]):
            ps.face(P.md, [(0.17 + s * a, -0.11, za), (0.17 + s * b, -0.11, zb), (0.17 + s * b, 0.11, zb), (0.17 + s * a, 0.11, za)], PAPER, (0, 0, 1))
        for k in range(6):                                          # lines of print, too fine to read
            y = 0.075 - 0.03 * k
            ps.face(P.hi, [(0.17 + s * a, yy, z) for a, yy, z in ((0.035, y, 0.0275), (0.088, y, 0.0258), (0.088, y + 0.008, 0.0258), (0.035, y + 0.008, 0.0275))],
                    ("white", (0.55, 0.53, 0.50)), (0, 0, 1))
    ps.box(P.md, 0.005, 0.335, -0.118, 0.118, 0, 0.008, COVERS[3])
    ps.face(P.lo_only, [(0.01, -0.11, 0.02), (0.33, -0.11, 0.02), (0.33, 0.11, 0.02), (0.01, 0.11, 0.02)], PAPER, (0, 0, 1))


def umbrella_table(P):
    """Terrace table of MacEwan Hall: a red six-sided umbrella 2.3 m across, its tip at 2.6 m, over a round black table, four stools."""
    def canopy(B, rings, under):
        for z in (0, -0.012) if under else (0,):
            look = (lambda k, i: CANOPY_DK if i % 2 else CANOPY) if z == 0 else (lambda k, i: CANOPY_DK)
            for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
                a, b = ps.circle((0, 0, z0 + z), r0, 6), ps.circle((0, 0, z1 + z), r1, 6)
                for i in range(6):
                    j = (i + 1) % 6
                    q = [a[i], a[j], b[j], b[i]] if r1 > 0.01 else [a[i], a[j], (0, 0, z1 + z)]
                    out = (math.cos(math.pi * (i + 1) / 3), math.sin(math.pi * (i + 1) / 3), 1.5)
                    ps.face(B, q, look(0, i), out if z == 0 else [-c for c in out])
    canopy(P.hi, [(1.17, 2.02), (1.15, 2.14), (0.6, 2.42), (0.0, 2.58)], True)
    canopy(P.md_only, [(1.17, 2.02), (1.15, 2.14), (0.0, 2.58)], True)
    canopy(P.lo_only, [(1.17, 2.05), (0.0, 2.58)], False)
    with smooth(P.hi):
        ps.cyl(P.hi, 0, 0, [(0.022, 0.05), (0.022, 2.56)], STEEL, n=6, caps=(False, False))
        ps.cyl(P.hi, 0, 0, [(0.02, 2.57), (0.03, 2.60), (0.005, 2.65)], STEEL, n=6)
        ps.cyl(P.hi, 0, 0, [(0.25, 0), (0.24, 0.05), (0.05, 0.08)], BLACK_DK, n=10)
        ps.cyl(P.hi, 0, 0, [(0.47, 0.70), (0.475, 0.735)], BLACK, n=16, caps=(True, True))
    for k in range(6):
        a = math.pi * (k + 0.5) / 3
        bar(P.hi, (0.02 * math.cos(a), 0.02 * math.sin(a), 2.0), (0.62 * math.cos(a), 0.62 * math.sin(a), 2.385), 0.007, STEEL, n=3)
    for B, n in ((P.md_only, 8), (P.lo_only, 4)):
        ps.cyl(B, 0, 0, [(0.47, 0.70), (0.475, 0.735)], BLACK, n=n)
        ps.cyl(B, 0, 0, [(0.03, 0), (0.03, 2.5)], STEEL, n=3, caps=(False, False))
    for k in range(4):
        a = math.pi * (k + 0.5) / 2
        x, y = 0.78 * math.cos(a), 0.78 * math.sin(a)
        with smooth(P.hi):
            ps.cyl(P.hi, x, y, [(0.17, 0.43), (0.175, 0.455)], BLACK, n=8, caps=(True, True))
        for m in range(3):
            b = 2 * math.pi * m / 3 + a
            bar(P.hi, (x + 0.18 * math.cos(b), y + 0.18 * math.sin(b), 0), (x + 0.09 * math.cos(b), y + 0.09 * math.sin(b), 0.432), 0.011, BLACK, n=3)
        ps.cyl(P.md_only, x, y, [(0.13, 0), (0.17, 0.45)], BLACK, n=4)
        ps.face(P.lo_only, ps.circle((x, y, 0.45), 0.2, 4), BLACK, (0, 0, 1))


def aframe_blank(P):
    """Sandwich board 0.62 x 1.0 m: wooden frame, plain dark boards, two side chains; no text."""
    wood, slate = ("white", (0.72, 0.50, 0.31)), ("white", (0.19, 0.22, 0.21))
    top, foot, w = (0.035, 1.0), (0.29, 0.0), 0.31
    for s in (-1, 1):                                              # the front leaf, then the same turned half round
        outer = [(-s * x, -s * y, z) for x, y, z in ((-w, -foot[0], foot[1]), (w, -foot[0], foot[1]), (w, -top[0], top[1]), (-w, -top[0], top[1]))]
        inner = [(x, y - s * 0.022, z) for x, y, z in outer]
        ps.solid(P.md, [inner, outer], wood, caps=(True, True))
        sheet(P.lo_only, outer, wood, t=0.01)
        ps.patch(P.lo_only, outer, 0.09, 0.91, 0.16, 0.93, slate, off=0.02)
        ps.patch(P.md, outer, 0.09, 0.91, 0.16, 0.93, slate)
        ps.patch(P.md, [inner[1], inner[0], inner[3], inner[2]], 0.09, 0.91, 0.16, 0.93, slate)
        for u in (0.25, 0.75):                                     # hinges over the top
            x = -w + 2 * w * u
            ps.box(P.hi, x - 0.03, x + 0.03, *sorted((s * 0.004, s * 0.04)), 0.995, 1.006, STEEL, bottom=True)
        x = s * (w - 0.02)
        bar(P.hi, (x, -0.17, 0.40), (x, 0, 0.36), 0.005, GALV, n=3)
        bar(P.hi, (x, 0, 0.36), (x, 0.17, 0.40), 0.005, GALV, n=3)


KINDS = {"bike_upright": bike_upright, "bike_drop": bike_drop, "longboard": longboard, "picnic_blanket": picnic_blanket, "hammock": hammock,
         "ball_soccer": ball_soccer, "disc": flying_disc, "coffee_cup": coffee_cup, "books": books, "umbrella_table": umbrella_table,
         "aframe_blank": aframe_blank}
