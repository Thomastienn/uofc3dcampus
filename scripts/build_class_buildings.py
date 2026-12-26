#!/usr/bin/env python3
"""Which buildings a course's classes may meet in, and how likely each is, guessed from where they met in past terms.

Usage: python3 scripts/build_class_buildings.py   (after scripts/fetch_past_rooms.py and scripts/fetch_sections.py)
  local/contacts/{<dept>_<term>.html, search_<term>.tsv} + data/sections/*.json -> data/class_buildings.json, and prints how well
  the odds held

The university does not say where a class meets, so each row is a guess, by course and kind (its lectures, labs...), never by
section, and a building, never a room. Every class with any past to go by gets one, weak or strong, with its odds:
- the hand rule: a building's share is how much of the past was there (a term counts half as much every 3 years): the course's
  own past, or with none its subject's for that kind of class, or its subject's for any kind. Its raw odds are how often a
  building with such a share was right when past terms were guessed 2 years ahead, weighed with that building's own record;
- the trained model: chances for every building the subject used, from where the course met last, and where it, its level, its
  subject and the campus's classes of the kind met (numbers());
- the score is the mean of the two, which on past terms named the right building more often than either alone;
- the odds written are how often scores like these were right 4 years ahead, as most of the newest rooms are from 2023. A subject
  with no past from winter 2022 on ("old", its latest term) has odds of its own, from guesses made 5 to 6 years ahead (EARLY).
So a class can be guessed to be in a building its subject used and it did not. compare() prints how each way did, on every run.
A course the calendar says was "formerly Geology 305" takes that code's past as its own.
Business is apart: Mathison Hall opened in January 2023 beside Scurfield Hall and took over half its classes, so only terms
from then on count, and a lecture's guess is the two buildings together, as nearly every one met in either since.
Why, and the test: docs/research/class-schedule.md.
"""
import collections, datetime, functools, html, json, math, re
from pathlib import Path

from predict import Ask, bands, better, fit as train, hold, misses, odds, tens

ROOT = Path(__file__).resolve().parent.parent
PAGES, DATA, OUT = ROOT / "local" / "contacts", ROOT / "data", ROOT / "data" / "class_buildings.json"
MAIN = "Main UofC Campus"
HALF_LIFE, CAUTION = 3, 10
# by_nearest: how many classes the wider group's past is worth beside the own past of the subject, of its level and of the course
LAB_HALF_LIFE, WORTH = 1, (5, 3, 4)
NEWEST = "w23"  # the last term with every department's list
BUSINESS = {"ACCT", "BTMA", "ENTI", "FNCE", "MGIS", "MGST", "MKTG", "OBHR", "OPMA", "REAL", "RMIN", "SCMA", "SGMA"}
BUSINESS_FROM, BUSINESS_IN = "w23", ["SH", "MTH"]
NOW = {"NURS": "NRSG"}  # a subject's code today, where its courses were numbered anew
NOWHERE = {"TBA", "WEB", "OFF", "ONLINE", "NO", "REMOTE", "UCQ"}  # UCQ: the campus in Qatar
# term guessed -> the latest term known to the rule; EARLY gives the odds of a subject with no past from RECENT on
FAR = {"f22": "f18", "w23": "w19", "f23": "f19", "w24": "w20"}
EARLY, RECENT = dict.fromkeys(FAR, "f17"), "w22"
AWAY = {"f20", "w21"}  # hardly any class met on campus
FEW = 5  # a guess by this many classes of other courses, or fewer, says how many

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
    """{key: {term: [buildings of each section]}}, the keys a course's kind, a course, its subject's kind at
    its level (300s, 400s...), its subject's kind, its subject and the campus's kind."""
    h = collections.defaultdict(lambda: collections.defaultdict(list))
    for (term, subject, number, kind, _), places in rows.items():
        if order(term) <= until and (subject not in BUSINESS or order(term) >= order(BUSINESS_FROM)):
            for key in ((subject, number, kind), (subject, number), (subject, group(kind), number[0]), (subject, group(kind)), (subject,), ("", group(kind))):
                h[key][term].append(places)
    return h


