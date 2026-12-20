import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_course_patterns as b  # noqa: E402


def meet(days, start, first="2026-09-01", last="2026-12-04"):
    return {"days": days, "start": start, "end": "23:00", "from": first, "to": last}


def section(*meetings, location=b.MAIN):
    return {"subject": "CPSC", "number": "231", "component": "LEC", "location": location, "meetings": list(meetings), "instructors": ["Some One"]}


def test_a_slot_is_the_whole_week_without_one_off_dates_or_times_not_set():
    assert b.slot_of(section(meet("Tu", "11:00"), meet("Fr", "09:00"), meet("MoWe", "09:00"), meet("MoWe", "09:00"))) == "MoWeFr 09:00, Tu 11:00"
    assert b.slot_of(section(meet("Sa", "08:30", "2026-09-26", "2026-09-26"), meet("ThFr", "00:00"), {"time": "TBA"})) == ""


def test_a_pattern_counts_main_campus_sections_and_keeps_no_name():
    mo = section(meet("Mo", "09:00"))
    assert b.pattern([mo, mo, section(meet("Tu", "09:00"), location="Web Based Course"), section({"time": "TBA"})]) == {("CPSC 231", "LEC"): {"Mo 09:00": 2}}


def test_the_guess_is_the_newest_slot_that_held_longest():
    assert b.guess([{"A": 5, "B": 1}]) == ("A", "first")
    assert b.guess([{"A": 1}, {"A": 1, "B": 9}]) == ("A", "both")
    assert b.guess([{"A": 3}, {"A": 3}, {"B": 1}]) == ("B", "latest")
    assert b.guess([{"A": 1}, {"B": 1}, {}]) == ("B", "older")
    # a tie: seen in the same terms, with as many sections
    assert b.rank([{"A": 2, "B": 2}, {"A": 1}], "A") != b.rank([{"A": 2, "B": 2}, {"A": 1}], "B")
    assert b.rank([{"A": 2, "B": 2}], "A") == b.rank([{"A": 2, "B": 2}], "B")


def test_a_term_is_guessed_from_earlier_ones_only_and_right_when_any_section_met_then():
    k, gone = ("CPSC 231", "LEC"), ("CPSC 599", "LEC")
    tested, again = b.replay({"Fall": {"Fall 2024": {k: {"A": 1}, gone: {"A": 1}}, "Fall 2025": {k: {"A": 1, "B": 4}}, "Fall 2026": {k: {"B": 1}}}})
    assert tested == {"LEC": {"first": {"Fall 2025": [1, 1]}, "both": {"Fall 2026": [0, 1]}}}
    assert again == {"LEC": [2, 4]}
