"""Place every building on one campus map in metres -> data/layout.json.

Usage: python3 scripts/build_layout.py

Pages have no georeference, but all are north-up and drawn from the same base map, so a
neighbour building drawn on page A is the same polygon as B's own footprint on B's pages.
Unknowns: per page an origin O_p (m), per building the world centre W_B of its footprint.
  own footprint on page p:   O_p + centre(fp) * mpp_p = W_B
  neighbour N on page p:     O_p + centre(nb) * mpp_p = W_N
Bboxes whose size in metres is >15% off the building's median footprint are rejected (other
polygon, roof floor zoomed to the map frame, bad scale bar). Pages without a usable footprint
get a weak anchor: floor outline centre ~ W_B. Least squares, drop observations >10 m, repeat.
"""

import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TOL = 0.15  # max relative size difference per axis
MAX_RES = 10.0  # m, drop worse observations
WEAK = 0.01  # weight of the floor-outline anchor
RASTER_MPP = 0.15  # assumed m/pt for pages without a scale bar
GAP = 150.0  # m between main campus and the buildings beside it
ROW = 1500.0  # m, row width for buildings beside the main campus


def centre(bb):
    return np.array([(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2])


def size(bb, s):
    return np.array([bb[2] - bb[0], bb[3] - bb[1]]) * s


def load():
    """Building id -> {ids, floors: [{id, mpp, page, frame, fp, outline, nbs: [(ref, bbox)]}]}."""
    campus = json.loads((DATA / "campus.json").read_text())
    out = {}
    for b in campus["buildings"]:
        floors = []
        for f in json.loads((DATA / b["file"]).read_text())["floors"]:
            bb = {p["id"]: p["bbox"] for p in f["primitives"]}

            def union(ft):
                bs = [bb[s] for s in ft["shapeIds"] if s in bb]
                return [min(x[0] for x in bs), min(x[1] for x in bs),
                        max(x[2] for x in bs), max(x[3] for x in bs)] if bs else None

            def largest(kind):
                bs = [u for ft in f["features"] if ft["kind"] == kind and (u := union(ft))]
                return max(bs, key=lambda u: (u[2] - u[0]) * (u[3] - u[1]), default=None)

            nbs = [(ft["refBuildingId"], u) for ft in f["features"]
                   if ft["kind"] == "neighbour_building" and ft.get("refBuildingId") and (u := union(ft))]
            frame = f["annotations"]["mapFrame"]
            floors.append({"id": f["id"], "mpp": f["scale"]["metersPerPoint"], "page": f["pageSize"],
                           "frame": frame["bbox"] if frame else None, "fp": largest("building_footprint"),
                           "outline": largest("floor_outline"), "nbs": nbs})
        out[b["id"]] = {"ids": b["ids"], "floors": floors}
    return out


def solve(blds, tol=TOL, max_res=MAX_RES):
    """Relative placement. Returns (centre, origin, comp, resid, nobs, ref_size, dropped)."""
    alias = {i: b for b, d in blds.items() for i in d["ids"]}
    ok = lambda sz, r: bool(np.all(np.abs(sz - r) <= tol * r))
    # reference size: median own footprint, else median of how others draw it
    ref = {b: np.median([size(f["fp"], f["mpp"]) for f in d["floors"] if f["fp"] and f["mpp"]], axis=0)
           for b, d in blds.items() if any(f["fp"] and f["mpp"] for f in d["floors"])}
    views = {}
    for b, d in blds.items():
        for f in d["floors"]:
            for r, bb in f["nbs"] if f["mpp"] else []:
                views.setdefault(alias.get(r), []).append(size(bb, f["mpp"]))
    ref.update({n: np.median(v, axis=0) for n, v in views.items() if n and n not in ref})

    pages = [(b, f) for b, d in blds.items() for f in d["floors"] if f["mpp"]]
    eqs = []  # (page index, building, pt, weight)
    for i, (b, f) in enumerate(pages):
        s = f["mpp"]
        has_fp = bool(f["fp"]) and ok(size(f["fp"], s), ref[b])
        if has_fp:
            eqs.append((i, b, centre(f["fp"]), 1.0))
        else:
            eqs.append((i, b, centre(f["outline"] or f["frame"] or [0, 0, *f["page"]]), WEAK))
        for r, bb in f["nbs"]:
            n = alias.get(r)
            if n and n != b and ok(size(bb, s), ref[n]):
                eqs.append((i, n, centre(bb), 1.0))

    dropped = []
    while True:
        bcol = {n: len(pages) + k for k, n in enumerate(sorted({e[1] for e in eqs}))}
        A = np.zeros((len(eqs), len(pages) + len(bcol)))
        rhs = np.zeros((len(eqs), 2))
        for k, (i, n, c, w) in enumerate(eqs):
            A[k, i], A[k, bcol[n]] = w, -w
            rhs[k] = -w * c * pages[i][1]["mpp"]
        X = np.linalg.lstsq(A, rhs, rcond=None)[0]
        res = np.hypot(*(A @ X - rhs).T) * np.array([e[3] == 1.0 for e in eqs])
        k = int(np.argmax(res))
        if res[k] <= max_res:
            break
        dropped.append((pages[eqs[k][0]][1]["id"], eqs[k][1], float(res[k])))
        del eqs[k]

    # components: union-find over pages and buildings
    parent = {}
    find = lambda x: x if parent.setdefault(x, x) == x else find(parent[x])
    for i, n, _, _ in eqs:
        parent[find(("p", i))] = find(n)
    for b in blds:
        find(b)
    roots = {}
    for b in blds:
        roots.setdefault(find(b), []).append(b)
    groups = sorted(roots.values(), key=lambda g: (-len(g), g[0]))
    comp = {b: k for k, g in enumerate(groups) for b in g}

    cen = {n: X[c] for n, c in bcol.items()}
    origin = {f["id"]: X[i] for i, (b, f) in enumerate(pages)}
    sq, nobs = {}, {b: 0 for b in blds}
    for k, (i, n, _, w) in enumerate(eqs):
        if w != 1.0:
            continue
        for b in {pages[i][0], n}:
            sq.setdefault(b, []).append(res[k] ** 2)
            nobs[b] += n != pages[i][0]
    resid = {b: float(np.sqrt(np.mean(v))) for b, v in sq.items() if nobs[b]}
    return cen, origin, comp, resid, nobs, ref, dropped


def layout(blds, cen, origin, comp, ref):
    """World positions: main component centred on 0, everything else in rows east of it."""
    def bsize(b):
        if b in ref:
            return ref[b]
        fl = [f for f in blds[b]["floors"] if f["mpp"] and f["outline"]]
        return max((size(f["outline"], f["mpp"]) for f in fl), key=lambda v: v[0] * v[1],
                   default=np.array(blds[b]["floors"][0]["page"]) * RASTER_MPP)

    def box(g):
        lo = np.min([cen[b] - bsize(b) / 2 for b in g], axis=0)
        hi = np.max([cen[b] + bsize(b) / 2 for b in g], axis=0)
        return lo, hi

    cen = dict(cen)
    placed = lambda b: b in cen
    groups = {}
    for b in blds:
        if placed(b):
            groups.setdefault(comp[b], []).append(b)
    main = groups.pop(0)
    lo, hi = box(main)
    shift = {b: -(lo + hi) / 2 for b in main}
    x0, y0 = (hi[0] - lo[0]) / 2 + GAP, -(hi[1] - lo[1]) / 2
    x, y, row_h = x0, y0, 0.0
    rest = [groups[k] for k in sorted(groups)] + [[b] for b in blds if not placed(b)]
    for g in rest:
        for b in g:
            cen.setdefault(b, np.zeros(2))
        glo, ghi = box(g)
        if x > x0 and x + ghi[0] - glo[0] > x0 + ROW:
            x, y, row_h = x0, y + row_h + GAP, 0.0
        for b in g:
            shift[b] = np.array([x, y]) - glo
        x += ghi[0] - glo[0] + GAP
        row_h = max(row_h, ghi[1] - glo[1])

    out = {}
    for b, d in blds.items():
        floors = {}
        for f in d["floors"]:
            if f["id"] in origin:
                floors[f["id"]] = (f["mpp"], origin[f["id"]] + shift[b])
            else:  # no scale bar: assume RASTER_MPP, page centred on the building
                floors[f["id"]] = (RASTER_MPP, cen[b] + shift[b] - np.array(f["page"]) / 2 * RASTER_MPP)
        out[b] = {"center": cen[b] + shift[b], "size": bsize(b), "floors": floors}
    return out


def main():
    r3 = lambda v: round(float(v), 3)
    blds = load()
    cen, origin, comp, resid, nobs, ref, dropped = solve(blds)
    world = layout(blds, cen, origin, comp, ref)
    for page, n, res in dropped:
        print(f"dropped {page} -> {n}: {res:.1f} m")
    print(f"{'bldg':6} {'comp':>4} {'nObs':>4} {'resid':>6}  status")
    result = {}
    for b in sorted(blds, key=lambda b: (comp[b], b)):
        status = "placed" if comp[b] == 0 else "other_component" if b in cen else "unplaced"
        w = world[b]
        result[b] = {"status": status, "component": comp[b] if b in cen else None,
                     "center": [r3(v) for v in w["center"]], "size": [r3(v) for v in w["size"]],
                     "residualM": r3(resid[b]) if b in resid else None, "nObs": nobs[b],
                     "floors": {fid: {"mpp": round(m, 6), "origin": [r3(v) for v in o]}
                                for fid, (m, o) in w["floors"].items()}}
        print(f"{b:6} {comp[b]:4} {nobs[b]:4} {resid.get(b, float('nan')):6.2f}  {status}")
    doc = {"formatVersion": 1, "note": "world metres, x east, y south; world = origin + pagePt * mpp",
           "buildings": result}
    (DATA / "layout.json").write_text(json.dumps(doc, indent=1))
    print("wrote", DATA / "layout.json")


if __name__ == "__main__":
    main()
