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
- Its odds start from how often guesses seen as lately as it were right: in the "both" latest terms of its season, in the
  "latest" but not the one before, or only in an "older" one ("first": only one term came before). They are then raised or
  lowered by how much more or less often its subject's guesses held than those rates say, as some subjects keep their times
  and some do not.
- prove() prints the test of this guess and its odds, beside two that also go by the course's other seasons and by how common
  a slot is: a rule and a trained model (predict.py). Neither was better, so neither is used.
"""
import collections, json
from pathlib import Path
from typing import NamedTuple

import numpy as np

import predict
from build_class_buildings import MAIN

ROOT = Path(__file__).resolve().parent.parent
PAST, NOW, OUT = ROOT / "local" / "peoplesoft", ROOT / "data" / "sections", ROOT / "data" / "course_patterns.json"
DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
# how many right guesses of a subject it takes to count its own record as much as the rate of all; chosen on the terms to Summer 2026
STEADY = 8


class Past(NamedTuple):
    """One guess of a term now known. slots: as in ranked; met: the slots that came true."""
    term: str
    course: str
    kind: str
    slots: dict
    slot: str
    seen: str
    met: dict

    @property
    def right(self):
        return self.slot in self.met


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


def ranked(terms, season):
    """{(course, kind): {slot: what it is picked by}} for the next `season` after `terms`, {term name: pattern} in time order.
    Picked by: whether each term of the season had it, newest first, then its sections in them; slots equal in both are a tie.
    The other two numbers are only for the guesses it is tested against: how many terms of other seasons had it, and how many
    sections of that kind had it, of all courses."""
    same = [p for name, p in terms.items() if name.split()[0] == season][::-1]
    other = [p for name, p in terms.items() if name.split()[0] != season]
    common = collections.Counter()
    for p in terms.values():
        for (_, kind), slots in p.items():
            for slot, n in slots.items():
                common[kind, slot] += n
    return {key: {s: (tuple(s in p.get(key, {}) for p in same), sum(p.get(key, {}).get(s, 0) for p in same),
                      sum(s in p.get(key, {}) for p in other), common[key[1], s])
                  for s in {s for p in same for s in p.get(key, {})}}
            for key in sorted({k for p in same for k in p})}


def guess(slots):
    """(slot, how lately it was seen) from one course's slots in ranked."""
    slot = max(slots, key=lambda s: (slots[s][:2], s))
    seen = slots[slot][0]
    return slot, "first" if len(seen) == 1 else "older" if not seen[0] else "both" if seen[1] else "latest"


def replay(terms):
    """([Past], ran again) of {term name: pattern} in time order; ran again: {kind: [courses that ran, courses with a past]}.
    A winter is guessed without the fall just before it, and a summer without the spring, as the next ones are now."""
    past, again, names = [], {}, list(terms)
    for i, term in enumerate(names):
        season = term.split()[0]
        out = names[:max(0, i - (season in ("Winter", "Summer")))]
        for (course, kind), slots in ranked({n: terms[n] for n in out}, season).items():
            met = terms[term].get((course, kind))
            count = again.setdefault(kind, [0, 0])
            count[0] += met is not None
            count[1] += 1
            if met:
                past.append(Past(term, course, kind, slots, *guess(slots), met))
    return past, again


def rates(past):
    """{(kind, how lately): how often right}"""
    n = collections.defaultdict(list)
    for p in past:
        n[p.kind, p.seen].append(p.right)
    return {k: sum(v) / len(v) for k, v in n.items()}


def odds(past):
    """chance(course, kind, how lately) that a guess is right, by the guesses in past."""
    rate, held, due = rates(past), collections.Counter(), collections.Counter()
    for p in past:
        held[p.course.split()[0]] += p.right
        due[p.course.split()[0]] += rate[p.kind, p.seen]

    def chance(course, kind, seen):
        subject = course.split()[0]
        return min(1, rate[kind, seen] * (held[subject] + STEADY) / (due[subject] + STEADY))
    return chance


def tested(past):
    """{kind: {how lately: {term: [right, guesses]}}}"""
    out = {}
    for p in past:
        n = out.setdefault(p.kind, {}).setdefault(p.seen, {}).setdefault(p.term, [0, 0])
        n[0] += p.right
        n[1] += 1
    return out


def model(past):
    """The trained model's pick from one course's slots, by all four numbers."""
    def numbers(slots):
        return {s: [sum(.5 ** i * had for i, had in enumerate(seen)), np.log1p(n), other, np.log1p(common)]
                for s, (seen, n, other, common) in slots.items()}
    chances = predict.fit([predict.Ask(p.term, p.course, numbers(p.slots), frozenset(p.met)) for p in past])
    return lambda slots: predict.first(chances(numbers(slots)))[0]


