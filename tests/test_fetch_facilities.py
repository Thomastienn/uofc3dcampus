import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import fetch_facilities as ff  # noqa: E402
from facilities_page import page  # noqa: E402

URL = "https://www.ucalgary.ca/facilities/buildings-grounds/buildings/earth-sciences"
HTML = """<html><body><nav><p>menu</p><a href="/x">Skip</a></nav><main id="content">
<picture><source srcset="/files/hero.webp 1x"><img src="/files/hero.jpg?h=1&amp;itok=a" alt="Earth Sciences"></picture>
<h1>Earth Sciences</h1>
<p><strong>Address:</strong> 844 Campus Place NW<br><strong>Building abbreviation:</strong> ES<br>
<strong>Building number:</strong> 22</p>
<div><a class="btn" href="https://mailman.ucalgary.ca/mailman/listinfo/facilities-notices-ES-l">Sign Up for Work Notices</a></div>
<p class="quotation">
  A degree-enhancing certificate. </p>
<div><p class="quote-by">Department of Geography</p><p>Faculty of Arts</p></div>
<h2>What's inside?</h2>
<div><h4>Gallagher Library</h4></div><div><h4>Faculty of Graduate Studies</h4></div>
<a href="/risk/assembly-points">Building Evacuation Assembly Points</a>
<script>var x = "<p>not text</p>";</script>
<h2>Building Construction</h2>
<h3>Completion Date</h3><p>September 1972</p>
<h3>Lead Consultants</h3><p><strong>Architect: </strong>Stevenson Raines<br>
<strong>Structural:</strong> Barrett et al</p>
<h2>Events</h2><p>Book a room.</p><span>Loose words</span>
</main><footer><p class="address">2500 University Drive NW</p></footer></body></html>"""


def test_page_fields():
    p = page(HTML, URL)
    assert (p["url"], p["name"], p["address"], p["abbreviation"], p["number"]) == (URL, "Earth Sciences", "844 Campus Place NW", "ES", "22")
    assert p["header"] == ["Address: 844 Campus Place NW", "Building abbreviation: ES", "Building number: 22"]
    assert p["description"] == "A degree-enhancing certificate."
    assert p["descriptionBy"] == ["Department of Geography", "Faculty of Arts"]
    assert p["inside"] == ["Gallagher Library", "Faculty of Graduate Studies"]
    assert p["construction"] == {"Completion Date": ["September 1972"],
                                 "Lead Consultants": ["Architect: Stevenson Raines", "Structural: Barrett et al"]}


def test_page_keeps_the_rest_and_only_main():
    p = page(HTML, URL)
    assert p["other"] == [{"section": "Events", "part": None, "text": ["Book a room."]},
                          {"section": "Events", "part": None, "text": ["Loose words"]}]
    assert p["photos"] == [{"url": "https://www.ucalgary.ca/files/hero.jpg?h=1&itok=a", "alt": "Earth Sciences"}]
    assert p["links"] == [
        {"text": "Sign Up for Work Notices", "url": "https://mailman.ucalgary.ca/mailman/listinfo/facilities-notices-ES-l"},
        {"text": "Building Evacuation Assembly Points", "url": "https://www.ucalgary.ca/risk/assembly-points"}]


def test_page_without_the_usual_fields():
    p = page("<main><h1>Residences</h1><h4><a href='a'>Aurora Hall</a></h4></main>", URL)
    assert (p["name"], p["abbreviation"], p["description"], p["inside"], p["construction"]) == ("Residences", None, None, [], {})
    assert p["header"] == ["Aurora Hall"]


def test_join_marks_how_each_match_was_made():
    ours = [{"id": i, "ids": [i], "names": [n]} for i, n in
            (("CHC", "Craigie Hall Block C"), ("CHD", "Craigie Hall Block D"), ("CWPH", "Cal Wenzel Precision Health Building"),
             ("DTC", "Downtown Campus"))]
    feats = [{"attributes": {"BLD_ID": b, "BuildingName": n, "Link": k}} for b, n, k in
             (("CHC", "Craigie Hall Block C", None), ("CWPH", "Cal Wenzel", "https://u/cal/"), ("X1", "downtown campus", None),
              (None, None, None))]
    pages = [{"url": u, "name": n, "abbreviation": a} for u, n, a in
             (("https://u/ch", "Craigie Hall", "CHC, CHD, CHZ"), ("https://u/cal", "Cal Wenzel", "TRW"),
              ("https://u/dt", "The Downtown Campus", None), ("https://u/ih", "International House", "IH"))]
    ff.join(pages, feats, ours)
    assert [(f["b"], f["matchedBy"]) for f in feats] == [("CHC", "BLD_ID"), ("CWPH", "BLD_ID"), ("DTC", "name"), (None, None)]
    assert [(p["b"], p["matchedBy"]) for p in pages] == [(["CHC", "CHD"], "abbreviation"), (["CWPH"], "link"),
                                                         (["DTC"], "name"), ([], None)]


def test_an_id_used_again_on_another_campus_goes_to_the_building_with_our_name():
    feats = [{"attributes": {"BLD_ID": "ST", "BuildingName": n, "Link": None}} for n in ("Science Theatres", "FMC South Tower")]
    ff.join([], feats, [{"id": "ST", "ids": ["ST"], "names": ["Science Theatres"]}])
    assert [f["b"] for f in feats] == ["ST", None]


@pytest.mark.parametrize("flag", [{"exceededTransferLimit": True}, {"properties": {"exceededTransferLimit": True}}])
def test_a_layer_that_outgrew_one_request_stops(monkeypatch, flag):
    monkeypatch.setattr(ff, "get", lambda url: json.dumps({"features": [], **flag}))
    with pytest.raises(AssertionError, match="outgrew"):
        ff.features()
