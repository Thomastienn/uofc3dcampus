import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_building_info as bi  # noqa: E402

IDS = {"AD", "BI", "CHC", "CHD", "CHE", "CHF", "CHG", "MSC", "MH", "MT", "PF", "DTC"}
PAGE = {
    "b": ["CHC", "CHD"], "matchedBy": "abbreviation", "url": "https://example.org/craigie", "name": "Craigie Hall",
    "address": "2500 University Drive NW", "abbreviation": "CHC, CHD", "number": "9", "inside": ["School of Languages"],
    "construction": {"Completion Date": ["Blocks C, D, E: September 1965"], "Main Contractors": ["Bird Construction"],
                     "Lead Consultants": ["Architect: Alberta Dept. of Public Works", "Structural: Someone Else"]},
    "links": [], "description": "must not be copied", "photos": ["x.jpg"],
}
ROW = {"site": "Main Campus Buildings", "door": None, "regular": "M-F 0600-2200", "weekend": "Sat/Sun Secured", "Easter Weekend Hours": "Regualr Hours\nSecured April 6th"}


def test_place_codes_map_to_our_ids_and_unknown_ones_to_nothing():
    assert bi.place_ids("AD - Administration", IDS) == ["AD"]
    assert bi.place_ids("Bio - Biological Science", IDS) == ["BI"]
    assert bi.place_ids("CH - Craigie Hall Blocks C-G", IDS) == ["CHC", "CHD", "CHE", "CHF", "CHG"]
    assert bi.place_ids("MSC/MH - MacEwan Student Centre & Mac Hall", IDS) == ["MSC", "MH"]
    assert bi.place_ids("MT- MacKimmie Tower", IDS) == ["MT"]
    assert bi.place_ids("PFB - Professional Faculties", IDS) == ["PF"]
    assert bi.place_ids("IH - International House", IDS) == []


def test_a_page_gives_each_of_its_ids_the_same_facts_as_printed():
    out, unmapped = bi.build({"fetched": "2026-12-10", "pages": [PAGE], "credits": []}, {"source": "u", "fetched": "2026-12-11", "note": "x. Updated April 2026. y", "rows": []}, IDS)
    assert not unmapped and out["hoursUpdated"] == "Updated April 2026" and out["fetched"] == "2026-12-10" and out["hoursFetched"] == "2026-12-11"
    assert out["buildings"]["CHC"] == out["buildings"]["CHD"] == {
        "address": "2500 University Drive NW", "number": "9", "inside": ["School of Languages"], "url": "https://example.org/craigie",
        "completion": {"label": "Completion Date", "dates": ["Blocks C, D, E: September 1965"]},
        "architect": ["Alberta Dept. of Public Works"], "contractor": ["Bird Construction"],
    }


def test_a_page_matched_by_name_is_flagged_as_a_guess():
    out, _ = bi.build({"fetched": "2026-12-10", "pages": [{"b": ["DTC"], "matchedBy": "name", "url": "u", "name": "Downtown Campus"}], "credits": []},
                      {"source": "u", "fetched": "2026-12-11", "note": "", "rows": []}, IDS)
    assert out["buildings"]["DTC"] == {"url": "u", "guessed": True} and out["hoursUpdated"] is None


def test_hours_rows_join_their_buildings_and_unmapped_rows_are_returned():
    rows = [{**ROW, "place": "CH - Craigie Hall Blocks C-G"}, {**ROW, "place": "IH - International House", "door": "North"}]
    out, unmapped = bi.build({"fetched": "2026-12-10", "pages": [PAGE], "credits": [{"what": "w", "source": "University of Calgary Facilities, building pages", "url": "f"},
                                                           {"what": "o", "source": "ArcGIS", "url": "a"}]},
                             {"source": "pdf", "fetched": "2026-12-11", "note": "", "rows": rows}, IDS)
    assert [r["place"] for r in unmapped] == ["IH - International House"]
    assert out["buildings"]["CHG"] == {"hours": [{"place": "CH - Craigie Hall Blocks C-G", "door": None, "regular": "M-F 0600-2200",
                                                  "weekend": "Sat/Sun Secured", "holiday": "Regualr Hours\nSecured April 6th"}]}
    assert len(out["buildings"]["CHC"]["hours"]) == 1 and out["buildings"]["CHC"]["address"]
    assert [c["url"] for c in out["credits"]] == ["f", "pdf"]


def test_the_third_column_is_the_holiday_text_whatever_its_heading_and_left_out_when_empty():
    row = {"site": "s", "place": "AD - Administration", "door": None, "regular": "a", "weekend": "b"}
    note = {"date": "2026-12-25", "was": {"regular": "x", "weekend": "b"}}
    rows, _ = bi.hours_by_building([{**row, "Holiday Hours": "Secured Dec 25th", "changed": note}, {**row, "Holiday Hours": ""}], IDS)
    want = {k: v for k, v in row.items() if k != "site"}
    assert rows == {"AD": [{**want, "holiday": "Secured Dec 25th", "changed": note}, want]}


def test_the_committed_file_is_built_from_the_committed_sources():
    read = lambda n: json.loads((ROOT / "data" / n).read_text())  # noqa: E731
    ids = {b["id"] for b in read("campus.json")["buildings"]}
    out, unmapped = bi.build(read("facilities.json"), read("hours.json"), ids)
    assert out == read("building_info.json")
    assert len({r["place"] for r in unmapped}) <= 5  # one in 2026, International House; a building new to the list may come before it is on the map
    assert set(out["buildings"]) <= ids and "description" not in json.dumps(out)
