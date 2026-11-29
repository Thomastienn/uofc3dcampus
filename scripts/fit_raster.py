"""Fit floor plans that have no scale bar onto OpenStreetMap -> data/raster_fit.json.

Usage: python3 scripts/fit_raster.py [ID ...]   (no args = every building with such pages)
Then check data/raster_fit_check/*.png (OSM in red over the page) and rerun build_layout.py.
Floors in data/raster_fit_manual.json (same format, set by hand when OSM's footprint is too unlike
the plan to fit) override the automatic fit.

Needs data/osm.json (scripts/fetch_osm.py). Unscaled pages are raster images of two kinds:
- map page: the usual north-up campus map, flattened (CWPH, HRIC). All buildings on it are matched
  against all OSM buildings nearby: scale + shift. Still right when a basement outgrows the footprint.
- plan page: only the building, at any rotation (MT, LSIH, ...). Its outline is matched against the
  building's OSM footprint: rotation + scale + shift.
A page is only written when the match is good and unambiguous (a square tower fits 4 ways: give it
a ROT_HINT), so a bad fit leaves the floor out instead of drawing it in the wrong place.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
import pymupdf
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_layout as bl  # noqa: E402
from fetch_osm import overpass  # noqa: E402

DATA = bl.DATA
CHECK = DATA / "raster_fit_check"
INNER = (34, 63, 760, 582)  # page pt inside the map frame, below the title
CORNER = (680, 530, 760, 582)  # scale bar + north arrow on map pages
NEIGHBOUR = (196, 200, 200)  # rendered fill of other buildings on map pages
# building -> degrees clockwise; the plan fit then searches +-45 deg around it.
# MT: F01 page top joins Hunter Student Commons, which OSM puts NNW of the tower.
ROT_HINT = {"MT": 330}
MIN_SCORE = {"plan": 0.8, "map": 0.5}  # IoU for plans, normalised correlation for maps
AMBIGUOUS = 0.02  # another rotation >30 deg away scoring within this of the best


def render(pdf, page):
    """Page -> RGB, 1 px per pt, white outside INNER."""
    pm = pymupdf.open(pdf)[page - 1].get_pixmap(alpha=False)
    a = np.frombuffer(pm.samples, np.uint8).reshape(pm.h, pm.w, 3).copy()
    keep = np.zeros(a.shape[:2], bool)
    keep[INNER[1]:INNER[3], INNER[0]:INNER[2]] = True
    a[~keep] = 255
    return a


def near(a, c, tol):
    return np.all(np.abs(a.astype(int) - c) <= tol, axis=2)


def largest(mask):
    lab, n = ndimage.label(mask)
    return lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1 if n else mask


def plan_mask(a):
    """Building silhouette of a plan page: dark ink, closed, holes filled, biggest blob."""
    ink = (a.mean(axis=2) < 170).astype(np.uint8)
    ink = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    return largest(ndimage.binary_fill_holes(ink))


def map_masks(a):
    """(all buildings, this building) on a map page, by the map's fill colours."""
    g, spread = a.mean(axis=2), np.ptp(a.astype(int), axis=2)
    neutral = spread <= 6
    target = (neutral & (g >= 150) & (g < 192)) | (neutral & (g >= 238) & (g < 250)) \
        | near(a, (252, 252, 240), 4) | (spread > 40)  # outline, rooms, corridors, coloured rooms
    target[CORNER[1]:CORNER[3], CORNER[0]:CORNER[2]] = False
    k = np.ones((3, 3), np.uint8)
    target = cv2.morphologyEx(target.astype(np.uint8), cv2.MORPH_OPEN, k).astype(bool)  # thin AA edges
    return target | near(a, NEIGHBOUR, 8), target


def rot(deg):
    t = np.radians(deg)
    return np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])


def fill(polys, g0, res, shape):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.round((p - g0) / res).astype(np.int32) for p in polys], 1)
    return m


