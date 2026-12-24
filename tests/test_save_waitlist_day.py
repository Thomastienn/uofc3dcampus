import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import save_waitlist_day as sw  # noqa: E402

NOON = datetime(2027, 1, 11, 19, 0, tzinfo=timezone.utc)


@pytest.mark.parametrize("utc, day", [
    ((2027, 1, 9, 19), None),
    ((2027, 1, 10, 19), date(2027, 1, 10)),
    ((2027, 1, 11, 19), date(2027, 1, 11)),
    ((2027, 1, 22, 19), date(2027, 1, 22)),
    ((2027, 1, 23, 19), None),
    ((2026, 1, 15, 19), None),
    ((2028, 1, 15, 19), None),
    # past midnight in UTC, still the evening before in Calgary
    ((2027, 1, 10, 2), None),
    ((2027, 1, 12, 2), date(2027, 1, 11)),
    ((2027, 1, 23, 2), date(2027, 1, 22)),
])
def test_the_day_is_calgarys_and_inside_the_window(utc, day):
    assert sw.day(datetime(*utc, tzinfo=timezone.utc)) == day


def section(nbr, waiting, read="2027-01-11T19:30:00+00:00"):
    return {"classNbr": nbr, "waitListed": waiting, "read": read}


@pytest.fixture
def attempt(tmp_path, monkeypatch):
    """attempt(sections read) -> (exit code, scripts run, the day's file); sections 1 and 2 are listed, 3 is on another campus."""
    monkeypatch.setattr(sw.F, "OUT", tmp_path / "sections")
    monkeypatch.setattr(sw.E, "SEATS", tmp_path / "seats")
    monkeypatch.setattr(sw.E, "now", lambda: "2027-01-11T19:00:00+00:00")
    monkeypatch.setattr(sys, "argv", ["save_waitlist_day.py", str(tmp_path / "branch")])
    for d in ("sections", "seats"):
        (tmp_path / d).mkdir()
    (tmp_path / "sections/2271.json").write_text(json.dumps({"sections": [
        {"classNbr": n, "subject": "STST", "location": where} for n, where in (("1", sw.E.MAIN), ("2", sw.E.MAIN), ("3", "Online"))]}))

    def go(read, now=NOON):
        ran = []

        def run(script, *args, seconds):
            ran.append(script)
            if script == "fetch_enrolment.py" and read is not None:
                (tmp_path / "seats/2271.json").write_text(json.dumps({"sections": read}))
        monkeypatch.setattr(sw, "run", run)
        code = sw.main(now)
        file = tmp_path / "branch/seats/2271/2027-01-11.json"
        return code, ran, json.loads(file.read_text()) if file.exists() else None
    return go


def test_a_complete_day_is_read_once(attempt):
    code, ran, file = attempt([section("1", 4), section("2", 0)])
    assert (code, ran, file["missing"], file["day"]) == (0, ["fetch_sections.py", "fetch_enrolment.py"], [], "2027-01-11")
    assert attempt([section("1", 9)]) == (0, [], file)


def test_a_partial_day_is_saved_fails_and_is_filled_by_the_next_run(attempt):
    code, _, file = attempt([section("1", 4)])
    assert (code, file["missing"], len(file["sections"])) == (1, ["2"], 1)
    code, _, file = attempt([section("1", 9), section("2", 5)])
    assert (code, file["missing"]) == (0, [])
    assert {s["classNbr"]: s["waitListed"] for s in file["sections"]} == {"1": 4, "2": 5}  # the first reading stays


def test_old_numbers_from_git_are_never_saved_as_todays(attempt, tmp_path):
    (tmp_path / "seats/2271.json").write_text(json.dumps({"sections": [section("1", 4, "2026-12-19T15:49:01+00:00")]}))
    code, _, file = attempt(None)
    assert (code, file) == (1, None)


def test_outside_the_window_nothing_is_read(attempt):
    assert attempt([section("1", 4)], datetime(2027, 1, 9, 19, tzinfo=timezone.utc)) == (0, [], None)


def test_a_fetcher_that_takes_too_long_is_stopped_and_the_day_goes_on(monkeypatch, capsys):
    def slow(*_, timeout):
        raise sw.subprocess.TimeoutExpired("x", timeout)
    monkeypatch.setattr(sw.subprocess, "run", slow)
    sw.run("fetch_enrolment.py", seconds=5)
    assert "stopped after 5 s" in capsys.readouterr().out
