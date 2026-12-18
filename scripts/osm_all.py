"""Everything OpenStreetMap has on and around the main campus, unfiltered -> data/osm_all.json.

Usage: python3 scripts/osm_all.py              fetch and write
       python3 scripts/osm_all.py <raw.json>   write from a saved Overpass answer (its "elements" list), no network

The other OSM files (osm.json, osm_paths.json, osm_ground.json, osm_pois.json) each keep what one feature needs. This one
keeps every tagged element with all its tags, its whole shape, and the day and version it was last edited, so a new use
starts here and not with a new download. Left out: who edited it (user, uid, changeset), which is about people, not campus.
"""

import json
import sys
from datetime import date
from pathlib import Path

from fetch_osm import overpass

ROOT = Path(__file__).resolve().parent.parent
FILE = ROOT / "data" / "osm_all.json"
BOX = (51.0655, -114.1535, 51.0865, -114.1120)  # south, west, north, east: the whole grounds, their edge roads and both stations
PEOPLE = {"user", "uid", "changeset"}
NOTE = ("at: [lat, lon] of a node; line: [[lat, lon]...] of a way, nodes: its node ids (shared where ways join); members: of a "
        "relation, each {osm, role, at | line}; tags: all of them, as given; edited: day of the last edit; v: version")


def shape(e):
    """Position of an Overpass element or relation member."""
    if "lat" in e:
        return {"at": [e["lat"], e["lon"]]}
    # a vertex is null where Overpass clips a way to the box
    return {"line": [p and [p["lat"], p["lon"]] for p in e["geometry"]]} if "geometry" in e else {}


def row(e):
    """Overpass element (out meta geom) -> its row: nothing dropped but PEOPLE and bounds, which the shape gives."""
    known = {"type", "id", "lat", "lon", "geometry", "bounds", "nodes", "members", "tags", "timestamp", "version"}
    if new := set(e) - known - PEOPLE:
        raise ValueError(f"{e['type']}/{e['id']}: fields osm_all.py does not know: {sorted(new)}")
    members = [{"osm": f"{m['type'][0]}{m['ref']}", "role": m["role"], **shape(m)} for m in e.get("members", [])]
    return {"osm": f"{e['type'][0]}{e['id']}", **shape(e), **({"nodes": e["nodes"]} if "nodes" in e else {}),
            **({"members": members} if members else {}), "tags": e["tags"], "edited": e["timestamp"][:10], "v": e["version"]}


def fetch():
    box = ",".join(map(str, BOX))
    return overpass(f'[out:json][timeout:180][maxsize:536870912];nwr({box})[~"."~"."];out meta geom;')


def write(elements, day):
    rows = sorted(map(row, elements), key=lambda r: r["osm"])
    if not rows:
        raise SystemExit("Overpass returned nothing: data/osm_all.json left as it was")
    head = {"source": "OpenStreetMap, (c) OpenStreetMap contributors, ODbL", "fetched": day, "box": BOX, "note": NOTE}
    body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    FILE.write_text(json.dumps(head, ensure_ascii=False)[:-1] + ', "elements": [\n' + body + "\n]}\n")
    print("wrote", len(rows), "elements with", sum(len(r["tags"]) for r in rows), "tags to data/osm_all.json")


if __name__ == "__main__":
    if sys.argv[1:]:
        saved = Path(sys.argv[1])
        write(json.loads(saved.read_text()), date.fromtimestamp(saved.stat().st_mtime).isoformat())
    else:
        write(fetch(), date.today().isoformat())
