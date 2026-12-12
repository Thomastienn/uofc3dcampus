"""Stage 6: buildings. Heights and roof massing measured from lidar; facades and house roofs by rule."""
import json
import math
import pickle
import random
from collections import Counter
import numpy as np
import shapely
from rasterio.features import shapes
from rasterio.transform import Affine
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from shapely.geometry import LineString, Point, Polygon, shape
from config import CACHE, FULL_HALF, INNER_R, SEED
from meshkit import Buf, boxes, polys, tri
from styles import S, WALLS, pick

dtm1, dsm1 = np.load(CACHE / "dtm_inner.npy"), np.load(CACHE / "dsm_inner.npy")
dtm4, dsm4 = np.load(CACHE / "dtm_full.npy"), np.load(CACHE / "dsm_full.npy")
Z0 = float(dtm1[2000, 2000])
LEAN = json.load(open(CACHE / "sunfit.json"))["core"]["lean"]
HOUSE = {"house", "detached", "garage", "garages", "shed", "semidetached_house", "bungalow", "cabin", "farm"}


def samp(a, x, y, order=1):
    half, st = (2000, 1.0) if a.shape[0] == 4000 else (FULL_HALF + 300, 4.0)
    return ndi.map_coordinates(a, [(half - np.asarray(y)) / st - .5, (np.asarray(x) + half) / st - .5], order=order, mode="nearest")


def ground(x, y):
    i = np.maximum(np.abs(x), np.abs(y)) < 1990
    return np.where(i, samp(dtm1, x, y), samp(dtm4, x, y)) - Z0


B = {k: Buf() for k in ("glass", "concrete", "brick", "metal", "stucco", "roof", "gravel", "houseroof", "outwall", "outroof")}
BX = {k: [] for k in ("concrete", "brick", "metal", "stucco", "frame")}
stat = Counter()


def roof_uv(v):  # metres, shifted by the photo lean so a roof picks up its own pixels
    return v[:, :2] + np.outer(v[:, 2] - v[:, 3], LEAN)


def flat_top(poly, z, zg, col, buf="roof"):
    v, t = tri(poly)
    if len(t):
        p = np.column_stack([v, np.full(len(v), z)])[t]
        uv = (v + np.array(LEAN) * (z - zg))[t]
        B[buf].bulk(p, uv, 3, np.tile(col, (len(t), 1)))


def wall(buf, a, b, z0a, z0b, z1a, z1b, col, su=1., sv=1., zr=0.):
    L = math.hypot(b[0] - a[0], b[1] - a[1])
    B[buf].add([(*a, z0a), (*b, z0b), (*b, z1b), (*a, z1a)], [(0, (z0a - zr) / sv), (L / su, (z0b - zr) / sv), (L / su, (z1b - zr) / sv), (0, (z1a - zr) / sv)], col)


def lin(c):
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def jit(c, rng, k=.03):
    d = rng.uniform(-k, k)
    return [min(1, max(0, x + d)) for x in c]


def frame_of(poly):
    """Min-rect centre, long axis angle, half length, half width."""
    r = np.asarray(poly.minimum_rotated_rectangle.exterior.coords)
    e = r[1] - r[0], r[2] - r[1]
    u = e[0] if np.hypot(*e[0]) >= np.hypot(*e[1]) else e[1]
    c = r[:4].mean(0)
    l = sorted((np.hypot(*e[0]), np.hypot(*e[1])))
    return c, math.atan2(u[1], u[0]), l[1] / 2, l[0] / 2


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


