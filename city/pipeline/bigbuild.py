"""Large buildings of stage 6 near the campus: roof levels measured from lidar, each clad by its facade style."""
import math
import numpy as np
import shapely
from rasterio.features import shapes
from rasterio.transform import Affine
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from shapely.geometry import Polygon, shape
from buildkit import B, BX, LEAN, Z0, dsm1, flat_top, frame_of, ground, jit, lin, samp, stat, wall
from meshkit import polys
from styles import S, pick


def plateaus(poly):
    """Split a footprint into roof levels from lidar. Returns (list of (poly, z), units, label sampler) or None for curved roofs."""
    c, a, hl, hw = frame_of(poly)
    st = .5
    ca, sa = math.cos(a), math.sin(a)
    nx, ny = int(hl / st) * 2 + 9, int(hw / st) * 2 + 9
    u = (np.arange(nx) - nx / 2 + .5) * st
    v = (np.arange(ny) - ny / 2 + .5) * st
    U, V = np.meshgrid(u, v)
    X, Y = c[0] + U * ca - V * sa, c[1] + U * sa + V * ca
    Z = samp(dsm1, X, Y) - Z0
    inside = shapely.contains_xy(poly, X, Y)
    core = ndi.binary_erosion(inside, iterations=3)
    if core.sum() < 60:
        return None
    Z = ndi.median_filter(Z, 3)
    idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    Z = Z[tuple(idx)]
    flat = (ndi.maximum_filter(Z, 3) - ndi.minimum_filter(Z, 3)) < .45
    lab, n = ndi.label(flat & inside)
    if not n:
        return None
    ids = np.arange(1, n + 1)
    area = ndi.sum_labels(np.ones_like(Z), lab, ids) * st * st
    med = ndi.median(Z, lab, ids)
    rng_ = ndi.standard_deviation(Z, lab, ids)
    A = inside.sum() * st * st
    if area[rng_ > .55].sum() > .35 * A or area[area > 12].sum() < .35 * A:
        return None  # curved or sloping roof
    levels, remap = [], np.zeros(n + 1, int)
    for i in np.argsort(-area):
        if area[i] < 18:
            break
        for k, z in enumerate(levels):
            if abs(z - med[i]) < .9:
                remap[i + 1] = k + 1
                break
        else:
            levels.append(float(med[i])); remap[i + 1] = len(levels)
    L = remap[lab]
    if not levels:
        return None
    L = L[tuple(ndi.distance_transform_edt(L == 0, return_distances=False, return_indices=True))]
    for _ in range(2):  # majority filter straightens ragged steps
        cnt = np.stack([ndi.uniform_filter((L == k + 1).astype("f4"), 5) for k in range(len(levels))])
        L = cnt.argmax(0) + 1
    T = Affine(ca * st, -sa * st, X[0, 0] - (ca - sa) * st / 2, sa * st, ca * st, Y[0, 0] - (sa + ca) * st / 2)
    gs, zs = [], []
    for g, k in shapes(L.astype("i4"), transform=T):
        gs.append(shape(g)); zs.append(levels[int(k) - 1])
    gs = shapely.coverage_simplify(gs, 1.3) if len(gs) > 1 else gs
    parts = [(q, z) for g, z in zip(gs, zs) for q in polys(shapely.make_valid(g).intersection(poly)) if q.area > 4]
    Lz = np.array([0.] + levels)[L]

    def at(x, y):
        dx, dy = x - c[0], y - c[1]
        i = np.clip(((dx * ca + dy * sa) / st + nx / 2).astype(int), 0, nx - 1); j = np.clip(((-dx * sa + dy * ca) / st + ny / 2).astype(int), 0, ny - 1)
        return np.where(shapely.contains_xy(poly, x, y), Lz[j, i], -1e3)
    units = []  # rooftop plant: lidar bumps too small to be a level
    bump = ndi.binary_opening((Z - Lz > 1.0) & core)
    bl, bn = ndi.label(bump)
    for k, s in enumerate(ndi.find_objects(bl), 1):
        m = bl[s] == k
        w, h = (s[1].stop - s[1].start) * st, (s[0].stop - s[0].start) * st
        if m.sum() * st * st > 2 and w < 14 and h < 14:
            base = float(Lz[s][m].min()); top = float(np.percentile(Z[s][m], 80))
            units.append((c, ca, sa, u[s[1].start], u[s[1].stop - 1], v[s[0].start], v[s[0].stop - 1], base, min(top, base + 5)))
    return parts, units, at