def weight(term, half_life):
    return 2 ** (order(term) / 2 / half_life)


def count(terms, half_life):
    """{building: classes there}, newer terms counting more."""
    n = collections.Counter()
    for term, sections in terms.items():
        for places in sections:
            for b in places:
                n[b] += weight(term, half_life) / len(places)
    return n


def share(n):
    return {b: x / sum(n.values()) for b, x in n.items()}


def shares(terms):
    """{building: its share of the past}, newer terms counting more."""
    return share(count(terms, HALF_LIFE))


def past_of(h, subject, number, kind):
    """(whose past it goes by, that past): the course's own, else the nearest there is."""
    for by, key in (("course", (subject, number, kind)), ("kind", (subject, group(kind))), ("subject", (subject,))):
        if key in h:
            return by, h[key]
    return None, {}


def by_share(h, known):
    """The hand rule, before its odds: guess(subject, number, kind) -> {building: share}."""
    return lambda *course: shares(past_of(h, *course)[1])


def by_nearest(h, known):
    """A number for the model: guess(subject, number, kind) -> {building its subject used: chance}. known: the newest term it goes by."""
    n = {key: count(terms, LAB_HALF_LIFE) for key, terms in h.items()}

    def guess(subject, number, kind):
        k = group(kind)
        campus = share(n.get(("", k), {}))
        out = {b: campus.get(b, 0) for b in n.get((subject,), {})}
        for key, classes in zip(((subject, k), (subject, k, number[0]), (subject, number, kind)), WORTH):
            own, worth = n.get(key, collections.Counter()), classes * weight(known, LAB_HALF_LIFE)
            out = {b: (own[b] + worth * x) / (sum(own.values()) + worth) for b, x in out.items()}
        # no class of the kind was ever in a building its subject used: the subject's own past is all there is
        return share(out if any(out.values()) else n.get((subject,), {}))
    return guess


def replay(rows, terms, rule=by_share):
    """[(term, kind, by, building, share, was it there)] when each term is guessed from only what was known years before it."""
    out = []
    for term, known in terms.items():
        h, seen = history(rows, order(known)), {}
        guess = rule(h, known)
        for (t, *course, _), places in rows.items():
            if t == term and course[0] not in BUSINESS:
                if tuple(course) not in seen:
                    seen[tuple(course)] = past_of(h, *course)[0], guess(*course)
                by, chance = seen[tuple(course)]
                out += [(term, group(course[2]), by, b, x, b in places) for b, x in chance.items()]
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


def numbers(h, known):
    """What the trained model weighs of each building the subject used: the lab rule's chance, and the share of the course's last
    term, of the course, of the subject and of the campus there. No size, time or name."""
    rule, log, of = by_nearest(h, known), lambda x: math.log(x + 0.01), {key: shares(terms) for key, terms in h.items()}

    def guess(subject, number, kind):
        subjects, past = of.get((subject,), {}), h.get((subject, number, kind))
        last = shares(dict([max(past.items(), key=lambda x: order(x[0]))])) if past else of.get((subject, group(kind)), subjects)
        looked = last, of.get((subject, number), subjects), subjects, of.get(("", group(kind)), {})
        return {b: (math.log(x + 0.003), *(log(s.get(b, 0)) for s in looked)) for b, x in rule(subject, number, kind).items()}
    return guess


def questions(rows, h, term, known, kind, rule):
    """[Ask] of each class of the kind in the term, its candidates and their numbers by the rule from h, the past up to the term known."""
    guess, seen, out = rule(h, known), {}, []
    for (t, *course, _), places in rows.items():
        if t == term and group(course[2]) == kind and course[0] not in BUSINESS:
            if tuple(course) not in seen:
                seen[tuple(course)] = guess(*course)
            out.append(Ask(term, " ".join(course[:2]), seen[tuple(course)], places))
    return out


def by_record(rows):
    """The hand rule with its raw odds, learnt from every term up to the one known that was guessed 2 years ahead."""
    at = {order(t): t for t in {t for t, *_ in rows} - AWAY}
    record = functools.cache(lambda known: fit(replay(rows, {t: at[n - 4] for n, t in at.items() if n <= order(known) and n - 4 in at})))

    def rule(h, known):
        def guess(*course):
            by, past = past_of(h, *course)
            return {b: record(known)(group(course[2]), by, b, x) for b, x in shares(past).items()}
        return guess
    return rule


