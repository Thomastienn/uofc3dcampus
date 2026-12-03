"""Tree primitives for the propkit tree family: faceted foliage clumps, spruce whorls, trunks and limbs.

Colours are flat sRGB hex strings; `look` turns one into a trim swatch + darkening tint (the matte `cream`
swatch when it can reach the colour, else `white`). Foliage faces get a little sun shading (tops lighter)
and random jitter so a crown is not one flat colour.
"""

import math

import modelkit as mk
import propshapes as ps

SUN = 0.14      # top faces this much lighter than side faces
JIT = 0.05      # random brightness jitter per foliage face


def look(hexcol, k=1.0):
    c = [int(hexcol[i:i + 2], 16) * k for i in (1, 3, 5)]
    for sw in ("cream", "white"):
        base = mk.TRIM["swatches"][sw]["srgb"]
        if all(ci <= b for ci, b in zip(c, base)) or sw == "white":
            return (sw, tuple(min(1.0, ci / b) for ci, b in zip(c, base)))


def tris(B):
    return sum(len(f.verts) - 2 for f in B.bm.faces)


def _shade(hexcol, n, rng):
    ln = math.sqrt(sum(x * x for x in n)) or 1.0
    return look(hexcol, 0.9 + SUN * n[2] / ln + (rng.uniform(-JIT, JIT) if rng else 0))


def _tri(B, t, hexcol, out, rng, shade=True, accent=None):
    if accent and rng.random() < accent[1]:
        hexcol = accent[0]
    ps.face(B, t, _shade(hexcol, out, rng) if shade else look(hexcol), out)


def blob(B, c, r, hexcol, rng=None, n=6, m=2, jit=0.12, spin=0.0, accent=None):
    """Faceted ellipsoid clump around c, radii r = (rx, ry, rz): n sides, m rings between the poles
    (2 n m triangles). rng jitters the ring radii so clumps look lumpy. accent = (hex, p): each face takes
    that colour with probability p (fruit, berries) at no triangle cost."""
    cx, cy, cz = c
    rings = []
    for j in range(1, m + 1):
        phi = math.pi * j / (m + 1)
        z, s = cz + r[2] * math.cos(phi), math.sin(phi)
        ring = []
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * j + spin) / n
            k = 1 + (rng.uniform(-jit, jit) if rng else 0)
            ring.append((cx + r[0] * s * k * math.cos(a), cy + r[1] * s * k * math.sin(a), z))
        rings.append(ring)
    top, bot = (cx, cy, cz + r[2]), (cx, cy, cz - r[2])
    out = []
    for i in range(n):
        out.append((top, rings[0][(i + 1) % n], rings[0][i]))
        out.append((bot, rings[-1][i], rings[-1][(i + 1) % n]))
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            i1 = (i + 1) % n
            out += [(a[i], b[i], b[i1]), (a[i], b[i1], a[i1])]
    for t in out:
        _tri(B, t, hexcol, [p - q for p, q in zip(ps._mid(t), c)], rng, accent=accent)


def skirt(B, z0, z1, r, hexcol, rng, n=12, star=0.3, mid=True, spin=0.0):
    """One whorl of a spruce: star-edged cone from radius r at z0 up to an apex at z1, tips drooping lowest,
    hollow underside back up to the trunk. n rim points (tips and notches alternate); mid adds a shoulder ring.
    Triangles: 4 n with mid, 2 n without."""
    dz = z1 - z0
    rim = []
    for i in range(n):
        a = 2 * math.pi * (i + spin) / n
        tip = i % 2 == 0
        rr = r * (rng.uniform(0.9, 1.1) if tip else 1 - star)
        rim.append((rr * math.cos(a), rr * math.sin(a), z0 + (0 if tip else 0.12 * dz)))
    apex, under = (0, 0, z1), (0, 0, z0 + 0.35 * dz)
    out = []
    if mid:
        sh = [(0.55 * x, 0.55 * y, z0 + 0.5 * dz) for x, y, _ in rim]
        for i in range(n):
            i1 = (i + 1) % n
            out += [(rim[i], rim[i1], sh[i1]), (rim[i], sh[i1], sh[i]), (sh[i], sh[i1], apex)]
    else:
        out += [(rim[i], rim[(i + 1) % n], apex) for i in range(n)]
    centre = (0, 0, z0 + 0.3 * dz)
    for t in out:
        _tri(B, t, hexcol, [p - q for p, q in zip(ps._mid(t), centre)], rng)
    for i in range(n):                                    # underside: darker, faces down and out
        t = (rim[(i + 1) % n], rim[i], under)
        _tri(B, t, hexcol, [p - q for p, q in zip(ps._mid(t), (0, 0, z1))], None, shade=False)


def trunk(B, h, r0, r1, bark, n=6, segs=1, flare=0.0, cap=True, jag=None):
    """Vertical tapered trunk from the ground (no bottom face) to h. bark: hex, or f(k) -> hex per segment
    (k = 0 at the base). flare widens the base ring; jag = rng breaks the top ring (a snapped snag)."""
    rz = [(r0 * (1 + flare), 0.0)] + [(r0 + (r1 - r0) * s / segs, h * s / segs) for s in range(1, segs + 1)]
    rings = [ps.circle((0, 0, z), r, n) for r, z in rz]
    if jag:
        rings[-1] = [(x, y, z - jag.uniform(0, 0.25 * h / segs)) for x, y, z in rings[-1]]
    col = bark if callable(bark) else (lambda k: bark)
    ps.solid(B, rings, lambda k, i: look(col(max(k, 0) if k < segs else segs - 1)), (False, cap))


def limb(B, pts, radii, hexcol, n=4, cap=True):
    """Tapered branch along a 3D polyline (pts[0] buried in the trunk): n-sided rings square to the path."""
    rings = []
    for j, p in enumerate(pts):
        a, b = pts[max(j - 1, 0)], pts[min(j + 1, len(pts) - 1)]
        d = _unit([y - x for x, y in zip(a, b)])
        u = _unit(_cross(d, (0, 0, 1)) if abs(d[2]) < 0.95 else _cross(d, (1, 0, 0)))
        v = _cross(d, u)
        rings.append([tuple(p[c] + radii[j] * (math.cos(t) * u[c] + math.sin(t) * v[c]) for c in range(3))
                      for t in (2 * math.pi * (i + 0.5) / n for i in range(n))])
    ps.solid(B, rings, look(hexcol), (False, cap))


def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _unit(v):
    ln = math.sqrt(sum(x * x for x in v))
    return [x / ln for x in v]


def ring_lobes(z, R, k, r, rng, phase=0.0, jit=0.15):
    """k crown lobes evenly round a circle of radius R at height z, each with radii r, positions jittered."""
    out = []
    for i in range(k):
        a = 2 * math.pi * (i + phase + rng.uniform(-jit, jit)) / k
        R1, s = R * rng.uniform(1 - jit, 1 + jit), rng.uniform(1 - jit, 1 + jit)
        out.append(((R1 * math.cos(a), R1 * math.sin(a), z + rng.uniform(-jit, jit) * r[2]), tuple(x * s for x in r)))
    return out
