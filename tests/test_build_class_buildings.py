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
            + section("LAB", "WEB BASED<br />") + section("TUT", "TBA<br />") + section("SEM", "<br />")
            + '<a href="" class="uofc-row-expander">ECON 203 - More</a>' + section("LEC", "SS 10<br />ST 5<br />"))
    assert list(b.parse(page)) == [("ECON", "201", "LEC", "1", ST), ("ECON", "203", "LEC", "1", frozenset({"SS", "ST"}))]


def test_guess_needs_two_terms_one_building_and_the_latest_term():
    assert b.guess({"w23": [ST]}) is None
    assert b.guess({"w22": [ST], "w23": [ST]}) == "ST"
    assert b.guess({"w22": [ST], "w23": [SA]}) is None
    # always there, until the latest term
    assert b.guess({"f15": [ST] * 50, "f16": [ST] * 50, "w17": [SA]}) is None


def test_a_building_is_trusted_on_enough_right_guesses():
    assert b.trust({("LAB", "ST"): [8, 10], ("LAB", "SA"): [7, 10], ("LAB", "BI"): [7, 7]}) == {("LAB", "ST")}


def test_a_kind_is_scored_on_the_far_replay_and_dropped_when_not_right_enough():
    near = {("LAB", "ST"): [9, 10], ("LAB", "SA"): [1, 10], ("LEC", "ST"): [9, 10], ("LEC", "SA"): [9, 10]}
    far = {("LAB", "ST"): [9, 11], ("LAB", "SA"): [10, 10], ("LEC", "ST"): [9, 10], ("LEC", "SA"): [2, 10]}
    assert b.score(near, far) == {"LAB": [9, 11]}


def test_replay_sees_nothing_after_the_known_term():
    rows = {(t, "BIOL", "241", "LAB", "1"): p for t, p in {"w17": ST, "f17": ST, "f18": ST, "f22": SA}.items()}
    assert dict(b.replay(rows, {"f22": "f18"})) == {("LAB", "ST"): [0, 1]}


def test_business_before_mathison_hall_does_not_count():
    rows = {("f22", "ACCT", "217", "LAB", "1"): ST, ("w23", "ACCT", "217", "LAB", "1"): SA}
    assert b.history(rows) == {("ACCT", "217", "LAB"): {"w23": [SA]}}
