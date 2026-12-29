"""Rooms and seats, for build_analysis.py: seats and washrooms, what the floors are made of, and the listed classrooms against the
classes on at each half hour. A count of rooms against classes: no source says which room a class is in, and neither does this.
"""
import re
from collections import Counter, defaultdict
from datetime import date, timedelta

import numpy as np

from analysis_data import current, finding, minute, read
from analysis_graph import BEHIND_A_CARD, Trips
from fetch_amenities import ALL_GENDER

DAYS = [("Mo", "Mon"), ("Tu", "Tue"), ("We", "Wed"), ("Th", "Thu"), ("Fr", "Fri")]
HOURS = range(8 * 60, 22 * 60, 30)
BANDS = [(1, 20), (21, 40), (41, 80), (81, 150), (151, 10_000)]
# traced from a drawing that names few of its washrooms: the guide lists six in Mathison Hall and the plan has three
WASHROOMS_UNKNOWN = {"MTH"}
USES = {"corridor": "corridors", "stair": "stairs and elevators", "elevator": "stairs and elevators", "washroom": "washrooms"}


def clock(minute):
    return f"{minute // 60}:{minute % 60:02d}"


def classes(sections):
    """[(days, start, end, from, to, enrolled)] of each meeting that needs a classroom: no labs."""
    return [(m["days"], minute(m["start"]), minute(m["end"]), m["from"], m["to"], s["enrolled"] or 0)
            for s in sections if s["component"] != "LAB" for m in s["meetings"] if m.get("start")]


def in_week(met, monday):
    """[(weekday 0 Monday, start, end, people)] of the classes in that week, once a day they meet."""
    out = []
    for days, start, end, first, last, n in met:
        for d, (short, _) in enumerate(DAYS):
            if short in days and first <= (monday + timedelta(d)).isoformat() <= last:
                out.append((d, start, end, n))
    return out


def sample_week(term):
    """The term's first Monday after three weeks, by when late starts are in, whose week has no holiday or break; or None. Only of the
    weeks the Registrar's dates cover: another may hide a holiday."""
    dates = read("academic_dates.json")
    off = [(x["from"], x.get("to") or x["from"]) for x in dates["closures"] + dates["breaks"]]
    first = max(date.fromisoformat(term.first) + timedelta(21), date.fromisoformat(dates["covers"][0]))
    monday = first + timedelta(-first.weekday() % 7)
    while (friday := (monday + timedelta(4)).isoformat()) <= min(term.last, dates["covers"][1]):
        if not any(a <= friday and b >= monday.isoformat() for a, b in off):
            return monday
        monday += timedelta(7)
    return None


def on_at(meets, day, at):
    """People in each class on at a minute of a weekday."""
    return [n for d, start, end, n in meets if d == day and start <= at < end]


def fits(sizes, seats):
    """Whether every class has a room of its own that holds it: the largest go first."""
    seats = sorted(seats, reverse=True)
    return len(sizes) <= len(seats) and all(n <= s for n, s in zip(sorted(sizes, reverse=True), seats))


def nearest_washrooms(graph, rooms, washrooms):
    """{classroom key: (washroom, minutes)} by the walk; a room behind a card door or with no way gets none."""
    rooms = [r for r in rooms if r["id"] in graph.index and r["building"] not in WASHROOMS_UNKNOWN]
    washrooms = [w for w in washrooms if w["id"] in graph.index]
    trips = Trips(graph, [graph.index[r["id"]] for r in rooms], [graph.index[w["id"]] for w in washrooms], graph.prices())
    best = trips.cost.argmin(1)
    return {r["key"]: (washrooms[k], trips.minutes(trips.path(i, k))) for i, (r, k) in enumerate(zip(rooms, best)) if trips.cost[i, k] < BEHIND_A_CARD}


def washroom_check(rooms, codes):
    """How many of the Students' Union guide's washrooms the plans draw as one: (found, listed)."""
    drawn = {(r["building"], r["label"]) for r in rooms if r["kind"] == "washroom"}
    listed = {(b, re.sub(f"^{b}", "", r)) for b, r in ALL_GENDER if b in codes}
    return len(listed & drawn), len(listed)


