"""Raked fall leaf piles (viewer life/nature/leaves.ts scatters them on the lawns by the broadleaf trees): a lumpy heap
whose skin is real leaf pieces sticking out at angles, aspen and poplar gold to amber with a few rusty and brown ones,
and loose leaves blown round its foot. Three kinds so neighbouring piles differ: leaf_pile (round, 1.5 m across,
0.5 m tall), leaf_pile_2 (a raked windrow 1.8 x 1.1 m, two humps), leaf_pile_3 (a small tall heap 1.2 m, 0.58 m).
Sizes [inferred]: a yard rake's day under one or two aspens. Frame as propkit (front -Y; round, the front does not matter).
"""

import math
import random

import modelkit as mk
import propshapes as ps

# sRGB, over the white swatch: aspen lemon and gold, poplar amber, a few maple and chokecherry rusts and reds, the oldest brown
GOLD = [(0.890, 0.753, 0.227), (0.851, 0.647, 0.169), (0.910, 0.800, 0.300)]
AMBER = [(0.788, 0.478, 0.118), (0.722, 0.420, 0.110)]
RUST = [(0.722, 0.337, 0.122), (0.620, 0.184, 0.110)]
BROWN = [(0.600, 0.420, 0.200), (0.700, 0.540, 0.300)]
MIX = [(GOLD, 0.52), (AMBER, 0.26), (RUST, 0.09), (BROWN, 0.13)]
UNDER = [(0.84, 0.64, 0.22), (0.78, 0.55, 0.18), (0.88, 0.70, 0.26), (0.72, 0.52, 0.20)]  # the packed leaves under the skin


def _pick(rng):
    u = rng.random()
    for cols, w in MIX:
        if u < w:
            return rng.choice(cols)
        u -= w
    return rng.choice(BROWN)


def _unit(v):
    n = math.sqrt(sum(c * c for c in v)) or 1.0
    return [c / n for c in v]


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


class Heap:
    """Height field of overlapping blobs (cx, cy, rx, ry, h, turn): smooth max of domes, lumped by a few sines."""

    def __init__(self, blobs, seed):
        self.blobs, self.seed = blobs, seed

    def h(self, x, y):
        best = 0.0
        for cx, cy, rx, ry, hh, turn in self.blobs:
            c, s = math.cos(turn), math.sin(turn)
            u, v = ((x - cx) * c + (y - cy) * s) / rx, (-(x - cx) * s + (y - cy) * c) / ry
            q = u * u + v * v
            if q < 1:
                best = max(best, hh * (1 - q ** 0.8) ** 1.15)
        lump = 1 + 0.14 * math.sin(6.1 * x + 3.0 * self.seed) * math.sin(5.3 * y - self.seed) \
            + 0.07 * math.sin(12.0 * x + 9.0 * y + self.seed) + 0.05 * math.sin(17.0 * y - 8.0 * x + 2.0 * self.seed)
        return best * lump

    def rim(self, a):
        """Distance from the centre to the heap's foot along angle a (outward steps, then a bisection)."""
        dx, dy, r = math.cos(a), math.sin(a), 0.0
        while self.h(r * dx, r * dy) > 0.002 and r < 3:
            r += 0.05
        lo, hi = max(0.0, r - 0.05), r
        for _ in range(12):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if self.h(mid * dx, mid * dy) > 0.002 else (lo, mid)
        return lo

    def point(self, a, s):
        """Point on the heap's skin at angle a, s of the way out from the centre (1 at the foot)."""
        r = s * self.rim(a)
        x, y = r * math.cos(a), r * math.sin(a)
        return [x, y, self.h(x, y) if s < 0.999 else 0.0]

    def normal(self, x, y):
        e = 0.03
        return _unit([self.h(x - e, y) - self.h(x + e, y), self.h(x, y - e) - self.h(x, y + e), 2 * e])


def _body(B, heap, n, ss, rng):
    """The heap under the leaves: rings at the out-fractions ss (foot first), mottled in the shade colours."""
    rings = [[heap.point(2 * math.pi * (i + 0.5 * (j % 2)) / n, s) for i in range(n)] for j, s in enumerate(ss)]
    looks = [("white", rng.choice(UNDER)) for _ in range(n * len(ss) + 1)]
    ps.solid(B, rings, lambda k, i: looks[(k * n + i) % len(looks)] if i >= 0 else looks[-1])


def _leaf(B, base, d, n, L, col, fold, round_=True):
    """One leaf, round at the shoulders and pointed at the tip (an aspen's), folded along the midrib by `fold` (m the
    edges lift off the leaf's plane); d its direction, n the side its face shows. round_ False: a 4-corner diamond."""
    side = _unit(_cross(d, n))
    up = _unit(_cross(side, d))
    at = lambda u, w, f: [b + u * L * dc + w * L * sc + f * uc for b, dc, sc, uc in zip(base, d, side, up)]
    outline = [(0.22, 0.36), (0.62, 0.34)] if round_ else [(0.42, 0.36)]
    left = [at(u, -w, fold) for u, w in outline]
    right = [at(u, w, fold) for u, w in reversed(outline)]
    pts = [[x, y, max(z, 0.0)] for x, y, z in [base, *left, at(1, 0, 0), *right]]
    look, k = ("white", col), len(pts)
    for i in range(1, k - 1):  # a fan from the stem: every edge corner to the next
        ps.face(B, [pts[0], pts[i], pts[i + 1]], look, up)


