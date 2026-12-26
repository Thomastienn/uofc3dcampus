import datetime
import sys
from pathlib import Path

import pymupdf
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_clubs as fc  # noqa: E402

TODAY = datetime.date(2026, 12, 26)


def sheet(*rows):
    """A PDF whose rows are cells at their x."""
    doc = pymupdf.open()
    page = doc.new_page()
    for i, row in enumerate(rows):
        for x, text in row:
            page.insert_text((x, 40 + 18 * i), text)
    return doc.tobytes()


def test_names_reads_both_kinds_of_sheet():
    by_table = sheet([(50, "Table Number"), (150, "NORTH COURTYARD")], [(50, "1"), (150, "Chess Club")], [(50, "2")], [(50, "3"), (150, "Arts for Alzheimer's")])
    by_club = sheet([(50, "Club Name"), (300, "Monday")], [(50, "Chess Club"), (300, "12"), (360, "12")], [(50, "Vegan Club"), (360, "7")])
    assert list(fc.names(by_table)) == ["Chess Club", "Arts for Alzheimer's"]
    assert list(fc.names(by_club)) == ["Chess Club", "Vegan Club"]


def test_merge_joins_spellings_and_keeps_different_clubs():
    assert fc.key("Undergraduate Access 2 Justice") == fc.key("Undergraduate Access-to-Justice")
    rows = [("Univeristy of Calgary Trivia Club", "2026-09"), ("University of Calgary Trivia Club", "2026-09"), ("Trivia Club", "2026-01"),
            ("Hong Kong Stundents' Association", "2026-09"), ("Hong Kong Students' Association", "2026-09"),
            ("Biology Students' Association", "2026-01"), ("Biomechanics Student Association", "2026-01")]
    assert fc.merge(rows) == [("Biology Students' Association", "2026-01"), ("Biomechanics Student Association", "2026-01"),
                              ("Hong Kong Students' Association", "2026-09"), ("University of Calgary Trivia Club", "2026-09")]


@pytest.fixture
def web(monkeypatch):
    clubs = [f"Club of Topic{chr(97 + i // 26)}{chr(97 + i % 26)}x" for i in range(70)]
    pages = {fc.WEEK: b'<a href="/wp-content/uploads/2026/09/ClubsWeek-Monday.pdf">Monday</a><a href="/wp-content/uploads/2026/08/Manual.pdf">Manual</a>',
             fc.CALENDAR: b"BEGIN:VEVENT\r\nX-HOSTS:Late Night\r\n  Knitters\r\nEND:VEVENT\r\n",
             "https://su.ucalgary.ca/wp-content/uploads/2026/09/ClubsWeek-Monday.pdf": clubs}
    monkeypatch.setattr(fc, "names", lambda names: names)
    monkeypatch.setattr(fc, "get", pages.__getitem__)
    return pages, clubs


def test_the_list_follows_the_clubs(web):
    _, clubs = web
    clubs += ["Ann Example", "Vegan Club", "Best Buddies", "CJSW"]
    old = {"clubs": [{"name": "Gone Club", "seen": "2025-12"}, {"name": "January Club", "seen": "2026-01"}, {"name": "Best Buddies", "seen": "2026-01"}]}
    got = {c["name"]: c for c in fc.read_clubs(old, TODAY)["clubs"]}
    assert "Gone Club" not in got, "a year without a sign of it"
    assert got["January Club"]["seen"] == "2026-01"
    assert got["Late Night Knitters"]["seen"] == "2026-12", "hosts an event"
    assert "Ann Example" not in got, "a person's name, on one sheet only"
    assert "Vegan Club" in got, "a club's name, though on one sheet only"
    assert got["Best Buddies"]["seen"] == "2026-09"
    assert got["CJSW"]["place"] == "CJSW Radio"


def test_a_day_is_read_once(web):
    old = fc.read_clubs(None, TODAY)
    web[0].clear()
    assert fc.read_clubs(old, TODAY) is old
    with pytest.raises(KeyError):
        fc.read_clubs(old, TODAY + datetime.timedelta(1))


def test_a_page_that_changed_is_refused(web):
    pages, clubs = web
    del clubs[20:]
    with pytest.raises(ValueError, match="only 20 clubs"):
        fc.read_clubs(None, TODAY)
    pages[fc.WEEK] = b"<p>See you in January</p>"
    with pytest.raises(ValueError, match="no Clubs Week sheets"):
        fc.read_clubs(None, TODAY)
