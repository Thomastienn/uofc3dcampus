import collections
import json
import sys
from pathlib import Path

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
