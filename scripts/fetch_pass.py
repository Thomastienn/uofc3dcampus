#!/usr/bin/env python3
"""When and where the PASS study sessions are, from the one PDF its page links -> data/pass.json.

Usage: python3 scripts/fetch_pass.py   Needs pdftotext and pdfinfo (poppler). Once a term, when `npm run dev` or `npm run build`
says the new schedule may be out. Safe to run again: while the page still has the schedule we hold, only the day it was read changes.
Also renews data/sources.json.

- schedules: one per term, oldest term first. The page swaps its PDF for the next term's before this one is over, so the one we
  hold stays beside the new one until its term ends (keep)
- sessions: a row per line of the table. only: the words in brackets after the course ("LEC 01", "non-Engineers"), null when
  every student of the course may come. start, end: as printed, odd ones too ("10:00 PM", or an end before its start).
  printed: the row's four cells
- revised: the day the PDF says it was last changed
- examReviews: where the page sends people for the review sessions before finals. Never opened: that site refuses robots
A line of the table that does not read as these four cells stops the script, so neither a lost row nor a leader's name gets through.
"""
import datetime
import html
import json
import re
import subprocess
import sys
import time
import urllib.request
from collections import Counter
from pathlib import Path

from fetch_outlines import links

URL = "https://ucalgary.ca/student-services/student-success/learning-support/pass"
OUT = Path(__file__).resolve().parent.parent / "data" / "pass.json"
DATES = OUT.with_name("academic_dates.json")
DAYS = "Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday"
TIME = r"(?:1[0-2]|0?[1-9]):[0-5]\d ?[AP]M"
ROW = re.compile(rf"(([A-Z]{{3,4}}) (\d{{3}}[A-Z]?(?:\.\d+)?[A-Z]?)(?: \(([^()]+)\))?)\s+({DAYS})\s+(({TIME})\s*[-–—]\s*({TIME}))\s+(([A-Z]{{2,5}}) ([A-Z]?\d+[A-Z]?))")
HEADER = ["Course", "Session Day", "Session Time", "Location"]
TITLE = re.compile(r"PASS Schedule\s*[-–—]\s*((?:Fall|Winter|Spring|Summer) 20\d\d)")
AFTER = "Session times may be changed at short notice"  # what follows the table


def clock(t):
    """"1:05 PM" as "13:05"."""
    hour, minute = t[:-2].strip().split(":")
    return f"{int(hour) % 12 + 12 * t.endswith('PM'):02}:{minute}"


def read_row(line):
    m = ROW.fullmatch(line)
    if not m:
        raise ValueError(f"not a session: {line!r}")
    course, subject, number, only, day, times, start, end, room, building, label = m.groups()
    return {"subject": subject, "number": number, "only": only, "day": day, "start": clock(start), "end": clock(end),
            "building": building, "room": label, "printed": [course, day, times, room]}


def read(text):
    """(term, sessions) of the PDF's text."""
    term, rows, table = TITLE.search(text), [], False
    if not term:
        raise ValueError("no 'PASS Schedule – <term>' title")
    for line in map(str.strip, text.splitlines()):
        if not line or re.fullmatch(r"Page \d+ of \d+", line):
            continue
        if re.split(r"\s{2,}", line) == HEADER:
            table = True
        elif line.startswith(AFTER):
            table = False
        elif table or re.search(TIME, line):
            rows.append(read_row(line))
    if not rows:
        raise ValueError("no sessions")
    return term[1], rows


def schedule(page):
    """The page's one link to a schedule."""
    found = {url for url, words in links(page, URL) if words == "PASS Schedule"}
    if len(found) != 1:
        raise ValueError(f"the page links {len(found)} PASS schedules: {sorted(found)}")
    return found.pop()


def keep(held, new, terms, today):
    """The schedules to hold, oldest term first: `new` in place of the one of its term, beside the others. One that is not the newest
    goes once its term's exams are over by the Registrar's `terms`, or they no longer have its term."""
    ends = {t["name"]: t["exams"][1] for t in terms}
    found = sorted([*(s for s in held if s["term"] != new["term"]), new],
                   key=lambda s: (s["term"][-4:], ["Winter", "Spring", "Summer", "Fall"].index(s["term"][:-5])))
    return [s for s in found if s is found[-1] or today <= ends.get(s["term"], "")]


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; PASS study sessions)"}), timeout=60).read()


def poppler(pdf, *command):
    return subprocess.run(command, input=pdf, capture_output=True, check=True).stdout.decode()


def build_sources():
    subprocess.run([sys.executable, Path(__file__).with_name("build_sources.py")], check=True)


def main():
    page = get(URL).decode()
    url = schedule(page)
    reviews = re.search(r'href="([^"]+)"[^>]*>\s*Pass Final Exam Review Sessions', page, re.I)
    time.sleep(2)
    pdf = get(url)
    term, rows = read(poppler(pdf, "pdftotext", "-layout", "-", "-"))
    revised = re.search(r"^ModDate:\s+(\d{4}-\d\d-\d\d)", poppler(pdf, "pdfinfo", "-isodates", "-"), re.M)
    doc = {
        "term": term, "fetched": datetime.date.today().isoformat(), "revised": revised and revised[1], "page": URL, "pdf": url,
        "examReviews": reviews and html.unescape(reviews[1]),
        "credits": [{"what": "PASS study sessions", "source": "University of Calgary Student Success Centre, Peer Assisted Study Sessions", "url": URL}],
        "sessions": rows}
    held = json.loads(OUT.read_text())["schedules"] if OUT.exists() else []
    schedules = keep(held, doc, json.loads(DATES.read_text())["terms"], doc["fetched"])
    OUT.write_text(json.dumps({"formatVersion": 2, "schedules": schedules}, indent=1, ensure_ascii=False) + "\n")
    print(f"held: {', '.join(s['term'] for s in schedules)}")
    old = next((s for s in held if s["term"] == term), {})
    if {**old, "fetched": doc["fetched"]} == doc:
        print(f"The page still links the {term} schedule we hold, read {old['fetched']}: only the day changed")
        return build_sources()
    print(f"{term}: {len(rows)} sessions of {len({(r['subject'], r['number']) for r in rows})} courses in {len({(r['building'], r['room']) for r in rows})} rooms")
    print(f"by day: {dict(Counter(r['day'] for r in rows))}")
    for r in rows:
        if r["end"] <= r["start"] or r["start"] >= "21:00":
            print(f"  odd time, kept as printed: {' | '.join(r['printed'])}")
    build_sources()


if __name__ == "__main__":
    main()
