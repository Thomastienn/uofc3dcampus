"""What the files under data/ say when joined -> data/findings/{walks,rooms-and-seats,courses,growth,access-hours}.json.

Usage: python3 scripts/build_analysis.py

Fetches nothing. A few minutes and about 1 GB: it walks between every two listed classrooms and runs the app's own router
(viewer/src/route/nav.ts, so node 24 or newer) on 300 random routes to check that both cost them the same.

Needs three things that are not in git: data/graph (python3 scripts/build_graph.py), data/room_facts.json (npm run bake in
viewer/), which holds the Classroom Search Tool's rooms, and local/contacts (python3 scripts/fetch_past_rooms.py), where classes met
before: the busiest spots go by the buildings this term's classes are probably in (build_busy.py).

Run it again when these change:
- a rebuilt data/graph: walks, and the nearest washrooms in rooms-and-seats;
- a new term (scripts/fetch_sections.py, fetch_enrolment.py), or a new read of its seats: courses, the busiest spots in walks, and
  the free rooms and class sizes in rooms-and-seats. They tell of the term analysis_data.current() finds.
"""
import random

import numpy as np

import analysis_buildings
import analysis_courses
import analysis_rooms
import analysis_walks
import build_busy
import busy_walk
import findings
from analysis_data import DATA, MAIN, classrooms, current, main_campus, read, sources, spaces
from analysis_graph import compare, load

ROUTES = 300


def write(topic, title, places, methods, spots=()):
    """Only the sources and methods the findings name go in the file."""
    said = [f for fs in places.values() for f in fs] + [f for s in spots for f in s["findings"]]
    named, by = {s for f in said for s in f["sources"]}, {f.get("method") for f in said}
    findings.write(topic, title, {k: v for k, v in sources().items() if k in named}, {k: v for k, v in methods.items() if k in by}, places, spots)


def method(formula, check, wrong_if):
    return {"formula": formula, "check": check, "wrongIf": wrong_if}


def router_check(graph, codes):
    """Stops the build when a walk here is not the app's walk."""
    ids = [n["id"] for n in graph.nodes if n["kind"] == "space" and n.get("spaceId") and n["id"].split("/")[0] in codes]
    pick = random.Random(1)
    pairs = [(*pick.sample(ids, 2), bool(k % 2)) for k in range(ROUTES)]
    if wrong := compare(graph, pairs, sorted(p for p in (DATA / "graph").glob("*.json") if p.name != "inputs.json")):
        raise SystemExit(f"{wrong} of {ROUTES} random routes cost something else in viewer/src/route/nav.ts: analysis_graph.py no longer prices like it")
    return f"{ROUTES} random routes, half of them step-free, cost the same here as in the app's own directions."


def walks(graph, rooms, teaching, codes, names):
    same = router_check(graph, codes)
    term = build_busy.current(teaching)
    ended, starting = busy_walk.at_changes(term.chance * term.students[:, None], term.on)
    w = analysis_walks.Walks(graph, teaching, term.places, busy_walk.to_class(ended, starting, np.minimum(ended.sum(0), starting.sum(0))).sum(2))
    picked = analysis_walks.busiest(graph, w.crossed)
    hub = int(np.argmax(np.where(graph.floor == "outdoor", w.crossed, -1)))
    reach, told, untold = analysis_walks.step_free(graph, rooms, teaching, hub)
    yes, no = ([ours for b, answers in told.items() if b not in untold for says, ours in answers if says is want] for want in (True, False))
    now = current()
    after = analysis_walks.gaps([s for s in now.sections if s["location"] == MAIN])
    gap = f" The gap is the timetable's: {after[10]:,} of {sum(after.values()):,} class ends in a {now.name} week have the next common start 10 minutes later." \
        if after and after.most_common(1)[0][0] == analysis_walks.GAP else ""
    joined, missing = analysis_walks.indoor_check(w)
    weighed = "Every classroom to every classroom in another building, each pair counted as its seats multiplied."
    methods = {
        "walk": method(f"{weighed} Minutes: metres at 80 a minute, plus stairs, climbs and elevator waits.", same, "doors, crowds or a slower pace add time, or the walking map lacks a way."),
        "gap": method("The middle walk between the classrooms of two buildings, against 10 minutes.",
                      same + gap,
                      "people walk faster or slower than 80 metres a minute, or leave late."),
        "indoors": method(f"{weighed} The share with a way on the walking map that has no step outdoors.",
                          f"The university's Indoor Building Routes map (November 2025) joins {joined} pairs of these buildings indoors; we find a way for {joined - len(missing)} of them. "
                          "Our walking map was corrected from that map, so this is only partly a separate check.",
                          "a hall on the way is locked, or an indoor link is missing from the walking map."),
        "step-free": method("Rooms a route without stairs or known barriers reaches from the busiest spot outdoors, of the rooms any route reaches.",
                            f"Reaches {sum(yes)} of the {len(yes)} classrooms the Classroom Search Tool says a wheelchair gets into. It also reaches {sum(no)} of the {len(no)} "
                            "the tool lists with no access inside: it goes to the door, no farther.", "a plan lacks an elevator or a step inside a room, or a door is too heavy or narrow."),
        "busy": method(f"Students whose class ends as another starts, by the {now.name} timetable and the buildings its classes are probably in, walked from classroom to classroom. "
                       "The share whose way in the app passes this point.",
                       f"{same} With the real rooms of Fall 2022 and Winter 2023 in place of guessed ones, the busiest spots were the same and the shares 2 points off. Nobody has counted people there to compare.",
                       "students go from class to class in other ways than evenly, or avoid the cold or crowds."),
    }
    spots = analysis_walks.spots(graph, picked, w.people, analysis_walks.footprints(), names)
    write("walks", "Walks between classes", analysis_walks.findings(w, reach, told, untold), methods, spots)
    print("indoors on the university's map, not here:", ", ".join(map("-".join, missing)) or "none")
    print("step-free against the tool:", {b: f"{sum(says == ours for says, ours in a)}/{len(a)}" for b, a in sorted(told.items()) if a})


