"""Street lights on the main campus that OSM lacks -> data/lamps.json (viewer bake.ts adds them to the OSM props).

Usage: python3 scripts/fetch_lamps.py          city poles + data/lamp_survey.json -> data/lamps.json
       python3 scripts/fetch_lamps.py survey   local/lamps/marks/*.json (scripts/lamp_crops.py) -> data/lamp_survey.json

Sources:
- City of Calgary open data "Streetlight Poles" (vt3t-jpfj), Open Government Licence - City of Calgary: the public
  roads round the campus. rota_ang is the arm's angle counter-clockwise from east (checked against the nearest road).
- data/lamp_survey.json: university-owned lights inside the campus, marked by eye on Esri World Imagery (viewed only)
  at the foot of each pole's shadow; a few metres off at worst, and lights under trees or in building shadow are missed.
Lamps within DUP m of an OSM one are not drawn: OSM's tagged kind and position win. The city's stay under "in_osm".
"""

import json
import math
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from fetch_osm import on_main

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CITY = "https://data.calgary.ca/resource/vt3t-jpfj.json"
BOX = (51.0715, -114.1412, 51.0845, -114.1165)  # on_main's bounds
LIMIT = 5000  # rows asked for: over six times what BOX holds
DUP = 6.0  # m


def city_kind(ty):
    """pl_ty_resolved -> (kind, arms), or None to skip (lights fixed under a bridge)."""
    if "Underpass" in ty:
        return None
    if "Ped." in ty:
        return "lamp", 1
    return "road_lamp", 2 if ("Double" in ty or "T-Arm" in ty) else 1


def city():
    """City streetlight poles on the main campus edge roads -> [{kind, at, dir}]; a double arm is two lamps back to back."""
    where = " AND ".join([f"latitude::number > {BOX[0]}", f"latitude::number < {BOX[2]}",
                          f"longitude::number > {BOX[1]}", f"longitude::number < {BOX[3]}"])
    url = CITY + "?" + urllib.parse.urlencode({"$where": where, "$limit": LIMIT})
    rows = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "campus-viewer"}), timeout=90))
    assert 0 < len(rows) < LIMIT, f"{len(rows)} city poles: none, or cut off at the limit"
    out = []
    for r in rows:
        at = [round(float(r["latitude"]), 7), round(float(r["longitude"]), 7)]
        k = city_kind(r.get("pl_ty_resolved") or "")
        if not k or not on_main(*at):
            continue
        dir = None if r.get("rota_ang") is None else (90 - float(r["rota_ang"])) % 360
        out += [{"kind": k[0], "at": at, "dir": None if dir is None else round((dir + 180 * i) % 360, 1)} for i in range(k[1])]
    return out


def metres(a, b):
    return math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])))


def dedup(lamps, osm):
    """lamps less those within DUP m of an OSM lamp."""
    return [l for l in lamps if all(metres(l["at"], o) > DUP for o in osm)]


def toward_road(at, lines, reach=25.0):
    """Compass bearing from at to the nearest road within reach m, or None."""
    k = 111320 * math.cos(math.radians(at[0]))
    best = None
    for l in lines:
        pts = [((q[1] - at[1]) * k, (q[0] - at[0]) * 111320) for q in l["line"]]  # x east, y north, m from at
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            dx, dy = bx - ax, by - ay
            t = max(0.0, min(1.0, -(ax * dx + ay * dy) / ((dx * dx + dy * dy) or 1)))
            qx, qy = ax + t * dx, ay + t * dy
            if (d := math.hypot(qx, qy)) < reach and (best is None or d < best[0]):
                best = (d, qx, qy)
    return None if best is None else round(math.degrees(math.atan2(best[1], best[2])) % 360, 1)


def survey():
    """Pixel marks per Esri crop -> data/lamp_survey.json [{kind, at, dir: null}]; flagpoles and conf 1 are dropped."""
    from lamp_crops import OUT, px_to_latlon
    out = []
    for f in sorted((OUT / "marks").glob("*.json")):
        for name, marks in json.loads(f.read_text()).items():
            tx, ty = map(int, name[1:].split("_"))
            out += [{"kind": "road_lamp" if m["kind"] == "road" else "lamp", "at": px_to_latlon(tx, ty, m["x"], m["y"]), "dir": None}
                    for m in marks if m["kind"] != "flag" and m.get("conf", 3) >= 2]
    doc = {"source": "marked by eye on Esri World Imagery z20 (viewed only), scripts/lamp_crops.py", "note": "[lat, lon] of the pole foot",
           "lamps": out}
    (DATA / "lamp_survey.json").write_text(json.dumps(doc, indent=0))
    print("wrote", len(out), "surveyed lamps to data/lamp_survey.json")


def main():
    ground = json.loads((DATA / "osm_ground.json").read_text())
    osm = [p["at"] for p in ground["props"] if "lamp" in p["kind"]]
    roads = [l for l in ground["lines"] if l["kind"] == "road"]
    found = city()
    poles = dedup(found, osm)
    seen = osm + [p["at"] for p in poles]
    path = DATA / "lamp_survey.json"
    marked = dedup(json.loads(path.read_text())["lamps"], seen) if path.exists() else []
    for m in marked:  # a road lamp's arm reaches over the road, not the nearer sidewalk
        if m["kind"] == "road_lamp":
            m["dir"] = toward_road(m["at"], roads)
            m["kind"] = "road_lamp_black"  # the university's own are black, the city's galvanized
    doc = {"source": "City of Calgary Streetlight Poles (vt3t-jpfj), Open Government Licence - City of Calgary; "
                     "data/lamp_survey.json (Esri World Imagery, viewed only)",
           "fetched": date.today().isoformat(),
           "note": "[lat, lon]; kind = models/_props/<kind>.glb; dir = bearing the arm faces, null to face the nearest way; "
                   "in_osm = city poles OSM maps too, kept for their dir and not drawn",
           "lamps": poles + marked, "in_osm": [p for p in found if p not in poles]}
    (DATA / "lamps.json").write_text(json.dumps(doc, separators=(",", ":")))
    print("wrote", len(poles), "city +", len(marked), "surveyed lamps to data/lamps.json")


if __name__ == "__main__":
    survey() if sys.argv[1:] == ["survey"] else main()
