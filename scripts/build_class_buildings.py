#!/usr/bin/env python3
"""Which buildings a course's classes may meet in, and how likely each is, guessed from where they met in past terms.

Usage: python3 scripts/build_class_buildings.py   (after scripts/fetch_past_rooms.py and scripts/fetch_sections.py)
  local/contacts/<dept>_<term>.html + data/sections/*.json -> data/class_buildings.json, and prints how well the odds held

The university does not say where a class meets, so each row is a guess, by course and kind (its lectures, labs...), never by
section, and a building, never a room. Every class with any past to go by gets one, weak or strong, with its odds:
- a building's share is how much of the past was there (a term counts half as much every 3 years): the course's own past, or
  with none its subject's for that kind of class, or its subject's for any kind;
- raw odds are how often a building with such a share was right when past terms were guessed 2 years ahead, weighed with that
  building's own record: labs stay put, shared lecture theatres do not;
- the odds written are how often raw odds like these were right 4 years ahead, as most of the newest rooms are from 2023.
A course the calendar says was "formerly Geology 305" takes that code's past as its own.
Business is apart: Mathison Hall opened in January 2023 beside Scurfield Hall and took over half its classes, so only terms
from then on count, and a lecture's guess is the two buildings together, as nearly every one met in either since.
Why, and the test: docs/research/class-schedule.md.
"""
import collections, datetime, html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES, DATA, OUT = ROOT / "local" / "contacts", ROOT / "data", ROOT / "data" / "class_buildings.json"
MAIN = "Main UofC Campus"
HALF_LIFE, CAUTION, BAND = 3, 10, 100
BUSINESS = {"ACCT", "BTMA", "ENTI", "FNCE", "MGIS", "MGST", "MKTG", "OBHR", "OPMA", "REAL", "RMIN", "SCMA", "SGMA"}
BUSINESS_FROM, BUSINESS_IN = "w23", ["SH", "MTH"]
NOWHERE = {"TBA", "WEB", "OFF", "ONLINE", "NO", "REMOTE"}
# term guessed -> the latest term known to the rule
NEAR = {"f18": "f16", "w19": "w17", "f19": "f17", "w20": "w18"}
FAR = {"f22": "f18", "w23": "w19", "f23": "f19", "w24": "w20"}

COURSE = re.compile(r'class="uofc-row-expander">([A-Z]{2,5}) ([\d.]+[A-Z]*) - ')
HEADING = re.compile(r'<a name="([A-Z]{2,5})"></a><h1 class="unitis-courses-heading">([^<]+)</h1>')
FORMERLY = re.compile(r"[Ff]ormerly ([A-Za-z ,&'-]+?) (\d{3}[A-Z]?(?:\.\d+)?)")
# a section with notes or an outline wraps its name in a link that opens them
ROW = re.compile(r'<td style="width:5em;padding-left:3px">(?:<a [^>]*></a><a [^>]*>)?([A-Z]+) (\w+)(?:</a>)?</td><td style="width:11em">.*?</td><td style="width:6em">(.*?)</td>', re.S)


def order(term):
    """Terms in time order, two a year: w23 before f23."""
    return int(term[1:]) * 2 + (term[0] == "f")


def name(term):
    return f"{'Fall' if term[0] == 'f' else 'Winter'} 20{term[1:]}"


def group(kind):
    """Seminars are too few to test alone, and meet like tutorials."""
    return "TUT" if kind == "SEM" else kind


def parse(page):
    """(subject, number, kind, section, buildings) of each section on a course list that has a place."""
    parts = COURSE.split(page)
    for subject, number, body in zip(parts[1::3], parts[2::3], parts[3::3]):
        for kind, section, rooms in ROW.findall(body):
            words = [html.unescape(re.sub("<[^>]+>", "", r)).split() for r in re.split(r"<br ?/?>", rooms)]
            # "RDC TBA": a room yet to be named is a placeholder, nearly always with no time either
            places = {w[0] for w in words if w and w[1:2] != ["TBA"]} - NOWHERE
            if places:
                yield subject, number, kind, section, frozenset(places)


def renamed(courses, names):
    """{(old subject, old number): (subject, number) now} from the calendar's "formerly Geology 305"; names: {a subject's name: its code}.
    A code split into several courses is left out: they need not meet where it did."""
    out = collections.defaultdict(set)
    for c in courses:
        for subject, number in FORMERLY.findall(c.get("description") or ""):
            if subject.lower() in names:
                out[names[subject.lower()], number].add((c["subject"], c["number"]))
    return {old: now.pop() for old, now in out.items() if len(now) == 1}


