"""How full each lot is likely to be at midday on each kind of day, from every aerial photo the cars were counted on.

A kind of day, not a date or a season: "term" (a weekday of fall or winter classes), "summer" (a weekday of spring or summer
term), "off" (a weekend or holiday). The City flies only May to November, so no photo is of winter, but a winter class day is
a class day. "exams" (a fall or winter weekday outside classes: block week, exams) has no photo: it is a guess, halfway
between a class day and a summer weekday.

The share of a lot's stalls with a car on each photo of a kind, averaged with recent photos counting more (HALF_LIFE): lots
were rebuilt, summers since COVID-19 have half the cars of those before, and the older photos are blurrier.
Photos of the campus closed by COVID-19 are left out.

Tested on past photos (past()): each photo's shares guessed from older photos only. The newest photo of each kind was kept for one
last test, 2026-12-23, after all else was settled on the older ones. No candidate beat the average above there, so it stays:
- the campus-wide share of the newest photos times the lot's long-term standing against campus (level()): better on the photos up to
  2023, worse on the newest three.
- a ridge regression that corrects level() by its own guess and the lot's last three photos, or also by permit kind, size, distance
  and age of the photos: no better than level() on either.
A range (ranges()) says how far off to expect a guess to be. It is given only for a kind of day whose newest photo it held on, which
class days are not: in September 2026 the lots were far fuller than on any earlier class-day photo, the last of them from 2014.

Usage: python3 scripts/parking_expect.py prints the test (offline). fetch_parking.py calls expect(), ranges(), miss() and terms().
"""

import json
from collections import defaultdict
from pathlib import Path

import numpy as np

import predict

# Years for a photo's weight to halve
HALF_LIFE = 8
KIND = {"term": "term", "summer": "summer", "weekend": "off", "holiday": "off"}
TERMS = Path(__file__).resolve().parent.parent / "data/ref/hunt/calendar/coursedog_terms.json"
TERM_SINCE = "2025-01-01"
# The greyscale photo, on which cars are easily missed: a guess from it alone says nothing of guesses made today
GREY = "1995"
# A range is what came true for 80% of the NEAR past guesses closest to the guess, and must have held for HELD of the lots
NEAR, INSIDE, HELD = 80, (0.1, 0.9), 0.75


def shares(photos, when, stalls, now):
    """{kind: share} of expect() for the kinds with a photo, exams aside."""
    term = sorted(y for y in photos if when[y] == "term")
    gone = [y for y in term[:-1] if photos[y] == 0]
    sums = {}
    for y, cars in photos.items():
        k = KIND.get(when[y])
        if k and not (gone and y <= gone[-1]):
            w = 0.5 ** ((int(now) - int(y)) / HALF_LIFE)
            s = sums.setdefault(k, [0, 0])
            s[0] += w * min(1, cars / stalls)
            s[1] += w
    return {k: round(s[0] / s[1], 2) for k, s in sums.items()}


def expect(photos, when, stalls, now):
    """{kind: share} for a lot with `stalls` stalls and {year: cars} photos; when: {year: kind of day as in fetch_parking.WHEN};
    now: the newest year. None without stalls or a class-day photo.
    A lot with no car on a class-day photo before the newest was likely not built yet (or not outlined): that photo and older ones are left out."""
    if not stalls:
        return None
    out = shares(photos, when, stalls, now)
    if "term" not in out:
        return None
    if "summer" in out:
        out["exams"] = round((out["term"] + out["summer"]) / 2, 2)
    return out


def past(lots, when):
    """[(year, kind, lot, guess, share seen)]: every photo's shares, guessed from the photos before it. lots: {name: (stalls, {year: cars})}."""
    out = []
    for name, (stalls, photos) in lots.items():
        for y, cars in photos.items():
            k, older = KIND.get(when[y]), {o: c for o, c in photos.items() if o < y}
            if k and any(KIND.get(when[o]) == k and o != GREY for o in older):
                guess = shares(older, when, stalls, y).get(k)
                if guess is not None:
                    out.append((y, k, name, guess, min(1, cars / stalls)))
    return sorted(out)


def newest(asked):
    """{kind: its questions on the kind's newest photo}"""
    last = {k: y for y, k, *_ in asked}
    return {k: [q for q in asked if q[:2] == (y, k)] for k, y in sorted(last.items())}


def miss(asked):
    """{kind: how far off the guesses were on average, on the kind's newest photo}"""
    return {k: round(float(np.mean([abs(guess - seen) for *_, guess, seen in qs])), 2) for k, qs in newest(asked).items()}


