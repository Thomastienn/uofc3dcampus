"""Bookstore fixtures that show clothes and bags: slatwalls, folded-top gondola, garment racks, lab coats.

Each function fills one Mesh; build_bookstore.py builds and exports them.
"""

import math
import random

from bookstore_shapes import APPAREL, folded, post, prism, slab, turned
from build_places import bar

EARTHY = ("forest", "olive", "heather", "forest", "cream", "charcoal")


def top_shape(x, z, w, h):
    """A sweatshirt or tee seen flat: neck at z, hem at z - h."""
    pts = ((-0.22, -1), (0.22, -1), (0.22, -0.34), (0.34, -0.55), (0.5, -0.47), (0.3, -0.08), (0.1, 0), (-0.1, 0),
           (-0.3, -0.08), (-0.5, -0.47), (-0.34, -0.55), (-0.22, -0.34))
    return [(x + u * w, z + v * h) for u, v in pts]


# ----------------------------------------------------------- slatwalls ----
def slatwall(M):
    """2 m slatted wood display wall: board 2.4 m high, back at y = 0.17, face at y = 0.11."""
    M.box(-1.0, 1.0, 0.11, 0.17, 0, 2.4, "slat")
    for k in range(11):
        z = 0.22 + k * 0.2
        M.box(-0.995, 0.995, 0.104, 0.113, z, z + 0.018, "groove", skip=("+y",))


def slat_tops(M):
    """Hoodie and tee shown high on the slatwall, a shelf of folded tops under them."""
    rnd = random.Random(5)
    slatwall(M)
    slab(M, top_shape(-0.45, 2.212, 0.74, 0.82), 0.04, 0.108, "crimson")
    slab(M, [(-0.55, 2.2), (-0.35, 2.2), (-0.37, 2.33), (-0.45, 2.37), (-0.53, 2.33)], 0.05, 0.109, "wine")
    slab(M, top_shape(0.45, 2.16, 0.66, 0.72), 0.06, 0.108, "navy")
    for z in (0.45, 0.95):
        M.box(-0.95, 0.95, -0.17, 0.115, z, z + 0.03, "maple")
        for i in range(6):
            folded(M, rnd, -0.78 + i * 0.312, -0.03, z + 0.03, APPAREL)


def slat_caps(M):
    """Rows of caps on pegs."""
    rnd = random.Random(8)
    slatwall(M)
    for r, z in enumerate((0.8, 1.25, 1.7, 2.1)):
        for i in range(5):
            x, c = -0.76 + i * 0.38, rnd.choice(("crimson", "crimson", "black", "paper", "heather", "navy"))
            prism(M, [(x - 0.11, 0.0), (x - 0.06, -0.04), (x + 0.06, -0.04), (x + 0.11, 0.0), (x + 0.11, 0.112), (x - 0.11, 0.112)],
                  z, z + 0.09, c)
            M.box(x - 0.07, x + 0.07, -0.11, 0.0, z - 0.004, z + 0.014, c)
            M.box(x - 0.05, x + 0.05, -0.01, 0.108, z + 0.086, z + 0.125, c, skip=("-z",))
    M.box(-0.95, 0.95, -0.17, 0.115, 0.4, 0.43, "maple")
    for i in range(6):
        folded(M, rnd, -0.78 + i * 0.312, -0.03, 0.43, APPAREL)


def slat_bags(M):
    """Backpacks hung in two rows."""
    rnd = random.Random(13)
    slatwall(M)
    for z in (0.7, 1.55):
        for i in range(4):
            x, c = -0.72 + i * 0.48, rnd.choice(("crimson", "crimson", "black", "charcoal", "navy", "heather"))
            slab(M, [(x - 0.17, z), (x + 0.17, z), (x + 0.18, z + 0.36), (x + 0.09, z + 0.5), (x - 0.09, z + 0.5), (x - 0.18, z + 0.36)],
                 -0.05, 0.108, c)
            M.box(x - 0.12, x + 0.12, -0.09, -0.046, z + 0.04, z + 0.22, rnd.choice((c, "black", "heather")), skip=("+y",))
            bar(M, (x, 0.06, z + 0.49), (x, 0.108, z + 0.6), 0.025, "black")


