"""Shape helpers for small models (propkit): closed solids of trim-sheet swatch faces in an mk.Builder.

A `look` is (swatch, srgb tint) for every face, or a function (k, i) -> look | None (None skips the
face): k = segment between rings k and k+1, i = edge of the ring; caps get k = -1 (first ring) and
k = len(rings) - 1 (last ring), i = -1. Swatches: models/_shared/facade_trim.json "swatches".
Tints are sRGB multipliers <= 1 over the swatch (they only darken).
"""

import math

import modelkit as mk

ONE = (1, 1, 1)


def _mid(pts):
    return [sum(c) / len(pts) for c in zip(*pts)]


def _look(look, k, i):
    return look(k, i) if callable(look) else look


def face(B, pts, look, facing):
    """One flat face with a swatch look, wound so its normal points along `facing`; over 4 corners it is
    triangulated (convex polygons only)."""
    sw, tint = look
    f = B.face(pts, B.uv_flat(sw, pts), tint, facing=facing)
    if len(pts) > 4:
        mk.bmesh.ops.triangulate(B.bm, faces=[f])
    return f


def solid(B, rings, look, caps=(False, True)):
    """Solid through stacked loops of 3D points (same count, convex sections): side quads, then caps.
    Every face turns away from the middle of its own pair of loops, so tapered, bent and slanted parts work."""
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        m = _mid(a + b)
        for i in range(len(a)):
            lk = _look(look, k, i)
            if lk:
                q = [a[i], a[(i + 1) % len(a)], b[(i + 1) % len(a)], b[i]]
                face(B, q, lk, [c - mc for c, mc in zip(_mid(q), m)])
    for k, ring, near, on in ((-1, rings[0], rings[1], caps[0]), (len(rings) - 1, rings[-1], rings[-2], caps[1])):
        lk = on and _look(look, k, -1)
        if lk:
            face(B, ring, lk, [c - n for c, n in zip(_mid(ring), _mid(near))])


def box(B, x0, x1, y0, y1, z0, z1, look, bottom=False):
    sq = lambda z: [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    solid(B, [sq(z0), sq(z1)], look, (bottom, True))


def circle(c, r, n, axis="z", phase=0.5):
    """n points on a circle around c (x, y, z) in the plane normal to `axis`, starting at angle
    360 * phase / n; phase = -n / 4 puts a vertex at the bottom of an x-axis circle (a wheel on the ground)."""
    out = []
    for k in range(n):
        a = 2 * math.pi * (k + phase) / n
        u, v = r * math.cos(a), r * math.sin(a)
        out.append({"z": (c[0] + u, c[1] + v, c[2]), "x": (c[0], c[1] + u, c[2] + v)}[axis])
    return out


def cyl(B, cx, cy, rz, look, n=8, caps=(False, True)):
    """Vertical stacked circles: rz = [(r, z), ...] bottom to top (a tapered pole, a dome, a bowl, a cone with r=0)."""
    solid(B, [circle((cx, cy, z), r, n) for r, z in rz], look, caps)


def xcyl(B, cy, cz, r, x0, x1, look, n=8, caps=(False, True), phase=0.5):
    """Cylinder along X from x0 to x1 (a wheel, an axle). caps[1] closes the x1 end."""
    solid(B, [circle((x, cy, cz), r, n, "x", phase) for x in (x0, x1)], look, caps)


def tube(B, path, t, look, x=0.0, caps=(False, False)):
    """Square tube (side t) along a polyline in the plane at x: path = [(y, z), ...]; corners mitred."""
    rings = []
    for i, (y, z) in enumerate(path):
        ns = []
        for (ay, az), (by, bz) in [(path[j], path[j + 1]) for j in (i - 1, i) if 0 <= j < len(path) - 1]:
            l = math.hypot(by - ay, bz - az)
            ns.append((-(bz - az) / l, (by - ay) / l))
        ny, nz = sum(n[0] for n in ns) / len(ns), sum(n[1] for n in ns) / len(ns)
        k = t / 2 / (ny * ns[0][0] + nz * ns[0][1])          # mitre: stretch so both sides keep thickness t
        rings.append([(x + sx * t / 2, y + sn * ny * k, z + sn * nz * k) for sx, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    solid(B, rings, look, caps)


def patch(B, q, u0, u1, v0, v1, look, off=0.004):
    """Flat sub-quad of quad q (4 corners, u along q[0]->q[1], v along q[0]->q[3]) lifted `off` metres
    along q's normal: lights, grilles, trims laid on a face without z-fighting it. Wind q counter-clockwise
    as seen from outside (u x v points out)."""
    p = lambda u, v: [(1 - v) * ((1 - u) * a + u * b) + v * ((1 - u) * d + u * c) for a, b, c, d in zip(*q)]
    e1, e2 = [b - a for a, b in zip(q[0], q[1])], [d - a for a, d in zip(q[0], q[3])]
    n = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
    ln = math.sqrt(sum(c * c for c in n))
    pts = [[c + off * nc / ln for c, nc in zip(p(u, v), n)] for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
    return face(B, pts, look, n)
