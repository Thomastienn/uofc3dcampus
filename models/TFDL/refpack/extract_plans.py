"""Render TFDL floor plans in the model frame and extract per-floor exterior outlines.

Inputs (read-only):
  data/TFDL.json           floor vector drawings (UCalgary wayfinding PDF, page points)
  data/osm.json            OSM way/539331376 footprint (ODbL), not committed
  layout.json              buildings.TFDL.floors[id] = {mpp, origin}, world m, x east, y SOUTH.
                           Pass the path, e.g. from `git -C <main> show 0cc2726:data/layout.json`.

Model frame = models/_variants/TFDL_hq/build.py: metres, +X east, +Y north, origin = vertex-mean centroid
of the OSM ring, same equirectangular constants (111320 cos lat0, 110540).

    python3 -I extract_plans.py <repo_root> <layout.json>

Writes plans/<floor>.png (<= 768 px) and plans/outlines.json next to this file.
"""

import json
import math
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

HERE = Path(__file__).resolve().parent
LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8  # scripts/build_layout.py world origin

# Estimated storey bands (m above floor-01 level). Seen in photos: 2-storey podium, recessed
# 03 band, 3 clad storeys above it, small penthouse (P1) on the roof. Heights follow
# _variants/TFDL_hq/build.py (PODIUM_H 13.0, STOREY_H 4.3); B1 depth is a guess.
Z = {"B1": (-4.5, 0.0), "01": (0.0, 6.5), "02": (6.5, 13.0), "03": (13.0, 17.3),
     "04": (17.3, 21.6), "05": (21.6, 25.9), "06": (25.9, 30.2), "P1": (30.65, 35.0)}


def model_xy(world, lat0, lon0):
    """layout world (x east, y south) -> model frame (x east, y north)."""
    w = np.asarray(world, float)
    lon = LON0 + np.degrees(w[:, 0] / (EARTH_R * math.cos(math.radians(LAT0))))
    lat = LAT0 - np.degrees(w[:, 1] / EARTH_R)
    return np.stack([(lon - lon0) * 111320.0 * math.cos(math.radians(lat0)),
                     (lat - lat0) * 110540.0], axis=1)


def subpaths(cmds):
    """Path commands (M/L/C/Z, page pt) -> list of point lists; cubic segments sampled."""
    out, cur = [], []
    for c in cmds:
        if c[0] == "M":
            if len(cur) > 1:
                out.append(cur)
            cur = [(c[1], c[2])]
        elif c[0] == "L":
            cur.append((c[1], c[2]))
        elif c[0] == "C":
            p0, p1, p2, p3 = (np.array(cur[-1]), np.array(c[1:3]), np.array(c[3:5]), np.array(c[5:7]))
            for t in np.linspace(0.125, 1, 8):
                cur.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3))
        elif c[0] == "Z" and cur:
            cur.append(cur[0])
    if len(cur) > 1:
        out.append(cur)
    return out


