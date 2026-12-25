import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_transit_timetable as ft  # noqa: E402

DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


def service(name, first, last, on):
    return {"service_id": name, "start_date": first, "end_date": last, **{d: str(int(d in on)) for d in DAYS}}


def test_a_holiday_runs_what_calendar_dates_says():
    days = ft.service_days([service("wk", "20261224", "20261228", DAYS[:5]), service("sun", "20261224", "20261228", DAYS[6:])],
                           [{"service_id": "wk", "date": "20261225", "exception_type": "2"}, {"service_id": "sun", "date": "20261225", "exception_type": "1"}])
    assert days == {date(2026, 12, 24): {"wk"}, date(2026, 12, 25): {"sun"}, date(2026, 12, 26): set(), date(2026, 12, 27): {"sun"}, date(2026, 12, 28): {"wk"}}


def test_days_that_run_alike_share_a_letter_and_lines_share_lists():
    days = {1: {"wk"}, 2: {"wk", "fri"}, 3: {"sun"}, 4: {"wk"}}
    letters, lines = ft.by_day([{"ref": "9", "calls": [("wk", 500), ("wk", 480), ("fri", 1470)]}, {"ref": "8", "calls": [("wk", 490)]}], days)
    assert letters == "abca"
    assert lines == [{"ref": "9", "times": {"a": [480, 500], "b": [480, 500, 1470]}}, {"ref": "8", "times": {"ab": [490]}}]


def test_times_past_midnight_stay_with_their_day():
    assert [ft.minutes(t) for t in ("05:38:00", " 25:37:00", "7:00:31")] == [338, 1537, 421]
