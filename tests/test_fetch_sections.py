import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_sections as fs  # noqa: E402


def cells(i, **fields):
    return "".join(f"<div id='win0div{k}${i}'><span>{v}</span></div>" for k, v in fields.items())


# as the guest view sends it: one heading per course, then a row of cells per section
PAGE = ("<td class='PAGROUPBOXLABELLEVEL1' colspan='2'>&nbsp;CPSC  502.01A - Research &amp; Project</td>"
        "<a id='MTG_CLASS_NBR$0'></a>" + cells(0, MTG_CLASS_NBR="70001", MTG_CLASSNAME="01-LEC<br />Regular", MTG_DAYTIME="MoWe 4:00PM - 4:50PM<br />TBA",
                                              MTG_ROOM="", MTG_INSTR="Ada Lovelace", MTG_TOPIC="2026/09/08 - 2026/12/08<br />2026/09/08 - 2026/12/08",
                                              UCSS_E010_WRK_DESCR="Main UofC Campus", DERIVED_CLSRCH_SSR_STATUS_LONG='<img alt="Open">')
        + "<td class='PAGROUPBOXLABELLEVEL1'>CPSC 521 - Foundations</td>"
        "<a id='MTG_CLASS_NBR$1'></a>" + cells(1, MTG_CLASS_NBR="70002", MTG_CLASSNAME="T01-TUT", MTG_DAYTIME="TBA"))


def test_parse_reads_every_section_under_its_course():
    a, b = fs.parse(PAGE)
    assert (a["subject"], a["number"], a["title"], a["classNbr"]) == ("CPSC", "502.01A", "Research & Project", "70001")
    assert (a["section"], a["component"], a["session"], a["status"], a["location"]) == ("01", "LEC", "Regular", "Open", "Main UofC Campus")
    assert a["instructors"] == ["Ada Lovelace"]
    assert a["meetings"] == [{"days": "MoWe", "start": "16:00", "end": "16:50", "from": "2026-09-08", "to": "2026-12-08"},
                             {"time": "TBA", "from": "2026-09-08", "to": "2026-12-08"}]
    assert (b["number"], b["section"], b["component"], b["session"], b["meetings"]) == ("521", "T01", "TUT", "", [{"time": "TBA"}])


def test_midnight_to_midnight_is_no_time():
    # NRSG 551 B05, Winter 2027
    assert fs.meeting("ThFr 12:00AM - 12:00AM", "", "2027/01/11 - 2027/02/12") == {"days": "ThFr", "time": "TBA", "from": "2027-01-11", "to": "2027-02-12"}


def answer(monkeypatch, page):
    monkeypatch.setattr(fs, "Search", lambda: type("Stub", (), {"run": lambda self, *a: page})())


def test_search_stops_on_a_page_that_is_no_answer(monkeypatch):
    answer(monkeypatch, "Your search returns no results that match the criteria specified.")
    assert fs.search("2267", "CPSC") == []
    answer(monkeypatch, "<title>Sign in</title> The system is down for maintenance.")
    with pytest.raises(AssertionError, match="CPSC"):
        fs.search("2267", "CPSC")


def capped(asked, rows):
    """A stub of search(): over the cap for a subject and for its undergraduates, then rows by course number."""
    def search(term, subject, career="", number=None):
        asked.append(number)
        return rows(number) if number else [] if career in ("GRAD", "MED") else None
    return search


def test_fetch_term_number_split_asks_for_A_and_B_halves(monkeypatch):
    asked = []
    monkeypatch.setattr(fs, "search", capped(asked, lambda n: [{"classNbr": n}] if n != "502.01B" else []))  # a fall term has the A half
    rows, split = fs.fetch_term("2267", ["CPSC"], {("CPSC", fs.CAREERS["UGRD"]): ["457", "502.01B"]})
    assert [n for n in asked if n] == ["457", "502.01A", "502.01B"]
    assert [r["classNbr"] for r in rows] == ["457", "502.01A"] and split == ["CPSC"]


