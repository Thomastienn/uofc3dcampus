"""City of Calgary land parcels and impervious-surface surveys on campus -> data/records/campus_parcels.json, city_impervious.json.

Usage: python3 scripts/fetch_hard_surface.py   (then fetch_landsat.py, then build_land.py)

Source: City of Calgary Open Data (data.calgary.ca), Open Data Terms of Use. Its robots.txt allows these paths, 1 s between requests.
Downloads are kept in local/city_land/; delete it to read them again.
- campus_parcels.json: the parcels of the current assessment roll that a building with a floor plan stands on, inside OSM's campus
  outline, with their shapes. The Research Park (land use S-URP) is left out: a site of its own, mostly outside the outline.
- city_impervious.json: every polygon of the surveys that touches those parcels, all its fields and its area on them, without
  its shape. totals: m2 by group (GROUPS) for each area of land_area.py. redrawn: ground that stopped or started being drawn as
  hard from one survey to the next.
"""

import json
import time
import urllib.parse
import urllib.request
from datetime import date
from itertools import pairwise

from shapely import STRtree
from shapely.geometry import Point, shape
from shapely.ops import unary_union

import land_area
import osint_web

DATA = land_area.DATA
CACHE = DATA.parent / "local" / "city_land"
HOST = "https://data.calgary.ca"
TERMS = "City of Calgary Open Data Terms of Use (https://data.calgary.ca/d/Open-Data-Terms/u45n-7awa)"
PARCELS = "4bsw-nn7w"
SURVEYS = {1995: "tyq3-sd7v", 2010: "m9hp-7qj2", 2014: "bz9r-sbk8", 2016: "iqki-fcm6", 2018: "i9mt-qafb", 2021: "rgsu-3v7u", 2023: "7yr5-d2ns"}
# Start of the survey's surface_type -> our group. The survey renames its types in 2018: a concrete pad or playground is "Pavement"
# before, a type of its own after, and the edge between path, sidewalk and curb is redrawn each time. So these are kept together.
GROUPS = {"building": "buildings", "road": "roads", "gravel": "gravel",
          **dict.fromkeys(["pave", "concrete pad", "parking pad", "driveway", "park playground"], "paving"),
          **dict.fromkeys(["pathway", "curb", "overpass", "bridge"], "paths"),
          **dict.fromkeys(["ball diamond", "outfall", "swimming pool", "hydrology"], "other")}


def group(surface_type):
    t = surface_type.lower().replace("_", " ")
    if t.startswith("roads gravel"):  # "Roads gravel or gravel areas" from 2018
        return "gravel"
    return next(g for start, g in GROUPS.items() if t.startswith(start))


def get(name, dataset, where):
    """Rows of a dataset, from the cache when it is there -> {"read": day, "rows": [...]}."""
    path = CACHE / f"{name}.json"
    if not path.exists():
        time.sleep(1.1)
        url = f"{HOST}/resource/{dataset}.json?" + urllib.parse.urlencode({"$limit": 50000, "$order": ":id", "$where": where})
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; python-urllib)"})
        rows = json.load(urllib.request.urlopen(req, timeout=180))
        if len(rows) == 50000:
            raise SystemExit(f"{name}: cut off at 50000 rows")
        path.write_text(json.dumps({"read": date.today().isoformat(), "rows": rows}))
    return json.loads(path.read_text())


def split(row):
    """A row -> (its fields, its shape in world metres)."""
    geo = next(k for k, v in row.items() if isinstance(v, dict) and "coordinates" in v)
    return {k: v for k, v in row.items() if k != geo}, land_area.metres(shape(row[geo]))


def campus_parcels(rows, centres, outline):
    """The parcels that hold a building centre lying in the outline, Research Park aside."""
    inside = [c for c in centres if outline.contains(c)]
    return [r for r in rows if r.get("land_use_designation") != "S-URP" and any(split(r)[1].contains(c) for c in inside)]


