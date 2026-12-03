"""Rare easter-egg trees (weight <= 1), all plausible in Calgary: a magpie nest in a spruce, a dead
standing snag, a lone giant plains cottonwood like the ones along the Bow and Elbow."""

import math
import random

import broadleaf as bl
import crowns
import treeshapes as ts
from conifers import HI_SPRUCE

NEST, STICK = "#3b3029", "#4d4036"


def magpie_spruce(P):
    """White spruce with a black-billed magpie's domed stick nest wedged high on one side."""
    crowns.spruce(P, 15.0, 2.6, 0.5, "#3f6a45", "#5a4c40", "magpie_spruce", star=0.32, tiers=HI_SPRUCE)
    rng = random.Random("magpie_spruce:nest")
    c = (1.0, 0.2, 11.3)
    ts.blob(P.md, c, (0.6, 0.6, 0.5), NEST, rng)
    for i in range(6):                                       # loose sticks poking out of the dome
        a, up = 2 * math.pi * (i + rng.uniform(-0.2, 0.2)) / 6, rng.uniform(-0.3, 0.6)
        tip = (c[0] + 0.85 * math.cos(a), c[1] + 0.85 * math.sin(a), c[2] + 0.6 * up)
        ts.limb(P.hi, [c, tip], [0.035, 0.015], STICK, n=3)


def snag(P):
    """Dead standing tree: silver weathered trunk snapped off at the top, bare stubby branches, a woodpecker hole."""
    rng = random.Random("snag")
    bark = lambda k: "#6b645a" if k == 0 else "#9a948a"
    ts.trunk(P.lo_only, 10.0, 0.3, 0.16, bark, n=3, cap=False)
    ts.trunk(P.md_only, 10.0, 0.3, 0.16, bark, n=5, segs=2, jag=random.Random("snag:md"))
    ts.trunk(P.hi, 10.0, 0.3, 0.14, bark, n=7, segs=4, flare=0.3, jag=random.Random("snag:hi"))
    for i in range(6):
        a, z = 2 * math.pi * (i + rng.uniform(-0.2, 0.2)) / 6, 3.2 + 0.9 * i
        L = rng.uniform(1.2, 2.2) * (1 - 0.08 * i)
        d = (math.cos(a), math.sin(a))
        mid = (0.55 * L * d[0], 0.55 * L * d[1], z + 0.35 * L)
        tip = (L * d[0], L * d[1], z + 0.9 * L)
        ts.limb(P.hi, [(0, 0, z), mid, tip], [0.08, 0.05, 0.02], "#9a948a", n=4)
        if i not in (2, 5):
            ts.limb(P.md_only, [(0, 0, z), tip], [0.08, 0.02], "#9a948a", n=3)
        if i in (1, 4):
            ts.limb(P.lo_only, [(0, 0, z), tip], [0.1, 0.03], "#9a948a", n=3, cap=False)
    ts.blob(P.hi, (0.2, 0, 6.0), (0.07, 0.07, 0.1), "#1e1a17", n=4, m=1)


def plains_cottonwood(P):
    """A lone giant plains cottonwood: massive furrowed grey trunk, huge limbs, broad open crown."""
    rng = random.Random("plains_cottonwood")
    bark, main = "#8a8377", ts.ring_lobes(15.0, 5.5, 5, (3.8, 3.8, 3.2), rng, jit=0.2)
    low = ts.ring_lobes(10.5, 6.0, 3, (2.8, 2.8, 2.2), rng, phase=0.5)
    lobes = main + low + [((0, 0, 19.8), (4.2, 4.2, 4.2))]
    bl.stem(P, 8.0, 0.75, 0.5, bark, flare=0.3, lo_h=14.0)
    bl.limbs(P, (0, 0, 6.0), main, 0.36, bark, rng, crook=1.0, up=0.6)
    bl.limbs(P, (0, 0, 5.0), low, 0.24, bark, rng, crook=0.5, up=0.5, md=False)
    crowns.broadleaf(P, lobes, "#567d3b", "plains_cottonwood")


KINDS = {f.__name__: f for f in (magpie_spruce, snag, plains_cottonwood)}
