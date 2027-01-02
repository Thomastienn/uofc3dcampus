import collections
import datetime
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_enrolment as be  # noqa: E402
import fetch_seats as fs  # noqa: E402

E = fs.E
NOW = datetime.datetime.now(datetime.timezone.utc)
AGO = lambda hours: (NOW - datetime.timedelta(hours=hours)).isoformat(timespec="seconds")  # noqa: E731
DAY = lambda days: (NOW.date() + datetime.timedelta(days=days)).isoformat()  # noqa: E731


def section(subject, nbr, start=5, end=90):
    return {"subject": subject, "number": "201", "section": "01", "component": "LEC", "session": "Regular", "classNbr": nbr, "location": E.MAIN,
            "meetings": [{"from": DAY(start), "to": DAY(end)}], "status": "Open", "capacity": 9, "enrolled": 2, "waitCapacity": 0, "waitListed": 0, "seatsLeft": 7, "reserved": [], "page": {}}


def test_seats_are_read_more_often_around_the_start_of_a_term():
    first = datetime.date(2027, 1, 11)
    rows = [{"session": "Regular", "meetings": [{"from": "2027-01-11"}]}] * 2 + [{"session": "Regular", "meetings": [{"from": "2027-02-22"}]}]
    at = lambda days: fs.hours(rows, first + datetime.timedelta(days=days))  # noqa: E731
    assert [at(-22), at(-21), at(0), at(14), at(15)] == [fs.USUAL, fs.NEAR, fs.NEAR, fs.NEAR, fs.USUAL]
    assert fs.hours([{"session": "Regular", "meetings": []}], first) == fs.USUAL


def test_due_subjects_come_oldest_first_and_fresh_ones_not_at_all():
    want = collections.Counter(ACCT=5, CHEM=9, MATH=2, NEW=1)
    assert fs.due({"ACCT": AGO(7), "CHEM": AGO(30), "MATH": AGO(1)}, want, NOW, 6) == ["NEW", "CHEM", "ACCT"]


def test_a_subject_that_fails_keeps_its_last_file_and_the_others_are_read(tmp_path, monkeypatch):
    sections, out = tmp_path / "sections", tmp_path / "branch"
    for d in (sections, out / "2271", out / "2267"):
        d.mkdir(parents=True)
    (sections / "2271.json").write_text(json.dumps({"termName": "Winter 2027", "sections": [section("ACCT", "1"), section("CHEM", "2")]}))
    (sections / "2267.json").write_text(json.dumps({"termName": "Fall 2026", "sections": [section("ACCT", "3", -120, -20)]}))
    old = json.dumps(E.public({"subject": "ACCT", "fetchedAt": AGO(48), "sections": [section("ACCT", "1")]}))
    for name in ("2271/ACCT", "2271/GONE", "2267/ACCT"):
        (out / f"{name}.json").write_text(old)
    monkeypatch.setattr(fs.F, "OUT", sections)
    monkeypatch.setattr(E, "OUT", tmp_path / "enrolment")
    monkeypatch.setattr(E, "SEATS", tmp_path / "seats")

    def fetch(subject, term):
        if subject == "ACCT":
            raise OSError("down")
        return [section(subject, "2")]
    monkeypatch.setattr(E, "fetch", fetch)
    fs.main(str(out))
    assert sorted(str(p.relative_to(out)) for p in out.rglob("*.json")) == ["2271/ACCT.json", "2271/CHEM.json"]
    assert (out / "2271/ACCT.json").read_text() == old

    be.build("2271", out)  # what the daily refresh makes of it
    busy, seats = (json.loads((tmp_path / d / "2271.json").read_text()) for d in ("enrolment", "seats"))
    assert (busy["from"], busy["subjects"], busy["subjectsOf"]) == (AGO(48), 2, 2)
    assert [(s["classNbr"], s["seatsLeft"]) for s in seats["sections"]] == [("1", 7), ("2", 7)]
    assert "seatsLeft" not in busy["sections"][0]

    (out / "2271/CHEM.json").unlink()
    with pytest.raises(AssertionError, match="1 of the 2 subjects of 2271: CHEM"):
        be.build("2271", out)


def test_subjects_that_always_fail_do_not_hold_back_the_rest(tmp_path, monkeypatch):
    bad = [f"A{c}" for c in "BCDEF"]
    rows = [section(s, s) for s in [*bad, *(f"Z{c}" for c in "ABCDEFGHIJKL")]]

    def fetch(subject, term):
        assert subject not in bad
        return [section(subject, subject)]
    monkeypatch.setattr(E, "fetch", fetch)
    fs.read_term(tmp_path / "2271", "2271", rows, (), NOW, fs.time.monotonic() + 60)
    assert len(list((tmp_path / "2271").glob("*.json"))) == 12
    monkeypatch.setattr(E, "fetch", lambda subject, term: asked.append(subject))  # the site is down: no rows
    asked = []
    fs.read_term(tmp_path / "2273", "2273", rows, (), NOW, fs.time.monotonic() + 60)
    assert fs.DOWN <= len(asked) < fs.DOWN + E.Pace.MOST


def test_a_subject_new_in_the_class_list_is_named_and_holds_back_no_other(tmp_path, monkeypatch, capsys):
    rows = [section(f"Z{c}", c) for c in "ABCDEFGHIJ"]
    (tmp_path / "2271.json").write_text(json.dumps({"termName": "Winter 2027", "sections": rows}))
    (tmp_path / "branch/2271").mkdir(parents=True)
    for s in rows[1:]:
        (tmp_path / f"branch/2271/{s['subject']}.json").write_text(json.dumps(E.public({"subject": s["subject"], "fetchedAt": AGO(1), "sections": [s]})))
    monkeypatch.setattr(fs.F, "OUT", tmp_path)
    monkeypatch.setattr(E, "OUT", tmp_path / "enrolment")
    monkeypatch.setattr(E, "SEATS", tmp_path / "seats")
    be.build("2271", tmp_path / "branch")
    assert json.loads((tmp_path / "enrolment/2271.json").read_text())["subjects"] == 9
    assert "NOTE: " in (said := capsys.readouterr().out) and "2271: ZA" in said