def measure(rows, areas):
    """Survey rows -> (records on campus, m2 by area and group, the hard ground on campus, the roads on it)."""
    parts = [split(r) for r in rows]
    tree = STRtree([g for _, g in parts])
    totals, records, hard, roads = {}, [], [], []
    for name, area in areas.items():
        sums = {}
        for i in sorted(tree.query(area)):
            fields, g = parts[i]
            piece = g.intersection(area)
            if not piece.area:
                continue
            k = group(fields["surface_type"])
            sums.setdefault(k, []).append(piece)
            if name == "campus":
                records.append({**fields, "m2OnCampus": round(piece.area, 1)})
                hard.append(piece)
                if k == "roads":
                    roads.append(piece)
        whole = unary_union([p for ps in sums.values() for p in ps])
        totals[name] = {"all": round(whole.area), **{k: round(unary_union(ps).area) for k, ps in sorted(sums.items())}}
    return records, totals, unary_union(hard), unary_union(roads)


def write(name, doc, rows_key):
    """One row a line: small, and a refetch gives a readable diff."""
    rows = doc.pop(rows_key)
    head = json.dumps(doc, indent=1, ensure_ascii=False)[:-2]
    lines = ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    path = DATA / "records" / name
    path.parent.mkdir(exist_ok=True)
    path.write_text(f'{head},\n "{rows_key}": [\n{lines}\n ]\n}}\n')
    print(f"wrote {name}: {len(rows)} rows")


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    outline = land_area.polygon(land_area.elements()[land_area.OUTLINE])
    w, s, e, n = outline.buffer(0.001).bounds
    ring = f"POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))"
    got = get("parcels", PARCELS, f"intersects(multipolygon,'{ring}')")
    centres = [Point(b["center"]) for b in json.loads((DATA / "layout.json").read_text())["buildings"].values() if b.get("center")]
    parcels = campus_parcels(got["rows"], centres, land_area.metres(outline))
    write("campus_parcels.json", {
        "formatVersion": 1, "source": f"{HOST}/d/{PARCELS}", "name": "City of Calgary, Current Year Property Assessments (Parcel)",
        "licence": TERMS, "read": got["read"], "note": __doc__.split("- campus_parcels.json: ")[1].split("\n- ")[0].replace("\n  ", " "),
        "parcels": sorted(parcels, key=lambda p: p["roll_number"])}, "parcels")

    areas = {k: land_area.metres(g) for k, g in land_area.areas().items()}
    rows, surveys, hard, roads = [], {}, {}, {}
    sets = osint_web.city_sets("Impervious Surface", SURVEYS)
    for year, (dataset, geo) in sets.items():
        got = get(f"impervious_{year}", dataset, f"intersects({geo},'{ring}')")
        records, totals, hard[year], roads[year] = measure(got["rows"], areas)
        surveys[year] = {"source": f"{HOST}/d/{dataset}", "read": got["read"], "polygonsOnCampus": len(records), "totals": totals}
        rows += [{"survey": year, **r} for r in sorted(records, key=lambda r: json.dumps(r, sort_keys=True))]
    lasting = roads[2010].intersection(roads[2016])
    osm = [land_area.metres(land_area.polygon(e)) for e in land_area.elements().values()
           if e.get("tags", {}).get("building", "roof") != "roof" and (len(e.get("line", [])) > 3 or "members" in e)]
    write("city_impervious.json", {
        "formatVersion": 1, "name": f"City of Calgary, Impervious Surface 1995 to {max(sets)}", "licence": TERMS,
        "note": __doc__.split("- city_impervious.json: ")[1].strip().replace("\n  ", " "),
        "areaM2": {k: round(g.area) for k, g in areas.items()}, "surveys": surveys,
        "redrawn": [{"from": a, "to": b, "stoppedM2": round(hard[a].difference(hard[b]).area), "startedM2": round(hard[b].difference(hard[a]).area)}
                    for a, b in pairwise(y for y in sets if y != 2014)],
        "roads2014": {"roadIn2010And2016M2": round(lasting.area), "notDrawnIn2014M2": round(lasting.difference(hard[2014]).area)},
        "osmBuildingsM2": round(unary_union(osm).intersection(areas["campus"]).area), "rows": rows}, "rows")


if __name__ == "__main__":
    main()
