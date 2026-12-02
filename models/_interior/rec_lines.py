"""Floor surfaces and painted lines shared by the recreation venues (rec_venues.py).

A line is a flat box standing on its surface, so it never floats; lines that may cross get different
heights (`h`, steps of 3 mm) so no two tops are coplanar.
"""

import math

from mathutils import Vector

import build_interior as bi

STEP = 0.003


class At:
    """Draws into mesh M turned by `turn` (radians about z) and moved to (x, y); same face/box calls as bi.Mesh."""

    def __init__(self, M, x=0.0, y=0.0, turn=0.0):
        self.M, self.o, self.c, self.s = M, Vector((x, y, 0)), math.cos(turn), math.sin(turn)

    def _r(self, p):
        return Vector((self.c * p[0] - self.s * p[1], self.s * p[0] + self.c * p[1], p[2]))

    def face(self, pts, colour, facing, mat=0, smooth=False):
        return self.M.face([self._r(p) + self.o for p in pts], colour, self._r(facing), mat, smooth)

    box = bi.Mesh.box                                                       # draws through self.face


def slab(M, w, d, top, colour, x=0.0, y=0.0):
    """Floor surface w (x) by d (y) centred at (x, y)."""
    M.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, top, colour, skip=("-z",))


def line(M, a, b, base, colour, h=1, width=0.08):
    """Straight painted line from a to b (xy) on a surface at height `base`."""
    ax, ay, bx, by = *a, *b
    length = math.hypot(bx - ax, by - ay)
    At(M, (ax + bx) / 2, (ay + by) / 2, math.atan2(by - ay, bx - ax)).box(
        -length / 2, length / 2, -width / 2, width / 2, base, base + h * STEP, colour, skip=("-z",))


def rect(M, x, y, w, d, base, colour, h, width=0.08):
    """Outline w by d centred at (x, y): sides along x at height h, sides along y at h + 1."""
    for s in (-1, 1):
        line(M, (x - w / 2, y + s * d / 2), (x + w / 2, y + s * d / 2), base, colour, h, width)
        line(M, (x + s * w / 2, y - d / 2), (x + s * w / 2, y + d / 2), base, colour, h + 1, width)


def arc(cx, cy, r, a0, a1, n=16):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def ribbon(M, inner, outer, base, top, colour):
    """Raised band between two matching point lists (xy): top and both sides, ends closed unless the band is a loop."""
    loop = math.dist(inner[0], inner[-1]) < 1e-6
    n = len(inner) - 1
    mid = lambda i: (Vector((*inner[i], 0)) + Vector((*outer[i], 0))) / 2
    for i in range(n):
        j = i + 1
        M.face([(*inner[i], top), (*outer[i], top), (*outer[j], top), (*inner[j], top)], colour, (0, 0, 1))
        for side, other in ((inner, outer), (outer, inner)):
            p, q = side[i], side[j]
            out = Vector((p[0] + q[0] - other[i][0] - other[j][0], p[1] + q[1] - other[i][1] - other[j][1], 0))
            M.face([(*p, base), (*q, base), (*q, top), (*p, top)], colour, out)
    if not loop:
        for i, k in ((0, 1), (n, n - 1)):
            M.face([(*inner[i], base), (*outer[i], base), (*outer[i], top), (*inner[i], top)], colour, mid(i) - mid(k))


def curve(M, cx, cy, r, a0, a1, base, colour, h, width=0.08, n=16):
    ribbon(M, arc(cx, cy, r - width / 2, a0, a1, n), arc(cx, cy, r + width / 2, a0, a1, n), base, base + h * STEP, colour)
