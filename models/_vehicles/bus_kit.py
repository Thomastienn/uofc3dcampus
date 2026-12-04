"""Shared pieces for the Calgary Transit buses (build_bus.py): looks, the spec, flat livery walls on the body, sign
panels (recorded for buses.json), wheels, mirrors, roof pods, spoiler, bellows and the lo block.

Kinds work in d = metres back from the front bumper (the spec sheet's numbers, local/refs/calgary_buses.md); Y(S, d)
turns d into the model frame (propkit: +X right, +Y back, +Z up, front -Y), so a pivot kind (an XD60 section) only
moves its origin S["o"]. Side s = KERB = -1 is the kerb side with the doors. Livery walls lie 4 mm off the body,
details 6-9 mm, sign panels OFF = 8 mm: never coplanar, so no z-fighting.
"""

import math

import carkit as ck
import propshapes as ps

WHITE = ck.PAINT                              # #F2F2F0 body
RED = ("white", (0.85, 0.07, 0.19))           # Calgary Transit red #C8102E
TAUPE = ("white", (0.45, 0.41, 0.38))         # warm grey skirt #6B625B (white swatch: not metallic)
BAND = ck.GLASS                               # black window band #1E2328
PILLAR = ("glass_black", (0.6, 0.6, 0.6))     # window pillars, a shade under the glass
BLACK = ("grey_dark", (0.5, 0.47, 0.42))      # bumpers, grilles #1A1A1A
SIGN = ("grey_dark", (0.30, 0.30, 0.30))      # unlit LED sign face; the viewer lays the text TEXT in front of it
FOLD, FOLD_DK = ("grey_mid", (0.80, 0.80, 0.80)), ("grey_mid", (0.62, 0.62, 0.62))   # bellows
KERB = -1
W = 1.295                                     # half width: 2.59 m
OFF, TEXT = 0.008, 0.007
SIGNS = {}                                    # kind -> {cell: {"cell", "o", "a", "b"}} (glTF frame), for buses.json


def spec(kind, stations, axles, o=None, **kw):
    """carkit spec plus the d frame. stations: [(d, z_under, z_top, width factor)] front to back; axles: d; o: d of
    the origin (default the middle)."""
    d0, d1 = stations[0][0], stations[-1][0]
    o = (d0 + d1) / 2 if o is None else o
    S = dict(kind=kind, o=o, W=W, r=0.50, tw=0.30, shoulder=2.92, arch=0.58, arch_off=0.009, hub_look=ck.CHROME,
             paint=WHITE, d0=d0, d1=d1, st=stations)
    S.update(kw)
    S["body"] = [(d - o, zb, zt, wf) for d, zb, zt, wf in stations]
    S["axles"] = tuple(d - o for d in axles)
    S["yc"] = (d0 + d1) / 2 - o
    return S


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


def corners(S, front):
    """The tapered stations at the front (rear) end, end station first, up to the first full-width one."""
    out = []
    for t in (S["st"] if front else S["st"][::-1]):
        out.append(t)
        if t[3] >= 1:
            break
    return out


def wrap(B, S, front, z0, z1, look, off=0.004, face=True, segs=None):
    """Band z0..z1 round the front (rear) corners and (face) across the end face; segs: only the first n corner
    segments from the end."""
    st = corners(S, front)
    pairs = list(zip(st, st[1:]))[:segs]
    for s in (-1, 1):
        for a, b in pairs:
            wall(B, S, (s * S["W"] * a[3], a[0]), (s * S["W"] * b[3], b[0]), z0, z1, look, off)
    if face:
        w = S["W"] * st[0][3]
        wall(B, S, (-w, st[0][0]), (w, st[0][0]), z0, z1, look, off)


def endpoly(B, S, d, pts, look, off=0.004):
    """Convex polygon [(x, z)] on the end face at d (front or rear, by side of the middle), `off` out."""
    n = -1 if Y(S, d) < S["yc"] else 1
    return ps.face(B, [(x, Y(S, d) + n * off, z) for x, z in pts], look, (0, n, 0))


