"""Rare and easter-egg cars (weight <= 1): a 60s/70s muscle fastback, a round vintage beetle, a Dinos
red-and-gold coupe and a stainless 80s gull-wing with its doors up. Generic shapes, no badges."""

import propshapes as ps
import carkit as ck
import carparts as cp
from kinds_cars import COUPE

ONE = ps.ONE
STRIPE = ("grey_dark", ONE)
DINO_RED = ("white", (0.80, 0.06, 0.12))
DINO_GOLD = ("white", (0.98, 0.76, 0.10))

# Late-60s / early-70s muscle fastback: 4.75 x 1.88 x 1.31 m, wheelbase 2.75 m, long hood, chrome bumpers.
MUSCLE = dict(
    W=0.94, r=0.35, tw=0.24, axles=(-1.32, 1.43), shoulder=0.76, arch=0.42,
    body=[(-2.375, 0.30, 0.74, 0.94), (-2.28, 0.24, 0.84, 0.98), (-1.0, 0.22, 0.90, 1.0), (1.30, 0.22, 0.92, 1.0),
          (2.15, 0.22, 0.95, 1.0), (2.375, 0.30, 0.90, 0.97)],
    cabin=[(0.86, -0.95, 1.95, 0.82), (1.25, -0.30, 1.05, 0.70), (1.31, -0.22, 0.72, 0.62)],
    head=(0.56, 0.68, 0.55, 0.80), grille=(0.46, 0.70, 0.52), tail=(0.60, 0.74, 0.30, 0.82),
    pillars=((0.0, 0.07), (0.60, 0.64)), hub_look=("metal_light", ONE))


def muscle_car(P):
    S = MUSCLE
    rings, _ = ck.car(P, S)
    for y, d in ((S["body"][0][0] - 0.004, -1), (S["body"][-1][0] + 0.004, 1)):             # chrome bumpers
        ps.face(P.hi, [(-0.86, y, 0.31), (0.86, y, 0.31), (0.86, y, 0.43), (-0.86, y, 0.43)], ck.CHROME, (0, d, 0))
    ps.box(P.md, -0.12, 0.12, -1.90, -1.40, 0.85, 0.96, lambda k, i: ck.TRIM if i == 0 else ck.PAINT)  # hood scoop
    xs = ((0.30, 0.40), (0.60, 0.70))
    cp.top_stripes(P.hi, rings, (0, 1, 3, 4), xs, STRIPE)
    cp.roof_stripes(P.hi, S, xs, STRIPE)


def dinos_car(P):
    """UCalgary Dinos colours on a coupe: red body, twin gold stripes nose to tail, gold wheels."""
    S = dict(COUPE, paint=DINO_RED, hub_look=DINO_GOLD)
    rings, _ = ck.car(P, S)
    xs = ((0.36, 0.46), (0.54, 0.64))
    cp.top_stripes(P.md, rings, (0, 1, 2, 4, 5), xs, DINO_GOLD)
    cp.roof_stripes(P.md, S, xs, DINO_GOLD)


# Stainless 80s gull-wing sports car (rear-engined wedge, louvred back glass), doors up: 4.27 x 1.99 x 1.14 m
# (1.9 m with the doors open), wheelbase 2.41 m. Unpainted brushed steel: fixed livery.
GULL = dict(
    W=0.995, r=0.33, tw=0.22, axles=(-1.20, 1.21), shoulder=0.62, arch=0.40, paint=("metal_light", ONE),
    body=[(-2.135, 0.30, 0.60, 0.90), (-1.98, 0.22, 0.68, 0.98), (-0.70, 0.20, 0.84, 1.0), (1.55, 0.20, 0.92, 1.0),
          (2.135, 0.28, 0.90, 0.97)],
    cabin=[(0.84, -0.70, 1.55, 0.84), (1.14, 0.0, 0.85, 0.68)],
    head=(0.46, 0.54, 0.40, 0.78), grille=(0.42, 0.56, 0.36), tail=(0.62, 0.76, 0.30, 0.84), plate=(0.36, 0.48, 0.42),
    pillars=((0.0, 0.06), (0.84, 1.0)), mirror=(-0.62, 0.86, 0.84))


