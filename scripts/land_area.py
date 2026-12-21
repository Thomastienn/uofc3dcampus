"""The ground that data/findings/land.json counts as campus, and the other areas it is tested against. Imported by the land scripts.

Reads data/records/campus_parcels.json (scripts/fetch_hard_surface.py) and data/osm_all.json. Longitude first everywhere.
"""

import json
from pathlib import Path

import shapely
from shapely.geometry import LineString, Polygon, box, shape
from shapely.ops import polygonize, unary_union

import build_layout  # lat/lon -> world metres

DATA = Path(__file__).resolve().parent.parent / "data"
OUTLINE = "w4814074"  # OSM's University of Calgary; it also holds University District and the children's hospital
DISTRICT = "r18465561"  # the City's community district "University of Calgary", as OSM draws it
LINE = -114.14086  # the longitude the first pass split the outline at, chosen by eye
STEP = 200 / 70000  # 200 m in degrees of longitude here
NOSE_HILL = box(-114.125, 51.105, -114.100, 51.116)  # drawn by hand inside the park: open grassland, never built on


def elements():
    return {e["osm"]: e for e in json.loads((DATA / "osm_all.json").read_text())["elements"]}


def polygon(e):
    """An OSM way or multipolygon relation as a shape, holes left filled."""
    if "line" in e:
        return Polygon([(lon, lat) for lat, lon in e["line"]]).buffer(0)
    lines = [LineString([(lon, lat) for lat, lon in m["line"]]) for m in e["members"]
             if m["role"] != "inner" and len(m.get("line", [])) > 1]
    return unary_union(list(polygonize(unary_union(lines))))


def metres(g):
    """A lon/lat shape in world metres, for areas."""
    return shapely.transform(g, lambda p: build_layout.to_world(p[:, ::-1])).buffer(0)


def areas():
    """Name -> lon/lat shape. "campus" is what the findings use; the others show how much the choice matters."""
    # the roll repeats a parcel's shape for each part of it assessed on its own, such as a residence
    parcels = [(p["address"], shape(p["multipolygon"]).buffer(0))
               for p in json.loads((DATA / "records" / "campus_parcels.json").read_text())["parcels"]]
    osm = elements()
    outline = polygon(osm[OUTLINE])
    east = lambda lon: outline.intersection(box(lon, 51, -114, 52))  # noqa: E731
    return {"campus": unary_union([g for _, g in parcels]),
            "without 3820 24 AV NW": unary_union([g for a, g in parcels if a != "3820 24 AV NW"]),
            "city district": outline.intersection(polygon(osm[DISTRICT])),
            "line by eye": east(LINE), "line 200 m west": east(LINE - STEP), "line 200 m east": east(LINE + STEP)}
