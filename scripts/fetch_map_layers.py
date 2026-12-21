"""Public UCalgary ArcGIS map layers (bike racks, parking, transit, benches, doors, routes...) -> data/map_layers.json.

Usage: python3 scripts/fetch_map_layers.py

Read-only: layer metadata and /query only, never an edit. x, z and path are world metres in the viewer's frame
(build_layout.to_world). Every attribute a layer gives is kept under attrs, except editor-tracking fields
(Creator, Editor, CreationDate, EditDate, CREATE_ID...): they hold staff account names.
- A feature is kept when it is inside the main campus grounds or one of our building footprints
  (fetch_places.on_campus); a line or polygon when any of its vertices is.
- terms is the layer's copyrightText plus its ArcGIS item licence text. A layer whose terms restrict reuse
  (RESTRICTED) goes to data/ref/map_layers_restricted.json instead: gitignored, reference only, never committed.
- codes: the layer's coded-value domains, field -> code -> name; attrs keep the raw codes.
- A multi-part line or polygon gives one feature per part, all with the same attrs.
- fetched is the day the layers were read.
"""

import html
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_layout import to_world  # noqa: E402  lat/lon -> world metres
from fetch_amenities import CAMPUS, building_at, footprints  # noqa: E402
from fetch_osm import overpass  # noqa: E402
from fetch_places import on_campus  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
GEOSPATIAL = "https://services5.arcgis.com/oegdSE8JU1e7fUHu/arcgis/rest/services/{}/FeatureServer/{}"
MAP_FOR_ALL = "https://services2.arcgis.com/XSv3KNGfmrd1txPN/arcgis/rest/services/{}/FeatureServer/{}"
ITEM = "https://www.arcgis.com/sharing/rest/content/items/{}"
# key -> (URL pattern, service, layer id, what it shows)
LAYERS = {
    "bikeParking": (GEOSPATIAL, "Parking_Bike", 0, "Bike and scooter racks"),
    "bikeParkingPublic": (GEOSPATIAL, "Parking_Bike_View_Public", 0, "Bike and scooter racks (public view)"),
    "parkingPoints": (GEOSPATIAL, "Parking_Points", 0, "Parking lot and parkade points"),
    "parkingLots": (GEOSPATIAL, "Parking_Lot_Public_View", 0, "Parking lot outlines"),
    "transitPoints": (GEOSPATIAL, "Transit_Points", 0, "Transit points"),
    "indigenousPoi": (GEOSPATIAL, "Indigenous_POI", 0, "Indigenous points of interest"),
    "wellnessRoutes": (GEOSPATIAL, "Routes", 0, "Walking and running routes"),
    "constructionAreas": (GEOSPATIAL, "Construction_Area", 0, "Construction areas"),
    "automaticDoors": (MAP_FOR_ALL, "entrance", 1, "Automatic doors"),
    "benches": (MAP_FOR_ALL, "bench", 0, "Benches"),
    "transitStations": (MAP_FOR_ALL, "stations", 6, "LRT, bus, bicycle and scooter stations"),
    "sidewalkWidths": (MAP_FOR_ALL, "Sidewalk_Width", 73, "Sidewalk and pathway widths"),
    "infantFeeding": (MAP_FOR_ALL, "Infant_Feeding_Space", 0, "Infant-feeding space"),
    "childCare": (MAP_FOR_ALL, "Child_Care_Centre", 0, "Child care centre"),
}
PUBLISHER = {GEOSPATIAL: "University of Calgary Geospatial Services (ArcGIS)", MAP_FOR_ALL: "UCalgary Map For All (ArcGIS)"}
TRACKING = re.compile(r"^(creat|edit|mod)\w*?(or|date|_id|_by|_user|_dt_utc)$", re.I)
RESTRICTED = re.compile(r"all rights reserved|without permission|without the written consent|purposes only", re.I)


def get_json(url, **query):
    req = urllib.request.Request(f"{url}?{urllib.parse.urlencode({**query, 'f': 'json'})}",
                                 headers={"User-Agent": "campus-floorplan-layout"})
    doc = json.load(urllib.request.urlopen(req, timeout=60))
    if "error" in doc:  # ArcGIS reports errors with HTTP 200
        raise RuntimeError(f"{url}: {doc['error']}")
    return doc


def plain(text):
    """HTML or plain metadata text -> plain text, or None when empty."""
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", text or "")).split()) or None


def clean_attrs(attrs, tracking=()):
    """Feature attributes -> the same without editor-tracking fields (the layer's editFieldsInfo names + TRACKING)."""
    return {k: v for k, v in attrs.items() if k not in tracking and not TRACKING.match(k)}


def all_pages(page):
    """page(offset) -> {"features", "exceededTransferLimit"?}; -> every feature, asking again while the server cut the page."""
    out = []
    while True:
        doc = page(len(out))
        out += doc["features"]
        if not doc.get("exceededTransferLimit") or not doc["features"]:
            return out


