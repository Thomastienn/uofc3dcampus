"""How often the small matching guesses are right, on the cases where another source states the answer. Prints only.

Usage: python3 scripts/score_guesses.py    (no network; the scores of docs/research/guesses.md that no other script prints)

Each part hides the stated answer, lets the rule in use guess, and compares. All but the last have under 100 cases, too few to
train a model on. The trees are scored by scripts/fetch_trees.py --kinds.
"""

import json
import re
from collections import Counter

from shapely.geometry import Point, Polygon

import osm_facts
from build_layout import to_world
from fetch_amenities import GENDER, building_at, match_room
from fetch_facilities import norm
from fetch_places import DATA, Campus
from places_list import PLACES

SUFFIX = {"Z": "corridor", "Y": "stair", "W": "washroom", "X": "elevator"}


def read(name):
    return json.loads((DATA / name).read_text())


def place_names():
    """OpenStreetMap features a script names by id: does the match by name and distance find the same place?"""
    elements, listed = read("osm_all.json")["elements"], read("places.json")["places"]
    by_id = {p[5][1]: p[0] for p in PLACES if p[5] and p[5][0] == "osm"} | osm_facts.RENAMED
    stated = {k: v for k, v in osm_facts.match_places(elements, listed, by_id)[0].items() if "by" not in v and v["tags"].get("name")}
    named = osm_facts.match_places(elements, listed, {})[0]
    return [stated[k]["osm"] == named[k]["osm"] if k in named else None for k in stated]


def washrooms(campus):
    """Map For All points that print their room number: does the join by distance give that room?"""
    points, truth = [], []
    for row in read("records/washrooms_map_for_all.json")["rows"]:
        (x, z), = to_world([row["at"]])
        b = building_at(x, z, campus.shapes)
        for printed in row["Description"].split(",") if b else []:
            label = match_room(b, printed.strip(), campus.spaces(b))
            if label:
                points.append((len(points), GENDER[row["Gender"]], b, next(f for f, s in campus.spaces(b) if s["label"] == label), x, z))
                truth.append(f"{b} {label}")
    rooms = [(b, f, s["label"], None, lambda x, z, p=Polygon(campus.world(b, f, s["polygon"])): p.distance(Point(x, z)))
             for b in sorted({p[2] for p in points}) for f, s in campus.spaces(b) if s["kind"] == "washroom" and len(s["polygon"]) > 2]
    joined = osm_facts.join_washrooms(points, rooms)
    return [joined[k] == want if k in joined else None for k, want in enumerate(truth)]


def dining():
    """The operator's outlets that dining.ts places by hand: is the building guessed from the operator's own record the same? Yamnuska Hall has no plan, so None is right."""
    hand = {"the-landing": "DC", "haskayne-food-hall": "MTH", "starbucks-bookstore": "MSC", "starbucks-yamnuska-hall": None,
            "tim-hortons-macewan-hall": "MH", "true-eats-macewan-hall": "MH"}
    outlets = read("dining.json")["outlets"] if (DATA / "dining.json").exists() else []  # git-ignored
    return [o["guess"]["building"] == hand[key] for o in outlets if (key := o["location"]["commerceAttributes"]["url_key"]) in hand]


def building_names():
    """Outlines of the university's map that carry one of our building ids: does the name alone find that building?"""
    names = {norm(n): b["id"] for b in read("campus.json")["buildings"] for n in b["names"]}
    rows = [(names.get(norm(f["attributes"]["BuildingName"])), f["b"]) for f in read("facilities.json")["features"] if f["matchedBy"] == "BLD_ID"]
    return [found and found == b for found, b in rows]


def plan_colours(campus):
    """Rooms whose number ends in the letter of a kind: does the fill colour say the same kind?"""
    spaces = [s for b in campus.buildings for _, s in campus.spaces(b) if s.get("kindSource") == "color" and re.search(r"\d[ZYWX]$", s.get("label") or "")]
    return [s["kind"] == SUFFIX[s["label"][-1]] for s in spaces]


def main():
    campus = Campus()
    for what, found in (("place of an OSM feature, by name", place_names()), ("washroom of a point, by distance", washrooms(campus)),
                        ("building of a food outlet", dining()), ("building of a map outline, by name", building_names()),
                        ("kind of a plan space, by colour", plan_colours(campus))):
        n = Counter(found)
        print(f"{what}: right {n[True]}, wrong {n[False]}, no answer {n[None]}, of {len(found)}")


if __name__ == "__main__":
    main()
