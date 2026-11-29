"""Fetch real building footprints from OpenStreetMap -> data/osm.json.

Usage: python3 scripts/fetch_osm.py          footprints -> data/osm.json
       python3 scripts/fetch_osm.py paths    walkways and entrances around them -> data/osm_paths.json (build_graph.py)

build_layout.py anchors every building to these footprints, so buildings the floorplans do not
link to the main campus still land in their real place. Data (c) OpenStreetMap contributors, ODbL.
A new building needs a line in OSM below; the id is on openstreetmap.org (click the building).
"""

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OVERPASS = "https://overpass-api.de/api/interpreter"

# Building id -> OSM element. Not listed: CHC-CHG (one OSM way covers all of Craigie Hall).
# CC, DTC, GA, GS, MF are unnamed in OSM: matched by address or location and footprint size.
OSM = {
    "AB": "way/4970205", "CC": "way/4976775", "DTC": "way/213878577", "GA": "way/307470167",
    "GS": "way/271935037", "MF": "way/652311075", "AD": "way/4973043", "BI": "way/4973054", "CCIT": "way/270493215",
    "CDC": "way/26809277", "CSB": "way/307470161", "CSSH": "way/270496858", "CWPH": "way/487856209",
    "DC": "way/25603078", "EDC": "way/4973050", "EDT": "way/4973049", "EEEL": "way/4970219",
    "ENA": "way/270493217", "ENB": "way/270493216", "ENC": "way/1174097740", "END": "way/270493218",
    "ENE": "way/270493221", "ENF": "way/270493220", "ENG": "way/452550147", "ERR": "way/23647426",
    "ES": "way/539325873", "GR": "way/271935828", "HDL": "way/307470170", "HMRB": "way/487856207",
    "HNSC": "way/990521865", "HP": "way/271935039", "HRIC": "way/487856208", "HSC": "way/487856206",
    "ICT": "way/1174102420", "KNA": "relation/18112238", "KNB": "way/816331036", "LSIH": "way/33531167",
    "MEB": "way/23647433", "MFH": "way/4976657", "MH": "way/521659157", "MS": "way/1316801140",
    "MSC": "way/4973040", "MT": "way/4973052", "MTH": "way/990520245", "OO": "way/4976471",
    "OVC": "way/4987383", "PF": "way/4976658", "PP": "way/25619408", "QB": "way/307470165",
    "RAOIC": "way/171846800", "RAOL": "way/171846799", "RC": "way/4976661", "RT": "way/25619429",
    "SA": "way/4973045", "SB": "way/539325875", "SH": "way/4973048", "SS": "way/4973042",
    "ST": "way/4976776", "TFDL": "way/539331376", "TI": "way/539325876", "TRB": "way/119876217",
    "URC": "way/23647430", "VSRS": "way/307470166",
}


def overpass(query):
    """Run an Overpass QL query, return its elements. The public server often 502s: retry."""
    req = urllib.request.Request(OVERPASS, urllib.parse.urlencode({"data": query}).encode(),
                                 headers={"User-Agent": "campus-floorplan-layout"})
    for wait in (5, 20, 60, None):
        try:
            return json.load(urllib.request.urlopen(req, timeout=90))["elements"]
        except urllib.error.HTTPError as e:
            if wait is None or e.code not in (429, 502, 503, 504):
                raise
            time.sleep(wait)


def main():
    ids = {kind: [v.split("/")[1] for v in OSM.values() if v.startswith(kind + "/")] for kind in ("way", "relation")}
    elements = overpass(f"[out:json][timeout:60];(way(id:{','.join(ids['way'])});"
                        f"relation(id:{','.join(ids['relation'])}););out geom;")
    rings = {}
    for e in elements:
        if e["type"] == "way":
            rings[f"way/{e['id']}"] = [[p["lat"], p["lon"]] for p in e["geometry"]]
        else:  # outer ring = the longest outer member (good enough for a bbox and a shape fit)
            outer = [m["geometry"] for m in e["members"] if m.get("role") == "outer" and "geometry" in m]
            rings[f"relation/{e['id']}"] = [[p["lat"], p["lon"]] for p in max(outer, key=len)]
    missing = [b for b, ref in OSM.items() if ref not in rings]
    if missing:
        raise SystemExit(f"not returned by Overpass: {missing}")
    names = {f"{e['type']}/{e['id']}": e["tags"].get("name") for e in elements}
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "note": "ring: [lat, lon]",
           "buildings": {b: {"osm": ref, "name": names[ref], "ring": rings[ref]} for b, ref in sorted(OSM.items())}}
    (ROOT / "data" / "osm.json").write_text(json.dumps(doc, indent=1))
    print("wrote", len(OSM), "footprints to data/osm.json")


# walkable OSM ways; highway=corridor is indoor, the floorplans cover that
WALKWAYS = '["highway"]["highway"!~"^(motorway|motorway_link|trunk|trunk_link|construction|proposed|corridor|raceway|bus_guideway)$"]["foot"!="no"]["access"!~"^(no|private)$"]'
PATH_RADIUS = 700  # m around each building: wide enough to join main campus, Foothills and the west sites


def paths():
    """OSM walkways within PATH_RADIUS of a footprint (node ids are shared at junctions), and the way-in entrances."""
    rings = [d["ring"] for d in json.loads((ROOT / "data" / "osm.json").read_text())["buildings"].values()]
    at = [f"(around:{PATH_RADIUS},{sum(p[0] for p in r) / len(r):.6f},{sum(p[1] for p in r) / len(r):.6f});" for r in rings]
    near = "".join(f"way{WALKWAYS}{a}" + f'node["entrance"]["entrance"!~"^(emergency|exit|service)$"]{a}' for a in at)
    elements = overpass(f"[out:json][timeout:120];({near});out geom;")
    ways = [{"id": e["id"], "highway": e["tags"]["highway"], "nodes": e["nodes"], "ring": [[p["lat"], p["lon"]] for p in e["geometry"]]}
            for e in elements if e["type"] == "way"]
    doors = [[e["lat"], e["lon"]] for e in elements if e["type"] == "node"]
    doc = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "note": "ring, entrances: [lat, lon]",
           "ways": ways, "entrances": doors}
    (ROOT / "data" / "osm_paths.json").write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", len(ways), "ways and", len(doors), "entrances to data/osm_paths.json")


if __name__ == "__main__":
    paths() if sys.argv[1:] == ["paths"] else main()
