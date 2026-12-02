"""Floor plans and outlines of one campus building, in its model frame.

    python3 -I models/_tools/extract_plans.py CODE [--storey 4.0] [--out DIR]

Inputs (read-only, repo root = two levels up from this file):
  data/<CODE>.json   vector floor plans (page points); may be missing or have 0 floors
  data/layout.json   buildings.<CODE>.floors[id] = {mpp, origin[, rot]};
                     world = origin + R(rot) * pagePt * mpp, metres, x east, y SOUTH
  data/osm.json      OSM footprint ring [lat, lon] per code (ODbL). One way per code;
                     KNA is a relation reduced to its longest outer ring by scripts/fetch_osm.py;
                     CHC-CHG, CC, DTC, GA, GS, MF have no OSM entry (frame then comes from the plans)

Outputs (default DIR = models/<CODE>/refpack/plans):
  <level>.png        <= 768 px: plan drawing (vectors and raster pages), blue = extracted floor
                     outline, red dashed = OSM footprint, grid in metres. osm.png if no floors.
  outlines.json      model frame (metres, +X east, +Y north, origin = vertex-mean centroid of
                     the OSM ring at ground, else of the plan outlines), centroid_latlon,
                     osm_footprint, per-floor polygons / z_estimate / IoU against OSM.

z_estimate is a guess from the floor order only: storey height --storey (default 4.0 m),
G1 (order 0) is the ground storey when present, B levels below 0, fractional orders
(mezzanine M1 = 1.5, split levels 01A = 1.25) sit part-way up their storey.
"""

import argparse
import json
import math
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.transforms as mtransforms
import numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]
LAT0, LON0, EARTH_R = 51.078, -114.13, 6371008.8  # scripts/build_layout.py world origin
KY = 110540.0                                      # m per degree latitude, as TFDL_hq


def world_to_latlon(w):
    w = np.atleast_2d(np.asarray(w, float))
    lon = LON0 + np.degrees(w[:, 0] / (EARTH_R * math.cos(math.radians(LAT0))))
    lat = LAT0 - np.degrees(w[:, 1] / EARTH_R)
    return lat, lon


def page_to_world(lay, pts):
    p = np.atleast_2d(np.asarray(pts, float)) * lay["mpp"]
    c, s = math.cos(lay.get("rot", 0.0)), math.sin(lay.get("rot", 0.0))
    return np.asarray(lay["origin"]) + np.stack([c * p[:, 0] - s * p[:, 1], s * p[:, 0] + c * p[:, 1]], 1)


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


def z_ranges(floors, storey):
    """Floor order -> (z0, z1) guess. Integer orders >= 0 are stacked without gaps."""
    ints = sorted({math.floor(f["order"]) for f in floors if f["order"] >= 0})
    z = {}
    for f in floors:
        o = f["order"]
        z0 = o * storey if o < 0 else (ints.index(math.floor(o)) + o - math.floor(o)) * storey
        z[f["id"]] = (round(z0, 2), round(z0 + storey, 2))
    return z


def outline_of(rings):
    """Closed rings -> polygon: largest first, others cut out if inside, else added."""
    polys = sorted((Polygon(r).buffer(0) for r in rings if len(r) > 3), key=lambda p: -p.area)
    if not polys:
        return None
    out = polys[0]
    for p in polys[1:]:
        out = out.difference(p) if out.contains(p) else out.union(p)
    return out


def iou(a, b):
    return round(a.intersection(b).area / a.union(b).area, 3) if a is not None and b is not None else None


