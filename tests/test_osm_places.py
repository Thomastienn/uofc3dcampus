import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import osm_places as op  # noqa: E402

AT = [51.078, -114.13]  # world (0, 0)


def poi(i, at=AT, **tags):
    return {"osm": f"n{i}", "at": at, "tags": tags}


def names(pois, places=(), used=()):
    return [(name, kind, what) for name, kind, what, _ in op.osm_entries(pois, list(places), set(used))[0]]


def test_rule_maps_tags_and_leaves_empty_units_out():
    assert op.rule({"amenity": "cafe"}) == ("cafe", None)
    assert op.rule({"shop": "books"}) == ("shop", None)
    assert op.rule({"shop": "vacant"}) is None
    assert op.rule({"amenity": "vending_machine", "vending": "parking_tickets"}) == ("service", "Parking pay station")
    assert op.rule({"natural": "tree"}) is None


def test_a_listed_place_wins_by_name_and_distance_not_by_distance_alone():
    cafe = poi(1, amenity="cafe", name="Good Earth Cafe")
    assert names([cafe], [{"name": "Good Earth Coffeehouse", "x": 10, "z": 0}]) == []
    assert names([cafe], [{"name": "A&W", "x": 1, "z": 0}]) == [("Good Earth Cafe", "cafe", None)]
    assert names([cafe], [{"name": "Good Earth Coffeehouse", "x": 300, "z": 0}]) == [("Good Earth Cafe", "cafe", None)]
    assert names([cafe], used=["n1"]) == []


def test_unnamed_things_are_named_by_type_but_not_shops_gardens_or_art():
    pois = [poi(1, amenity="post_box"), poi(2, shop="gift"), poi(3, leisure="garden"), poi(4, tourism="artwork")]
    assert names(pois) == [("Post box", "service", "Post box")]


def test_the_university_district_is_left_out():
    assert names([poi(1, at=[51.078, -114.15], amenity="cafe", name="X")]) == []


def test_most_skips_are_still_in_the_data():
    have = {p["osm"] for p in json.loads((ROOT / "data" / "osm_pois.json").read_text())["pois"]}
    assert len(set(op.SKIP) - have) <= len(op.SKIP) / 2  # a mapper may delete one; most gone means the ids no longer fit
