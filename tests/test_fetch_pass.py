import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_pass as fp  # noqa: E402

HEAD = "PASS Schedule – Fall 2026\nUnless otherwise stated, students in any lecture can attend PASS.\n\n   Course      Session Day      Session Time     Location\n\n"
FOOT = "\n\nSession times may be changed at short notice due to rescheduling for a midterm\nreview. Please check in with your PASS leader.\n\n    Page 4 of 4\n\f"


@pytest.mark.parametrize("times, start, end", [
    ("12:00 PM – 12:50 PM", "12:00", "12:50"),
    ("12:00PM – 12:50 PM", "12:00", "12:50"),
    ("3:00PM – 3:50PM", "15:00", "15:50"),
    ("10:00 PM - 10:50 PM", "22:00", "22:50"),  # odd, and kept
    ("11:00 AM -11:50 AM", "11:00", "11:50"),
    ("12:30 PM– 1:45 PM", "12:30", "13:45"),
    ("2:00 PM – 2:50 AM", "14:00", "02:50"),  # odd, and kept
    ("12:05 AM — 1:00 AM", "00:05", "01:00")])
def test_times_as_the_pdf_writes_them(times, start, end):
    row = fp.read_row(f"CHEM 203      Friday      {times}     SA 235")
    assert (row["start"], row["end"], row["only"]) == (start, end, None)
    assert row["printed"] == ["CHEM 203", "Friday", times, "SA 235"]


def test_who_a_session_is_for():
    row = fp.read_row("ECON 301 (LEC 01)   Wednesday                 2:00 PM – 2:50 PM     ENA 235")
    assert (row["subject"], row["number"], row["only"], row["building"], row["room"]) == ("ECON", "301", "LEC 01", "ENA", "235")
    assert fp.read_row("MATH 211 (non-Engineers)    Monday   2:00 PM – 2:50 PM   ST 27A")["only"] == "non-Engineers"


@pytest.mark.parametrize("line", [
    "CHEM 203      Friday      TBA     SA 235",
    "CHEM 203      Friday      13:00 PM – 1:50 PM     SA 235",
    "CHEM 203      Fridays     1:00 PM – 1:50 PM     SA 235",
    "CHEM 203                  1:00 PM – 1:50 PM     SA 235",
    "CHEM 203      Friday      1:00 PM – 1:50 PM",
    "CHEM 203      Friday      1:00 PM – 1:50 PM     SA 235     Ada Example",  # a leader's name
    "(non-Engineers)"])  # a cell on two lines
def test_a_bad_row_stops_the_read(line):
    good = "CHEM 201      Monday      12:00 PM – 12:50 PM     SA 243\n"
    with pytest.raises(ValueError, match="not a session"):
        fp.read(HEAD + good + line + FOOT)


def test_a_row_outside_the_table_is_not_lost():
    late = "CHEM 201      Monday      12:00 PM – 12:50 PM     SA 243"
    assert len(fp.read(HEAD + late + "\n\n   Page 1 of 4\n\f  Course    Session Day   Session Time   Location\n" + late + FOOT + late)[1]) == 3


def test_the_page_links_one_schedule():
    a = '<a class="btn" href="/teams/23/{}.pdf"\n role="button">PASS Schedule</a>'
    assert fp.schedule(a.format("F26-PASS") + '<a href="/tips.pdf">Tips</a>') == "https://ucalgary.ca/teams/23/F26-PASS.pdf"
    for page in ("", a.format("F26-PASS") + a.format("W27-PASS")):
        with pytest.raises(ValueError, match="PASS schedules"):
            fp.schedule(page)


TERMS = [{"name": "Fall 2026", "exams": ["2026-12-08", "2026-12-18"]}, {"name": "Winter 2027", "exams": ["2027-04-16", "2027-04-27"]}]