def rooms_and_seats(graph, rooms, teaching, codes):
    places, seats = analysis_rooms.buildings(graph, rooms, teaching)
    places["campus"], monday = analysis_rooms.week(teaching)
    roomy = sum(1 <= c["area"] / c["seats"] <= 4 for c in teaching)
    found, listed = analysis_rooms.washroom_check(rooms, codes)
    n, low, middle, high = analysis_rooms.area_check(rooms, analysis_walks.outlines())
    guide = f"{found} of the {listed} all-gender washrooms in the Students' Union guide are on the plans, so the plans miss some."
    methods = {
        "seats": method("Seats the Classroom Search Tool gives each room, for the rooms found on our plans.", f"{roomy} of the {len(teaching)} rooms have 1 to 4 m² of floor on the plans for each seat.",
                        "a room has left the tool, or is not on a plan."),
        "washrooms": method("Classroom seats / rooms the plans draw as washrooms.", guide, "washrooms were added since the plan, or some are for staff only."),
        "nearest": method("The washroom with the shortest walk from the room, on the app's walking map.", guide, "a nearer one is missing from the plans, or this one is locked or for one gender."),
        "area": method("The area of each room as drawn on the floor plans, added up by what the plan says it is. Walls are left out.",
                       f"The widest floor of {n} buildings covers {100 * middle:.0f}% of the outline OpenStreetMap draws for the middle one, {100 * low:.0f}% to {100 * high:.0f}% for the middle half.",
                       "a plan's scale is off, or the plan is out of date."),
        "free": method(f"Rooms the Classroom Search Tool lists, less the classes on at that time in the week of {monday}, labs left out.",
                       "At every half hour each class fits a listed room of its own, the largest first.",
                       "classes meet in rooms that are not listed, labs or bookings use listed ones, or two sections share a room. It never says which room is free."),
        "sizes": method("Listed rooms by seats, and hours of classes a week by people enrolled, in the same bands.", "At every half hour each class fits a listed room of its own, the largest first.",
                        "small classes meet in larger rooms or in rooms that are not listed."),
    }
    write("rooms-and-seats", "Rooms and seats", places, methods)
    return seats


def growth(rooms, seats):
    dated, same = analysis_buildings.year_check()
    check = f"The year is the same as OpenStreetMap's for {same} of the {dated} buildings it dates; the rest are not checked."
    wrong = "a building was extended later, or an older one that is gone stood there. The Arts Building's area includes its parkade."
    methods = {"growth-area": method("Room area on the floor plans, added up by the decade each building was first finished.", check, wrong),
               "growth-seats": method("Listed classroom seats, added up by the decade each building was first finished.", check, wrong)}
    write("growth", "How campus grew", analysis_buildings.growth(rooms, seats), methods)


def main():
    codes = main_campus()
    rooms = spaces(codes)
    teaching = classrooms(rooms)
    names = {b["id"]: b["names"][0] for b in read("campus.json")["buildings"]}
    graph = load()
    walks(graph, rooms, teaching, codes, names)
    growth(rooms, rooms_and_seats(graph, rooms, teaching, codes))
    write("courses", "Courses", {"campus": [*analysis_courses.seats(), *analysis_courses.offered(read("courses.json")["courses"])]}, {})
    places, check = analysis_buildings.access(codes)
    opened = method("Study places whose own printed hours cover that time.", check, "hours differ in exams, holidays or summer, or a door is locked early.")
    write("access-hours", "Study places open late", places, {"open": opened})


if __name__ == "__main__":
    main()
