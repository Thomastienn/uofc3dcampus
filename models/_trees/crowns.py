"""Whole crowns per LOD tier for the tree family: a broadleaf crown from a list of lobes, a whorled
spruce-type conifer. Each draws its lo / md / hi versions into P.lo_only / P.md_only / P.hi (propkit tags).

A lobe is ((x, y, z) centre, (rx, ry, rz) radii) in metres, trunk at the origin.
    md: one blob per lobe, as finely faceted as the md budget allows.
    lo: the lobes grouped into <= 3 blobs (72 triangles), plus a 6-triangle trunk the species draws.
    hi: a darker core per lobe plus 28-triangle clumps on its sunny side, as many as the hi budget allows.
"""

import math
import random

import treeshapes as ts

HI_MAX = 1450       # hi budget is 1500 triangles
CLUMP = 28
MD_MAX = 390        # md budget is 400
MD_FACETS = ((8, 3), (7, 3), (8, 2), (7, 2), (6, 2), (5, 2))   # md lobe (sides, rings): richest that fits


def dim(hexcol, k):
    return "#" + "".join(f"{min(255, round(int(hexcol[i:i + 2], 16) * k)):02x}" for i in (1, 3, 5))


def broadleaf(P, lobes, leaf, seed, lo_lobes=None, accent=None):
    """Crown of lobes, drawn after the trunk and limbs (the hi clump count fills what they left).
    accent = (hex, p): fruit or berry speckles on the outer clumps (md and hi)."""
    rng = random.Random(seed + ":md")
    n, m = next((nm for nm in MD_FACETS if len(lobes) * 2 * nm[0] * nm[1] <= MD_MAX - ts.tris(P.md_only)), MD_FACETS[-1])
    for c, r in lobes:
        ts.blob(P.md_only, c, r, leaf, rng, n=n, m=m, accent=accent and (accent[0], 0.6 * accent[1]))
    rng = random.Random(seed + ":lo")
    for c, r in lo_lobes or group(lobes):
        ts.blob(P.lo_only, c, r, leaf, rng)
    rng = random.Random(seed + ":hi")
    for c, r in lobes:
        ts.blob(P.hi, c, tuple(0.8 * x for x in r), dim(leaf, 0.82), rng, n=5)
    n_clumps = max(len(lobes) * 2, (HI_MAX - ts.tris(P.hi)) // CLUMP)
    vol = [r[0] * r[1] * r[2] for _, r in lobes]
    share = [max(2, round(n_clumps * v / sum(vol))) for v in vol]
    while sum(share) > n_clumps and max(share) > 2:
        share[share.index(max(share))] -= 1
    for (c, r), k in zip(lobes, share):
        for j in range(k):
            a = 2 * math.pi * (j + rng.uniform(-0.3, 0.3)) / k
            up = rng.uniform(-0.35, 0.9)
            s = math.sqrt(1 - up * up)
            p = tuple(c[i] + 0.62 * r[i] * d for i, d in enumerate((s * math.cos(a), s * math.sin(a), up)))
            q = rng.uniform(0.42, 0.55)
            ts.blob(P.hi, p, (q * r[0], q * r[1], 0.85 * q * r[2]), leaf, rng, n=7, spin=rng.random(), accent=accent)


def group(lobes, k=3):
    """<= k lo blobs: k-means on the lobe centres, then one ellipsoid per group spanning its lobes."""
    if len(lobes) <= k:
        return lobes
    pts = [c for c, _ in lobes]
    cent = [max(pts, key=lambda p: p[2])]
    while len(cent) < k:
        cent.append(max(pts, key=lambda p: min(math.dist(p, q) for q in cent)))
    for _ in range(10):
        groups = [[] for _ in cent]
        for c, r in lobes:
            groups[min(range(len(cent)), key=lambda j: math.dist(c, cent[j]))].append((c, r))
        groups = [g for g in groups if g]
        cent = [tuple(sum(c[a] for c, _ in g) / len(g) for a in range(3)) for g in groups]
    out = []
    for g in groups:
        lo = [min(c[a] - r[a] for c, r in g) for a in range(3)]
        hi = [max(c[a] + r[a] for c, r in g) for a in range(3)]
        out.append((tuple((u + v) / 2 for u, v in zip(lo, hi)), tuple(0.47 * (v - u) for u, v in zip(lo, hi))))
    return out


# whorls, rim points, shoulder ring per tier
SPRUCE_TIERS = {"lo": (5, 6, False), "md": (8, 10, True), "hi": (16, 14, True)}


def spruce(P, H, R, zb, leaf, bark, seed, trunk_r=0.25, star=0.3, shape=1.0, overlap=2.2, tiers=SPRUCE_TIERS):
    """Whorled conical conifer, crown from zb to the tip at H, radius R (1 - t)^shape at height fraction t."""
    ts.trunk(P.lo_only, 0.75 * H, trunk_r, 0.05, bark, n=3, cap=False)
    ts.trunk(P.md_only, 0.9 * H, trunk_r, 0.05, bark, n=5)
    ts.trunk(P.hi, 0.95 * H, trunk_r, 0.04, bark, n=7, flare=0.3)
    L = H - zb
    for B, tier in ((P.lo_only, "lo"), (P.md_only, "md"), (P.hi, "hi")):
        N, n, mid = tiers[tier]
        rng = random.Random(f"{seed}:{tier}")
        for i in range(N):
            z0 = zb + L * i / N
            z1 = H if i == N - 1 else min(H, z0 + overlap * L / N)
            ts.skirt(B, z0, z1, R * (1 - i / N) ** shape + 0.12, leaf, rng, n=n, star=star, mid=mid, spin=rng.random())
