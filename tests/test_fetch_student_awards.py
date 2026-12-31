"""scripts/fetch_student_awards.py: what the Registrar's list, an award's page and the awards calendar are read as. No network."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_student_awards as fa  # noqa: E402


def page(criteria="", how="", more=""):
    return f'''<h2>X</h2><div class="award-value"><h4>Award value</h4><p>up to $500</p></div><div class="award-number"><h4>Number of awards</h4><p>2</p></div>
<div class="award-deadline"><h4>Application to apply for</h4><p>{how}</p></div>{more}
<div class="award-description"><h4>Award description</h4><ul><li>For a student of&nbsp;music</li><li><p><strong>Nomination:</strong> none</p></li><li></li></ul></div>
<div class="award-criteria"><h3>Required criteria</h3><p><strong>Student type:</strong> Undergraduate</p>{criteria}</div>
<div class="award-information"><p><strong>Type of award:</strong> Award, Scholarship</p><p><strong>Internal/external/government:</strong> External</p></div>'''


def test_list():
    tile = '<a href="{}">\n <span class="award-name col-md-9"> A &amp; B</span>\n <span class="award-value col-md-3">$1,000</span>\n</a>'
    assert fa.listed(tile.format("/registrar/awards/a-b") + tile.format("/node/349374")) == [("a-b", "A & B", "$1,000"), ("node/349374", "A & B", "$1,000")]


def test_award():
    a = fa.award("x", "X", "up to $500", page("<p><strong>Faculty:</strong> Arts, Science</p><p><strong>Year entering:</strong> Any</p><p><strong>Major:</strong> MUSI</p>",
                 '<a href="https://a.ca/?a=1&amp;b=2">External Award - Deadline: July 31, 2026</a>', '<div class="donor"><h4>Donor</h4><p>Someone</p></div>'))
    assert a == {"id": "x", "name": "X", "value": "up to $500", "count": "2", "about": ["For a student of music", "Nomination: none"], "donor": "Someone",
                 "apply": "External Award - Deadline: July 31, 2026", "applyUrl": "https://a.ca/?a=1&b=2", "closes": "2026-07-31",
                 "faculties": ["Arts", "Science"], "majors": ["MUSI"], "type": ["Award", "Scholarship"], "from": "External"}


@pytest.mark.parametrize("said, day", [
    ("Deadline: April 7th, 2026", "2026-04-07"), ("Deadline: Tuesday, September 30th 2026, 11:59pm CDT", "2026-09-30"), ("Deadline April 1, 2024", "2024-04-01"),
    ("Deadline : August 14, 2023", "2023-08-14"), ("Deadline: Dec 15, 2025", "2025-12-15"), ("Deadline: Aug. 1, 2025, Nov. 1, 2025 & Feb. 1, 2026", "2026-02-01"),
    ("Deadline: April 5, 2027 (Application Open: February 15, 2027)", "2027-04-05"), ("March 17, 2023", "2023-03-17"), ("Deadline: Nov. 1. 2026", "2026-11-01"),
    ("Deadline: November 15, 2026 (Fulbright) / Mid-January 2027 (Killam)", None), ("Deadline: Typically October to November 2026", None), ("My UCalgary Portal: Law Awards", None)])
def test_closes(said, day):
    assert fa.closes(f"External Award - {said}") == day


def test_a_link_within_the_site_gets_its_address():
    how = '<a href="/sites/default/files/teams/14/2026-27-Essay-Prizes.pdf">External Award - Deadline: December 31, 2026</a>'
    assert fa.award("x", "X", "$1", page(how=how))["applyUrl"] == "https://www.ucalgary.ca/sites/default/files/teams/14/2026-27-Essay-Prizes.pdf"


def test_lost_quotes():
    assert fa.text("The Dean¿s award for Chris ¿Norm¿ Gl ¿ minimum") == "The Dean’s award for Chris “Norm” Gl – minimum"


def test_new_label_stops():
    with pytest.raises(SystemExit, match="shoe size"):
        fa.award("x", "X", "", page("<p><strong>Shoe size:</strong> 9</p>"))


def test_calendar():
    def row(*cells):
        return "<tr>" + "".join(f"<td>{c}</td>" for c in cells) + "</tr>"
    rows = fa.applications("<h2>Law</h2><table>" + row("Application", "Application Open", "Application Close") + row("Law Awards", "Dec. 1", "May 1")
                           + row("Alberta Awards*", "", "") + row("Lang", "July 1", "") + "</table>")
    assert rows == [{"who": "Law", "name": "Law Awards", "open": "Dec. 1", "close": "May 1"}, {"who": "Law", "group": "Alberta Awards", "name": "Lang", "open": "July 1"}]