def main(root, layout_path):
    root = Path(root)
    plan = json.loads((root / "data/TFDL.json").read_text())
    ring = json.loads((root / "data/osm.json").read_text())["buildings"]["TFDL"]["ring"]
    floors = json.loads(Path(layout_path).read_text())["buildings"]["TFDL"]["floors"]
    pts = ring[:-1] if ring[0] == ring[-1] else ring
    lat0 = sum(p[0] for p in pts) / len(pts)
    lon0 = sum(p[1] for p in pts) / len(pts)
    kx = 111320.0 * math.cos(math.radians(lat0))
    osm = np.array([((lon - lon0) * kx, (lat - lat0) * 110540.0) for lat, lon in ring])
    osm_poly = Polygon(osm)
    (HERE / "plans").mkdir(exist_ok=True)
    result = {"frame": "metres, +X east, +Y north, origin = OSM way/539331376 vertex-mean centroid",
              "centroid_latlon": [round(lat0, 7), round(lon0, 7)],
              "osm_footprint": np.round(osm, 2).tolist(), "floors": {}}

    for f in plan["floors"]:
        lay = floors[f["id"]]
        to_m = lambda p: model_xy(np.asarray(lay["origin"]) + np.asarray(p, float) * lay["mpp"], lat0, lon0)
        prims = {p["id"]: p for p in f["primitives"]}
        feat = {ft["kind"]: ft for ft in f["features"]}

        # Floor outline: union of its closed subpaths (outer rings and holes by even-odd).
        rings = [to_m(s) for s in subpaths(prims[feat["floor_outline"]["shapeIds"][0]]["commands"])]
        polys = sorted((Polygon(r).buffer(0) for r in rings if len(r) > 3), key=lambda p: -p.area)
        outline = polys[0]
        for p in polys[1:]:
            outline = outline.difference(p) if outline.contains(p) else outline.union(p)
        simple = outline.simplify(0.3)
        # Plan's own building footprint vs OSM: residual placement error.
        bf = Polygon(to_m(subpaths(prims[feat["building_footprint"]["shapeIds"][0]]["commands"])[0])).buffer(0)
        iou = bf.intersection(osm_poly).area / bf.union(osm_poly).area
        assert iou > 0.9, f"{f['id']}: plan footprint off OSM (IoU {iou:.2f}), layout placement wrong?"
        geoms = list(simple.geoms) if simple.geom_type == "MultiPolygon" else [simple]
        result["floors"][f["level"]] = {
            "id": f["id"], "z_estimate": Z[f["level"]],
            "area_m2": round(outline.area, 1),
            "polygons": [{"exterior": np.round(g.exterior.coords, 2).tolist(),
                          "holes": [np.round(h.coords, 2).tolist() for h in g.interiors]} for g in geoms],
            "outside_osm_m2": round(outline.difference(osm_poly).area, 1),
            "osm_not_covered_m2": round(osm_poly.difference(outline).area, 1),
            "plan_footprint_vs_osm_iou": round(iou, 3),
            "plan_footprint_centroid_offset_m": np.round(np.array(bf.centroid.coords[0]) - osm_poly.centroid.coords[0], 2).tolist(),
        }

        fig, ax = plt.subplots(figsize=(7.68, 7.68), dpi=100)
        for p in sorted((p for p in f["primitives"] if p["kind"] == "path"), key=lambda p: p["z"]):
            for s in subpaths(p["commands"]):
                m = to_m(s)
                if np.abs(m).max() > 120:
                    continue
                if p.get("fill") and s[0] == s[-1]:
                    ax.fill(m[:, 0], m[:, 1], color=p["fill"], lw=0)
                if p.get("stroke"):
                    ax.plot(m[:, 0], m[:, 1], color=p["stroke"], lw=0.4)
        for t in f["primitives"]:
            if t["kind"] == "text":
                m = to_m([t["origin"]])[0]
                if np.abs(m).max() < 80:
                    ax.text(m[0], m[1], t["text"], fontsize=4, color="0.3")
        for g in geoms:
            ax.plot(*np.array(g.exterior.coords).T, color="blue", lw=1.5)
            for h in g.interiors:
                ax.plot(*np.array(h.coords).T, color="blue", lw=1, ls="--")
        ax.plot(osm[:, 0], osm[:, 1], color="red", lw=1.2, ls="--")
        ax.set_xlim(-70, 70); ax.set_ylim(-75, 75); ax.set_aspect("equal")
        ax.grid(True, lw=0.3); ax.set_xticks(range(-70, 71, 10)); ax.set_yticks(range(-70, 71, 10))
        ax.tick_params(labelsize=6)
        ax.set_title(f"TFDL floor {f['level']} (model frame, N up). blue = plan floor outline, red = OSM footprint", fontsize=7)
        fig.tight_layout(); fig.savefig(HERE / "plans" / f"{f['level']}.png"); plt.close(fig)

    # Shapes shared by floors: tower (03-06 union) and podium-only area.
    tower = unary_union([Polygon(result["floors"][k]["polygons"][0]["exterior"]) for k in ("03", "04", "05", "06")])
    result["tower_union_03_06"] = np.round(tower.minimum_rotated_rectangle.exterior.coords, 2).tolist()
    (HERE / "plans" / "outlines.json").write_text(json.dumps(result, indent=1))
    for k, v in result["floors"].items():
        print(k, v["area_m2"], len(v["polygons"]), [len(p["exterior"]) for p in v["polygons"]],
              [len(p["holes"]) for p in v["polygons"]], v["outside_osm_m2"], v["osm_not_covered_m2"],
              v["plan_footprint_vs_osm_iou"], v["plan_footprint_centroid_offset_m"])
    print("tower rect", result["tower_union_03_06"])


if __name__ == "__main__":
    main(*sys.argv[1:3])
