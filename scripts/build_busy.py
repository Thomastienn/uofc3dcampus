#!/usr/bin/env python3
"""How busy each building and hall probably is in every half hour of a class week, guessed from the timetable.

Usage: python3 scripts/build_busy.py   (after fetch_enrolment.py, fetch_past_rooms.py, build_graph.py and `npm run bake` in viewer/)
  data/enrolment/<term>.json + local/contacts + data/graph + data/room_facts.json + data/parking.json ->
  data/busy/<term>.json for each term on now or ahead that is ready(), and prints how often levels guessed this way were right on
  past terms (busy_check.py). The files of other terms go.

The university publishes when a class meets and how many are enrolled, not where, and nobody counts people in the halls. So:
- each class is spread over the buildings it may meet in, by its course's past and its size (busy_place.py);
- between classes, some stay on campus and eat or sit where food is sold or there are seats (busy_stay.py);
- when classes change, their students walk the campus graph to the next class, MacEwan Student Centre, the library, the train, a
  car or home (busy_walk.py);
- a place is kept only as a share of its own busiest time, in ninths: quiet under 3, busy from 6. No number of people is written.
odds: how often a level this sure was right on four past terms, checked on two others. What was tested is where the classes met; that
all enrolled students come, and how they walk, is assumed. Why, and the tests: docs/research/busy.md.
"""
import collections
import datetime
import functools
import json
from typing import NamedTuple

import numpy as np
from shapely import LineString

import analysis_data as data
import build_class_buildings as past_lists
import busy_check as check
import busy_stay
import busy_walk
from busy_place import MOST, chances, common
from predict import tens

OUT = data.DATA / "busy"
DAYS = ["Mo", "Tu", "We", "Th", "Fr"]
FULL = .85  # students to seats, where only the students are known
ALIKE, STRAIGHT = 1.25, .25  # how much two pieces' people may differ in one line; metres a line may be off its hall
WIDE = (150, 400)  # people passing at its busiest from which a hall's line is wider


def rows(sections):
    """([(section, day times, share of the term)], the term's first and last day): a class once per stretch of weeks it meets in."""
    first, last = (datetime.date.fromisoformat(d) for d in data.span(sections))
    out = []
    for s in sections:
        by = collections.defaultdict(list)
        for m in s["meetings"]:
            if m.get("start"):
                by[m["from"], m["to"]] += [(i, data.minute(m["start"]), data.minute(m["end"])) for i, d in enumerate(DAYS) if d in m["days"]]
        for span, times in by.items():
            a, b = (datetime.date.fromisoformat(d) for d in span)
            part = ((min(b, last) - max(a, first)).days + 1) / ((last - first).days + 1)
            if times and part > 0:
                out.append((s, times, part))
    return out, first.isoformat(), last.isoformat()


@functools.cache
def past_rule():
    """(subject, number, component) -> {building: chance}, learnt once for all terms."""
    kept = past_lists.past_rows()
    return past_lists.by_both(past_lists.by_record(kept), past_lists.by_model(kept))(past_lists.history(kept), past_lists.NEWEST)


def past_of(sections):
    """[{building: chance}] of each section by its course's past, or else its subject's; {} for neither."""
    return [past_rule()(s["subject"], s["number"], s["component"]) for s in sections]


def lines(ways, halls):
    """[([node], people passing in each half hour)]: the halls that get enough people, joined end to end while about as many pass."""
    top, at = check.busiest(halls)[:, 0], collections.defaultdict(list)
    left = {int(i) for i in np.flatnonzero(top >= check.PASSING)}
    for i in left:
        at[ways.a[i]].append(i)
        at[ways.b[i]].append(i)
    out = []
    for first in sorted(left):
        if first not in left:
            continue
        left.remove(first)
        nodes, pieces = [ways.a[first], ways.b[first]], [first]
        for end in (0, -1):
            while len(at[nodes[end]]) == 2:
                i = next((i for i in at[nodes[end]] if i in left and 1 / ALIKE < top[i] / top[first] < ALIKE), None)
                if i is None:
                    break
                left.remove(i)
                pieces.append(i)
                nodes.insert(0 if end == 0 else len(nodes), ways.b[i] if ways.a[i] == nodes[end] else ways.a[i])
        out.append((nodes, halls[pieces].mean(0)))
    return out


