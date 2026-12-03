"""Place every building on one campus map in metres -> data/layout.json.

Usage: python3 scripts/build_layout.py

Pages have no georeference, but all are north-up and drawn from the same base map, so a
neighbour building drawn on page A is the same polygon as B's own footprint on B's pages.
Unknowns: per page an origin O_p (m), per building the world centre W_B of its footprint.
  own footprint on page p:   O_p + centre(fp) * mpp_p = W_B
  neighbour N on page p:     O_p + centre(nb) * mpp_p = W_N
Bboxes whose size in metres is >15% off the building's median footprint are rejected (other
polygon, roof floor zoomed to the map frame, bad scale bar). Pages without a usable footprint
get a weak anchor: floor outline centre ~ W_B, full weight for the ground floor of a building
with no footprint on any page. Least squares, drop observations >10 m, repeat.
Floors of one building are also tied by their stairs, which keep their number up the building
(201X -> 301X):  O_p + stair_p * mpp_p = O_q + stair_q * mpp_q  for the next floor q with stairs,
used only when 2+ stairs agree on the shift (a floor whose footprint is missing or wrong); the
matched stairs share one vote per floor pair, so they never outvote a footprint.
Floors neither can place get a hand-set shift to another floor in data/layout_manual.json
({floor: {to, shift: [dx, dy] m, why}}: O_floor - O_to = shift), weighted to win.

That fixes buildings relative to each other only. Each linked group is then shifted onto the
real map: data/osm.json (scripts/fetch_osm.py) has OpenStreetMap footprints, world = local metres
around LAT0/LON0. The shift starts from the median bbox-centre difference and is refined to the best
overlap of the group's ground-floor outlines with their OSM polygons (scripts/anchor.py). Pages without a scale bar (raster plans) need a fit in data/raster_fit.json
(scripts/fit_raster.py); without one they are left out rather than drawn at a guessed scale.

Each placed floor also gets y: metres above its building's ground floor (G1, else 01), STOREY per
storey unless FLOOR_Y sets it by hand.
"""

import json
import re
from collections import Counter
from pathlib import Path

import numpy as np
from shapely.geometry import Polygon

import anchor

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TOL = 0.15  # max relative size difference per axis
MAX_RES = 10.0  # m, drop worse observations
STAIR_AGREE = 3.0  # m, stairs matched between two floors must give the same shift within this
STAIR_KEY = re.compile(r"^\d*?(\d\d[A-Z]+)$")  # 201X, 301X, 01X -> 01X: same shaft on every floor
WEAK = 0.01  # weight of the floor-outline anchor
MANUAL_W = 100.0  # weight of a hand-set floor shift
RASTER_MPP = 0.15  # assumed m/pt to size a building with no scale and no OSM footprint
GAP = 150.0  # m between main campus and the buildings beside it
ROW = 1500.0  # m, row width for buildings beside the main campus
LAT0, LON0 = 51.078, -114.13  # world origin (main campus), x east, y south
MAIN_Y = (-1500.0, 1000.0)  # m, main campus band; groups outside it (Foothills, Spy Hill...) keep the bbox anchor
EARTH_R = 6371008.8  # m
STOREY = 4.0  # m between floors when FLOOR_Y has no entry
FLOOR_Y = {  # floor id -> m above its building's ground floor, where the plans' storey count is wrong
    # MacKimmie (MFH): floor 01 is 6.0 m tall with M1 inside it (photo fit, models/MFH); 4.0 m storeys above
    "MFH/FM1": 2.8, "MFH/F02": 6.0, "MFH/F03": 10.0, "MFH/F04": 14.0,
    # Administration (AB): 2.9 m parkade storeys (north doors on 02 2.8 m above the 01 doors; DSM roof fits F07)
    **{f"AB/F0{n}": round(2.9 * (n - 1), 2) for n in range(2, 8)},
}