def parts(geometry):
    """ArcGIS geometry (outSR 4326) -> [[(lat, lon), ...]]: one list per point, path or ring; [] when it has none."""
    if not geometry:
        return []
    if "x" in geometry:
        return [[(geometry["y"], geometry["x"])]] if isinstance(geometry["x"], (int, float)) else []  # "NaN": empty point
    return [[(lat, lon) for lon, lat, *_ in part] for part in geometry.get("paths") or geometry.get("rings") or []]


def terms_of(meta, item):
    """Layer metadata + its ArcGIS item -> the reuse terms text (copyright, then licence), or None."""
    texts = dict.fromkeys(t for t in (plain(meta.get("copyrightText")), plain(item.get("licenseInfo"))) if t)
    return "\n".join(texts) or None


def codes_of(meta):
    """Layer metadata -> {field: {code: name}} of its coded-value fields (Door_Type 1 = "Automatic Door")."""
    return {f["name"]: {str(c["code"]): c["name"] for c in f["domain"]["codedValues"]}
            for f in meta["fields"] if (f.get("domain") or {}).get("type") == "codedValue"}


def feature(part, attrs, shapes):
    """One geometry part [(lat, lon)] + cleaned attributes -> a feature in world metres."""
    world = [[round(float(x), 1), round(float(z), 1)] for x, z in to_world([list(p) for p in part])]
    if len(part) > 1:
        return {"path": world, "attrs": attrs}
    (x, z), (lat, lon) = world[0], part[0]
    b = building_at(x, z, shapes)
    return {"x": x, "z": z, **({"b": b} if b else {}), "lat": lat, "lon": lon, "attrs": attrs}


def fetch_layer(url, near, shapes):
    """Layer URL -> (layer entry, item credit text, features dropped as off campus, features without geometry)."""
    meta = get_json(url)
    item = get_json(ITEM.format(meta["serviceItemId"])) if meta.get("serviceItemId") else {}
    tracking = set((meta.get("editFieldsInfo") or {}).values())
    raw = all_pages(lambda offset: get_json(f"{url}/query", where="1=1", outFields="*", outSR=4326,
                                            orderByFields=meta["objectIdField"], resultOffset=offset))
    features, dropped, empty = [], 0, 0
    for f in raw:
        geometry = parts(f.get("geometry"))
        if not geometry:
            empty += 1
        elif not any(near(lat, lon) for part in geometry for lat, lon in part):
            dropped += 1
        else:
            features += [feature(part, clean_attrs(f["attributes"], tracking), shapes) for part in geometry]
    entry = {"source": url, "description": plain(meta.get("description")) or plain(item.get("snippet")),
             "terms": terms_of(meta, item), "codes": codes_of(meta), "features": features}
    return entry, plain(item.get("accessInformation")), dropped, empty


def main():
    shapes = footprints(json.loads((DATA / "campus.json").read_text())["buildings"])
    way, = overpass(f"[out:json][timeout:60];way({CAMPUS});out geom;")
    grounds = Polygon([(p["lon"], p["lat"]) for p in way["geometry"]])
    docs = {restricted: {"formatVersion": 1, "fetched": date.today().isoformat(), "credits": [], "layers": {}} for restricted in (False, True)}
    failed = []
    for key, (root, service, layer, what) in LAYERS.items():
        url = root.format(service, layer)
        try:
            entry, credit, dropped, empty = fetch_layer(url, lambda la, lo: on_campus(la, lo, grounds, shapes), shapes)
        except Exception as e:  # go on, to name every dead layer in one run
            print(f"{key}: FAILED {e}")
            failed.append(key)
            continue
        restricted = bool(RESTRICTED.search(entry["terms"] or ""))
        doc = docs[restricted]
        doc["layers"][key] = entry
        # the item credit is the disclaimer again when it restates the terms: skip it then
        by = credit if credit and not RESTRICTED.search(credit) and len(credit) < 400 else None
        doc["credits"].append({"what": what, "source": f"{PUBLISHER[root]}. {by}" if by else PUBLISHER[root], "url": url})
        names = sorted({k for f in entry["features"] for k in f["attrs"]})
        print(f"{key}: {len(entry['features'])} kept, {dropped} off campus, {empty} no geometry, "
              f"{'RESTRICTED' if restricted else 'public'}; attrs {', '.join(names)}")
    if failed:  # both files give one day for all layers, so an old entry cannot be kept in place of a failed one
        raise SystemExit(f"nothing written, layers failed: {', '.join(failed)}. Run again; take a layer that is gone for good out of LAYERS")
    (DATA / "ref").mkdir(exist_ok=True)
    for restricted, path in ((False, DATA / "map_layers.json"), (True, DATA / "ref" / "map_layers_restricted.json")):
        path.write_text(json.dumps(docs[restricted], indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
