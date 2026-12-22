import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_works import build, words  # noqa: E402
from fetch_city_permits import clean, kind, place, street, trade_permits  # noqa: E402

MANUAL = {
    "addresses": {"527 CAMPUS PL NW": {"codes": ["SS"], "why": "own"}, "402 COLLEGIATE BV NW": {"codes": ["MSC"], "why": "own"},
                  "444 COLLEGIATE BV NW": {"codes": ["ENA", "ENB"], "group": "Engineering", "why": "shared"},
                  "215 HASKAYNE PL NW": {"codes": ["MTH", "SH"], "group": "Business", "why": "shared", "alone": {"code": "SH", "before": "2020-02-01", "why": "new"}}},
    "permits": {"BP1": {"codes": ["ST"], "why": "names Science Theatres"}}, "rooms": {"BP1": ["ST 126"]}, "words": {"BP1": "Classroom ST 126 upgraded"}}


def permit(n, address, applied="2018-03-01T00:00:00.000", cost="1000", **more):
    row = {"permitnum": n, "originaladdress": address, "applieddate": applied, "estprojectcost": cost, "workclass": "Alteration",
           "permitclass": "5115 - University Of Calgary", "statuscurrent": "Completed", "description": "Interior alteration"} | more
    return clean(row) | place(n, address, applied, MANUAL) | {"kind": kind(row)}


def test_unit_and_address_are_split():
    assert street("#115A 424 COLLEGIATE BV NW") == ("115A", "424 COLLEGIATE BV NW")


def test_a_text_that_names_another_building_beats_the_address():
    assert permit("BP1", "527 CAMPUS PL NW")["codes"] == ["ST"]
    assert permit("BP2", "527 CAMPUS PL NW")["codes"] == ["SS"]


def test_a_shared_address_is_one_building_only_while_that_stood_alone():
    assert permit("BP3", "215 HASKAYNE PL NW", "2017-05-01")["codes"] == ["SH"]
    assert permit("BP4", "215 HASKAYNE PL NW", "2024-05-01")["codes"] == ["MTH", "SH"]


def test_an_address_off_campus_is_left_out():
    assert place("BP9", "10 ELSEWHERE ST NW", "2020-01-01", MANUAL) is None


def test_names_and_safety_texts_do_not_reach_the_record():
    p = permit("BP5", "527 CAMPUS PL NW", applicantname="SOMEONE", contractorname="SOMEONE", description="Fire alarm panel upgrade", workclass="Fire/ Security Alarm")
    assert "SOMEONE" not in str(p) and "larm" not in str(p) and p["description"] is None and p["withheld"]
    assert words(p, MANUAL) is None


def test_every_building_permit_is_counted_once():
    rows = [permit("BP1", "527 CAMPUS PL NW"), permit("BP2", "527 CAMPUS PL NW"), permit("BP6", "444 COLLEGIATE BV NW"),
            permit("BP7", "402 COLLEGIATE BV NW", description="Special event tents"), permit("BP8", "#180 402 COLLEGIATE BV NW")]
    out = build({"building": rows, "trades": [], "tenancy": []}, MANUAL, lambda code: {"MSC": {"180"}, "ST": {"126"}}.get(code, set()))
    n = {(place, f["key"]): f["value"] for place, fs in out.items() for f in fs}
    assert n[("campus", "permits")] == 5
    assert n[("ST", "permits")] + n[("SS", "permits")] + n[("MSC", "permits")] + n[("campus", "permits-engineering")] + n[("campus", "permits-events")] == 5
    assert n[("MSC 180", "room-works")] == n[("ST 126", "room-works")] == "2018"


def test_a_dropped_permit_is_counted_but_not_told_as_works():
    out = build({"building": [permit("BP2", "527 CAMPUS PL NW", statuscurrent="Cancelled")], "trades": [], "tenancy": []}, MANUAL, lambda _: set())
    assert [f["key"] for f in out["SS"]] == ["permits", "permits-cost"]


def test_trade_rows_become_one_permit_without_the_inspections():
    row = {"permitnum": "EP1", "originaladdress": "527 CAMPUS PL NW", "statuscurrent": "Completed", "issueddate": "2022-10-28T00:00", "completeddate": "2022-11-28T15:27", "outcome": "Not Acceptable"}
    got = trade_permits([row, row], "electrical", "issueddate", "completeddate", MANUAL)
    assert len(got) == 1 and got[0]["completed"] == "2022-11-28" and "outcome" not in got[0]
