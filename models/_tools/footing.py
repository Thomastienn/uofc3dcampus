"""Exposed foundations: where the drawn ground (data/terrain.json) falls below a wall's foot, the wall continues
down to it in the building's own material, so nothing floats [lidar]. Used by OL, YA, CR, STN_BRENTWOOD."""

import math

import outdoor


def drop_fn(latlon):
    """(x, y) in the model frame -> metres the viewer's ground lies below the ground at the origin."""
    return lambda x, y: -outdoor.ground(latlon, x, y)


def foot(K, w, mat, drop, u0=0.0, u1=None, z=0.0, step=3.0, margin=0.1, tag="md"):
    """Wall foot from z down to the ground along w, sampled every `step` m; none where the ground is at or above z."""
    u1 = w.L if u1 is None else u1
    n = max(1, math.ceil((u1 - u0) / step))
    us = [u0 + (u1 - u0) * i / n for i in range(n + 1)]
    raw = [drop(*w.p(u, 0, 0)[:2]) + z for u in us]
    ds = [d + margin if d > 0.03 else 0.0 for d in raw]
    for i in range(n):
        if ds[i] or ds[i + 1]:
            K.face(tag, mat, [w.p(us[i], 0, z - ds[i]), w.p(us[i + 1], 0, z - ds[i + 1]), w.p(us[i + 1], 0, z), w.p(us[i], 0, z)], (*w.n, 0))
