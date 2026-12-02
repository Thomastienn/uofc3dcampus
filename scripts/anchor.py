"""Shift a placed group of buildings onto its OSM footprints by best overlap (scripts/build_layout.py).

Bbox centres are fragile: one canopy or bridge stub drawn in the plan but not in OSM (or the other
way round) moves the centre and with it the whole building. Instead the group's translation is the
one that maximises the total area its ground-floor outlines share with their OSM polygons: a
coarse grid around the bbox-centre estimate, then Nelder-Mead. Deterministic. An outline that fits
inside its OSM polygon overlaps fully over a range of shifts; a tiny pull towards the estimate
picks the one nearest it instead of an arbitrary edge of that range.
"""

import numpy as np
import shapely
from scipy.optimize import minimize
from shapely.affinity import affine_transform
from shapely.geometry import Polygon

SEARCH = 15.0  # m, coarse grid half-width around the bbox-centre estimate
STEP = 1.0  # m, coarse grid step
XTOL = 0.01  # m, final precision
PULL = 1e-3  # m^2 per m^2 of distance from the estimate: breaks ties only


def subpaths(cmds):
    """Path commands (M/L/C/Z, page pt) -> point lists; cubics sampled (as models/_tools/extract_plans.py)."""
    out, cur = [], []
    for c in cmds:
        if c[0] == "M":
            if len(cur) > 1:
                out.append(cur)
            cur = [(c[1], c[2])]
        elif c[0] == "L":
            cur.append((c[1], c[2]))
        elif c[0] == "C":
            p0, p1, p2, p3 = np.array(cur[-1]), np.array(c[1:3]), np.array(c[3:5]), np.array(c[5:7])
            for t in np.linspace(0.125, 1, 8):
                cur.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3))
        elif c[0] == "Z" and cur:
            cur.append(cur[0])
    if len(cur) > 1:
        out.append(cur)
    return out


def outline(f):
    """Page-pt polygon of the floor's first floor_outline (else building_footprint) feature, the
    same shape models/_tools/extract_plans.py builds models from; None if it has neither."""
    prims = {p["id"]: p for p in f["primitives"]}
    for kind in ("floor_outline", "building_footprint"):
        ft = next((ft for ft in f["features"] if ft["kind"] == kind), None)
        if ft is None:
            continue
        rings = [r for s in ft["shapeIds"] if s in prims for r in subpaths(prims[s].get("commands", []))]
        polys = sorted((Polygon(r).buffer(0) for r in rings if len(r) > 3), key=lambda p: -p.area)
        if not polys:
            return None
        out = polys[0]
        for p in polys[1:]:  # largest first, others cut out if inside, else added
            out = out.difference(p) if out.contains(p) else out.union(p)
        return out
    return None


def ground(floors, origin):
    """World polygon of the lowest placed floor with order >= 0 that has an outline, or None."""
    fl = [f for f in floors if f["id"] in origin and f.get("shape") is not None and f["order"] >= 0]
    if not fl:
        return None
    f = min(fl, key=lambda f: f["order"])
    return affine_transform(f["shape"], [f["mpp"], 0, 0, f["mpp"], *origin[f["id"]]])


def best_shift(placed, osm, start):
    """Translation (m) maximising the total intersection area of placed[i] + t with osm[i]."""
    a, b = np.array(placed, dtype=object), np.array(osm, dtype=object)
    score = lambda t: float(shapely.area(shapely.intersection(shapely.transform(a, lambda c: c + t), b)).sum()
                            - PULL * np.sum(np.subtract(t, start) ** 2))
    k = np.arange(-SEARCH, SEARCH + STEP / 2, STEP)
    grid = [np.add(start, (dx, dy)) for dx in k for dy in k]
    t0 = max(grid, key=score)
    simplex = [t0, t0 + (STEP, 0), t0 + (0, STEP)]
    r = minimize(lambda t: -score(t), t0, method="Nelder-Mead",
                 options={"initial_simplex": simplex, "xatol": XTOL, "fatol": 1e-6})
    return r.x if -r.fun >= score(t0) else t0