def test_open_reads_every_term_on_or_ahead_and_no_older_one():
    offered = ["2263", "2265", "2267", "2271", "2273", "2275"]
    held = {"2267": "2026-12-18", "2271": "2027-05-21"}
    assert fs.open_terms(offered, held, "2026-12-18") == ["2267", "2271", "2273", "2275"]  # its last day
    assert fs.open_terms(offered, held, "2026-12-19") == ["2271", "2273", "2275"]
    assert fs.open_terms(offered, held, "2027-06-01") == fs.open_terms(offered, {}, "2027-06-01") == ["2273", "2275"]


def test_a_term_that_is_over_leaves_only_its_courses(tmp_path, monkeypatch):
    monkeypatch.setattr(fs, "OUT", tmp_path / "sections")
    monkeypatch.setattr(fs, "OFFERED", tmp_path / "offered.json")
    for folder in ("sections", "enrolment", "seats"):
        (tmp_path / folder).mkdir()
        for term, last in (("2267", "2026-12-18"), ("2271", "2027-05-21")):
            (tmp_path / folder / f"{term}.json").write_text(json.dumps({
                "term": term, "termName": "T", "fetchedAt": "2026-12-10T00:00", "sections": [{"subject": "CPSC", "number": "217", "meetings": [{"to": last}, {}]}]}))
    fs.retire("2026-12-19")
    assert sorted(str(p.relative_to(tmp_path)) for p in tmp_path.rglob("*.json")) == ["enrolment/2271.json", "offered.json", "seats/2271.json", "sections/2271.json"]
    assert json.loads(fs.OFFERED.read_text())["terms"] == {"2267": {"name": "T", "fetchedAt": "2026-12-10T00:00", "courses": {"CPSC": ["217"]}}}


def test_open_leaves_a_term_that_is_not_posted_yet_and_reads_the_others(tmp_path, monkeypatch):
    form = "".join(f'<option value="{t}">{t} - {n}<' for t, n in (("2271", "Winter 2027"), ("2273", "Spring 2027"), ("2275", "Summer 2027"), ("2277", "Fall 2027")))
    form += "".join(f'<option value="{s}">{s}-' for s in ("A" * n for n in range(1, 102)))
    def rows(n, dates): return [{"subject": "CPSC", "number": str(i), "classNbr": str(i), "meetings": [dates]} for i in range(n)]
    ahead = {"to": "2999-01-01"}
    posted = {"2271": rows(400, ahead), "2273": [], "2275": rows(300, ahead), "2277": rows(400, {"time": "TBA"})}
    monkeypatch.setattr(fs, "Search", lambda: type("Stub", (), {"form": form})())
    monkeypatch.setattr(fs, "fetch_term", lambda term, *_: (posted[term], []))
    monkeypatch.setattr(sys, "argv", ["fetch_sections.py", "--open"])
    (tmp_path / "sections").mkdir()
    (tmp_path / "courses.json").write_text('{"courses": []}')
    for name, path in (("RAW", "raw"), ("OUT", "sections"), ("OFFERED", "offered.json"), ("CATALOG", "courses.json")):
        monkeypatch.setattr(fs, name, tmp_path / path)
    (tmp_path / "sections/2271.json").write_text(json.dumps({"sections": rows(1, ahead)}))
    fs.main()
    assert {p.stem: len(json.loads(p.read_text())["sections"]) for p in fs.OUT.glob("*.json")} == {"2271": 400, "2277": 400}
    assert not fs.OFFERED.exists()  # neither the empty term nor the one with no dates yet is filed as over
    posted["2271"] = rows(9, ahead)
    fs.main()
    assert len(json.loads((fs.OUT / "2271.json").read_text())["sections"]) == 400  # what was held stays


def test_fetch_term_stops_on_a_course_over_the_cap(monkeypatch):
    monkeypatch.setattr(fs, "search", capped([], lambda n: None))
    with pytest.raises(AssertionError, match="CPSC 457"):
        fs.fetch_term("2267", ["CPSC"], {("CPSC", fs.CAREERS["UGRD"]): ["457"]})
