import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_teaching_awards as bt  # noqa: E402
import fetch_teaching_awards as ft  # noqa: E402

# made-up names in the pages' own layouts
GALLERY = """<h4>WINNERS OF THE TEACHING EXCELLENCE AWARD</h4><p>On April 22, 2026, the Students&#8217; Union announced the professors, instructors and teaching assistants being honoured.</p>
<dl><dd class='gallery-caption'>
Dr. Ann B. Lee-Ray (SAPL)
</dd></dl><br /><dl><dd>Bo Ek, Faculty of Arts</dd></dl><p><em>Missing</em>:</p><ul><li>Cy Dow (Haskayne)</li></ul>
<h4>HONOURABLE MENTION</h4><dl><dd>Di Fox &#8211; Teaching Assistant</dd></dl><dl><dd>Ed Gil &#8211; Science</dd></dl><p><em>Missing: Flo Hay, Gus Ito</em></p>
<h4>TEACHING ASSISTANT AWARD</h4><dl><dd>Hal Jay (Science)</dd></dl><ul><li>Ida Kay</li></ul>
<h4>HALL OF FAME</h4><p>Dr Jo Lum – Faculty of Science</p>"""
PAST = """<p>[vc_row][vc_column_text]Here is our list.</p><h4>2021 WINNERS</h4><table><tr><strong>Honourable Mention &#8211; Teaching Assistants</strong></tr>
<tr><td>Al Student</td><td>Faculty of Arts</td></tr><tr><td><strong>Teaching Excellence Awards</strong></td></tr><tr><td>Kim Moe, PhD</td><td>Cumming School of Medicine</td></tr></table>
<h4>HALL OF FAME</h4><table><tr><strong>2019</strong></tr><tr><td>Lee Nye (Business)</td><td>Mo Orr - Kines</td><td>&nbsp;</td></tr><tr><td><strong>2013-2014</strong></td></tr><tr><td>No Hall of Fame awards</td></tr></table>"""


def page(slug, content, title="Winners"):
    return {"link": f"https://example.org/{slug}/", "modified": "2026-09-02T15:30:46", "title": {"rendered": title}, "content": {"rendered": content}}


def test_a_gallery_gives_every_teacher_and_no_assistant():
    got = ft.winners(GALLERY, "2025-26")["2025-26"]
    assert [(w["name"], w["faculty"], w["award"]) for w in got] == [
        ("Dr. Ann B. Lee-Ray", "Architecture", "winner"), ("Bo Ek", "Arts", "winner"), ("Cy Dow", "Business", "winner"),
        ("Ed Gil", "Science", "honourable"), ("Flo Hay", None, "honourable"), ("Gus Ito", None, "honourable"), ("Dr Jo Lum", "Science", "hall of fame")]


def test_a_page_of_many_years_is_split_by_its_headings():
    got = {y: [(w["name"], w["faculty"], w["award"]) for w in ws] for y, ws in ft.winners(PAST).items()}
    assert got == {"2020-21": [("Kim Moe, PhD", "Medicine", "winner")], "2018-19": [("Lee Nye", "Business", "hall of fame"), ("Mo Orr", "Kinesiology", "hall of fame")]}


def test_who_signed_a_post_won_nothing():
    post = "<p><strong>Teaching Excellence Awards</strong></p><p>[half]Ann Lee (Faculty of Arts)<br />Bo Ek (Veterinary Medicine)[/half]</p><p>" + "Congratulations to all. " * 5 + "</p><p>Pat Quin<br />President</p>"
    assert [w["name"] for w in ft.winners(post, "2022-23")["2022-23"]] == ["Ann Lee", "Bo Ek"]


def test_the_year_is_the_school_year():
    assert ft.year_of(page("award-2023-gallery", "<h4>Winners – 2023/2024</h4>")) == "2023-24"
    assert ft.year_of(page("2020-award-winners", "<p>Since 1975</p>")) == "2019-20"


def test_a_page_that_changed_stops_it():
    many = "<h4>WINNERS</h4>" + "".join(f"<li>Ann Lee{c} (Arts)</li>" for c in "abcdefghij")
    assert len(ft.build([page("2027-winners", many + "<h4>TEACHING ASSISTANT AWARD</h4>")], "2027-05-01")["years"][0]["winners"]) == 10
    for content in ("", "<p>A new gallery</p>", many, many + "<h4>TA AWARD</h4><h4>HONOURABLE MENTION</h4><li>Bo Ek (Faculty of Magic)</li>"):
        with pytest.raises(SystemExit):
            ft.build([page("2027-winners", content)], "2027-05-01")


def test_the_committed_files_agree():
    doc = json.loads(ft.OUT.read_text())
    assert [y["year"] for y in doc["years"]] == sorted((y["year"] for y in doc["years"]), reverse=True)
    assert all(w["award"] in bt.WHAT and (w["faculty"] is None or w["faculty"] in ft.FACULTIES) for y in doc["years"] for w in y["winners"])
    sources, places = bt.build(doc)
    kept = json.loads((bt.findings.DATA / "findings" / "teaching-awards.json").read_text())
    assert kept["sources"] == sources and kept["places"] == places


def test_a_winner_with_no_faculty_is_counted_apart():
    win = lambda name, of: {"name": name, "faculty": of, "award": "winner"}  # noqa: E731
    doc = {"read": "2026-12-30", "sources": [{"url": "u", "changed": "2026-09-02"}], "years": [{"year": "2025-26", "url": "u", "winners": [win("A B", "Arts"), win("C D", None)]}]}
    _, places = bt.build(doc)
    assert [f["value"] for f in places["campus"]] == [2, "Arts: 1; No faculty given: 1"]
    assert list(places) == ["campus", "faculty:Arts"]
