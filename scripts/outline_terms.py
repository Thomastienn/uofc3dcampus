"""What an outline prints that cannot belong to its term: a day left in from an older outline, or the whole outline of another term.
Used by fetch_outline_facts.py.

Pure: mark() adds dateOff and termOff to the facts. Nothing is put right: only the instructor knows the day that was meant.
"""
import re
from datetime import date, timedelta

from outline_parts import when

SPAN = {"Winter": ("01-01", "04-30"), "Spring": ("05-01", "06-30"), "Summer": ("07-01", "08-31"), "Fall": ("09-01", "12-31")}
BEFORE, AFTER = timedelta(21), timedelta(30)  # block week and field courses come before a term, late papers after it
BOTH = re.compile(r"\d[AB](\.\d+)?$")  # 502A.1: one outline for fall and winter
NAMED = re.compile(r"\(Due: ([A-Z][a-z]{2})[a-z]* (\d{1,2}),? (\d{4})\)")


def span(term):
    """The first and the last day of "Fall 2025"."""
    name, year = term.split()
    return tuple(date.fromisoformat(f"{year}-{day}") for day in SPAN[name])


def fits(days, terms, both):
    """A test for a day: whether it can belong to an outline of these terms, all of whose days are given."""
    start, end = min(span(t)[0] for t in terms), max(span(t)[1] for t in terms)
    own = [d for d in days if start - BEFORE <= d <= end + AFTER]
    # work that runs on over fall and winter, or spring and summer: such a number, or days of its own and more in the other term
    if both and start.month == 1:
        start = start.replace(year=start.year - 1, month=9)
    if start.month == 7 and (both or own):
        start = start.replace(month=5)
    if start.month == 9 and (both or own):
        end = date(start.year + 1, 4, 30)
    if start.month == 5 and (both or own):
        end = date(start.year, 8, 31)
    return lambda d: start - BEFORE <= d <= end + AFTER


def mark(facts, rows):
    """Marks what cannot be right in {url: facts}; rows: those of data/outlines.json, whose terms are the ones their pages give."""
    linked = {}
    for r in rows:
        linked.setdefault(r["url"], []).append(r)
    for url, o in facts.items():
        if url not in linked:
            continue
        terms, both = {r["term"] for r in linked[url]}, any(BOTH.search(r["number"]) for r in linked[url])
        o.pop("termOff", None)
        if o["term"] and o["term"] not in terms and not both:
            o["termOff"] = True
        dated = [p for p in (o["parts"] or []) + o["bonus"] + o["outOfClass"] if p.get("date")]
        fit = fits([date.fromisoformat(p["date"]) for p in dated], terms, both)
        for p in dated:
            p.pop("dateOff", None)
            named = NAMED.search(p.get("name", ""))  # ERTH 580A: the form takes no day after its term, so the name gives the real one
            if not fit(date.fromisoformat(p["date"])) or named and when(f"{named[1]} {named[2]}, {named[3]}").get("date") != p["date"]:
                p["dateOff"] = True
