"""Kinds of models/_details (build_details.py): south. Each draw(P) as in models/_tools/PROPS.md. Sources: refpack/south.md."""

import math
import random

import propshapes as ps
from props_lamps import hexlook

RED, RED_DK, PAPER = hexlook("B3222B"), hexlook("7C171E"), hexlook("D8D5CC")
BLACK, BLACK_LT, LENS = hexlook("1F2022"), hexlook("3B3D40"), hexlook("E9E4D2")
STONES = [hexlook(h) for h in ("BDB6A8", "A8A296", "C9C1B0", "97938A", "B3A58F")]
GRAVEL = hexlook("8F887B")


def news_box(P):
    """Free newspaper box 0.45 x 0.5 x 1.25 m (University Drive bus loop, no lettering): red steel on a dark plinth, a sloped
    head, three glazed shelves with plain papers in the front, a pull bar under them."""
    ps.box(P.lo, -0.2, 0.2, -0.22, 0.22, 0, 0.06, BLACK)
    ring = lambda y0, y1, z0, z1: [(-0.225, y0, z0), (0.225, y0, z0), (0.225, y1, z1), (-0.225, y1, z1)]
    ps.solid(P.lo, [ring(-0.25, 0.25, 0.06, 0.06), ring(-0.25, 0.25, 1.16, 1.25)], RED, caps=(True, True))
    front = [(-0.225, -0.25, 0.06), (0.225, -0.25, 0.06), (0.225, -0.25, 1.16), (-0.225, -0.25, 1.16)]
    ps.patch(P.lo_only, front, 0.12, 0.88, 0.3, 0.92, BLACK_LT)
    for v in (0.3, 0.52, 0.74):
        ps.patch(P.md, front, 0.1, 0.9, v, v + 0.19, BLACK_LT)
        ps.patch(P.md, front, 0.2, 0.8, v + 0.02, v + 0.13, PAPER, off=0.008)
    ps.box(P.hi, -0.14, 0.14, -0.285, -0.262, 0.28, 0.305, RED_DK, bottom=True)
    for x in (-0.13, 0.11):
        ps.box(P.hi, x, x + 0.02, -0.262, -0.25, 0.28, 0.305, RED_DK, bottom=True)
    back = [(0.225, 0.25, 0.06), (-0.225, 0.25, 0.06), (-0.225, 0.25, 1.25), (0.225, 0.25, 1.25)]
    ps.patch(P.hi, back, 0.1, 0.9, 0.1, 0.92, RED_DK)


def bollard_light(P):
    """Lawn light 0.9 m (round lawn by Mathison Hall): a slim black post 0.15 m across, a pale lens ring under its flat cap."""
    for B, n in ((P.lo_only, 5), (P.md_only, 7), (P.hi, 12)):
        ps.cyl(B, 0, 0, [(0.075, 0), (0.075, 0.74)], BLACK, n=n, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.062, 0.74), (0.062, 0.84)], LENS, n=n, caps=(False, False))
        ps.cyl(B, 0, 0, [(0.08, 0.84), (0.08, 0.9)], BLACK, n=n, caps=(B is not P.lo_only, True))
    ps.cyl(P.hi, 0, 0, [(0.12, 0), (0.12, 0.025)], BLACK_LT, n=10)


def stone_bed(P):
    """A 3.2 x 1.3 m piece of dry stream: river stones 0.15 to 0.5 m over gravel. Pieces laid end to end make the run."""
    edge = [(1.6 * math.copysign(abs(math.cos(a)) ** 0.5, math.cos(a)), 0.62 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a)))
            for a in (math.pi * (k + 0.5) / 4 for k in range(8))]
    ps.face(P.lo, [(x, y, 0.02) for x, y in edge], GRAVEL, (0, 0, 1))
    rng = random.Random(7)

    def stone(B, x, y, r, n):
        look, turn, flat = rng.choice(STONES), rng.random() * 6.3, 0.45 + 0.35 * rng.random()
        at = lambda k, s, z: (x + s * r * math.cos(turn + 6.2832 * k / n), y + s * r * 0.75 * math.sin(turn + 6.2832 * k / n), z)
        ps.solid(B, [[at(k, 1, 0) for k in range(n)], [at(k, 0.62, r * flat) for k in range(n)]], look)

    big = [(-1.2, 0.15, 0.27), (-0.55, -0.22, 0.24), (0.1, 0.2, 0.28), (0.7, -0.2, 0.25), (1.22, 0.14, 0.23)]
    for x, y, r in big[::2]:
        stone(P.lo, x, y, r, 3)
    for x, y, r in big[1::2] + [(-0.9, -0.38, 0.17), (0.4, -0.4, 0.16), (1.05, -0.36, 0.16), (-0.35, 0.42, 0.17), (0.75, 0.4, 0.17)]:
        stone(P.md, x, y, r, 5)
    for k in range(13):
        stone(P.hi, -1.38 + 0.23 * k, rng.uniform(-0.48, 0.48), rng.uniform(0.11, 0.17), 4)


KINDS = {"news_box": news_box, "bollard_light": bollard_light, "stone_bed": stone_bed}