def carry(rows, new):
    """The rows, and each renamed course's old ones again under its code of today, in the terms that code has none of its own."""
    has = {(term, subject, number) for term, subject, number, _, _ in rows}
    return rows | {(term, *new[subject, number], kind, section): places for (term, subject, number, kind, section), places in rows.items()
                   if (subject, number) in new and (term, *new[subject, number]) not in has}


def history(rows, until=99):
    """{key: {term: [buildings of each section]}}, the keys a course's kind, its subject's kind and its subject."""
    h = collections.defaultdict(lambda: collections.defaultdict(list))
    for (term, subject, number, kind, _), places in rows.items():
        if order(term) <= until and (subject not in BUSINESS or order(term) >= order(BUSINESS_FROM)):
            for key in ((subject, number, kind), (subject, group(kind)), (subject,)):
                h[key][term].append(places)
    return h


def shares(terms):
    """{building: its share of the past}, newer terms counting more."""
    n = collections.Counter()
    for term, sections in terms.items():
        for places in sections:
            for b in places:
                n[b] += 2 ** (order(term) / 2 / HALF_LIFE) / len(places)
    return {b: x / sum(n.values()) for b, x in n.items()}


def past_of(h, subject, number, kind):
    """(whose past it goes by, that past): the course's own, else the nearest there is."""
    for by, key in (("course", (subject, number, kind)), ("kind", (subject, group(kind))), ("subject", (subject,))):
        if key in h:
            return by, h[key]
    return None, {}


def replay(rows, terms):
    """[(term, kind, by, building, share, was it there)] when each term is guessed from only what was known years before it."""
    out = []
    for term, known in terms.items():
        h, seen = history(rows, order(known)), {}
        for (t, *course, _), places in rows.items():
            if t == term and course[0] not in BUSINESS:
                if tuple(course) not in seen:
                    by, past = past_of(h, *course)
                    seen[tuple(course)] = by, shares(past)
                by, share = seen[tuple(course)]
                out += [(term, group(course[2]), by, b, x, b in places) for b, x in share.items()]
    return out


def fit(replayed):
    """raw(kind, by, building, share): how often such a guess was right, drawn to the building's own record the more there is of it."""
    n = collections.defaultdict(lambda: [0, 0])
    step = lambda share: min(int(share * 5), 4)
    for _, kind, by, b, share, right in replayed:
        for key in ((kind, by, step(share)), (kind, by, step(share), b)):
            n[key][0] += right
            n[key][1] += 1

    def raw(kind, by, b, share):
        (right, of), (here, times) = (n.get(k, (0, 0)) for k in ((kind, by, step(share)), (kind, by, step(share), b)))
        return (here + CAUTION * (right + 1) / (of + 10)) / (times + CAUTION)
    return raw


def bands(scored):
    """[(lowest raw odds, how often right)]: guesses in order of raw odds, pooled until each band is BAND or more and beats the one below."""
    out = []
    for raw, right in sorted(scored):
        if out and out[-1][0] == raw:
            out[-1][1] += right
            out[-1][2] += 1
        else:
            out.append([raw, int(right), 1])
        # a band is judged once the next one starts, so equal raw odds stay together
        while len(out) > 2 and (out[-3][2] < BAND or out[-3][1] * out[-2][2] >= out[-2][1] * out[-3][2]):
            _, r, of = out.pop(-2)
            out[-2][1] += r
            out[-2][2] += of
    while len(out) > 1 and (out[-1][2] < BAND or out[-2][2] < BAND or out[-2][1] * out[-1][2] >= out[-1][1] * out[-2][2]):
        _, r, of = out.pop()
        out[-1][1] += r
        out[-1][2] += of
    return [(raw, right / of) for raw, right, of in out]


def odds(table, raw):
    return next((rate for low, rate in reversed(table) if raw >= low), table[0][1])


def tens(rate):
    """Shown in tens, as the test is no finer, and never as certain."""
    return min(90, round(rate * 10) * 10)