def clad(p0, p1, zlo, zhi, zg, fh, st, col, gcol, parapet=True):
    """Glass core wall plus real cladding boxes in front, so windows sit in true reveals."""
    bay, pier, span, dep, mat, _, _ = st
    d = np.subtract(p1, p0); L = float(np.hypot(*d)); d = d / L
    wall("glass", p0, p1, zlo, zlo, zhi, zhi, gcol, max(1.2, min(bay, 3)), fh, zg)
    X = BX[mat]
    k0, k1 = math.floor((zlo - zg) / fh), math.ceil((zhi - zg) / fh)
    e = dep - .01
    for k in range(k0, k1 + 1):
        a, b = zg + k * fh - span * .4, zg + k * fh + span * .6
        if k == 0:
            b = zg + .25
        a, b = max(a, zlo), min(b, zhi)
        if b - a > .05 and zhi - b > .3:
            X.append((p0, d, -e, L + e, a, b, dep, 0, col))
    X.append((p0, d, -e, L + e, zhi - max(.3, span * .45), zhi + (.8 if parapet else 0), dep, .25, col))
    n = max(1, round(L / bay))
    for i in range(n + 1):
        t = L * i / n
        X.append((p0, d, max(-e, t - pier / 2), min(L + e, t + pier / 2), zlo, zhi, dep * 1.15, 0, col))
    stat["windows"] += n * max(0, k1 - k0)


def exposed(q, z, at, base):
    """Edges of one roof level, cut where the neighbour height changes."""
    q = shapely.geometry.polygon.orient(q)
    for ring in [q.exterior, *q.interiors]:
        c = np.asarray(ring.coords)
        for a, b in zip(c[:-1], c[1:]):
            L = float(np.hypot(*(b - a)))
            if L < .3:
                continue
            d = (b - a) / L; nrm = np.array([d[1], -d[0]])
            n = max(1, int(L / 2)); t = (np.arange(n) + .5) / n
            m = a + np.outer(t * L, d) + nrm * .9
            h = np.maximum(at(m[:, 0], m[:, 1]), base)
            i = 0
            while i < n:
                j = i
                while j + 1 < n and abs(h[j + 1] - h[i]) < .5:
                    j += 1
                if h[i] < z - .5:
                    yield a + d * L * i / n, a + d * L * (j + 1) / n, float(h[i])
                i = j + 1


