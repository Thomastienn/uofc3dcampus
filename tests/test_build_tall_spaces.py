"""Tests for scripts/build_tall_spaces.py: which places without a slab over them count as tall."""

import sys
from pathlib import Path

from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_tall_spaces import apart, edge_pieces, tall_spaces  # noqa: E402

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


def rooms_of(*boxes):
    return {"1": list(boxes)}


def test_block_of_small_rooms_is_not_a_hall():
    small = [box(x, y, x + 5, y + 5) for x in range(0, 40, 5) for y in range(0, 20, 5)]
    roofs = [(9, SLAB)]
    assert found([(0, "1", SLAB), (4, "2", box(0, 0, 20, 20))], roofs)  # no plan check without rooms
    assert tall_spaces([(0, "1", SLAB), (4, "2", box(0, 0, 20, 20))], roofs, rooms_of(*small)) == {}
    assert tall_spaces([(0, "1", SLAB), (4, "2", box(0, 0, 20, 20))], roofs, rooms_of(box(20, 0, 40, 10), box(20, 10, 40, 20)))


def test_corridor_wide_strip_and_unmapped_area_are_not_halls():
    strip = box(0, 0, 40, 3)
    assert found([(0, "1", SLAB), (4, "2", SLAB.difference(strip)), (8, "3", SLAB)], [(13.5, SLAB)]) == {}
    assert tall_spaces([(0, "1", SLAB), (4, "2", WELL), (8, "3", SLAB)], [], rooms_of(box(0, 0, 5, 5))) == {}


def test_edge_is_open_beside_a_corridor_or_flush_outline_and_walled_beside_a_room():
    slab = box(0, 0, 20, 10)  # the upper floor's slab: the void is to its left (x < 0)
    ring = [[-10, 0], [0, 0], [0, 10], [-10, 10]]
    walled = [("room", box(0.1, 0, 20, 10))]
    assert [e[4] for e in edge_pieces([ring], slab, walled) if e[:4] == [0, 0, 0, 10]] == [0]
    assert [e[4] for e in edge_pieces([ring], slab, [("corridor", box(0.1, 0, 20, 10))]) if e[:4] == [0, 0, 0, 10]] == [1]
    assert [e[4] for e in edge_pieces([ring], slab, [("room", box(0.02, 0, 20, 10))]) if e[:4] == [0, 0, 0, 10]] == [1]


def test_no_slab_beside_the_edge_is_a_wall_and_short_rails_are_walled():
    slab = box(0, 0, 20, 10)
    ring = [[-10, 0], [0, 0], [0, 10], [-10, 10]]
    assert {e[4] for e in edge_pieces([ring], slab, [("corridor", box(0.1, 0, 20, 10))]) if e[1] == e[3] == 10 and e[2] < -1} == {2}
    assert {e[4] for e in edge_pieces([ring], slab, [("corridor", box(0.1, 0, 20, 0.4))]) if e[:4] == [0, 0, 0, 10]} == {0}


def test_overlapping_spaces_on_one_floor_are_made_disjoint():
    parts = apart([(12, box(0, 0, 10, 10)), (16, box(8, 0, 20, 10))])
    assert [top for top, _ in parts] == [16, 12]
    assert parts[0][1].intersection(parts[1][1]).area == 0
    assert round(sum(p.area for _, p in parts)) == 200
