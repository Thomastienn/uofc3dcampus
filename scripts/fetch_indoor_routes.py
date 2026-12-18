#!/usr/bin/env python3
"""The university's Indoor Building Routes map -> data/ref/indoor_routes.json, in world metres.

Usage: python3 scripts/fetch_indoor_routes.py

The map is a vector PDF ("Stay warm. Stay inside.", Geospatial Services, IT): one line per floor along
the corridors the public walks between buildings, plus stairs, elevators and entrances with their floor.
It says it may not be reproduced: the PDF stays local in data/ref/ (gitignored), and only what is read from it is in
git, so CI builds the same graph; build_graph.py uses the file when it is there and goes without when not.

The page is fitted to the world by its own building shapes: first the building codes printed on them
onto the OSM footprints (data/osm.json), then every outline point onto the nearest footprint edge.
Everything on the page is kept; nothing here decides what a line means (scripts/nav_access.py does).
"""
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np
import pymupdf
import shapely
from shapely.geometry import LineString, Point

sys.path.insert(0, str(Path(__file__).parent))
import build_layout  # noqa: E402  lat/lon -> world metres

URL = "https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/teams/223/Indoor%20Routes%20Map%20-%20s%20-%2020251104.pdf"
REF = Path(__file__).resolve().parent.parent / "data" / "ref"
FLOORS = {(0.6, 0.9, 0.0): "B1", (0.0, 0.44, 1.0): "01", (1.0, 0.67, 0.0): "02", (1.0, 1.0, 0.0): "03", (1.0, 0.0, 0.77): "04"}  # the legend
ROUTE_W = 1.5  # pt, every route line
GREY = (0.61, 0.61, 0.61)  # building fill
STAIR, LIFT, DOOR = (1.0, 0.4, 0.12), (0.9, 0.0, 0.0), (1.0, 1.0, 1.0)  # marker fills
NEAR = 15  # m: an outline point further than this from every footprint is no building we have; tightened to a third as the fit settles


def rgb(c):
    return tuple(round(x, 2) for x in c) if c else None


def lines(d):
    """Polylines of one drawing, page points; curves are cut in 8."""
    out, cur = [], []
    for it in d["items"]:
        if it[0] == "l":
            pts = [it[1], it[2]]
        elif it[0] == "c":
            p = [np.array(q) for q in it[1:5]]
            pts = [(1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3] for t in np.linspace(0, 1, 9)]
        elif it[0] == "re":
            pts = [it[1].tl, it[1].tr, it[1].br, it[1].bl, it[1].tl]
        else:
            pts = list(it[1])  # qu
        pts = [(float(q[0]), float(q[1])) for q in pts]
        if cur and np.hypot(cur[-1][0] - pts[0][0], cur[-1][1] - pts[0][1]) < 1e-3:
            cur += pts[1:]
        else:
            cur = pts
            out.append(cur)
    return [c for c in out if len(c) > 1]


def similar(src, dst):
    """Least-squares scale, turn and shift of src points onto dst, as a 3x2 matrix for [x, y, 1] @ m."""
    src, dst = np.asarray(src, float), np.asarray(dst, float)
    x, y, one, zero = src[:, 0], src[:, 1], np.ones(len(src)), np.zeros(len(src))
    a, b, tx, ty = np.linalg.lstsq(np.r_[np.c_[x, -y, one, zero], np.c_[y, x, zero, one]], np.r_[dst[:, 0], dst[:, 1]], rcond=None)[0]
    return np.array([[a, b], [-b, a], [tx, ty]])


def fit(labels, outline, rims):
    """Page -> world: building codes onto footprint centres, then outline points onto footprint edges."""
    src, dst = np.array([p for _, p in labels]), np.array([rims[b].centroid.coords[0] for b, _ in labels])
    one = np.c_[src, np.ones(len(src))]
    m = similar(src, dst)
    for _ in range(5):  # a code printed off its building (a note, a parkade) is dropped
        miss = np.hypot(*(one @ m - dst).T)
        m = similar(src[miss <= 2 * np.median(miss)], dst[miss <= 2 * np.median(miss)])
    edges, pts = shapely.union_all([r.exterior for r in rims.values()]), np.c_[outline, np.ones(len(outline))]
    for near in np.linspace(NEAR, NEAR / 3, 30):
        at = [Point(p) for p in pts @ m]
        on = np.array([edges.interpolate(edges.project(p)).coords[0] for p in at])
        keep = np.array([edges.distance(p) for p in at]) < near
        m = similar(outline[keep], on[keep])
    off = np.array([edges.distance(Point(p)) for p in pts @ m])
    return m, float(np.median(off[off < NEAR / 3])), int((off < NEAR / 3).sum())


def main():
    REF.mkdir(exist_ok=True)
    pdf = REF / "indoor_routes.pdf"
    if not pdf.exists():
        pdf.write_bytes(urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})).read())
    page = pymupdf.open(pdf)[0]
    osm = json.loads((REF.parent / "osm.json").read_text())["buildings"]
    rims = {b: shapely.Polygon(build_layout.to_world(f["ring"])) for b, f in osm.items()}
    words = [(w[4], ((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)) for w in page.get_text("words")]
    draws = page.get_drawings()
    shapes = [ln for d in draws if rgb(d.get("fill")) == GREY for ln in lines(d)]
    outline = np.array([LineString(s).interpolate(t).coords[0] for s in shapes for t in np.arange(0, LineString(s).length, 1.0)])
    m, off, n = fit([(w, p) for w, p in words if w in rims], outline, rims)
    assert off < 3, f"page does not fit the footprints: median {off:.1f} m"

    key = next(d["rect"] for d in draws if d["type"] == "fs" and d.get("width") and abs(d["width"] - 0.2) < 0.01)  # the legend box

    def world(pts):
        return np.round(np.c_[pts, np.ones(len(pts))] @ m, 2).tolist()

    def marks(fill):
        return [d["rect"] for d in draws if rgb(d.get("fill")) == fill and d["type"] == "fs" and d["rect"].width < 10]

    def centre(r):
        return world([((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2)])[0]

    out = {
        "source": URL,
        "note": "University of Calgary, Geospatial Services: Indoor Building Routes, 2025-11-04. Not to be reproduced: local reference only. "
                "Points are world metres [x east, z south], fitted by the page's building shapes onto the OSM footprints.",
        "fit": {"matrix": m.tolist(), "medianMeters": round(off, 2), "outlinePoints": n},
        "routes": [{"floor": FLOORS[rgb(d["color"])], "dashed": d["dashes"] != "[] 0", "line": world(ln)}
                   for d in draws if d["type"] == "s" and d.get("width") == ROUTE_W and rgb(d["color"]) in FLOORS and not key.contains(d["rect"])
                   for ln in lines(d)],
        "stairs": [centre(r) for r in marks(STAIR)],
        "elevators": [centre(r) for r in marks(LIFT)],
        # an entrance is a ring with its floor printed inside
        "entrances": [{"at": centre(r), "floor": next((w for w, p in words if r.contains(pymupdf.Point(p))), None)} for r in marks(DOOR)],
        "labels": [{"text": w, "at": world([p])[0]} for w, p in words],
    }
    (REF / "indoor_routes.json").write_text(json.dumps(out, separators=(",", ":")))
    print(f"fit: median {off:.2f} m over {n} outline points; {len(out['routes'])} route lines, "
          f"{sum(LineString(r['line']).length for r in out['routes']):.0f} m; {len(out['stairs'])} stairs, "
          f"{len(out['elevators'])} elevators, {len(out['entrances'])} entrances")


if __name__ == "__main__":
    main()
