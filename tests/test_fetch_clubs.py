import datetime
import json
import sys
from pathlib import Path

import pymupdf
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_clubs as fc  # noqa: E402

TODAY = datetime.date(2026, 12, 30)
FILES = "https://su.ucalgary.ca/wp-content/uploads/"


def sheet(*rows):
    """A PDF of (y, cells at their x)."""
    doc = pymupdf.open()
    page = doc.new_page(width=1000, height=1600)
    for y, *cells in rows:
        for x, text in cells:
            page.insert_text((x, y), text)
    return doc.tobytes()


# rows and positions of ClubsWeek-Monday.pdf, 2026-09
SEPTEMBER = sheet((40, (203, "MONDAY")), (60, (28, "Table Number"), (213, "NORTH COURTYARD")), (80, (82, "1"), (102, "Urban Calgary Students Association")),
                  (100, (80, "2"), (100, "Muslims Without Borders: UCalgary")), (120, (80, "3")), (147, (188, "South Courtyard")),
                  (170, (75, "65"), (100, "Univeristy of Calgary Trivia Club")), (190, (75, "66"), (100, "CJSW")))
# and of Mon-List-2026-Jan19-21.pdf: by table, by name right of it, and a name on two lines around its number
JANUARY = sheet((43, (423, "MONDAY")), (91, (180, "North Courtyard"), (620, "North Courtyard")), (116, (53, "Table Number"), (287, "Club"), (629, "Club"), (817, "Table Number")),
                (136, (170, "Yellow = has access to power"), (610, "Yellow = has access to power")), (155, (130, "1"), (145, "Dungeons & Dragons Club"), (480, "ACT YYC"), (889, "36")),
                (170, (145, "Association of Korean-Canadian Scientists and"), (480, "AIESEC Calgary"), (889, "53")), (178, (127, "2")), (186, (145, "Engineers University of Calgary Chapter")),
                (200, (127, "3"), (145, "Women in Science and Engineering"), (480, "Bhakti Yoga Club"), (889, "41")), (223, (127, "4"), (145, "Women in Politics")))


def test_a_sheet_gives_table_courtyard_and_name():
    assert fc.tables(SEPTEMBER) == [(1, "North", "Urban Calgary Students Association"), (2, "North", "Muslims Without Borders: UCalgary"),
                                    (65, "South", "Univeristy of Calgary Trivia Club"), (66, "South", "CJSW")]
    assert fc.tables(JANUARY) == [(1, "North", "Dungeons & Dragons Club"), (2, "North", "Association of Korean-Canadian Scientists and Engineers University of Calgary Chapter"),
                                  (3, "North", "Women in Science and Engineering"), (4, "North", "Women in Politics")]


def test_a_map_of_the_tables_gives_none_alone_or_after_a_list():
    table_map = [(60, (150, "NORTH COURTYARD (Monday)")), (90, (292, "3"), (400, "4")), (110, (260, "The Children's"), (400, "Artificial")), (130, (62, "2"), (90, "Political Review"))]
    assert fc.tables(sheet(*table_map)) == []
    doc = pymupdf.open(stream=SEPTEMBER, filetype="pdf")
    doc.insert_pdf(pymupdf.open(stream=sheet(*table_map), filetype="pdf"))
    assert fc.tables(doc.tobytes()) == fc.tables(SEPTEMBER)


def test_a_sheets_spelling_finds_its_club():
    find = fc.finder([{"name": n} for n in ("Chemistry Students' Association", "Chemistry Students' Chapter", "Biology Students' Association", "Hong Kong Students’ Association",
                                            "Women’s Harmony, Empowerment, and Resilience in AI", "Undergraduate Access-to-Justice", "University of Calgary Trivia Club")])
    for said, name in {"Chemistry Students Chapter": "Chemistry Students' Chapter", "Chemistry Students' Association": "Chemistry Students' Association",
                       "HerAI (Women's Harmony, Empowerment, and Resilience in AI)": "Women’s Harmony, Empowerment, and Resilience in AI", "Hong Kong Stundents' Association": "Hong Kong Students’ Association",
                       "Undergraduate Access 2 Justice": "Undergraduate Access-to-Justice", "Univeristy of Calgary Trivia Club": "University of Calgary Trivia Club"}.items():
        assert find(said)["name"] == name
    assert find("Biomechanics Student Association") is None and find("Merlin Example") is None


@pytest.mark.parametrize("said, kept", [
    ("Open to anyone interested. Please email us at someone@gmail.com for any membership inquiries.", "Open to anyone interested."),
    ("Become a member here: https://forms.gle/1GRC\r\n\r\nBINF Club provides support.", "BINF Club provides support."),
    ("Movement, nutrition, and more.&nbsp;Follow us on IG @breatheeasyuofc!\n", "Movement, nutrition, and more. Follow us on IG @breatheeasyuofc!"),
    ("We develop a bionic arm for surgery, inspired by Dr. Example's research on space. Her work explored more.", "We develop a bionic arm for surgery…"),
    ("Call 403-555-0100 to join.", ""),
])
def test_a_summary_has_no_address_number_or_person(said, kept):
    assert fc.about(said) == kept


def org(i, **more):
    return {"Name": f"Club {i} ", "ShortName": f"C{i}", "Summary": f"What {i} does.", "CategoryNames": ["Academic"], "WebsiteKey": f"club{i}", "Status": "Active", "Visibility": "Public", **more}


