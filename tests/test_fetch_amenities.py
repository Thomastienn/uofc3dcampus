import io
import json
import sys
from pathlib import Path

import pytest
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_amenities as fa  # noqa: E402

KML = """<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
 <Folder><name>Bottle refilling Stations at UCalgary </name>
  <Placemark><name>Bottle\xa0refilling station</name><Point><coordinates>-114.13,51.078,0</coordinates></Point></Placemark>
  <Placemark><name>Bottle Refliing Station at CH</name><Point><coordinates>-114.1306,51.0769,0</coordinates></Point></Placemark>
 </Folder>
 <Folder><name>Edible Gardens at UCalgary</name>
  <Placemark><name>Edible Garden</name><Point><coordinates>-114.134,51.078,0</coordinates></Point></Placemark>
  <Placemark><name>Elkay refill station</name><Point><coordinates>-114.12,51.07,0</coordinates></Point></Placemark>
 </Folder>
</Document></kml>"""


def test_refill_placemarks_by_name_or_folder():
    assert fa.refill_placemarks(KML) == [("Bottle refilling station", 51.078, -114.13),
                                         ("Bottle Refliing Station at CH", 51.0769, -114.1306),  # misspelt, kept by folder
                                         ("Elkay refill station", 51.07, -114.12)]


def test_ground_floor_is_g1_else_01():
    floors = [{"id": "X/FB1", "order": -1}, {"id": "X/F01", "order": 1}, {"id": "X/F02", "order": 2}]
    assert fa.ground_floor(floors) == "X/F01"
    assert fa.ground_floor(floors + [{"id": "X/FG1", "order": 0}]) == "X/FG1"


def test_dedupe_keeps_first_unless_osm_confirms_floor():
    uc = {"x": 0, "z": 0, "source": "ucalgary", "floorConfirmed": False}
    osm = {"x": 1, "z": 1, "source": "osm", "floorConfirmed": False}
    assert fa.dedupe([uc, osm]) == [uc]
    confirmed = {**osm, "floorConfirmed": True}
    assert fa.dedupe([uc, confirmed]) == [confirmed]
    far = {**osm, "x": 5}
    assert fa.dedupe([uc, far]) == [uc, far]


def test_match_room_strips_building_prefix_and_needs_one_space():
    spaces = [("CHC/F01", {"label": "122W"}), ("SS/F11", {"label": "1135W"}), ("A/F01", {"label": "7W"}), ("A/F02", {"label": "7W"})]
    assert fa.match_room("CHC", "CHC122W", spaces) == "122W"
    assert fa.match_room("SS", "135W", spaces) is None  # never a different room
    assert fa.match_room("A", "7W", spaces) is None  # same label on two floors


def test_water_point_floor_from_level_ref_or_ground():
    shapes = {"B": (box(-1e4, -1e4, 1e4, 1e4), [{"id": "B/F01", "level": "01", "order": 1},
                                                 {"id": "B/F02", "level": "02", "order": 2}])}
    p = fa.water_point("Water fountain", 51.078, -114.13, "osm", "2", shapes)
    assert (p["floorId"], p["floorConfirmed"], p["x"], p["z"]) == ("B/F02", True, 0.0, 0.0)
    assert fa.water_point("x", 51.078, -114.13, "osm", None, shapes)["floorId"] == "B/F01"
    assert fa.water_point("x", 51.078, -114.13, "ucalgary", None, {})["floorId"] is None


def test_osm_racks_adds_only_the_campus_racks_no_point_is_near():
    def poi(i, lat, **tags):
        return {"osm": f"n{i}", "at": [lat, -114.13], "tags": tags}

    rack = {"amenity": "bicycle_parking"}
    pois = [poi(1, 51.078, **rack), poi(2, 51.079, **rack), poi(3, 51.079, amenity="bench"), {**poi(4, 51.08), "at": [51.08, -114.16], "tags": rack}]
    shapes = {"A": (box(5, -120, 10, -100), [])}
    assert fa.osm_racks(pois, [{"kind": "bike", "x": 3, "z": 0}, {"kind": "bench", "x": 0, "z": -111}], shapes) == [
        {"kind": "bike", "x": 0.0, "z": -111.2, "osm": "n2", "near": "A"}]


def test_map_points_keeps_automatic_doors_and_bike_stations_with_building_or_near():
    f = lambda x, attrs, **more: {"x": x, "z": 0, "attrs": {"OBJECTID": x, **attrs}, **more}  # noqa: E731
    layers = {"automaticDoors": {"features": [f(1, {"Door_Type": 1, "Discription": "Obstacle "}, b="A"), f(2, {"Door_Type": 2}),
                                           f(5, {"Door_Type": 1, "Discription": "No door"})]},
              "benches": {"features": [f(15, {"Description": None}), f(50, {})]},
              "transitStations": {"features": [f(3, {"Station_Type": 1}, b="A"), f(4, {"Station_Type": 3})]}}
    assert fa.map_points(layers, {"A": (box(0, -5, 10, 5), [])}) == [
        {"kind": "door", "x": 1, "z": 0, "oid": 1, "b": "A", "note": "Obstacle"},
        {"kind": "bench", "x": 15, "z": 0, "oid": 15, "near": "A"},  # 5 m off the outline
        {"kind": "bench", "x": 50, "z": 0, "oid": 50},
        {"kind": "bike", "x": 3, "z": 0, "oid": 3, "b": "A"}]


@pytest.mark.parametrize("doc", [{"error": {"code": 400, "message": "Invalid URL"}}, {"features": []}, {"features": [1], "exceededTransferLimit": True}])
def test_arcgis_stops_on_an_error_an_empty_and_a_cut_answer(monkeypatch, doc):
    monkeypatch.setattr(fa.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(json.dumps(doc).encode()))
    with pytest.raises(RuntimeError, match="Invalid URL" if "error" in doc else "no features"):
        fa.arcgis("https://x/query", "1=1")


def test_engineering_washrooms_lose_the_stray_return(monkeypatch):
    row = {"attributes": {"Block_Code": "ENA\r", "RoomNumber": "101W\r", "RoomFunctionality": "WC MEN\r"}}
    monkeypatch.setattr(fa, "arcgis", lambda url, where, **k: [row] if "Engineering_01" in url else [])
    assert fa.layer_washrooms({}) == [("ENA", "101W", "men", fa.WC_ENG)]
