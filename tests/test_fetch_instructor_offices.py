import gzip
import io
import sys
import urllib.error
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_instructor_offices as fo  # noqa: E402
import instructor_match as im  # noqa: E402
import plan_rooms  # noqa: E402

PLANS = {"SH": {"350", "222", "220"}, "ES": {"266"}, "BI": {"391", "7"}, "CHD": {"414"}, "MT": {"403"}, "AB": {"606"}, "HRIC": {"1"}, "END": {"204F"}, "ENG": {"301"}}


def page(title, unit, where):
    return (f'<div class="job"> <p class="title">{title}</p> <p class="unit-department">{unit}</p> </div>'
            f'<div><p class="title uppercase">Email</p>a@b</div><div><p class="title uppercase">Location</p><p>{where}</p></div>')


def test_only_main_campus_instructors_are_looked_for():
    s = lambda who, where: {"subject": "ACCT", "location": where, "instructors": [who]}  # noqa: E731
    assert im.instructors([{"sections": [s("Ann Lee,", "Main UofC Campus"), s("Staff", "Main UofC Campus"), s("Bo Ek", "Online")]}]) == {"Ann Lee": {"ACCT"}}


def test_a_name_needs_one_page_and_middle_names_that_agree():
    slugs = ["ann-lee", "bo-ek", "bo-ek-1", "cy-x-ray"]
    people = ["Ann B. Lee", "Bo Ek", "Cy Y Ray", "Dee Dow"]
    assert im.pages(people, slugs) == {"Ann B. Lee": "ann-lee"}
    assert im.shared_names(people, slugs) == {"Bo Ek"}


def test_two_people_on_one_page_are_both_left_out():
    assert im.pages(["Ann B Lee", "Ann C Lee"], ["ann-lee"]) == {}
    assert im.pages(["Ann B Lee", "Ann B Lee,"], ["ann-lee"]) == {"Ann B Lee": "ann-lee", "Ann B Lee,": "ann-lee"}


def test_a_page_counts_only_when_its_unit_teaches_the_subject():
    chem = page("Professor", "Faculty of Science, Department of Chemistry", "Office: BI391")
    assert im.from_profile({"CHEM"}, chem, PLANS, "u", "d")[0] == [
        {"title": "Professor", "unit": "Faculty of Science, Department of Chemistry", "building": "BI", "room": "391", "url": "u", "read": "d"}]
    assert im.from_profile({"LAW"}, chem, PLANS, "u", "d") == ([], "unit does not fit")


def test_students_are_left_out_and_people_who_serve_students_are_not():
    for title in ("PhD Student", "Doctoral Candidate", "Graduate Assistant (Teaching)", "Graduate student and Teaching Assistant",
                  "Grad Assistant (Teaching) and Sessional Instructor", "SS Grad Assist - Teaching PT 6"):
        assert im.from_profile({"PHIL"}, page(title, "Department of Philosophy", "Office: BI391"), PLANS, "u", "d") == ([], "student")
    for title in ("Associate Head (Student Experience)", "Associate Dean (Students)", "Graduate Program Director"):
        assert im.from_profile({"PHIL"}, page(title, "Department of Philosophy", "Office: BI391"), PLANS, "u", "d")[0]


def test_a_lab_is_not_an_office():
    assert im.placed(im.offices("Office: BI391 Lab: ES266"), PLANS) == [("BI", "391")]
    assert im.placed(im.offices("Office: END204F Labs: ENG301"), PLANS) == [("END", "204F")]
    assert im.placed(im.offices("Lab: ES266"), PLANS) == []


def test_rooms_as_the_pages_glue_them():
    for text, at in {"MacKimmie TowerMT 403": ("MT", "403"), "Craigie Hall D 414": ("CHD", "414"), "Scurfield Hall 350-8": ("SH", "350"),
                     "Biological Sciences 07": ("BI", "7"), "SH-222": ("SH", "222"), "Innovation Centre (ENG)301": ("ENG", "301"), "END204f": ("END", "204F"), "ES (Earth Sciences Building) 266": ("ES", "266")}.items():
        assert im.placed([text], PLANS) == [at], text
    assert im.placed(["Earth Sciences 999"], PLANS) == [("ES", None)]
    assert im.placed(["HRIC 4C62"], PLANS) == [("HRIC", None)]


def test_a_street_address_is_never_a_room():
    assert im.placed(im.offices("Home RD NW: 1234 Some RD NW Calgary AB T2N 1N4"), PLANS) == []


DIRECTORY = """<h3 class="panel-title">Academic Areas</h3><p><br><strong>Accounting [ACCT]</strong></p><ul>
<li><a href="#">Ann Lee</a>, Professor, Chair&nbsp;| SH 222 | <a>x@y</a></li><li>Bo Ek, Professor | bo@y</li></ul>
<h3 class="panel-title">Doctoral Students by Area</h3><p><strong>Accounting [ACCT]</strong></p><p>Cy Ray | SH 350 | c@y</p>"""


def test_the_haskayne_directory_gives_staff_and_flags_students():
    d = im.haskayne(DIRECTORY)
    assert im.from_haskayne("Ann Lee", d, PLANS, "u", "d") == (
        [{"title": "Professor, Chair", "unit": "Haskayne School of Business, Accounting [ACCT]", "building": "SH", "room": "222", "url": "u", "read": "d"}], False)
    assert im.from_haskayne("Bo Ek", d, PLANS, "u", "d") == ([], False)
    assert im.from_haskayne("Cy Ray", d, PLANS, "u", "d") == ([], True)


def test_two_directories_that_disagree_are_both_kept():
    a, b, bare = {"building": "SH", "room": "222"}, {"building": "SH", "room": "220"}, {"building": "SH"}
    assert im.both([a], [b]) == [a, b]
    assert im.one_record([a, b]) == {**a, "also": [b]} and im.one_record([a]) == a
    assert im.both([a], [dict(a)]) == [a]
    assert im.both([a], [bare]) == [a]
    assert im.both([bare], [a]) == [a]


def test_a_room_the_plan_lacks_is_not_made_up():
    assert plan_rooms.on_plan("102", {"10", "1020", "02"}) is None
    assert plan_rooms.on_plan("706-015", {"706"}) == "706"


def test_a_dropped_connection_is_tried_once_more_and_a_refusal_never(tmp_path, monkeypatch):
    asked = []

    def answer(*results):
        left = iter(results)

        def ask(url):
            asked.append(url)
            r = next(left)
            if isinstance(r, Exception):
                raise r
            return r
        asked.clear()
        monkeypatch.setattr(fo, "ask", ask)

    monkeypatch.setattr(fo.time, "sleep", lambda s: None)
    answer(urllib.error.URLError("reset"), b"page")
    assert (fo.get("u", tmp_path / "a.html"), len(asked)) == ("page", 2)
    answer(urllib.error.HTTPError("u", 429, "slow down", {}, None))
    with pytest.raises(SystemExit):
        fo.get("u", tmp_path / "b.html")
    assert len(asked) == 1
    with pytest.raises(SystemExit):  # and nothing more is asked after it
        fo.get("u", tmp_path / "c.html")
    assert len(asked) == 1


def test_a_page_sent_packed_is_unpacked(monkeypatch):
    class Reply(io.BytesIO):
        headers = {"Content-Encoding": "gzip"}
    monkeypatch.setattr(fo.urllib.request, "urlopen", lambda *a, **k: Reply(gzip.compress(b"page")))
    assert fo.ask("https://example.org") == b"page"