def by_model(rows):
    """The trained model: it learns from terms 2 to 4 years after what they are guessed from, none later than the term known."""
    terms = {t for t, *_ in rows} - AWAY
    past = functools.cache(lambda term: history(rows, order(term)))
    asks = functools.cache(lambda term, known, kind: questions(rows, past(known), term, known, kind, numbers))

    @functools.cache
    def model(known, kind):
        pairs = sorted((t, k) for t in terms for k in terms if order(t) <= order(known) and order(t) - order(k) in (4, 6, 8))
        return train([a for t, k in pairs for a in asks(t, k, kind)], pull=10)

    def rule(h, known):
        look = numbers(h, known)
        return lambda *course: model(known, group(course[2]))(look(*course))
    return rule


def by_both(record, model):
    """The way in use: the mean of the two."""
    def rule(h, known):
        a, b = record(h, known), model(h, known)

        def guess(*course):
            odds_of = a(*course)
            return {place: (x + odds_of.get(place, 0)) / 2 for place, x in b(*course).items()}
        return guess
    return rule


def compare(rows, ways, kinds):
    """Prints how often each way of guessing was right on the FAR terms, and what the last of them gains on the others."""
    past = {known: history(rows, order(known)) for known in FAR.values()}
    print("4 years ahead, the likeliest building right and one of three; gain in the mean of the two (95% of redraws by course):")
    for kind in kinds:
        asked = {way: [a for t, k in FAR.items() for a in questions(rows, past[k], t, k, kind, rule)] for way, rule in ways.items()}
        wrong = {way: [misses(asks, dict, n) for n in (1, 3)] for way, asks in asked.items()}
        mean = {way: [(a + b) / 2 for a, b in zip(*w)] for way, w in wrong.items()}
        *others, last = ways
        about = [a.about for a in asked[last]]
        print(f"  {kind}, {len(about)} classes of {len(set(about))} courses:", "  ".join(f"{way} {100 - 100 * sum(a) / len(a):.1f}% {100 - 100 * sum(b) / len(b):.1f}%" for way, (a, b) in wrong.items()))
        for old in others:
            print(f"    {last} over {old}:", "{:+.1f} ({:+.1f} to {:+.1f})".format(*(100 * x for x in better(mean[old], mean[last], about))))


def past_rows():
    """{(term, subject, number, kind, section): its buildings} of every kept list, and of the class search for a subject whose list of the
    term is missing; renamed courses under today's code too."""
    rows, searched, catalog = {}, collections.defaultdict(set), json.loads((DATA / "courses.json").read_text())["courses"]
    names = {c["subjectName"].lower(): c["subject"] for c in catalog if c.get("subjectName")}
    for f in sorted(PAGES.glob("*.html")):
        page = f.read_text(errors="replace")
        names |= {html.unescape(n).lower(): code for code, n in HEADING.findall(page)}
        for *section, places in parse(page):
            rows[(f.stem.split("_")[1], *section)] = places
    listed = {(term, subject) for term, subject, *_ in rows}
    for f in sorted(PAGES.glob("search_*.tsv")):
        for line in f.read_text().splitlines():
            (*section, room), term = line.split("\t"), f.stem.split("_")[1]
            if (term, section[0]) not in listed and not room.startswith("TBA"):
                searched[(term, *section)].add(room.split()[0])
    rows = carry(rows | {k: frozenset(places) for k, places in searched.items()}, renamed(catalog, names))
    # not under its old number, which can be another course now
    return rows | {(term, NOW[subject], number + "-", *rest): places for (term, subject, number, *rest), places in rows.items() if subject in NOW}


