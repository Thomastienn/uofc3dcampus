import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from places_list import study_places  # noqa: E402


def row(room, location="", notes=None, availability="All Students"):
    return {"attributes": {"ROOM": room, "LOCATION": location, "NOTES": notes, "AVAILABILITY": availability}, "geometry": {"y": 51.0, "x": -114.0}}


def test_study_places_splits_room_reads_level_and_skips_limited_rows():
    at = ("ll", 51.0, -114.0, "study")
    rows = [row("SS 103 ", "Floor 1"), row("MS 12", "Lower Level", " Open area "), row("ZZ 9", "Floor 2"), row("SS"), row(None, None, "Hallway"),
            row("SS 200", "Floor 2", availability="All Students (swipe card)")]
    got = study_places(rows, {"SS", "MS"})
    assert [entry for entry, _ in got] == [
        ("Arts Student Lounge", "study", "SS", "1", "103", at, "study"),  # named by hand
        ("Open area", "study", "MS", "B1", "12", at, "study"),
        ("Study space", "study", None, "2", None, at, "study"),  # no building of ours: its room says nothing
        ("Study space", "study", "SS", None, None, at, "study"),
        ("Hallway", "study", None, None, None, at, "study")]
    assert [a for _, a in got] == [r["attributes"] for r in rows[:5]]