def _skin(B, heap, count, rng, size, round_):
    """count leaves over the heap, their stems tucked into it, most lying along it like scales (10-40 degrees out), one in
    four sticking out (40-75), any way round."""
    for _ in range(count):
        a, s = rng.uniform(0, 2 * math.pi), math.sqrt(rng.uniform(0.0, 0.97))
        p = heap.point(a, s)
        n = heap.normal(p[0], p[1])
        t = _unit(_cross(n, [math.cos(rng.uniform(0, 6.3)), math.sin(rng.uniform(0, 6.3)), 0.0]))
        pitch = math.radians(rng.uniform(40, 75) if rng.random() < 0.25 else rng.uniform(10, 40))
        d = _unit([math.cos(pitch) * tc + math.sin(pitch) * nc for tc, nc in zip(t, n)])
        L = size * rng.uniform(0.8, 1.25)
        base = [pc - 0.2 * L * dc - 0.035 * nc for pc, dc, nc in zip(p, d, n)]
        _leaf(B, base, d, n, L, _pick(rng), rng.uniform(0.005, 0.015) * L / 0.12, round_)


def _loose(B, heap, count, rng, size, round_):
    """count leaves lying round the heap's foot, nearly flat, a few blown a metre off."""
    for _ in range(count):
        a = rng.uniform(0, 2 * math.pi)
        r = heap.rim(a) * rng.uniform(1.02, 1.5) + (rng.uniform(0.2, 0.6) if rng.random() < 0.2 else 0)
        base = [r * math.cos(a), r * math.sin(a), rng.uniform(0.004, 0.012)]
        t = rng.uniform(0, 2 * math.pi)
        d = _unit([math.cos(t), math.sin(t), rng.uniform(-0.05, 0.25)])
        _leaf(B, base, d, [0, 0, 1], size * rng.uniform(0.8, 1.2), _pick(rng), 0.008, round_)


def _pile(P, blobs, seed):
    """One heap at three tiers: hi a 14-gon body under 140 round leaves and 18 loose (~760 triangles), md a 10-gon and
    72 + 8 diamonds, lo a 6-gon and 12."""
    heap = Heap(blobs, seed)
    for B, n, ss, skin, loose, size, round_ in ((P.hi, 14, (1, 0.75, 0.5, 0.25), 140, 18, 0.16, True),
                                                (P.md_only, 10, (1, 0.7, 0.4, 0.15), 72, 8, 0.17, False),
                                                (P.lo_only, 6, (1, 0.6, 0.25), 12, 0, 0.24, False)):
        rng = random.Random(seed)
        _body(B, heap, n, ss, rng)
        _skin(B, heap, skin, rng, size, round_)
        _loose(B, heap, loose, rng, size, round_)


_bake_ao = mk.bake_ao


def _bake_ao_light(obj, samples=64):
    """A heap of loose leaves lets the light in between them: modelkit's full AO bakes its skin near black, so the piles
    take a quarter of it (the build runs every prop in one session, so the others keep theirs)."""
    if not obj.name.startswith("leaf_pile"):
        return _bake_ao(obj, samples)
    full, mk.AO_STRENGTH = mk.AO_STRENGTH, 0.25
    try:
        _bake_ao(obj, samples)
    finally:
        mk.AO_STRENGTH = full


mk.bake_ao = _bake_ao_light


def leaf_pile(P):
    """Round heap 1.5 m across, 0.5 m tall, a smaller lump slumped off one side."""
    _pile(P, [(0, 0, 0.7, 0.64, 0.5, 0), (0.34, -0.24, 0.42, 0.36, 0.36, 0.6), (-0.25, 0.3, 0.35, 0.3, 0.4, 0.3)], 1)


def leaf_pile_2(P):
    """Raked windrow 1.8 x 1.1 m, 0.42 m tall, two humps along it."""
    _pile(P, [(-0.4, 0.02, 0.56, 0.5, 0.42, 0.2), (0.42, -0.04, 0.52, 0.46, 0.36, -0.3), (0, 0.1, 0.4, 0.4, 0.3, 0)], 2)


def leaf_pile_3(P):
    """Small tall heap 1.2 m across, 0.58 m tall."""
    _pile(P, [(0, 0, 0.6, 0.55, 0.58, 0), (-0.22, 0.24, 0.32, 0.3, 0.34, 0), (0.2, -0.1, 0.3, 0.3, 0.48, 0)], 3)