def big(poly, tags, hmeas, rng, hover):
    zg = float(np.median(ground(*np.asarray(poly.exterior.coords)[:, :2].T)))
    lo = float(ground(*np.asarray(poly.exterior.coords)[:, :2].T).min()) - .6
    sname, c = pick(tags, rng)
    st = S[sname]; col = [*lin(jit(c or st[5], rng)), rng.random()]; gcol = [*lin(jit(st[6], rng)), rng.random()]
    res = None if hover else plateaus(poly)
    H = hover or hmeas
    lv = tags.get("building:levels", "")
    fh = H / float(lv) if lv.replace(".", "").isdigit() and 2.7 < H / max(1., float(lv)) < 5.5 else (3.0 if sname in ("stucco", "brick") else 3.9)
    fh = H / max(1, round(H / fh))
    base = lo
    if tags.get("building") in ("bridge", "roof"):  # raised: only the slab exists
        base = max(lo, zg + H - (4.2 if tags["building"] == "bridge" else 1.0))
    if res is None and not hover:
        return field(poly, base, zg, col, stat)
    parts, units, at = res or ([(poly, zg + H)], [], lambda x, y: np.full(len(x), -1e3))
    for q, z in parts:
        z = max(z, zg + 2.2)
        flat_top(q, z, zg, [.5, .5, .5, rng.random()], "gravel" if hover else "roof")
        if base > lo + 1:
            flat_top(q, base, zg, col, "concrete")
        for a, b, h in exposed(q, z, at, base):
            if np.hypot(*(b - a)) < 1.2 or z - h < 1.6:
                wall(st[4], a, b, h - .4, h - .4, z + .5, z + .5, col)
            else:
                clad(a, b, h - .3 if h > base else h, z, zg, fh, st, col, gcol)
    for c_, ca, sa, u0, u1, v0, v1, b, t in units:
        o = (c_[0] + u0 * ca - v0 * sa, c_[1] + u0 * sa + v0 * ca)
        BX["metal"].append((o, np.array([ca, sa]), 0, max(.8, u1 - u0), b - .1, t, 0, max(.8, v1 - v0), [*lin((.72, .73, .74)), rng.random()]))
    stat["levels"] += len(parts); stat["units"] += len(units); stat["flat"] += 1


def field(poly, base, zg, col, stat):
    """Curved or sloping roof: lidar surface cut to the footprint."""
    poly = shapely.geometry.polygon.orient(Polygon(poly.exterior))
    big_ = poly.area > 600
    s = 2.0 if big_ else 1.0
    n = max(8, int(poly.exterior.length / s))
    ring = np.array([poly.exterior.interpolate(i / n, normalized=True).coords[0] for i in range(n)])
    x0, y0, x1, y1 = poly.bounds
    g = np.stack(np.meshgrid(np.arange(x0, x1, s), np.arange(y0, y1, s)), -1).reshape(-1, 2)
    g = g[shapely.contains_xy(poly.buffer(-s * .6), g[:, 0], g[:, 1])]
    P = np.vstack([ring, g])
    sm = ndi.gaussian_filter(dsm1[max(0, int(2000 - y1) - 8):int(2000 - y0) + 8, max(0, int(x0 + 2000) - 8):int(x1 + 2000) + 8], .6)
    ox, oy = max(0, int(x0 + 2000) - 8), max(0, int(2000 - y1) - 8)
    inn = poly.buffer(-1.6)
    Q = P.copy()
    if not inn.is_empty:
        out = ~shapely.contains_xy(inn, P[:, 0], P[:, 1])
        near = shapely.shortest_line(shapely.points(P[out]), inn)
        Q[out] = shapely.get_coordinates(near).reshape(-1, 2, 2)[:, 1]
    Z = ndi.map_coordinates(sm, [2000 - Q[:, 1] - .5 - oy, Q[:, 0] + 2000 - .5 - ox], order=1, mode="nearest") - Z0
    Z = np.maximum(Z, zg + 2.2)
    T = Delaunay(P).simplices
    m = P[T].mean(1)
    T = T[shapely.contains_xy(poly, m[:, 0], m[:, 1])]
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    cr = np.cross(np.c_[b - a, np.zeros(len(a))], np.c_[c - a, np.zeros(len(a))])[:, 2]
    T[cr < 0] = T[cr < 0][:, ::-1]
    T = T[np.abs(cr) > 1e-5]
    V = np.column_stack([P, Z])
    uv = P + np.outer(Z - zg, LEAN)
    B["roof"].bulk(V[T], uv[T], 3, np.tile([.5, .5, .5, col[3]], (len(T), 1)))
    for i in range(n):
        j = (i + 1) % n
        wall("concrete", ring[i], ring[j], base, base, Z[i], Z[j], col)
    if big_:  # ribs give long blank walls scale
        for i in range(0, n, 3):
            j = (i + 1) % n; d = ring[j] - ring[i]; L = np.hypot(*d)
            if L > .5:
                BX["concrete"].append((ring[i], d / L, 0, .5, base, min(Z[i], Z[j]), .45, 0, col))
    stat["curved"] += 1
