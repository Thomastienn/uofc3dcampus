"""Tests for scripts/build_tall_spaces.py: which places without a slab over them count as tall."""

import sys
from pathlib import Path

from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_tall_spaces import tall_spaces  # noqa: E402

SLAB = box(0, 0, 40, 20)
HOLE = box(10, 5, 20, 15)
WELL = SLAB.difference(HOLE)


def found(slabs, roofs):
    return {fid: [(top, round(p.area)) for top, p in v] for fid, v in tall_spaces(slabs, roofs).items()}


def test_hole_runs_up_to_the_next_slab():
    assert found([(0, "1", SLAB), (4, "2", WELL), (8, "3", SLAB)], [(13.5, SLAB)]) == {"1": [(8, 100)]}


def test_hole_through_the_top_floor_runs_up_to_the_roof():
    assert found([(0, "1", SLAB), (4, "2", WELL)], [(9, SLAB)]) == {"1": [(8, 100)]}


def test_hole_without_a_roof_is_a_courtyard():
    assert found([(0, "1", SLAB), (4, "2", WELL)], [(9, WELL)]) == {}


def test_lower_roof_beside_an_upper_floor_is_not_tall():
    assert found([(0, "1", SLAB), (4, "2", box(0, 0, 20, 20))], [(9, box(0, 0, 20, 20)), (4.5, box(20, 0, 40, 20))]) == {}


def test_theatre_beside_an_upper_floor_is_tall():
    assert found([(0, "1", SLAB), (4, "2", box(0, 0, 20, 20))], [(9, SLAB)])["1"][0][0] == 8


def test_top_floor_under_a_high_roof_is_left_out():
    assert found([(0, "1", SLAB), (4, "2", SLAB)], [(13.5, SLAB)]) == {}


def test_basement_past_the_building_has_the_ground_over_it():
    assert found([(-4, "B", box(0, 0, 80, 20)), (0, "1", SLAB)], [(4.5, SLAB), (9, box(40, 0, 80, 20))]) == {}
