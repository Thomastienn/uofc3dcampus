"""City of Calgary Public Trees round the main campus -> data/city_trees.json, and their species onto data/trees.json.

Usage: python3 scripts/fetch_city_trees.py   (fetch, write data/city_trees.json, re-label data/trees.json)

Source: City of Calgary "Public Trees" (Calgary Parks inventory, ArcGIS view of open data tfs4-3wwa), "Subject to The
City of Calgary Open Data Terms of Use". City-owned trees only (street edges, parks): most campus trees are not in it.
- data/city_trees.json keeps every field of every record in BOX, shrubs and stumps too.
- apply(): a city TREE names the nearest LiDAR top (scripts/fetch_trees.py) within SNAP m; a top takes its nearest
  city tree. The top's kind becomes the species' models/_trees kind (KINDS), else the record's own conifer / broadleaf
  group, and the row gains the record's WAM_ID as a 5th item: rows without one are LiDAR or survey guesses.
  A species the survey (data/tree_survey.json) named by eye is left alone.
"""

import json
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

import numpy as np

import build_layout  # lat/lon -> world metres

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
LAYER = "https://services1.arcgis.com/AVP60cs0Q9PEA8rH/arcgis/rest/services/Public_Trees/FeatureServer/0"
PAGE = "https://data.calgary.ca/d/tfs4-3wwa"
BOX = (-114.145, 51.072, -114.118, 51.085)  # west, south, east, north: the main campus and its edge roads
# m. Measured 2026-12 on 1784 city trees: 740 have a top within 3 m against 129 by chance (same points moved 21 m);
# the 3-4 m band adds 232 against 113 by chance, 4-5 m 149 against 107. Past 3 m about half the matches are wrong.
SNAP = 3.0
SOURCE_ADD = "; species from City of Calgary Public Trees (data/city_trees.json), Open Data Terms of Use"
NOTE = ("trees: [lat, lon, height m, kind] or [lat, lon, height m, kind, city WAM_ID]; kind: c conifer, b broadleaf, or a "
        "models/_trees kind. With a WAM_ID the kind is that data/city_trees.json record's species (or its group); "
        "without one it is a guess from the crown, by the LiDAR and an aerial photo, or the survey's. The last rows are the survey's own trees, as many as added says, "
        "then those between the LiDAR's tops, as many as gaps says: where they are, how high and which are conifers is a guess")
# (GENUS, SPECIES, CULTIVAR) -> models/_trees kind; None matches any value, first hit wins. Only species a model was
# built for (models/_trees/SOURCES.md), plus two genus-wide models: crabapple ("Malus hybrids") and balsam_poplar
# ("balsam / hybrid poplar"), which also takes the City's "POPLAR SPECIES" records (no species given).
KINDS = [
    (("PICEA", "PUNGENS", None), "blue_spruce"),
    (("PICEA", "GLAUCA", None), "white_spruce"),
    (("PINUS", "CONTORTA", None), "lodgepole_pine"),
    (("PINUS", "SYLVESTRIS", None), "scots_pine"),
    (("LARIX", "SIBIRICA", None), "siberian_larch"),
    (("FRAXINUS", "PENNSYLVANICA", None), "green_ash"),
    (("FRAXINUS", "PENNSYLVANCIA", None), "green_ash"),  # the City's spelling on Patmore ash
    (("POPULUS", "TREMULOIDES", None), "trembling_aspen"),
    (("POPULUS", "TREMULA", "ERECTA"), "columnar_aspen"),
    (("POPULUS", "TREMULA", None), None),  # European aspen: no model
    (("POPULUS", None, None), "balsam_poplar"),
    (("ULMUS", "AMERICANA", None), "american_elm"),
    (("PRUNUS", "VIRGINIANA", "SCHUBERT"), "schubert_chokecherry"),
    (("MALUS", None, None), "crabapple"),
    (("ACER", "GINNALA", None), "amur_maple"),
    (("TILIA", "CORDATA", None), "littleleaf_linden"),
    (("SORBUS", "AUCUPARIA", None), "mountain_ash"),
    (("QUERCUS", "MACROCARPA", None), "bur_oak"),
]
CONIFERS = {"blue_spruce", "white_spruce", "lodgepole_pine", "scots_pine", "siberian_larch", "magpie_spruce"}


def get(url, **params):
    req = urllib.request.Request(f"{url}?{urllib.parse.urlencode({**params, 'f': 'json'})}",
                                 headers={"User-Agent": "campus-floorplan-layout"})
    doc = json.load(urllib.request.urlopen(req, timeout=90))
    if "error" in doc:
        raise RuntimeError(doc["error"])
    return doc


