"""Shared pieces for the Calgary Transit buses (build_bus.py): looks, the spec, flat livery walls on the body, sign
panels (recorded for buses.json), roof pods, bellows and the lo block.

Kinds work in d = metres back from the front bumper (the spec sheet's numbers, local/refs/calgary_buses.md); Y(S, d)
turns d into the model frame (propkit: +X right, +Y back, +Z up, front -Y), so a pivot kind (an XD60 section) only
moves its origin S["o"]. Side s = KERB = -1 is the kerb side with the doors. Livery walls lie 4 mm off the body, the
window band 7 mm, doors 9, panes 12-14, trims 17, sign panels OFF = 20 mm: never coplanar, so no z-fighting.
"""

import math

import carkit as ck
import propshapes as ps

WHITE = ck.PAINT                              # #F2F2F0 body
RED = ("white", (0.85, 0.07, 0.19))           # Calgary Transit red #C8102E
TAUPE = ("white", (0.45, 0.41, 0.38))         # warm grey skirt #6B625B (white swatch: not metallic)
GLASS = ("grey_mid", (0.40, 0.48, 0.55))      # tinted panes, a shade above their black frames in any light
FRAME = ("grey_dark", (0.38, 0.38, 0.38))     # window band, pillars and door frames, matt against the glass
BLACK = ("grey_dark", (0.5, 0.47, 0.42))      # bumpers, grilles #1A1A1A
SIGN = ("grey_dark", (0.30, 0.30, 0.30))      # unlit LED sign face; the viewer lays the text TEXT in front of it
FOLD, FOLD_DK = ("white", (0.92, 0.93, 0.95)), ("white", (0.74, 0.75, 0.77))   # bellows; the baked AO darkens the folds
KERB = -1
W = 1.295                                     # half width: 2.59 m
OFF, TEXT = 0.020, 0.007
SIGNS = {}                                    # kind -> {cell: {"cell", "o", "a", "b"}} (glTF frame), for buses.json


def spec(kind, d0, d1, sec, o=None, W=W):
    """d0, d1: ends of the body; sec: cross-section [(z, half width)] underside to roof, flat up to its second height
    (zs), then turning in; o: d of the origin (default the middle)."""
    o = (d0 + d1) / 2 if o is None else o
    return dict(kind=kind, o=o, W=W, d0=d0, d1=d1, sec=sec, zs=sec[1][0], yc=(d0 + d1) / 2 - o)


def Y(S, d):
    return d - S["o"]


def pl(k, d):
    """Height at d of k: a number, or knots [(d, z), ...] joined by straight lines."""
    if isinstance(k, (int, float)):
        return k
    for (a, za), (b, zb) in zip(k, k[1:]):
        if a <= d <= b:
            return za + (zb - za) * (d - a) / (b - a) if b > a else zb
    return k[0][1] if d < k[0][0] else k[-1][1]


def minus(d0, d1, holes):
    """[d0, d1] with the hole intervals cut out (slivers under 5 cm dropped)."""
    out = [(d0, d1)]
    for h0, h1 in holes:
        out = [p for a, b in out for p in ((a, min(b, h0)), (max(a, h1), b)) if p[1] - p[0] > 0.05]
    return out


def wall(B, S, p, q, z0, z1, look, off=0.004):
    """Vertical quad over the plan segment p -> q ((x, d) each), lifted `off` outward (away from the body's middle);
    z0 / z1 are numbers or (at p, at q) pairs, so a band can slope."""
    (xa, da), (xb, db) = p, q
    ya, yb = Y(S, da), Y(S, db)
    nx, ny = yb - ya, xa - xb
    ln = math.hypot(nx, ny)
    nx, ny = nx / ln, ny / ln
    if nx * (xa + xb) + ny * (ya + yb - 2 * S["yc"]) < 0:
        nx, ny = -nx, -ny
    (a0, b0), (a1, b1) = [z if isinstance(z, tuple) else (z, z) for z in (z0, z1)]
    pts = [(xa + nx * off, ya + ny * off, a0), (xb + nx * off, yb + ny * off, b0),
           (xb + nx * off, yb + ny * off, b1), (xa + nx * off, ya + ny * off, a1)]
    return ps.face(B, pts, look, (nx, ny, 0))


def strip(B, S, s, d0, d1, lo, hi, look, off=0.004, holes=()):
    """Band on the flat side s from d0 to d1, z from lo(d) to hi(d) (numbers or knots), cut round the holes."""
    knots = sorted({d for k in (lo, hi) if not isinstance(k, (int, float)) for d, _ in k})
    x = s * S["W"]
    for a, b in minus(d0, d1, holes):
        ds = [a] + [d for d in knots if a < d < b] + [b]
        for p, q in zip(ds, ds[1:]):
            wall(B, S, (x, p), (x, q), (pl(lo, p), pl(lo, q)), (pl(hi, p), pl(hi, q)), look, off)


def sidepoly(B, S, x, pts, look, off=0.004):
    """Convex polygon [(d, z)] on the vertical plane at x (a flat side), `off` outward."""
    s = 1 if x > 0 else -1
    return ps.face(B, [(x + s * off, Y(S, d), z) for d, z in pts], look, (s, 0, 0))


