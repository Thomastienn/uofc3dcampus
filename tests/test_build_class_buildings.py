import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import build_class_buildings as b  # noqa: E402

ST, SA = frozenset({"ST"}), frozenset({"SA"})


def section(kind, rooms):
    return (f'<td style="width:5em;padding-left:3px">{kind} 1</td><td style="width:11em">MWF 10:00&nbsp;-&nbsp;10:50<br /></td>'
            f'<td style="width:6em">{rooms}</td><td style="width:16em"><a href="/x">Some One</a></td>')


def test_parse_reads_buildings_and_skips_what_has_no_place():
    page = ('<a href="" class="uofc-row-expander">ECON 201 - Principles</a>' + section("LEC", '<a href="?Building=ST">ST\xa0148</a><br />')
            + section("LAB", "WEB BASED<br />") + section("TUT", "TBA<br />") + section("SEM", "<br />") + section("LEC", "RDC\xa0TBA<br />")
            + '<a href="" class="uofc-row-expander">ECON 203 - More</a>' + section("LEC", "SS 10<br />ST 5<br />"))
    assert list(b.parse(page)) == [("ECON", "201", "LEC", "1", ST), ("ECON", "203", "LEC", "1", frozenset({"SS", "ST"}))]


def test_parse_reads_a_section_whose_name_is_a_link_to_its_notes():
    linked = section("LEC", "SB 103<br />").replace("LEC 1</td>", '<a class="target" name="CHEM201LEC1"></a><a href="#CHEM201LEC1" class="uofc-row-expander">LEC 1</a></td>')
    assert list(b.parse('<a href="" class="uofc-row-expander">CHEM 201 - Bonding</a>' + linked)) == [("CHEM", "201", "LEC", "1", frozenset({"SB"}))]


def test_newer_terms_count_more_and_a_class_in_two_buildings_counts_half_in_each():
    s = b.shares({"w17": [ST], "w23": [SA]})
    assert s["SA"] == 4 * s["ST"] and abs(sum(s.values()) - 1) < 1e-9
    assert {k: round(x, 6) for k, x in b.shares({"w23": [ST, ST | SA]}).items()} == {"ST": 0.75, "SA": 0.25}


def test_a_course_with_no_past_goes_by_its_subject():
    h = b.history({("w23", "BIOL", "241", "LAB", "1"): ST, ("w23", "BIOL", "241", "LEC", "1"): SA})
    assert b.past_of(h, "BIOL", "241", "LAB") == ("course", {"w23": [ST]})
    assert b.past_of(h, "BIOL", "999", "LAB") == ("kind", {"w23": [ST]})
    assert b.past_of(h, "BIOL", "241", "TUT") == ("subject", {"w23": [ST, SA]})
    assert b.past_of(h, "PHYS", "211", "LAB") == (None, {})


def test_a_renamed_course_takes_its_old_code_s_past_where_it_has_none():
    new = b.renamed([{"subject": "ERTH", "number": "305", "description": "Dinosaurs.\n\nAlso known as: (formerly Geology 305)"},
                     {"subject": "ERTH", "number": "9", "description": "formerly Alchemy 101"},
                     {"subject": "ERTH", "number": "602", "description": "(Formerly Geology 600)"},
                     {"subject": "ERTH", "number": "604", "description": "formerly Geology 600"}], {"geology": "GLGY"})
    assert new == {("GLGY", "305"): ("ERTH", "305")}  # no such subject, and a course split in two, are left out
    assert b.HEADING.findall('<a name="GOPH"></a><h1 class="unitis-courses-heading">Geophysics</h1>') == [("GOPH", "Geophysics")]
    rows = {("w19", "GLGY", "305", "LEC", "1"): ST, ("w23", "GLGY", "305", "LEC", "1"): ST, ("w23", "ERTH", "305", "LEC", "1"): SA}
    assert b.carry(rows, new) == rows | {("w19", "ERTH", "305", "LEC", "1"): ST}


def test_replay_sees_nothing_after_the_known_term():
    rows = {(t, "BIOL", "241", "LAB", "1"): p for t, p in {"w17": ST, "f17": ST, "f18": ST, "w20": SA, "f22": SA}.items()}
    assert b.replay(rows, {"f22": "f18"}) == [("f22", "LAB", "course", "ST", 1.0, False)]


def test_raw_odds_follow_the_building_s_own_record():
    raw = b.fit([("f18", "LAB", "course", "ST", 1.0, True)] * 50 + [("f18", "LAB", "course", "SA", 1.0, False)] * 50)
    assert raw("LAB", "course", "ST", 1.0) > 0.85 and raw("LAB", "course", "SA", 1.0) < 0.15
    assert 0.4 < raw("LAB", "course", "NEW", 1.0) < 0.5


def test_bands_only_rise_and_are_big_enough():
    table = b.bands([(0.1, False)] * 150 + [(0.2, True)] * 30 + [(0.3, True)] * 60 + [(0.3, False)] * 60 + [(0.9, True)] * 100)
    assert [r for _, r in table] == sorted(r for _, r in table)
    assert b.odds(table, 0.05) == b.odds(table, 0.1) == 0
    assert b.odds(table, 0.95) == 1 and b.tens(1) == 90 and b.tens(0.04) == 0


def test_a_term_is_tested_on_the_odds_of_the_other_terms():
    scored = [("f22", "LAB", 0.9, True)] * 100 + [("w23", "LAB", 0.9, False)] * 100
    assert b.hold(scored) == {"LAB": {0: [100, 100], 90: [0, 100]}}


def test_business_before_mathison_hall_does_not_count():
    rows = {("f22", "ACCT", "217", "LAB", "1"): ST, ("w23", "ACCT", "217", "LAB", "1"): SA}
    assert b.history(rows)["ACCT", "217", "LAB"] == {"w23": [SA]}
