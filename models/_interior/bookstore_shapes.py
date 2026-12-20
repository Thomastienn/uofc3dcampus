"""Shared by build_bookstore.py and bookstore_apparel.py: the store's colours and small shapes.

Importing it adds the palette to interiorkit.COL. That must stay after the build_places import, which sets some of the
same names.
"""

import math

from mathutils import Vector

import interiorkit as bi
from build_places import disc

PALETTE = {
    "maple": "CDAE7C", "maple_dk": "A8875A", "slat": "C6AC82", "groove": "8A744F", "tile": "A7A8A5", "grout": "7C7D7A",
    "crimson": "B3202C", "wine": "6E1F2A", "charcoal": "3B3E42", "navy": "27364F", "heather": "A3A6A9", "cream": "E8DEC6",
    "gold": "D9A72C", "forest": "2F5C45", "olive": "6E7A4B", "sky": "6FA4C9", "pink": "D98C9C", "teal": "2D7F80",
    "paper": "EFEDE6", "belt": "2456A6", "screen": "3F5368",
}
bi.COL.update({k: (*[bi.lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1.0) for k, h in PALETTE.items()})

APPAREL = ("crimson", "charcoal", "heather", "crimson", "navy", "cream", "wine", "black")


def prism(M, ring, z0, z1, colour, bottom=True):
    """Upright prism over a counterclockwise xy ring."""
    n = len(ring)
    cx, cy = sum(p[0] for p in ring) / n, sum(p[1] for p in ring) / n
    for i in range(n):
        (ax, ay), (bx, by) = ring[i], ring[(i + 1) % n]
        M.face([(ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1)], colour, ((ax + bx) / 2 - cx, (ay + by) / 2 - cy, 0))
    M.face([(x, y, z1) for x, y in ring], colour, (0, 0, 1))
    if bottom:
        M.face([(x, y, z0) for x, y in ring], colour, (0, 0, -1))


def turned(cx, cy, a, w, d):
    """Ring of a w x d rectangle centred at (cx, cy), turned by a."""
    c, s = math.cos(a), math.sin(a)
    return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]


def post(M, x, y, z0, z1, r, colour, n=8):
    disc(M, (x, y, (z0 + z1) / 2), "z", r, z1 - z0, colour, n)


def slab(M, outline, y0, y1, colour):
    """Flat shape in xz (counterclockwise seen from -Y) extruded from y0 to y1: hung garments."""
    n = len(outline)
    cx, cz = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
    for i in range(n):
        (ax, az), (bx, bz) = outline[i], outline[(i + 1) % n]
        out = Vector((bz - az, 0, ax - bx))
        M.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], colour, out)
    for y, f in ((y0, -1), (y1, 1)):
        M.face([(x, y, z) for x, z in outline], colour, (0, f, 0))


def folded(M, rnd, x, y, z, colours, w=0.26, d=0.26):
    """Stack of folded garments standing on a surface at z, one colour per layer."""
    c = rnd.choice(colours)
    for k in range(rnd.randint(2, 4)):
        j = 0.004 * k  # each layer inside the one below, or it reads as detached
        M.box(x - w / 2 + j, x + w / 2 - j, y - d / 2 + j, y + d / 2 - j, z - 0.004 + k * 0.035, z + 0.033 + k * 0.035,
              c if k % 3 else rnd.choice(colours), skip=("-z",))
