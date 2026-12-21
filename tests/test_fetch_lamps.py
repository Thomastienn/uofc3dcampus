import io
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_lamps as fl  # noqa: E402
import lamp_crops as lc  # noqa: E402


def test_city_kind_maps_pole_types():
    assert fl.city_kind("100 - Attached to Underpass") is None
    assert fl.city_kind("122 - 6m Straight Round Pole - Ped. LED Panel (University)") == ("lamp", 1)
    assert fl.city_kind("1 - 9m x 2m Davit") == ("road_lamp", 1)
    assert fl.city_kind("8 - 9m x 2m x 2m Double Davit") == ("road_lamp", 2)


def test_dedup_drops_lamps_near_osm():
    lamps = [{"at": [51.078, -114.13]}, {"at": [51.0781, -114.13]}]  # 0 m and 11 m off the OSM lamp
    assert fl.dedup(lamps, [[51.078, -114.13]]) == [lamps[1]]


def test_px_to_latlon_inverts_tile():
    x, y = lc.tile(51.0766, -114.1325)
    tx, ty = int(x), int(y)
    lat, lon = lc.px_to_latlon(tx, ty, (x - tx) * 256, (y - ty) * 256)
    assert abs(lat - 51.0766) < 1e-6 and abs(lon + 114.1325) < 1e-6


def test_toward_road_faces_nearest_road():
    road = {"line": [[51.078, -114.131], [51.078, -114.129]]}  # east-west road
    assert fl.toward_road([51.0781, -114.13], [road]) == 180.0  # 11 m north of it: faces south
    assert fl.toward_road([51.079, -114.13], [road]) is None  # 111 m off


@pytest.mark.parametrize("rows", [[], [{}] * fl.LIMIT])
def test_no_poles_or_a_cut_list_stops(monkeypatch, rows):
    monkeypatch.setattr(fl.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(json.dumps(rows).encode()))
    with pytest.raises(AssertionError, match="city poles"):
        fl.city()