def fit_plan(mask, ring, hint):
    """Silhouette -> (score, rot deg, mpp, origin, second-best score at another rotation)."""
    ys, xs = np.nonzero(mask)
    cs = np.array([xs.mean(), ys.mean()])
    poly = ring[:-1] if np.allclose(ring[0], ring[-1]) else ring
    x, y = poly[:, 0], poly[:, 1]
    area_p = abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1))) / 2
    res = 0.25
    half = np.ptp(poly, axis=0).max() * 0.9
    cp = (poly.min(axis=0) + poly.max(axis=0)) / 2
    g0 = cp - half
    n = int(2 * half / res)
    target = fill([poly], g0, res, (n, n)).astype(bool)
    cw = target.nonzero()[1].mean() * res + g0[0], target.nonzero()[0].mean() * res + g0[1]
    m8 = mask.astype(np.uint8)

    def iou(deg, mpp, shift=(0.0, 0.0)):
        r = rot(deg) * mpp
        t = (np.array(cw) + shift - r @ cs - g0) / res
        warped = cv2.warpAffine(m8, np.hstack([r / res, t[:, None]]), (n, n), flags=cv2.INTER_NEAREST).astype(bool)
        return (warped & target).sum() / max((warped | target).sum(), 1)

    mpp0 = np.sqrt(area_p / mask.sum())
    degs = np.arange(hint - 45, hint + 45, 2) if hint is not None else np.arange(0, 360, 2)
    grid = [(iou(d, mpp0 * f), d, mpp0 * f) for d in degs for f in np.arange(0.85, 1.16, 0.05)]
    s, d, m = max(grid)
    other = max((g[0] for g in grid if abs((g[1] - d + 180) % 360 - 180) > 30), default=0.0)
    s, d, m = max((iou(dd, m * f), dd, m * f) for dd in np.arange(d - 2, d + 2.1, 0.5) for f in np.arange(0.97, 1.031, 0.01))
    s, sh = max((iou(d, m, (dx, dy)), (dx, dy)) for dx in np.arange(-3, 3.1, 0.5) for dy in np.arange(-3, 3.1, 0.5))
    origin = np.array(cw) + sh - rot(d) @ cs * m
    return s, d, m, origin, other


def context(ring):
    """World polygons of every OSM building within 700 m of this footprint."""
    lat, lon = np.mean(ring, axis=0)
    out = []
    for e in overpass(f'[out:json][timeout:60];way["building"](around:700,{lat},{lon});out geom;'):
        out.append(bl.to_world([[p["lat"], p["lon"]] for p in e["geometry"]]))
    return out


def fit_map(mask, polys, centre, mpps=np.geomspace(0.08, 0.5, 60)):
    """All-building mask -> (score, mpp, origin): best scale (from mpps) and shift against OSM buildings."""
    x0, y0, x1, y1 = INNER
    tpl = mask[y0:y1, x0:x1].astype(np.float32)

    def search(res, half, around, mpps):
        g0 = around - half
        n = int(2 * half / res)
        world = fill(polys, g0, res, (n, n)).astype(np.float32)
        best = (-1.0,)
        for mpp in mpps:
            t = cv2.resize(tpl, (int(tpl.shape[1] * mpp / res), int(tpl.shape[0] * mpp / res)), interpolation=cv2.INTER_AREA)
            if t.shape[0] >= n or t.shape[1] >= n:
                continue
            r = cv2.matchTemplate(world, t, cv2.TM_CCOEFF_NORMED)
            _, s, _, loc = cv2.minMaxLoc(r)
            best = max(best, (s, mpp, g0 + np.array(loc) * res - np.array([x0, y0]) * mpp))
        return best

    s, mpp, origin = search(1.0, 450.0, centre, mpps)
    mid = origin + np.array([(x0 + x1) / 2, (y0 + y1) / 2]) * mpp
    return search(0.25, (x1 - x0) * mpp * 0.6 + 30, mid, mpp * np.geomspace(0.96, 1.04, 13))


def overlay(a, polys, mpp, deg, origin, path):
    """Draw world polygons back onto the page, for checking by eye."""
    img = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    inv = rot(deg).T / mpp
    for i, p in enumerate(polys):
        pts = ((p - origin) @ inv.T).round().astype(np.int32)
        cv2.polylines(img, [pts], True, (0, 0, 255) if i == 0 else (255, 120, 0), 2 if i == 0 else 1)
    cv2.imwrite(str(path), img)


