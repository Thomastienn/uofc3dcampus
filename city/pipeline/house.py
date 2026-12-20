"""Houses, garages and sheds of stage 6: a gable or hip roof by rule, with windows near the campus."""
import math
import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from buildkit import B, BX, LEAN, frame_of, ground, jit, lin, stat, wall
from meshkit import polys, tri
from styles import WALLS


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
