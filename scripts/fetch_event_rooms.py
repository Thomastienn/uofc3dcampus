#!/usr/bin/env python3
"""The MacEwan Conference & Event Centre's Meeting Room Capacity Chart (one PDF page) -> data/event_rooms.json.

Usage: python3 scripts/fetch_event_rooms.py

Reads the chart its Technical page links; of several, the one uploaded last. Every row is kept, as printed: name, rooms, size, daylight, and how
many people (seats) or trade show booths each set-up holds. A dash in the chart is left out. rooms: as our floor plans (data/<b>.json) label
them; b: the building; floorId: their floor. fixed: the chart says its furniture stays, so "banquet" is its restaurant seating.
made: the month the PDF was made, as the chart prints no date of its own (the menu's dates at its top are left from another document).
A chart laid out anew, or a room that is not on our plans, stops the script, and the last good file stays.
"""
import datetime
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

import pymupdf

DATA = Path(__file__).resolve().parent.parent / "data"
PAGE = "https://macewancentre.com/planning/technical/"
HEAD = ["Meeting Room", "University Room Code", "Dimensions (Feet)", "Square (Feet)", "Ceiling (Height)", "Natural Light", "Classroom", "Theatre",
        "Banquet (Rounds of 8)", "Reception", "Boardroom", "U-Shape", "Hollow Square", "Booths 8 x 10", "Booths 10 x 10"]
SEATS = ("classroom", "theatre", "banquet", "reception", "boardroom", "ushape", "hollow")


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
        return r.read()


def newest(html):
    """The page's HTML -> the address of the capacity chart in the latest upload folder (/uploads/2020/09/)."""
    links = re.findall(r'href="([^"]*/uploads/(\d{4}/\d\d)/[^"/]*capacity[^"/]*\.pdf)"', html, re.I)
    assert links, "the page links no capacity chart"
    return urllib.parse.urljoin(PAGE, max(links, key=lambda x: x[1])[0])


def number(cell):
    """"1000", "90*" -> a number; a dash -> None. Anything else is a chart we cannot read."""
    if cell == "-":
        return None
    assert re.fullmatch(r"\d+\*?", cell), f"not a number: {cell!r}"
    return int(cell.rstrip("*"))


def on_plan(floors, number):
    """A printed room number -> (floor id, label) of the one space of the plans with it; they write room 07 as 007."""
    hits = [(f["id"], s["label"]) for f in floors for s in f["spaces"] if s["label"] and s["label"].lstrip("0") == number.lstrip("0")]
    assert len(hits) == 1, f"room {number} is on our plans {len(hits)} times"
    return hits[0]


def room(cells, plans):
    """One row of the chart -> its room. plans: building -> its floors."""
    name, code, feet, sqft, ceiling, light = cells[:6]
    b, numbers = code.split(" ")
    at = [on_plan(plans(b), n) for n in numbers.split("/")]
    assert len({f for f, _ in at}) == 1, f"{name}: rooms on two floors"
    counts = [number(c) for c in cells[6:]]
    return {"name": name, "b": b, "rooms": [label for _, label in at], "floorId": at[0][0], "feet": feet, "sqft": number(sqft), "ceiling": ceiling.replace("”", '"'),
            "light": {"Yes": True, "No": False}[light], "seats": {k: n for k, n in zip(SEATS, counts) if n is not None},
            **({"booths": booths} if (booths := {k: n for k, n in zip(("8x10", "10x10"), counts[7:]) if n is not None}) else {}),
            **({"fixed": True} if any(c.endswith("*") for c in cells[6:]) else {})}


def read(doc, plans):
    """The chart (a pymupdf document) -> (the month it was made, its rooms)."""
    head, *rows = [[" ".join((c or "").split()) for c in r] for t in doc[0].find_tables().tables for r in t.extract()]
    assert head == HEAD, f"the chart's columns changed: {head}"
    assert len(rows) >= 20, f"only {len(rows)} rooms"
    year, month = re.match(r"D:(\d{4})(\d\d)", doc.metadata["creationDate"]).groups()
    return f"{year}-{month}", [room(r, plans) for r in rows]


def plans(b):
    return json.loads((DATA / f"{b}.json").read_text())["floors"]


def main():
    url = newest(get(PAGE).decode())
    made, rooms = read(pymupdf.open(stream=get(url), filetype="pdf"), plans)
    today = datetime.date.today().isoformat()
    head = {"formatVersion": 1, "read": today, "source": url, "page": PAGE, "made": made, "credits": [
        {"what": "Event rooms and how many they hold",
         "source": f"MacEwan Conference & Event Centre, room capacity chart of {datetime.date.fromisoformat(made + '-01'):%B %Y}", "url": url, "read": today}]}
    # a room a line, so that a changed one shows as that line
    (DATA / "event_rooms.json").write_text(json.dumps(head)[:-1] + ', "rooms": [\n' + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rooms) + "\n]}\n")
    print(f"{len(rooms)} rooms of a chart made {made}, {sum(bool(r['seats']) for r in rooms)} with how many they hold")


if __name__ == "__main__":
    main()
