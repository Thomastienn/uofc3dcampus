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
