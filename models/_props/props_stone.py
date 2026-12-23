"""Stone and concrete kinds: stone_block, seat_arch, boulder, boulder_pale, boulder_plaque, planter_round, seat_block.
Sizes and looks (colours sampled from the survey photos): refpack/REFS.md. Frame as propkit (front -Y)."""

import math

import propshapes as ps
from propparts import smooth

STONE_BROWN = ("white", (0.45, 0.37, 0.32))    # red-brown EEEL kerb stones
SLATE = ("white", (0.62, 0.65, 0.66))          # #9EA6A8 split-slate arch shells
SLATE_DK = ("white", (0.45, 0.47, 0.48))
RUBBLE = ("white", (0.53, 0.46, 0.36))         # #87755C stacked stone arch ends
TAN = ("white", (0.39, 0.35, 0.32))            # #635951 tan boulder
PALE = ("white", (0.82, 0.80, 0.71))           # #D0CDB5 limestone
DARK_ROCK = ("white", (0.43, 0.42, 0.40))      # #6E6A66 plaque boulder
PLAQUE = ("white", (0.66, 0.58, 0.56))         # weathered pinkish metal plate
PLAQUE_DK = ("white", (0.45, 0.39, 0.38))      # its lines of text, not legible in the photo
CONC_LIGHT = ("white", (0.86, 0.85, 0.82))     # light precast planters and seat blocks
SOIL = ("white", (0.30, 0.25, 0.20))
SHRUB = ("white", (0.36, 0.48, 0.25))


def _shade(look, t):
    """The look with its tint scaled by t (<= 1): facets and stones of one rock differ a little."""
    return (look[0], tuple(c * t for c in look[1]))


def _rock(size, look, seed, plaque=False, block=0.0):
    """Split-face boulder size (x, y, z): stacked jittered rings, flat facets each a shade apart, its foot in the ground.
    block 0..1 squares the plan (quarried stone); plaque: a metal plate with lines of text on the sloping front."""
    sx, sy, sz = size

    def ring(n, z, s, k):
        pts = []
        for i in range(n):
            a = 2 * math.pi * (i + 0.5) / n
            c, d = math.cos(a), math.sin(a)
            sq = 1 + block * (1 / max(abs(c), abs(d)) - 1)                                       # circle to square
            j = 0.9 + 0.1 * math.sin(seed * 7.3 + i * 2.1 * 7 / n + k) + 0.05 * math.sin(seed * 3.1 + i * 5.3 + k * 2.7)
            pts.append((s * j * sq * sx / 2 * c, s * j * sq * sy / 2 * d,
                        max(0.0, z + (0.05 * sz * math.sin(seed + i * 2.6 + k * 1.9) if 0 < z else 0))))
        return pts

    def kind(P):
        facet = lambda k, i: _shade(look, 0.9 + 0.1 * math.sin(k * 4.1 + i * 2.7 + seed))
        ps.solid(P.lo_only, [ring(7, 0, 0.95, 0), ring(7, sz * 0.95, 0.55, 2)], look)
        ps.solid(P.md_only, [ring(7, 0, 0.95, 0), ring(7, 0.55 * sz, 1.0, 1), ring(7, 0.95 * sz, 0.6, 2)], facet)
        top = 0.62 + 0.2 * block
        rings = [ring(11, z * sz, s, k) for k, (z, s) in enumerate(((0, 0.93), (0.25, 1.0), (0.55, 0.98), (0.8, 0.5 + top / 2), (0.95, top)))]
        ps.solid(P.hi, rings, facet, caps=(False, False))
        crown = (sum(p[0] for p in rings[-1]) / 11, sum(p[1] for p in rings[-1]) / 11, sz)
        for i, (p, q) in enumerate(zip(rings[-1], rings[-1][1:] + rings[-1][:1])):                # a low crown of facets
            ps.face(P.hi, [p, q, crown], facet(9, i), (0, 0, 1))
        if plaque:                                                                             # plate leaning on the front
            y0, y1, z0, z1, w = -0.64 * sy, -0.38 * sy, 0.26 * sz, 1.02 * sz, 0.2 * sx
            q = [(-w, y0, z0), (w, y0, z0), (w, y1, z1), (-w, y1, z1)]
            ps.solid(P.md, [[(x, y + 0.16, z - 0.09) for x, y, z in q], q], look, (False, True))
            ps.patch(P.md, q, 0.04, 0.96, 0.03, 0.97, PLAQUE, off=0.006)
            for k in range(8):
                ps.patch(P.hi, q, 0.1, 0.9 - 0.12 * (k % 3 == 2), 0.84 - 0.1 * k, 0.88 - 0.1 * k, PLAQUE_DK, off=0.01)
    return kind


