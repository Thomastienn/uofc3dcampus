import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import fetch_printers as fp  # noqa: E402

LIST = ["AB 611 (outside the Integrated Arts Media Lab)", "MS 110 Hallway", "SS 018 (Arts Faculty Computer Lab)", "SH Basement (outside computer labs)", "TFDL (All floors, several printers per floor)",
        "UCDC1 (floors 5, 6, 8, 11 and 13)", "Crowsnest Hall Lobby", "Dining Centre 02", "ES 999", "Somewhere New"]
PAGE = """<p>outside</p><article id="article" class="x"><ul><li><strong>Email: </strong>Email <a href="mailto:studentprinting&#64;ucalgary.ca">studentprinting&#64;ucalgary.ca</a></li>
<li>visit <a href="https://printhost.ucalgary.ca:9164/setup">it</a> https://printhost.ucalgary.ca:9164/setup.</li>
<li>Student printers charge 8 cents per page for black and white and 20 cents per page for colour. Ex. If you print one black and white page double sided
(text on both sides of the page) you will be charged 16 cents.</li></ul>
<p>Student printing only works at specific printers at these locations (signs):</p><ul>""" + "".join(f"<li>{x}</li>" for x in LIST) + "</ul></article>"


class Campus:
    """Rooms by building; a floor is its building's id and level."""

    rooms = {("AB", "611"): "06", ("MS", "110Z"): "01", ("SS", "18"): "B1"}
    buildings = {b: {"names": [b]} for b in ("AB", "MS", "SS", "ES", "SH", "TFDL", "DC")}
    layout = {b: {"center": (1, 2)} for b in buildings}

    def floor(self, b, level):
        return f"{b}/F{level}"

    def room(self, b, number):
        level = self.rooms.get((b, number))
        return level and (self.floor(b, level), number, 3, 4)


def spot(line):
    return fp.place_line(line, Campus(), {"UCDC1": ("Downtown Campus 1", "801 7th Avenue SW", (51.046, -114.079))})


def test_the_article_gives_the_price_the_addresses_and_only_its_last_list():
    use, listed = fp.article(PAGE)
    assert use == {"blackWhite": 0.08, "colour": 0.2, "email": "studentprinting@ucalgary.ca", "setup": "https://printhost.ucalgary.ca:9164/setup"}
    assert listed == LIST


@pytest.mark.parametrize("gone", ["8 cents per page", "you will be charged", "specific printers at these locations", "/setup", 'id="article"'])
def test_an_article_worded_anew_stops_the_script(gone):
    with pytest.raises(SystemExit):
        fp.article(PAGE.replace(gone, ""))


def test_a_list_cut_short_stops_the_script():
    with pytest.raises(SystemExit):
        fp.article(PAGE.replace("<li>ES 999</li><li>Somewhere New</li>", ""))


@pytest.mark.parametrize("line, title, floor, room, near", [
    (LIST[0], "Printer (AB 611)", "AB/F06", "611", "Outside the Integrated Arts Media Lab"),
    (LIST[1], "Printer (MS 110 hallway)", "MS/F01", "110Z", None),
    (LIST[2], "Printer (SS 18)", "SS/FB1", "18", "Arts Faculty Computer Lab"),
    (LIST[3], "Printer (SH, basement)", "SH/F01", None, "Outside computer labs"),
    (LIST[4], "Printers (TFDL, every floor)", "TFDL/F01", None, "By the Printer Station signs"),
    (LIST[7], "Printer (Dining Centre 02)", "DC/FB1", None, None),
    (LIST[6], "Printer (Crowsnest Hall)", None, None, "Lobby"),
    (LIST[5], "Printers (Downtown Campus 1)", None, None, "Floors 5, 6, 8, 11 and 13"),
])
def test_a_line_is_put_where_it_says(line, title, floor, room, near):
    s = spot(line)
    assert (s["title"], s["floorId"], s["room"], s.get("near")) == (title, floor, room, near)
    assert s["precision"] == ("room" if room else "building") and "why" not in s
    assert ("guess" in s) == (line in (LIST[3], LIST[7])), "a floor the list does not name is a guess"


def test_a_line_we_cannot_place_is_kept_with_why_and_is_no_place(tmp_path, monkeypatch):
    lost = [spot(line) for line in LIST[8:]]
    assert all(s["why"] and "x" not in s for s in lost) and len(lost) == 2
    monkeypatch.setattr(fp, "OUT", tmp_path / "printers.json")
    fp.OUT.write_text(json.dumps({"credits": [{"what": "Student printers"}], "spots": [{"id": str(i), **s} for i, s in enumerate(lost + [spot(LIST[0])])]}))
    got, credit = fp.places(Campus())
    assert [(p["name"], p["kind"], p["note"], p["source"]) for p in got] == [("Printer (AB 611)", "printer", "AB", credit["what"])]


def test_the_downtown_tower_is_where_the_university_maps_it():
    name, address, (lat, lon) = fp.tower()["UCDC1"]
    assert (name, address) == ("Downtown Campus 1", "801 7th Avenue SW") and 51.04 < lat < 51.05 and -114.09 < lon < -114.07


PRINT = """There is at least one printer on every floor of the TFDL. Look for the Printer Station signs. 3. TAP: Go to any printer and tap your Unicard on the card
reader on the RIGHT of the top of the printer. Select <b>Print Release</b> to open your jobs. LOGOUT : Tap card again or select LOGOUT. Other users may also print in the TFDL:
You must reserve a computer workstation. The requirement limits other users’ access to printing to the hours set forth on the above-linked booking page. Purchase a card on
the first floor of the TFDL. Guest cards cost $1 and additional money can be loaded. Only cash. It does not provide change. Obtain a Guest Login from the service desk."""
LOAD = """Load money using a credit card by visiting the <a>Unicard Homepage</a> and selecting My Account. Use cash to load money through red Unicard machines, located at the 1st
floor of the TFDL, outside the Bookstore in MacEwan Student Centres, and new purEATery in HSC. Or debit/credit cards at the Campus Service Centre located in the main lobby of International House."""
COPY = """Funds (cost .08 for B/W and .20 for colour). Select Copier option. Use either the document feeder or open lid. Hit START. touch LOGOUT. with a Guest Unicard:
Swipe Guest Unicard on the Ricoh printer. Press login."""
SEND = """with your document attached. All emailed jobs print as black and white and double sided. iOS, Android, laptop (windows/mac). This only works from on campus (AirUC secure wifi)
and allows colour printing. Select the printer named “Student” when printing. The TFDL, and most computer labs, have many."""


def test_our_words_stand_while_the_pages_say_them():
    pages = {fp.IT: SEND, fp.PRINT: PRINT, fp.LOAD: LOAD, fp.COPY: COPY}
    assert {k: len(v) for k, v in fp.says_all(pages).items()} == {"send": 3, "collect": 3, "copy": 1, "load": 3, "guest": 5}
    for url, was, now in [(fp.COPY, ".08", ".10"), (fp.PRINT, "cost $1", "cost $2"), (fp.LOAD, "purEATery", "cafe"), (fp.IT, "“Student”", "“Print”")]:
        with pytest.raises(SystemExit):
            fp.says_all({**pages, url: pages[url].replace(was, now)})


def test_a_page_that_no_longer_says_a_line_of_ours_stops_the_script():
    with pytest.raises(SystemExit):
        fp.says_all({fp.IT: "", fp.PRINT: "", fp.LOAD: "", fp.COPY: ""})
