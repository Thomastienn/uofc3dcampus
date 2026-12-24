"""Closed construction areas and lamps marked on the campus graph's walks (scripts/nav_outside.py)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import nav_outside  # noqa: E402
from fetch_amenities import closed_areas  # noqa: E402

RING = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]
LAYERS = {"constructionAreas": {"features": [{"path": RING, "attrs": {"OBJECTID": 1, "Note": "No entry. "}}]}}


def walks(*ends, kind="walk"):
    """Edges between points, and at: each point's node."""
    at = {str(p): p for e in ends for p in e}
    return [{"from": str(a), "to": str(b), "kind": kind, "way": i} for i, (a, b) in enumerate(ends)], at


def test_only_walks_that_go_into_a_closed_area_are_marked_with_its_note():
    ends = [((50, 50), (60, 50)), ((-10, 50), (10, 50)), ((-10, 5), (5, -10)), ((-50, 0), (0, 0)), ((-10, 20), (-10, 80))]
    zones = [(a["note"], a["ring"]) for a in closed_areas(LAYERS)]
    edges, at = walks(*ends)
    nav_outside.mark(edges, at, {}, zones, [])
    assert [e.get("closed") for e in edges] == ["No entry.", "No entry.", None, None, None]  # past a corner, up to the edge, beside it
    link, at = walks(ends[0], kind="building_link")  # a bridge or tunnel is not on the ground
    nav_outside.mark(link + edges, at | walks(*ends)[1], {}, zones, [])
    assert "closed" not in link[0]


def test_an_area_the_data_no_longer_lists_marks_nothing():
    edges, at = walks(((50, 50), (60, 50)))
    nav_outside.mark(edges, at, {}, [(a["note"], a["ring"]) for a in closed_areas({"constructionAreas": {"features": []}})], [])
    assert "closed" not in edges[0]


def test_a_walk_is_lit_by_a_lamp_within_its_reach_and_osm_wins():
    ends = [((0, d), (10, d)) for d in (11, 13, 21, 23)]  # their middles are d m from (5, 0)
    lit = lambda kind, ways={}: [(nav_outside.mark(*(w := walks(*ends)), ways, [], [(kind, 5, 0)]), [bool(e.get("lit")) for e in w[0]])[1]][0]  # noqa: E731
    assert lit("lamp") == [True, False, False, False]
    assert lit("road") == [True, True, True, False]
    assert lit("lamp", {0: {"lit": "no"}, 3: {"lit": "yes"}}) == [False, False, False, True]


def test_the_sources_are_there():
    zones, lamps = nav_outside.sources(Path(__file__).resolve().parent.parent / "data")
    assert all(note and len(ring) > 3 for note, ring in zones)
    assert {k for k, *_ in lamps} == {"lamp", "road"} and len(lamps) > 900
