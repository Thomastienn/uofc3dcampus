import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from fetch_safety import allowed, assembly_rows, changed, device_lines, features  # noqa: E402


def test_a_barred_room_drops_the_line_and_a_landmark_only_itself():
    assert allowed("7th floor mechanical room") is None and allowed("Vivarium B315") is None
    assert allowed("Main floor adjacent to fire panel and main entrance") == ("Main floor adjacent to main entrance", True)
    assert allowed("Main floor, near east main fire panel, MacEwan Hall link entrance") == ("Main floor, MacEwan Hall link entrance", True)
    assert allowed("Room full of fire panel parts") is None
    assert allowed("Outside studio 696") == ("Outside studio 696", False)


def test_headings_and_lines_of_both_page_styles():
    page = '<div class="section-header"><p><strong>Arts Parkade</strong></p><p>6<sup>th</sup> floor</p><p>&nbsp;</p><p>Main floor inside control room</p></div>'
    assert device_lines(page, bullets=False) == ([{"heading": "Arts Parkade", "text": "6th floor"}], 1)
    page = '<div class="section-header two-col"><p>Arts</p><ul><li>Outside studio 696</li></ul></div>'
    assert device_lines(page, bullets=True) == ([{"heading": "Arts", "text": "Outside studio 696"}], 0)


def test_assembly_table_keeps_both_mh_rows():
    row = "<tr><td>{}</td><td>MH</td><td>{}</td><td><em>N/A</em></td></tr>"
    page = "<tr><th>x</th></tr>" + row.format('<a href="/mh.pdf">MacEwan Hall</a>', "Kinesiology B (Atrium)") + row.format("Materials Handling", "Physical Plant (Room 100)")
    assert [(r["building"], r["code"], r["map"]) for r in assembly_rows(page)] == [("MacEwan Hall", "MH", "/mh.pdf"), ("Materials Handling", "MH", None)]


def test_staff_accounts_never_reach_the_record():
    doc = {"features": [{"attributes": {"Automatic": "Yes", "Creator": "someone", "Editor": "someone"}, "geometry": {"x": -114.1, "y": 51.0}}]}
    assert features(doc) == [{"Automatic": "Yes", "at": [51.0, -114.1]}]


def test_site_map_day_of_the_page_itself():
    sitemap = "<loc>https://ucalgary.ca/a/b</loc> <lastmod>2020-10-22T21:18:26-06:00</lastmod>"
    assert changed(sitemap, "https://www.ucalgary.ca/a/b") == "2020-10-22" and changed(sitemap, "https://www.ucalgary.ca/a") is None
