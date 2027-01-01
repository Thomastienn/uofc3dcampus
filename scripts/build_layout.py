"""Place every building on one campus map in metres -> data/layout.json.

Usage: python3 scripts/build_layout.py

Pages have no georeference. layout_solve.py places them by the neighbour buildings, stairs and elevators they share,
and by the hand-set shifts in data/layout_manual.json.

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
from layout_solve import centre, size, solve

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STAIR_KEY = re.compile(r"^\d*?(\d\d[A-Z]+)$")  # 201X, 301X, 01X -> 01X: same shaft on every floor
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
            keys = [(m[1] if (m := STAIR_KEY.match(s["label"])) else s["label"], s)
                    for s in f["spaces"] if s["kind"] in ("stair", "elevator") and s["label"] and s["shapeIds"]]  # a traced one is too rough
            n = Counter(k for k, _ in keys)
            floors.append({"id": f["id"], "mpp": f["scale"]["metersPerPoint"], "page": f["pageSize"],
                           "frame": frame["bbox"] if frame else None, "fp": largest("building_footprint"),
                           "outline": largest("floor_outline"), "nbs": nbs, "order": f["order"],
                           "stairs": {k: s["centroid"] for k, s in keys if n[k] == 1},
                           "cars": {k: Polygon(s["polygon"]).bounds for k, s in keys if n[k] == 1 and s["kind"] == "elevator"}, "shape": anchor.outline(f)})
        out[b["id"]] = {"ids": b["ids"], "floors": floors}
    return out


def floor_y(floors):
    """Floor id -> metres above the ground floor: order 0 is G1; without a G1, floor 01 is ground."""
    lost = [f["id"] for f in floors if f["order"] >= 1000 and f["id"] not in FLOOR_Y]  # parse_floorplans.py: 1000 + page
    if lost:
        raise SystemExit(f"level not understood, so no height: {lost}. Teach parse_floorplans.floor_order or add them to FLOOR_Y")
    has_g = any(f["order"] == 0 for f in floors)
    return {f["id"]: FLOOR_Y.get(f["id"], STOREY * (f["order"] - 1 if f["order"] >= 1 and not has_g else f["order"]))
            for f in floors}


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
