"""Numpy mesh buffers shared by the geometry stages. Blender only loads the result."""
import numpy as np
import mapbox_earcut as earcut


class Buf:
    """Polygon soup: per-loop uv, per-face colour + random id."""
    def __init__(s):
        s.v, s.n, s.uv, s.c = [], [], [], []

    def add(s, pts, uv, col):
        s.v.append(np.asarray(pts, "f4")); s.uv.append(np.asarray(uv, "f4")); s.n.append([len(pts)]); s.c.append([col])

    def bulk(s, v, uv, n_per, col):
        s.v.append(v.reshape(-1, 3).astype("f4")); s.uv.append(uv.reshape(-1, 2).astype("f4"))
        k = len(v.reshape(-1, 3)) // n_per
        s.n.append(np.full(k, n_per)); s.c.append(np.asarray(col, "f4").reshape(k, 4))

    def save(s, path):
        n = np.concatenate([np.asarray(a) for a in s.n]).astype("i4")
        np.savez(path, v=np.concatenate(s.v), uv=np.concatenate(s.uv), n=n, c=np.concatenate([np.asarray(a, "f4") for a in s.c]))
        return int((n - 2).sum())


def tri(poly):
    """Earcut a shapely polygon with holes -> (verts2d, tris), counter-clockwise."""
    rings = [np.asarray(poly.exterior.coords)[:-1, :2]] + [np.asarray(r.coords)[:-1, :2] for r in poly.interiors]
    v = np.vstack(rings).astype("f8")
    t = earcut.triangulate_float64(v, np.cumsum([len(r) for r in rings]).astype("u4")).reshape(-1, 3)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    t[cr < 0] = t[cr < 0][:, ::-1]
    return v, t[np.abs(cr) > 1e-6]


def polys(g):
    """Every polygon of any geometry."""
    if g.is_empty:
        return []
    if g.geom_type == "Polygon":
        return [g]
    return [p for q in getattr(g, "geoms", []) for p in polys(q)]


def boxes(p, d, t0, t1, z0, z1, dep, back=0.0):
    """Wall-aligned boxes: p origin(n,2), d unit direction, outward normal = (dy,-dx). Returns (n*6,4,3) quads + uv in metres."""
    p, d = np.asarray(p, "f8"), np.asarray(d, "f8")
    t0, t1, z0, z1, dep, back = (np.broadcast_to(np.asarray(a, "f8"), len(p)) for a in (t0, t1, z0, z1, dep, back))
    nrm = np.stack([d[:, 1], -d[:, 0]], 1)

    def P(t, o, z):
        return np.column_stack([p + d * t[:, None] + nrm * o[:, None], z])
    a, b, c, e = P(t0, dep, z0), P(t1, dep, z0), P(t1, dep, z1), P(t0, dep, z1)
    f, g, h, i = P(t0, -back, z0), P(t1, -back, z0), P(t1, -back, z1), P(t0, -back, z1)
    q = np.stack([np.stack(x, 1) for x in ((a, b, c, e), (g, f, i, h), (f, a, e, i), (b, g, h, c), (e, c, h, i), (f, g, b, a))], 1)
    w = dep + back
    o = np.zeros_like(t0)
    U = lambda x0, x1, y0, y1: np.stack([np.stack(s, 1) for s in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))], 1)
    uv = np.stack([U(t0, t1, z0, z1), U(t0, t1, z0, z1), U(o, w, z0, z1), U(o, w, z0, z1), U(t0, t1, o, w), U(t0, t1, o, w)], 1)
    return q.reshape(-1, 4, 3), uv.reshape(-1, 4, 2)
