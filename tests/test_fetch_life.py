import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_life as fl  # noqa: E402


def node(**tags):
    return {"type": "node", "lat": 51.078, "lon": -114.13, "tags": tags}


def test_anchor_keeps_outdoor_seating_atms_and_vending():
    assert fl.anchor(node(leisure="outdoor_seating"))[0] == "seating"
    assert fl.anchor(node(amenity="atm"))[0] == "atms"
    assert fl.anchor(node(amenity="vending_machine", vending="drinks"))[0] == "vending"


def test_anchor_drops_indoor_roof_and_parking_ticket_machines():
    assert fl.anchor(node(amenity="atm", indoor="yes")) is None
    assert fl.anchor(node(leisure="outdoor_seating", outdoor_seating="roof")) is None
    assert fl.anchor(node(amenity="vending_machine", vending="parking_tickets")) is None
    assert fl.anchor(node(amenity="cafe")) is None


def test_anchor_of_a_way_is_its_vertex_mean():
    g = [{"lat": a, "lon": b} for a, b in [(0, 0), (0, 2), (2, 2), (2, 0), (0, 0)]]
    assert fl.anchor({"type": "way", "geometry": g, "tags": {"leisure": "outdoor_seating"}}) == ("seating", [1, 1])


def test_site_rings_surround_the_footprints_by_the_margin():
    house = [[51.0, -114.0], [51.0, -113.999], [51.001, -113.999], [51.001, -114.0], [51.0, -114.0]]
    far = [[la + 0.01, lo] for la, lo in house]
    (ring,) = fl.site_rings([house], margin=40)
    south = min(la for la, _ in ring)
    assert abs((51.0 - south) * fl.LAT_M - 40) < 0.5
    assert len(fl.site_rings([house, far], margin=40)) == 2  # apart: one ring each