def endpoly(B, S, d, pts, look, off=0.004):
    """Convex polygon [(x, z)] on the end face at d (front or rear, by side of the middle), `off` out."""
    n = -1 if Y(S, d) < S["yc"] else 1
    return ps.face(B, [(x, Y(S, d) + n * off, z) for x, z in pts], look, (0, n, 0))


def end(B, S, d, x0, x1, z0, z1, look, off=0.004):
    return endpoly(B, S, d, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], look, off)


def sign(B, S, cell, c, n, w, h):
    """Sign panel w x h centred on the body surface point c = (x, d, z), plan normal n out, OFF proud. Recorded in
    the glTF frame (x, z, -y): o = bottom-left corner as seen from outside, TEXT in front of the panel; a along the
    text (left to right as seen); b up."""
    x, d, z = c
    nx, ny = n
    rx, ry = -ny, nx                                  # the viewer's right, facing the panel
    p = lambda u, v, k: (x + k * nx + u * rx, Y(S, d) + k * ny + u * ry, z + v)
    ps.face(B, [p(-w / 2, -h / 2, OFF), p(w / 2, -h / 2, OFF), p(w / 2, h / 2, OFF), p(-w / 2, h / 2, OFF)],
            SIGN, (nx, ny, 0))
    g = lambda v: [round(v[0], 4), round(v[2], 4), round(-v[1], 4)]
    SIGNS.setdefault(S["kind"], {})[cell] = dict(cell=cell, o=g(p(-w / 2, -h / 2, OFF + TEXT)),
                                                 a=g((w * rx, w * ry, 0)), b=g((0, 0, h)))


def rod(B, p, q, t, look):
    """Square bar of side t from p to q (3D), open ends: mirror arms, bike rack."""
    u = [b - a for a, b in zip(p, q)]
    v = (u[1], -u[0], 0.0) if abs(u[0]) + abs(u[1]) > 1e-6 else (1.0, 0.0, 0.0)
    w = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    nv, nw = math.hypot(*v), math.hypot(*w)
    sq = lambda c: [tuple(ci + t / 2 * (a * vi / nv + b * wi / nw) for ci, vi, wi in zip(c, v, w))
                    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ps.solid(B, [sq(p), sq(q)], look, (False, False))


def ring(y, zb, zt, w):
    """Box section with chamfered top corners (pods, bellows)."""
    e = min(0.08, 0.3 * (zt - zb))
    return [(-w, y, zb), (w, y, zb), (w, y, zt - e), (w - e, y, zt), (-w + e, y, zt), (-w, y, zt - e)]


def pod(B, S, d0, d1, zt, w, look=WHITE, ramp=0.3, zb=3.0):
    """Roof pod (CNG tank enclosure, A/C) from d0 to d1 with sloped ends, sitting 2 cm into the roof."""
    zl = zb + 0.45 * (zt - zb)
    st = [(d0, zl, 0.94), (d0 + ramp, zt, 1.0), (d1 - ramp, zt, 1.0), (d1, zl, 0.94)]
    ps.solid(B, [ring(Y(S, d), zb, z, w * f) for d, z, f in st], lambda k, i: None if i == 0 else look, (True, True))


def bellows(P, S, d0, d1, w, zt, folds=8, zb=0.40):
    """Grey accordion from d0 to d1: plain in md / lo, folds in hi. No faces at its ends or underside."""
    rings = lambda n: [ring(Y(S, d0 + (d1 - d0) * j / n), zb, zt - 0.03 * (j % 2), w - 0.03 * (j % 2))
                       for j in range(n + 1)]
    plain = lambda k, i: None if i == 0 else FOLD
    ps.solid(P.lo_only, rings(1), plain, (False, False))
    ps.solid(P.md_only, rings(1), plain, (False, False))
    ps.solid(P.hi, rings(2 * folds), lambda k, i: None if i == 0 else (FOLD if k % 2 else FOLD_DK), (False, False))


def lo(P, S, zs, side, front, rear, d0=None, d1=None, w=None, top=WHITE):
    """lo stand-in: one box from d0 to d1, banded at heights zs (0 .. roof) with a look per band on the sides, the
    front face and the rear face (None: no face there). No underside."""
    w = w or S["W"]
    d0, d1, n = S["d0"] if d0 is None else d0, S["d1"] if d1 is None else d1, len(zs)
    rg = lambda d: [(w, Y(S, d), z) for z in zs] + [(-w, Y(S, d), z) for z in zs[::-1]]
    look = lambda k, i: side[i] if i < n - 1 else top if i == n - 1 else side[2 * n - 2 - i] if i < 2 * n - 1 else None
    ps.solid(P.lo_only, [rg(d0), rg(d1)], look, (False, False))
    for d, looks in ((d0, front), (d1, rear)):
        for j, lk in enumerate(looks):
            if lk:
                end(P.lo_only, S, d, -w, w, zs[j], zs[j + 1], lk, 0.0)
