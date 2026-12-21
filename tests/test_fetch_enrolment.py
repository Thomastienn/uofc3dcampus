import collections
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_enrolment as fe  # noqa: E402

READ = "2026-12-12T00:12:41+00:00"
RESERVED = {"number": "1", "from": "2026/03/01", "to": "2026/06/25", "seats": "55", "description": "Restricted to 1st Year BComm Students Only"}
ACCT_217 = {"subject": "ACCT", "number": "217", "section": "01", "component": "LEC", "session": "Regular", "classNbr": "10890", "location": fe.MAIN, "meetings": [],
            "status": "Open", "capacity": 94, "enrolled": 79, "waitCapacity": 10, "waitListed": 0, "seatsLeft": 15, "reserved": [RESERVED], "page": {}}
# taught with ACCT 341 T01 and T03: the page's main numbers are the three's together
ACCT_341_T02 = {**ACCT_217, "number": "341", "section": "T02", "component": "TUT", "classNbr": "11035", "status": "Wait List",
                "capacity": 195, "enrolled": 179, "waitCapacity": 15, "waitListed": 5, "seatsLeft": 16, "reserved": [], "page": {
                    "CLASS_NAME$0": "ACCT 341-T01 TUT (10388)", "DERIVED_CLS_CMB_ENRL_TOT$0": "60", "DERIVED_CLS_CMB_WAIT_TOT$0": "3",
                    "CLASS_NAME$1": "ACCT 341-T02 TUT (11035)", "DERIVED_CLS_CMB_ENRL_TOT$1": "60", "DERIVED_CLS_CMB_WAIT_TOT$1": "2",
                    "CLASS_NAME$2": "ACCT 341-T03 TUT (15136)", "DERIVED_CLS_CMB_ENRL_TOT$2": "59", "DERIVED_CLS_CMB_WAIT_TOT$2": "0"}}


def test_seats_of_a_class_on_its_own():
    assert fe.seats(ACCT_217, READ) == {"classNbr": "10890", "status": "Open", "seatsLeft": 15, "waitListed": 0, "waitCapacity": 10, "reserved": [RESERVED], "read": READ}


def test_a_combined_class_gets_its_own_line_and_none_of_the_groups_numbers():
    assert fe.seats(ACCT_341_T02, READ) == {"classNbr": "11035", "status": "Wait List", "seatsLeft": None, "waitListed": 2, "waitCapacity": None, "reserved": [], "read": READ}
    slim = fe.slim(ACCT_341_T02)
    assert (slim["enrolled"], slim["capacity"]) == (60, None)


def test_a_number_the_page_does_not_state_is_null_not_0():
    d = fe.detail({"SSR_CLS_DTL_WRK_WAIT_TOT": "0"})
    assert (d["waitListed"], d["waitCapacity"], d["seatsLeft"], d["reserved"]) == (0, None, None, [])


def test_merge_keeps_the_seats_out_of_the_file_the_browser_fetches(tmp_path, monkeypatch):
    for name in ("RAW", "OUT", "SEATS"):
        monkeypatch.setattr(fe, name, tmp_path / name)
    monkeypatch.setattr(fe.F, "OUT", tmp_path)
    (tmp_path / "2271.json").write_text('{"termName": "Winter 2027"}')
    (tmp_path / "RAW/2271").mkdir(parents=True)
    (tmp_path / "RAW/2271/ACCT.json").write_text(json.dumps({"fetchedAt": READ, "subject": "ACCT", "sections": [ACCT_217, ACCT_341_T02]}))
    fe.merge("2271", collections.Counter(ACCT=2), [])
    busy, seats = (json.loads((tmp_path / d / "2271.json").read_text())["sections"] for d in ("OUT", "SEATS"))
    assert [set(s) for s in busy] == [set(fe.SLIM)] * 2
    assert [(s["classNbr"], s["waitListed"], s["read"]) for s in seats] == [("10890", 0, READ), ("11035", 2, READ)]


def test_a_combined_class_whose_line_states_no_number_is_null():
    bare = {**ACCT_341_T02, "page": {"CLASS_NAME$0": "ACCT 341-T02 TUT (11035)"}}  # fields() drops an empty cell
    assert fe.slim(bare)["enrolled"] is None and fe.seats(bare, READ)["waitListed"] is None


def run_main(tmp_path, monkeypatch, fetch):
    """main() for ACCT, two sections listed -> its exit code and data/enrolment's sections."""
    for name in ("RAW", "OUT", "SEATS"):
        monkeypatch.setattr(fe, name, tmp_path / name)
    monkeypatch.setattr(fe.F, "OUT", tmp_path)
    (tmp_path / "2271.json").write_text(json.dumps({"termName": "Winter 2027", "sections": [ACCT_217, ACCT_341_T02]}))
    monkeypatch.setattr(fe, "fetch", fetch)
    monkeypatch.setattr(sys, "argv", ["fetch_enrolment.py", "2271"])
    with pytest.raises(SystemExit) as stop:
        fe.main()
    out = tmp_path / "OUT/2271.json"
    return stop.value.code, json.loads(out.read_text())["sections"] if out.exists() else None


def test_a_subject_saved_with_fewer_sections_still_fails_the_next_run(tmp_path, monkeypatch):
    asked = []
    fetch = lambda subject, term: asked.append(subject) or [ACCT_217]  # noqa: E731
    first, second = (run_main(tmp_path, monkeypatch, fetch) for _ in range(2))
    assert first[0] == second[0] == 1 and len(second[1]) == 1
    assert asked == ["ACCT"]  # and it is not read again


def test_a_run_where_every_subject_fails_writes_nothing_and_says_so(tmp_path, monkeypatch, capsys):
    def fetch(subject, term):
        raise OSError("down")
    assert run_main(tmp_path, monkeypatch, fetch) == (1, None)
    assert "failed: ['ACCT']" in capsys.readouterr().out


def test_an_error_page_is_no_empty_subject(monkeypatch):
    monkeypatch.setattr(fe, "searches", lambda subject, term: [(None, "<title>Sign in</title>")])
    with pytest.raises(AssertionError, match="ACCT"):
        fe.fetch("ACCT", "2271")