def end(B, S, d, x0, x1, z0, z1, look, off=0.004):
    return endpoly(B, S, d, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], look, off)


def disc(B, S, d, x, z, r, look, n=8, off=0.008, rz=None):
    """Round (rz: oval) lamp on the end face."""
    a = [2 * math.pi * (k + 0.5) / n for k in range(n)]
    return endpoly(B, S, d, [(x + r * math.cos(t), z + (rz or r) * math.sin(t)) for t in a], look, off)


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


def wheels(P, S, axles=None):
    ck.wheels(P.md_only, S, 8, 3, hub=False, axles=axles)
    ck.wheels(P.hi, S, 12, 5, axles=axles)


def rod(B, p, q, t, look):
    """Square bar of side t from p to q (3D): mirror arms."""
    u = [b - a for a, b in zip(p, q)]
    v = (u[1], -u[0], 0.0) if abs(u[0]) + abs(u[1]) > 1e-6 else (1.0, 0.0, 0.0)
    w = (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    nv, nw = math.hypot(*v), math.hypot(*w)
    sq = lambda c: [tuple(ci + t / 2 * (a * vi / nv + b * wi / nw) for ci, vi, wi in zip(c, v, w))
                    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    ps.solid(B, [sq(p), sq(q)], look, (True, True))


def mirrors(B, S, d=0.12, z=2.62, reach=0.20, ahead=0.30, h=0.42, look=BLACK):
    """Mirrors on arms from the front corners, hanging ahead of the windscreen corners."""
    for s in (-1, 1):
        x = s * S["W"] * ck.lerp_at(S, Y(S, d), 3)
        tip = (s * (S["W"] + reach), Y(S, d - ahead), z - 0.10)
        rod(B, (x - s * 0.03, Y(S, d), z), tip, 0.04, look)
        ps.box(B, *sorted((s * (S["W"] + reach - 0.07), s * (S["W"] + reach + 0.07))), tip[1] - 0.05, tip[1] + 0.05,
               tip[2] - h, tip[2] + 0.03, look, bottom=True)


def ring(y, zb, zt, w):
    """Box section with chamfered top corners (pods, bellows)."""
    e = min(0.08, 0.3 * (zt - zb))
    return [(-w, y, zb), (w, y, zb), (w, y, zt - e), (w - e, y, zt), (-w + e, y, zt), (-w, y, zt - e)]


def pod(B, S, d0, d1, zt, w, look=WHITE, ramp=0.3, zb=3.0):
    """Roof pod (CNG tank enclosure, A/C) from d0 to d1 with sloped ends, sitting 2 cm into the roof."""
    zl = zb + 0.45 * (zt - zb)
    st = [(d0, zl, 0.94), (d0 + ramp, zt, 1.0), (d1 - ramp, zt, 1.0), (d1, zl, 0.94)]
    ps.solid(B, [ring(Y(S, d), zb, z, w * f) for d, z, f in st], lambda k, i: None if i == 0 else look, (True, True))


def spoiler(B, S, d0, zt, w, look=RED):
    """Rear roof fairing: a wedge from the roof at d0 up to zt at the back (2 cm inside the rear face); returns the
    d of its back face for grille slots."""
    d1, zr = S["d1"] - 0.02, S["st"][-1][2] - 0.05
    prof = [(d0, 3.0), (d1, zr), (d1, zt), (d1 - 0.35, zt)]
    ps.solid(B, [[(x, Y(S, d), z) for d, z in prof] for x in (-w, w)], lambda k, i: None if i == 0 else look,
             (True, True))
    return d1


def bellows(P, S, d0, d1, w, zt, folds=8, zb=0.40):
    """Grey accordion from d0 to d1: plain in md / lo, folds in hi. No faces at its ends or underside."""
    rings = lambda n: [ring(Y(S, d0 + (d1 - d0) * j / n), zb, zt - 0.05 * (j % 2), w - 0.05 * (j % 2))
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