def gullwing(P):
    S = GULL
    _, cab = ck.car(P, S)
    a, b = cab[0], cab[1]
    for j in range(6):                                                  # louvres on the back glass
        v0 = 0.08 + j * 0.15
        ps.patch(P.hi, [a[2], a[3], b[3], b[2]], 0.06, 0.94, v0, v0 + 0.07, ("grey_mid", ONE))
    for s in (-1, 1):                                                   # doors hinged at the roof spine, up
        hx, hz, tx, tz, t = s * 0.30, 1.13, s * 0.88, 1.86, 0.04
        sec = lambda y: [(hx, y, hz), (tx, y, tz), (tx - s * t, y, tz + t * 0.8), (hx - s * t, y, hz + t)]
        rings = [sec(-0.62), sec(0.72)]
        ps.solid(P.md, rings, lambda k, i: ck.TRIM if i == 0 else S["paint"], caps=(True, True))
        outer = (rings[1][3], rings[0][3], rings[0][2], rings[1][2]) if s > 0 else \
            (rings[0][3], rings[1][3], rings[1][2], rings[0][2])
        ps.patch(P.hi, outer, 0.08, 0.92, 0.0, 0.42, ck.GLASS)


# Vintage round beetle-style car: 4.08 x 1.54 x 1.50 m, wheelbase 2.40 m; a domed pod with four separate
# mudguards, running boards, round lamps on the front guards and chrome hubcaps.
BEETLE = dict(
    W=0.62, r=0.32, tw=0.16, axles=(-1.20, 1.20), hub_look=ck.CHROME, hub=0.7,
    body=[(-2.04, 0.30, 0.62, 0.80), (-1.75, 0.26, 0.80, 0.96), (-0.62, 0.26, 0.92, 1.06), (-0.10, 0.26, 1.47, 1.0),
          (0.75, 0.26, 1.48, 0.98), (2.04, 0.30, 0.60, 0.82)])
BELT = 0.84


def pod(y, zb, zt, wf):
    """8-point rounded section: underside, flank up to the belt, cant rail, roof."""
    w = BEETLE["W"] * wf
    z1 = min(BELT, zt - 0.12)
    z2 = z1 + 0.55 * (zt - z1)
    half = [(0.9 * w, zb), (w, z1), (0.93 * w, z2), (0.66 * w, zt)]
    return [(-0.9 * w, y, zb)] + [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in reversed(half[1:])]


def beetle_look(k, i):
    if i == 0:
        return ck.TRIM
    if (k == 2 and i in (2, 3, 4, 5, 6)) or (k == 3 and i in (2, 6)):
        return ck.GLASS
    return ck.PAINT


def beetle(P):
    S = BEETLE
    lo = dict(S, W=0.70, body=[(-2.04, 0.0, 0.62, 0.75), (-0.62, 0.0, 0.92, 1.0), (0.5, 0.0, 1.50, 0.86),
                               (2.04, 0.0, 0.60, 0.75)], lo_ys=(-2.04, -0.62, 0.5, 2.04), lo_glass=(1,), band=0.3)
    ck.lo_block(P.lo_only, lo)
    rings = [pod(*st) for st in S["body"]]
    ps.solid(P.md, rings, beetle_look, caps=(True, True))
    for yc in S["axles"]:                                               # mudguards: arched lofts over the tyres
        for s in (-1, 1):
            xi, xo = s * 0.44, s * 0.78
            sec = lambda y, zb, zt: [(xi, y, zb), (xo, y, zb), (xo, y, zt), (xi, y, zt - 0.06)]
            g = [sec(yc - 0.55, 0.30, 0.46), sec(yc, 0.68, 0.84), sec(yc + 0.52, 0.30, 0.46)]
            ps.solid(P.md, g, lambda k, i: None if i in (0, 3) else ck.PAINT, caps=(True, True))
            for k, look in ((0, ck.HEAD) if yc < 0 else (1, ck.TAIL),):
                a, b = g[k], g[k + 1]
                q = (a[3], a[2], b[2], b[3]) if s > 0 else (a[2], a[3], b[3], b[2])
                ps.patch(P.hi, q, 0.3, 0.7, 0.45 if yc < 0 else 0.2, 0.9 if yc < 0 else 0.6, look)
    W = dict(S, body=[(-3, S["r"] + 0.02, 1, 1), (3, S["r"] + 0.02, 1, 1)], W=0.56, out=0.02)
    ck.wheels(P.md_only, dict(W, body=[(-3, 0.2, 1, 1), (3, 0.2, 1, 1)]), 8, 3, hub=False, arch=False)
    ck.wheels(P.hi, W, 12, 5, arch=False)
    for s in (-1, 1):                                                   # running boards
        ps.box(P.hi, *sorted((s * 0.50, s * 0.74)), -0.72, 0.71, 0.29, 0.34, ck.TRIM, bottom=True)
    for y in (-2.10, 2.02):                                             # chrome bumper bars
        ps.box(P.hi, -0.72, 0.72, y, y + 0.08, 0.32, 0.40, ck.CHROME, bottom=True)
    a, b = rings[4], rings[5]                                           # split rear window on the engine slope
    for u0, u1 in ((0.30, 0.49), (0.51, 0.70)):
        ps.patch(P.hi, [a[5], a[4], b[4], b[5]], u0, u1, 0.03, 0.22, ck.GLASS)