def main():
    rows = past_rows()
    record, model = by_record(rows), by_model(rows)
    both = by_both(record, model)
    far, early = ([(term, kind, x, right) for term, kind, _, _, x, right in replay(rows, terms, both)] for terms in (FAR, EARLY))
    table, older = ({k: bands([(x, right) for _, kind, x, right in f if kind == k]) for k in sorted({k for _, k, _, _ in f})} for f in (far, early))
    newest = {subject: term for term, subject, *_ in sorted(rows, key=lambda row: order(row[0]))}

    tested = hold(far)
    school = {t: [sum(bool(p & set(BUSINESS_IN)) for p in ps), len(ps)] for t in ("w23", "f23", "w24")
              for ps in [[p for (term, subject, _, kind, _), p in rows.items() if term == t and subject in BUSINESS and kind == "LEC"]]}

    past = history(rows)
    likely = both(past, NEWEST)
    courses, given = {}, collections.Counter()
    for f in sorted((DATA / "sections").glob("*.json")):
        for s in json.loads(f.read_text())["sections"]:
            if s["location"] != MAIN:
                continue
            subject, number, kind = s["subject"], s["number"], s["component"]
            by, terms = past_of(past, subject, number, kind)
            old, n = order(newest.get(subject, RECENT)) < order(RECENT), sum(map(len, terms.values()))
            if subject in BUSINESS and kind == "LEC":
                by, at = "school", [{"in": BUSINESS_IN, "pct": tens(school["w24"][0] / school["w24"][1])}]
            else:
                chance = likely(subject, number, kind) if group(kind) in table else {}
                rate = {b: odds((older if old else table)[group(kind)], x) for b, x in chance.items()}
                best = sorted(rate, key=lambda b: (-rate[b], -chance[b], b))[:3]
                at = [{"in": [b], "pct": tens(rate[b])} for i, b in enumerate(best) if i == 0 or tens(rate[b])]
            given[f.stem, kind, at[0]["pct"] if at else None] += 1
            if at:
                row = {"at": at, "by": by} | ({"terms": len(terms), "last": name(max(terms, key=order))} if by == "course" else {"few": n} if by in ("kind", "subject") and n <= FEW else {}) | ({"old": name(newest[subject])} if old else {})
                courses.setdefault(f"{subject} {number}", {})[kind] = row
    captured = sorted(p.read_text(errors="replace")[5:13] for p in PAGES.glob("*.html"))
    iso = lambda d: f"{d[:4]}-{d[4:6]}-{d[6:]}"
    OUT.write_text(json.dumps({
        "formatVersion": 2,
        "fetched": datetime.date.fromtimestamp(max(p.stat().st_mtime for p in PAGES.glob("*.html"))).isoformat(),
        "credits": [{
            "what": "Where classes met from winter 2015 to winter 2024, behind the guesses of a class's building",
            "source": "University of Calgary department course lists, kept by the Internet Archive's Wayback Machine, and a copy of its class search from 2017",
            "url": "https://web.archive.org/web/2023/https://contacts.ucalgary.ca/info/cpsc/courses/w23"}, {
            "what": "Where classes met in winter 2016 and fall 2017, for subjects with no list of those terms",
            "source": "University of Calgary class search, as a student copied it in 2017",
            "url": "https://github.com/ttoocs/uofc-scraper"}],
        "note": "Guesses, not facts: the university does not publish where a class meets. pct is how often guesses like it were right on past terms.",
        "captured": [iso(captured[0]), iso(captured[-1])],
        "tested": tested,
        "courses": dict(sorted(courses.items())),
    }, separators=(",", ":")) + "\n")
    print("odds given -> how often right, 4 years ahead, each term by the others:")
    for way, by_kind in (("", tested), ("from fall 2017 ", hold(early))):
        for k, by_odds in by_kind.items():
            print(" ", way + k, "  ".join(f"{p}%: {100 * r / n:.0f}% of {n}" for p, (r, n) in by_odds.items()))
    compare(rows, {"hand rule": record, "model": model, "both": both}, table)
    print("business lectures in either building:", school)
    for t, k in sorted({c[:2] for c in given}):
        if k in ("LEC", "LAB", "TUT", "SEM"):
            print(t, k, "  ".join(f"{p}%: {n}" for p, n in sorted(((p, n) for (a, b, p), n in given.items() if (a, b) == (t, k)), key=lambda x: x[0] if x[0] is not None else -1)))


if __name__ == "__main__":
    main()
