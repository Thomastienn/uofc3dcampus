import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_osm as fo  # noqa: E402


def test_marker_reads_stops_stations_and_named_lots():
    stop = {"type": "node", "lat": 51.08, "lon": -114.13,
            "tags": {"highway": "bus_stop", "name": "UofC Bus Terminal", "ref": "5697", "route_ref": "9;20", "shelter": "yes",
                     "bench": "yes"}}
    assert fo.marker(stop) == ("stops", {"at": [51.08, -114.13], "name": "UofC Bus Terminal", "ref": "5697", "routes": "9;20", "shelter": True, "bench": True})
    bare = fo.marker({**stop, "tags": {"highway": "bus_stop"}})[1]
    assert bare["shelter"] is False and bare["bench"] is False
    assert fo.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"railway": "station", "name": "University"}})[0] == "stations"
    assert fo.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"railway": "stop", "name": "University"}})[0] == "trainStops"
    lot = {"type": "way", "tags": {"amenity": "parking", "name": "Lot 10"},
           "geometry": [{"lat": 0, "lon": 0}, {"lat": 2, "lon": 4}]}
    assert fo.marker(lot) == ("lots", {"at": [1, 2], "name": "Lot 10"})
    assert fo.marker({**lot, "tags": {"amenity": "parking"}}) is None  # unnamed lots get no label
    assert fo.marker({"type": "node", "lat": 1, "lon": 2, "tags": {"natural": "tree"}}) is None


def test_platforms_are_their_own_area_kind():
    assert fo.area_kind({"railway": "platform", "area": "yes"}) == "platform"
    assert fo.area_kind({"public_transport": "platform", "highway": "pedestrian", "area": "yes"}) == "platform"


def test_prop_reads_kind_place_and_facing():
    bench = {"type": "node", "lat": 51.077, "lon": -114.13, "tags": {"amenity": "bench", "direction": "270"}}
    assert fo.prop(bench) == {"kind": "bench", "at": [51.077, -114.13], "dir": 270.0}
    assert fo.prop({**bench, "tags": {"amenity": "bench", "direction": "NE"}})["dir"] == 45.0
    assert fo.prop({**bench, "tags": {"amenity": "bench", "direction": "forward"}})["dir"] is None
    assert fo.prop({**bench, "tags": {"amenity": "bench"}})["dir"] is None
    assert fo.prop({**bench, "tags": {"amenity": "bench", "backrest": "no"}})["kind"] == "bench_backless"
    rack = {"type": "way", "center": {"lat": 51.08, "lon": -114.13}, "tags": {"amenity": "bicycle_parking"}}
    assert fo.prop(rack) == {"kind": "bike_rack", "at": [51.08, -114.13], "dir": None}  # ways come with out center
    lamp = {**bench, "tags": {"highway": "street_lamp", "lamp_mount": "bent_mast", "direction": "55"}}
    assert fo.prop(lamp)["kind"] == "road_lamp"
    assert fo.prop({**bench, "tags": {"highway": "street_lamp"}})["kind"] == "lamp"
    info = {**bench, "tags": {"tourism": "information", "information": "map"}}
    assert fo.prop(info)["kind"] == "info_board"
    assert fo.prop({**bench, "tags": {"tourism": "information", "information": "guidepost"}})["kind"] == "guidepost"
    assert fo.prop({**bench, "tags": {"tourism": "information", "information": "office"}}) is None
    assert fo.prop({**bench, "tags": {"amenity": "drinking_water", "indoor": "yes"}}) is None  # outdoor ones only
    assert fo.prop({**bench, "tags": {"emergency": "phone"}})["kind"] == "help_phone"
    assert fo.prop({**rack, "tags": {"amenity": "bicycle_parking", "building": "yes"}}) is None  # bike shed
    assert fo.prop({**bench, "tags": {"natural": "tree"}}) is None


def test_in_core_keeps_fields_drops_university_district():
    assert fo.in_core(51.0769, -114.1407)  # Field 6 floodlight mast, south of 51.0797
    assert not fo.in_core(51.0800, -114.1407)  # University District housing, north of it
    assert not fo.in_core(51.0769, -114.1440)


def test_fence_keeps_only_outdoor_core_campus_fences():
    pts = [{"lat": 51.079, "lon": -114.129}, {"lat": 51.0791, "lon": -114.129}]
    way = lambda tags, geom=pts: {"type": "way", "id": 1, "tags": tags, "geometry": geom}
    assert fo.fence(way({"barrier": "fence", "fence_type": "railing"})) == {
        "osm": "way/1", "type": "railing", "line": [[51.079, -114.129], [51.0791, -114.129]]}
    assert fo.fence(way({"barrier": "wall"})) is None
    assert fo.fence(way({"barrier": "fence", "indoor": "yes"})) is None
    assert fo.fence(way({"barrier": "fence"}, [{"lat": 51.079, "lon": -114.15}])) is None  # University District
