#!/usr/bin/env python3
"""The university in numbers by year, for the campus card and the faculties' cards.

Usage: python3 scripts/build_people_and_money.py
  data/records/{factbook,enrolment_1960,university_numbers}.json -> data/findings/people-and-money.json

Counts of different kinds are never joined: each source's count is a finding of its own.
"""

import findings
from factbook import is_total
from yearly import load

READ = "2026-12-21"
# the app's faculty -> what the Fact Books and the 2019-20 report call it. Arts is made of four older faculties and is not summed.
FACULTIES = {
    "Science": ["Science"], "Engineering": ["Engineering", "Schulich School of Engineering", "Schulich Engineering"],
    "Education": ["Education", "Werklund Education"],
    "Business": ["Management", "Haskayne School of Business", "Haskayne Business"], "Law": ["Law"], "Kinesiology": ["Kinesiology"],
    "Social Work": ["Social Work"], "Veterinary Medicine": ["Veterinary Medicine"], "Nursing": ["Nursing"], "Medicine": ["Medicine"],
    "Architecture": ["Environmental Design", "Architecture, Planning & Landscape"], "Arts": ["Arts"],
}


def latest(book, kind, pick, only=lambda t: True):
    """{year as printed: value} of a Fact Book row, each year from the newest book that prints it, from the first year that is not nought.

    Where a table prints the same years twice side by side, for two kinds of money, the first set is read."""
    out = {}
    for t in book["tables"]:
        if t["kind"] == kind and not t["off"] and only(t):
            for r in t["rows"]:
                if len(r) > 1 and pick(r[0]):
                    out |= {y: v for y, v in zip(dict.fromkeys(t["columns"]), r[1:]) if v is not None}
    first = min((y for y, v in out.items() if v), default="9999")
    return {y: v for y, v in sorted(out.items()) if y >= first}


def research(book, pick):
    """Research money as runs: the books to 2002-03 print it beside other income, the later ones counted anew from 2002."""
    twice = lambda t: len(set(t["columns"])) < len(t["columns"])  # noqa: E731
    runs = [latest(book, "research", pick, only) for only in (twice, lambda t: not twice(t))]
    runs = [{y: round(v / 1000, 2) for y, v in r.items()} for r in runs]
    note = "Years end in March. Sponsored research only. The way of counting changed in 2002, so a new line starts there."
    return [fact("research-money", "Research money, a year", runs[-1], "factbook", "million $", note, [run(r) for r in runs if r])] if runs[-1] else []


def named(names, total=False):
    """A test for a row's label: one of the names, in any case, with or without a footnote mark."""
    want = {(f"total {n}" if total else n).lower() for n in names}
    return lambda label: label.split(" (")[0].lower() in want


def run(values, label=None, unit=None):
    points = [[int(str(y)[:4]), v] for y, v in values.items()]
    return {k: v for k, v in {"label": label, "unit": unit, "points": points}.items() if v}


def fact(key, label, values, source, unit=None, note=None, runs=None):
    """The newest value, with every year as the series."""
    year, value = list(values.items())[-1]
    return {k: v for k, v in {"key": key, "label": label, "value": value, "unit": unit, "mark": "fact", "sources": [source],
                              "asOf": str(year), "note": note, "series": runs or [run(values)]}.items() if v is not None}