def spread(asked, guess):
    """[low, high]: where 80% of the lots with past guesses like this one were."""
    near = sorted(asked, key=lambda q: abs(q[3] - guess))[:NEAR]  # by year among equals: past() is sorted
    return [round(float(v), 2) for v in np.quantile([q[4] for q in near], INSIDE)]


def holds(asked):
    """{kind: share of lots inside their range on the kind's newest photo, the range made from older photos only}"""
    out = {}
    for k, qs in newest(asked).items():
        older = [q for q in asked if q[0] < qs[0][0]]
        within = [low <= round(seen, 2) <= high for *_, guess, seen in qs if older for low, high in [spread(older, guess)]]
        out[k] = float(np.mean(within)) if within else 0
    return out


def ranges(guesses, asked):
    """{kind: [low, high]} for a lot's expect(), for the kinds whose range held on their newest photo."""
    held = holds(asked)
    return {k: spread(asked, g) for k, g in guesses.items() if held.get(k, 0) >= HELD}


def level(lots, when, year, kind):
    """{lot: share}, the rule that lost: the campus-wide share on a kind of day (half-life 1 year) times the lot's standing against it (16)."""
    days = [y for y in next(iter(lots.values()))[1] if y < year and KIND.get(when[y]) == kind]
    seen = np.array([[min(1, photos[y] / stalls) for y in days] for stalls, photos in lots.values()])
    now, long = (np.array([0.5 ** ((int(year) - int(y)) / half) for y in days]) for half in (1, 16))
    campus = seen.mean(0)
    pull = campus.mean() / 2  # half a photo of a lot as full as campus
    return dict(zip(lots, np.minimum(1, campus @ now / now.sum() * (seen @ long + pull) / (campus @ long + pull))))


def terms(path=TERMS):
    """Fall, winter, spring and summer terms ending since TERM_SINCE: {"name", "start", "end", "classes": [first, last]} (undergraduate
    classes), from the university's course calendar; [] without the local copy (gitignored: data/ref)."""
    if not path.exists():
        return []
    out = []
    for t in json.loads(path.read_text())["terms"]:
        part = (t.get("partsOfTerm") or {}).get("1-UGRD")
        if t["displayName"].split()[0] in ("Fall", "Winter", "Spring", "Summer") and part and t["endDate"] >= TERM_SINCE:
            out.append({"name": t["displayName"], "start": t["startDate"], "end": t["endDate"], "classes": [part["startDate"], part["endDate"]]})
    return sorted(out, key=lambda t: t["start"])


def report(lots, when):
    """Prints how the guesses did on past photos, against level() and with their ranges."""
    asked, errors = past(lots, when), defaultdict(list)
    last = {qs[0][0] for qs in newest(asked).values()}
    print("photo  kind    lots  off by  seen less guess  level() off by  its gain (95% of redraws of the lots)")
    for y, k in sorted({q[:2] for q in asked}):
        other, qs = level(lots, when, y, k), [q for q in asked if q[:2] == (y, k)]
        old, new = ([abs(g - q[4]) for q, g in zip(qs, gs)] for gs in ([q[3] for q in qs], [other[q[2]] for q in qs]))
        gain, low, high = predict.better(old, new, [q[2] for q in qs])
        print(f"{y}   {k:7} {len(qs):3}   {np.mean(old):.3f}   {np.mean([q[4] - q[3] for q in qs]):+.3f}           {np.mean(new):.3f}           {gain:+.3f} ({low:+.3f} to {high:+.3f})")
        errors[y in last] += zip(old, new, [q[2] for q in qs])
    for held, what in ((False, "older photos, to choose on"), (True, "newest of each kind, the test")):
        old, new, about = zip(*errors[held])
        print(f"{what}: {np.mean(old):.3f}, level() {np.mean(new):.3f}, gain {'{:+.3f} ({:+.3f} to {:+.3f})'.format(*predict.better(old, new, about))}, {len(old)} guesses")
    print("lots inside their range on the newest photo:", {k: round(v, 2) for k, v in holds(asked).items()}, f"(shown from {HELD})")


if __name__ == "__main__":
    doc = json.loads((Path(__file__).resolve().parent.parent / "data/parking.json").read_text())
    report({l["name"]: (l["stalls"]["n"], l["photos"]) for l in doc["lots"] if l["stalls"] and l["photos"]}, {p["year"]: p["when"] for p in doc["photos"]})
