"""How often a course runs and how full it is, for build_analysis.py. Counts of sections, seats and people waiting: nobody is named."""
import html
import re
from collections import Counter, defaultdict

from analysis_data import finding, read

TERMS = ("2267", "2271")  # the terms read section by section; offered.json has the ones before
OPEN = "2271"


def base(number):
    """The two halves of a full-year course run as 604A and 604B: one course."""
    return re.sub(r"(?<=\d)[A-Z]$", "", number)


def ran():
    """({(subject, number): {term}}, [term name in time order])"""
    past = read("offered.json")["terms"]
    out, names = defaultdict(set), [t["name"] for _, t in sorted(past.items())]
    for t in past.values():
        for subject, numbers in t["courses"].items():
            for n in numbers:
                out[subject, base(n)].add(t["name"])
    for code in TERMS:
        t = read(f"sections/{code}.json")
        names.append(t["termName"])
        for s in t["sections"]:
            out[s["subject"], base(s["number"])].add(t["termName"])
    return out, names


def times(course, runs):
    """Terms a calendar course ran in. A topic course such as ENGL 436 runs as 436.02, so its topics count for it."""
    subject, number = course[0], base(course[1])
    if "." in number:
        return runs.get((subject, number), set())
    return set().union(*(t for (s, n), t in runs.items() if s == subject and n.split(".")[0] == number))


def offered(courses):
    """(findings of every calendar course and the campus's, the terms they cover in words)"""
    runs, names = ran()
    by_subject = defaultdict(dict)
    for (s, n), t in runs.items():
        by_subject[s][s, n] = t
    out, dead = {}, Counter()
    for c in courses:
        t = times((c["subject"], c["number"]), by_subject[c["subject"]])
        out[f"{c['subject']} {c['number']}"] = [finding("ran", "Ran in", f"{len(t)} of {len(names)} terms", "fact", ["search"])]
        dead[c["subject"], bool(t)] += 1
    names_of = {c["subject"]: html.unescape(c["subjectName"]) for c in courses}
    never = [f"{names_of[s]} ({s})" for s in sorted(names_of) if not dead[s, True]]
    span = f"{names[0]} to {names[-1]}"
    idle = sum(n for (_, went), n in dead.items() if not went)
    out["campus"] = [finding("courses-not-run", "Calendar courses the class search never lists", idle, "fact", ["calendar", "search"], asOf=span,
                             note=f"Of {len(courses)}, spring and summer terms counted."),
                     finding("subjects-not-run", "Subjects the class search never lists", ", ".join(never) or "None", "fact", ["calendar", "search"], asOf=span)]
    return out, span


def full(sections, seats):
    """{(subject, number): {size, left, wait, held}} of a course's lectures, or its seminars where it has none, else its largest
    kind. Sections whose seats the search does not give are left out, and a course with no others."""
    read_of, kinds = {s["classNbr"]: s for s in seats}, defaultdict(lambda: defaultdict(list))
    for e in sections:
        if e["classNbr"] in read_of:
            kinds[e["subject"], e["number"]][e["component"]].append((e["capacity"], read_of[e["classNbr"]]))
    out = {}
    for course, by_kind in kinds.items():
        main = by_kind.get("LEC") or by_kind.get("SEM") or max(by_kind.values(), key=lambda rows: sum(size or 0 for size, _ in rows))
        rows = [(size, s) for size, s in main if size and s["seatsLeft"] is not None]
        if rows:
            out[course] = {"size": sum(size for size, _ in rows), "left": sum(s["seatsLeft"] for _, s in rows),
                           "wait": sum(s["waitListed"] or 0 for _, s in rows), "held": any(s["reserved"] and s["seatsLeft"] for _, s in rows)}
    return out


def seats():
    """Findings of every course with a class in the term now open, and the campus's."""
    counts = full(read(f"enrolment/{OPEN}.json")["sections"], read(f"seats/{OPEN}.json")["sections"])
    day = max(s["read"] for s in read(f"seats/{OPEN}.json")["sections"])[:10]
    name = read(f"sections/{OPEN}.json")["termName"]

    def fact(key, label, value, **more):
        return finding(key, f"{label}, {name}", value, "fact", ["search"], asOf=day, **more)

    out = {f"{subject} {number}": [fact("seats-left", "Seats left", f"{c['left']} of {c['size']}", **({"note": "Some may be held for certain students."} if c["held"] else {})),
                                   fact("waiting", "On the wait list", c["wait"])] for (subject, number), c in counts.items()}
    out["campus"] = [fact("courses-full", "Courses with no seat left", sum(c["left"] == 0 for c in counts.values()), note=f"Of {len(counts)} courses on main campus whose seats are listed."),
                     fact("waiting", "Names on wait lists", sum(c["wait"] for c in counts.values()), note="One person can be on several lists."),
                     fact("seats-left", "Seats left", sum(c["left"] for c in counts.values()))]
    return out
