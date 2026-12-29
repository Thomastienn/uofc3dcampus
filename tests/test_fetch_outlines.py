import json
import sys
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_outlines as fo  # noqa: E402

AT = "https://science.ucalgary.ca/sites/default/files/teams/1/course-outlines/"
# the links of real pages, with the odd ones among them
PAGE = f"""<p><a href="/mathematics-statistics/courses-and-outlines/fall-2026">Fall 2026</a>
<a href="{AT}MATH/MATH211-F2026-LEC3toLEC9andLEC13toLEC14-outline.pdf">MATH 211 - LEC3 to LEC9, LEC13 and LEC14 Linear Methods I</a>
<a href="{AT}MATH/MATH249-F2026-ALL-LEC-outline.pdf"><strong>MATH 249 - Introductory Calculus&nbsp;</strong></a>
<a href="{AT}MATH/MATH249-F2026-ALL-LEC-outline.pdf">&nbsp;</a>
<a target="_blank" href="//science.ucalgary.ca/a/CMMB443-F2026-LEC1-outline.pdf">CMMB 443 - Microbiology</a>
<a href="{AT}BIOL-BCEM-507.01-F2026-LAB1-outline.pdf">BCEM, BIOL 507.01 - Directed Research</a>
<a href="{AT}CPSC502.02A-F2025-LEC1-outline.pdf">CPSC 502.02B - Research Project</a>
<a href="{AT}MDSC-BIOL503-F2026-LEC1-outline.pdf">BIOL 503 - (MDSC 503) Pharmacology</a>
<a href="{AT}SCIE398-699-F2026-LEC1-outline.pdf">SCIE 398.1/699.1 - Special Topics</a>
<a href="{AT}CHEM351-F26-ALL-LEC-outline.pdf">CHEM 351 - Organic Chemistry I</a>
<a href="{AT}MDSC-CMMB567-W2025_LEC1-outline..pdf">CMMB 567 - (MDSC 567) Advanced Topics in Immunology</a>
<a href="{AT}PHYS211-F2026-ALL-LEC-outline.pdf">PHYS 221 - Mechanics&nbsp;</a>
<a href="{AT}SCIE505.01-P2025-S2025-schedule.pdf">SCIE 505.01A - Co-operative Education I (schedule)</a>
<a href="{AT}advising.pdf">Degree planning</a></p>"""


def test_read_takes_the_course_from_the_words_and_the_sections_from_the_file():
    rows, unread = fo.read(PAGE, "Fall 2026", "x")
    assert [(r["subject"], r["number"], r["sections"]) for r in rows] == [
        ("MATH", "211", "LEC 3 to LEC 9 and LEC 13 to LEC 14"), ("MATH", "249", "all lectures"), ("CMMB", "443", "LEC 1"),
        ("BCEM", "507.01", "LAB 1"), ("BIOL", "507.01", "LAB 1"), ("CPSC", "502.02B", "LEC 1"), ("BIOL", "503", "LEC 1"),
        ("SCIE", "398.1", "LEC 1"), ("SCIE", "699.1", "LEC 1"), ("CHEM", "351", "all lectures"), ("CMMB", "567", "LEC 1")]
    assert rows[2] == {"subject": "CMMB", "number": "443", "sections": "LEC 1", "term": "Fall 2026", "department": "x",
                       "url": "https://science.ucalgary.ca/a/CMMB443-F2026-LEC1-outline.pdf"}
    # a file of another course, a schedule and a page with no course are kept apart, not guessed
    assert [u["words"] for u in unread] == ["PHYS 221 - Mechanics", "SCIE 505.01A - Co-operative Education I (schedule)", "Degree planning"]


@pytest.mark.parametrize("name, words", [
    ("LEC1", "LEC 1"), ("LEC1andLEC2", "LEC 1 and LEC 2"), ("LEC1-LEC2", "LEC 1 and LEC 2"), ("ALL_LEC", "all lectures"),
    ("ALL-LABS", "all labs"), ("ALL-XYZ", None), ("LEC", None), ("final", None)])
def test_sections(name, words):
    assert fo.sections(name) == words