def hold(scored):
    """{kind: {odds given: [right, guesses]}} from [(term, kind, raw odds, right)]: each term's odds set by the other terms alone."""
    n = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))
    for out, k in sorted({x[:2] for x in scored}):
        others = bands([(raw, right) for term, kind, raw, right in scored if kind == k and term != out])
        for term, kind, raw, right in scored:
            if others and (term, kind) == (out, k):
                n[k][tens(odds(others, raw))][0] += right
                n[k][tens(odds(others, raw))][1] += 1
    return {k: dict(sorted(v.items())) for k, v in sorted(n.items())}


def main():
    rows, catalog = {}, json.loads((DATA / "courses.json").read_text())["courses"]
    names = {c["subjectName"].lower(): c["subject"] for c in catalog if c.get("subjectName")}
    for f in sorted(PAGES.glob("*.html")):
        page = f.read_text(errors="replace")
        names |= {html.unescape(n).lower(): code for code, n in HEADING.findall(page)}
        for *section, places in parse(page):
            rows[(f.stem.split("_")[1], *section)] = places
    rows = carry(rows, renamed(catalog, names))
    raw = fit(replay(rows, NEAR))
    far = [(term, kind, raw(kind, by, b, share), right) for term, kind, by, b, share, right in replay(rows, FAR)]
    kinds = sorted({k for _, k, _, _ in far})
    table = {k: bands([(r, right) for _, kind, r, right in far if kind == k]) for k in kinds}

    tested = hold(far)
    school = {t: [sum(bool(p & set(BUSINESS_IN)) for p in ps), len(ps)] for t in ("w23", "f23", "w24")
              for ps in [[p for (term, subject, _, kind, _), p in rows.items() if term == t and subject in BUSINESS and kind == "LEC"]]}

    past = history(rows)
    courses, count = {}, collections.Counter()
    for f in sorted((DATA / "sections").glob("*.json")):
        for s in json.loads(f.read_text())["sections"]:
            if s["location"] != MAIN:
                continue
            subject, number, kind = s["subject"], s["number"], s["component"]
            by, terms = past_of(past, subject, number, kind)
            if subject in BUSINESS and kind == "LEC":
                by, at = "school", [{"in": BUSINESS_IN, "pct": tens(school["w24"][0] / school["w24"][1])}]
            else:
                rate = {b: odds(table[group(kind)], raw(group(kind), by, b, x)) for b, x in shares(terms).items()} if group(kind) in table else {}
                best = sorted(rate, key=lambda b: (-rate[b], -shares(terms)[b], b))[:3]
                at = [{"in": [b], "pct": tens(rate[b])} for i, b in enumerate(best) if i == 0 or tens(rate[b])]
            count[f.stem, kind, at[0]["pct"] if at else None] += 1
            if at:
                row = {"at": at, "by": by} | ({"terms": len(terms), "last": name(max(terms, key=order))} if by == "course" else {})
                courses.setdefault(f"{subject} {number}", {})[kind] = row
    captured = sorted(p.read_text(errors="replace")[5:13] for p in PAGES.glob("*.html"))
    iso = lambda d: f"{d[:4]}-{d[4:6]}-{d[6:]}"
    OUT.write_text(json.dumps({
        "formatVersion": 2,
        "fetched": datetime.date.fromtimestamp(max(p.stat().st_mtime for p in PAGES.glob("*.html"))).isoformat(),
        "credits": [{
            "what": "Where classes met from winter 2015 to winter 2024, behind the guesses of a class's building",
            "source": "University of Calgary department course lists, kept by the Internet Archive's Wayback Machine",
            "url": "https://web.archive.org/web/2023/https://contacts.ucalgary.ca/info/cpsc/courses/w23"}],
        "note": "Guesses, not facts: the university does not publish where a class meets. pct is how often guesses like it were right on past terms.",
        "captured": [iso(captured[0]), iso(captured[-1])],
        "tested": tested,
        "courses": dict(sorted(courses.items())),
    }, separators=(",", ":")) + "\n")
    print("odds given -> how often right, 4 years ahead, each term by the others:")
    for k, by_odds in tested.items():
        print(" ", k, "  ".join(f"{p}%: {100 * r / n:.0f}% of {n}" for p, (r, n) in by_odds.items()))
    print("business lectures in either building:", school)
    for t, k in sorted({c[:2] for c in count}):
        if k in ("LEC", "LAB", "TUT", "SEM"):
            print(t, k, "  ".join(f"{p}%: {n}" for p, n in sorted(((p, n) for (a, b, p), n in count.items() if (a, b) == (t, k)), key=lambda x: x[0] if x[0] is not None else -1)))


if __name__ == "__main__":
    main()