def centre(bb):
    return np.array([(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2])


def size(bb, s):
    return np.array([bb[2] - bb[0], bb[3] - bb[1]]) * s


def to_world(ring):
    """[[lat, lon], ...] -> (n, 2) world metres (equirectangular, fine within ~30 km)."""
    a = np.radians(np.asarray(ring, float))
    return np.stack([(a[:, 1] - np.radians(LON0)) * EARTH_R * np.cos(np.radians(LAT0)),
                     -(a[:, 0] - np.radians(LAT0)) * EARTH_R], axis=1)


def osm_boxes():
    """Building id -> OSM footprint bbox in world metres."""
    p = DATA / "osm.json"
    if not p.exists():
        return {}
    boxes = {}
    for b, d in json.loads(p.read_text())["buildings"].items():
        w = to_world(d["ring"])
        boxes[b] = [*w.min(axis=0), *w.max(axis=0)]
    return boxes


def osm_shapes():
    """Building id -> OSM footprint polygon in world metres."""
    p = DATA / "osm.json"
    return {b: Polygon(to_world(d["ring"])).buffer(0)
            for b, d in json.loads(p.read_text())["buildings"].items()} if p.exists() else {}


def raster_fits():
    """Floor id -> (mpp, world origin, rot rad, region) for pages without a scale bar."""
    p = DATA / "raster_fit.json"
    if not p.exists():
        return {}
    return {fid: (f["mpp"], np.array(f["origin"]), f["rot"], f["region"])
            for fid, f in json.loads(p.read_text())["floors"].items()}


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
            keys = [(m[1] if (m := STAIR_KEY.match(s["label"])) else s["label"], s["centroid"])
                    for s in f["spaces"] if s["kind"] in ("stair", "elevator") and s["label"]]
            n = Counter(k for k, _ in keys)
            floors.append({"id": f["id"], "mpp": f["scale"]["metersPerPoint"], "page": f["pageSize"],
                           "frame": frame["bbox"] if frame else None, "fp": largest("building_footprint"),
                           "outline": largest("floor_outline"), "nbs": nbs, "order": f["order"],
                           "stairs": {k: c for k, c in keys if n[k] == 1}, "shape": anchor.outline(f)})
        out[b["id"]] = {"ids": b["ids"], "floors": floors}
    return out


def floor_y(floors):
    """Floor id -> metres above the ground floor: order 0 is G1; without a G1, floor 01 is ground."""
    has_g = any(f["order"] == 0 for f in floors)
    return {f["id"]: FLOOR_Y.get(f["id"], STOREY * (f["order"] - 1 if f["order"] >= 1 and not has_g else f["order"]))
            for f in floors}


def solve(blds, tol=TOL, max_res=MAX_RES, manual=None):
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
    # no footprint on any page: the ground floor's outline is the footprint, else stair ties drag it
    ground = {b: min((f["order"] for f in d["floors"] if f["mpp"] and f["order"] >= 0), default=None)
              for b, d in blds.items() if not any(f["fp"] for f in d["floors"])}
    eqs = []  # (page index, building, pt, weight); stair ties: (page index, other page index, shift m, weight)
    for i, (b, f) in enumerate(pages):
        s = f["mpp"]
        has_fp = bool(f["fp"]) and ok(size(f["fp"], s), ref[b])
        if has_fp:
            eqs.append((i, b, centre(f["fp"]), 1.0))
        else:
            w = 1.0 if f["outline"] and b in ground and f["order"] == ground[b] else WEAK
            eqs.append((i, b, centre(f["outline"] or f["frame"] or [0, 0, *f["page"]]), w))
        for r, bb in f["nbs"]:
            n = alias.get(r)
            if n and n != b and ok(size(bb, s), ref[n]):
                eqs.append((i, n, centre(bb), 1.0))
    eqs += stair_ties(pages)
    idx = {f["id"]: i for i, (_, f) in enumerate(pages)}
    eqs += [(idx[a], idx[m["to"]], np.array(m["shift"], float), MANUAL_W) for a, m in (manual or {}).items()]

    dropped = []
    while True:
        bcol = {n: len(pages) + k for k, n in enumerate(sorted({e[1] for e in eqs if isinstance(e[1], str)}))}
        A = np.zeros((len(eqs), len(pages) + len(bcol)))
        rhs = np.zeros((len(eqs), 2))
        for k, (i, n, c, w) in enumerate(eqs):
            A[k, i], A[k, bcol.get(n, n)] = w, -w
            rhs[k] = w * c if isinstance(n, int) else -w * c * pages[i][1]["mpp"]
        X = np.linalg.lstsq(A, rhs, rcond=None)[0]
        res = np.hypot(*(A @ X - rhs).T) * np.array([e[3] == 1.0 for e in eqs])
        k = int(np.argmax(res))
        if res[k] <= max_res:
            break
        n = eqs[k][1]
        dropped.append((pages[eqs[k][0]][1]["id"], pages[n][1]["id"] if isinstance(n, int) else n, float(res[k])))
        del eqs[k]

    # components: union-find over pages and buildings
    parent = {}
    find = lambda x: x if parent.setdefault(x, x) == x else find(parent[x])
    for i, n, _, _ in eqs:
        parent[find(("p", i))] = find(("p", n) if isinstance(n, int) else n)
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
        if w != 1.0 or isinstance(n, int):
            continue
        for b in {pages[i][0], n}:
            sq.setdefault(b, []).append(res[k] ** 2)
            nobs[b] += n != pages[i][0]
    resid = {b: float(np.sqrt(np.mean(v))) for b, v in sq.items() if nobs[b]}
    return cen, origin, comp, resid, nobs, ref, dropped


def stair_ties(pages):
    """Each floor to the next one up with stairs: one tie per matched stair, if 2+ agree on the shift."""
    by = {}
    for i, (b, f) in enumerate(pages):
        if f.get("stairs"):
            by.setdefault(b, []).append(i)
    ties = []
    for ids in by.values():
        ids.sort(key=lambda i: pages[i][1]["order"])
        for i, j in zip(ids, ids[1:]):
            fi, fj = pages[i][1], pages[j][1]
            # O_i - O_j = stair_j * mpp_j - stair_i * mpp_i
            d = {k: np.multiply(fj["stairs"][k], fj["mpp"]) - np.multiply(fi["stairs"][k], fi["mpp"])
                 for k in fi["stairs"].keys() & fj["stairs"].keys()}
            if not d:
                continue
            med = np.median(list(d.values()), axis=0)
            ok = [v for v in d.values() if np.hypot(*(v - med)) <= STAIR_AGREE / 2]  # any two kept: <= STAIR_AGREE apart
            if len(ok) >= 2:
                ties += [(i, j, v, 1.0 / len(ok)) for v in ok]  # one vote per floor pair
    return ties


def layout(blds, cen, origin, comp, ref, osm={}, fits={}, shapes={}):
    """World positions. A group with an OSM footprint moves onto it; without OSM the main group is
    centred on 0 and the rest wait in rows east of it. Unscaled pages need a raster fit.
    shapes (OSM polygons) refine a group's shift to the best overlap of its ground floors."""
    def bsize(b):
        if b in ref:
            return ref[b]
        if b in osm:
            return size(osm[b], 1.0)
        fl = [f for f in blds[b]["floors"] if f["mpp"] and f["outline"]]
        return max((size(f["outline"], f["mpp"]) for f in fl), key=lambda v: v[0] * v[1],
                   default=np.array(blds[b]["floors"][0]["page"]) * RASTER_MPP)

    shift = {}

    def box(g):
        lo = np.min([cen[b] + shift.get(b, 0) - bsize(b) / 2 for b in g], axis=0)
        hi = np.max([cen[b] + shift.get(b, 0) + bsize(b) / 2 for b in g], axis=0)
        return lo, hi

    cen = dict(cen)
    for b in blds:  # no scaled page at all: the OSM footprint is the position
        if b not in cen and b in osm:
            cen[b] = centre(osm[b])
    groups = {}
    for b in blds:
        if b in cen:
            groups.setdefault(comp[b], []).append(b)
    anchored = set()
    for g in groups.values():
        d = [centre(osm[b]) - cen[b] for b in g if b in osm]
        if d:
            s = np.median(d, axis=0)
            pairs = [(p, shapes[b]) for b in g if b in shapes and (p := anchor.ground(blds[b]["floors"], origin))]
            if pairs and MAIN_Y[0] < np.median([centre(osm[b])[1] for b in g if b in osm]) < MAIN_Y[1]:
                s = anchor.best_shift(*zip(*pairs), s)
            shift.update({b: s for b in g})
            anchored.update(g)
    main = groups.pop(0)
    if main[0] not in anchored:
        lo, hi = box(main)
        shift.update({b: -(lo + hi) / 2 for b in main})
    lo, hi = box(main)
    x0, y0 = hi[0] + GAP, lo[1]
    x, y, row_h = x0, y0, 0.0
    rest = [groups[k] for k in sorted(groups) if groups[k][0] not in anchored] + [[b] for b in blds if b not in cen]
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
                floors[f["id"]] = (f["mpp"], origin[f["id"]] + shift[b], 0.0, None)
            elif f["id"] in fits:  # already in world metres
                floors[f["id"]] = fits[f["id"]]
        status = "placed" if b in anchored or b in main else "other_component" if comp[b] in groups else "unplaced"
        out[b] = {"center": cen[b] + shift[b], "size": bsize(b), "floors": floors, "status": status}
    return out


def main():
    r3 = lambda v: round(float(v), 3)
    blds = load()
    manual = DATA / "layout_manual.json"
    cen, origin, comp, resid, nobs, ref, dropped = solve(blds, manual=json.loads(manual.read_text()) if manual.exists() else None)
    osm = osm_boxes()
    world = layout(blds, cen, origin, comp, ref, osm, raster_fits(), osm_shapes())
    for page, n, res in dropped:
        print(f"dropped {page} -> {n}: {res:.1f} m")
    print(f"{'bldg':6} {'comp':>4} {'nObs':>4} {'resid':>6} {'osm_m':>6}  status")
    result = {}
    for b in sorted(blds, key=lambda b: (comp[b], b)):
        w = world[b]
        status = w["status"]
        ys = floor_y(blds[b]["floors"])
        result[b] = {"status": status, "component": comp[b] if b in cen else None,
                     "center": [r3(v) for v in w["center"]], "size": [r3(v) for v in w["size"]],
                     "residualM": r3(resid[b]) if b in resid else None, "nObs": nobs[b],
                     "floors": {fid: {"mpp": round(m, 6), "origin": [r3(v) for v in o], "y": r3(ys[fid])}
                                | ({"rot": round(rot, 5), "region": [r3(v) for v in reg]} if reg else {})
                                for fid, (m, o, rot, reg) in w["floors"].items()}}
        off = np.hypot(*(w["center"] - centre(osm[b]))) if b in osm else float("nan")
        print(f"{b:6} {comp[b]:4} {nobs[b]:4} {resid.get(b, float('nan')):6.2f} {off:6.1f}  {status}")
        for f in blds[b]["floors"]:
            if f["id"] not in w["floors"]:
                print(f"  left out {f['id']}: no scale bar and no entry in raster_fit.json")
    doc = {"formatVersion": 1, "note": "world metres, x east, y south; world = origin + pagePt * mpp",
           "buildings": result}
    (DATA / "layout.json").write_text(json.dumps(doc, indent=1))
    print("wrote", DATA / "layout.json")


if __name__ == "__main__":
    main()
