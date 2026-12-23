#!/usr/bin/env python3
"""The days and start times a course's classes met at in past terms, and the likeliest one for a term not posted yet.

Usage: python3 scripts/build_course_patterns.py   (after scripts/fetch_sections.py)
  local/peoplesoft/sections-*.json + data/sections/*.json -> data/course_patterns.json, and prints how well the guesses held

By course, kind of class (LEC, LAB, TUT, SEM) and season, main campus only; never by section, never with a name.
- A slot is a section's whole week, days and start times ("MoWeFr 09:00", or "MoWe 13:00, Tu 11:00"), as half of one would
  mislead. Left out: meetings on one date only, and 00:00, which stands for no time.
- The guess is the slot of the newest term of that season; of several, the one the term before had too, and so on back,
  then the one with the most sections.
- It is right when a section of that kind had that very week in the term guessed. So for a course with many sections it
  says when one of them meets, not all. A term the course did not run in is not counted: ranAgain says how often it ran.
- Its odds are how often guesses seen as lately as it were right: in the "both" latest terms of its season, in the "latest"
  but not the one before, or only in an "older" one. They come from the terms with two of their season before them, as every
  term guessed now has two or more. "first" is the terms with only one before: printed and kept, but behind no odds.
"""
import collections, json
from pathlib import Path

from build_class_buildings import MAIN
from predict import tens

ROOT = Path(__file__).resolve().parent.parent
PAST, NOW, OUT = ROOT / "local" / "peoplesoft", ROOT / "data" / "sections", ROOT / "data" / "course_patterns.json"
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]


def slot_of(section):
    """"MoWe 13:00, Tu 11:00", earliest day first; "" for a section with no weekly time."""
    at = collections.defaultdict(set)
    for m in section["meetings"]:
        if m.get("days") and m.get("start", "00:00") != "00:00" and m["from"] != m["to"]:
            at[m["start"]] |= {d for d in DAYS if d in m["days"]}
    return ", ".join(f"{''.join(sorted(days, key=DAYS.index))} {start}"
                     for start, days in sorted(at.items(), key=lambda x: (min(map(DAYS.index, x[1])), x[0])))


def pattern(sections):
    """{(course, kind): {slot: how many sections met in it}} of one term."""
    out = collections.defaultdict(collections.Counter)
    for s in sections:
        if s["location"] == MAIN and slot_of(s):
            out[f"{s['subject']} {s['number']}", s["component"]][slot_of(s)] += 1
    return out


def rank(past, slot):
    """What a slot is picked by: the terms it was seen in, newest first, then its sections. Slots of one rank are a tie."""
    return [slot in p for p in past[::-1]], sum(p.get(slot, 0) for p in past)


def guess(past):
    """(slot, how lately it was seen) from [{slot: sections}] of each past term of the season, oldest first, {} where it did not run."""
    new = past[::-1]
    slot = max({s for p in past for s in p}, key=lambda s: (*rank(past, s), s))
    if len(past) == 1:
        return slot, "first"
    return slot, "older" if slot not in new[0] else "both" if slot in new[1] else "latest"


def replay(seasons):
    """(tested, ran again) of {season: {term name: pattern}}, terms in time order, each term guessed from those before it.
    tested: {kind: {how lately: {term: [right, guesses]}}}; ran again: {kind: [courses that ran, courses with a past]}."""
    tested, again = {}, {}
    for terms in seasons.values():
        names = list(terms)
        for i, term in enumerate(names[1:], 1):
            before = [terms[n] for n in names[:i]]
            for key in sorted({k for p in before for k in p}):
                ran = key in terms[term]
                slot, seen = guess([p.get(key, {}) for p in before])
                count = again.setdefault(key[1], [0, 0])
                count[0] += ran
                count[1] += 1
                if ran:
                    n = tested.setdefault(key[1], {}).setdefault(seen, {}).setdefault(term, [0, 0])
                    n[0] += slot in terms[term][key]
                    n[1] += 1
    return tested, again


def total(by_term):
    return [sum(x) for x in zip(*by_term.values())]


def main():
    files = {f.stem[-4:]: f for f in [*sorted(PAST.glob("sections-*.json")), *sorted(NOW.glob("*.json"))]}
    docs = [json.loads(files[t].read_text()) for t in sorted(files)]
    seasons = collections.defaultdict(dict)
    for d in docs:
        seasons[d["termName"].split()[0]][d["termName"]] = pattern(d["sections"])
    tested, again = replay(seasons)

    courses, given = {}, collections.Counter()
    for season, terms in seasons.items():
        for course, kind in sorted({k for p in terms.values() for k in p}):
            past = [p.get((course, kind), {}) for p in terms.values()]
            slot, seen = guess(past)
            right, of = total(tested[kind][seen])
            met = {s: [sum(s in p for p in past), sum(p.get(s, 0) for p in past)] for s in {s for p in past for s in p}}
            pct = tens(right / of)
            given[kind, pct] += 1
            courses.setdefault(course, {}).setdefault(kind, {})[season] = {
                "guess": slot, "pct": pct, "terms": [n for n, p in zip(terms, past) if p],
                "ties": sum(rank(past, s) == rank(past, slot) for s in met) - 1,
                "met": dict(sorted(met.items(), key=lambda x: (-x[1][0], -x[1][1], x[0])))}
    OUT.write_text(json.dumps({
        "formatVersion": 1,
        "fetched": min(d["fetchedAt"] for d in docs)[:10],
        "credits": [{
            "what": "Days and start times of past classes, behind the guesses of when a course usually meets",
            "source": "University of Calgary Class Schedule (public class search)",
            "url": "https://csprd.my.ucalgary.ca/psp/csprd/EMPLOYEE/SA/c/COMMUNITY_ACCESS.CLASS_SEARCH.GBL?public=yes"}],
        "note": "Guesses, not facts. met: {a section's days and start times: [terms, sections]} of the terms listed. ties: the other times as "
                "likely as the guess, which is then the last of them by name. pct is how often guesses like it were "
                "right on later terms: right means one of the course's sections of that kind had exactly those days and start times, in a "
                "term the course ran in. ranAgain: how many courses with a past ran in the term guessed, of all with one.",
        "tested": tested,
        "ranAgain": again,
        "courses": dict(sorted(courses.items())),
    }, separators=(",", ":")) + "\n")

    for kind, rows in sorted(tested.items()):
        print(f"{kind}: ran again {again[kind][0]} of {again[kind][1]}")
        for seen, by_term in sorted(rows.items()):
            right, of = total(by_term)
            print(f"  {seen}: {100 * right / of:.0f}% of {of}  ", "  ".join(f"{t} {r}/{n}" for t, (r, n) in by_term.items()))
    print("odds given:", "  ".join(f"{k} {p}%: {n}" for (k, p), n in sorted(given.items())))


if __name__ == "__main__":
    main()
