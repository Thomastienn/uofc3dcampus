"""Facade patches and UV clean-up for the small service structures (STR_DOCK_ENC, STR_HUT_OVAL_W, STR_LINK_KNB).
Exported through models/_residence/reskit.py, which also keeps <CODE>.blend.
"""

import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "_residence"))
import reskit as rk  # noqa: E402,F401  (the builds import it from here)
from reskit import mk  # noqa: E402


def slab(W, u0, u1, z0, z1, tile, off, tint=(1, 1, 1), fit=False):
    """Facade patch standing `off` proud of the wall, edges closed back to it (so QA sees no floating quad)."""
    W.quad(u0, u1, z0, z1, tile, off=off, tint=tint, fit=fit)
    edges(W, [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], off, tint)


def edges(W, outline, off, tint):
    cu, cz = (sum(c) / len(outline) for c in zip(*outline))
    for (ua, za), (ub, zb) in zip(outline, outline[1:] + outline[:1]):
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
