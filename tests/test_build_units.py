import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_units import gone, page_text, places, said_once  # noqa: E402

PLANS = {"SB": {"33", "605"}}
CHEM = {"name": "Chemistry, department office", "building": "SB", "rooms": ["605"], "hours": "Monday to Friday 8:30am - 12:00pm and 1:00pm - 4:30pm", "url": "https://x.ucalgary.ca/chem"}
PHYS = {"name": "Physics, department office", "building": "SB", "rooms": ["605"], "hours": "Monday - Friday: 8:30 a.m. - 12 p.m., 1 p.m. - 4:30 p.m.", "url": "https://x.ucalgary.ca/phys"}
NMR = {"name": "Magnets", "building": "SB", "rooms": ["033", "032"], "instruments": {"033": ["NMR"], "032": ["EPR"]}, "url": "https://x.ucalgary.ca/nmr"}


def told(entries, place):
    return {f["key"]: f["value"] for f in places(entries, PLANS, "units", "Here")[place]}


def test_a_shared_room_names_all_its_units_and_says_shared_hours_once():
    assert told([CHEM, PHYS], "SB 605") == {"units": "Chemistry, department office; Physics, department office", "units-hours": CHEM["hours"]}


def test_hours_that_differ_name_whose_they_are():
    assert said_once([("A", "Monday - Friday"), ("B", "Monday - Thursday")]) == "A: Monday - Friday; B: Monday - Thursday"


def test_a_room_joins_the_plan_without_its_leading_zero_and_a_missing_one_stays_on_the_building():
    out = places([NMR], PLANS, "labs", "Here")
    assert set(out) == {"SB", "SB 33"}
    assert out["SB"][0]["value"] == "Magnets (033, 032)" and out["SB"][0]["note"] == "Not on our plan: 032."
    assert told([NMR], "SB 33")["instruments"] == "NMR"


def test_check_finds_what_a_page_no_longer_says():
    page = page_text("<p>Science B 605</p><p>Monday to Friday</p><p>8:30am -12:00pm and 1:00pm - 4:30pm</p>")
    assert gone(CHEM, page) == []
    assert gone({**CHEM, "rooms": ["60"]}, page) == ["60"]
    assert gone({**CHEM, "hours": "Monday to Friday 9am - 5pm"}, page) == ["Monday to Friday 9am - 5pm"]
