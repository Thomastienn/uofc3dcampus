"""Conifers of the tree family: whorled spruces and larch (crowns.spruce), clumped pines (crowns.broadleaf
with pine colours and a long bare trunk). Heights and colours: SOURCES.md."""

import random

import crowns
import treeshapes as ts

HI_SPRUCE = {"lo": (5, 6, False), "md": (8, 10, True), "hi": (20, 14, True)}


def white_spruce(P):
    """Native white spruce: narrow dense cone of dark blue-green from the ground up."""
    crowns.spruce(P, 15.0, 2.6, 0.5, "#3f6a45", "#5a4c40", "white_spruce", star=0.32, tiers=HI_SPRUCE)


def blue_spruce(P):
    """Colorado blue spruce: broader, stiff, symmetric cone of silvery blue-grey needles to the ground."""
    crowns.spruce(P, 13.0, 3.0, 0.25, "#7896a0", "#5e5046", "blue_spruce", star=0.22, shape=0.95, tiers=HI_SPRUCE)


def siberian_larch(P):
    """Siberian larch: an airy cone of soft light-green needles, the trunk showing between whorls."""
    tiers = {"lo": (4, 6, False), "md": (7, 10, True), "hi": (14, 14, True)}
    crowns.spruce(P, 14.0, 2.7, 2.0, "#8fb35a", "#6e5543", "siberian_larch", star=0.5, shape=1.1, overlap=1.5,
                  tiers=tiers)


def lodgepole_pine(P):
    """Lodgepole pine: tall straight self-pruned trunk, a short narrow crown in the top third."""
    rng = random.Random("lodgepole_pine")
    bark = "#6e5a48"
    lobes = [((0, 0, 9.4), (1.6, 1.6, 1.3)), ((0.3, 0.2, 10.7), (1.7, 1.6, 1.3)), ((-0.2, -0.1, 12.0), (1.5, 1.5, 1.3)),
             ((0.1, 0, 13.3), (1.1, 1.1, 1.1)), ((0, 0, 14.4), (0.6, 0.6, 0.6)), ((-1.0, 0.6, 10.0), (0.9, 0.9, 0.8)),
             ((1.0, -0.5, 11.6), (0.9, 0.9, 0.8))]
    ts.trunk(P.lo_only, 13.5, 0.22, 0.06, bark, n=3, cap=False)
    ts.trunk(P.md_only, 14.0, 0.22, 0.06, bark, n=5)
    ts.trunk(P.hi, 14.0, 0.22, 0.06, bark, n=7, segs=3, flare=0.2)
    for i in range(4):                                       # dead stubs left by self-pruning
        z = 5.0 + 1.0 * i
        a = (rng.uniform(-1, 1), rng.uniform(-1, 1))
        ts.limb(P.hi, [(0, 0, z), (0.8 * a[0], 0.8 * a[1], z + 0.3)], [0.05, 0.02], "#5c5248", n=3)
    crowns.broadleaf(P, lobes, "#4b6a3a", "lodgepole_pine")


def scots_pine(P):
    """Scots pine: orange upper bark, crooked limbs holding flat irregular pads of blue-green needles."""
    grey, orange = "#5d4c40", "#c27a45"
    pads = [((1.7, 0.4, 9.6), (1.9, 1.7, 0.9)), ((-1.6, -0.5, 10.4), (1.8, 1.7, 0.9)), ((0.4, 1.5, 11.3), (1.6, 1.5, 0.8)),
            ((-0.3, -1.3, 11.9), (1.5, 1.5, 0.75))]
    lobes = pads + [((0, 0, 12.4), (1.4, 1.4, 0.6))]
    ts.trunk(P.lo_only, 12.0, 0.26, 0.1, grey, n=3, cap=False)
    ts.trunk(P.md_only, 12.0, 0.26, 0.1, lambda k: (grey, orange)[k], n=5, segs=2)
    ts.trunk(P.hi, 12.0, 0.26, 0.1, lambda k: grey if k < 2 else orange, n=7, segs=4, flare=0.25)
    for c, _ in pads:
        base, mid = (0, 0, c[2] - 1.4), (0.5 * c[0], 0.5 * c[1], c[2] - 0.5)
        ts.limb(P.hi, [base, mid, c], [0.1, 0.07, 0.04], orange, n=5)
        ts.limb(P.md_only, [base, c], [0.1, 0.04], orange, n=3)
    lo = [((1.2, 0.3, 9.8), (2.2, 1.9, 0.9)), ((-1.1, -0.4, 10.6), (2.1, 1.9, 0.9)), ((0, 0.2, 11.9), (1.9, 1.9, 0.8))]
    crowns.broadleaf(P, lobes, "#4d6b55", "scots_pine", lo_lobes=lo)


KINDS = {f.__name__: f for f in (white_spruce, blue_spruce, siberian_larch, lodgepole_pine, scots_pine)}
