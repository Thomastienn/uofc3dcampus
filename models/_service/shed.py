"""Gable-roofed metal service shed (GS, MF): ridge north-south, ribbed siding, dark eave trim.

Footprint centred on the model origin, z = 0 at the ground floor (data/terrain.json has a base for
both codes). Exported through models/_residence/reskit.py, which also keeps <CODE>.blend.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402
from reskit import mk  # noqa: E402

TAN = (1.0, 0.90, 0.70)             # ribbed_metal: tan siding [seen]
CHARCOAL = (0.27, 0.28, 0.30)       # ribbed_metal: dark panel [seen]
TRIM = (0.26, 0.26, 0.28)
DROP = 0.5                          # siding runs this far under the floor


def site(here):
    s = rk.Site(here)
    s.floor, s.drop = 0.0, DROP
    return s


def slab(W, u0, u1, z0, z1, tile, off, tint=(1, 1, 1), fit=False):
    """Facade patch standing `off` proud of the wall, edges closed back to it (so QA sees no floating quad)."""
    W.quad(u0, u1, z0, z1, tile, off=off, tint=tint, fit=fit)
    edges(W, [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], off, tint)


def edges(W, outline, off, tint, skip=()):
    cu, cz = (sum(c) / len(outline) for c in zip(*outline))
    for (ua, za), (ub, zb) in zip(outline, outline[1:] + outline[:1]):
        if ua == ub and ua in skip:             # the join of two halves: no inner face
            continue
        pts = [W.p(ua, 0.0, za), W.p(ub, 0.0, zb), W.p(ub, off, zb), W.p(ua, off, za)]
        du, dz = (ua + ub) / 2 - cu, (za + zb) / 2 - cz
        side = (W.d[0], W.d[1], 0) if abs(ub - ua) < 1e-6 else (0, 0, 1)
        s = du if abs(ub - ua) < 1e-6 else dz
        W.B.face(pts, W.B.uv_flat("white", pts), tint, facing=tuple(c * s for c in side))


def uv_spread(B):
    """Give swatch faces (all UVs on one texel) a 1 px footprint, so QA sees no zero-area UVs."""
    du, dv = 1.0 / mk.TRIM["size"][0], 1.0 / mk.TRIM["size"][1]
    for f in B.bm.faces:
        uvs = [tuple(l[B.uv].uv) for l in f.loops]
        if max(u for u, v in uvs) - min(u for u, v in uvs) < 1e-7 and max(v for u, v in uvs) - min(v for u, v in uvs) < 1e-7:
            for i, l in enumerate(f.loops):
                a = 2 * math.pi * i / len(f.loops)
                l[B.uv].uv = (uvs[0][0] + du * math.cos(a), uvs[0][1] + dv * math.sin(a))


class Shed:
    def __init__(self, B, w, d, eave, ridge):
        self.B, self.w, self.d, self.eave, self.ridge = B, w, d, eave, ridge
        x, y = w / 2, d / 2
        self.S, self.E, self.N, self.W = mk.walls(B, [(-x, -y), (x, -y), (x, y), (-x, y)])

    def top(self, x):
        return self.ridge - (self.ridge - self.eave) * abs(x) / (self.w / 2)

    def panel(self, W, u0, u1, z0, tile="ribbed_metal", tint=TAN, off=0.0, lift=(None, 0.0)):
        """Wall patch from z0 (or lift[0] under the roof line) up to the roof line + lift[1]."""
        mid = W.L / 2
        cuts = [u0] + ([mid] if u0 < mid < u1 and W in (self.N, self.S) else []) + [u1]
        for a, b in zip(cuts, cuts[1:]):
            tops = [self.top(W.p(u, 0, 0)[0]) for u in (a, b)]
            lows = [t - lift[0] if lift[0] is not None else z0 for t in tops]
            tops = [t + lift[1] for t in tops]
            pts = [W.p(a, off, lows[0]), W.p(b, off, lows[1]), W.p(b, off, tops[1]), W.p(a, off, tops[0])]
            uvs = self.B.uv_flat(tile, pts)
            if uvs is None:
                v0, v1 = self.B.strip(tile)
                width, k = mk.TRIM["tiles"][tile]["width_m"], int(a // 2)
                at = lambda u, z: (u / width - k, v0 + (v1 - v0) * (z + DROP) / (self.ridge + DROP + 0.2))
                uvs = [at(a, lows[0]), at(b, lows[1]), at(b, tops[1]), at(a, tops[0])]
            self.B.face(pts, uvs, tint, facing=(*W.n, 0))
            if off:
                edges(W, [(a, lows[0]), (b, lows[1]), (b, tops[1]), (a, tops[0])], off, tint, skip=cuts[1:-1])

    def shell(self, roof_tint):
        for W in (self.S, self.E, self.N, self.W):
            self.panel(W, 0, W.L, -DROP)
            self.panel(W, 0, W.L, 0, "neutral", TRIM, off=0.08, lift=(0.24, 0.07))
        y, x = self.d / 2, self.w / 2
        v0, v1 = self.B.strip("metal_seam")
        for side in (-x, x):                        # standing seams run down the slope
            pts = [(side, -y, self.eave), (side, y, self.eave), (0, y, self.ridge), (0, -y, self.ridge)]
            k = self.d / 4.5
            self.B.face(pts, [(0, v0), (k, v0), (k, v1), (0, v1)], roof_tint, facing=(0, 0, 1))

    def roof_box(self, x0, x1, y0, y1, top, tile="neutral", tint=(0.80, 0.81, 0.82)):
        base = min(self.top(x0), self.top(x1)) - 0.05
        mk.prism(self.B, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], base, top, tile, top="metal_light", tint=tint)

    def stack(self, x, y, r, top, n=8):
        ring = [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        mk.prism(self.B, ring, self.top(x) - 0.1, top, "metal_light", top="grey_mid")
