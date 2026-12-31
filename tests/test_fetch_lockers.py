import sys
from pathlib import Path

import pytest
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_lockers as fl  # noqa: E402
from build_layout import to_world  # noqa: E402

PAGE = """<h4><b>LOCKERS 1/2 PRICE FOR WINTER 2027!</b></h4><p>Book through your <a href="https://my.ucalgary.ca/">my.ucalgary.ca</a> student portal.</p>
<h4><b>LOCKER RENTALS FOR SPRING START ON APRIL 1 AND FALL RENTALS START ON AUGUST 1.</b></h4>
<p>Your Students’ Union (SU) offers an affordable locker program to all current undergraduate students. Administered through Bound and Copied,
approximately 5,000 lockers are available throughout campus. Due to the shortage of lockers, students cannot hold more than one locker at a time.</p>
<h4>HOW TO RENT A LOCKER</h4><p>Be sure to read the details. Lockers for all sessions can be rented through <a href="http://my.ucalgary.ca/">my.ucalgary.ca</a>. Once you’re in the
<strong>Student Centre</strong>, click on <strong>Locker Reservation</strong> from the quick access box.</p>
<h4>Locker Fees</h4><h5>Fall/Winter</h5><ul><li><em>Two(2) semesters</em></li><li>$50.00 – Large locker $40.00 – Small locker</li></ul>
<h5>Spring/Summer</h5><ul><li><em>One(1) semester</em></li><li>$25.00 – Large locker $20.00 – Small locker</li></ul>
<p>Please note:</p><ul><li>There are no cancellations or refunds after the fee deadline;</li><li>There is a $10.00 charge per bag.</li></ul>
<h4>LOCKER LOCATIONS (Google Map):</h4>
<p>Locker must be cleared of personal contents by the last day of exams. Items will be held for 60 days at which time contents will be donated to charity. More.</p>"""


def pin(name, lines, at):
    return f"<Placemark><name>{name}</name><description><![CDATA[{lines}]]></description><Point><coordinates>\n {at[1]},{at[0]},0\n</coordinates></Point></Placemark>"


def kml(*pins):
    return f'<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Folder>{"".join(pins)}</Folder></Document></kml>'


ST, KNA = (51.0797524, -114.1276012), (51.0774252, -114.1332181)


class Campus:
    """Two real buildings round their pins, and Science A beside Science Theatres."""

    def __init__(self):
        def ring(at, dx=0):
            (x, z), = to_world([at])
            return box(x - 10 + dx, z - 10, x + 10 + dx, z + 10), []
        self.shapes = {"ST": ring(ST), "SA": ring(ST, 30), "KNA": ring(KNA)}
        names = {"ST": "Science Theatres", "SA": "Science A", "KNA": "Kinesiology Block A"}
        self.buildings = {b: {"names": [n], "floors": [{"id": f"{b}/F{v}", "level": v} for v in ("01", "B1")]} for b, n in names.items()}
        self.layout = {b: {"floors": {f"{b}/F01": 1, f"{b}/FB1": 1}} for b in names}


def test_rent_says_what_the_page_prints():
    r = fl.rent(PAGE)
    assert r["offer"] == "LOCKERS 1/2 PRICE FOR WINTER 2027!"
    assert r["terms"] == [{"name": "Spring/Summer", "semesters": 1, "opens": "04-01", "large": 25, "small": 20}, {"name": "Fall/Winter", "semesters": 2, "opens": "08-01", "large": 50, "small": 40}]
    assert (r["who"], r["each"], r["about"]) == ("current undergraduate students", 1, 5000)
    assert r["notes"] == ["There are no cancellations or refunds after the fee deadline", "There is a $10.00 charge per bag."]
    assert r["cleanOut"].endswith("donated to charity.")


def test_no_offer_is_no_offer_and_a_page_worded_anew_stops_the_script():
    assert "offer" not in fl.rent(PAGE.replace("LOCKERS 1/2 PRICE FOR WINTER 2027!", "LOCKERS"))
    for gone in ("AUGUST 1", "$20.00 – Small locker", "more than one locker", "Locker Reservation", "Please note:"):
        with pytest.raises(SystemExit):
            fl.rent(PAGE.replace(gone, ""))


def test_a_bank_is_on_the_floor_of_the_building_it_names(monkeypatch):
    monkeypatch.setattr(fl, "LEAST", 1)
    st, kna, far, odd = fl.banks(kml(
        pin("SCIENCE THEATRES - main floor", "48 lockers, size: large, 2-tier<br>895 lockers, size: small, 3-tier", ST),
        pin("KINESIOLOGY - BLOCK A - basement", "56 lockers, size: assorted<br>RESERVED FOR MUSIC STUDENTS", KNA),
        pin("SCIENCE A - 9th Floor", "95 lockers for PORTFOLIO", ST), pin("LIBRARY - Basement", "", ST)), Campus())
    assert (st["b"], st["floorId"], st["title"]) == ("ST", "ST/F01", "Lockers (Science Theatres, main floor)")
    assert st["rows"] == [{"count": 48, "size": "large", "tiers": 2}, {"count": 895, "size": "small", "tiers": 3}]
    assert (kna["floorId"], kna["reserved"], fl.note(kna)) == ("KNA/FB1", "music students", "56 assorted, for music students")
    assert (far["b"], far["floorId"]) == (None, None) and "from SA" in far["why"]  # its pin stands in Science Theatres, 20 m off
    assert odd["b"] is None and odd["why"] and odd["rows"] == [], "kept, with why, and no count made up"


def test_a_map_that_lost_its_pins_or_words_a_line_anew_stops_the_script():
    with pytest.raises(SystemExit):
        fl.banks(kml(pin("SCIENCE THEATRES - main floor", "48 lockers", ST)), Campus())
    with pytest.raises(SystemExit):
        fl.rows_of(["about fifty lockers"])
