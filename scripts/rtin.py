"""Adaptive ground mesh: right-triangulated irregular network (RTIN, the Martini algorithm by V. Agafonkin, Mapbox),
vectorised one bintree level at a time. Small triangles only where the ground bends; no cracks between them.

A tile of n x n cells (n a power of 2, heights on its (n + 1)^2 corners) splits into the two root triangles
(0,0)-(n,n) with the right angle at (n,0), and (n,n)-(0,0) at (0,n); a triangle (a, b, c) with hypotenuse a-b and the
right angle at c splits at m, the middle of a-b, into (c, a, m) and (b, c, m). Used by fetch_terrain.py; the readers
(terrain.py, viewer/src/map/ground/terrain.ts) find the triangle under a point by walking the same splits."""

import numpy as np


def _coords(ids, n):
    """Corners a, b, c (each [x, y] arrays) of the bintree triangles `ids` (Martini numbering: root ids 2 and 3, the
    children of id k are 2k and 2k + 1 read from the low bits up). All ids must be the same depth."""
    one = (ids & 1).astype(bool)
    z, t = np.zeros_like(ids), np.full_like(ids, n)
    ax, ay, bx, by, cx, cy = np.where(one, z, t), np.where(one, z, t), np.where(one, t, z), np.where(one, t, z), \
        np.where(one, t, z), np.where(one, z, t)
    path = ids >> 1
    while path[0] > 1:  # same depth: every id has the same number of bits
        mx, my, left = (ax + bx) >> 1, (ay + by) >> 1, (path & 1).astype(bool)
        ax, ay, bx, by = np.where(left, cx, bx), np.where(left, cy, by), np.where(left, ax, cx), np.where(left, ay, cy)
        cx, cy, path = mx, my, path >> 1
    return ax, ay, bx, by, cx, cy


def errors(h, tol):
    """Per grid point, the largest height error over tolerance of any triangle that point splits (Martini's error
    map, each triangle's error divided by tol at its hypotenuse middle). h, tol: (n + 1) x (n + 1), [y, x]; tol may
    be a number."""
    n, tol = h.shape[0] - 1, np.broadcast_to(np.float32(tol), h.shape)
    err, depth = np.zeros_like(h, dtype=np.float32), int(np.log2(n)) * 2 + 1  # bits in the ids of the 1-cell triangles
    for bits in range(depth, 1, -1):
        ids = np.arange(1 << (bits - 1), 1 << bits, dtype=np.int64)
        ax, ay, bx, by, cx, cy = _coords(ids, n)
        mx, my = (ax + bx) >> 1, (ay + by) >> 1
        e = np.abs((h[ay, ax] + h[by, bx]) / 2 - h[my, mx]) / tol[my, mx]
        if bits < depth:  # a parent: also its children's errors, so a split one splits its neighbours too (no cracks)
            e = np.maximum.reduce([e, err[(ay + cy) >> 1, (ax + cx) >> 1], err[(by + cy) >> 1, (bx + cx) >> 1]])
        np.maximum.at(err, (my, mx), e.astype(np.float32))
    return err


def mesh(h, tol, keep=None):
    """Leaf triangles: int array (k, 6) of ax, ay, bx, by, cx, cy (hypotenuse a-b, right angle c), none off h by more
    than tol (m, a number or per point). keep(ax, ay, bx, by, cx, cy) -> bool mask: a triangle it rejects is dropped
    unsplit (outside the area of interest)."""
    n, err = h.shape[0] - 1, errors(h, tol)
    tri, out = np.array([[0, 0, n, n, n, 0], [n, n, 0, 0, 0, n]]), []
    while len(tri):
        if keep is not None:
            tri = tri[keep(*tri.T)]
        ax, ay, bx, by, cx, cy = tri.T
        mx, my = (ax + bx) >> 1, (ay + by) >> 1
        split = (np.abs(ax - cx) + np.abs(ay - cy) > 1) & (err[my, mx] > 1)
        out.append(tri[~split])
        s = tri[split].T
        m = np.stack([(s[0] + s[2]) >> 1, (s[1] + s[3]) >> 1])
        tri = np.concatenate([np.stack([s[4], s[5], s[0], s[1], m[0], m[1]], 1), np.stack([s[2], s[3], s[4], s[5], m[0], m[1]], 1)])
    return np.concatenate(out)


if __name__ == "__main__":  # self-check: a plane needs only the 2 roots; a bump splits, and no triangle overlaps another
    n = 64
    y, x = np.mgrid[0:n + 1, 0:n + 1].astype(np.float32)
    assert len(mesh(0.3 * x + 0.1 * y, 0.01)) == 2
    t = mesh(np.where((abs(x - 20) < 3) & (abs(y - 40) < 3), 5.0, 0.0).astype(np.float32), 0.1)
    area = np.abs((t[:, 2] - t[:, 0]) * (t[:, 5] - t[:, 1]) - (t[:, 4] - t[:, 0]) * (t[:, 3] - t[:, 1])).sum() / 2
    assert len(t) > 2 and area == n * n, (len(t), area)
    # varying tolerance: still no T-junction (no corner strictly inside another triangle's edge)
    t = mesh(np.sin(x / 5) * np.cos(y / 7) * 3, 0.05 + x / 100)
    v = np.unique(t[:, :6].reshape(-1, 2), axis=0)
    for e in t[:, [0, 1, 2, 3, 0, 1, 4, 5, 2, 3, 4, 5]].reshape(-1, 4):
        d = (v[:, 0] - e[0]) * (e[3] - e[1]) - (v[:, 1] - e[1]) * (e[2] - e[0])
        f = (v[:, 0] - e[0]) * (e[2] - e[0]) + (v[:, 1] - e[1]) * (e[3] - e[1])
        assert not ((d == 0) & (f > 0) & (f < (e[2] - e[0]) ** 2 + (e[3] - e[1]) ** 2)).any(), e
    print("ok", len(t), "triangles")