def ninths(week):
    """["0368..."] a day: each half hour as a share of the place's own busiest, 3 and over steady, 6 and over busy."""
    return ["".join(map(str, day)) for day in np.minimum(9, 9 * week / check.busiest(week) + 1e-9).astype(int).reshape(5, -1)]


def said(share, held, taught):
    """["7789..."] a day: how often such a level was right, in tens. held: {tens of check.odds(): the percent right on past terms}. They
    test where classes meet, so a building that few classes meet in gets 0, not known."""
    return ["".join(str(held[str(max(3, min(9, int(x * 10))) * 10)] // 10 if taught else 0) for x in day) for day in share.reshape(5, -1)]


class Term(NamedTuple):
    """A term's classes and where each probably meets. chance: (class, place); students, on: of each class, its students and
    check.meets(); usual: common() of its lectures; new: how many of the students are in a class with no past; days: who is between classes."""
    id: str
    first: str
    last: str
    places: list
    chance: np.ndarray
    students: np.ndarray
    on: np.ndarray
    usual: np.ndarray
    new: float
    days: busy_stay.Days
    credit: dict


def current(rooms):
    """The Term on now or next."""
    return spread(data.current().id, rooms)


def spread(id, rooms):
    """The Term `id`, spread over the buildings by each class's past and size. rooms: the listed classrooms."""
    term = data.read(f"enrolment/{id}.json")
    classes, first, last = rows(term["sections"])
    sections = [s for s, _, _ in classes]
    usual = common([s["capacity"] for s in term["sections"] if s["capacity"] and s["component"] == "LEC"])
    before = past_of(sections)
    places = sorted(set().union(*before, {c["building"] for c in rooms}, *busy_stay.spots()))
    past = np.array([[b.get(p, 0) for p in places] for b in before], float)
    past /= np.maximum(past.sum(1, keepdims=True), 1e-9)
    capacity = np.array([s["capacity"] or max(1, round((s["enrolled"] or 0) / FULL)) for s in sections])
    chance = chances(past, capacity, np.array([bool(s["capacity"]) for s in sections]), np.array([s["component"] == "LAB" for s in sections]),
                     np.array([places.index(c["building"]) for c in rooms]), np.minimum([c["seats"] for c in rooms], MOST), usual)
    students, on = np.array([(s["enrolled"] or 0) * part for s, _, part in classes]), np.array([check.meets(times) for _, times, _ in classes])
    new = sum(n for n, b in zip(students, before) if not b)
    days = busy_stay.days([((s["subject"], s["number"]), s["component"]) for s in sections], on, students)
    return Term(id, first, last, places, chance, students, on, usual, new, days, {**term["credits"][0], "read": term["from"]})


def ready(first, sections, today):
    """Whether a term's students are in: it has started, or half its seats are taken. The few who enrol first say little of who will come."""
    known = [(s["enrolled"], s["capacity"]) for s in sections if s["capacity"] and s["enrolled"] is not None]
    return first <= today or 0 < sum(c for _, c in known) <= 2 * sum(n for n, _ in known)


def shown(today):
    """The ids of the terms that get a file. A term is over after its last meeting, weeks after most of its classes end."""
    ahead = [t for t in data.terms() if max(m.get("to", "") for s in t.sections for m in s["meetings"]) >= today and (data.DATA / f"enrolment/{t.id}.json").exists()]
    return [t.id for t in ahead if ready(t.first, data.read(f"enrolment/{t.id}.json")["sections"], today)]


def write(term, rooms, ways, seats_of):
    places, chance, students, on = term.places, term.chance, term.students, term.on
    tested, chosen = (check.replay(ways, [(c["building"], c["seats"]) for c in rooms], seats_of, term.usual, t) for t in (check.TERMS, check.CHOOSING))
    held = {t: tens(right / of) for t, (right, of) in chosen["sure"].items()}
    agreed = {str(h): [sum(tested["sure"][t][k] for t in held if held[t] == h) for k in (0, 1)] for h in sorted(set(held.values()))}
    people, halls = ways.people(chance * students[:, None], on, places, term.days)
    judged = np.flatnonzero(ways.there(chance * students[:, None], on, places, term.days).max(1) >= check.IN_CLASS)
    judged = judged[[places[i] in ways.through for i in judged]]
    share = check.odds(ways, chance, students, on, places, term.days, judged, check.level(people[judged]), np.random.default_rng(1))
    taught = ((chance * students[:, None]).T @ on.reshape(len(on), -1)).max(1) >= check.IN_CLASS

    lists = data.read("class_buildings.json")
    searches = datetime.date.fromtimestamp(min(f.stat().st_mtime for f in past_lists.PAGES.glob("search_*.tsv"))).isoformat()
    drawn, graph = lines(ways, halls), ways.graph
    floors = sorted({str(graph.floor[nodes[0]]) for nodes, _ in drawn})
    out = {
        "formatVersion": 1, "term": term.id, "from": term.first, "to": term.last, "made": datetime.date.today().isoformat(),
        "credits": [{"what": f"{what}, behind the guess of how busy buildings and halls are", "source": c["source"], "url": c["url"], "read": read[:10]} for what, c, read in (
            ("Class times and sizes", term.credit, term.credit["read"]),
            ("Where classes met from winter 2015 to winter 2024", lists["credits"][0], lists["fetched"]),
            ("Where classes met in winter 2016 and fall 2017", lists["credits"][1], searches),
            ("When people eat between classes", busy_stay.MEALS, busy_stay.MEALS["read"]),
            ("Seats in the library", busy_stay.SEATS, busy_stay.SEATS["read"]))],
        "peaks": [int(k) + busy_walk.OPENS for k in np.tensordot(students, on, 1).argmax(1)],
        "tested": {"terms": [past_lists.name(t) for t in check.TERMS], "halls": tested["halls"], "buildings": tested["buildings"], "odds": agreed},
        "buildings": {places[i]: {"days": ninths(people[i]), "odds": said(share[k], held, taught[i])} for k, i in enumerate(judged)},
        "floors": floors,
        "halls": [{"floor": floors.index(graph.floor[nodes[0]]), "wide": 1 + int(np.searchsorted(WIDE, check.busiest(week)[0], "right")),
                   "at": [round(float(v), 1) for xy in LineString(graph.point[nodes]).simplify(STRAIGHT).coords for v in xy], "days": ninths(week)} for nodes, week in drawn],
    }
    OUT.mkdir(exist_ok=True)
    (OUT / f"{term.id}.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(term.id, json.dumps(out["tested"]))
    print(f"{len(on)} rows, {round(students @ on.reshape(len(on), -1).sum(1) / 2)} student hours a week, no past {round(term.new)} of {round(students.sum())} students")
    print(len(judged), "buildings", len(drawn), "halls", (OUT / f"{term.id}.json").stat().st_size // 1000, "KB")


def main():
    ids = shown(datetime.date.today().isoformat())
    if not ids:
        raise SystemExit("no term on now or ahead has its students: data/busy stays as it was")
    rooms, ways = data.classrooms(data.spaces(data.main_campus())), busy_walk.load()
    seats_of = {k: v["cap"] for k, v in data.read("room_facts.json")["rooms"].items() if v.get("cap")}
    for id in ids:
        write(spread(id, rooms), rooms, ways, seats_of)
    for path in OUT.glob("*.json"):
        if path.stem not in ids:
            path.unlink()


if __name__ == "__main__":
    main()
