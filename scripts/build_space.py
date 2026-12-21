#!/usr/bin/env python3
"""Floor space by building and by faculty over the years, from the Fact Books.

Usage: python3 scripts/build_space.py
  data/records/{factbook,space_manual}.json -> data/findings/space.json

To 2003-04 the books count assignable square metres (rooms given to someone), from 2004-05 net square metres (most rooms), so each
building has two runs that are never joined.
"""

import re

import findings
from build_people_and_money import FACULTIES, READ, fact, named, run
from yearly import load

RUNS = {"Rooms given to a user": "Assignable Square Metres", "All net floor space": "Net Square Metres"}
OFF = "The printed totals of the 2006-07 to 2008-09 tables are 1 or 2 m² off their own rows."


def buildings(book, names):
    """{code: {unit: {year: m²}}}, each year from the newest book that prints it."""
    out = {}
    for t in book["tables"]:
        if t["kind"] == "space-by-building":
            for r in t["rows"]:
                name = r[0] if r[0] in names else re.sub(r" \(\w ?\)$", "", r[0])
                for code in names.get(name, []) if len(r) > 1 else []:
                    run_ = out.setdefault(code, {}).setdefault(t["unit"], {})
                    run_ |= {y: v for y, v in zip(t["columns"], r[1:]) if v}  # a dash or a blank is a year without the building
    return out


def runs(units):
    return [run(dict(sorted(units[u].items())), label, "m²") for label, u in RUNS.items() if units.get(u)]


def total(book, unit):
    rows = [(t, r) for t in book["tables"] if t["kind"] == "space-by-building" and t["unit"] == unit for r in t["rows"] if r[0].lower() == "total university space"]
    out = {}
    for t, r in rows:
        out |= dict(zip(t["columns"], r[1:]))
    return dict(sorted(out.items()))


def main():
    book, manual = load("factbook"), load("space_manual")
    blocks = {tuple(c) for c in manual["names"].values() if len(c) > 1}
    places = {}
    for code, units in buildings(book, manual["names"]).items():
        last = units.get("Net Square Metres") or units["Assignable Square Metres"]
        note = "Net floor space from 2004-05 on, rooms given to a user before: the two do not compare." if len(units) > 1 else None
        if any(code in b for b in blocks):
            note = f"All its blocks together. {note or ''}".strip()
        note = f"{note or ''} {manual['notes'].get(code, '')}".strip() or None
        places[code] = [fact("floor-space", "Floor space", dict(sorted(last.items())), "factbook", "m²", note, runs(units))]
    whole = {u: total(book, u) for u in RUNS.values()}
    places["campus"] = [fact("floor-space", "Floor space, whole university", whole["Net Square Metres"], "factbook", "m²",
                             f"Off-campus sites included, leased space not. Net floor space from 2004-05 on, rooms given to a user before. {OFF}", runs(whole))]
    tables = [t for t in book["tables"] if t["kind"] == "space-by-faculty"]
    for faculty, theirs in FACULTIES.items():
        by_use = {}
        for t in tables:
            for r in t["rows"]:
                if named(theirs)(r[0]):
                    for use, v in zip(t["columns"], r[1:]):
                        by_use.setdefault("Athletic and other" if use in ("Other", "Athletic facilities") else use, {})[re.search(r"\d{4}-\d\d", t["title"])[0]] = v
        if by_use:
            totals = by_use.pop("Total")
            places[f"faculty:{faculty}"] = [fact("faculty-floor-space", "Floor space by use, 1997 to 2003", totals, "factbook", "m²", "Rooms given to the faculty, in every building.",
                                                 [run(totals, "All"), *(run(v, u) for u, v in by_use.items() if any(v.values()))])]
    findings.write("space", "Floor space", {"factbook": {
        "name": "University of Calgary Fact Books, 1997-98 to 2008-09", "url": book["editions"]["2008-09"], "licence": "May be reproduced with acknowledgment",
        "read": READ, "made": "1990-91 to 2008-09"}}, {}, places)


if __name__ == "__main__":
    main()
