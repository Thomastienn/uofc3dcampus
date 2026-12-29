"""Joining OpenStreetMap features to the places, washrooms and buildings we have (scripts/osm_facts.py)."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import osm_facts  # noqa: E402
from build_layout import to_world  # noqa: E402
from osm_places import osm_entries  # noqa: E402

AT = [51.0783, -114.1305]
X, Z = to_world([AT])[0]


def element(osm, **tags):
    return {"osm": osm, "at": AT, "tags": tags, "edited": "2026-09-18"}


def place(name, dx=0, **more):
    return {"id": name, "name": name, "kind": "food", "x": X + dx, "z": Z, **more}


def test_curated_place_keeps_every_tag_of_its_feature():
    e = element("n1", amenity="fast_food", name="Umi Sushi", opening_hours="Mo-Fr 10:00-19:00", **{"diet:vegan": "yes"})
    places = [place("Umi Sushi Express")]
    assert osm_entries([{**e, "at": AT}], places, set())[0] == []  # no second place for it
    got, _ = osm_facts.match_places([e], places, {})
    assert got == {"Umi Sushi Express": {"osm": "n1", "tags": e["tags"], "edited": "2026-09-18", "by": "name"}}


def test_the_best_name_wins_then_the_nearest():
    sushi = element("n1", amenity="fast_food", name="Umi Sushi Express")
    places = [place("Noodle & Grill Express"), place("Umi Sushi Express", 30)]
    assert list(osm_facts.match_places([sushi], places, {})[0]) == ["Umi Sushi Express"]
    assert not osm_facts.match_places([sushi], [place("Umi Sushi Express", 41)], {})[0]
    # an id named by hand needs no name, and a place only OpenStreetMap has is not matched again
    assert osm_facts.match_places([element("n2", amenity="atm")], [place("TD ATM")], {"n2": "TD ATM"})[0]["TD ATM"].get("by") is None
    assert not osm_facts.match_places([sushi], [place("Umi Sushi Express", osm="n1")], {})[0]


def rooms(*specs):
    return [("B", floor, label, who, lambda x, z, d=d: d) for floor, label, who, d in specs]


def test_washroom_joins_only_one_room():
    def join(is_for, floor, *specs):
        return osm_facts.join_washrooms([("n1", is_for, "B", floor, 0, 0)], rooms(*specs)).get("n1")
    assert join("all", "F2", ("F2", "206W", "all", 1), ("F1", "106W", None, 0)) == "B 206W"
    assert join("all", None, ("F2", "206W", None, 1), ("F1", "106W", None, 0)) is None  # stacked, floor not said
    assert join("women", "F2", ("F2", "208W", "women", 3), ("F2", "206W", "all", 1)) == "B 208W"
    assert join("all", "F2", ("F2", "293W", None, 3), ("F2", "295W", None, 3.5)) is None
    assert join("all", "F2", ("F2", "206W", "all", 6)) is None  # too far
    assert join(None, "F2", ("F2", "206W", None, 0)) is None  # a men's and women's pair
    two = [("F2", "487W", "all"), ("F2", "489W", "all")]
    pair = [("B", f, label, w, lambda x, z, i=i: abs(x - 3 * i)) for i, (f, label, w) in enumerate(two)]
    assert osm_facts.join_washrooms([("n1", "all", "B", "F2", 0.5, 0), ("n2", "all", "B", "F2", 2.5, 0)], pair) == {"n1": "B 487W", "n2": "B 489W"}


def test_file_is_whole_and_current():
    doc = json.loads((ROOT / "data" / "osm_facts.json").read_text())
    by = {e["osm"]: e for e in json.loads((ROOT / "data" / "osm_all.json").read_text())["elements"]}
    ids = {p["id"] for p in json.loads((ROOT / "data" / "places.json").read_text())["places"]}
    assert set(doc["places"]) <= ids
    assert any("phone" in f["tags"] for f in doc["places"].values())
    for f in [*doc["places"].values(), *doc["washrooms"].values(), *(h for v in doc["lots"].values() for h in v)]:
        assert f["tags"] == by[f["osm"]]["tags"] and f["edited"] == by[f["osm"]]["edited"]
    assert all(any("maxheight" in h["tags"] for h in v) for v in doc["lots"].values())
