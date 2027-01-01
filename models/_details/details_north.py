"""Kinds of models/_details (build_details.py) seen on the north campus: tank_silver, chiller, air_shaft.
Plan sizes off the City aerial of Sep 2026 (0.09 m/px); heights are estimates from shadows. Sources: refpack/north.md.
Each draw(P) as in models/_tools/PROPS.md."""

import math

import propshapes as ps

SILVER, SILVER_DK = ("metal_light", (0.95, 0.96, 0.98)), ("metal_light", (0.7, 0.72, 0.75))
PALE, STEEL = ("concrete", (0.95, 0.95, 0.93)), ("grey_mid", (0.9, 0.92, 0.95))
DARK, VOID = ("grey_dark", (0.6, 0.6, 0.62)), ("glass_black", (0.4, 0.4, 0.4))


def tank_silver(P):
    """Upright silver tank 2.9 m across under a low quilted dome, a concrete foot, a pipe and a ladder in front."""
    quilt = lambda k, i: SILVER if k < 1 or (i + k) % 2 else SILVER_DK
    rings = lambda n: [ps.circle((0, 0, z), r, n) for r, z in ((1.45, 0.25), (1.45, 2.3), (1.2, 2.75), (0.65, 3.05), (0.18, 3.15))]
    ps.solid(P.lo_only, [ps.circle((0, 0, z), r, 7) for r, z in ((1.45, 0), (1.45, 2.3), (0.6, 3.05))], SILVER)
    for B, n in ((P.md_only, 10), (P.hi, 12)):
        ps.solid(B, rings(n), quilt)
        ps.cyl(B, 0, 0, [(1.6, 0), (1.6, 0.25)], PALE, n=n)
    for z in (0.9, 1.6):
        ps.cyl(P.hi, 0, 0, [(1.47, z), (1.47, z + 0.06)], STEEL, n=12, caps=(False, False))
    ps.cyl(P.hi, 0, 0, [(0.14, 3.13), (0.14, 3.35)], STEEL, n=8)
    ps.tube(P.hi, [(-1.68, 0), (-1.68, 1.2), (-1.0, 1.2)], 0.1, STEEL, x=0.7)
    for x in (-0.55, -0.15):
        ps.box(P.hi, x - 0.02, x + 0.02, -1.6, -1.56, 0.25, 2.5, DARK)
    for k in range(5):
        ps.box(P.hi, -0.53, -0.17, -1.59, -1.57, 0.55 + 0.4 * k, 0.58 + 0.4 * k, DARK)


def chiller(P):
    """Air-cooled chiller 6.2 x 2.3 x 2.3 m, long side in front: coils sloping in under a deck of two rows of fans, pipes at one end."""
    ps.box(P.lo_only, -3.1, 3.1, -1.15, 1.15, 0, 2.2, STEEL)
    ps.face(P.lo_only, [(-3, -0.95, 2.21), (3, -0.95, 2.21), (3, 0.95, 2.21), (-3, 0.95, 2.21)], DARK, (0, 0, 1))
    B = P.md
    ps.box(B, -3.1, 3.1, -1.1, 1.1, 0, 0.35, DARK)
    sq = lambda y, z: [(-3.05, -y, z), (3.05, -y, z), (3.05, y, z), (-3.05, y, z)]
    ps.solid(B, [sq(0.75, 0.35), sq(1.1, 1.95)], lambda k, i: DARK if i % 2 == 0 else STEEL, caps=(False, False))
    ps.box(B, -3.1, 3.1, -1.15, 1.15, 1.95, 2.15, STEEL)
    for i in range(5):
        x = -2.44 + i * 1.22
        for y in (-0.55, 0.55):
            ps.face(P.md_only, [(x - 0.45, y - 0.42, 2.16), (x + 0.45, y - 0.42, 2.16), (x + 0.45, y + 0.42, 2.16), (x - 0.45, y + 0.42, 2.16)], DARK, (0, 0, 1))
            ps.cyl(P.hi, x, y, [(0.5, 2.15), (0.47, 2.3)], SILVER, n=7, caps=(False, False))
            ps.face(P.hi, ps.circle((x, y, 2.29), 0.47, 7), VOID, (0, 0, 1))
        if i:
            for s in (-1, 1):
                X = x - 0.61
                ps.face(P.hi, [(X - 0.04, s * 0.77, 0.36), (X + 0.04, s * 0.77, 0.36), (X + 0.04, s * 1.11, 1.94), (X - 0.04, s * 1.11, 1.94)], STEEL, (0, s, 0))
    for y in (-0.35, 0.35):
        ps.box(P.hi, 2.95, 3.4, y - 0.08, y + 0.08, 1.0, 1.16, SILVER_DK)
        ps.box(P.hi, 3.24, 3.4, y - 0.08, y + 0.08, 0, 1.0, SILVER_DK)


def air_shaft(P):
    """Square concrete air shaft 1.6 m wide and 1.1 m high, open on top: a dark grille a hand below the pale rim."""
    sq = lambda h, z: [(-h, -h, z), (h, -h, z), (h, h, z), (-h, h, z)]
    ps.solid(P.lo_only, [sq(0.8, 0), sq(0.8, 1.1)], PALE)
    ps.face(P.lo_only, sq(0.55, 1.12), VOID, (0, 0, 1))
    B = P.md
    ps.solid(B, [sq(0.8, 0), sq(0.8, 1.1)], PALE, caps=(False, False))
    for a, b in zip(range(4), (1, 2, 3, 0)):
        o, n = sq(0.8, 1.1), sq(0.58, 1.1)
        ps.face(B, [o[a], o[b], n[b], n[a]], PALE, (0, 0, 1))
        w, q = n, sq(0.58, 0.85)
        mid = [(w[a][k] + w[b][k]) / 2 for k in (0, 1)]
        ps.face(B, [w[a], w[b], q[b], q[a]], ("concrete", (0.6, 0.6, 0.6)), (-mid[0], -mid[1], 0))
    ps.face(B, sq(0.58, 0.85), VOID, (0, 0, 1))
    for k in range(-3, 4):
        ps.box(P.hi, -0.57, 0.57, k * 0.15 - 0.02, k * 0.15 + 0.02, 0.86, 0.9, STEEL)
    for y in (-0.801, 0.801):
        for k in range(4):
            z = 0.45 + k * 0.12
            ps.face(P.hi, [(-0.45, y * 1.004, z), (0.45, y * 1.004, z), (0.45, y * 1.004, z + 0.07), (-0.45, y * 1.004, z + 0.07)], DARK, (0, y, 0))


KINDS = {"tank_silver": tank_silver, "chiller": chiller, "air_shaft": air_shaft}
