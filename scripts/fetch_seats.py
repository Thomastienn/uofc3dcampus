#!/usr/bin/env python3
"""The seats of every open term, read subject by subject as often as they change -> DIR/<term>/<SUBJECT>.json.

Usage: python3 scripts/fetch_seats.py DIR [SUBJECT ...]   (.github/workflows/seats.yml: DIR is a checkout of the branch data/seats; subjects: for a trial)

Each file is fetch_enrolment.py's public(): the app's server hands `seats` to the course cards (viewer/src/courses/seats.ts), and
build_enrolment.py makes data/enrolment and data/seats from all of them. A subject is read once it is due (HOURS below), the oldest
first. One that fails keeps its last file, and the next run asks again. Terms come from data/sections (fetch_sections.py); a term that
is over, or a subject it no longer has, goes.
Exits 0 when subjects failed: the daily refresh opens an issue once their age says so (viewer/bake/due.ts).
"""
import collections, datetime, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import fetch_enrolment as E
import fetch_sections as F

NEAR, USUAL = 4, 20  # hours: while people still change classes, and the rest of the year. GitHub really starts an hourly job every 5 to 8 hours: a limit over that would skip every other run
BEFORE, AFTER = 21, 14  # days around a term's first day that count as near: its last day to add or swap is in the second week
DOWN = 10  # failures in a row that mean the site is down. In all would not do: subjects that always fail are the oldest, so they come first
MINUTES = 90  # no subject is started after this, so that what was read is committed. A whole term took 62 (Jan 2027)


def hours(sections, today):
    """How old a term's seats may get."""
    days = collections.Counter(m["from"] for s in sections if s["session"] == "Regular" for m in s["meetings"] if m.get("from"))
    if not days:
        return USUAL
    start = datetime.date.fromisoformat(days.most_common(1)[0][0])
    return NEAR if -BEFORE <= (today - start).days <= AFTER else USUAL


def due(held, want, now, limit):
    """The subjects to read, those never read first, then the oldest. held: {subject: when it was read}."""
    before = (now - datetime.timedelta(hours=limit)).isoformat(timespec="seconds")
    return sorted((s for s in want if held.get(s, "") <= before), key=lambda s: (held.get(s, ""), -want[s], s))


def read_term(folder, term, sections, only, now, stop):
    want = collections.Counter(s["subject"] for s in sections if s["location"] == E.MAIN)
    folder.mkdir(parents=True, exist_ok=True)
    for path in folder.glob("*.json"):
        if path.stem not in want:
            path.unlink()
    held = {p.stem: json.loads(p.read_text())["fetchedAt"] for p in folder.glob("*.json")}
    ask, failed = [s for s in due(held, want, now, hours(sections, now.date())) if not only or s in only], []
    row = 0  # failures since the last subject that worked

    def one(subject):
        nonlocal row
        if row >= DOWN or time.monotonic() > stop:
            return failed.append(subject)
        try:
            rows = E.fetch(subject, term)
            assert rows, f"none of its {want[subject]} sections came back"
        except Exception as e:  # one bad page must not end the run
            failed.append(subject)
            row += 1
            return print(f"{E.now()} {term} {subject} FAILED: {e!r}", flush=True)
        row = 0
        part = folder / f"{subject}.part"  # a stop halfway must not leave half a file
        part.write_text(json.dumps(E.public({"subject": subject, "fetchedAt": E.now(), "sections": rows}), ensure_ascii=False) + "\n")
        os.replace(part, folder / f"{subject}.json")
        print(f"{E.now()} {term} {subject}: {len(rows)} read, {want[subject]} listed", flush=True)

    with ThreadPoolExecutor(E.Pace.MOST) as pool:
        list(pool.map(one, ask))
    print(f"{term}: {len(ask) - len(failed)} of {len(ask)} due subjects read, not read: {sorted(failed) or 'none'}", flush=True)


def main(out, *only):
    now, stop = datetime.datetime.now(datetime.timezone.utc), time.monotonic() + MINUTES * 60
    terms = {p.stem: json.loads(p.read_text())["sections"] for p in sorted(F.OUT.glob("*.json"))}
    terms = {t: s for t, s in terms.items() if F.last_day(s) >= now.date().isoformat()}
    for folder in Path(out).glob("[0-9]*"):
        if folder.name not in terms:
            for path in folder.iterdir():
                path.unlink()
    for term, sections in terms.items():
        read_term(Path(out) / term, term, sections, only, now, stop)


if __name__ == "__main__":
    main(*sys.argv[1:])
