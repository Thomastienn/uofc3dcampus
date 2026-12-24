#!/usr/bin/env python3
"""One day's copy of data/seats/2271.json (Winter 2027), for .github/workflows/waitlist.yml (docs/research/class-schedule.md).

Usage: python3 scripts/save_waitlist_day.py DIR [SUBJECT ...]   (DIR: a checkout of the data branch; subjects: for a trial, default all)
  -> DIR/seats/2271/<Calgary date>.json: the sections of data/seats, plus `missing`, the listed main campus sections not read that day
Runs fetch_sections.py (a list from December names cancelled classes, so no day would ever be complete) and fetch_enrolment.py.
Does nothing outside January 10 to 22, 2027, or when the day's file misses nothing. A day with sections missing is read
again: the first reading of a section stays, only the missing ones are added.
Exits 1 when sections are still missing. The file is written all the same.
"""
import datetime, json, subprocess, sys
from pathlib import Path
from zoneinfo import ZoneInfo

import fetch_enrolment as E
import fetch_sections as F

TERM = "2271"
# last day to join a waitlist, so the count to start from; last day to add or swap a Winter course (data/academic_dates.json)
FIRST, LAST = datetime.date(2027, 1, 10), datetime.date(2027, 1, 22)
LIST_SECONDS, READ_SECONDS = 3600, 4 * 3600  # usually 15 and 60 minutes; the job's timeout-minutes covers both


def day(utc):
    """The Calgary date of a moment, None when it is outside the collecting days."""
    d = utc.astimezone(ZoneInfo("America/Edmonton")).date()
    return d if FIRST <= d <= LAST else None


def combine(saved, read, listed):
    """The day's sections, an earlier reading before a later one, and the listed sections in neither."""
    sections = list({s["classNbr"]: s for s in read + saved}.values())
    return sections, sorted(set(listed) - {s["classNbr"] for s in sections})


def run(script, *args, seconds):
    """Runs a fetcher; one that fails or takes too long has still written what it read."""
    try:
        code = subprocess.run([sys.executable, Path(__file__).with_name(script), TERM, *args], timeout=seconds).returncode
        print(f"{script} exit {code}", flush=True)
    except subprocess.TimeoutExpired:
        print(f"{script} stopped after {seconds} s", flush=True)


def save(path, today, subjects):
    """Reads the class search and writes the day's file -> the sections still missing."""
    saved = json.loads(path.read_text())["sections"] if path.exists() else []
    start = E.now()
    if not subjects:  # it can only list the whole term
        run("fetch_sections.py", seconds=LIST_SECONDS)
    run("fetch_enrolment.py", *subjects, seconds=READ_SECONDS)
    seats = E.SEATS / f"{TERM}.json"
    # by time read: when every subject failed, the file is still the one from git
    read = [s for s in json.loads(seats.read_text())["sections"] if s["read"] >= start] if seats.exists() else []
    listed = [s["classNbr"] for s in json.loads((F.OUT / f"{TERM}.json").read_text())["sections"]
              if s["location"] == E.MAIN and (not subjects or s["subject"] in subjects)]
    sections, missing = combine(saved, read, listed)
    if sections:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"formatVersion": 1, "term": TERM, "day": str(today), "missing": missing, "sections": sections}, ensure_ascii=False) + "\n")
    print(f"{today}: {len(sections)} sections saved, {len(missing)} missing {missing[:20]}", flush=True)
    return missing


def main(now):
    today = day(now)
    if not today:
        print(f"{now:%Y-%m-%d %H:%M} UTC is not in {FIRST} to {LAST}, Calgary time: nothing to do")
        return 0
    path = Path(sys.argv[1]) / "seats" / TERM / f"{today}.json"
    if path.exists() and not json.loads(path.read_text())["missing"]:
        print(f"{today} is complete: nothing to do")
        return 0
    return int(bool(save(path, today, sys.argv[2:])))


if __name__ == "__main__":
    sys.exit(main(datetime.datetime.now(datetime.timezone.utc)))
