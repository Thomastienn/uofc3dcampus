#!/usr/bin/env python3
"""Which building a course's classes probably meet in, guessed from where they met in past terms.

Usage: python3 scripts/build_class_buildings.py   (after scripts/fetch_past_rooms.py and scripts/fetch_sections.py)
  local/contacts/<dept>_<term>.html + data/sections/*.json -> data/class_buildings.json, and prints how often the rule was right

The university does not say where a class meets, so each row is a guess, by course and kind (its lectures, labs...), never by
section, and a building, never a room. A course gets one only when all of this holds:
- it has 2 or more past terms, with 80% of its meetings in one building (a term counts half as much every 3 years) and at
  least half of those in its latest term;
- the same rule, replayed on past terms, was right for that building and kind at least 80% of the time, over 8 or more classes,
  both 2 years on and 4 years on, and so was the rule for that kind as a whole. This drops lectures: they share theatres,
  and move from term to term.
Business is apart: Mathison Hall opened in January 2023 beside Scurfield Hall and took over half its classes, so only terms
from then on count, and a lecture's guess is the two buildings together, which held for every one the term after.
Why these numbers, and the test: docs/research/class-schedule.md.
"""
import collections, datetime, html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES, DATA, OUT = ROOT / "local" / "contacts", ROOT / "data", ROOT / "data" / "class_buildings.json"
MAIN = "Main UofC Campus"
SHARE, HALF_LIFE, MIN_TERMS, RIGHT, MIN_REPLAYED = 0.8, 3, 2, 0.8, 8
BUSINESS = {"ACCT", "BTMA", "ENTI", "FNCE", "MGIS", "MGST", "MKTG", "OBHR", "OPMA", "REAL", "RMIN", "SCMA", "SGMA"}
BUSINESS_FROM, BUSINESS_LECTURES = "w23", ["SH", "MTH"]
NOWHERE = {"TBA", "WEB", "OFF", "ONLINE", "NO", "REMOTE"}
# term guessed -> the latest term known to the rule. The gap that matters is 4 years: the newest rooms are from 2023.
NEAR = {"f18": "f16", "w19": "w17", "f19": "f17", "w20": "w18"}
FAR = {"f22": "f18", "w23": "w19", "f23": "f19"}

COURSE = re.compile(r'class="uofc-row-expander">([A-Z]{2,5}) ([\d.]+[A-Z]*) - ')
ROW = re.compile(r'<td style="width:5em;padding-left:3px">([A-Z]+) (\w+)</td><td style="width:11em">.*?</td><td style="width:6em">(.*?)</td>', re.S)


def order(term):
    """Terms in time order, two a year: w23 before f23."""
    return int(term[1:]) * 2 + (term[0] == "f")


def name(term):
    return f"{'Fall' if term[0] == 'f' else 'Winter'} 20{term[1:]}"


def parse(page):
    """(subject, number, kind, section, buildings) of each section on a course list that has a place."""
    parts = COURSE.split(page)
    for subject, number, body in zip(parts[1::3], parts[2::3], parts[3::3]):
        for kind, section, rooms in ROW.findall(body):
            words = [html.unescape(re.sub("<[^>]+>", "", r)).split() for r in re.split(r"<br ?/?>", rooms)]
            places = {w[0] for w in words if w} - NOWHERE
            if places:
                yield subject, number, kind, section, frozenset(places)


def history(rows, until=99):
    """{(subject, number, kind): {term: [buildings of each section]}}"""
    h = collections.defaultdict(lambda: collections.defaultdict(list))
    for (term, subject, number, kind, _), places in rows.items():
        if order(term) <= until and (subject not in BUSINESS or order(term) >= order(BUSINESS_FROM)):
            h[subject, number, kind][term].append(places)
    return h


def guess(terms):
    """The building a course keeps meeting in, or None."""
    if len(terms) < MIN_TERMS:
        return None
    score = collections.Counter()
    for term, sections in terms.items():
        for places in sections:
            for b in places:
                score[b] += 2 ** (order(term) / 2 / HALF_LIFE) / len(places)
    (b, most), latest = score.most_common(1)[0], terms[max(terms, key=order)]
    return b if most >= SHARE * sum(score.values()) and sum(b in p for p in latest) * 2 >= len(latest) else None


