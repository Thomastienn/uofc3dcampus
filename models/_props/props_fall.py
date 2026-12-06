"""Fall (autumn) dressing kinds: pumpkin, straw_bale, leaf_pile. Sizes and looks: refpack/REFS.md (Seasonal).
Frame as propkit (front -Y); all three are round or symmetric, so the front does not matter."""

import math

import propshapes as ps

PUMPKIN = ("white", (0.851, 0.400, 0.122))     # #d9661f field pumpkin
PUMPKIN_DK = ("white", (0.749, 0.337, 0.098))  # #bf5619 rib grooves
STEM = ("white", (0.361, 0.353, 0.180))        # #5c5a2e brown-green stem
STRAW = ("white", (0.847, 0.749, 0.416))       # #d8bf6a straw
STRAW_DK = ("white", (0.769, 0.663, 0.341))    # #c4a957 cut ends
TWINE = ("white", (0.541, 0.435, 0.227))       # #8a6f3a twine bands
LEAVES = (("white", (0.851, 0.647, 0.169)),    # #d9a52b gold
          ("white", (0.788, 0.478, 0.118)),    # #c97a1e amber
          ("white", (0.659, 0.282, 0.122)),    # #a8481f rust
          ("white", (0.478, 0.310, 0.149)))    # #7a4f26 brown


def _pumpkin_body(B, n, prof):
    """Ribbed body: n points a ring, every other one pulled in (n / 2 ribs) in proportion to the ring's rib depth;
    prof = [(r, z, rib)] bottom to top. Groove faces (odd i) darker."""
    ring = lambda r, z, rib: [(r * (1 - rib * (k % 2)) * math.cos(2 * math.pi * k / n),
                               r * (1 - rib * (k % 2)) * math.sin(2 * math.pi * k / n), z) for k in range(n)]
    ps.solid(B, [ring(*p) for p in prof], lambda k, i: PUMPKIN if i < 0 or i % 2 == 0 else PUMPKIN_DK)


def pumpkin(P):
    """Plain field pumpkin 0.4 m across, 0.29 m tall, ten ribs, short tilted brown-green stem (no carved face)."""
    _pumpkin_body(P.lo_only, 6, [(0.12, 0, 0), (0.2, 0.13, 0), (0.06, 0.28, 0)])
    _pumpkin_body(P.md_only, 12, [(0.1, 0, 0), (0.2, 0.12, 0.08), (0.16, 0.24, 0.06), (0.05, 0.28, 0)])
    _pumpkin_body(P.hi, 20, [(0.09, 0, 0), (0.17, 0.035, 0.06), (0.2, 0.12, 0.08), (0.18, 0.21, 0.07),
                             (0.11, 0.265, 0.04), (0.04, 0.28, 0)])
    stem = lambda n: [ps.circle((0.0, 0.0, 0.26), 0.022, n), ps.circle((0.012, 0.0, 0.34), 0.016, n)]
    ps.solid(P.md_only, stem(4), STEM)
    ps.solid(P.hi, stem(6), STEM)


def _bale_prof(off, chamfer):
    """(y, z) cross-section of the bale, grown `off` outwards (a twine band); bottom edge first so look i == 0 skips it."""
    w, h, c = 0.225 + off, 0.35 + off, chamfer
    return [(-w + c, 0), (w - c, 0), (w, c), (w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, c)] if c else \
        [(-w, 0), (w, 0), (w, h), (-w, h)]


def _bale(B, x0, x1, prof, look):
    ps.solid(B, [[(x, y, z) for y, z in prof] for x in (x0, x1)], lambda k, i: None if i == 0 else look(k, i), caps=(True, True))


def straw_bale(P):
    """Small square straw bale 0.9 x 0.45 x 0.35 m, rounded long edges, darker cut ends, two twine bands at x = +-0.22."""
    side = lambda k, i: STRAW_DK if i < 0 else STRAW
    ps.box(P.lo_only, -0.45, 0.45, -0.225, 0.225, 0, 0.35, STRAW)
    _bale(P.md_only, -0.45, 0.45, _bale_prof(0, 0), side)
    _bale(P.hi, -0.45, 0.45, _bale_prof(0, 0.03), side)
    for x in (-0.22, 0.22):
        _bale(P.md_only, x - 0.012, x + 0.012, _bale_prof(0.004, 0), lambda k, i: TWINE)
        _bale(P.hi, x - 0.012, x + 0.012, _bale_prof(0.004, 0.03), lambda k, i: TWINE)


def _mound(B, cx, cy, n, prof, seed):
    """Lumpy mound: rings of n jittered points, prof = [(r, z)] bottom to top; the top ring is capped. Faces take
    the four leaf colours by a fixed hash, so the mottle is the same every build."""
    def ring(r, z, j):
        out = []
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * (j % 2)) / n
            jr = 1 + 0.12 * math.sin(seed * 5.1 + i * 2.7 + j * 1.3)
            jz = 0 if j == 0 else 0.025 * math.sin(seed * 3.3 + i * 1.9 + j)
            out.append((cx + r * jr * math.cos(a), cy + r * jr * math.sin(a), z + jz))
        return out
    look = lambda k, i: LEAVES[(k * 7 + i * 3 + seed + (i * k) % 3) % len(LEAVES)] if i >= 0 else LEAVES[seed % 2]
    ps.solid(B, [ring(r, z, j) for j, (r, z) in enumerate(prof)], look)


def leaf_pile(P):
    """Raked mound of fallen leaves 1.4 m across, 0.35 m tall, mottled gold, amber, rust and brown; hi and md add
    smaller lumps round the edge."""
    _mound(P.lo_only, 0, 0, 6, [(0.68, 0), (0.42, 0.22), (0.12, 0.35)], 1)
    _mound(P.md_only, 0, 0, 10, [(0.68, 0), (0.55, 0.12), (0.34, 0.27), (0.1, 0.35)], 1)
    _mound(P.hi, 0, 0, 16, [(0.69, 0), (0.62, 0.07), (0.5, 0.16), (0.34, 0.26), (0.18, 0.33), (0.06, 0.35)], 1)
    _mound(P.hi, 0.42, -0.2, 7, [(0.22, 0), (0.15, 0.1), (0.05, 0.14)], 2)
    _mound(P.md, -0.38, 0.3, 7, [(0.24, 0), (0.16, 0.11), (0.05, 0.15)], 3)
    _mound(P.hi, -0.1, -0.5, 7, [(0.18, 0), (0.11, 0.08), (0.04, 0.11)], 4)
