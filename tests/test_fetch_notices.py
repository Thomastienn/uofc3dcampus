import datetime
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_notices as fn  # noqa: E402

TODAY = datetime.date(2026, 12, 25)
STUDENTS = """<p>Closed Dec. 26, outside of any block</p>
<div class="homepage layout-blocks-ucws-hero-cta container-fluid"><div class="col-text"><div class="cta-content light left">
  <h1>Upcoming campus closure</h1>
  <p>The university will be closed from noon on Dec. 24, 2026 through Jan. 3, 2027. Campus will reopen on Jan. 4, 2027.&nbsp;</p>
  <div class="btn-wrapper"><a href="https://www.ucalgary.ca/registrar/dates">View academic dates</a></div>
</div></div></div>
<div class="layout-blocks-ucws-thumbnail container-fluid"><div class="media-body"><h3>Winter Term Block Week</h3>
  <p>Block Week runs Jan. 4-8, 2027. The drop deadline for Block Week is Jan. 4.</p></div></div>"""
REGISTRAR = """<div class="layout-blocks-ucws-text container-fluid block text"><div class="row"><h2>
      Holiday office closure
    </h2></div><div class="row left">
  <p>Enrolment Services will be closed from noon on Dec. 24, 2026. Enrolment Services will reopen for advising on Jan. 4, 2027. The Undergraduate Admissions Office will reopen on Jan. 5, 2027.</p>
  <p>Online fee payments made Dec. 22, 2026 to Jan. 4, 2027 won't be processed to student accounts until Jan. 6, 2027.</p>
  <p>Please be advised of an upcoming scheduled outage of PeopleSoft (my.ucalgary.ca) from <strong>noon on Thursday, Dec. 24, to noon
  on Wednesday, Dec. 30, 2026</strong>.&nbsp; It will be unavailable.<br><br><strong>Not available:</strong><br>Add/drop/swap courses&nbsp;</p>
  <ul><li>Service Requests</li></ul></div></div>"""
BOOKSTORE = """<div class="alert-bar alert alert-dismissible fade show" role="alert">
  <button type="button" class="close"><span aria-hidden="true">&times;</span></button>
  <p><strong>The Bookstore is closed for the Holidays. &nbsp;We will reopen January 4th 2027 at 9am. Warmest Wishes!</strong></p></div>
  <div class="top-bar"><p>Closed Dec. 26</p></div>"""


def block(*inner):
    return f'<div class="layout-blocks-ucws-text block">{"".join(inner)}</div>'


def read(html, css=fn.BLOCK, today=TODAY, place=None):
    return fn.notices(fn.paragraphs(html, css), today, place)


def test_the_campus_closure():
    assert read(STUDENTS) == [{
        "title": "Upcoming campus closure", "from": "2026-12-24", "to": "2027-01-04", "reopens": "2027-01-04",
        "text": "The university will be closed from noon on Dec. 24, 2026 through Jan. 3, 2027. Campus will reopen on Jan. 4, 2027."}]


def test_an_outage_under_another_notices_heading_gets_its_own_title_and_dates():
    office, outage = read(REGISTRAR)
    assert (office["title"], office["from"], office["to"]) == ("Holiday office closure", "2026-12-24", "2027-01-05")
    assert "reopens" not in office and "reopens" not in outage  # two offices, two days
    assert (outage["title"], outage["from"], outage["to"]) == ("Upcoming scheduled outage of PeopleSoft (my.ucalgary.ca)", "2026-12-24", "2026-12-30")
    assert outage["text"].endswith("Dec. 30, 2026. It will be unavailable.\nNot available:\nAdd/drop/swap courses\nService Requests")


def test_the_bookstores_bar_is_about_its_place_and_says_only_when_it_ends():
    assert read(BOOKSTORE, "alert-bar", place="ucalgary-bookstore-msc") == [{
        "title": "The Bookstore is closed for the Holidays", "to": "2027-01-04", "reopens": "2027-01-04", "place": "ucalgary-bookstore-msc",
        "text": "The Bookstore is closed for the Holidays. We will reopen January 4th 2027 at 9am. Warmest Wishes!"}]


@pytest.mark.parametrize("text, want", [
    ("Washrooms will be closed on Jan. 15.", ("2027-01-15", "2027-01-15")),
    ("Water outage January 15 from 8 a.m. to noon.", ("2027-01-15", "2027-01-15")),
    ("The door is closed until Jan. 15.", (None, "2027-01-15")),
    ("We are closed. We reopen on Friday, Jan. 15.", (None, "2027-01-15")),
])
def test_one_date_is_the_day_itself_or_only_the_end_never_a_start_nobody_printed(text, want):
    [n] = read(block(f"<p>{text}</p>"))
    assert (n.get("from"), n["to"]) == want


def test_not_reopening_is_no_reopening():
    assert "reopens" not in read(block("<p>The pool is closed. It will not reopen on Jan. 4, 2027.</p>"))[0]