stone_block = _rock((0.8, 0.42, 0.42), STONE_BROWN, 4, block=0.75)       # EEEL shared street: rough quarried kerb stones
boulder = _rock((1.5, 0.9, 0.7), TAN, 1)                   # ICT east: tan glacial boulder
boulder_pale = _rock((0.9, 0.6, 0.45), PALE, 2, block=0.45)            # Student Activity lawn: pale limestone slabs
boulder_plaque = _rock((1.0, 0.7, 0.5), DARK_ROCK, 3, plaque=True)   # Science B court: plaque stone


def _arch(P, cx, cy):
    """Half-cylinder seat along Y, radius 0.6, 1.4 m long: rough slate slabs over stacked tan stone ends."""
    r, h = 0.6, 0.7
    pt = lambda rr, a, y: (cx + rr * math.cos(a), y, rr * math.sin(a))
    end = lambda n, rr, y: [pt(rr, math.pi * k / n, y) for k in range(n + 1)]
    for B, n in ((P.lo_only, 4), (P.md_only, 6), (P.hi, 14)):
        rr = r + 0.08 if n == 4 else r
        ps.solid(B, [end(n, rr, cy - h), end(n, rr, cy + h)], lambda k, i, n=n: RUBBLE if i == -1 else (SLATE if n == 4 and i < n else None),
                 caps=(True, True))
    for B, shell, sub in ((P.md_only, 3, 1), (P.hi, 7, 2)):
        for k in range(shell):
            a0, a1 = math.pi * k / shell, math.pi * (k + 1) / shell
            out = r + 0.075 + 0.012 * math.sin(k * 2.3 + cx)                                       # each slab sits a little prouder or lower
            lip = 0.04 + 0.015 * math.sin(k * 1.7 + cy)
            arc = [a0 + (a1 - a0) * j / sub for j in range(sub + 1)]
            sec = lambda y: [pt(out, a, y) for a in arc] + [pt(r - 0.004, a, y) for a in reversed(arc)]
            lk = _shade(SLATE, 0.86 + 0.13 * math.sin(k * 2.9 + cx * 3))
            ends = lambda kk, i, lk=lk: lk if i < sub or i == sub or i == 2 * sub + 1 else None
            for s0, s1 in (((-1, 0.004), (0.004, 1)) if B is P.hi and sub > 1 and k % 2 else ((-1, 1),)):    # odd courses are two slabs
                ps.solid(B, [sec(cy + s0 * (h + lip) if abs(s0) == 1 else cy + s0), sec(cy + s1 * (h + lip) if s1 == 1 else cy + s1)], ends, caps=(True, True))
    for s in (-1, 1):                                                                          # the stacked stones: curved courses
        y = cy + s * (h + 0.004)
        for c, rr in enumerate((0.53, 0.42, 0.31, 0.2)):
            n = max(3, round(math.pi * rr / 0.19))
            for k in range(n):
                a0, a1 = math.pi * (k + 0.06) / n, math.pi * (k + 0.94) / n
                q = [pt(rr + 0.045, a0, y), pt(rr + 0.045, a1, y), pt(rr - 0.045, a1, y), pt(rr - 0.045, a0, y)]
                ps.face(P.hi, q, _shade(("white", (0.72, 0.62, 0.48)), 0.8 + 0.2 * math.sin(k * 3.7 + c * 2.1 + cx)), (0, s, 0))


