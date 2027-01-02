"""Trees around the main campus from LiDAR -> data/trees.json (viewer bake.ts, map/ground/osmGround.ts).

Usage: python3 scripts/fetch_trees.py           (needs rasterio and scipy)
       python3 scripts/fetch_trees.py --kinds   (no network: tests the conifer rule on the trees whose kind is known, then
                                                 guesses the others in data/trees.json again; needs data/ref/canopy.npy)
       python3 scripts/fetch_trees.py --gaps    (the survey and the trees between the tops again; needs data/ref/canopy.npy, and the
                                                 aerial's tiles in local/sat_tiles, fetched if missing)

Source: NRCan HRDEM 1 m mosaic, DSM minus bare-earth DTM (LiDAR "Calgary West", 2020), Open Government Licence -
Canada; building outlines (masked out) from OpenStreetMap, (c) OpenStreetMap contributors, ODbL.
- crowns: canopy over MIN_H m, off buildings and bridges, rough like foliage (roofs are smooth planes), MIN_AREA m2 or more
- tops: local maxima of the smoothed canopy, one per crown radius (~0.15 x height)
- not a tree: a top whose canopy drops away within 2.5 m (shoulder under NOT_TREE) is a pole or wall edge, dropped
- kind: "c" conifer when the canopy drops more than CONIFER m within 1 m of its top, as a spruce is a point and an ash a dome,
  else "b" broadleaf; data/tree_kinds.json (the City's aerial, 2026) overrides that in the campus core, and data/tree_survey.json (Street View, 2026) overrides that per tree, drops false hits and adds trees
  planted since 2020
- gaps: trees that grow into one canopy show one top between them, so where the crowns of the tops leave canopy bare there is another tree;
  in the campus core only, where the aerial shows leaves and no building stands, conifers only where data/tree_kinds.json says so. They are the last rows, as many as "gaps" says,
  after the trees of the survey, as many as "added" says
- species: scripts/fetch_city_trees.py names the tops that a City of Calgary tree record stands on (5th item: its WAM_ID)
The window is data/terrain.json's (main campus, Foothills and the Oval with their 450 m margin).
"""

import json
import os
import sys
import zlib
from datetime import date
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

import build_layout  # lat/lon <-> world metres
import build_shrubs
import fetch_city_trees
import fetch_satellite
import predict
from fetch_osm import overpass
from fetch_terrain import DTM

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CANOPY = DATA / "ref" / "canopy.npy"  # metres above ground, kept for --kinds (git-ignored, 31 MB)
DSM = DTM.replace("-dtm.tif", "-dsm.tif")
MIN_H = 2.5  # m canopy counted as a crown
TOP_H = 5.0  # m, lowest tree top kept: the survey found over half of 3-5 m tops were poles, walls or shrubs
MAX_H = 30.0  # m, taller is a crane or mast (MacKimmie was a building site in 2020); Calgary's tallest cottonwoods ~25
MIN_AREA = 6  # m2 of canopy in one blob: lamp posts and signs are 1-4
ROUGH = 0.25  # m mean residual of the DSM from its blur over a blob: roofs, shelters and bridges are below
PAD = 2  # m around building outlines: the LiDAR edge of a roof spills past the outline
CONIFER = 0.54  # m, set by --kinds, whose test it won over the rule before it (shoulder under 0.9)
NOT_TREE = 0.0  # shoulder under this is a pole, wall or roof edge, not a crown; set from tree_survey.json
SOURCE = ("NRCan HRDEM 1 m DSM - DTM (LiDAR Calgary West 2020), Open Government Licence - Canada; building mask (c) OpenStreetMap contributors, "
          "ODbL; kinds checked in Google Street View, trees felled or planted since in the City of Calgary aerial of September 2026 (data/tree_survey.json)")