def test_a_notice_needs_a_date_and_must_not_be_over():
    assert read(block("<h2>Pool closure</h2><p>The pool is closed until further notice.</p>")) == []
    ends = block("<h2>Pool closure</h2><p>December 20 to 25, 2026</p>")
    assert [n["to"] for n in read(ends)] == ["2026-12-25"] and read(ends, today=datetime.date(2026, 12, 26)) == []


@pytest.mark.parametrize("text, want", [
    ("Dec. 24 to Jan. 4, 2027", ["2026-12-24", "2027-01-04"]),  # the year of the one that has it does not fit both
    ("Friday, January 2", ["2027-01-02"]),
    ("December 25-26 and Dec. 31", ["2026-12-25", "2026-12-26", "2026-12-31"]),
    ("Sept. 5th, 2027", ["2027-09-05"]),
    ("Dec. 24 to 5 p.m., Dec. 27 - 10:30", ["2026-12-24", "2026-12-27"]),
    ("Dec. 24 to 12 noon", ["2026-12-24"]),
    ("December 2026, Room 12, Deck 4, Feb. 30", []),
])
def test_dates_as_they_are_printed(text, want):
    assert [str(d) for d in fn.dates(text, TODAY)] == want


ROWS = [{"site": "Main Campus Buildings", "place": "AD - Administration", "door": None, "regular": "M-F 0600-1900", "weekend": "Sat/Sun Secured",
         "Holiday Hours": "Secured Dec 24th at 1200 - Jan 4th"}]


@pytest.fixture
def web(monkeypatch, tmp_path):
    """The pages the script reads: {url: html}; a url taken out, or a list set to None, fails."""
    pages = {page: STUDENTS if id == "students" else BOOKSTORE if id == "bookstore" else block("<p>Nothing new</p>") for id, _, page, _, _ in fn.PAGES}
    pages["hours"] = ROWS
    pages["clubs"] = {"read": "2026-12-25", "clubs": [{"name": "Chess Club", "seen": "2026-09"}]}
    repo = tmp_path / "hours.json"
    repo.write_text(json.dumps({"rows": ROWS, "note": "Updated April 2026", "fetched": "2026-12-11"}))
    monkeypatch.setattr(fn.fetch_hours, "OUT", repo)
    monkeypatch.setattr(fn, "get", lambda url: pages[url])
    monkeypatch.setattr(fn.fetch_clubs, "read_clubs", lambda old, today: pages["clubs"])
    monkeypatch.setattr(fn.fetch_hours, "read", lambda: ([dict(r) for r in pages["hours"]], "Updated December 2026"))
    return pages


def written(folder):
    return json.loads((folder / "notices.json").read_text())


def test_a_day_with_nothing_new_writes_the_same_file(web, tmp_path):
    assert fn.main(tmp_path, TODAY) == 0
    first = (tmp_path / "notices.json").read_bytes()
    assert fn.main(tmp_path, TODAY) == 0 and (tmp_path / "notices.json").read_bytes() == first
    assert written(tmp_path)["hours"] == {"updated": "Updated December 2026", "fetched": "2026-12-25", "buildings": {"AD": [
        {"place": "AD - Administration", "door": None, "regular": "M-F 0600-1900", "weekend": "Sat/Sun Secured", "holiday": "Secured Dec 24th at 1200 - Jan 4th"}]}}


def test_a_source_that_fails_keeps_what_it_said_and_the_others_go_on(web, tmp_path):
    fn.main(tmp_path, TODAY)
    before = written(tmp_path)
    del web["https://www.ucalgary.ca/current-students"]
    web["hours"] = None
    del web["clubs"]
    web["https://www.ucalgary.ca/ancillary/parking"] = "<html>a page with no blocks</html>"
    web["https://shop.ucalgary.ca/"] = "<html>no bar</html>"
    assert fn.main(tmp_path, TODAY + datetime.timedelta(1)) == 1
    after = written(tmp_path)
    was, now = ({s["id"]: s for s in d["sources"]} for d in (before, after))
    assert after["clubs"] == before["clubs"] == {"read": "2026-12-25", "clubs": [{"name": "Chess Club", "seen": "2026-09"}]}
    assert after["hours"] == before["hours"] and now["students"] == was["students"] and now["parking"] == was["parking"]
    assert was["students"]["notices"] and now["food"]["read"] == "2026-12-26"
    assert was["bookstore"]["notices"] and now["bookstore"]["notices"] == []


def test_a_first_run_without_the_hours_list_has_the_repos_copy(web, tmp_path):
    web["hours"] = None
    assert fn.main(tmp_path, TODAY) == 1
    assert {**written(tmp_path)["hours"], "buildings": None} == {"updated": "Updated April 2026", "fetched": "2026-12-11", "buildings": None}


def test_new_hours_are_noted_once_with_the_day_they_were_seen(web, tmp_path):
    fn.main(tmp_path, TODAY)
    web["hours"] = [{**ROWS[0], "regular": "M-F 0600-2200"}]
    for later in (1, 2):
        fn.main(tmp_path, TODAY + datetime.timedelta(later))
        assert written(tmp_path)["hours"]["buildings"]["AD"][0]["changed"] == {
            "date": "2026-12-26", "was": {"regular": "M-F 0600-1900", "weekend": "Sat/Sun Secured"}}