def main():
    osm = json.loads((DATA / "osm.json").read_text())["buildings"]
    campus = json.loads((DATA / "campus.json").read_text())["buildings"]
    manifest = {b["ids"][0]: b["file"] for b in json.loads((bl.ROOT / "floorplans" / "manifest.json").read_text())}
    want = set(sys.argv[1:])
    path = DATA / "raster_fit.json"
    out = json.loads(path.read_text())["floors"] if path.exists() else {}
    CHECK.mkdir(exist_ok=True)
    for b in campus:
        bid = b["id"]
        floors = [f for f in json.loads((DATA / b["file"]).read_text())["floors"] if f["scale"]["metersPerPoint"] is None]
        if not floors or (want and bid not in want):
            continue
        for f in floors:
            out.pop(f["id"], None)
        if bid not in osm:
            print(f"{bid}: {len(floors)} unscaled pages, but no OSM footprint (add it to fetch_osm.py)")
            continue
        ring = bl.to_world(osm[bid]["ring"])
        pages = [render(bl.ROOT / "floorplans" / manifest[bid], f["page"]) for f in floors]
        maps = {f["id"]: map_masks(a) for f, a in zip(floors, pages) if near(a, NEIGHBOUR, 8).mean() > 0.05}
        centre = (ring.min(axis=0) + ring.max(axis=0)) / 2
        if maps:
            polys = [ring] + context(osm[bid]["ring"])
            free = {fid: fit_map(m[0], polys, centre) for fid, m in maps.items()}
            ref = max(free.values(), key=lambda r: r[0])[1]  # one map zoom per building: trust the best page
        for f, a in zip(floors, pages):
            is_map = f["id"] in maps
            if is_map:
                allb, target = maps[f["id"]]
                s, mpp, origin = free[f["id"]]
                if abs(mpp / ref - 1) > 0.05:  # matched the wrong building: refit at the shared zoom
                    s, mpp, origin = fit_map(allb, polys, centre, ref * np.geomspace(0.96, 1.04, 9))
                deg, other = 0.0, 0.0
                # crop to this building: the coloured blob overlapping its OSM footprint
                foot = fill([((ring - origin) / mpp)], np.zeros(2), 1.0, a.shape[:2]).astype(bool)
                lab, _ = ndimage.label(cv2.dilate(target.astype(np.uint8), np.ones((5, 5), np.uint8)))
                ids = np.unique(lab[foot & (lab > 0)])
                body = np.isin(lab, ids)
                if (foot & (lab > 0)).sum() < 0.25 * foot.sum():  # good fits cover >0.4, wrong ones <0.1
                    body[:] = False  # rejected below
                drawn = [ring] + polys[1:]
            else:
                body = plan_mask(a)
                s, deg, mpp, origin, other = fit_plan(body, ring, ROT_HINT.get(bid))
                drawn = [ring]
            kind = "map" if is_map else "plan"
            if not body.any():  # footprint fell off the page: the fit is wrong
                print(f"{f['id']:12} {kind:4} score {s:.3f} REJECTED (building not on the page at this fit)")
                continue
            ys, xs = np.nonzero(body)
            region = [max(xs.min() - 10, 0), max(ys.min() - 10, 0), min(xs.max() + 10, a.shape[1]), min(ys.max() + 10, a.shape[0])]
            overlay(a, drawn, mpp, deg, origin, CHECK / (f["id"].replace("/", "_") + ".png"))
            ambiguous = kind == "plan" and bid not in ROT_HINT and other >= s - AMBIGUOUS
            ok = s >= MIN_SCORE[kind] and not ambiguous
            print(f"{f['id']:12} {kind:4} score {s:.3f} rot {deg:6.1f} mpp {mpp:.4f}"
                  + (f"  other rotation {other:.3f}" if kind == "plan" else "")
                  + ("" if ok else "  REJECTED" + (" (ambiguous rotation: set ROT_HINT)" if ambiguous else "")))
            if ok:
                out[f["id"]] = {"kind": kind, "score": round(float(s), 3), "mpp": round(float(mpp), 6),
                                "origin": [round(float(v), 3) for v in origin], "rot": round(float(np.radians(deg)), 5),
                                "region": [float(v) for v in region]}
    manual = DATA / "raster_fit_manual.json"
    out.update(json.loads(manual.read_text()) if manual.exists() else {})
    doc = {"note": "pages without a scale bar fitted to OSM; world = origin + R(rot) * pagePt * mpp",
           "floors": dict(sorted(out.items()))}
    path.write_text(json.dumps(doc, indent=1))
    print("wrote", len(out), "floors to", path, "- check", CHECK)


if __name__ == "__main__":
    main()
