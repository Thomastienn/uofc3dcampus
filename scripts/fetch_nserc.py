#!/usr/bin/env python3
"""NSERC's open award files -> data/records/nserc_ucalgary.json: what NSERC paid to the University of Calgary, as totals by
fiscal year, department, subject and program.

Usage: python3 scripts/fetch_nserc.py <cache folder outside the repo> [--cached-only]

One file a fiscal year from 1991, 10 to 57 MB each, read one at a time; the cache keeps only UCalgary's rows, without the
holder's name, the title and the summary. A year that cannot be read stays a gap and is listed under "missing".

Traps: the column names change between years; before 2010 the rows' own year can be wrong, so the year is the file's; a row
is a payment, so an award paid over five years is in five files, and one award can have two rows in a year.
"""
import csv
import io
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "records" / "nserc_ucalgary.json"
MANUAL = OUT.with_name("nserc_manual.json")
PAGE = "https://open.canada.ca/data/en/dataset/c1b0f627-8c29-427c-ab73-33968ad9176e"
HOST = "https://www.nserc-crsng.gc.ca/opendata/"
YEARS = range(1991, 2026)
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}
OTHER = "Joint, other or not stated"
KEEP = ["award", "department", "dollars", "program", "subject"]


def url(year):
    return HOST + (f"nserc_grt_fyr{year}_award.csv" if 2010 <= year <= 2019 else f"NSERC_FY{year}_Expenditures.csv")


def decode(body):
    try:
        return body.decode("utf-8-sig")
    except UnicodeDecodeError:
        return body.decode("cp1252", errors="replace")


def column(names, *starts):
    """The column whose name starts so, whatever its year calls the rest: "ProgramNaneEN" and "ProgramNameEN" are one."""
    return next(n for s in starts for n in names if n.lower().startswith(s))


def plain(text):
    """One spelling for a department: "&" is "and", and "Civil Engineering - Civil Engineering" is said once."""
    text = re.sub(r"\s+", " ", (text or "").replace("&", "and")).strip()
    half = re.fullmatch(r"(.+?) ?[-/] ?\1", text, re.I)
    return (half[1] if half else text) or "Not stated"


def named(text, table):
    """The departments in the hand-made table that NSERC's text names."""
    text = re.sub(r"\s*(-|,) *Un\w*( of Calgary.*)?$", "", text).lower()
    return [d["department"] for d in table if re.search(d["match"], text)]


def department(text, table):
    """The one department that a text names; a joint, unknown or empty text is OTHER."""
    hits = named(text, table)
    return hits[0] if len(hits) == 1 else OTHER


def ucalgary(text):
    """The university's own rows of a year's file, only the columns in KEEP. Joint rows of other universities are not ours."""
    rows = csv.DictReader(io.StringIO(text))
    names = [n for n in rows.fieldnames if n]
    of = {"award": column(names, "applicationid"), "department": column(names, "department"),
          "dollars": column(names, "awardamount"), "program": column(names, "programnaneen", "programnameen"),
          "subject": column(names, "researchsubjectgroupen")}
    where = column(names, "institution")
    for r in rows:
        if (r[where] or "").strip() == "University of Calgary":
            yield {**{k: plain(r[c]) for k, c in of.items()}, "dollars": round(float(re.sub(r"[^\d.\-]", "", r[of["dollars"]]) or 0))}


def totals(rows, *by):
    """{key: [awards, dollars]}; two payments of one award in a year are one award."""
    ids, money = defaultdict(set), defaultdict(int)
    for r in rows:
        k = tuple(r[b] for b in by)
        ids[k].add(r["award"])
        money[k] += r["dollars"]
    return {k: [len(ids[k]), money[k]] for k in ids}


def without_singles(cells):
    """(cells of two awards or more, the rest as one). A cell of one award would point at one person; where only one such cell
    is left over, the smallest other joins it, or the total minus the rest would give it away."""
    kept = {k: v for k, v in cells.items() if v[0] > 1}
    rest = [v for k, v in cells.items() if v[0] == 1]
    if len(rest) == 1 and kept:
        rest.append(kept.pop(min(kept, key=lambda k: kept[k])))
    return kept, [sum(v[0] for v in rest), sum(v[1] for v in rest)]


def read_year(year, cache, ask):
    """This year's UCalgary rows, from the cache or the server; None when it cannot be had."""
    path = cache / f"{year}.csv"
    if not path.exists():
        if not ask or (cache / "refused").exists():
            return None
        time.sleep(2)
        try:
            body = urllib.request.urlopen(urllib.request.Request(url(year), headers=AGENT), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 404 and year > YEARS[-1]:
                return None  # not out yet
            if e.code in (401, 403, 429):
                (cache / "refused").write_text(f"{e.code} {url(year)}\n")
            print(year, e, flush=True)
            return None
        except OSError as e:
            print(year, e, flush=True)
            return None
        save(path, list(ucalgary(decode(body))))
        print(year, "read", flush=True)
    return [{**r, "dollars": int(r["dollars"])} for r in csv.DictReader(path.open())]


def save(path, rows):
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, KEEP)
        w.writeheader()
        w.writerows(rows)


def table(years, by):
    """Per year: the cells that hold two awards or more, largest first, and the rest as one line."""
    out = {}
    for y, rows in years.items():
        kept, rest = without_singles({k[0]: v for k, v in totals(rows, by).items()})
        out[str(y)] = {"cells": dict(sorted(kept.items(), key=lambda kv: -kv[1][1])), "merged": rest}
    return out


def main(cache, ask):
    cache.mkdir(parents=True, exist_ok=True)
    years = {y: rows for y in range(YEARS[0], date.today().year + 1) if (rows := read_year(y, cache, ask)) is not None}
    if OUT.exists() and (gone := set(json.loads(OUT.read_text())["years"]) - set(map(str, years))):
        raise SystemExit(f"could not read {sorted(gone)}, which {OUT.name} has: left as it was")
    joins = json.loads(MANUAL.read_text())["departments"]
    if new := {r["department"] for r in years[max(years)] if r["department"] != "Not stated" and not named(r["department"], joins)}:
        print(f"NOTE: nserc_manual.json does not have these departments, so their money counts for the campus only: {', '.join(sorted(new))}")
    for rows in years.values():
        for r in rows:
            r["department"] = department(r["department"], joins)
    doc = {"formatVersion": 1, "read": date.today().isoformat(),
           "credits": [{"what": "Awards paid, by fiscal year", "source": "Natural Sciences and Engineering Research Council of Canada, NSERC's Awards Data", "url": PAGE, "licence": "Open Government Licence - Canada"}],
           "note": "Each number pair is [awards, dollars paid in the fiscal year]. Totals only: single awards, titles and holders are left out, and a cell that held one award is inside \"merged\". Departments are joined from NSERC's own spellings by data/records/nserc_manual.json. The university as a whole, all campuses.",
           "missing": [y for y in YEARS if y not in years],
           "years": {str(y): [len({r["award"] for r in rows}), sum(r["dollars"] for r in rows)] for y, rows in years.items()},
           **{name: table(years, by) for name, by in (("byDepartment", "department"), ("bySubject", "subject"), ("byProgram", "program"))}}
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")).replace('"byDepartment"', '\n"byDepartment"').replace('"bySubject"', '\n"bySubject"').replace('"byProgram"', '\n"byProgram"') + "\n")
    print(f"{len(years)} years, missing {doc['missing']}, last {list(doc['years'].items())[-1]}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--cached-only" not in sys.argv)
