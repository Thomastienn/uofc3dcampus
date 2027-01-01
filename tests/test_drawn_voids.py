"""Tests for scripts/drawn_voids.py: openings drawn by hand in floors whose plan is a scan."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import drawn_voids as dv  # noqa: E402


def box(x0, y0, x1, y1):
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]


def test_a_scan_gets_one_hall_in_pieces_as_high_as_the_floors_over_it_leave_open(monkeypatch):
    walls = [[a, b] for a, b in zip(box(0, 0, 40, 20), box(0, 0, 40, 20)[1:])]
    building = {"floors": [{"id": f"AB/F{n}", "walls": walls} for n in (1, 2, 3)]}
    place = {f"AB/F{n}": {"mpp": 1, "origin": [100, 0], "y": 4.0 * (n - 1)} for n in (1, 2, 3)}
    low, high = box(10, 5, 20, 15), box(15, 5, 30, 15)  # floor 2's opening, and floor 3's that lies half over it
    monkeypatch.setattr(dv, "VOIDS", {"AB/F2": [{"ring": low, "rail": [low[:2]]}], "AB/F3": [{"ring": high, "rail": []}]})
    out = dv.spaces(building, place, lambda *_: None)
    spans = {(f, s["top"], *(round(min(p[0] for p in s["rings"][0])) - 100, round(max(p[0] for p in s["rings"][0])) - 100)): s for f, v in out.items() for s in v}
    assert set(spans) == {("AB/F1", 8.0, 10, 15), ("AB/F1", 12.0, 15, 20), ("AB/F2", 12.0, 20, 30)}
    assert len({s["hall"] for s in spans.values()}) == 1
    under, through = spans["AB/F1", 8.0, 10, 15], spans["AB/F1", 12.0, 15, 20]
    assert (under["through"], through["through"]) == (["AB/F2"], ["AB/F2", "AB/F3"])
    kinds = lambda s, f: {k: sum(abs(c - a) + abs(d - b) for a, b, c, d, q, _ in s["edges"][f] if q == k) for k in {e[4] for e in s["edges"][f]}}  # noqa: E731
    assert kinds(under, "AB/F2").keys() == {dv.RAIL, dv.WALL, dv.CLEAR}  # its rail, two walls, and nothing towards the other half
    assert round(kinds(under, "AB/F2")[dv.CLEAR]) == 10
    assert round(kinds(through, "AB/F3")[dv.CLEAR]) == 10  # where floor 3's opening runs on over floor 2


def test_a_building_with_no_opening_drawn_by_hand_has_none():
    assert dv.spaces({"floors": [{"id": "AB/F1"}]}, {}, None) == {}