def buildings(graph, rooms, teaching):
    """Findings by building and by classroom, and the seats of each building."""
    out, seats, area = defaultdict(list), Counter(), defaultdict(Counter)
    taught = {c["id"] for c in teaching}
    for c in teaching:
        seats[c["building"]] += c["seats"]
    for r in rooms:
        area[r["building"]]["classrooms" if r["id"] in taught else USES.get(r["kind"], "other rooms")] += r["area"]
    washrooms = [r for r in rooms if r["kind"] == "washroom"]
    count = Counter(r["building"] for r in washrooms)
    listed = Counter(c["building"] for c in teaching)
    for b in sorted(area):
        put = out[b].append
        if seats[b]:
            put(finding("classroom-seats", "Classroom seats", seats[b], "signal", ["classrooms", "plans"], method="seats",
                        note=f"In the {listed[b]} rooms the Classroom Search Tool lists here." if listed[b] > 1 else "In the one room the Classroom Search Tool lists here."))
            if b in WASHROOMS_UNKNOWN:
                put(finding("seats-per-washroom", "Classroom seats for each washroom", None, "unknown", ["plans"],
                            note="Its floor plan does not name all its washrooms."))
            elif count[b]:
                put(finding("seats-per-washroom", "Classroom seats for each washroom", round(seats[b] / count[b]), "signal", ["classrooms", "plans"], method="washrooms",
                            note=f"{count[b]} washrooms on the floor plans, of any size."))
            else:
                put(finding("seats-per-washroom", "Classroom seats for each washroom", "No washroom on its plans", "signal", ["classrooms", "plans"], method="washrooms"))
        total = sum(area[b].values())
        if total:
            put(finding("floor-area", "Floor area on the plans", round(total), "guess", ["plans"], unit="m²", method="area"))
            shares = [(u, 100 * m / total) for u, m in sorted(area[b].items(), key=lambda x: (-x[1], x[0])) if m / total >= .005]
            put(finding("area-by-use", "What the floors are made of", ", ".join(f"{u} {p:.0f}%" for u, p in shares), "guess",
                        ["plans", "classrooms"] if seats[b] else ["plans"], method="area"))
    for key, (w, minutes) in nearest_washrooms(graph, teaching, washrooms).items():
        floor = w["floor"].split("/")[1].removeprefix("F")
        away = "under a minute" if minutes < 1 else f"about {minutes:.0f} min"
        name = w["label"] or "washroom with no number"
        out[key].append(finding("nearest-washroom", "Nearest washroom", f"{w['building']} {name}, floor {floor}, {away}", "guess", ["plans", "osm"], method="nearest"))
    return out, seats


def area_check(rooms, outlines):
    """The widest floor's area over the building's outline on OpenStreetMap: (buildings, lowest quarter, middle, highest quarter)."""
    floors = Counter()
    for r in rooms:
        floors[r["building"], r["floor"]] += r["area"]
    widest = {b: max(a for (x, _), a in floors.items() if x == b) for b in {b for b, _ in floors} & set(outlines)}
    return len(widest), *np.quantile([a / outlines[b].area for b, a in sorted(widest.items())], [.25, .5, .75])


def week(teaching):
    """Findings on campus: how many listed classrooms no class needs, through the week, and how class sizes meet room sizes; and the
    Monday of the week counted, in words. None, and no word on the classes, where no week can be: the free rooms would be wrong."""
    term, room_seats = current(), [c["seats"] for c in teaching]
    met = classes(read(f"enrolment/{term.id}.json")["sections"])
    monday = sample_week(term)
    meets = in_week(met, monday) if monday else []
    grid = {(d, at): on_at(meets, d, at) for d in range(5) for at in HOURS}
    out = [finding("classrooms", "Classrooms the university lists, on our plans", len(teaching), "signal", ["classrooms", "plans"], method="seats"),
           finding("classroom-seats", "Classroom seats", sum(room_seats), "signal", ["classrooms", "plans"], method="seats")]
    if not meets or not all(fits(sizes, room_seats) for sizes in grid.values()):
        print(f"no free rooms or class sizes for {term.name}: its dates have no whole week of classes, or some half hour has more classes than listed rooms that hold them")
        return out, None
    day, at = min(grid, key=lambda k: (len(room_seats) - len(grid[k]), k))
    out.append(finding("free-fewest", "Fewest listed classrooms free", f"{len(room_seats) - len(grid[day, at])} of {len(room_seats)}, {DAYS[day][1]} {clock(at)}",
                       "signal", ["search", "classrooms"], method="free", asOf=term.name))
    for t in (t for t in HOURS if t % 120 == 0):  # every two hours: enough to see the day
        out.append(finding(f"free-{t // 60:02d}{t % 60:02d}", f"Listed classrooms free at {clock(t)}",
                           ", ".join(f"{DAYS[d][1]} {len(room_seats) - len(grid[d, t])}" for d in range(5)), "signal", ["search", "classrooms"], method="free", asOf=term.name))
    for low, high in BANDS:
        n = sum(low <= s <= high for s in room_seats)
        hours = sum(end - start for _, start, end, size in meets if low <= size <= high) / 60
        name = f"{low} to {high}" if high < 10_000 else f"over {low - 1}"
        out.append(finding(f"size-{low}", f"Rooms and classes of {name}", f"{n} rooms, {hours:,.0f} class hours a week, {hours / n:.0f} a room", "signal",
                           ["search", "classrooms"], method="sizes", asOf=term.name))
    return out, f"{monday:%B} {monday.day}, {monday.year}"
