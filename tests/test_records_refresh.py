"""The public records when they are read again unattended: new years and datasets are found, and a name no hand-made list has breaks nothing."""

import io
import json
import re
import sys
import urllib.error
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_counts  # noqa: E402
import build_planned  # noqa: E402
import build_safety  # noqa: E402
import fetch_awards  # noqa: E402
import fetch_counts  # noqa: E402
import fetch_environment  # noqa: E402
import osint_web  # noqa: E402


def refused(code):
    return urllib.error.HTTPError("u", code, "", {}, None)


def test_the_years_after_the_known_ones_are_asked_for_until_one_is_not_out(monkeypatch):
    def get(url, name):
        if url == "u2023":
            raise refused(404)
        return url.encode()
    monkeypatch.setattr(osint_web, "get", get)
    assert osint_web.years_out(range(2020, 2022), "u{}".format, str) == [(2020, b"u2020"), (2021, b"u2021"), (2022, b"u2022")]
    with pytest.raises(urllib.error.HTTPError):  # a year that was out is gone: no reason to drop it
        osint_web.years_out(range(2023, 2024), "u{}".format, str)


def test_a_newer_yearly_dataset_of_the_city_is_found_with_its_column_of_shapes(monkeypatch):
    sets = lambda *names: {"results": [{"resource": {"id": i, "name": n, "columns_field_name": ["a", "geo"], "columns_datatype": ["Text", "MultiPolygon"]}} for i, n in names]}  # noqa: E731
    answer = sets(("x", "Tree Canopy 2013"), ("b", "Tree Canopy 2022"), ("c", "Tree Canopy 2026"), ("d", "Tree Canopy Raw Data 2024"))
    monkeypatch.setattr(osint_web, "get", lambda url, name: json.dumps(answer))
    assert osint_web.city_sets("Tree Canopy", {2022: "b"}) == {2022: ("b", "geo"), 2026: ("c", "geo")}
    with pytest.raises(SystemExit):
        osint_web.city_sets("Tree Canopy", {2020: "z", 2022: "b"})


def test_the_newest_whole_year_of_health_awards_is_taken_not_a_part_of_one():
    files = [{"url": f"https://x/cihr_investments_investissements_irsc_{y}.xlsx"} for y in ("202425", "202627_q2_t2", "202526", "200001-202223_archive")]
    assert fetch_awards.cihr_newest(files) == ("2025-26", files[2]["url"])


def test_a_project_off_the_lists_or_not_in_ours_leaves_a_note(capsys):
    project = {"key": "hall", "name": "Hall", "alberta": 1, "permit": "DP1"}
    assert build_planned.listed(project, []) == [] and build_planned.permitted(project, []) == []
    assert build_planned.permitted(project, [{"permitnum": "DP1", "statuscurrent": "A New Word", "applieddate": "2027-01-02T00"}])[0]["value"] == "A New Word"
    assert capsys.readouterr().out.count("NOTE: ") == 2
    capital = {"reports": [{"projects": [{"name": "Old"}]}, {"projects": [{"name": "Hall"}, {"name": "Far"}, {"name": "New"}]}], "alberta": [{"id": 1, "name": "Hall"}, {"id": 2, "name": "Pool"}]}
    assert build_planned.unknown(capital, {"otherCampuses": ["Far"], "projects": [project | {"reports": ["Hall"]}]}) == ["New", "Pool"]


def test_a_new_road_or_heading_is_left_out_with_a_note(capsys):
    row = lambda name: {"name": name, "year": 2025, "volume": 9, "line": [[51.08, -114.13]]}  # noqa: E731
    assert [s["name"] for s in build_counts.volume_spots([row("32AVNW1"), row("NEWRD1")], {"32AVNW": "32 Avenue NW"})] == ["32 Avenue NW"]
    doc = {"siteMapDate": "2027-01-01", "rows": [{"heading": h, "text": "Main floor"} for h in ("Aurora Hall", "New Hall", "Spy Hill")]}
    spots, _ = build_safety.device_spots("aed", "AED", "aeds", doc, {"lines": {}, "headings": {}, "unplaced": ["Spy Hill"]}, {}, {"Aurora Hall": [51, -114]})
    assert [s["name"] for s in spots] == ["AED, Aurora Hall"]
    assert capsys.readouterr().out.splitlines() == ["NOTE: counts_manual.json does not have the road code NEWRD1: left out",
                                                    "NOTE: safety_manual.json does not have the heading New Hall: its AED is left out"]


