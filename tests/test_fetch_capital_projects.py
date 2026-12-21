import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from build_planned import spending  # noqa: E402
from fetch_capital_projects import motions, project_table, put_off  # noqa: E402

WRAPPED = """ ($ thousands)                       2023    Project to Date    Total Budget
Mackimmie Complex and Professional Faculties Building
                                      23,986      307,425      320,000
Redevelopment
Mathison Hall                         21,107       89,234       93,980

Mathison Hall
The project was done.
"""
HEADED = """                                   2026      Project to Date      Total Budget
 ($ thousands)

 Taylor Family Kinesiology Building   4,130      5,431      22,287

Text after.
"""


def test_the_project_table_joins_a_wrapped_name_and_is_in_dollars():
    assert project_table(WRAPPED) == [
        {"name": "Mackimmie Complex and Professional Faculties Building Redevelopment", "thisYear": 23986000, "toDate": 307425000, "budget": 320000000},
        {"name": "Mathison Hall", "thisYear": 21107000, "toDate": 89234000, "budget": 93980000}]


def test_a_blank_line_under_the_heading_is_not_the_end_of_the_table():
    assert [p["name"] for p in project_table(HEADED)] == ["Taylor Family Kinesiology Building"]
    assert project_table("no table here") == []


def test_maintenance_put_off_with_the_figure_for_the_year_before():
    assert put_off("an outstanding deferred maintenance\nbalance of $726.3 million (2025 - $810.6 million).") == (726300000, 810600000)
    assert put_off("deferred maintenance balance of nearly $450 million, however") == (450000000, None)
    assert put_off("nothing") == (None, None)


def test_only_motions_about_a_project_with_a_sum():
    text = ("That the Board of Governors approve the Hall Project budget, for a total cost of $14.9 million, as presented to the Board. "
            "That the Board of Governors approve the agenda as presented to the Board. ")
    assert len(motions(text)) == 1


def test_spending_takes_the_newest_report_and_keeps_the_years():
    reports = [{"year": y, "projects": [{"name": "Hall", "thisYear": n, "toDate": n, "budget": 5_000_000}]} for y, n in ((2025, 1_000_000), (2026, 2_500_000))]
    found = spending({"key": "hall", "name": "Hall", "reports": ["Hall"]}, reports)[0]
    assert found["value"] == "$2.5 million of $5 million" and found["series"][0]["points"] == [[2025, 1_000_000], [2026, 2_500_000]]
