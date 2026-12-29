#!/usr/bin/env python3
"""The research awards two federal funders paid the University of Calgary in their last fiscal year, one by one -> data/awards.json.

Usage: python3 scripts/fetch_awards.py [local/osint is the cache: delete awards/ there for fresh copies]

NSERC's and CIHR's open award files name the holder, title, program and department of each. Awards to students, fellows and
other trainees are left out: only grants and research chairs are kept. A department is put on the building it is based in by
data/records/nserc_manual.json, as scripts/build_research.py does; one with no building there stays without.

SSHRC's files are not read: its host bars automated readers.
"""
import csv
import io
import json
import re
from datetime import date

import openpyxl

import findings
import osint_web
from fetch_nserc import YEARS, column, decode, department, named, plain, url

OUT = findings.DATA / "awards.json"
CIHR_PAGE = "https://open.canada.ca/data/en/dataset/49edb1d7-5cb4-4fa7-897c-515d1aad5da3"
CIHR_LIST = "https://open.canada.ca/data/api/3/action/package_show?id=49edb1d7-5cb4-4fa7-897c-515d1aad5da3"
NSERC_PAGE = "https://open.canada.ca/data/en/dataset/c1b0f627-8c29-427c-ab73-33968ad9176e"
OURS = {"University of Calgary", "Hotchkiss Brain Institute (University of Calgary)"}
# What NSERC's training group pays to staff; everything else in it goes to students and fellows.
STAFF_TRAINING = re.compile(r"collaborative research and training experience|promoscience|chairs for women", re.I)


def nserc_kept(group, program):
    return "TRAINING" not in group.upper() or bool(STAFF_TRAINING.search(program))


def cihr_newest(files):
    """("2025-26", address) of the newest whole fiscal year in the dataset; a file of part of a year has more behind its year."""
    whole = {m[1]: f["url"] for f in files if (m := re.search(r"_irsc_(20\d{4})\.xlsx$", f["url"]))}
    year = max(whole)
    return f"{year[:4]}-{year[4:]}", whole[year]


def cihr_kept(kind, program):
    return kind == "Grant Program" or program.startswith("Canada Research Chairs")


def holder(family, given):
    """"Clark", "Martyn" -> "Martyn Clark"; None where the award is the university's own."""
    name = " ".join(x for x in (given, family) if x and x != ".").strip()
    return None if not name or re.search(r"university", name, re.I) else re.sub(r"\s+", " ", name)


def title(text):
    text = re.sub(r"\s+", " ", text or "").strip()
    return None if not text or text.lower() in ("not available", "n/a", "no title - aucun titre") else text


def nserc(text, joins):
    """[award] from a year's NSERC file, in the shape of the output."""
    rows = csv.DictReader(io.StringIO(text))
    names = [n for n in rows.fieldnames if n]
    at = {k: column(names, *s) for k, s in {
        "id": ["applicationid"], "name": ["name"], "dep": ["department"], "where": ["institution"], "dollars": ["awardamount"],
        "program": ["programnaneen", "programnameen"], "group": ["groupen"], "title": ["applicationtitle"]}.items()}
    out = []
    for r in rows:
        if (r[at["where"]] or "").strip() not in OURS or not nserc_kept(r[at["group"]] or "", r[at["program"]] or ""):
            continue
        family, _, given = (r[at["name"]] or "").partition(",")
        out.append(award("NSERC", r[at["id"]], title(r[at["title"]]), holder(family.strip(), given.strip()), r[at["program"]],
                         plain(r[at["dep"]]), r[at["dollars"]], joins))
    return out


def cihr(rows, joins):
    """[award] from the rows of CIHR's first sheet, headings first."""
    rows = iter(rows)
    head = next(r for r in rows if r and str(r[0]).startswith("FundingCode"))
    names = [str(c).split("_")[0] for c in head]
    out = []
    for cells in rows:
        r = dict(zip(names, cells, strict=False))
        if r["ResearchInstitutionNameEN"] in OURS and cihr_kept(r["ProgramTypeEN"], r["ProgramNameEN"]):
            out.append(award("CIHR", r["FundingReferenceNumber"], title(r["ApplicationTitle"]), holder(r["FamilyName"], r["FirstName"]),
                             r["ProgramNameEN"], plain(r["ResearchInstitutionDepartment"]), r["AmountPaidFY"], joins))
    return out


def award(funder, ref, name, who, program, dep, dollars, joins):
    """A department we put on a building goes by its one name; any other by the funder's own words."""
    joined = department(dep, joins)
    home = {d["department"]: d["building"] for d in joins}.get(joined)
    return {"funder": funder, "id": str(ref), "title": name, "holder": who, "program": re.sub(r"\s+", " ", program).strip(" *"),
            "department": joined if home else None if dep == "Not stated" else dep, "building": home,
            "dollars": round(float(re.sub(r"[^\d.\-]", "", str(dollars)) or 0))}


def main():
    joins = json.loads((findings.DATA / "records" / "nserc_manual.json").read_text())["departments"]
    year, body = osint_web.years_out(YEARS[-1:], url, "awards/nserc{}.csv".format)[-1]
    science = nserc(decode(body), joins)
    cihr_year, link = cihr_newest(json.loads(osint_web.get(CIHR_LIST, "awards/cihr.json"))["result"]["resources"])
    book = openpyxl.load_workbook(io.BytesIO(osint_web.get(link, f"awards/cihr{cihr_year}.xlsx")), read_only=True)
    health = cihr(book.worksheets[0].iter_rows(values_only=True), joins)
    if new := {a["department"] for a in science + health if a["department"] and not named(a["department"], joins)}:
        print(f"NOTE: nserc_manual.json does not have these departments, so their awards are on no building: {', '.join(sorted(new))}")
    licence, read = "Open Government Licence - Canada", date.today().isoformat()
    doc = {"formatVersion": 1, "read": read,
           "sources": {
               "NSERC": {"name": "Natural Sciences and Engineering Research Council of Canada, NSERC's Awards Data", "url": NSERC_PAGE, "licence": licence, "read": read, "made": f"fiscal year {year}"},
               "CIHR": {"name": "Canadian Institutes of Health Research, CIHR Grants and Awards", "url": CIHR_PAGE, "licence": licence, "read": read, "made": f"fiscal year {cihr_year}"}},
           "note": "Dollars are what was paid in that fiscal year, not the whole award. Awards to students, fellows and other trainees are left out.",
           "awards": sorted(science + health, key=lambda a: (-a["dollars"], a["funder"], a["id"]))}
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=0) + "\n")
    print(f"{len(science)} NSERC, {len(health)} CIHR, {sum(a['building'] is not None for a in doc['awards'])} on a building")


if __name__ == "__main__":
    main()
