import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import fetch_page_facts as f  # noqa: E402
import page_facts  # noqa: E402
import places_printed  # noqa: E402
from fetch_parking import told as parking_told  # noqa: E402
from page_claims import own_words, printed_claims  # noqa: E402
from page_facts import claim  # noqa: E402
from places_list import ABOUT, PLACES  # noqa: E402

PLANS = {"ES": {"356", "410"}}
ROOM, HOURS = claim("356", "ES"), claim("Monday to Friday 9 a.m. - 4 p.m.")
PAGE = "Geography. Our office is in Earth Sciences, room {room}, on the third floor. Office hours for visitors: {hours} Call ahead in summer."
URL = "https://x.ucalgary.ca/a"


def page(room="356", hours="Monday to Friday 9 a.m. - 4 p.m."):
    return PAGE.format(room=room, hours=hours)


def run(texts, claims=(ROOM, HOURS)):
    """The page's record after a run on each text, one a week from 2026-12-08; it was read by hand on the 1st."""
    was = None
    for day, text in zip(("2026-12-08", "2026-12-15", "2026-12-22"), texts):
        was = f.check_page({c.key: c for c in claims}, was, "2026-12-01", text, PLANS, day)
    return was


def test_a_page_that_still_says_it_all_moves_to_today():
    out = run([page(), "New look! " + page().upper()])
    assert out["read"] == "2026-12-15"
    assert not {"now", "gone"} & {k for c in out["claims"].values() for k in c}


def test_a_new_room_and_new_hours_are_taken_and_confirmed_the_week_after():
    out = run([page(), page("410", "Monday to Thursday 10 a.m. - 3 p.m.")])
    assert out["read"] == "2026-12-15"
    assert (out["claims"]["ES 356"]["now"], out["claims"]["ES 356"]["since"]) == ("410", "2026-12-15")
    assert out["claims"][HOURS.key]["now"] == "Monday to Thursday 10 a.m. - 3 p.m."
    again = run([page(), page("410"), page("410")])
    assert (again["read"], again["claims"]["ES 356"]["now"], again["claims"]["ES 356"]["since"]) == ("2026-12-22", "410", "2026-12-15")
    assert "now" not in run([page(), page("410"), page()])["claims"]["ES 356"]  # and back


@pytest.mark.parametrize("text", [
    page("999"),  # a room that is not on our plans
    page("410") + " " + page("410"),  # the words around it are there twice
    page("upstairs"),  # not a room
    page("410") + " Mail goes to room 356.",  # the old one is still there, somewhere else
    "The office has moved.",
])
def test_what_is_not_sure_keeps_the_old_value_and_its_day(text):
    out = run([page(), text], [ROOM])
    assert out["read"] == "2026-12-08"
    assert out["claims"]["ES 356"]["gone"] == "2026-12-15" and "now" not in out["claims"]["ES 356"]
    assert run([page(), text, text], [ROOM])["claims"]["ES 356"]["gone"] == "2026-12-15"
    assert "gone" not in run([page(), text, page()], [ROOM])["claims"]["ES 356"]


def test_a_page_that_does_not_answer_changes_nothing():
    assert run([page(), None]) == run([page()])
    assert run([None]) == {"read": "2026-12-01", "claims": {}}


def test_a_name_is_never_replaced():
    cafe = claim("Korean BBQ")
    text = "Places to eat on this floor: Jugo Juice, {}, La Fe Dim Sum and more."
    assert "gone" in run([text.format("Korean BBQ"), text.format("Bibimbap House")], [cafe])["claims"]["Korean BBQ"]


def test_prices_that_change_together_are_each_found_by_the_words_around_them():
    c = [claim("Hourly lots: |$5.50"), claim("Daily max.: |$24")]
    text = "Outside lots, all year. Hourly lots: {} / hour Daily max.: {} Art Parkade: flat rate {} / entry, no refunds."
    out = run([text.format("$5.50", "$24", "$14"), text.format("$6", "$26.50", "$15")], c)
    assert [x["now"] for x in out["claims"].values()] == ["$6", "$26.50"]


def test_a_price_is_read_in_its_own_row_and_a_label_that_fits_two_rows_is_refused():
    text = "Hourly lots: $5.50 / hour Daily max.: {} Art Parkade: $14 / entry CWPH Parkade: $6.50 / hour Daily max: {} McMahon Stadium: free."
    c = [claim("Hourly lots: $ / hour Daily max.: |$24"), claim("CWPH Parkade: $ / hour Daily max: |$24")]
    out = run([text.format("$24", "$24"), text.format("$24", "$28")], c)
    assert [x.get("now") for x in out["claims"].values()] == [None, "$28"]
    assert f.find(claim("Daily max: |$24"), text.format("$24", "$24")) is None


def test_a_room_is_read_where_its_building_is_named_and_never_out_of_a_phone_number():
    text = "Call 403-220-0356 or 356-1200. Room 356A is closed. Mailbox 356. Visit ES 356 today."
    assert text[: f.find(ROOM, text)[0]].endswith("Visit ES ")
    assert f.find(ROOM, "Call 403-220-0356 or 356-1200. Room 356A is closed.") is None


