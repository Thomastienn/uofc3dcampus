#!/usr/bin/env python3
"""Building projects the university reports, its Board approves and Alberta lists -> data/records/capital_projects.json.

Usage: python3 scripts/fetch_capital_projects.py   (needs pdftotext; files cached in local/osint/capital, delete them for fresh ones)
After: python3 scripts/build_planned.py

- reports: the yearly Management Discussion and Analysis. Its table of major projects ($ thousands: this year, so far, total budget), found from
  2023 on, and the maintenance put off, from 2010, with the figure it repeats for the year before.
- approvals: motions of the Board of Governors' open minutes about a project with a sum. No votes or names.
- alberta: the province's list of projects of $5 million or more, those of the university or on its campus.
Projects on other campuses are kept too; scripts/build_planned.py picks the main campus ones by name. A motion that names animal or safety labs keeps only its date.
"""

import json
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from osint_web import CACHE, get, years_out  # noqa: E402

RECORDS = Path(__file__).resolve().parent.parent / "data" / "records"
MDA = "https://www.ucalgary.ca/finance/sites/default/files/teams/5/fr-{}-mda.pdf"
MINUTES = "https://www.ucalgary.ca/secretariat/board-governors/board-governors-open-minutes"
ALBERTA = "https://majorprojects.alberta.ca/api/MajorProjects?years=1"
YEARS = range(2010, 2027)  # those known to be out; newer ones are asked for
FIELDS = ("id", "name", "cost", "schedule", "scheduleEnd", "sector", "type", "developer", "architect", "contractor", "StageWithSubStage", "ReviewDate", "website")
BARRED = re.compile(r"vivarium|animal|CL3|laboratory expansion", re.I)


def pdf_text(url, name):
    get(url, f"capital/{name}")
    return subprocess.run(["pdftotext", "-layout", str(CACHE / "capital" / name), "-"], capture_output=True, text=True, check=True).stdout


def project_table(text):
    """[{name, thisYear, toDate, budget}] in dollars; a name that runs over lines around its numbers is joined."""
    m = re.search(r"^.*Project to Date +Total Budget.*\n(?: *\(\$ thousands\) *\n)?\s*?((?:.*\n){1,14}?)\s*\n(?=\S| \S)", text, re.M)
    out, before = [], ""
    for line in (m[1] if m else "").splitlines():
        n = re.fullmatch(r"(.*?) +([\d,]+) +([\d,]+) +([\d,]+)\s*", line)
        if n:
            out.append({"name": (n[1].strip() or before)} | {k: int(v.replace(",", "")) * 1000 for k, v in zip(("thisYear", "toDate", "budget"), n.groups()[1:])})
            before = ""
        elif line.strip() and "thousands" not in line:
            if out and not before and out[-1]["name"].startswith("Mackimmie"):
                out[-1]["name"] += " " + line.strip()
            else:
                before = line.strip()
    return out


def put_off(text):
    """($ of maintenance put off, the figure repeated for the year before or None)."""
    m = re.search(r"deferred maintenance (?:balance )?[^$]{0,60}\$([\d.]+) million(?: \((?:20\d\d)[ -]+\$([\d.]+) ?million)?", re.sub(r"\s+", " ", text))
    return (round(float(m[1]) * 1e6), m[2] and round(float(m[2]) * 1e6)) if m else (None, None)


def motions(text):
    """The motions about a project with a sum, as printed."""
    flat = re.sub(r"\s+", " ", text)
    found = re.findall(r"That the Board of Governors approve (.*?(?:presented to the Board|Property Committee|provided to the Board)[^.]*)\.(?: |$)", flat)
    return [m for m in found if re.search(r"[Pp]roject|[Ff]acility", m) and "$" in m and len(m) < 700]


def main():
    reports = []
    for y, _ in years_out(YEARS, MDA.format, "capital/mda-{}.pdf".format):
        text = pdf_text(MDA.format(y), f"mda-{y}.pdf")
        now, last = put_off(text)
        reports.append({"year": y, "url": MDA.format(y), "projects": project_table(text), "maintenancePutOff": now, "yearBefore": last})
    approvals = []
    page = get(MINUTES, "capital/minutes.html").decode("utf-8", "replace")
    for href in dict.fromkeys(re.findall(r'href="([^"]*BG[^"]*Open[^"]*\.pdf)"', page)):
        day = re.search(r"20\d\d-\d\d-\d\d", href)[0]
        url = href if href.startswith("http") else "https://www.ucalgary.ca" + href
        approvals += [{"date": day, "url": url, "motion": None if BARRED.search(m) else m} for m in motions(pdf_text(url, f"minutes-{day}.pdf"))]
    alberta = [{k: x["properties"].get(k) for k in FIELDS} for x in json.loads(get(ALBERTA, "capital/major-projects.json"))
               if "University of Calgary" in str(x["properties"]) or "Olympic Oval" in x["properties"]["name"]]
    doc = {"formatVersion": 1, "read": date.fromtimestamp((CACHE / "capital" / "mda-2026.pdf").stat().st_mtime).isoformat(), "minutes": MINUTES,
           "reports": reports, "approvals": sorted(approvals, key=lambda a: a["date"]), "alberta": sorted(alberta, key=lambda p: p["id"])}
    (RECORDS / "capital_projects.json").write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    print(f"{sum(len(r['projects']) for r in reports)} project rows, {sum(r['maintenancePutOff'] is not None for r in reports)} years of maintenance put off, "
          f"{len(approvals)} approvals, {len(alberta)} projects on Alberta's list")


if __name__ == "__main__":
    main()