def test_the_year_of_the_drills_is_the_one_their_weekdays_fit():
    drills = lambda *days: {"read": "2027-03-01", "rows": [{"drill": d} for d in days]}  # noqa: E731
    assert build_safety.drill_time(drills("N/A", "Tuesday, Sept. 8 at 1:45 p.m.", "Thursday, Sept. 10 at 9 a.m.", "Monday, Sept. 9 at 9 a.m.")) == ("September", "2026")
    assert build_safety.drill_time(drills("N/A")) == (None, "2027")


def test_an_oval_report_that_words_a_figure_anew_keeps_the_last_one_with_its_season(capsys):
    figures = {"recordedEntries": 9, "skatingAdmissions": 8, "runningAdmissions": 7}
    entries, skating, _ = build_counts.oval_findings([{"season": "2025/26", **figures}, {"season": "2026/27", "skatingAdmissions": 5, "runningAdmissions": 4}])
    assert (entries["value"], entries["asOf"], entries["sources"]) == (9, "2025/26", ["oval0"])
    assert (skating["value"], skating["asOf"], skating["series"][0]["points"]) == (5, "2026/27", [[2025, 8], [2026, 5]])
    assert capsys.readouterr().out.count("NOTE: ") == 1


def test_newer_oval_reports_are_asked_for_until_one_is_not_out(monkeypatch):
    def get(url):
        if url in stops:
            raise refused(stops[url])
        return url
    monkeypatch.setattr(fetch_counts, "get", get)
    monkeypatch.setattr(fetch_counts, "OVAL", {"2022/23": "old"})
    stops = {"https://oval.ucalgary.ca/ar2425": 404}
    assert [r[:2] for r in fetch_counts.oval_reports()] == [("2022/23", "old"), ("2023/24", "https://oval.ucalgary.ca/ar2324")]
    stops = {"https://oval.ucalgary.ca/ar2324": 500}
    with pytest.raises(urllib.error.HTTPError):
        fetch_counts.oval_reports()


def test_rain_takes_the_whole_years_over_the_running_one_and_sightings_read_every_page(monkeypatch):
    sets = {"c7sr-67sr": [("2025", "05", 1), ("2026", "05", 2)], "d9kv-swk3": [("2024", "5", 3), ("2025", "5", 4)]}
    monkeypatch.setattr(fetch_environment, "soql", lambda dataset, name, **q: [{"year": y, "channel": c, "sum_rainfall": v} for y, c, v in sets[dataset]])
    assert [(r["year"], r["channel"], r["sum_rainfall"]) for r in fetch_environment.rain()] == [("2024", "5", 3), ("2025", "5", 4), ("2026", "5", 2)]
    pages = {"env/gbif_0.json": {"results": [{"key": 1}, {"key": 2}], "endOfRecords": False}, "env/gbif_300.json": {"results": [{"key": 2}, {"key": 3}], "endOfRecords": True}}
    monkeypatch.setattr(fetch_environment, "get", lambda url, name: json.dumps(pages[name]))
    assert [r["key"] for r in fetch_environment.sightings()] == [1, 2, 3]


def test_of_a_big_table_only_the_heading_and_the_lines_with_the_word_are_kept(monkeypatch):
    monkeypatch.setattr(osint_web.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(b"id,name\n1,far\n2,ours\n"))
    assert osint_web._open("https://x/t.csv", "x", 0, b"ours") == b"id,name\n2,ours\n"
    assert osint_web._open("https://x/t.csv", "x", 0) == b"id,name\n1,far\n2,ours\n"


def test_no_record_publishes_how_to_reach_a_person():
    """A public file can name the people to ask, with their phone and email, and what is in data/records/ goes on GitHub unread."""
    records = Path(__file__).resolve().parent.parent / "data" / "records"
    assert [p.name for p in records.glob("*.json") if re.search(r'[\w.]+@[\w-]+\.\w|"[^"]*contact[^"]*(name|phone|mail)[^"]*":', p.read_text(), re.I)] == []