SNAP = 3.0  # m, a survey point labels the nearest top within this
CROWN = {"c": 0.2, "b": 0.36}  # crown radius / height, as models/_trees has them
GAP_H = 3.0  # m, lowest canopy that is another tree where the aerial shows its leaves
BARE = 2.5  # m, radius of the smallest patch no crown covers that is another tree
BLOCK = 100  # m: trees planted together are of one kind, so --kinds tests whole blocks of ground


def read(url, x0, z0, w, h):
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_origin
    from rasterio.vrt import WarpedVRT
    world = (f"+proj=eqc +lat_ts={build_layout.LAT0} +lat_0={build_layout.LAT0} +lon_0={build_layout.LON0} "
             f"+R={build_layout.EARTH_R} +units=m +no_defs")
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    with rasterio.open(url) as src, WarpedVRT(src, crs=world, transform=from_origin(x0, -z0, 1, 1), width=w, height=h,
                                              resampling=Resampling.bilinear, src_nodata=src.nodata, nodata=np.nan) as vrt:
        return vrt.read(1, out_dtype="float32")  # row r = world z0 + r + 0.5, column c = x0 + c + 0.5


def to_latlon(x, z):
    r, lat0 = build_layout.EARTH_R, np.radians(build_layout.LAT0)
    return build_layout.LAT0 - np.degrees(z / r), build_layout.LON0 + np.degrees(x / (r * np.cos(lat0)))


def buildings(x0, z0, w, h):
    """Mask of OSM building outlines and road bridges (1 m cells)."""
    s, n = to_latlon(0, z0 + h)[0], to_latlon(0, z0)[0]
    west, east = to_latlon(x0, 0)[1], to_latlon(x0 + w, 0)[1]
    bb = f"({s:.5f},{west:.5f},{n:.5f},{east:.5f})"
    els = overpass(f"[out:json][timeout:180];(way[building]{bb};relation[building]{bb};way[highway][bridge=yes]{bb};);out geom;")
    img = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(img)
    px = lambda g: [(x - x0, z - z0) for x, z in build_layout.to_world([[p["lat"], p["lon"]] for p in g])]
    for e in els:
        if e["type"] == "relation":
            for m in e.get("members", []):
                if m.get("role") == "outer" and "geometry" in m:
                    draw.polygon(px(m["geometry"]), fill=1, outline=1)
        elif "building" in e.get("tags", {}):
            draw.polygon(px(e["geometry"]), fill=1, outline=1)
        else:
            draw.line(px(e["geometry"]), fill=1, width=10)  # shortcut: every bridge deck 10 m wide; fine at 1 m crowns
    return nd.binary_dilation(np.array(img, bool), iterations=PAD)


def ring(chm, j, i, r):
    """Mean canopy height r m around the cells (j, i)."""
    return np.mean([chm[np.clip(j + np.round(r * np.sin(a)).astype(int), 0, chm.shape[0] - 1),
                        np.clip(i + np.round(r * np.cos(a)).astype(int), 0, chm.shape[1] - 1)]
                    for a in np.linspace(0, 2 * np.pi, 16, endpoint=False)], 0)


def shoulder(chm, j, i):
    """Canopy 1.5-2.5 m from the top / top height."""
    return (ring(chm, j, i, 1.5) + ring(chm, j, i, 2.5)) / 2 / chm[j, i]


def drop(chm, j, i):
    """Metres the canopy drops within 1 m of the top."""
    return chm[j, i] - ring(chm, j, i, 1)


def tops(chm, dsm, roofs):
    """Tree tops as (row, col) arrays."""
    res = nd.uniform_filter(np.abs(dsm - nd.gaussian_filter(dsm, 1.0)), 3)
    tall = (chm > MIN_H) & ~roofs
    lab, n = nd.label(tall)
    idx = np.arange(1, n + 1)
    ok = (nd.sum(tall, lab, idx) >= MIN_AREA) & (nd.mean(res, lab, idx) > ROUGH)
    tree = np.isin(lab, idx[ok])
    s = nd.gaussian_filter(np.where(tree, chm, 0), 1.0)
    j, i = np.nonzero((s == nd.maximum_filter(s, size=5)) & tree & (s > TOP_H) & (chm < MAX_H))
    hs = chm[j, i]
    taken, keep = np.zeros(chm.shape, bool), []
    for k in np.argsort(-hs):  # tallest first; each claims its crown radius
        if taken[j[k], i[k]]:
            continue
        r = max(2, round(0.15 * hs[k]))
        taken[max(0, j[k] - r):j[k] + r + 1, max(0, i[k] - r):i[k] + r + 1] = True
        keep.append(k)
    return j[keep], i[keep]