def prove(past, terms):
    """Print how often each way to guess was right on `terms`. The model learns from the terms before the one guessed. Odds
    come from the other terms, so that no guess helps set its own."""
    names = list(dict.fromkeys(p.term for p in past))
    asked = [p for t in terms for p in past if p.term == t]
    about = [p.course for p in asked]
    trained = {t: model([p for p in past if names.index(p.term) < names.index(t)]) for t in terms}
    picks = {"used": [p.slot for p in asked], "rule": [max(p.slots, key=lambda s: (p.slots[s], s)) for p in asked],
             "model": [trained[p.term](p.slots) for p in asked]}
    parts = {"right": str, "days alone": lambda s: {d for d in DAYS if d in s}, "start alone": lambda s: {x.split()[1] for x in s.split(", ")}}
    wrong = {(way, part): [part_of(s) not in [part_of(m) for m in p.met] for p, s in zip(asked, picks[way])]
             for way in picks for part, part_of in parts.items()}
    for kind in [*sorted({p.kind for p in asked}), "all"]:
        rows = [i for i, p in enumerate(asked) if kind in (p.kind, "all")]
        print(f"{kind}: {len(rows)} guesses of {', '.join(terms)}  ", "  ".join(
            f"{part}: " + ", ".join(f"{way} {100 - 100 * np.mean([wrong[way, part][i] for i in rows]):.1f}%" for way in picks) for part in parts))
    for way in ("rule", "model"):
        print(f"{way} over used: %+.1f points (%+.1f to %+.1f)" % tuple(
            100 * x for x in predict.better(wrong["used", "right"], wrong[way, "right"], about)))

    others = {t: [p for p in past if p.term != t] for t in terms}
    plain, own = {t: rates(o) for t, o in others.items()}, {t: odds(o) for t, o in others.items()}
    given = {"by how lately": [predict.tens(plain[p.term][p.kind, p.seen]) for p in asked],
             "and by subject": [predict.tens(own[p.term](p.course, p.kind, p.seen)) for p in asked]}
    off = {way: [(pct / 100 - p.right) ** 2 for pct, p in zip(shown, asked)] for way, shown in given.items()}
    for way, shown in given.items():
        print(f"odds {way}: Brier score {np.mean(off[way]):.4f}  ", "  ".join(
            f"{pct}%: {100 * np.mean([p.right for s, p in zip(shown, asked) if s == pct]):.0f}% of {shown.count(pct)}" for pct in sorted(set(shown))))
    print("gain by subject: %+.4f (%+.4f to %+.4f)" % predict.better(*off.values(), about))


def main():
    files = {f.stem[-4:]: f for f in [*sorted(PAST.glob("sections-*.json")), *sorted(NOW.glob("*.json"))]}
    docs = [json.loads(files[t].read_text()) for t in sorted(files)]
    terms = {d["termName"]: pattern(d["sections"]) for d in docs}
    past, again = replay(terms)
    chance = odds(past)

    courses, given = {}, collections.Counter()
    for season in dict.fromkeys(n.split()[0] for n in terms):
        ran = {n: p for n, p in terms.items() if n.split()[0] == season}
        for (course, kind), slots in ranked(terms, season).items():
            slot, seen = guess(slots)
            pct = predict.tens(chance(course, kind, seen))
            given[kind, pct] += 1
            met = {s: [sum(had), n] for s, (had, n, *_) in slots.items()}
            courses.setdefault(course, {}).setdefault(kind, {})[season] = {
                "guess": slot, "pct": pct, "terms": [n for n, p in ran.items() if (course, kind) in p],
                "ties": sum(r[:2] == slots[slot][:2] for r in slots.values()) - 1,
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
                "right on later terms (tested), raised or lowered by how its subject's guesses held: right means one of the course's sections "
                "of that kind had exactly those days and start times, in a "
                "term the course ran in. ranAgain: how many courses with a past ran in the term guessed, of all with one.",
        "tested": tested(past),
        "ranAgain": again,
        "courses": dict(sorted(courses.items())),
    }, separators=(",", ":")) + "\n")

    for kind, rows in sorted(tested(past).items()):
        print(f"{kind}: ran again {again[kind][0]} of {again[kind][1]}")
        for seen, by_term in sorted(rows.items()):
            right, of = (sum(x) for x in zip(*by_term.values()))
            print(f"  {seen}: {100 * right / of:.0f}% of {of}  ", "  ".join(f"{t} {r}/{n}" for t, (r, n) in by_term.items()))
    # the terms with two of their season before them, as every term guessed now has two or more
    prove(past, list(dict.fromkeys(p.term for p in past if p.seen != "first")))
    print("odds given:", "  ".join(f"{k} {p}%: {n}" for (k, p), n in sorted(given.items())))


if __name__ == "__main__":
    main()
