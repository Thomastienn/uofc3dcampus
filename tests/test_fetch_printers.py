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
    (LIST[3], "Printer (SH, floor 1)", "SH/F01", None, "Basement, outside computer labs"),
    (LIST[4], "Printers (TFDL, every floor)", "TFDL/F01", None, "By the Printer Station signs"),
    (LIST[7], "Printer (DC, basement)", "DC/FB1", None, "Listed as “Dining Centre 02”"),
    (LIST[6], "Printer (Crowsnest Hall)", None, None, "Lobby"),
    (LIST[5], "Printers (Downtown Campus 1)", None, None, "Floors 5, 6, 8, 11 and 13"),
])
def test_a_line_is_put_where_it_says(line, title, floor, room, near):
    s = spot(line)
    assert (s["title"], s["floorId"], s["room"], s.get("near")) == (title, floor, room, near)
    assert s["precision"] == ("room" if room else "building") and "why" not in s


def test_a_line_we_cannot_place_is_kept_with_why_and_is_no_place(tmp_path, monkeypatch):
    lost = [spot(line) for line in LIST[8:]]
    assert all(s["why"] and "x" not in s for s in lost) and len(lost) == 2
    monkeypatch.setattr(fp, "OUT", tmp_path / "printers.json")
    fp.OUT.write_text(json.dumps({"credits": [{"what": "Student printers"}], "spots": [{"id": str(i), **s} for i, s in enumerate(lost + [spot(LIST[0])])]}))
    got, credit = fp.places(Campus())
    assert [(p["name"], p["kind"], p["note"], p["source"]) for p in got] == [("Printer (AB 611)", "printer", "AB", credit["what"])]


def test_a_page_that_no_longer_says_a_line_of_ours_stops_the_script():
    with pytest.raises(SystemExit):
        fp.says_all({fp.IT: "", fp.PRINT: "", fp.LOAD: "", fp.COPY: ""})
