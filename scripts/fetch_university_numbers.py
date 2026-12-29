#!/usr/bin/env python3
"""The University of Calgary in numbers since 2009: Statistics Canada, the Government of Alberta and the university's own yearly statements.

Usage: python3 scripts/fetch_university_numbers.py   (needs openpyxl and pdftotext; kept in local/years/)
  -> data/records/university_numbers.json

Left out: the salary columns of the Statistics Canada staff table.
"""

import csv
import io
import re
import subprocess
import zipfile

from osint_web import years_out
from yearly import CACHE, day, get, record

STATCAN = "https://www150.statcan.gc.ca/n1/tbl/csv/{}-eng.zip"
ALBERTA = "https://open.alberta.ca/dataset/{}/resource/{}/download/{}-enrolment-within-the-alberta-post-secondary-education-system.xlsx"
HEADCOUNT, LOAD = "9d5b3f25-3fa5-4600-a48c-ba200ca6c4a8", "ffcaf092-af60-4149-aeec-005c8476e321"
ALBERTA_FILES = {
    "fullLoadEquivalent": (LOAD, "1a1ceeab-c738-41ec-ba8e-42a454488d80", "system-full-load-equivalent-fle"),
    "headcount": (HEADCOUNT, "87c53ba3-9a1d-457e-9ddd-7ec64d4d8b9e", "system-headcount"),
    "international": (HEADCOUNT, "5776c043-d497-45bb-acb4-f63293443043", "international-headcount"),
    "indigenous": (HEADCOUNT, "4501ded1-9908-4d0f-8ee7-c131f9d1a992", "indigenous-headcount"),
}
MDA = "https://www.ucalgary.ca/finance/sites/default/files/teams/5/fr-{}-mda.pdf"
REPORT = "https://www.ucalgary.ca/sites/default/files/teams/strategies-plans/2019-20-Annual-Report.pdf"
LOADS = [f"{level}{what}" for level in ("undergraduate", "graduate", "total") for what in ("Target", "Actual", "Difference")]
# table -> its columns: name here, name there
TABLES = {
    "enrolment": ("37100232", {"level": "International Standard Classification of Education (ISCED)", "load": "Registration status",
                               "field": "Classification of Instructional Programs, STEM and BHASE groupings",
                               "from": "Status of student in Canada", "gender": "Gender"}),
    "graduates": ("37100278", {"field": "Field of study", "program": "Program type", "credential": "Credential type",
                               "from": "Status of student in Canada", "gender": "Gender"}),
    "teachers": ("37100108", {"group": "Institution", "rank": "Rank", "count": "Statistics"}),
}


def statcan(table):
    path = CACHE / f"{table}_calgary.csv"
    if not path.exists():
        with zipfile.ZipFile(io.BytesIO(get(STATCAN.format(table), f"{table}.zip"))) as z, z.open(f"{table}.csv") as f:
            head = f.readline()
            path.write_bytes(head + b"".join(line for line in f if b"University of Calgary" in line))
    return list(csv.DictReader(io.StringIO(path.read_text("utf-8-sig"))))


def splits(rows, cols, most=2):
    """The rows split at most `most` ways, an unsplit column left out of the row. Crossed further, the file is ten times as big."""
    out = []
    for r in rows:
        if r.get("Institution type", "Total").startswith("Total") and r["UOM"] == "Number" and r["VALUE"]:
            split = {k: r[c] for k, c in cols.items() if not r[c].startswith("Total,")}
            if len(split) <= most:
                out.append({"year": r["REF_DATE"], **split, "value": int(float(r["VALUE"]))})
    return out


def alberta(name):
    import openpyxl
    data, res, file = ALBERTA_FILES[name]
    file = f"{file}-enrolment-within-the-alberta-post-secondary-education-system.xlsx"
    get(ALBERTA.format(data, res, ALBERTA_FILES[name][2]), file)
    sheet = openpyxl.load_workbook(CACHE / file, read_only=True)["By Sector and Institution"]
    return [{"of": name, "year": r[1], "load": r[4] if len(r) > 5 and r[5] is not None else None, "value": next(v for v in reversed(r) if v is not None)}
            for r in sheet.iter_rows(values_only=True) if "University of Calgary" in r]


def deferred(text):
    """The year end's deferred maintenance and the year before's, in millions of dollars, from a yearly statement's text."""
    m = re.search(r"deferred maintenance balance of \$([\d.]+) million \((\d{4}) - \$([\d.]+) million\)", " ".join(text.split()))
    return {int(m[2]) + 1: float(m[1]), int(m[2]): float(m[3])}


def text(url, name):
    txt = CACHE / f"{name}.txt"
    if not txt.exists():
        get(url, f"{name}.pdf")
        subprocess.run(["pdftotext", "-layout", CACHE / f"{name}.pdf", txt], check=True)
    return txt.read_text()


def faculty_loads(report):
    """Full-load equivalents by faculty from the one annual report that prints them, checked against its sub-total."""
    page, rows = report[report.index("Enrolment by faculty (Full-Load Equivalent)"):], []
    for line in page.split("\n"):
        name, *got = re.split(r"\s{2,}", line.strip())
        if len(got) == len(LOADS):
            rows.append({"faculty": name, **{k: 0 if v == "-" else -int(v.strip("()")) if "(" in v else int(v.replace(",", "")) for k, v in zip(LOADS, got)}})
        if name == "Total":
            break
    below = next(i for i, r in enumerate(rows) if r["faculty"] == "Sub-total")
    assert all(abs(sum(r[k] for r in rows[:below]) - rows[below][k]) <= 3 for k in LOADS)
    return rows


def main():
    owed = {}
    for year, _ in years_out(range(2019, 2027), MDA.format, lambda y: CACHE / f"mda_{y}.pdf"):
        for y, v in deferred(text(MDA.format(year), f"mda_{year}")).items():
            assert owed.setdefault(y, v) == v, f"{y}: two statements disagree"
    statcan(TABLES["enrolment"][0])
    doc = {"read": day(f"{TABLES['enrolment'][0]}_calgary.csv"), "sources": {"statcan": STATCAN, "alberta": f"https://open.alberta.ca/opendata/{HEADCOUNT}", "statements": MDA, "annualReport": REPORT}}
    for name, (table, cols) in TABLES.items():
        rows = statcan(table)
        doc[name] = splits(rows, cols, 3 if name == "teachers" else 2 if name == "enrolment" else 1)
        print(f"{name}: {len(rows)} rows, {len(doc[name])} kept")
    doc["alberta"] = [r for name in ALBERTA_FILES for r in alberta(name)]
    doc["deferredMaintenance"] = [{"yearEndMarch": y, "millions": v} for y, v in sorted(owed.items())]
    doc["facultyLoads2019-20"] = faculty_loads(text(REPORT, "annual_report_2019-20"))
    record("university_numbers", doc)


if __name__ == "__main__":
    main()