OLD = {"read": "2026-12-29", "week": "2026-09", "clubs": [{"name": "Persian Students Network", "seen": "2026-09"}, {"name": "CJSW", "seen": "2026-09", "place": "CJSW Radio"}, {"name": "NUTV", "seen": "2025-12", "place": "NUTV"},
                                                          {"name": "Kula Ring", "seen": "2026-01", "place": "Kula Ring (anthropology club)"}]}


@pytest.fixture
def web(monkeypatch):
    """The addresses the reader asks: ClubHub with 300 clubs, September's sheets, and the calendar with January's week."""
    pages = {"list": [org(i) for i in range(300)] + [org(300, Name="Kula Ring", ShortName="Kula Ring", CategoryNames=[]), org(301, Status="Frozen")],
             "days": ["2027-01-18", "2027-01-19", "2027-01-20"], "sheets": ["2026/09/ClubsWeek-Monday.pdf", "2026/08/SU-Clubs-Manual-Monday.docx"], "asked": []}

    def get(url):
        pages["asked"].append(url)
        if url == fc.LIST:
            return json.dumps({"@odata.count": pages.get("count", len(pages["list"])), "value": pages["list"]}).encode()
        if url.startswith(fc.DAYS):
            return json.dumps({"events": [{"title": "Clubs Week, presented by BMO", "start_date": f"{d} 09:00:00"} for d in pages["days"]] + [{"title": "Den Night", "start_date": "2027-01-15 20:00:00"}]}).encode()
        return "".join(f'<a href="/wp-content/uploads/{s}">' for s in pages["sheets"]).encode() if url == fc.WEEK else pages[url]
    monkeypatch.setattr(fc, "get", get)
    return pages


def test_the_list_is_clubhubs_and_the_media_that_have_a_room(web):
    doc = fc.read_clubs(OLD, TODAY)
    got = {c["name"]: c for c in doc["clubs"]}
    assert len(got) == 302 and "Club 301" not in got, "not active"
    assert got["Club 7"] == {"name": "Club 7", "seen": "2026-12", "page": "https://suuofc.campuslabs.ca/engage/organization/club7", "short": "C7", "about": "What 7 does.", "kinds": ["Academic"]}
    assert got["Kula Ring"]["place"] == "Kula Ring (anthropology club)" and not {"kinds", "short"} & set(got["Kula Ring"])
    assert got["CJSW"] == OLD["clubs"][1]
    assert "Persian Students Network" not in got, "on an old sheet only"
    assert "NUTV" not in got, "a year without a sign of it"
    assert doc["week"] == "2026-09" and not any(u.endswith(".pdf") for u in web["asked"]), "September's sheets are not January's"


def test_the_next_weeks_sheets_are_taken_up_once_they_are_out_and_dropped_after_it(web):
    names = [f"Club {i}" for i in range(97)] + ["CJSW"]
    web["sheets"] = ["2026/09/ClubsWeek-Monday.pdf", "2027/01/Tue-List-2027-Jan18-20.pdf", "2027/01/Clubs-Week-Allocated-Days-List.pdf"]
    web[FILES + "2027/01/Tue-List-2027-Jan18-20.pdf"] = sheet((20, (180, "North Courtyard")), (35, (53, "Table Number"), (287, "Club")), *((50 + 15 * i, (127, str(i + 1)), (150, n)) for i, n in enumerate(names)))
    doc = fc.read_clubs(OLD, datetime.date(2027, 1, 16))
    got = {c["name"]: c for c in doc["clubs"]}
    assert doc["week"] == "2027-01" and got["Club 4"]["tables"] == [{"day": "2027-01-19", "table": 5, "courtyard": "North"}]
    assert got["CJSW"]["seen"] == "2027-01" and "tables" not in got["Club 200"]
    assert any("tables" in c for c in fc.read_clubs(doc, datetime.date(2027, 1, 20))["clubs"]), "the last day"
    assert not any("tables" in c for c in fc.read_clubs(doc, datetime.date(2027, 1, 21))["clubs"])


def test_a_day_is_read_once(web):
    doc = fc.read_clubs(OLD, TODAY)
    web["asked"].clear()
    assert fc.read_clubs(doc, TODAY) is doc and not web["asked"]
    assert len(fc.read_clubs({**OLD, "read": str(TODAY)}, TODAY)["clubs"]) == 302, "a file from before the list was read is not the day's"


def test_a_part_of_the_list_and_a_sheet_that_changed_are_refused(web):
    doc = fc.read_clubs(OLD, TODAY)
    web["count"] = 385
    with pytest.raises(ValueError, match="only 301 clubs"):
        fc.read_clubs(OLD, TODAY)
    del web["count"], web["list"][205:]
    with pytest.raises(ValueError, match="only 205 clubs on the list, 301 before"):
        fc.read_clubs({**doc, "read": "2026-12-29"}, TODAY)
    web["list"] = [org(i) for i in range(300)]
    web["sheets"] = ["2027/01/Mon-List.pdf"]
    web[FILES + "2027/01/Mon-List.pdf"] = JANUARY
    with pytest.raises(ValueError, match="only 4 clubs on the Clubs Week sheets"):
        fc.read_clubs(doc, datetime.date(2027, 1, 16))


def test_the_file_has_no_address_and_every_club_of_the_list():
    clubs = json.loads(fc.OUT.read_text())["clubs"]
    assert sum("page" in c for c in clubs) > 300 and all(c.get("about") for c in clubs if "page" in c)
    assert not [c["name"] for c in clubs if fc.ADDRESS.search(c.get("about", "")) or fc.PERSON.search(c.get("about", ""))]
