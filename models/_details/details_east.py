"""Kinds of models/_details (build_details.py) for the east of the campus: the Child Care Centre's yard (City aerial, Sep 2026; heights from the
shadows). Each draw(P) as in models/_tools/PROPS.md. Sources: refpack/east.md."""

import propshapes as ps
from props_lamps import hexlook

ROOF, ROOF_LT, SEAM, POST = hexlook("83868A"), hexlook("999CA0"), hexlook("6C6F73"), hexlook("8A7B66")
RED, RED_DK, CREAM, DARK = hexlook("A8463E"), hexlook("7E322C"), hexlook("D9CDB2"), hexlook("3A3634")
TIRE, TIRE_LT, EARTH = hexlook("2A2A2B"), hexlook("3A3A3B"), hexlook("8C7660")


def gazebo_grey(P):
    """Open shelter 4.2 m square: grey standing-seam hip roof to 3.3 m with a small cap, on four posts."""
    R, E, T = 2.1, 2.3, 3.2
    sq = lambda r, z: [(-r, -r, z), (r, -r, z), (r, r, z), (-r, r, z)]
    ps.solid(P.md, [sq(R, E), sq(R, E + 0.14)], SEAM, (True, False))
    for B, z in ((P.lo_only, E), (P.md, E + 0.14)):
        ps.solid(B, [sq(R, z), sq(0.3, T)], lambda k, i: ROOF_LT if i % 2 else ROOF, (False, True))
    ps.solid(P.md, [sq(0.42, T - 0.02), sq(0.42, T + 0.06), sq(0.02, T + 0.28)], SEAM, (False, False))
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (R - 0.25), sy * (R - 0.25)
            ps.cyl(P.lo_only, x, y, [(0.1, 0), (0.1, E)], POST, n=3, caps=(False, False))
            ps.box(P.md, x - 0.07, x + 0.07, y - 0.07, y + 0.07, 0, E + 0.01, POST)
    for i in range(4):
        a, b, c, d = (sq(R, E + 0.14)[i], sq(R, E + 0.14)[(i + 1) % 4], sq(0.3, T)[(i + 1) % 4], sq(0.3, T)[i])
        for k in range(1, 10):
            ps.patch(P.hi, [a, b, c, d], k / 10 - 0.008, k / 10 + 0.008, 0.01, 0.99, SEAM, off=0.02)


def play_house(P):
    """Children's playhouse 1.3 x 1.3 m, 1.5 m to the ridge (along X): cream walls, a doorway in front, a window a side, red roof."""
    gable = [(-0.55, 0), (0.55, 0), (0.55, 0.95), (0, 1.42), (-0.55, 0.95)]
    ps.solid(P.lo, [[(x, y, z) for y, z in gable] for x in (-0.58, 0.58)], lambda k, i: None if i in (0, 2, 3) else CREAM, (True, True))
    for s, look in ((-1, RED), (1, RED_DK)):
        ps.solid(P.lo, [[(x, s * 0.7, 0.86), (x, 0, 1.5), (x, 0, 1.44), (x, s * 0.7, 0.8)] for x in (-0.68, 0.68)], look, (True, True))
    front = [(-0.58, -0.55, 0), (0.58, -0.55, 0), (0.58, -0.55, 0.95), (-0.58, -0.55, 0.95)]
    ps.patch(P.lo, front, 0.3, 0.7, 0.01, 0.84, DARK)
    for s in (-1, 1):
        side = [(s * 0.58, -s * 0.55, 0), (s * 0.58, s * 0.55, 0), (s * 0.58, s * 0.55, 0.95), (s * 0.58, -s * 0.55, 0.95)]
        ps.patch(P.md, side, 0.3, 0.7, 0.42, 0.8, DARK)
        for u0, u1, v0, v1 in ((0.26, 0.74, 0.37, 0.42), (0.26, 0.74, 0.8, 0.85), (0.48, 0.52, 0.42, 0.8)):
            ps.patch(P.hi, side, u0, u1, v0, v1, RED, off=0.01)


def tire(P):
    """Car tire lying on the ground, 0.62 m across, 0.2 m high, earth in the middle."""
    ps.cyl(P.lo_only, 0, 0, [(0.31, 0), (0.28, 0.19)], TIRE, n=6)
    for B, n in ((P.md_only, 9), (P.hi, 18)):
        ps.cyl(B, 0, 0, [(0.28, 0), (0.31, 0.06), (0.31, 0.14), (0.27, 0.2), (0.18, 0.18)], TIRE, n=n, caps=(False, True))
        ps.face(B, ps.circle((0, 0, 0.185), 0.17, n), EARTH, (0, 0, 1))


KINDS = {"gazebo_grey": gazebo_grey, "play_house": play_house, "tire": tire}
