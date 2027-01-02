import json
import sys
from pathlib import Path

from shapely.geometry import box

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import fetch_places as fp  # noqa: E402
from places_list import ABOUT, PLACES, SOURCES  # noqa: E402
from places_su import SERVICES  # noqa: E402
from places_tips import TIPS  # noqa: E402

KINDS = {"art", "microwave", "food", "cafe", "shop", "atm", "gym", "service", "club", "vending", "study"}


class FakeCampus:
    """One building B, 200 m square around the world origin's neighbourhood, with floor 01 and room 100."""

    shapes = {"B": (box(-1e4, -1e4, 1e4, 1e4), [])}
    layout = {"B": {"status": "placed", "center": [3.0, 4.0]}}

    def room(self, b, number):
        return ("B/F01", "100", 1.04, 2.06) if (b, number) == ("B", "100") else None

    def floor(self, b, level):
        return fp.floor_id([{"id": "B/F01", "level": "01"}], level) if b == "B" else None

    def plan_has(self, b, level, x, z):
        return False


def entry(b="B", level="01", room=None, kind="food"):
    return ("N", kind, b, level, room, None, "food")


def locate(e, latlons=(), on_campus=lambda la, lo: True):
    return fp.locate(e, FakeCampus(), list(latlons), on_campus)


AT = (51.078, -114.13, "osm")  # world (0, 0)


def test_floor_id_ignores_leading_zeros():
    floors = [{"id": "X/F1", "level": "1"}, {"id": "X/FB1", "level": "B1"}]
    assert fp.floor_id(floors, "01") == "X/F1"
    assert fp.floor_id(floors, "B1") == "X/FB1"
    assert fp.floor_id(floors, "02") is None
    assert fp.floor_id(floors, None) is None


def test_unique_ids_are_ascii_slugs_numbered_on_repeat():
    out = fp.unique_ids([{"name": "Stör", "b": "MSC"}, {"name": "BMO ATM", "b": None}, {"name": "BMO ATM", "b": None}])
    assert [p["id"] for p in out] == ["stor-msc", "bmo-atm", "bmo-atm-2"]


def test_map_points_need_exact_name_and_details():
    def feat(name, details, y):
        return {"attributes": {"NAME": name, "DETAILS": details}, "geometry": {"y": y, "x": 1}}

    features = [feat("Subway", "MH 1st Floor", 1), feat("Subway", "Yamnuska Hall", 2), feat("Subway Express", None, 3)]
    assert fp.map_points(features, "Subway", "MH") == [(1, 1)]
    assert fp.map_points(features, "Subway", "") == [(1, 1), (2, 1)]
    mixed_case = [{"attributes": {"Name": "The Stor", "Details": None}, "geometry": {"y": 4, "x": 5}}]
    assert fp.map_points(mixed_case, "The Stor", "") == [(4, 5)]


def test_building_of_prefers_the_plan_that_draws_the_point():
    shapes = {"MSC": (box(0, 0, 10, 10), []), "MH": (box(20, 0, 30, 10), [])}
    only_mh = lambda b, level, x, z: b == "MH"
    assert fp.building_of(5, 5, "MSC", "02", shapes, only_mh) == "MH"  # inside MSC's footprint, drawn on MH's plan
    assert fp.building_of(5, 5, "MSC", None, shapes, only_mh) == "MSC"  # no level: the footprint
    assert fp.building_of(15, 5, "MH", "01", shapes, lambda *a: False) == "MH"  # outside every footprint: declared
    assert fp.building_of(15, 5, None, None, shapes, only_mh) is None


def test_locate_room_beats_point():
    (p,) = locate(entry(room="100"), [AT])
    assert (p["precision"], p["room"], p["floorId"], p["x"], p["z"]) == ("room", "100", "B/F01", 1.0, 2.1)


def test_locate_unmatched_room_uses_point_else_building():
    (p,) = locate(entry(room="999"), [AT])
    assert (p["precision"], p["room"], p["x"], p["z"], p["source"]) == ("point", None, 0.0, 0.0, SOURCES["osm"][0])
    (p,) = locate(entry(room="999"))
    assert (p["precision"], p["room"], p["floorId"], p["x"], p["z"]) == ("building", None, "B/F01", 3.0, 4.0)


def test_locate_off_campus_point_and_unknown_building():
    (p,) = locate(entry(), [AT], on_campus=lambda la, lo: False)
    assert p["precision"] == "building"
    assert locate(entry(b=None, level=None)) == []


