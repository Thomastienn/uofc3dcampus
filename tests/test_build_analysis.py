import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import analysis_buildings as b  # noqa: E402
import analysis_courses as c  # noqa: E402
import analysis_rooms as r  # noqa: E402
import analysis_walks as w  # noqa: E402

H = 60


def test_hours_are_read_as_the_two_lists_print_them():
    assert b.week("M- 0530-2230, Fri 0530-2100 Sat/Sun Secured") == {**dict.fromkeys(range(4), (330, 1350)), 4: (330, 1260), 5: None, 6: None}
    assert b.week("Inner Core M-F 0600-1900\nOuter Core M-F 0600-2200")[2] == (6 * H, 22 * H)
    assert b.week("M-R,\xa0 08:00-18:00, F 08:00-16:30, Sun 12:00-20:00") == {**dict.fromkeys(range(4), (8 * H, 18 * H)), 4: (8 * H, 990), 6: (12 * H, 20 * H)}
    assert b.week("M-F, 07:00-23:00,Saturday/Sunday/Stat Holidays 10:00-23:00")[5] == (10 * H, 23 * H)


def test_a_building_is_open_when_any_door_is_and_unknown_when_a_line_skips_the_day():
    early, late = {"regular": "M-F 0600-1700", "weekend": "Sat/Sun Secured"}, {"regular": "M-F 0600-2200", "weekend": "Sat 0600-1700, Sun Secured"}
    assert b.building_open([early, late], 0, 20 * H) is True
    assert b.building_open([early], 5, 12 * H) is False
    assert b.building_open([{"regular": "M-F 0600-1700", "weekend": None}], 5, 12 * H) is None
    assert b.building_open([], 0, 12 * H) is None


def test_a_study_place_keeps_its_own_hours_in_a_building_open_longer():
    rows = [{"regular": "M-F 0600-2200", "weekend": "Sat/Sun 0600-1900"}]
    assert not b.place_open({"attrs": {"BLDG_HRS": "M-F, 07:30-17:00"}}, rows, 5, 14 * H)
    assert b.place_open({}, rows, 5, 14 * H)


def test_the_year_built_is_the_first_of_the_buildings_own_part():
    engineering = ["Blocks A, B. C, D, and E: August 1968", "Block F: 1982", "Renovation and expansion: September 2016"]
    assert [b.year_built(x, engineering, "Engineering") for x in ("ENA", "ENF", "ENG")] == [1968, 1982, None]
    replaced = ["MacKimmie Block Original: September 1963", "MacKimmie Block Demolition: Summer 2020", "Hunter Student Commons Original: September 2022"]
    assert b.year_built("HNSC", replaced, "Hunter Student Commons") == 2022


def test_a_course_counts_its_halves_and_its_topics_but_a_topic_only_itself():
    runs = {("ENGL", "436.02"): {"Fall"}, ("ENGL", "436.03"): {"Winter"}, ("BMEN", "503"): {"Winter"}, ("ENGL", "43"): {"Spring"}}
    assert c.times(("ENGL", "436"), runs) == {"Fall", "Winter"}
    assert c.times(("ENGL", "436.02"), runs) == {"Fall"}
    assert c.times(("BMEN", "503B"), runs) == {"Winter"}
    assert c.times(("ENGL", "438"), runs) == set()


def section(nbr, component, capacity, number="201"):
    return {"classNbr": nbr, "subject": "ART", "number": number, "component": component, "capacity": capacity}


def seat(nbr, left, wait=0, reserved=()):
    return {"classNbr": nbr, "seatsLeft": left, "waitListed": wait, "reserved": list(reserved)}


def test_seats_are_the_lectures_and_never_the_tutorials_standing_in_for_them():
    got = c.full([section("1", "LEC", 50), section("2", "LEC", 30), section("3", "TUT", 25), section("4", "LEC", None, "301"), section("5", "TUT", 25, "301")],
                 [seat("1", 0, 7), seat("2", 4, reserved=[{}]), seat("3", 9), seat("4", None), seat("5", 5)])
    assert got == {("ART", "201"): {"size": 80, "left": 4, "wait": 7, "held": True}}


def test_a_class_is_on_from_its_start_up_to_its_end_in_the_weeks_it_runs():
    meets = {"days": "MoWe", "start": "12:30", "end": "13:45", "from": "2027-01-11", "to": "2027-04-13"}
    met = r.in_week(r.classes([{"component": "LEC", "enrolled": 84, "meetings": [meets, {**meets, "from": "2027-03-01"}, {"days": ""}]}, {"component": "LAB", "enrolled": 20, "meetings": [meets]}]))
    assert [r.on_at(met, d, t) for d, t in ((0, 750), (0, 824), (0, 825), (1, 750))] == [[84], [84], [], []]


def test_classes_fit_when_each_has_a_room_of_its_own():
    assert r.fits([30, 100], [40, 100, 20])
    assert not r.fits([90, 100], [40, 100, 20])
    assert not r.fits([5, 5], [40])


def test_gaps_run_to_the_next_time_many_classes_start():
    def at(start, end):
        return {"component": "LEC", "meetings": [{"days": "Mo", "start": start, "end": end}]}
    assert w.gaps([at("09:00", "09:50"), at("09:55", "10:45"), *[at("10:00", "11:45")] * 10]) == {10: 1}


def test_the_classroom_tools_words_on_wheelchairs():
    assert w.tool_says({"elevatorAccess": "Yes", "wheelchairAccessToFront": "Access in room", "wheelchairAccessToBack": "No access"}) is True
    assert w.tool_says({"elevatorAccess": "Yes", "wheelchairAccessToFront": "No access", "wheelchairAccessToBack": "No Access"}) is False
    assert w.tool_says({"elevatorAccess": "No", "wheelchairAccessToFront": "Access in room"}) is None  # a ground-floor room needs none
    assert w.tool_says({}) is None


def test_world_metres_go_back_to_the_latitude_and_longitude_they_came_from():
    from build_layout import to_world
    assert w.lat_lon(to_world([[51.0788, -114.1293]])[0]) == [51.0788, -114.1293]


def test_students_between_two_buildings_are_shared_out_by_the_seats_of_their_rooms():
    weight = np.array([[0, 0, 1000], [0, 0, 500], [1000, 500, 0]], float)  # A 100 seats, A 50 seats, B 10 seats
    moves = np.array([[0, 0, 0], [6, 0, 0], [30, 0, 9]], float)  # of B, C and A: 30 go from A to B, 6 from C, where no room is listed
    assert w.by_timetable(weight, np.array(["A", "A", "B"]), ["B", "C", "A"], moves).tolist() == [[0, 0, 20], [0, 0, 10], [0, 0, 0]]