def fetch():
    """-> (licence text the layer states, [record]): every field of every feature in BOX, plus lat and lon."""
    out = []
    while True:
        page = get(LAYER + "/query", where="1=1", geometry=",".join(map(str, BOX)), geometryType="esriGeometryEnvelope",
                   inSR=4326, spatialRel="esriSpatialRelIntersects", outFields="*", outSR=4326,
                   orderByFields="OBJECTID", resultOffset=len(out))
        out += [{"lat": round(f["geometry"]["y"], 7), "lon": round(f["geometry"]["x"], 7), **f["attributes"]}
                for f in page["features"]]
        if not page.get("exceededTransferLimit"):
            return get(LAYER)["copyrightText"], sorted(out, key=lambda r: r["WAM_ID"])


def kind(rec):
    """A city record's models/_trees kind; without a model its group, "c" evergreen or "b" deciduous; None if it says neither."""
    name = (rec.get("GENUS"), rec.get("SPECIES"), rec.get("CULTIVAR"))
    for key, k in KINDS:
        if all(want is None or want == got for want, got in zip(key, name)):
            if k:
                return k
            break
    return {"E": "c", "D": "b"}.get(rec.get("ASSET_SUBTYPE"))


def apply(trees, city):
    """Label LiDAR tops [[lat, lon, h, kind]] from city records (dicts); returns new rows, see the module docstring."""
    # a re-run starts clean: rows labelled last time go back to their group
    # shortcut: that group is the city's, not the LiDAR guess it replaced; scripts/fetch_trees.py rebuilds the guess
    trees = [[*t[:3], t[3] if t[3] in "cb" else "c" if t[3] in CONIFERS else "b"] if len(t) > 4 else list(t) for t in trees]
    city = [r for r in city if r.get("ASSET_TYPE") == "TREE" and kind(r)]
    if not trees or not city:
        return trees
    txz, cxz = build_layout.to_world([t[:2] for t in trees]), build_layout.to_world([[r["lat"], r["lon"]] for r in city])
    best = {}  # top index -> (distance, city index)
    for c, p in enumerate(cxz):
        d = np.hypot(*(txz - p).T)
        k = int(d.argmin())
        if d[k] <= SNAP and trees[k][3] in ("c", "b") and (k not in best or d[k] < best[k][0]):
            best[k] = (d[k], c)
    for k, (_, c) in best.items():
        trees[k] = [*trees[k][:3], kind(city[c]), city[c]["WAM_ID"]]
    return trees


def read():
    """data/city_trees.json -> [record dict], [] when the file is missing."""
    path = DATA / "city_trees.json"
    if not path.exists():
        return []
    doc = json.loads(path.read_text())
    return [dict(zip(doc["fields"], row)) for row in doc["trees"]]


def main():
    licence, city = fetch()
    fields = list(city[0])
    doc = {"formatVersion": 1,
           "source": f"City of Calgary, Public Trees ({LAYER}; open data {PAGE})",
           "licence": licence, "fetched": date.today().isoformat(),
           "credits": [{"what": "Tree species", "source": "City of Calgary Open Data, Public Trees (Open Data Terms of Use)",
                        "url": PAGE}],
           "note": "trees: one row per record in box (west, south, east, north), values in the order of fields; every "
                   "field the source gives, dates in ms since 1970; ASSET_TYPE is TREE, SHRUB or STUMP",
           "box": BOX, "fields": fields, "trees": [[r[f] for f in fields] for r in city]}
    (DATA / "city_trees.json").write_text(json.dumps(doc, separators=(",", ":")))
    print(f"wrote data/city_trees.json: {len(city)} records, {sum(r['ASSET_TYPE'] == 'TREE' for r in city)} trees")

    path = DATA / "trees.json"
    if path.exists():
        lidar = json.loads(path.read_text())
        lidar["trees"] = apply(lidar["trees"], city)
        lidar["note"] = NOTE
        if SOURCE_ADD not in lidar["source"]:
            lidar["source"] += SOURCE_ADD
        path.write_text(json.dumps(lidar, separators=(",", ":")))
        named = {}
        for t in lidar["trees"]:
            if len(t) > 4:
                named[t[3]] = named.get(t[3], 0) + 1
        print(f"data/trees.json: {sum(named.values())} of {len(lidar['trees'])} tops labelled from city records:",
              dict(sorted(named.items(), key=lambda kv: -kv[1])))


if __name__ == "__main__":
    main()