def gaps(canopy, crowns):
    """Trees as (row, col, height) where a canopy grid (1 m cells, 0 where no leaves are) lies outside the crowns, (row, col, radius) each."""
    bare = nd.gaussian_filter(canopy, 1.0) > GAP_H
    j, i = np.ogrid[:canopy.shape[0], :canopy.shape[1]]

    def cover(row, col, r):
        box = slice(max(0, int(row - r)), int(row + r) + 2), slice(max(0, int(col - r)), int(col + r) + 2)
        bare[box] &= np.hypot(j[box[0]] - row, i[:, box[1]] - col) > r

    for c in crowns:
        cover(*c)
    out = []
    while (room := nd.distance_transform_edt(bare)).max() >= BARE:
        lab, n = nd.label(room >= BARE)
        for row, col in nd.maximum_position(room, lab, np.arange(1, n + 1)):
            if not bare[row, col]:  # a tree of this round has it
                continue
            h = float(np.percentile(canopy[max(0, row - 2):row + 3, max(0, col - 2):col + 3], 90))
            out.append((int(row), int(col), h))
            cover(row, col, max(BARE, CROWN["b"] * h))
    return out


def fill(trees):
    """The rows gaps() adds to the trees of the campus core."""
    t = json.loads((DATA / "terrain.json").read_text())
    x0, z0, w, h = build_shrubs.CORE
    j0, i0 = int(z0 - t["z0"]), int(x0 - t["x0"])
    canopy = np.load(CANOPY)[j0:j0 + h, i0:i0 + w].astype(float)
    photo = fetch_satellite.core_photo().resize((w, h), Image.BOX)
    roofs = Image.new("L", (w, h), 0)
    draw, px = ImageDraw.Draw(roofs), lambda line: [(x - x0, z - z0) for x, z in build_layout.to_world(line)]
    for e in json.loads((DATA / "osm_all.json").read_text())["elements"]:
        if "building" in e["tags"] or e["tags"].get("leisure") in ("pitch", "track"):  # no tree on a field: a dome stood there
            for part in [e, *e.get("members", [])]:
                if part.get("line") and part.get("role") != "inner":
                    draw.polygon(px(part["line"]), fill=1, outline=1)
        elif e.get("line") and "highway" in e["tags"] and e["tags"].get("bridge", "no") != "no":
            draw.line(px(e["line"]), fill=1, width=10)
    r, g, b = np.moveaxis(nd.uniform_filter(np.asarray(photo, float), (3, 3, 1)), -1, 0)
    leaves = (g > r) & (g > 1.05 * b)  # paler than a shrub may be: no lawn is this high
    canopy[~leaves | (canopy > MAX_H) | nd.binary_dilation(np.array(roofs, bool), iterations=PAD)] = 0
    dropped = json.loads((DATA / "tree_survey.json").read_text())["drop"]
    at = build_layout.to_world([r[:2] for r in trees]) - (x0 + 0.5, z0 + 0.5)
    conifer = lambda kind: kind == "c" or kind in fetch_city_trees.CONIFERS
    radius = [max(1.8, CROWN["c" if conifer(r[3]) else "b"] * r[2]) for r in trees]
    near = [(z, x, r) for (x, z), r in zip(at, radius) if -9 < x < w + 9 and -9 < z < h + 9]
    new = gaps(canopy, near)
    gone = build_layout.to_world(dropped) - (x0 + 0.5, z0 + 0.5)
    new = [n for n in new if np.hypot(*(gone - (n[1], n[0])).T).min() > max(SNAP, CROWN["b"] * n[2])]  # nor the rest of a felled crown
    lat, lon = to_latlon(x0 + 0.5 + np.array([c for _, c, _ in new]), z0 + 0.5 + np.array([r for r, _, _ in new]))
    return [[round(float(a), 6), round(float(o), 6), round(e, 1), "b"] for a, o, (_, _, e) in zip(lat, lon, new)]