def campus(book, old, now):
    split = lambda rows, **want: {r["year"]: r["value"] for r in rows if {k: v for k, v in r.items() if k not in ("year", "value")} == want}  # noqa: E731
    alberta = lambda of, load: {r["year"]: round(r["value"]) for r in now["alberta"] if (r["of"], r["load"]) == (of, load)}  # noqa: E731
    column = lambda c: {r["year"]: r[c] for r in old["rows"]}  # noqa: E731
    degrees = {}
    for t in book["tables"]:
        if t["kind"] == "degrees":
            both = [r for r in t["rows"] if r[0].upper() in ("TOTAL GRADUATE DEGREES", "TOTAL UNDERGRADUATE")]
            if len(both) == 2:
                for i, c in enumerate(t["columns"][:-1]):
                    year = c.split()[0]
                    degrees.setdefault(year, {})[t["edition"], c] = both[0][i + 1] + both[1][i + 1]
    newest = {y: sum(v for (e, _), v in d.items() if e == max(e for e, _ in d)) for y, d in sorted(degrees.items())}
    everyone = "The whole university, its other sites included."
    money = lambda name: {y: round(v / 1000, 1) for y, v in latest(book, "revenue", named([name])).items()}  # noqa: E731
    return [
        fact("students-early", "Full-time students, 1960 to 2003", column("fullTime"), "enrolment-1960",
             note=f"{everyone} Counted in the fall, by the university.",
             runs=[run(column("fullTimeUndergraduate"), "Undergraduate"), run(column("fullTimeGraduate"), "Graduate")]),
        fact("part-time-students", "Part-time students in the fall, 1960 to 2003", column("fallPartTime"), "enrolment-1960", note=everyone),
        fact("students", "Students since 2009", split(now["enrolment"]), "statcan-students",
             note=f"{everyone} Counted by Statistics Canada, full and part time, rounded to 3: not the same count as the university's own.",
             runs=[run(split(now["enrolment"], load="Full-time student"), "Full time"), run(split(now["enrolment"], load="Part-time student"), "Part time")]),
        fact("international-students", "International students", split(now["enrolment"], **{"from": "International students"}), "statcan-students", note=everyone),
        fact("students-alberta", "Students, as Alberta counts them", alberta("headcount", "Total"), "alberta",
             note="Counts everyone enrolled at any time in the year, so it is higher than a count on one day in the fall."),
        fact("full-load-students", "Students as full loads", alberta("fullLoadEquivalent", None), "alberta",
             note="Two students with half a load each count as one."),
        fact("indigenous-students", "Indigenous students who said so", alberta("indigenous", "Total"), "alberta"),
        fact("degrees", "Degrees and diplomas granted, 1993 to 2009", newest, "factbook", note="Spring and fall together. In some years the printed total is one or two off its own rows."),
        fact("graduates", "Graduates since 2009", split(now["graduates"]), "statcan-graduates", note="Counted by Statistics Canada, rounded to 3."),
        fact("staff", "Staff as full-time jobs, 1988 to 2004", latest(book, "staff", named(["GRAND TOTAL"])), "factbook",
             note="Two half-time jobs count as one. The way of counting changed in 2006, so the line stops."),
        fact("teachers", "Full-time teaching staff", {r["year"]: r["value"] for r in now["teachers"] if r["count"] == "Total teaching staff"
             and r["rank"].startswith("All ranks") and "Including" in r["group"]}, "statcan-teachers", note="Medicine included. Counted by Statistics Canada."),
        fact("revenue", "Money in, a year", money("Total Revenue"), "factbook", "million $", "Years end in March. Not corrected for inflation."),
        fact("expense", "Money spent, a year", money("Total Expense"), "factbook", "million $", "Years end in March. Not corrected for inflation."),
        *research(book, named(["Total"])),
        fact("deferred-maintenance", "Repairs put off", {r["yearEndMarch"]: r["millions"] for r in now["deferredMaintenance"]}, "statements", "million $",
             "What the university says its overdue repairs would cost, all sites together, at the end of March. It gives no split by building."),
    ]


def faculty(book, now, names):
    out = []
    was = "Its name was different in some of these years." if len(names) > 1 else None
    students = latest(book, "students", named(names, total=True))
    staff = latest(book, "staff-by-faculty", named(names, total=True))
    load = [r for r in now["facultyLoads2019-20"] if r["faculty"] in names]
    if students:
        out.append(fact("undergraduates", "Full-time undergraduates, by fall", students, "factbook", note=was))
    if load:
        out.append({"key": "full-load-students", "label": "Students as full loads", "value": load[0]["totalActual"], "mark": "fact",
                    "sources": ["report-2020"], "asOf": "2019-20", "note": "Graduate students included. Two students with half a load each count as one."})
    if staff:
        out.append(fact("academic-staff", "Academic staff as full-time jobs", staff, "factbook", note=was))
    return out + research(book, named(names))


def main():
    book, old, now = load("factbook"), load("enrolment_1960"), load("university_numbers")
    known = {n for names in FACULTIES.values() for n in names}
    rest = {r[0].split(" (")[0].removeprefix("Total ") for t in book["tables"] if t["kind"] == "staff-by-faculty" for r in t["rows"] if is_total(r[0])}
    print("faculties with no place in the app:", sorted(rest - known))
    statcan = "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid={}"
    source = lambda name, url, licence, made: {"name": name, "url": url, "licence": licence, "read": READ, "made": made}  # noqa: E731
    open_canada, crown = "Statistics Canada Open Licence", "Open Government Licence - Alberta"
    findings.write("people-and-money", "People and money", {
        "factbook": source("University of Calgary Fact Books, 1997-98 to 2012-13", book["editions"]["2012-13"], "May be reproduced with acknowledgment", "1997 to 2013"),
        "enrolment-1960": source("University of Calgary enrolment table", old["source"], None, "1960 to 2003"),
        "statcan-students": source("Statistics Canada, table 37-10-0232", statcan.format("3710023201"), open_canada, "2009/2010 to 2024/2025"),
        "statcan-graduates": source("Statistics Canada, table 37-10-0278", statcan.format("3710027801"), open_canada, "2009 to 2024"),
        "statcan-teachers": source("Statistics Canada, table 37-10-0108", statcan.format("3710010801"), open_canada, "2011/2012 to 2025/2026"),
        "alberta": source("Government of Alberta, enrolment by institution", now["sources"]["alberta"], crown, "2015-2016 to 2024-2025"),
        "statements": source("University of Calgary financial statement discussion", now["sources"]["statements"].format(2026), None, "March 31, 2026"),
        "report-2020": source("University of Calgary annual report 2019-20", now["sources"]["annualReport"], None, "2019-20"),
    }, {}, {"campus": campus(book, old, now), **{f"faculty:{f}": got for f, names in FACULTIES.items() if (got := faculty(book, now, names))}})


if __name__ == "__main__":
    main()
