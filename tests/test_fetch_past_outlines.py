import io
import json
import sys
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_past_outlines as fp  # noqa: E402

UNITIS = "https://econ.ucalgary.ca/manageprofile/sites/econ.ucalgary.ca.manageprofile/files/unitis/courses/"
SW = "https://socialwork.ucalgary.ca/sites/default/files/"


def test_archived_files_by_name_the_newest_copy_of_each():
    rows, unread = fp.read_archived([
        (UNITIS + "ECON203/W2017/LEC1/ECON203-W2017-LEC1-outline.pdf", "20240201144649"),
        ("http://econ.ucalgary.ca/old/ECON203-W2017-LEC1-outline.pdf", "20180101000000"),
        (UNITIS + "ECON201/P2015/LEC1/ECON201-P2015-LEC1-outline.pdf", "20200707123845"),
        ("http://art.ucalgary.ca/files/ART233-F13-ALL-LEC-outline.pdf", "20200707123845"),
        ("http://english.ucalgary.ca/files/ENGL598A.3-S08-LEC2-outline.pdf", "20200707123845"),
        ("http://hist.ucalgary.ca:80/courses/Sp2005/HTST%20331%20Course%20Outline%20_2_.pdf", "20200707123845")])
    assert [(r["subject"], r["number"], r["term"], r["sections"]) for r in rows] == [
        ("ECON", "203", "Winter 2017", "LEC 1"), ("ECON", "201", "Spring 2015", "LEC 1"), ("ART", "233", "Fall 2013", "all lectures"),
        ("ENGL", "598A.3", "Summer 2008", "LEC 2")]
    assert rows[0]["url"] == f"https://web.archive.org/web/20240201144649/{UNITIS}ECON203/W2017/LEC1/ECON203-W2017-LEC1-outline.pdf"
    assert len(unread) == 1


@pytest.mark.parametrize("path, got", [
    ("teams/2/Course_Outlines/Winter_2025/SOWK_412_S03_Hoselton_W2025.pdf", ("SOWK", "412", "S03", "Winter 2025")),
    ("teams/2/Course_Outlines/Winter_2027/SOWK_604_S01_Richard_Winter_2027.pdf", ("SOWK", "604", "S01", "Winter 2027")),
    ("Course_Outlines/Winter_2022/SOWK_412_B01_B02_B03_W22_with%20EDI%20revision_final.pdf", ("SOWK", "412", "B01 and B02 and B03", "Winter 2022")),
    ("teams/2/Course_Outlines/SOWK%20_641_S01_Archer_Kuhn_W_2024.pdf", ("SOWK", "641", "S01", "Winter 2024")),
    ("Course_Outlines/Fall_2020/SOWK-355-S01-Lee-F20.pdf", ("SOWK", "355", "S01", "Fall 2020")),
    ("Course_Outlines/Fall_2019/SOWK_610.02_2_McLuckie_F19(2).pdf", ("SOWK", "610.02", None, "Fall 2019")),
    ("Course_Outlines/Fall_2022/SOWK_662AB_S04_McIntosh_F2022.pdf", ("SOWK", "662AB", "S04", "Fall 2022")),
    ("teams/1/Course%20Outline%20Directory/2026/Spring/ARCH201_P26_Upload.pdf", ("ARCH", "201", None, "Spring 2026")),
    ("teams/1/Course%20Outline%20Directory/2023/Fall/DSGN%20201%20Upload.pdf", ("DSGN", "201", None, "Fall 2023"))])
def test_page_links(path, got):
    rows, unread = fp.read_page(f'<a href="{SW}{path}"></a><a href="{SW}{path}">Practicum II</a>', SW)
    assert [(r["subject"], r["number"], r["sections"], r["term"], r["words"]) for r in rows] == [(*got, "Practicum II")] and not unread


def test_a_relative_link_is_of_the_page_it_is_on():
    rows, _ = fp.read_page('<a href="/sites/default/files/Course_Outlines/Fall_2020/SOWK-355-S01-Lee-F20.pdf">x</a>', "https://socialwork.ucalgary.ca/bsw")
    assert rows[0]["url"] == SW + "Course_Outlines/Fall_2020/SOWK-355-S01-Lee-F20.pdf"


def test_a_file_with_no_course_or_term_is_kept_apart():
    rows, unread = fp.read_page(f'<a href="{SW}msw-learning-outcomes-may-2017.pdf">Outcomes</a><a href="{SW}SOWK_412_S01.pdf">Practicum</a>', SW)
    assert not rows and [u["words"] for u in unread] == ["Outcomes", "Practicum"]


def test_sections_go_by_number():
    rows = [{"subject": "ECON", "number": "201", "term": "Fall 2021", "sections": s, "url": u} for s, u in (("LEC 10", "a"), ("LEC 2", "b"), ("LEC 1", "c"))]
    assert [r["sections"] for r in sorted(rows, key=fp.order)] == ["LEC 1", "LEC 2", "LEC 10"]


def test_a_dropped_connection_is_asked_again_and_a_404_is_gone(monkeypatch):
    answers = [ConnectionResetError(), fp.urllib.error.HTTPError("u", 503, "busy", {}, None), fp.urllib.error.HTTPError("u", 404, "no", {}, None)]
    monkeypatch.setattr(fp.time, "sleep", lambda s: None)
    monkeypatch.setattr(fp.urllib.request, "urlopen", lambda *a, **k: (_ for _ in ()).throw(answers.pop(0)))
    assert fp.gone("https://x") and not answers
    monkeypatch.setattr(fp.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(b"%PDF-1.5 \xe2\xe3"))
    assert not fp.gone("https://x")


def test_the_committed_file_is_whole():
    doc = json.loads(fp.OUT.read_text())
    sites = {c["url"].split("/")[2] for c in doc["credits"]}
    assert {r["url"].split("/")[2] for r in doc["outlines"]} == sites
    assert max(Counter((r["subject"], r["number"], r["url"]) for r in doc["outlines"]).values()) == 1
    assert doc["outlines"] == sorted(doc["outlines"], key=fp.order)
    assert {"ECON", "SOCI", "ENGL", "PHIL", "HTST", "POLI", "SOWK", "DSGN"} <= {r["subject"] for r in doc["outlines"]}


def test_archived_rows_are_kept_unless_asked_for(monkeypatch, tmp_path):
    row = lambda url: {"subject": "ECON", "number": "201", "sections": None, "term": "Fall 2015", "words": None, "url": url}
    held = {"outlines": [row(fp.ARCHIVE + "web/1/a.pdf"), row("https://old")], "unread": [{"words": None, "url": fp.ARCHIVE + "web/1/b.pdf"}]}
    (tmp_path / "held.json").write_text(json.dumps(held))
    monkeypatch.setattr(fp, "OUT", tmp_path / "held.json")
    monkeypatch.setattr(fp, "PAGES", {})
    assert fp.fetch(archive=False) == (held["outlines"][:1], held["unread"])


def test_an_empty_archive_list_is_not_cached(monkeypatch, tmp_path):
    monkeypatch.setattr(fp, "CACHE", tmp_path)
    monkeypatch.setattr(fp, "get", lambda url: "\n")
    with pytest.raises(AssertionError, match="econ"):
        fp.archived("econ")
    assert not list(tmp_path.iterdir())