@pytest.mark.parametrize("held, new, today, left", [
    (["Fall 2026"], "Winter 2027", "2026-12-01", ["Fall 2026", "Winter 2027"]),  # out mid-term: the current one stays
    (["Fall 2026"], "Winter 2027", "2026-12-18", ["Fall 2026", "Winter 2027"]),
    (["Fall 2026", "Winter 2027"], "Winter 2027", "2026-12-19", ["Winter 2027"]),
    (["Winter 2027"], "Fall 2026", "2026-12-01", ["Fall 2026", "Winter 2027"]),
    (["Fall 2026"], "Fall 2026", "2027-01-05", ["Fall 2026"]),  # over, but the newest there is
    (["Fall 2025"], "Fall 2026", "2026-12-01", ["Fall 2026"]),  # a term the dates no longer have
    ([], "Fall 2026", "2026-09-01", ["Fall 2026"])])
def test_which_schedules_stay(held, new, today, left):
    kept = fp.keep([{"term": t, "read": "before"} for t in held], {"term": new, "read": "now"}, TERMS, today)
    assert kept == [{"term": t, "read": "now" if t == new else "before"} for t in left]


def test_a_second_run_changes_only_the_day_until_the_page_links_a_new_schedule(tmp_path, monkeypatch, capsys):
    row = "CHEM 201      Monday      12:00 PM – 12:50 PM     SA 243"
    web = {"pdf": "F26", "text": HEAD + row + FOOT}
    built = []
    monkeypatch.setattr(fp, "OUT", tmp_path / "pass.json")
    monkeypatch.setattr(fp, "DATES", tmp_path / "academic_dates.json")
    fp.DATES.write_text(json.dumps({"terms": [{"name": "Fall 2026", "exams": ["", "9999-12-31"]}]}))  # Fall is never over
    monkeypatch.setattr(fp, "get", lambda url: f'<a href="/{web["pdf"]}.pdf">PASS Schedule</a>'.encode() if url == fp.URL else b"pdf")
    monkeypatch.setattr(fp, "poppler", lambda pdf, command, *_: web["text"] if command == "pdftotext" else "ModDate:        2026-09-08T10:00:00-06\n")
    monkeypatch.setattr(fp.time, "sleep", lambda s: None)
    monkeypatch.setattr(fp, "build_sources", lambda: built.append(1))
    fp.main()
    first = json.loads(fp.OUT.read_text())
    fp.OUT.write_text(json.dumps({**first, "schedules": [{**first["schedules"][0], "fetched": "2026-09-10"}]}))
    capsys.readouterr()
    fp.main()
    assert capsys.readouterr().out == "held: Fall 2026\nThe page still links the Fall 2026 schedule we hold, read 2026-09-10: only the day changed\n"
    assert json.loads(fp.OUT.read_text()) == first and len(built) == 2
    web.update(pdf="W27", text=web["text"].replace("Fall 2026", "Winter 2027"))
    fp.main()
    now, ahead = json.loads(fp.OUT.read_text())["schedules"]
    assert now == first["schedules"][0]
    assert ahead["term"] == "Winter 2027" and ahead["pdf"].endswith("/W27.pdf") and len(built) == 3


def test_the_committed_file():
    schedules = json.loads(fp.OUT.read_text())["schedules"]
    courses = {(c["subject"], c["number"]) for c in json.loads((fp.OUT.parent / "courses.json").read_text())["courses"]}
    assert schedules and len({doc["term"] for doc in schedules}) == len(schedules)
    for doc in schedules:
        assert doc["pdf"].endswith(".pdf") and doc["sessions"]
        unknown = [r for r in doc["sessions"] if (r["subject"], r["number"]) not in courses]
        assert len(unknown) <= len(doc["sessions"]) * 0.1, unknown  # the catalog is read on other days
        for r in doc["sessions"]:
            assert fp.read_row("   ".join(r["printed"])) == r  # nothing beside the four cells
            assert (fp.OUT.parent / f"{r['building']}.json").exists(), r
