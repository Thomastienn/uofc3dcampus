#!/usr/bin/env python3
"""Whose staff directory card a teacher's name on a course card opens -> data/instructor_staff.json. Offline.

Usage: python3 scripts/build_instructor_staff.py

Reads data/sections (who teaches) and data/staff.json (the directory). A name is matched only when one person of the directory has it,
no page the directory left out shares it, middle names agree, and that person's unit teaches the subject (instructor_units.py). Anyone
else is left out, not guessed: a wrong match would show someone else's email. One way only: nothing of a course goes into staff.json.

{people: {subject: {name in the class search: {name, url} in staff.json}}}
"""
import json
from collections import defaultdict
from pathlib import Path

import instructor_match as im

DATA = Path(__file__).resolve().parent.parent / "data"
OUT = DATA / "instructor_staff.json"


def matches(people, staff):
    """people: {name: subjects} as instructor_match.instructors gives them; staff: the people of staff.json."""
    of_name = defaultdict(list)
    for p in staff:
        if len(w := im.words(p["name"])) > 1:
            of_name[w[0], w[-1]].append(p)
    found = {}
    for name in people:
        w = im.words(name)
        hits = of_name.get((w[0], w[-1]), [])
        if len(hits) == 1 and not hits[0].get("namesake") and im.same_person(w, im.words(hits[0]["name"])):
            found[name] = hits[0]
    # "Ann B Lee" and "Ann C Lee" can both be the directory's one "Ann Lee": then neither is
    claims = defaultdict(list)
    for name, p in found.items():
        claims[p["url"], p["name"]].append(im.words(name))
    out = defaultdict(dict)
    for name, p in sorted(found.items()):
        if all(im.same_person(im.words(name), other) for other in claims[p["url"], p["name"]]):
            for subject in people[name]:
                if any(im.fits(j.get("unit", ""), {subject}) for j in p["jobs"]):
                    out[subject][name] = {"name": p["name"], "url": p["url"]}
    return dict(sorted(out.items()))


def main():
    people = im.instructors([json.loads(p.read_text()) for p in sorted((DATA / "sections").glob("*.json"))])
    out = matches(people, json.loads((DATA / "staff.json").read_text())["people"])
    OUT.write_text(json.dumps({"people": out}, ensure_ascii=False, indent=1) + "\n")
    print(f"{len({n for names in out.values() for n in names})} of {len(people)} main campus instructors have a staff card")


if __name__ == "__main__":
    main()
