import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import fetch_event_rooms as fe  # noqa: E402
import fetch_places as fp  # noqa: E402

# rows as the chart of June 2020 prints them, line breaks joined
CASSIO = ["Cassio A & B", "MH 228/230", "41 x 40", "1511", "9ft", "Yes", "40", "100", "72", "130", "32", "32", "40", "-", "-"]
DEN = ["The Den", "MH 101", "Irregular", "5460", "6ft 7\"", "Yes", "-", "-", "150*", "550*", "-", "-", "-", "-", "-"]
GREEN = ["MacEwan Hall Green Room", "MH 07", "21 x 26", "546", "8ft 5\"", "No", *"---------"]


def plans(b):
    return [{"id": f"{b}/{f}", "spaces": [{"label": n} for n in labels]} for f, labels in (("FB1", ["007", None]), ("F01", ["101", "101E"]), ("F02", ["228", "230"]))]


def test_a_row_keeps_what_the_chart_says_and_leaves_a_dash_out():
    assert fe.room(CASSIO, plans) == {
        "name": "Cassio A & B", "b": "MH", "rooms": ["228", "230"], "floorId": "MH/F02", "feet": "41 x 40", "sqft": 1511, "ceiling": "9ft", "light": True,
        "seats": {"classroom": 40, "theatre": 100, "banquet": 72, "reception": 130, "boardroom": 32, "ushape": 32, "hollow": 40}}
    den, green = fe.room(DEN, plans), fe.room(GREEN, plans)
    assert den["seats"] == {"banquet": 150, "reception": 550} and den["fixed"]
    assert green["rooms"] == ["007"] and green["seats"] == {}


def test_a_room_not_on_the_plans_or_a_cell_that_is_no_number_stops_it():
    with pytest.raises(AssertionError, match="999"):
        fe.room(["X", "MH 999", *CASSIO[2:]], plans)
    with pytest.raises(AssertionError, match="about 40"):
        fe.room([*CASSIO[:6], "about 40", *CASSIO[7:]], plans)


def test_the_chart_uploaded_last_is_read():
    html = '<a href="/wp-content/uploads/2020/09/Capacity-Chart-JUN-2020.pdf"><a href="/wp-content/uploads/2027/01/Capacity-Chart.pdf"><a href="/wp-content/uploads/2028/01/Rigging-Policy.pdf">'
    assert fe.newest(html) == "https://macewancentre.com/wp-content/uploads/2027/01/Capacity-Chart.pdf"
    with pytest.raises(AssertionError):
        fe.newest("<a href='/uploads/2028/01/Rigging-Policy.pdf'>")


def test_every_room_of_the_file_is_on_the_plans():
    doc = json.loads((ROOT / "data" / "event_rooms.json").read_text())
    assert len(doc["rooms"]) >= 28 and doc["made"] == "2020-06"
    for r in doc["rooms"]:
        assert [fe.on_plan(fe.plans(r["b"]), n) for n in r["rooms"]] == [(r["floorId"], n) for n in r["rooms"]], r["name"]


def test_a_room_that_is_a_place_already_is_not_listed_twice():
    class Campus:
        def room(self, b, number):
            return "MH/F02", number, 1.04, 2.06

    den = {"name": "The Den", "kind": "food", "b": "MH"}
    doc = {"made": "2020-06", "credits": [{"what": "Rooms"}], "rooms": [fe.room(r, plans) for r in (CASSIO, DEN, GREEN)]}
    new, = fp.event_rooms(doc, [den], Campus())
    assert (new["name"], new["kind"], new["room"], new["note"], new["holds"]["seats"]["reception"]) == ("Cassio A & B", "venue", "228", "Rooms 228 and 230", 130)
    assert den["holds"] == {"made": "2020-06", "fixed": True, "seats": {"banquet": 150, "reception": 550}}