def compute(code, storey=4.0):
    """outlines.json dict for one building, plus what the plan drawings need. No files written."""
    plan_path = ROOT / "data" / f"{code}.json"
    floors = json.loads(plan_path.read_text())["floors"] if plan_path.exists() else []
    lay = json.loads((ROOT / "data/layout.json").read_text())["buildings"].get(code, {})
    osm_entry = json.loads((ROOT / "data/osm.json").read_text())["buildings"].get(code)
    if not floors and not osm_entry:
        raise SystemExit(f"{code}: no floor plans and no OSM footprint")

    # World-frame outlines first; the model frame needs their centroid when OSM is missing.
    per_floor = {}
    for f in floors:
        fl = lay.get("floors", {}).get(f["id"])
        if fl is None:
            print(f"WARN {f['id']}: not in layout.json, skipped")
            continue
        prims = {p["id"]: p for p in f["primitives"]}
        feat = {}
        for ft in f["features"]:
            feat.setdefault(ft["kind"], ft)
        get = lambda kind: [page_to_world(fl, s) for sid in feat[kind]["shapeIds"]
                            for s in subpaths(prims[sid]["commands"])] if kind in feat else []
        src = "floor_outline" if "floor_outline" in feat else "building_footprint" if "building_footprint" in feat else None
        per_floor[f["id"]] = (f, fl, outline_of(get(src)) if src else None, outline_of(get("building_footprint")), src)

    if osm_entry:
        ring = osm_entry["ring"]
        pts = ring[:-1] if ring[0] == ring[-1] else ring
        lat0, lon0 = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        frame_src = f"OSM {osm_entry['osm']} vertex-mean centroid"
    else:
        polys = [v[2] for v in per_floor.values() if v[2] is not None]
        cw = (unary_union(polys).centroid.coords[0] if polys else lay["center"])
        lat0, lon0 = (float(v[0]) for v in world_to_latlon(cw))
        frame_src = "no OSM footprint: centroid of the plan outlines" if polys else "no OSM, no outline: layout centre"
    kx = 111320.0 * math.cos(math.radians(lat0))

    def to_m(w):
        lat, lon = world_to_latlon(w)
        return np.stack([(lon - lon0) * kx, (lat - lat0) * KY], axis=1)

    def poly_m(p):
        if p is None:
            return None
        geoms = list(p.geoms) if p.geom_type == "MultiPolygon" else [p]
        return unary_union([Polygon(to_m(g.exterior.coords), [to_m(h.coords) for h in g.interiors]) for g in geoms])

    osm_m = np.array([((lon - lon0) * kx, (lat - lat0) * KY) for lat, lon in osm_entry["ring"]]) if osm_entry else None
    osm_poly = Polygon(osm_m).buffer(0) if osm_entry else None
    zs = z_ranges([v[0] for v in per_floor.values()], storey)
    placed = lay.get("status") == "placed"
    result = {"building": code,
              "frame": f"metres, +X east, +Y north, origin = {frame_src}, at ground (z 0 = floor of the lowest above-ground storey)",
              "centroid_latlon": [round(lat0, 7), round(lon0, 7)],
              "osm": osm_entry and {"id": osm_entry["osm"], "name": osm_entry["name"], "licence": "ODbL, (c) OpenStreetMap contributors"},
              "layout_status": lay.get("status"),
              "storey_guess_m": storey,
              "osm_footprint": np.round(osm_m, 2).tolist() if osm_entry else None,
              "osm_area_m2": round(osm_poly.area, 1) if osm_entry else None,
              "floors": {}}
    if not placed and lay:
        print(f"WARN {code}: layout status {lay.get('status')}: plans are not geo-registered, the frame is arbitrary")

    all_m = [osm_m] if osm_entry else []
    for fid, (f, fl, outline_w, bf_w, src) in per_floor.items():
        outline, bf = poly_m(outline_w), poly_m(bf_w)
        simple = outline.simplify(0.3) if outline is not None else None
        geoms = [] if simple is None else list(simple.geoms) if simple.geom_type == "MultiPolygon" else [simple]
        geoms = [g for g in geoms if g.geom_type == "Polygon" and g.area > 1.0]
        for g in geoms:
            all_m.append(np.array(g.exterior.coords))
        r = {"id": fid, "order": f["order"], "z_estimate": zs[fid], "outline_source": src,
             "raster_only": src is None,
             "area_m2": round(outline.area, 1) if outline is not None else None,
             "polygons": [{"exterior": np.round(g.exterior.coords, 2).tolist(),
                           "holes": [np.round(h.coords, 2).tolist() for h in g.interiors]} for g in geoms],
             "outline_vs_osm_iou": iou(outline, osm_poly),
             "plan_footprint_vs_osm_iou": iou(bf, osm_poly)}
        if outline is not None and osm_poly is not None:
            r["outside_osm_m2"] = round(outline.difference(osm_poly).area, 1)
            r["osm_not_covered_m2"] = round(osm_poly.difference(outline).area, 1)
        if bf is not None and osm_poly is not None:
            r["plan_footprint_centroid_offset_m"] = np.round(np.subtract(bf.centroid.coords[0], osm_poly.centroid.coords[0]), 2).tolist()
        result["floors"][f["level"]] = r
    if result["floors"]:
        result["height_estimate_m"] = max(v["z_estimate"][1] for v in result["floors"].values())
    return result, (per_floor, to_m, osm_entry, osm_m, all_m, frame_src)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("code")
    ap.add_argument("--storey", type=float, default=4.0, help="storey height guess, m")
    ap.add_argument("--out", help="output dir (default models/<CODE>/refpack/plans)")
    a = ap.parse_args()
    code = a.code
    out_dir = Path(a.out) if a.out else ROOT / "models" / code / "refpack" / "plans"
    out_dir.mkdir(parents=True, exist_ok=True)
    result, (per_floor, to_m, osm_entry, osm_m, all_m, frame_src) = compute(code, a.storey)

    # Plot extent: everything we know about the building plus a margin.
    ext = max(20.0, max(np.abs(m).max() for m in all_m) + 12) if all_m else 60.0
    step = 10 if ext <= 80 else 20 if ext <= 160 else 50
    jobs = [(v[0], v[1], result["floors"][v[0]["level"]]) for v in per_floor.values()] or [(None, None, None)]
    for f, fl, r in jobs:
        fig, ax = plt.subplots(figsize=(7.68, 7.68), dpi=100)
        if f is not None:
            to_mp = lambda pts: to_m(page_to_world(fl, pts))
            raster = r["raster_only"]          # raster page: show only the screenshot, cropped to the fitted region
            for p in sorted(f["primitives"], key=lambda p: p["z"]):
                if raster and p["kind"] != "image":
                    continue
                if p["kind"] == "image":
                    img_path = ROOT / "data" / p["src"]
                    if not img_path.exists():
                        continue
                    im = plt.imread(img_path)
                    hpx, wpx = im.shape[:2]
                    a_, b_, c_, d_, e_, f_ = p["transform"]       # unit square -> page pt
                    page = lambda u, v: (a_ * u / wpx + c_ * v / hpx + e_, b_ * u / wpx + d_ * v / hpx + f_)
                    o, px, py = to_mp([page(0, 0), page(1, 0), page(0, 1)])
                    M = np.array([[px[0] - o[0], py[0] - o[0], o[0]], [px[1] - o[1], py[1] - o[1], o[1]], [0, 0, 1]])
                    art = ax.imshow(im, extent=(0, wpx, hpx, 0), transform=mtransforms.Affine2D(M) + ax.transData,
                                    zorder=0, interpolation="bilinear")
                    if raster and "region" in fl:
                        x0, y0, x1, y1 = fl["region"]
                        clip = plt.Polygon(to_mp([(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), transform=ax.transData)
                        art.set_clip_path(clip)
                elif p["kind"] == "path":
                    for s in subpaths(p["commands"]):
                        m = to_mp(s)
                        if np.abs(m).max() > 2 * ext:
                            continue
                        if p.get("fill") and s[0] == s[-1]:
                            ax.fill(m[:, 0], m[:, 1], color=p["fill"], lw=0)
                        if p.get("stroke"):
                            ax.plot(m[:, 0], m[:, 1], color=p["stroke"], lw=0.4)
                elif p["kind"] == "text":
                    m = to_mp([p["origin"]])[0]
                    if np.abs(m).max() < ext:
                        ax.text(m[0], m[1], p["text"], fontsize=4, color="0.3", clip_on=True)
            for g in r["polygons"]:
                ax.plot(*np.array(g["exterior"]).T, color="blue", lw=1.5)
                for h in g["holes"]:
                    ax.plot(*np.array(h).T, color="blue", lw=1, ls="--")
        if osm_entry:
            ax.plot(osm_m[:, 0], osm_m[:, 1], color="red", lw=1.2, ls="--")
        ax.set_xlim(-ext, ext); ax.set_ylim(-ext, ext); ax.set_aspect("equal")
        ticks = np.arange(-math.floor(ext / step) * step, ext + 1e-6, step)
        ax.grid(True, lw=0.3); ax.set_xticks(ticks); ax.set_yticks(ticks); ax.tick_params(labelsize=6)
        lvl = f["level"] if f else "osm"
        title = f"{code} floor {lvl}, z~{r['z_estimate']} m" if f else f"{code}: OSM footprint only"
        ax.set_title(f"{title} (model frame m, N up). blue = plan outline, red = OSM", fontsize=7)
        fig.tight_layout(); fig.savefig(out_dir / f"{lvl}.png"); plt.close(fig)

    (out_dir / "outlines.json").write_text(json.dumps(result, indent=1))
    print(f"{code}: frame {frame_src}; centroid {result['centroid_latlon']}; OSM area {result['osm_area_m2']}")
    for k, v in result["floors"].items():
        flag = "" if (v["plan_footprint_vs_osm_iou"] or v["outline_vs_osm_iou"] or 1) > 0.85 else "  <-- check placement"
        print(f"  {k:4} z {v['z_estimate']}  area {v['area_m2']}  polys {len(v['polygons'])}  src {v['outline_source']}"
              f"  IoU outline/OSM {v['outline_vs_osm_iou']}  footprint/OSM {v['plan_footprint_vs_osm_iou']}{flag}")
    print("wrote", out_dir)


if __name__ == "__main__":
    main()
