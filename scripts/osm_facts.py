"""What OpenStreetMap says about the places, washrooms, car parks and buildings we have from other sources -> data/osm_facts.json.

Usage: python3 scripts/osm_facts.py    after fetch_places.py or osm_all.py, no network (reads data/osm_all.json)

Each entry keeps its feature whole: osm (its id), tags (all of them, as given), edited (the day of its last edit, of any
tag: it does not say that the hours were checked then). Nothing of ours is replaced here; the card decides which source
wins (viewer/src/campus/facts/osmFacts.ts). Keys:
- places: data/places.json id. by "name": matched here by name and distance, a guess; else named by id in a script.
- washrooms: "<building> <room>". OSM has no room numbers: joined only where one washroom on our plans fits (washrooms()).
- lots: data/parking.json name -> the height signs at its ways in.
- buildings: campus.json id; elevators: those standing in it; washrooms: those in it that no room could be given.
"""

import json
import math
from pathlib import Path

from shapely.geometry import Point, Polygon

from build_layout import to_world
from fetch_amenities import WC_OSM, building_at
from fetch_osm import in_core
from fetch_places import Campus
from osm_places import SAME_M, SKIP, name_words, rule
from places_list import PLACES

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
# OSM features listed under another name -> the place's name in places_list.py
RENAMED = {"n12251409155": "FYidoctors (optometrist)", "n12251423812": "Campus Security",
           "n12251409180": "Info Centre / Lost & Found", "w119065140": "University Child Care Centre",
           "n12251409181": "Health and Wellness Clinic"}  # "Student Wellness Services": by name nearer to other services
ROOM_M = 4  # a washroom farther than this from its point is another one: plans sit up to 5 m off OSM
# Lots with a height sign -> the features whose sign a driver passes on the way in, found by the ways they share nodes with
HEIGHTS = {
    "Arts Parkade": ["n12156941993", "n12294896688", "n12294919002", "n420354177", "n5374362346", "n5374362351",
                     "n5739923462", "n5739923464"],  # entrances on its outline w4970205, and the bar on the driveway to it
    "CDC Parkade": ["n5766385813"],
    "MSC Parkade": ["w95030940", "n12283533863"],  # the tunnel in, and the bar on the driveway to it
}


def centre(e):
    """[lat, lon] of an element: its point, or the middle of its box, as Overpass gives it."""
    if "at" in e:
        return e["at"]
    points = [p for part in [e, *e.get("members", [])] for p in [*(part.get("line") or []), part.get("at")] if p]
    return [(min(c) + max(c)) / 2 for c in zip(*points)] if points else None


def fact(e, **more):
    return {"osm": e["osm"], "tags": e["tags"], "edited": e["edited"], **more}


def match_places(elements, places, by_id):
    """Curated places with the OSM feature each is -> ({place id: fact}, notes). by_id: OSM id -> place name.
    By name: the place within SAME_M sharing most of the words of both names, then the nearest; a place keeps its best."""
    curated = [p for p in places if p["kind"] != "study" and "osm" not in p]
    best, notes = {}, []
    for e in elements:
        at = centre(e)
        named = by_id.get(e["osm"])
        if not at or not (named or (e["osm"] not in SKIP and in_core(*at) and rule(e["tags"]) and e["tags"].get("name"))):
            continue
        x, z = to_world([at])[0]
        near = [(math.dist((x, z), (p["x"], p["z"])), p) for p in curated]
        words = name_words(e["tags"].get("name", ""))
        if named:
            fits = [(-2, d, p["id"]) for d, p in near if p["name"] == named]
        else:
            fits = [(-len(words & w) / len(words | w), d, p["id"]) for d, p in near for w in [name_words(p["name"])]
                    if d <= SAME_M and words & w]
        if not fits:
            continue
        score, d, pid = min(fits)
        if pid not in best or (score, d) < best[pid][0]:
            if pid in best:
                notes.append(f"{pid}: {best[pid][1]['osm']} gave way to {e['osm']}")
            best[pid] = ((score, d), fact(e, **({} if named else {"by": "name"})))
        else:
            notes.append(f"{pid}: {e['osm']} not used, it has {best[pid][1]['osm']}")
    return {pid: f for pid, (_, f) in sorted(best.items())}, notes


def who(tags):
    """Whom one washroom is for: "all", "men" or "women"; None when not said, or when the point stands for a pair."""
    m, f = tags.get("male") == "yes", tags.get("female") == "yes"
    return "all" if tags.get("unisex") == "yes" else None if m == f else "men" if m else "women"


