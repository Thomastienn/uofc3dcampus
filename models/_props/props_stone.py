"""Stone and concrete kinds: stone_block, seat_arch, boulder, boulder_pale, boulder_plaque, planter_round, seat_block.
Sizes and looks (colours sampled from the survey photos): refpack/REFS.md. Frame as propkit (front -Y)."""

import math

import propshapes as ps

STONE_BROWN = ("white", (0.39, 0.35, 0.30))    # #635A4D EEEL kerb blocks
SLATE = ("white", (0.62, 0.65, 0.66))          # #9EA6A8 split-slate arch shells
SLATE_DK = ("white", (0.45, 0.47, 0.48))
RUBBLE = ("white", (0.53, 0.46, 0.36))         # #87755C stacked stone arch ends
TAN = ("white", (0.39, 0.35, 0.32))            # #635951 tan boulder
PALE = ("white", (0.82, 0.80, 0.71))           # #D0CDB5 limestone
DARK_ROCK = ("white", (0.43, 0.42, 0.40))      # #6E6A66 plaque boulder
PLAQUE = ("white", (0.30, 0.29, 0.27))
CONC_LIGHT = ("white", (0.86, 0.85, 0.82))     # light precast planters and seat blocks
SOIL = ("white", (0.30, 0.25, 0.20))
SHRUB = ("white", (0.36, 0.48, 0.25))


def stone_block(P):
    """EEEL shared-street kerb block 0.8 x 0.4 x 0.4 m, brown-grey stone; hi chamfers the top edges."""
    ps.box(P.lo_only, -0.4, 0.4, -0.2, 0.2, 0, 0.4, STONE_BROWN)
    ps.box(P.md_only, -0.4, 0.4, -0.2, 0.2, 0, 0.4, STONE_BROWN)
    sq = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    ps.solid(P.hi, [sq(0.4, 0.2, 0), sq(0.4, 0.2, 0.36), sq(0.37, 0.17, 0.4)], STONE_BROWN)


def _arch(B, cx, cy, n, shell):
    """Half-cylinder seat along Y, radius 0.6, 1.4 m long: stacked-stone ends; shell = slabs of split slate over it."""
    r, h = 0.6, 0.7
    ring = lambda y: [(cx + r * math.cos(math.pi * k / n), y, r * math.sin(math.pi * k / n)) for k in range(n + 1)]
    look = lambda k, i: RUBBLE if i == -1 else (None if i == n or shell else SLATE)     # the shell covers the arc
    ps.solid(B, [ring(cy - h), ring(cy + h)], look, caps=(True, True))
    for k in range(shell):
        a0, a1 = math.pi * k / shell, math.pi * (k + 1) / shell
        sec = lambda y: [(cx + rr * math.cos(a), y, rr * math.sin(a)) for rr, a in ((r, a0), (r, a1), (r + 0.08, a1), (r + 0.08, a0))]
        lk = SLATE if k % 2 else SLATE_DK
        ps.solid(B, [sec(cy - h - 0.04), sec(cy + h + 0.04)], lambda kk, i, lk=lk: None if i in (1, 3) else lk,
                 caps=(True, True))                                              # no faces between touching slabs


def seat_arch(P):
    """EEEL pair of half-cylinder stone seats, staggered: split slate shells over stacked tan-brown stone ends."""
    for cx, cy in ((-0.8, -0.35), (0.8, 0.35)):
        _arch(P.lo_only, cx, cy, 4, 0)
        _arch(P.md_only, cx, cy, 6, 3)
        _arch(P.hi, cx, cy, 8, 7)


def _rock(size, look, seed, plaque=False):
    """Angular boulder size (x, y, z): three rings of 7 jittered points, narrower at the top; plaque: a blank dark
    plate on the sloped front."""
    sx, sy, sz = size

    def ring(z, s, k):
        pts = []
        for i in range(7):
            a = 2 * math.pi * (i + 0.5) / 7
            j = 0.85 + 0.15 * math.sin(seed * 7.3 + i * 2.1 + k)
            pts.append((s * j * sx / 2 * math.cos(a), s * j * sy / 2 * math.sin(a), z))
        return pts

    def kind(P):
        rings = [ring(0, 0.95, 0), ring(0.55 * sz, 1.0, 1), ring(sz, 0.55, 2)]
        ps.solid(P.lo_only, [rings[0], rings[2]], look)
        ps.solid(P.md, rings, look)
        if plaque:
            a, b = rings[1][5], rings[2][5]                       # front-facing (-Y) face between rings 1 and 2
            c, d = rings[2][4], rings[1][4]
            ps.patch(P.md, [d, a, b, c], 0.2, 0.8, 0.15, 0.75, PLAQUE, off=0.01)
    return kind


boulder = _rock((1.5, 0.9, 0.7), TAN, 1)                   # ICT east: tan glacial boulder
boulder_pale = _rock((0.9, 0.6, 0.45), PALE, 2)            # Student Activity lawn: pale limestone
boulder_plaque = _rock((1.0, 0.7, 0.4), DARK_ROCK, 3, plaque=True)   # Science B court: blank plaque


def planter_round(P):
    """MSC west precast round planter, 1.8 m across, 0.8 m tall, light concrete rim round a soil edge and a shrub mound."""
    for B, n in ((P.lo_only, 6), (P.md_only, 10), (P.hi, 16)):
        ps.cyl(B, 0, 0, [(0.9, 0), (0.9, 0.8)], CONC_LIGHT, n=n)
        ps.cyl(B, 0, 0, [(0.8, 0.8), (0.74, 0.87), (0.6, 0.97), (0.3, 1.15)], lambda k, i: SOIL if k == 0 else SHRUB, n=n)


def seat_block(P):
    """Social Sciences SW patio seat block, plain light precast concrete 1.5 x 1.2 x 0.6 m."""
    ps.box(P.lo_only, -0.75, 0.75, -0.6, 0.6, 0, 0.6, CONC_LIGHT)
    sq = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    ps.solid(P.md, [sq(0.75, 0.6, 0), sq(0.75, 0.6, 0.58), sq(0.73, 0.58, 0.6)], CONC_LIGHT)
