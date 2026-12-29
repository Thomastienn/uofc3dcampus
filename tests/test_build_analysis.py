import json
import sys
from datetime import date
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import analysis_buildings as b  # noqa: E402
import analysis_courses as c  # noqa: E402
import analysis_data as d  # noqa: E402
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
    met = r.in_week(r.classes([{"component": "LEC", "enrolled": 84, "meetings": [meets, {**meets, "from": "2027-03-01"}, {"days": ""}]}, {"component": "LAB", "enrolled": 20, "meetings": [meets]}]), date(2027, 2, 1))
    assert [r.on_at(met, day, t) for day, t in ((0, 750), (0, 824), (0, 825), (1, 750))] == [[84], [84], [], []]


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


@pytest.fixture
def held(tmp_path, monkeypatch):
    """A data folder with Winter and Spring 2027, and Summer whose enrolment is not read yet. One class in each, and a one-week one."""
    def put(name, what):
        (tmp_path / name).parent.mkdir(exist_ok=True)
        (tmp_path / name).write_text(json.dumps(what))

    for code, name, first, last in (("2273", "Spring 2027", "2027-05-03", "2027-06-15"), ("2271", "Winter 2027", "2027-01-11", "2027-04-13"), ("2275", "Summer 2027", "2027-06-28", "2027-08-11")):
        meets = {"days": "MoWe", "start": "10:00", "end": "10:50"}
        rows = [{**section("1", "LEC", 30), "enrolled": 20, "meetings": [{**meets, "from": first, "to": last}] * 2 + [{**meets, "from": last, "to": last}, {"days": ""}]}]
        put(f"sections/{code}.json", {"term": code, "termName": name, "fetchedAt": f"{first}T00:00:00+00:00", "sections": rows})
        if code != "2275":
            put(f"enrolment/{code}.json", {"sections": rows})
            put(f"seats/{code}.json", {"sections": [{**seat("1", 0, 3), "read": f"{first}T10:00:00+00:00"}]})
    put("offered.json", {"terms": {"2267": {"name": "Fall 2026", "courses": {"ART": ["203"]}}}})
    put("academic_dates.json", {"covers": ["2026-08-24", "2027-06-04"], "closures": [{"from": "2027-05-24", "name": "Victoria Day"}], "breaks": [{"from": "2027-02-14", "to": "2027-02-20"}]})
    monkeypatch.setattr(d, "DATA", tmp_path)
    return put


def on(monkeypatch, day):
    monkeypatch.setattr(d, "date", type("Day", (date,), {"today": classmethod(lambda cls: cls.fromisoformat(day))}))


def test_the_term_on_now_is_told_of_until_it_ends_then_the_next_whose_enrolment_is_read(held):
    assert [d.current(day).name for day in ("2026-12-26", "2027-04-13", "2027-04-14", "2027-07-01")] == ["Winter 2027", "Winter 2027", "Spring 2027", "Spring 2027"]


def test_a_later_term_is_picked_up_with_no_edit(held, monkeypatch):
    on(monkeypatch, "2027-05-10")
    seats = c.seats()
    assert [(f["label"], f["value"], f["asOf"]) for f in seats[:2]] == [("Courses with no seat left, Spring 2027", 1, "2027-05-03"), ("Names on wait lists, Spring 2027", 3, "2027-05-03")]
    assert c.offered([{"subject": "ART", "number": "201", "subjectName": "Art"}])[0]["asOf"] == "Fall 2026 to Summer 2027"
    rooms = [{"seats": s} for s in (20, 40, 80, 150, 300)]
    found, monday = r.week(rooms)
    assert monday == "May 31, 2027"  # the 24th is Victoria Day
    free = next(f for f in found if f["key"] == "free-1000")
    assert (free["value"], free["asOf"]) == ("Mon 3, Tue 5, Wed 3, Thu 5, Fri 5", "Spring 2027")


def test_nothing_is_said_of_free_rooms_in_a_week_that_may_hide_a_holiday_or_with_more_classes_than_rooms(held, monkeypatch):
    on(monkeypatch, "2027-05-10")
    found, monday = r.week([{"seats": 10}])
    assert monday is None and [f["key"] for f in found] == ["classrooms", "classroom-seats"]
    assert r.sample_week(d.current()) == date(2027, 5, 31)
    held("academic_dates.json", {"covers": ["2026-08-24", "2027-06-03"], "closures": [{"from": "2027-05-24"}], "breaks": []})
    assert r.sample_week(d.current()) is None


def test_no_seats_listed_yet_says_nothing_of_seats(held, monkeypatch):
    on(monkeypatch, "2027-05-10")
    held("seats/2273.json", {"sections": []})
    assert c.seats() == []
