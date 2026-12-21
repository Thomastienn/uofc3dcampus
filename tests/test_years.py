import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from build_environment import weather  # noqa: E402
from build_people_and_money import latest, named  # noqa: E402
from fetch_environment import generation, hourly_mean, species  # noqa: E402
from fetch_university_numbers import deferred  # noqa: E402


def topic(name):
    return json.loads((ROOT / "data" / "findings" / f"{name}.json").read_text())


def finding(name, key, place="campus"):
    return next(f for f in topic(name)["places"][place] if f["key"] == key)


def test_an_hour_read_many_times_counts_once():
    assert hourly_mean([("2025-01-01T00:00", 1), ("2025-01-01T00:05", 3), ("2025-01-01T01:00", 8)]) == {2025: (5, 2)}


def test_generation_reads_both_ways_of_writing_the_time_by_local_year():
    assert generation(["Date_Begin_GMT,Date_Begin_Local,UOC1\n1/1/2020 6:00,12/31/2019 23:00,10\n", "2020-01-01 7:00,2020-01-01 0:00,0\n2020-01-01 8:00,2020-01-01 1:00,\n"]) == {
        2019: [10, 1, 0], 2020: [0, 1, 1]}


def test_a_year_short_of_a_month_has_no_mean():
    row = lambda m: ["s", 1966, m, 1.0, 0, 5.0, -5.0, 1.0, 0, 1.0, 0]  # noqa: E731
    assert weather([row(m) for m in range(1, 12)], ("s",))["mean"] == {}
    assert weather([row(m) for m in range(1, 13)], ("s",))["mean"] == {1966: 1.0}


def test_species_leave_out_rough_places_and_say_nothing_of_who_or_where():
    r = {"species": "Pica hudsonia", "class": "Aves", "kingdom": "Animalia", "year": "2020", "month": "5", "decimalLatitude": "51.078", "decimalLongitude": "-114.13", "recordedBy": "X"}
    got = species([r, r | {"coordinateUncertaintyInMeters": "1545"}, r | {"decimalLongitude": "-114.2"}])
    assert got == [{"species": "Pica hudsonia", "class": "Aves", "kingdom": "Animalia", "records": 1, "years": {"2020": 1}, "months": {"5": 1}}]


def test_a_year_comes_from_the_newest_book_and_a_table_that_is_off_is_not_used():
    table = lambda cols, row, off=(): {"kind": "staff", "columns": cols, "rows": [row], "off": list(off)}  # noqa: E731
    book = {"tables": [table(["1996", "1997"], ["Total", 0, 5]), table(["1997", "1998"], ["Total", 6, 7]), table(["1998"], ["Total", 9], ["off"])]}
    assert latest(book, "staff", named(["total"])) == {"1997": 6, "1998": 7}


def test_deferred_maintenance_reads_across_lines():
    assert deferred("a deferred maintenance\n balance of $726.3 million (2025 - $810.6\nmillion).") == {2026: 726.3, 2025: 810.6}


def test_counts_of_different_kinds_are_not_one_line():
    for name, key in (("space", "floor-space"), ("climate-and-air", "mean-temperature"), ("climate-and-air", "fine-dust"), ("people-and-money", "research-money")):
        assert len(finding(name, key)["series"]) == 2, key
    early, late = finding("people-and-money", "students-early"), finding("people-and-money", "students")
    assert early["series"][0]["points"][-1][0] == 2003 and late["series"][0]["points"][0][0] == 2009


def test_two_counts_of_graduates_agree_within_one_percent():
    ours, theirs = (dict(finding("people-and-money", k)["series"][0]["points"])[2009] for k in ("degrees", "graduates"))
    assert abs(ours - theirs) / theirs < 0.01
