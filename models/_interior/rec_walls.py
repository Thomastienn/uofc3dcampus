"""Studio wall, bouldering wall and roped climbing wall modules (build_rec.py). Frame: X across, back = +Y.

Evidence: mirrored walls and barres in the studios (kinesiology.ucalgary.ca/facility-spaces); moulded rock panels
with holds, cracks and chimneys on the climbing wall, 13 m high, over a grey padded floor
(outdoor-centre.ucalgary.ca/climbingbouldering-wall and its photos). The wall is two models that line up: rec_climb fills
the basement storey (KNB 80A), rec_climb_top rises another 8.8 m through the open room above it (KNB 180O).
"""

import math
import random

from build_places import GOODS, bar, disc

# ----------------------------------------------------------- studios, climbing ----
def rec_mirror(M):
    """Studio wall module, 2 m: floor-standing mirror (back = +Y)."""
    M.box(-0.99, 0.99, 0.1, 0.16, 0, 2.5, "steel_dk", skip=("-z",))
    M.box(-0.96, 0.96, 0.088, 0.102, 0.08, 2.45, "mirror")


def rec_barre(M):
    """The mirror module with a barre."""
    rec_mirror(M)
    for x in (-0.7, 0.7):
        bar(M, (x, 0.09, 1.02), (x, -0.13, 1.02), 0.035, "steel")
    bar(M, (-1.0, -0.13, 1.05), (1.0, -0.13, 1.05), 0.05, "wood")


def holds(M, rnd, n, point):
    """n coloured holds; point(u, v) -> a position on the wall face for u, v in 0..1."""
    for i in range(n):
        p = point((i % 4 + rnd.uniform(0.15, 0.85)) / 4, (i // 4 + rnd.uniform(0.15, 0.85)) / math.ceil(n / 4))
        disc(M, (p[0], p[1] - (i % 7) * 0.0015, p[2]), "y", rnd.uniform(0.04, 0.08), 0.09, rnd.choice(GOODS[:6]), n=5)


def facet(M, x0, x1, y_low, y_high, z0, z1, colour):
    """Climbing panel leaning from y_low (bottom) to y_high (top), solid back to y = 0.95."""
    f = [(x0, y_low, z0), (x1, y_low, z0), (x1, y_high, z1), (x0, y_high, z1)]
    M.face(f, colour, (0, -1, 0))
    M.face([(x0, 0.95, z1), (x1, 0.95, z1), (x1, y_high, z1), (x0, y_high, z1)], colour, (0, 0, 1))
    for x, s in ((x0, -1), (x1, 1)):
        M.face([(x, y_low, z0), (x, y_high, z1), (x, 0.95, z1), (x, 0.95, z0)], "rock_dk", (s, 0, 0))


def rec_boulder(M):
    """Bouldering wall, 4 m module: three panels (slab to overhang), holds, thick crash mat."""
    rnd = random.Random(17)
    M.box(-2.0, 2.0, -1.0, 0.95, 0, 0.3, "navy", skip=("-z",))
    for k, (low, high) in enumerate(((0.35, 0.75), (0.7, 0.05), (0.6, 0.45))):
        x0, x1 = -2.0 + k * 4 / 3, -2.0 + (k + 1) * 4 / 3
        facet(M, x0, x1, low, high, 0.3, 3.3, ("rock", "top", "rock")[k])
        holds(M, rnd, 20, lambda u, v: (x0 + u * (x1 - x0), low + (high - low) * v - 0.035, 0.3 + 3 * v))


def climb_column(M, x, z0, rows, per, seed):
    """One 2 m column of the roped wall from z0: `rows` bands of moulded panels, cracks and ledges, `per` holds each."""
    rnd = random.Random(seed)
    ys = (0.55, 0.3, 0.6, 0.15, 0.4)
    for k in range(rows):
        a, b, lo = ys[k % 4], ys[k % 4 + 1], z0 + k * 0.87
        for x0, x1, d in ((x - 1.0, x - 0.12, 0.0), (x - 0.08, x + 1.0, 0.12)):
            facet(M, x0, x1, a + d, b + d, lo + 0.0015 * (k > 0), lo + 0.87, ("rock", "rock_dk")[(k + (d > 0)) % 2])
            holds(M, rnd, per, lambda u, v: (x0 + u * (x1 - x0), a + d + (b - a) * v - 0.035, lo + 0.87 * v))
    M.box(x - 0.121, x - 0.079, 0.9, 0.95, z0, z0 + rows * 0.87, "black")       # crack between the panel columns
    bar(M, (x + 0.45, 0.45, z0 + rows * 0.87), (x + 0.45, -0.3, z0), 0.025, "yellow")   # top rope


def rec_climb(M):
    """Roped climbing wall, lower storey: seven 2 m columns (14 m) over a grey padded floor."""
    M.box(-7.0, 7.0, -0.55, 0.95, 0, 0.12, "dark", skip=("-z",))
    for i in range(7):
        climb_column(M, -6.0 + 2 * i, 0.12, 4, 5, 5 + i)


def rec_climb_top(M):
    """The same wall above the basement storey, to 13 m from its foot: anchor rail on top."""
    for i in range(7):
        climb_column(M, -6.0 + 2 * i, 0.0, 10, 3, 50 + i)
    bar(M, (-6.98, 0.45, 8.72), (6.98, 0.45, 8.72), 0.07, "steel")