def join_washrooms(points, rooms):
    """points: [(key, who, building, floor or None, x, z)]; rooms: [(building, floor, label, who or None, distance(x, z))]
    -> {key: "<building> <room>"}. A point gets a room only when, within ROOM_M and on its floor (any floor when it has
    none), one room fits that no other point is nearer to. A room some source calls all-gender goes before unnamed ones."""
    fits = {}
    for key, is_for, b, floor, x, z in points:
        if not is_for:
            continue
        near = [(dist(x, z), f"{rb} {label}", room_for) for rb, rf, label, room_for, dist in rooms
                if rb == b and label and floor in (None, rf) and room_for in (None, is_for)]
        near = [r for r in near if r[0] <= ROOM_M]
        fits[key] = {r: d for d, r, _ in [n for n in near if n[2]] or near}
    out = {}
    for key, mine in fits.items():
        free = [r for r, d in mine.items() if not any(d2[r] < d for k2, d2 in fits.items() if k2 != key and r in d2 and min(d2, key=d2.get) == r)]
        if len(free) == 1:
            out[key] = free[0]
    return {k: r for k, r in out.items() if list(out.values()).count(r) == 1}


def main():
    doc = json.loads((DATA / "osm_all.json").read_text())
    elements, campus = doc["elements"], Campus()
    by = {e["osm"]: e for e in elements}
    listed = json.loads((DATA / "places.json").read_text())["places"]
    places, notes = match_places(elements, listed, {p[5][1]: p[0] for p in PLACES if p[5] and p[5][0] == "osm"} | RENAMED)
    for pid, f in places.items():
        print(f"  {pid} <- {f['osm']} {f['tags'].get('name')} {f.get('by', 'id')}")
    places |= {p["id"]: fact(by[p["osm"]]) for p in listed if p.get("osm") in by}

    amenities = json.loads((DATA / "amenities.json").read_text())
    # not the ones given from these same points by hand (fetch_amenities.py OSM_GENDERED): they would confirm themselves
    known = {(r["b"], r["room"]): r["gender"] for r in amenities["gendered"] if r["source"] != WC_OSM} | {(r["b"], r["room"]): "all" for r in amenities["allGender"]}
    toilets, points, stands = [], [], {}
    for e in elements:
        t = e["tags"]
        if (t.get("amenity") != "toilets" and t.get("highway") != "elevator") or not centre(e):
            continue
        x, z = to_world([centre(e)])[0]
        b = building_at(x, z, campus.shapes)
        if not b:
            continue
        if t.get("amenity") == "toilets":
            toilets.append((e, b))
            points.append((e["osm"], who(t), b, campus.floor(b, t.get("level:ref")), x, z))
        else:
            stands.setdefault(b, {}).setdefault("elevators", []).append(fact(e))
    rooms = [(b, f, s["label"], known.get((b, s["label"])), Polygon(campus.world(b, f, s["polygon"])))
             for b in sorted({b for _, b in toilets}) for f, s in campus.spaces(b) if s.get("kind") == "washroom" and len(s["polygon"]) > 2]
    joined = join_washrooms(points, [(*r[:4], lambda x, z, p=r[4]: p.distance(Point(x, z))) for r in rooms])
    washrooms = {joined[e["osm"]]: fact(e) for e, _ in toilets if e["osm"] in joined}
    for e, b in toilets:
        if e["osm"] not in joined:
            stands.setdefault(b, {}).setdefault("washrooms", []).append(fact(e))
    print(f"{len(joined)} of {len(toilets)} washrooms joined to a room: {sorted(washrooms)}")

    buildings = {}
    outlines = json.loads((DATA / "osm.json").read_text())["buildings"]
    for b in sorted({*outlines, *stands}):
        kind, _, number = outlines.get(b, {}).get("osm", "").partition("/")
        e = by.get(kind[:1] + number)
        if e or b in stands:
            buildings[b] = {**(fact(e) if e else {}), **stands.get(b, {})}

    out = {"formatVersion": 1, "source": doc["source"], "fetched": doc["fetched"], "places": places,
           "washrooms": dict(sorted(washrooms.items())), "lots": {n: [fact(by[i]) for i in ids if i in by] for n, ids in HEIGHTS.items()},
           "buildings": buildings}
    (DATA / "osm_facts.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    print("\n".join(notes))
    print({k: len(v) for k, v in out.items() if isinstance(v, dict)})


if __name__ == "__main__":
    main()
