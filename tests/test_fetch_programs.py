"""scripts/fetch_programs.py: what the calendar's plans and the faculties' guide links are read as. No network."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import fetch_programs as fp  # noqa: E402

COURSES = [{"courseGroupId": i, "subjectCode": s, "courseNumber": n} for i, s, n in
           [("1", "CPSC", "231"), ("2", "MATH", "249"), ("3", "MATH", "265"), ("4", "ARHI", "201"), ("5", "ARHI", "203")]]


def req(*select, note="", **more):
    return {"requirementSelect": [{"type": t, "value": v, "code": ""} for t, v in select], "courseRequirementGroupFreeText": note,
            "area": "major", "minimumGrade": "C-", "criticality": True, **more}


def degree_map(name, terms, shown=True):
    return {"degreeMapName": name, "degreeMapNarrative": "<p>One&nbsp;way.</p><p>Not fixed.</p>", "displayedInCatalog": shown, "semesters": terms}


def program(code, name, maps=(), kind="ACP"):
    return {"code": code, "catalogDisplayName": name, "longName": code, "career": "Undergraduate Programs", "type": kind, "departments": ["SC"],
            "effectiveStartDate": "2026-07-01", "programGroupId": code, "degreeMaps": list(maps)}


def raw(programs, science=()):
    return {"fetched": "2026-12-23", "programs": programs, "links": {u: list(science) if u == fp.SCIENCE else [] for u in fp.GUIDES},
            "sets": [{"courseSetGroupId": "s1", "name": "Science  Options", "courseList": ["1", "gone"]}]}


GUIDE = "https://science.ucalgary.ca/program-guides/"
CPSC = (GUIDE + "F26-CPSC-Guide.pdf", "BSc in Computer Science")


def test_choices():
    terms = [{"year": "Year 1", "semester": "Fall", "requirements": [
        req(("courses", "2"), ("courses", "3")),  # one of two
        req(("courses", ["4", "5"]), note="<p>Both</p>", actualCredits={"min": 6, "max": 6}),  # a list is every course of it
        req(("courseSets", "s1"), actualCredits={"max": 3}), req(("courseSets", "lost")), req(("generic", "Open  Option ")), req()]},
        {"year": "Year 1", "semester": "Summer", "requirements": []}, {"year": "Year 2", "requirements": [req(("courses", "1"))]}]
    d = fp.build(raw([program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science", [degree_map("Plan", terms), degree_map("Hidden", terms, False)])], [CPSC]), COURSES)
    [plan] = d["programs"][0]["plans"]
    assert plan["note"] == "One way.\nNot fixed."
    assert [(t["year"], t["term"]) for t in plan["terms"]] == [(1, "Fall"), (2, None)]
    items = plan["terms"][0]["items"]
    assert [i["any"] for i in items] == [[{"courses": ["MATH 249"]}, {"courses": ["MATH 265"]}], [{"courses": ["ARHI 201", "ARHI 203"]}],
                                         [{"set": "s1"}], [{"text": "A course from a list in the calendar"}], [{"text": "Open Option"}]]
    assert (items[1]["units"], items[1]["note"], items[2]["units"], items[2]["most"]) == (6, "Both", 3, True)
    assert "most" not in items[1]
    assert d["sets"] == {"s1": {"name": "Science Options", "courses": ["CPSC 231"]}}


def test_guides():
    science = [CPSC, (GUIDE + "F26-CPSC-Visual-Guide.pdf", "Also view Visual Guide"), (GUIDE + "F25-CPSC-Guide.pdf", CPSC[1]),
               (GUIDE + "F26-MATH-CAMT-Guide.pdf", "BSc in Mathematics with a Concentration in Applied"), (GUIDE + "F26-X-Guide.pdf", "BSc in Nothing")]
    d = fp.build(raw([program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science"), program("MATHBSC", "Bachelor of Science (BSc) in Mathematics"),
                      program("CPSC-MIN", "Minor in Computer Science", kind="MIN")], science), COURSES)
    assert {p["code"]: p["guides"] for p in d["programs"]} == {
        "CPSCBSC": [{"edition": "2026-27", "url": CPSC[0]}, {"edition": "2026-27", "visual": True, "url": science[1][0]}],
        "MATHBSC": [{"edition": "2026-27", "part": science[3][1], "url": science[3][0]}], "CPSC-MIN": []}
    assert [u["words"] for u in d["unread"]] == ["BSc in Nothing"]


def test_which_programs():
    maps = [degree_map("Plan", [{"year": "Year 1", "requirements": [req(("courses", "1"))]}])]
    d = fp.build(raw([program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science"), program("OLD", "Bachelor of Arts (BA) in Development"),
                      program("NEW", "Bachelor of Arts (BA) in Development", maps), program("CERT", "Teaching Certificate"), program("MIN", "Minor in Data", maps),
                      program("YEAR1", "First Year Curriculum"), program("BARE", None), program("POST", "Bachelor of Social Work (BSW) Diploma Route")], [CPSC]), COURSES)
    # no twin without a plan, nothing that is no program of its own
    assert [(p["code"], p["kind"]) for p in d["programs"]] == [("CERT", "certificate"), ("CPSCBSC", "degree"), ("MIN", "minor"), ("NEW", "degree"), ("POST", "degree")]


def test_newest_twin():
    old, new = program("OLD", "Minor in Development"), program("NEW", "Minor in Development")
    d = fp.build(raw([{**old, "effectiveStartDate": "1901-01-01"}, new, program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science")], [CPSC]), COURSES)
    assert [p["code"] for p in d["programs"]] == ["CPSCBSC", "NEW"]


def test_links():
    page = '<p><a class="x" href="/files/F26-CPSC-Guide.pdf"><strong>BSc in&nbsp;Computer Science</strong></a> <a href="/about">About</a></p>'
    assert fp.links(page, fp.SCIENCE) == [("https://science.ucalgary.ca/files/F26-CPSC-Guide.pdf", "BSc in Computer Science")]


def test_every_page_is_fetched(monkeypatch):
    maps = [degree_map("Plan", [{"year": "Year 1", "requirements": [req(("courseSets", "s1"))]}])]
    programs = [program(str(i), "Bachelor", maps) for i in range(3)]

    def get(url, body=None):
        if "/programs/search" in url:
            skip = int(url.split("skip=")[1].split("&")[0])
            return json.dumps({"listLength": 3, "data": programs[skip:skip + 2]})
        return json.dumps({"v1": {"courseSetGroupId": "s1"}}) if "courseSets" in url else ""
    monkeypatch.setattr(fp, "get", get)
    got = fp.fetch("2026-12-23")
    assert [p["code"] for p in got["programs"]] == ["0", "1", "2"] and got["sets"] == [{"courseSetGroupId": "s1"}]


def test_edition():
    assert fp.edition("x/Kinesiology%20BSc%20Degree%20Planner%202025%202026_0.pdf") == "2025-26"
    assert fp.edition("x/2026_2027-Bioinformatics-Major.pdf") == "2026-27"
    assert fp.edition("x/BDCI%20Program%20Guide_F26-W27_General_Mar2026.pdf") == "2026-27"
    assert fp.edition("x/how-to-drop-courses.pdf") is None


def test_the_data():
    """Nearly every course a plan names is in the app's catalog, so its row opens a card. The two are read on different days: the
    calendar drops or adds a course between them."""
    d = json.loads((ROOT / "data" / "programs.json").read_text())
    known = {f"{c['subject']} {c['number']}" for c in json.loads((ROOT / "data" / "courses.json").read_text())["courses"]}
    items = [i for p in d["programs"] for m in p["plans"] for t in m["terms"] for i in t["items"]]
    named = {c for i in items for x in i["any"] for c in x.get("courses", [])}
    assert len(named - known) <= len(named) * 0.03, sorted(named - known)
    assert all(i["any"] for i in items) and {x["set"] for i in items for x in i["any"] if "set" in x} == set(d["sets"])
    cs = next(p for p in d["programs"] if p["code"] == "CPSCBSC")["plans"][0]
    first = [x["courses"][0] for t in cs["terms"][:2] for i in t["items"] for x in i["any"] if "courses" in x]
    # as the faculty's own guide lists its first year in 2026, but for one or two the faculty may change
    assert len({"CPSC 231", "MATH 249", "MATH 265", "MATH 211", "CPSC 233", "CPSC 251", "PHIL 279"} & set(first)) >= 5, first
