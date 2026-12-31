#!/usr/bin/env python3
"""UCalgary course catalog (Coursedog, behind calendar.ucalgary.ca) -> local/coursedog/courses.json (every field, kept
out of git) and data/courses.json (one row per active course, the fields the app can use, credited).

Usage: python3 scripts/fetch_courses.py [--raw]   (--raw: rebuild data/courses.json from the local copy, no fetch)

Calls the same public API the calendar site calls from a visitor's browser. Its catalog endpoints answer only with the
site's Origin header (no login). Catalog only: no sections, times or rooms (docs/research/class-schedule.md).
Re-run each term; the catalog changes once a year but courses are added and retired between.
"""
import datetime
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "local" / "coursedog" / "courses.json"
OUT = ROOT / "data" / "courses.json"
SITE = "https://calendar.ucalgary.ca"
API = "https://app.coursedog.com/api/v1/cm/ucalgary_peoplesoft/courses/search/%24filters"
CATALOG = "SlDy09dTGXISRt4FXDci"  # the calendar site's catalog id
ACTIVE = {"condition": "and", "filters": [{"name": "status", "inputType": "select", "group": "course", "type": "is",
                                            "value": "Active", "customField": False}]}
PAGE = 500


def page(skip, today):
    q = (f"?catalogId={CATALOG}&skip={skip}&limit={PAGE}&orderBy=code&formatDependents=false"
         f"&effectiveDatesRange={today},{today}&ignoreEffectiveDating=false&ignoreTotalCount=false")
    req = urllib.request.Request(API + q, data=json.dumps(ACTIVE).encode(), headers={
        "Origin": SITE, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0"})
    for wait in (5, 30, None):  # the API drops the odd TLS handshake; retry before giving up
        try:
            return json.load(urllib.request.urlopen(req, timeout=120))
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)


def fetch():
    today = datetime.date.today().isoformat()
    first = page(0, today)
    rows, total = first["data"], first["listLength"]
    while len(rows) < total:
        time.sleep(1)  # be polite: one page a second
        more = page(len(rows), today)["data"]
        if not more:  # short of its own total: stop asking, the check below says so
            break
        rows += more
    assert len(rows) == total and total > 3000, f"got {len(rows)} of {total}: the API changed"
    return today, rows


def slim(c):
    """The fields a student sees on the calendar page. No editor names or emails (createdBy etc.): the page does not show them."""
    return {
        "id": c["sisId"],  # its number and offering in the student system: the calendar file students download names a class by it
        "code": c["code"], "subject": c["subjectCode"], "number": c["courseNumber"],
        "title": c["longName"], "shortTitle": c["name"],
        "description": c["description"],  # includes the prerequisite, antirequisite and notes text as printed
        "career": c["career"], "faculty": c["college"], "departments": c["departments"],
        "units": c["credits"]["creditHours"], "gfcHours": c["customFields"].get("qfFsD", ""),
        "components": [{"code": k["code"], "name": k["name"]} for k in c["components"]],
        "inCalendar": c["catalogPrint"], "effectiveFrom": c["effectiveStartDate"],
        # "<p>CPSC - Computer Science</p>": the name descriptions use for the subject ("Computer Science 319")
        "subjectName": html.unescape(re.sub(r"<[^>]+>", "", c["customFields"].get("w3rO8", ""))).partition(" - ")[2].strip(),
    }


if __name__ == "__main__":
    if "--raw" in sys.argv:
        raw = json.loads(RAW.read_text())
        today, rows = raw["fetchedAt"], raw["courses"]
    else:
        today, rows = fetch()
        RAW.parent.mkdir(parents=True, exist_ok=True)
        RAW.write_text(json.dumps({"fetchedAt": today, "source": SITE, "courses": rows}, indent=0) + "\n")
    out = sorted((slim(c) for c in rows), key=lambda c: (c["code"], c["effectiveFrom"]))
    OUT.write_text(json.dumps({"formatVersion": 1, "fetchedAt": today, "credits": [{
        "what": "Course catalog (active courses)", "source": "University of Calgary Calendar (Coursedog)", "url": SITE + "/courses"}],
        "courses": out}, indent=0, ensure_ascii=False) + "\n")
    print(f"{len(rows)} active courses -> {RAW.relative_to(ROOT)}, {OUT.relative_to(ROOT)}")