def test_a_page_in_our_own_words_is_held_against_its_first_reading():
    first = f.check_own(None, "2026-12-01", "Apply by October 15", "2026-12-08")
    assert first["read"] == "2026-12-01"  # nothing yet to hold it against
    assert f.check_own(first, "2026-12-01", "apply by  October 15.", "2026-12-15")["read"] == "2026-12-15"
    other = f.check_own(first, "2026-12-01", "Apply by October 1", "2026-12-15")
    assert (other["read"], other["gone"]) == ("2026-12-01", "2026-12-15")
    assert "gone" not in f.check_own(other, "2026-12-20", "Apply by October 1", "2026-12-22")  # someone read it again


def test_a_pages_own_text_leaves_out_menus_links_and_dated_lines():
    filler = "The clinic helps students who feel unwell. " * 8
    body = f"<nav>Home</nav><main><p>{filler}</p><a href='/n'>News of the day</a><p>Posted December 3</p></main><footer>x</footer>".encode()
    assert f.own_text(body, False) == filler.strip()
    assert f.own_text(body, True) == f"{filler}Posted December 3"


def test_a_page_drawn_by_a_script_does_not_answer_unless_the_script_holds_its_data():
    assert f.page_text(b"<div id=root></div><script src=/a.js></script>") is None
    held = b'<script>state = {"street1":"SA120","about":"' + b"We meet every week. " * 20 + b'"}</script>'
    assert f.find(claim("120", "SA"), f.page_text(held))


def test_a_host_that_refuses_is_not_asked_again(monkeypatch):
    asked = []

    def urlopen(request, timeout):
        asked.append(request.full_url)
        raise ConnectionResetError("reset")

    monkeypatch.setattr(f.urllib.request, "urlopen", urlopen)
    monkeypatch.setattr(f, "PAUSE", 0)
    out = f.fetch(["https://a.ca/1", "https://a.ca/2", "https://b.ca/1"])
    assert sorted(asked) == ["https://a.ca/1", "https://b.ca/1"] and all(isinstance(b, str) for b in out.values())


def test_a_page_that_differs_once_is_looked_at_again_before_it_counts_as_changed(tmp_path, monkeypatch):
    served = {URL: ["The office has moved. " * 20, page() * 2, page() * 2]}  # by turn; the page is long enough to say anything
    monkeypatch.setattr(f, "printed_claims", lambda: {URL: ("2026-12-01", {"ES 356": ROOM})})
    monkeypatch.setattr(f, "own_words", dict)
    monkeypatch.setattr(f, "fetch", lambda urls, cache=None: {u: served[u].pop(0).encode() for u in urls})
    monkeypatch.setattr(f, "OUT", tmp_path / "facts.json")
    monkeypatch.setattr(page_facts, "OUT", tmp_path / "facts.json")
    f.main()
    out = json.loads((tmp_path / "facts.json").read_text())["pages"][URL]
    assert "gone" not in out["claims"]["ES 356"] and out["read"] > "2026-12-01"
    assert len(served[URL]) == 1


def test_every_claim_of_the_hand_made_files_has_a_page_and_words_we_say():
    assert len(printed_claims()) > 100 and len(own_words()) > 40
    names = {p[0] for p in PLACES}
    for name, said in places_printed.PRINTED.items():
        assert name in names, name
        ours = {name, *(p[4] for p in PLACES if p[0] == name)}
        for words in said:
            assert words in ours or words in ABOUT[name]["note"], (name, words)
    manual = json.loads((f.OUT.parent / "parking_manual.json").read_text())
    assert [r["text"] for r in parking_told(manual, {"pages": {}})["rates"]] == [r["text"] for r in manual["rates"]]


def test_parking_takes_the_new_price_and_the_older_day_of_its_two_pages():
    manual = json.loads((f.OUT.parent / "parking_manual.json").read_text())
    find, rates = manual["sources"]["find"], manual["sources"]["rates"]
    facts = {"pages": {find: {"read": "2027-05-04", "claims": {"x": {"gone": "2027-05-11"}}},
                       rates: {"read": "2027-05-11", "claims": {"Hourly lots: $5.50": {"now": "$6"}, "2026/2027": {"now": "2027/2028"}}}}}
    out = parking_told(manual, facts)
    assert out["rates"][0]["text"] == "$6 an hour, $24 a day at most"
    assert (out["ratesYear"], out["checked"], out["changed"]) == ("2027/2028", "2027-05-04", "2027-05-11")


def test_a_place_takes_its_pages_new_room_and_hours():
    entry = next(p for p in PLACES if p[0] == "Science Collections Room")
    now = {"BI 540": "530", "Monday - Friday: 8:30am-12:00pm and 1:00pm-4:30pm": "Monday - Friday: 9am-4pm"}
    told, about = places_printed.told(entry, lambda c: now.get(c.key))
    assert (told[4], told[3], about["note"]) == ("530", None, "Monday - Friday: 9am-4pm")
    assert page_facts.seen({"pages": {}}, URL, "2026-12-01") == {"read": "2026-12-01"}


def test_a_page_told_in_our_own_words_says_when_it_changed():
    assert page_facts.seen_own({"whole": {}}, URL, "2026-12-29") == {"read": "2026-12-29"}
    assert page_facts.seen_own({"whole": {URL: {"read": "2027-01-05"}}}, URL, "2026-12-29") == {"read": "2027-01-05"}
    assert page_facts.seen_own({"whole": {URL: {"read": "2027-01-05", "gone": "2027-01-12"}}}, URL, "2026-12-29") == {"read": "2027-01-05", "changed": "2027-01-12"}
