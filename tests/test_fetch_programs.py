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
    assert (items[1]["units"], items[1]["note"], items[2]["units"]) == (6, "Both", 3)
    assert d["sets"] == {"s1": {"name": "Science Options", "courses": ["CPSC 231"]}}


def test_guides():
    science = [CPSC, (GUIDE + "F26-CPSC-Visual-Guide.pdf", "Also view Visual Guide"), (GUIDE + "F25-CPSC-Guide.pdf", CPSC[1]),
               (GUIDE + "F26-MATH-CAMT-Guide.pdf", "BSc in Mathematics with a Concentration in Applied"), (GUIDE + "F26-X-Guide.pdf", "BSc in Nothing")]
    d = fp.build(raw([program("CPSCBSC", "Bachelor of Science (BSc) in Computer Science"), program("MATHBSC", "Bachelor of Science (BSc) in Mathematics"),
                      program("CPSC-MIN", "Minor in Computer Science", kind="MIN")], science), COURSES)
    assert {p["code"]: p["guides"] for p in d["programs"]} == {
        "CPSCBSC": [{"edition": "2026-27", "url": CPSC[0]}, {"edition": "2026-27", "visual": True, "url": science[1][0]}],
        "MATHBSC": [{"edition": "2026-27", "part": science[3][1], "url": science[3][0]}]}
    assert [u["words"] for u in d["unread"]] == ["BSc in Nothing"]


def test_edition():
    assert fp.edition("x/Kinesiology%20BSc%20Degree%20Planner%202025%202026_0.pdf") == "2025-26"
    assert fp.edition("x/2026_2027-Bioinformatics-Major.pdf") == "2026-27"
    assert fp.edition("x/BDCI%20Program%20Guide_F26-W27_General_Mar2026.pdf") == "2026-27"
    assert fp.edition("x/how-to-drop-courses.pdf") is None


def test_the_data():
    """Every course a plan names is in the app's catalog, so its row opens a card."""
    d = json.loads((ROOT / "data" / "programs.json").read_text())
    known = {f"{c['subject']} {c['number']}" for c in json.loads((ROOT / "data" / "courses.json").read_text())["courses"]}
    items = [i for p in d["programs"] for m in p["plans"] for t in m["terms"] for i in t["items"]]
    assert {c for i in items for x in i["any"] for c in x.get("courses", [])} <= known
    assert all(i["any"] for i in items) and {x["set"] for i in items for x in i["any"] if "set" in x} == set(d["sets"])
    cs = next(p for p in d["programs"] if p["code"] == "CPSCBSC")["plans"][0]
    first = [x["courses"][0] for t in cs["terms"][:2] for i in t["items"] for x in i["any"] if "courses" in x]
    assert first == ["CPSC 231", "MATH 249", "MATH 265", "MATH 211", "CPSC 233", "CPSC 251", "PHIL 279"]  # as the faculty's own guide lists its first year
