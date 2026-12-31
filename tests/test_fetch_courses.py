import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_courses as fc  # noqa: E402


def test_a_catalog_short_of_its_own_total_stops(monkeypatch):
    pages = [{"data": [1] * 500, "listLength": 6000}, {"data": []}]  # a third request would fail
    monkeypatch.setattr(fc, "page", lambda skip, today: pages.pop(0))
    monkeypatch.setattr(fc.time, "sleep", lambda s: None)
    with pytest.raises(AssertionError, match="500 of 6000"):
        fc.fetch()


def test_a_subjects_name_is_plain_text():
    row = {k: "" for k in ("sisId", "code", "subjectCode", "courseNumber", "longName", "name", "description", "career", "college", "departments", "catalogPrint", "effectiveStartDate")}
    course = row | {"credits": {"creditHours": {}}, "components": [], "customFields": {"w3rO8": "<p>ANME - Ancient &amp; Medieval History</p>"}}
    assert fc.slim(course)["subjectName"] == "Ancient & Medieval History"
