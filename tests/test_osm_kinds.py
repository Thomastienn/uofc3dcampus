import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import osm_kinds as ok  # noqa: E402


def test_marker_reads_stops_stations_and_named_lots():
    stop = {"type": "node", "lat": 51.08, "lon": -114.13,
            "tags": {"highway": "bus_stop", "name": "UofC Bus Terminal", "ref": "5697", "route_ref": "9;20", "shelter": "yes",
                     "bench": "yes"}}
    assert ok.marker(stop) == ("stops", {"at": [51.08, -114.13], "name": "UofC Bus Terminal", "ref": "5697", "routes": "9;20", "shelter": True, "bench": True})
    bare = ok.marker({**stop, "tags": {"highway": "bus_stop"}})[1]
    assert bare["shelter"] is False and bare["bench"] is False
    assert ok.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"railway": "station", "name": "University"}})[0] == "stations"
    assert ok.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"railway": "stop", "name": "University"}})[0] == "trainStops"
    lot = {"type": "way", "tags": {"amenity": "parking", "name": "Lot 10"},
           "geometry": [{"lat": 0, "lon": 0}, {"lat": 2, "lon": 4}]}
    assert ok.marker(lot) == ("lots", {"at": [1, 2], "name": "Lot 10"})
    assert ok.marker({**lot, "tags": {"amenity": "parking"}}) is None  # unnamed lots get no label
    assert ok.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"natural": "tree"}}) is None


def test_platforms_are_their_own_area_kind():
    assert ok.area_kind({"railway": "platform", "area": "yes"}) == "platform"
    assert ok.area_kind({"public_transport": "platform", "highway": "pedestrian", "area": "yes"}) == "platform"


def test_prop_reads_kind_place_and_facing():
    bench = {"type": "node", "lat": 51.077, "lon": -114.13, "tags": {"amenity": "bench", "direction": "270"}}
    assert ok.prop(bench) == {"kind": "bench", "at": [51.077, -114.13], "dir": 270.0}
    assert ok.prop({**bench, "tags": {"amenity": "bench", "direction": "NE"}})["dir"] == 45.0
    assert ok.prop({**bench, "tags": {"amenity": "bench", "direction": "forward"}})["dir"] is None
    assert ok.prop({**bench, "tags": {"amenity": "bench"}})["dir"] is None
    assert ok.prop({**bench, "tags": {"amenity": "bench", "backrest": "no"}})["kind"] == "bench_backless"
    rack = {"type": "way", "center": {"lat": 51.08, "lon": -114.13}, "tags": {"amenity": "bicycle_parking"}}
    assert ok.prop(rack) == {"kind": "bike_rack", "at": [51.08, -114.13], "dir": None}  # ways come with out center
    lamp = {**bench, "tags": {"highway": "street_lamp", "lamp_mount": "bent_mast", "direction": "55"}}
    assert ok.prop(lamp)["kind"] == "road_lamp"
    assert ok.prop({**bench, "tags": {"highway": "street_lamp"}})["kind"] == "lamp"
    info = {**bench, "tags": {"tourism": "information", "information": "map"}}
    assert ok.prop(info)["kind"] == "info_board"
    assert ok.prop({**bench, "tags": {"tourism": "information", "information": "guidepost"}})["kind"] == "guidepost"
    assert ok.prop({**bench, "tags": {"tourism": "information", "information": "office"}}) is None
    assert ok.prop({**bench, "tags": {"amenity": "drinking_water", "indoor": "yes"}}) is None  # outdoor ones only
    assert ok.prop({**bench, "tags": {"emergency": "phone"}})["kind"] == "help_phone"
    assert ok.prop({**rack, "tags": {"amenity": "bicycle_parking", "building": "yes"}}) is None  # bike shed
    assert ok.prop({**bench, "tags": {"natural": "tree"}}) is None