def planted(tops):
    """The fields "added", "gaps" and "trees" of data/trees.json from the LiDAR's tops alone."""
    city, survey_doc = fetch_city_trees.read(), json.loads((DATA / "tree_survey.json").read_text())
    trees = fetch_city_trees.apply(survey(tops), city)
    new = fill(trees)
    return {"added": len(survey_doc["add"]), "gaps": len(new), "trees": fetch_city_trees.apply(seen(trees + new, known(trees + new, survey_doc, city)), city)}


def seen(trees, said):
    """Gives the trees that data/tree_kinds.json lists their kind (changed in place), but for the rows in said, whose kind a source states. After fill(): the crowns that leave gaps go by the rule."""
    doc, xz = json.loads((DATA / "tree_kinds.json").read_text()), build_layout.to_world([r[:2] for r in trees])
    for kind in "cb":
        for at in build_layout.to_world(doc[kind]) if doc[kind] else ():
            d = np.hypot(*(xz - at).T)
            if d.min() < 0.3 and int(d.argmin()) not in said:
                trees[d.argmin()][3] = kind
    return trees


def rule(trees):
    """The kind of each top by its shape alone."""
    t = json.loads((DATA / "terrain.json").read_text())
    i, j = np.floor(build_layout.to_world([r[:2] for r in trees]) - (t["x0"], t["z0"])).astype(int).T
    return ["c" if d > CONIFER else "b" for d in drop(np.load(CANOPY), j, i)]


def survey(trees):
    """Apply data/tree_survey.json: per-tree kinds, drops and adds. trees: [[lat, lon, h, kind]] (changed in place)."""
    path = DATA / "tree_survey.json"
    if not path.exists():
        return trees
    doc = json.loads(path.read_text())
    xz = build_layout.to_world([t[:2] for t in trees])
    def near(lat, lon):
        d = np.hypot(*(xz - build_layout.to_world([[lat, lon]])[0]).T)
        return d.argmin() if d.min() <= SNAP else None

    for lat, lon, kind in doc.get("kinds", []):
        if (k := near(lat, lon)) is not None:
            trees[k][3] = kind
    drop = {k for lat, lon in doc.get("drop", []) if (k := near(lat, lon)) is not None}
    return [t for k, t in enumerate(trees) if k not in drop] + [list(t) for t in doc.get("add", [])]


def main():
    t = json.loads((DATA / "terrain.json").read_text())
    x0, z0, w, h = t["x0"], t["z0"], t["nx"] * t["step"], t["nz"] * t["step"]
    dtm, dsm = read(DTM, x0, z0, w, h), read(DSM, x0, z0, w, h)
    chm = np.clip(np.nan_to_num(dsm - dtm), 0, None)
    CANOPY.parent.mkdir(exist_ok=True)
    np.save(CANOPY, chm)
    j, i = tops(chm, np.nan_to_num(dsm), buildings(x0, z0, w, h))
    lat, lon = to_latlon(x0 + i + 0.5, z0 + j + 0.5)
    cal = json.loads((DATA / "tree_survey.json").read_text()) if (DATA / "tree_survey.json").exists() else {}
    not_tree = cal.get("not_tree", NOT_TREE)
    trees = [[round(float(a), 6), round(float(o), 6), round(float(e), 1), "c" if d > CONIFER else "b"]
             for a, o, e, d, s in zip(lat, lon, chm[j, i], drop(chm, j, i), shoulder(chm, j, i)) if s >= not_tree]
    doc = {"source": SOURCE + fetch_city_trees.SOURCE_ADD, "fetched": date.today().isoformat(), "note": fetch_city_trees.NOTE, **planted(trees)}
    trees = doc["trees"]
    (DATA / "trees.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"wrote data/trees.json: {len(trees)} trees, {sum(t[3] == 'c' for t in trees)} conifers, "
          f"height median {np.median([t[2] for t in trees]):.1f} m")