def house(poly, hmax, rng, detail, tags):
    """Gable or hip roof: lower envelope of planes over the min-rect. Closed for every footprint shape."""
    poly = shapely.geometry.polygon.orient(Polygon(poly.exterior).simplify(.25))
    c, a, hl, hw = frame_of(poly)
    X, Y = np.asarray(poly.exterior.coords)[:-1].T
    g = ground(X, Y); zg, lo = float(g.mean()), float(g.min()) - .4
    u, v = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
    pitch = rng.uniform(.33, .50)
    top = min(max(hmax, 3.0), 12.0)
    eave = max(2.4, top - pitch * hw); pitch = max(.12, (top - eave) / hw)
    hip = rng.random() < .5 and hl > hw * 1.15
    over = .45 if detail else .3
    big_ = poly.buffer(over, join_style=2, mitre_limit=2)
    planes = [(-v, hw), (v, hw)] + ([(-u, hl), (u, hl)] if hip else [])  # height = pitch * (half - |offset|)

    def zr(p):
        r = np.asarray(p)[..., :2] - c
        return zg + eave + pitch * np.min([w - r @ n for n, w in planes], axis=0)
    R = 200.
    rc = [*lin(jit(rng.choice([(.36, .34, .33), (.42, .38, .35), (.31, .31, .33), (.45, .40, .36), (.40, .30, .26)]), rng)), rng.random()]
    covered = 0.
    for i, (n, w) in enumerate(planes):  # region where this plane is the lowest
        reg = shapely.box(c[0] - R, c[1] - R, c[0] + R, c[1] + R)
        for j, (m, w2) in enumerate(planes):
            if i != j:  # w - r.n <= w2 - r.m  ->  r.(m - n) <= w2 - w
                k = m - n; l = np.hypot(*k); k = k / l; o = c + k * (w2 - w) / l; t = np.array([-k[1], k[0]])
                reg = reg.intersection(Polygon([o + t * R * 2, o - t * R * 2, o - t * R * 2 - k * R * 2, o + t * R * 2 - k * R * 2]))
        for q in polys(reg.intersection(big_)):
            vv, T = tri(q)
            if len(T):
                V = np.column_stack([vv, zr(vv)]); covered += q.area
                uv = V[:, :2] + np.outer(V[:, 2] - zg, LEAN)
                B["houseroof" if detail else "outroof"].bulk(V[T], uv[T], 3, np.tile(rc, (len(T), 1)))
    if abs(covered - big_.area) > .02 * big_.area + .05:
        stat["open_roofs"] += 1
    wc = [*lin(jit(rng.choice(WALLS), rng)), rng.random()]
    ridge = LineString([c - u * R, c + u * R])
    pts = np.asarray(poly.exterior.coords)
    gar = tags.get("building") in ("garage", "garages", "shed") or poly.area < 55
    for p, q in zip(pts[:-1], pts[1:]):
        x = LineString([p, q]).intersection(ridge)
        seg = [p, np.array(x.coords[0]), q] if x.geom_type == "Point" and .2 < Point(p).distance(x) < np.hypot(*(q - p)) - .2 else [p, q]
        for s, e in zip(seg[:-1], seg[1:]):
            wall("stucco" if detail else "outwall", s, e, lo, lo, float(zr(s)) - .02, float(zr(e)) - .02, wc, 1, 1, zg)
        L = float(np.hypot(*(q - p)))
        if detail and not gar and L > 3:
            d = (q - p) / L
            for k in range(max(1, int(eave // 2.7))):
                for i in range(int(L // 3.2)):
                    if rng.random() < .8:
                        t = L * (i + .5) / int(L // 3.2); w = rng.choice([.5, .7, .9]); z = zg + .95 + 2.75 * k
                        if z + 1.25 < zg + eave:
                            BX["frame"].append((p, d, t - w, t + w, z, z + 1.2, .05, 0, [.8, .8, .78, .5]))
                            o = np.array([d[1], -d[0]]) * .07
                            wall("glass", p + d * (t - w + .08) + o, p + d * (t + w - .08) + o, z + .08, z + .08, z + 1.12, z + 1.12, [*lin((.28, .33, .37)), rng.random()], 1.3, 1.3, z)
                            stat["windows"] += 1
    if detail:  # fascia closes the eave edge
        e = np.asarray(shapely.geometry.polygon.orient(big_).exterior.coords)
        for p, q in zip(e[:-1], e[1:]):
            x = LineString([p, q]).intersection(ridge)
            seg = [p, np.array(x.coords[0]), q] if x.geom_type == "Point" else [p, q]
            for s, f in zip(seg[:-1], seg[1:]):
                if np.hypot(*(f - s)) > .05:
                    zs, zf = float(zr(s)), float(zr(f)); wall("frame_" if False else "stucco", s, f, zs - .22, zf - .22, zs, zf, [.75, .75, .73, .5])
    stat["pitched"] += 1


def main():
    osm = pickle.load(open(CACHE / "osm.pkl", "rb"))
    bl = [(i, t, shapely.make_valid(g)) for i, t, g in osm["areas"] if "building" in t and t.get("location") != "underground"]
    src = Counter(); info = []
    for i, tags, g in bl:
        for poly in polys(g):
            if poly.area < 8:
                continue
            cx, cy = poly.centroid.coords[0]
            if max(abs(cx), abs(cy)) > FULL_HALF:
                continue
            rng = random.Random(f"{SEED}{i}")
            r = math.hypot(cx, cy); detail = r < INNER_R
            x0, y0, x1, y1 = poly.bounds; st = 1. if detail else 2.
            G = np.stack(np.meshgrid(np.arange(x0 + st / 2, x1, st), np.arange(y0 + st / 2, y1, st)), -1).reshape(-1, 2)
            G = G[shapely.contains_xy(poly, G[:, 0], G[:, 1])] if len(G) else G
            if not len(G):
                G = np.array([[cx, cy]])
            a, b = (dsm1, dtm1) if detail else (dsm4, dtm4)
            h = samp(a, G[:, 0], G[:, 1]) - samp(b, G[:, 0], G[:, 1])
            m = float(np.percentile(h, 90 if poly.area > 300 else 95)); med = float(np.median(h))
            tag = tags.get("height", "").replace("m", "").strip(); lv = tags.get("building:levels", "")
            th = float(tag) if tag.replace(".", "", 1).isdigit() else float(lv) * 3.5 if lv.replace(".", "", 1).isdigit() else 0
            hover = 0
            site = th > 0 and float(h.max()) > 15 and float((h < 3).mean()) > .35  # bare ground plus crane hits
            if site:
                print("construction site in lidar:", tags.get("name", i), th)
            link = th > 0 and tags["building"] == "bridge"  # a thin link picks up the walls of its tall neighbours
            if site or link or med < 2.0 or (th > 9 and float(h.max()) < .6 * th):  # built after the lidar flight
                if not th and med < 2.0 and m < 2.2 and tags["building"] not in ("garage", "shed"):
                    th = 3.2 if poly.area < 120 else 6. if poly.area < 450 else 9.
                if th:
                    hover = th
            src["osm tag" if hover and (tag or lv) else "default" if hover else "lidar"] += 1
            H = hover or max(m, 2.4)
            info.append((cx, cy, H, poly.area, hover > 0))
            small = tags["building"] in HOUSE or (poly.area < 420 and H < 11 and tags["building"] in ("yes", "residential", "terrace"))
            if small and poly.area < 900:
                house(poly, H, rng, detail, tags)
            elif detail:
                big(shapely.geometry.polygon.orient(poly.simplify(.2)), tags, H, rng, hover)
            else:
                p = poly.simplify(.8)
                for p in polys(p):
                    p = shapely.geometry.polygon.orient(p)
                    e = np.asarray(p.exterior.coords); gg = ground(*e[:, :2].T); zg = float(np.median(gg)); lo = float(gg.min()) - .6
                    col = [*lin(jit(rng.choice(WALLS + [(.45, .52, .58), (.40, .47, .52)] * (4 if H > 45 else 0)), rng)), rng.random()]
                    flat_top(p, zg + H, zg, col, "outroof")
                    for ring in [p.exterior, *p.interiors]:
                        c = np.asarray(ring.coords)
                        for s, f in zip(c[:-1], c[1:]):
                            wall("outwall", s, f, lo, lo, zg + H, zg + H, col, 1, 1, zg)
                stat["blocks"] += 1
            stat["inner" if detail else "outer"] += 1
    for mat, L in BX.items():
        if not L:
            continue
        p, d, t0, t1, z0, z1, dep, back, col = (np.array([x[k] for x in L], "f8") for k in range(9))
        q, uv = boxes(p, d, t0, t1, z0, z1, dep, back)
        B["stucco" if mat == "frame" else mat].bulk(q, uv, 4, np.repeat(col, 6, 0))
    (CACHE / "mesh").mkdir(exist_ok=True)
    tris = {k: b.save(CACHE / "mesh" / f"b_{k}.npz") for k, b in B.items() if b.v}
    np.save(CACHE / "buildings.npy", np.array(info)); json.dump({"z0": Z0}, open(CACHE / "z0.json", "w"))
    print("height source", dict(src)); print(dict(stat)); print("tris", tris, sum(tris.values()))
    assert stat["open_roofs"] == 0, "pitched roof left open"


main()
