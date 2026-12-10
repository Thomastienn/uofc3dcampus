"""How full each lot is likely to be at midday on each kind of day, from every aerial photo the cars were counted on.

A kind of day, not a date or a season: "term" (a weekday of fall or winter classes), "summer" (a weekday of spring or summer
term), "off" (a weekend or holiday). The City flies only May to November, so no photo is of winter, but a winter class day is
a class day. "exams" (a fall or winter weekday outside classes: block week, exams) has no photo: it is a guess, halfway
between a class day and a summer weekday.

The share of a lot's stalls with a car on each photo of a kind, averaged with recent photos counting more (HALF_LIFE): lots
were rebuilt, summers since COVID-19 have half the cars of those before, and the older photos are blurrier.
Photos of the campus closed by COVID-19 are left out.

Usage: python3 scripts/parking_expect.py runs the self-check. fetch_parking.py calls expect() and terms().
"""

import json
from pathlib import Path

# Years for a photo's weight to halve
HALF_LIFE = 8
KIND = {"term": "term", "summer": "summer", "weekend": "off", "holiday": "off"}
TERMS = Path(__file__).resolve().parent.parent / "data/ref/hunt/calendar/coursedog_terms.json"
TERM_SINCE = "2025-01-01"


def expect(photos, when, stalls, now):
    """{kind: share} for a lot with `stalls` stalls and {year: cars} photos; when: {year: kind of day as in fetch_parking.WHEN};
    now: the newest year. None without stalls or a class-day photo.
    A lot with no car on a class-day photo before the newest was likely not built yet (or not outlined): that photo and older ones are left out."""
    if not stalls:
        return None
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
    out = {k: round(s[0] / s[1], 2) for k, s in sums.items()}
    if "term" not in out:
        return None
    if "summer" in out:
        out["exams"] = round((out["term"] + out["summer"]) / 2, 2)
    return out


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


if __name__ == "__main__":
    when = {"2010": "term", "2020": "closed", "2024": "summer", "2025": "weekend", "2026": "term"}
    e = expect({"2010": 50, "2020": 99, "2024": 10, "2025": 0, "2026": 100}, when, 100, "2026")
    assert e["summer"] == 0.1 and e["off"] == 0 and 0.75 < e["term"] < 1, e  # 2026 weighs 2.4 times 2010; the closure is left out
    assert e["exams"] == round((e["term"] + 0.1) / 2, 2)
    assert expect({"2010": 0, "2024": 10, "2026": 50}, when, 100, "2026") == {"term": 0.5, "summer": 0.1, "exams": 0.3}  # not built in 2010
    assert expect({"2026": 0}, when, 100, "2026") == {"term": 0}  # empty on the newest class day: built, just empty
    assert expect({"2024": 9}, when, 100, "2026") is None and expect({"2026": 9}, when, None, "2026") is None
    print("ok;", len(terms()), "terms")