def known(trees, doc, city):
    """{row: "c" or "b"} of the trees whose kind a source states. doc: tree_survey.json; city: fetch_city_trees.read()."""
    group = lambda kind: "c" if kind == "c" or kind in fetch_city_trees.CONIFERS else "b"
    records = {r["WAM_ID"]: r for r in city}
    out = {k: group(fetch_city_trees.kind(records[t[4]])) for k, t in enumerate(trees) if len(t) > 4}
    xz = build_layout.to_world([t[:2] for t in trees])
    for lat, lon, *_, kind in doc.get("kinds", []) + doc.get("add", []):
        d = np.hypot(*(xz - build_layout.to_world([[lat, lon]])[0]).T)
        if d.min() <= SNAP:
            out[int(d.argmin())] = group(kind)
    return out


def steepest(drops, conifer):
    """The drop past which "conifer" is right most often."""
    return max(np.unique(drops), key=lambda at: np.mean((drops > at) == conifer))


def kinds():
    """Tests the rule against the one before it, each block of ground by a limit set on the others, then guesses again."""
    read = lambda name: json.loads((DATA / name).read_text())
    doc, t, chm = read("trees.json"), read("terrain.json"), np.load(CANOPY)
    trees = doc["trees"]
    xz = build_layout.to_world([r[:2] for r in trees])
    i, j = np.floor(xz - (t["x0"], t["z0"])).astype(int).T
    drops, said = drop(chm, j, i), known(trees, read("tree_survey.json"), fetch_city_trees.read())
    rows = np.array(sorted(said))
    conifer, city = np.array([said[k] == "c" for k in rows]), np.array([len(trees[k]) > 4 for k in rows])
    blocks = np.array(["{:.0f},{:.0f}".format(*p // BLOCK) for p in xz[rows]])
    fold, new = np.array([zlib.crc32(b.encode()) % 10 for b in blocks]), np.zeros(len(rows), bool)
    for f in range(10):
        new[fold == f] = drops[rows][fold == f] > steepest(drops[rows][fold != f], conifer[fold != f])
    old = shoulder(chm, j, i)[rows] < 0.9
    print(f"limit {steepest(drops[rows], conifer):.2f} m; trees of a known kind in blocks the limit was not set on:")
    for what, m in (("all", city | True), ("on campus, by the survey", ~city), ("by city records", city)):
        gain, low, high = predict.better(old[m] != conifer[m], new[m] != conifer[m], blocks[m])
        print(f"  {what} ({m.sum()} trees, {len(set(blocks[m]))} blocks): right {np.mean(new[m] == conifer[m]):.1%}, the old rule "
              f"{np.mean(old[m] == conifer[m]):.1%}, gain {gain:+.1%} ({low:+.1%} to {high:+.1%})")
    refill()


def refill():
    """The tops of the file as the LiDAR gave them, then the survey, the trees in the gaps and the kinds again."""
    doc = json.loads((DATA / "trees.json").read_text())
    tops = doc["trees"][:len(doc["trees"]) - doc.get("gaps", 0) - doc.get("added", 0)]
    doc = {**doc, "source": SOURCE + fetch_city_trees.SOURCE_ADD, "note": fetch_city_trees.NOTE,
           **planted([[*r[:3], kind] for r, kind in zip(tops, rule(tops))])}
    (DATA / "trees.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"{len(doc['trees'])} trees, {doc['gaps']} of them in the gaps between the tops, height median "
          f"{np.median([t[2] for t in doc['trees'][-doc['gaps']:]]):.1f} m")


if __name__ == "__main__":
    kinds() if "--kinds" in sys.argv else refill() if "--gaps" in sys.argv else main()