# ----------------------------------------------------------- apparel floor fixtures ----
def stepshelf(M):
    """Stepped light wood gondola, 1.4 x 0.8: folded tops on three tiers each side."""
    rnd = random.Random(21)
    for x in (-0.7, 0.665):
        slab(M, [(y, z) for y, z in ((x, 0), (x + 0.035, 0), (x + 0.035, 1.28), (x, 1.28))], -0.07, 0.07, "maple_dk")
        M.box(x, x + 0.035, -0.4, -0.065, 0, 0.3, "maple_dk", skip=("+y",))
        M.box(x, x + 0.035, 0.065, 0.4, 0, 0.3, "maple_dk", skip=("-y",))
    M.box(-0.675, 0.675, -0.05, 0.05, 0.05, 1.24, "maple")
    for z, d in ((0.24, 0.39), (0.62, 0.32), (1.0, 0.27)):
        for s in (-1, 1):
            M.box(-0.672, 0.672, min(s * 0.045, s * d), max(s * 0.045, s * d), z, z + 0.03, "maple")
            for i in range(4):
                folded(M, rnd, -0.49 + i * 0.327, s * (d + 0.05) / 2, z + 0.03, APPAREL, 0.27, d - 0.09)
    for i in range(4):
        folded(M, rnd, -0.49 + i * 0.327, 0, 1.24, APPAREL, 0.24, 0.12)


def rack(M):
    """Straight rail, 1.5 m, tops hung side by side with shoulders showing."""
    rnd = random.Random(31)
    for x in (-0.73, 0.73):
        bar(M, (x, 0, 0.03), (x, 0, 1.56), 0.04, "steel")
        M.box(x - 0.035, x + 0.035, -0.29, 0.29, 0, 0.045, "charcoal")
    bar(M, (-0.745, 0, 1.54), (0.745, 0, 1.54), 0.032, "steel")
    x = -0.64
    while x < 0.63:
        low, c = rnd.uniform(0.74, 0.92), rnd.choice(APPAREL)
        prism(M, turned(x, 0, rnd.uniform(-0.08, 0.08), 0.05, 0.4), low, 1.4, c)
        prism(M, turned(x, 0, 0, 0.032, 0.24), 1.395, 1.47, c, False)
        bar(M, (x, 0, 1.46), (x, 0, 1.535), 0.012, "steel_dk")
        x += rnd.uniform(0.085, 0.105)


def rack_round(M):
    """Round rack, 1.1 m across, green and grey tops hung radially."""
    rnd = random.Random(37)
    post(M, 0, 0, 0, 0.04, 0.3, "charcoal", 12)
    post(M, 0, 0, 0.035, 1.5, 0.03, "steel")
    n = 20
    ring = [(0.34 * math.cos(2 * math.pi * k / n), 0.34 * math.sin(2 * math.pi * k / n), 1.4) for k in range(n)]
    for k in range(n):
        bar(M, ring[k], ring[(k + 1) % n], 0.028, "steel")
    for k in range(0, n, 5):
        bar(M, (0, 0, 1.46), ring[k], 0.022, "steel")
    for k in range(n):
        a = 2 * math.pi * (k + 0.5) / n
        c = rnd.choice(EARTHY)
        prism(M, turned(0.37 * math.cos(a), 0.37 * math.sin(a), a, 0.34, 0.055), rnd.uniform(0.7, 0.85), 1.32, c)
        prism(M, turned(0.34 * math.cos(a), 0.34 * math.sin(a), a, 0.2, 0.034), 1.315, 1.41, c, False)


def labcoats(M):
    """Rail of white lab coats."""
    for x in (-0.68, 0.68):
        bar(M, (x, 0, 0.03), (x, 0, 1.68), 0.04, "steel")
        M.box(x - 0.035, x + 0.035, -0.28, 0.28, 0, 0.045, "charcoal")
    bar(M, (-0.695, 0, 1.66), (0.695, 0, 1.66), 0.032, "steel")
    for i in range(10):
        x = -0.54 + i * 0.12
        prism(M, turned(x, 0, 0, 0.055, 0.42), 0.55 + 0.01 * (i % 3), 1.5, "paper")
        prism(M, turned(x, 0, 0, 0.034, 0.24), 1.495, 1.57, "white", False)
        bar(M, (x, 0, 1.56), (x, 0, 1.655), 0.012, "steel_dk")