def test_every_list_entry_is_well_formed():
    used = {key for _, key in TIPS.values()} | {key for s in SERVICES.values() for key in s["claims"]}
    for name, kind, b, level, number, ref, source in PLACES:
        assert kind in KINDS, name
        assert source in SOURCES, name
        assert b or ref, f"{name} has nowhere to go"
        used |= {source} | ({{"map": "map", "osm": "osm", "ll": ref[-1]}[ref[0]]} if ref else set())
    assert used | {"study"} == set(SOURCES)  # no credit without a use; study spots come from the map layer, not PLACES


def test_about_reaches_the_place_it_names():
    places = json.loads((ROOT / "data" / "places.json").read_text())["places"]
    facts = fp.page_facts.load()
    for entry in [p for p in PLACES if p[0] in ABOUT]:
        (p,) = [p for p in places if p["name"] == entry[0]]
        # as we wrote it, or with the hours its page has now: places.json may be from before the pages were last read
        assert {k: p.get(k) for k in ABOUT[entry[0]]} in (ABOUT[entry[0]], fp.told(entry, lambda c: fp.page_facts.now(facts, SOURCES[entry[-1]][2], c))[1])


def test_a_room_that_changed_on_its_page_reaches_places_json_with_its_day(tmp_path, monkeypatch):
    class Campus(FakeCampus):
        buildings, spaces = {}, {}

        def room(self, b, number):
            return ("B/F02", "200", 9.0, 9.0) if number == "200" else super().room(b, number)

    url = SOURCES["psychs"][2]
    (tmp_path / "osm_pois.json").write_text('{"pois": []}')
    (tmp_path / "event_rooms.json").write_text('{"made": "2020-06", "credits": [], "rooms": []}')
    (tmp_path / "facts.json").write_text(json.dumps({"pages": {url: {"read": "2027-01-05", "claims": {"B 100": {"now": "200", "since": "2027-01-05"}}}}, "whole": {}}))
    monkeypatch.setattr(fp, "PLACES", [("Club", "club", "B", "01", "100", None, "psychs")])
    monkeypatch.setattr(fp, "DATA", tmp_path)
    monkeypatch.setattr(fp.page_facts, "OUT", tmp_path / "facts.json")
    monkeypatch.setattr(fp, "Campus", Campus)
    layers = {k: [] for k in (fp.STUDY, "Food_Services_Points", "Retail_Services", "University_Services_Points")}
    monkeypatch.setattr(fp, "fetch", lambda: (layers, {}, box(0, 0, 1, 1)))
    monkeypatch.setattr(fp, "locker_places", lambda: ([{"id": "lockers-b", "name": "Lockers (B)", "kind": "locker", "precision": "point", "room": None, "floorId": "B/F01"}], {"what": "Locker banks", "url": "x"}))
    monkeypatch.setattr(fp, "printer_places", lambda campus: ([{"id": "printer-b", "name": "Printer (B)", "kind": "printer", "precision": "building", "room": None, "floorId": "B/F01"}], {"what": "Student printers", "url": "y"}))
    fp.main()
    doc = json.loads((tmp_path / "places.json").read_text())
    assert [(p["room"], p["floorId"]) for p in doc["places"]] == [("200", "B/F02"), (None, "B/F01"), (None, "B/F01")]
    assert doc["places"][1]["id"] == "lockers-b" and [c["what"] for c in doc["credits"][-2:]] == ["Locker banks", "Student printers"], "the locker banks and the printers come last, by their own ids"
    assert next(c["read"] for c in doc["credits"] if c["url"] == url) == "2027-01-05"


def test_written_rooms_are_space_labels():
    doc = json.loads((ROOT / "data" / "places.json").read_text())
    assert len({p["id"] for p in doc["places"]}) == len(doc["places"])
    assert {p["source"] for p in doc["places"]} <= {c["what"] for c in doc["credits"]}
    for p in doc["places"]:
        assert (p["precision"] == "room") == (p["room"] is not None), p["id"]
        if p["room"]:
            floors = json.loads((ROOT / "data" / f"{p['b']}.json").read_text())["floors"]
            floor = next(f for f in floors if f["id"] == p["floorId"])
            assert any(s["label"] == p["room"] for s in floor["spaces"]), p["id"]


def test_on_campus_is_the_grounds_or_a_ucalgary_building():
    grounds = box(-114.14, 51.07, -114.12, 51.09)  # lon, lat
    shapes = {"DTC": (box(3300, 3480, 3420, 3560), [])}
    assert fp.on_campus(51.078, -114.13, grounds, {})
    assert fp.on_campus(51.04624, -114.08146, grounds, shapes)  # inside DTC, far off the grounds
    assert not fp.on_campus(51.04735, -114.08137, grounds, shapes)  # a block north, no UCalgary building
