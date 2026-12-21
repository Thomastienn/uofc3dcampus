import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_caltracs import junction_counts, road_days, study  # noqa: E402
from build_counts import full_days, hours_counted, junction_day, licence_findings, openings, remark, road_findings, road_name, words  # noqa: E402
from fetch_counts import ADDRESS, oval_figures, volume_row  # noqa: E402


def quarter(at, **counts):
    return {"study_Id": 1, "study_Date": f"2014-09-10T{at}:00", "device_Id": "Pat", **counts}


def test_junction_totals_and_no_counter_name():
    got = junction_counts([quarter("07:15", north_left=1, west_ped=3), quarter("07:00", north_straight=2, east_bike=1, south_truck=4, north_left=None)])
    assert got == {"turns": {"north_left": 1, "north_straight": 2, "south_truck": 4, "east_bike": 1, "west_ped": 3},
                   "quarters": [["07:00", 2, 4, 0, 1], ["07:15", 1, 0, 3, 0]]}
    listed = {"id": 1, "studyDate": "2014-09-10T00:00:00", "studyType": "6 Hour", "updatedBy": "Pat", "comment": " ", "weather": None, "temperature": "4.0", "speedLimitDscrn": None}
    assert study(listed) == {"id": 1, "date": "2014-09-10", "studyType": "6 Hour", "temperature": "4.0"}


def test_a_zero_beside_other_counts_is_not_known():
    day = {"date": "1986-02-13", "quarters": [["07:00", 100, 0, 0, 0], ["07:15", 50, 0, 0, 5]]}
    f = junction_day(day)
    assert f["value"] == "on foot not known, 5 bikes, 150 vehicles" and f["asOf"] == "1986-02-13"
    assert f["note"] == "Counted 7:00 to 7:30." and f["label"] == "Counted in 0.5 hours of one day"


def test_hours_and_the_citys_remark():
    assert hours_counted(["07:00", "07:15", "11:00"]) == ("7:00 to 7:30 and 11:00 to 11:15", 0.75)
    assert remark([None, "University not in session. Pedestrian age breakdown available by calling 311.\n"]) == ' The City noted: "University not in session".'
    assert remark(["Pedestrian age breakdown available by calling 311."]) == ""


def road(direction, *days):
    rows = [{"study_Date": f"{day}T{q // 4:02}:{q % 4 * 15:02}:00", "volume": n} for day, first, last, n in days for q in range(first, last)]
    return {"direction": direction, "studies": [{"date": days[0][0], "days": road_days(rows)}]}


def test_a_long_road_study_is_never_one_total():
    over_midnight = road("N", ("2014-10-06", 48, 96, 1), ("2014-10-07", 0, 48, 2))["studies"][0]
    assert full_days(over_midnight) == [("2014-10-06", 144)]
    week = road("N", ("2009-09-28", 40, 96, 1), ("2009-09-29", 0, 96, 1), ("2009-09-30", 0, 96, 2), ("2009-10-01", 0, 40, 1))["studies"][0]
    assert full_days(week) == [("2009-09-29", 96), ("2009-09-30", 192)]


def test_road_days_add_both_ways_only_when_both_were_counted():
    a, b = road("E", ("2017-05-08", 0, 96, 1), ("2017-05-09", 0, 96, 1)), road("W", ("2017-05-08", 0, 96, 2))
    assert [(f["asOf"], f["value"], f["note"]) for f in road_findings([a, b])] == [
        ("2017-05-08", 288, "Eastbound 96; westbound 192."), ("2017-05-09", 96, "Only eastbound was counted.")]


def test_names_in_plain_words():
    assert road_name("E of the intersection 24 AV NW & UPTON PL NW") == "East of 24 Avenue NW and Upton Place NW"
    assert words("CROWCHILD TR NW & 32 AV NW") == "Crowchild Trail NW and 32 Avenue NW"


def test_licences_leave_out_the_shared_system_day():
    rows = [{"tradename": n, "first_iss_dt": d} for n, d in (("OLD", "2001-06-01T00:00"), ("B", "2024-08-27T00:00"), ("C", "2025-03-28T00:00"))]
    count, newest = licence_findings(rows, "2026-12-21")
    assert count["value"] == 3 and newest["value"] == "C (March 2025); B (August 2024)"
    assert openings(rows, "2026-12-21")["series"] == [{"points": [[2024, 1], [2025, 1]]}]
    assert ADDRESS.search("#291 402 COLLEGIATE BV NW") and not ADDRESS.search("3953 UNIVERSITY AV NW")


def test_open_data_rows_and_report_figures():
    r = volume_row({"section_name": "24AVN2", "volume": "11000.0", "year": "2022", "multilinestring": {"coordinates": [[[-114.1, 51.0]]]}}, 2022, "multilinestring")
    assert r == {"year": 2022, "name": "24AVN2", "volume": 11000, "line": [[51.0, -114.1]]}
    assert oval_figures("<b>31,711</b> public skating admissions <b>550,000</b> recorded entries") == {"recordedEntries": 550000, "skatingAdmissions": 31711}