def group(kind):
    """Seminars are too few to test alone, and meet like tutorials."""
    return "TUT" if kind == "SEM" else kind


def replay(rows, terms):
    """{(kind, building): [right, guessed]} when each term is guessed from only what was known years before it."""
    n = collections.defaultdict(lambda: [0, 0])
    for term, known in terms.items():
        past = history(rows, order(known))
        for (t, subject, number, kind, _), places in rows.items():
            b = t == term and subject not in BUSINESS and guess(past.get((subject, number, kind), {}))
            if b:
                n[group(kind), b][0] += b in places
                n[group(kind), b][1] += 1
    return n


def trust(replayed):
    """The (kind, building) pairs the rule was right about often enough."""
    return {k for k, (right, n) in replayed.items() if n >= MIN_REPLAYED and right >= RIGHT * n}


def score(near, far):
    """{kind: [right, guessed]}, for the kinds right often enough: buildings picked on the near replay, counted on the far one,
    so no guess is marked on its own answers."""
    n = collections.defaultdict(lambda: [0, 0])
    for k in trust(near) & far.keys():
        n[k[0]][0] += far[k][0]
        n[k[0]][1] += far[k][1]
    return {kind: n[kind] for kind in trust(n)}


def main():
    rows = {}
    for f in sorted(PAGES.glob("*.html")):
        for *section, places in parse(f.read_text(errors="replace")):
            rows[(f.stem.split("_")[1], *section)] = places
    near, far = replay(rows, NEAR), replay(rows, FAR)
    tested = score(near, far)
    trusted = {k for k in trust(near) & trust(far) if k[0] in tested}

    past = history(rows)
    courses, count = {}, collections.Counter()
    for f in sorted((DATA / "sections").glob("*.json")):
        for s in json.loads(f.read_text())["sections"]:
            if s["location"] != MAIN:
                continue
            subject, number, kind = s["subject"], s["number"], s["component"]
            terms = past.get((subject, number, kind), {})
            if subject in BUSINESS and kind == "LEC":
                places = BUSINESS_LECTURES
            else:
                b = guess(terms)
                places = [b] if b and (group(kind), b) in trusted and (DATA / f"{b}.json").exists() else None
            count[f.stem, kind, bool(places)] += 1
            if places:
                # a business course with no past term of its own goes by the rest of the school
                row = {"in": places, "terms": len(terms)} | ({"last": name(max(terms, key=order))} if terms else {})
                courses.setdefault(f"{subject} {number}", {})[kind] = row
    captured = sorted(p.read_text(errors="replace")[5:13] for p in PAGES.glob("*.html"))
    iso = lambda d: f"{d[:4]}-{d[4:6]}-{d[6:]}"
    OUT.write_text(json.dumps({
        "formatVersion": 1,
        "fetched": datetime.date.fromtimestamp(max(p.stat().st_mtime for p in PAGES.glob("*.html"))).isoformat(),
        "credits": [{
            "what": "Where classes met from winter 2015 to fall 2023, behind the guesses of a class's building",
            "source": "University of Calgary department course lists, kept by the Internet Archive's Wayback Machine",
            "url": "https://web.archive.org/web/2023/https://contacts.ucalgary.ca/info/cpsc/courses/w23"}],
        "note": "Guesses, not facts: the university does not publish where a class meets.",
        "captured": [iso(captured[0]), iso(captured[-1])],
        "tested": {k: {"right": right, "of": n} for k, (right, n) in sorted(tested.items())},
        "courses": dict(sorted(courses.items())),
    }, separators=(",", ":")) + "\n")
    print("right 4 years on, for buildings picked 2 years on:",{k: f"{r}/{n} = {100 * r / n:.0f}%" for k, (r, n) in tested.items()})
    of = lambda t, k: "{}/{}".format(*t.get(k, (0, 0)))
    print("trusted (2 years on, 4 years on):", *(f"  {' '.join(k)}: {of(near, k)}, {of(far, k)}" for k in sorted(trusted)), sep="\n")
    for t, k in sorted({c[:2] for c in count}):
        if k in ("LEC", "LAB", "TUT", "SEM"):
            print(t, k, f"{count[t, k, True]} of {count[t, k, True] + count[t, k, False]} sections guessed")


if __name__ == "__main__":
    main()
