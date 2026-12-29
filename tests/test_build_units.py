import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_units  # noqa: E402
from build_units import places, said_once  # noqa: E402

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


def test_a_room_that_changed_on_its_page_reaches_the_file_with_its_day(tmp_path, monkeypatch):
    (tmp_path / "findings").mkdir()
    (tmp_path / "manual.json").write_text(json.dumps({"read": "2026-12-21", "units": [CHEM, PHYS], "labs": [NMR]}))
    (tmp_path / "facts.json").write_text(json.dumps({"pages": {
        CHEM["url"]: {"read": "2027-01-05", "claims": {"SB 605": {"now": "710", "since": "2027-01-05"}}},
        NMR["url"]: {"read": "2026-12-29", "claims": {"SB 033": {"now": "34"}, "SB 032": {"gone": "2027-01-05"}}}}}))
    monkeypatch.setattr(build_units, "MANUAL", tmp_path / "manual.json")
    monkeypatch.setattr(build_units.page_facts, "OUT", tmp_path / "facts.json")
    monkeypatch.setattr(build_units.plan_rooms, "plans", lambda: {"SB": {"33", "34", "605", "710"}})
    monkeypatch.setattr(build_units.findings, "DATA", tmp_path)
    monkeypatch.setattr(build_units.findings, "buildings", lambda: {"SB"})
    build_units.main()
    units, labs = (json.loads((tmp_path / "findings" / f"{t}.json").read_text()) for t in ("units", "labs"))
    assert units["places"]["SB 710"][0]["value"] == CHEM["name"] and units["places"]["SB 605"][0]["value"] == PHYS["name"]
    assert {s["url"]: s["read"] for s in units["sources"].values()} == {CHEM["url"]: "2027-01-05", PHYS["url"]: "2026-12-21"}
    assert {f["key"]: f["value"] for f in labs["places"]["SB 34"]}["instruments"] == "NMR"
    assert [(s["read"], s["changed"]) for s in labs["sources"].values()] == [("2026-12-29", "2027-01-05")]