BW = fo.NEW + "/2271/"
NEW_PAGE = """<h1>Winter 2027 Courses</h1>
<li><a href="/public/course-outlines/2271/cpsc/8681.pdf" target="_blank" rel="noopener noreferrer">CPSC 413 L01 Lecture 01 — Design and Analysis of Algorithms I</a></li>
<li><a href="/public/course-outlines/2271/cpsc/1.pdf">ENSC 504B.1 B01 Lab 01 — Research Project</a></li>
<li><a href="/public/course-outlines/2271/cpsc/2.pdf">PHYS 691.12 S02 Seminar 02 — Graduate Seminar</a></li>
<li><a href="/public/course-outlines/2271/cpsc/3.pdf">Degree planning</a></li>"""
NONE_YET = '<h1>Winter 2027 Courses</h1><p class="empty-message" role="status">No final-approved course outlines are available for this term.</p>'


def test_a_page_of_the_new_site():
    term, rows, unread = fo.read_new(NEW_PAGE, BW + "cpsc", "x")
    assert term == "Winter 2027" and [(r["subject"], r["number"], r["sections"]) for r in rows] == [
        ("CPSC", "413", "LEC 1"), ("ENSC", "504B.1", "LAB 1"), ("PHYS", "691.12", "SEM 2")]
    assert rows[0]["url"] == BW + "cpsc/8681.pdf" and rows[0]["term"] == "Winter 2027"
    assert [u["words"] for u in unread] == ["Degree planning"]
    assert fo.read_new(NONE_YET, BW + "isec", "x") == ("Winter 2027", [], [])
    for page in (None, "moved", "<h1>Winter 2027 Courses</h1>"):
        with pytest.raises(AssertionError):
            fo.read_new(page, BW + "cpsc", "x")


SITE = {"": '<a href="https://science.ucalgary.ca/math/courses-and-outlines">', "/math": '"/math/courses-and-outlines/fall-2026" "/math/courses-and-outlines/winter-2026"',
        "/math/fall-2026": PAGE, "/math/winter-2026": PAGE}


def site(monkeypatch, **pages):
    pages = SITE | pages
    monkeypatch.setattr(fo, "get", lambda url: pages[url.replace("https://science.ucalgary.ca", "").replace("/courses-and-outlines", "")])


def test_a_term_not_posted_is_skipped_and_the_newest_may_have_no_files_yet(monkeypatch):
    for page in (None, "MATH 211 - Linear Methods I"):
        site(monkeypatch, **{"/math/fall-2026": page})
        assert {r["term"] for r in fo.fetch()[0]} == {"Winter 2026"}


def test_the_new_site_is_read_from_a_department_and_from_the_first_page(monkeypatch):
    site(monkeypatch, **{"": SITE[""] + f'<a href="{BW}isec">', "/math": SITE["/math"] + f'<a href="{BW}mtst">', BW + "isec": NONE_YET, BW + "mtst": NEW_PAGE})
    rows, _ = fo.fetch()
    assert Counter(r["term"] for r in rows)["Winter 2027"] == 3 and {r["department"] for r in rows} == {"math"}


def test_a_term_on_a_site_not_known_fails(monkeypatch):
    head = '<h4>Summer 2027</h4>\n <p><a class="read-more" href="{}">View details</a></p>'
    assert not fo.moved(head.format(BW + "mtst") + head.format("https://science.ucalgary.ca/math/courses-and-outlines/fall-2026") + "<h4>Fall 2027</h4><p><p><em>No courses offered</em></p></p>")
    site(monkeypatch, **{"/math": SITE["/math"] + head.format("https://elsewhere.ucalgary.ca/outlines/mtst")})
    with pytest.raises(AssertionError, match="elsewhere"):
        fo.fetch()


@pytest.mark.parametrize("pages", [{"": None}, {"/math": ""}, {"/math/winter-2026": "MATH 211 - Linear Methods I"}, {"/math/fall-2026": "moved"}])
def test_a_page_that_changed_fails(monkeypatch, pages):
    site(monkeypatch, **pages)
    with pytest.raises(AssertionError):
        fo.fetch()


def test_the_committed_file_is_whole():
    doc = json.loads(fo.OUT.read_text())
    assert all(r["url"].startswith(("https://science.ucalgary.ca/", fo.NEW)) for r in doc["outlines"] + doc["unread"])
    assert max(Counter(tuple(r.items()) for r in doc["outlines"]).values()) == 1
    assert any("lectures" in (r["sections"] or "") for r in doc["outlines"])