def seat_arch(P):
    """EEEL pair of half-cylinder stone seats, staggered: split slate shells over stacked tan-brown stone ends."""
    for cx, cy in ((-0.8, -0.35), (0.8, 0.35)):
        _arch(P, cx, cy)


def planter_round(P):
    """MSC west precast round planter, 1.8 m across, 0.8 m tall: light concrete drum with a rolled rim, soil and low shrubs."""
    look = lambda k, i: SOIL if k == 0 else SHRUB
    ps.cyl(P.lo_only, 0, 0, [(0.9, 0), (0.9, 0.8)], CONC_LIGHT, n=6)
    ps.cyl(P.lo_only, 0, 0, [(0.8, 0.8), (0.74, 0.87), (0.6, 0.97), (0.3, 1.15)], look, n=6)
    with smooth(P.md):
        ps.cyl(P.md_only, 0, 0, [(0.9, 0), (0.9, 0.8)], CONC_LIGHT, n=12)
        ps.cyl(P.hi, 0, 0, [(0.87, 0), (0.87, 0.66), (0.9, 0.68), (0.9, 0.785), (0.885, 0.8)], CONC_LIGHT, n=32, caps=(False, False))
    ps.cyl(P.md_only, 0, 0, [(0.8, 0.8), (0.74, 0.87), (0.6, 0.97), (0.3, 1.15)], look, n=12)
    ring = lambda r, z: ps.circle((0, 0, z), r, 32)
    for a, b, lk, up in ((ring(0.885, 0.8), ring(0.8, 0.8), CONC_LIGHT, 1), (ring(0.8, 0.8), ring(0.8, 0.72), CONC_LIGHT, 0)):
        for i in range(32):
            q = [a[i], a[(i + 1) % 32], b[(i + 1) % 32], b[i]]
            ps.face(P.hi, q, lk, (0, 0, 1) if up else (-q[0][0], -q[0][1], 0))
    ps.face(P.hi, ring(0.8, 0.72), SOIL, (0, 0, 1))
    for k in range(9):                                                                         # shrubs: lumpy domes, tones apart
        a = k * 2.4
        d, r = (0.0, 0.34) if k == 0 else (0.48 + 0.05 * (k % 2), 0.2 + 0.05 * ((k * 5) % 3) / 2)
        x, y = d * math.cos(a), d * math.sin(a)
        lump = lambda rr, z, t: [(x + rr * (1 + 0.16 * math.sin(j * 2.6 + k + t)) * math.cos(math.tau * (j + 0.5 * t) / 7),
                                  y + rr * (1 + 0.16 * math.sin(j * 2.6 + k + t)) * math.sin(math.tau * (j + 0.5 * t) / 7), 0.7 + z) for j in range(7)]
        hh = r * (1.3 if k else 1.25)
        ps.solid(P.hi, [lump(r * 0.8, 0, 0), lump(r, 0.4 * hh, 1), lump(r * 0.7, 0.8 * hh, 2), lump(r * 0.25, hh, 3)],
                 lambda kk, i, k=k: _shade(("white", (0.44, 0.58, 0.30)), 0.72 + 0.14 * math.sin(i * 2.3 + kk + k) + 0.06 * kk))


def seat_block(P):
    """Social Sciences SW patio seat block, plain light precast concrete 1.5 x 1.2 x 0.6 m."""
    ps.box(P.lo_only, -0.75, 0.75, -0.6, 0.6, 0, 0.6, CONC_LIGHT)
    sq = lambda w, d, z: [(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)]
    ps.solid(P.md, [sq(0.75, 0.6, 0), sq(0.75, 0.6, 0.58), sq(0.73, 0.58, 0.6)], CONC_LIGHT)
