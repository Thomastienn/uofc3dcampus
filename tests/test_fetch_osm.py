import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_osm as fo  # noqa: E402


def test_marker_reads_stops_stations_and_named_lots():
    stop = {"type": "node", "lat": 51.08, "lon": -114.13,
            "tags": {"highway": "bus_stop", "name": "UofC Bus Terminal", "ref": "5697", "route_ref": "9;20", "shelter": "yes"}}
    assert fo.marker(stop) == ("stops", {"at": [51.08, -114.13], "name": "UofC Bus Terminal", "ref": "5697", "routes": "9;20", "shelter": True})
    assert fo.marker({**stop, "tags": {"highway": "bus_stop"}})[1]["shelter"] is False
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
