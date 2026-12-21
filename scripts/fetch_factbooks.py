#!/usr/bin/env python3
"""The University of Calgary's Fact Books, 1997-98 to 2012-13, and its enrolment table from 1960, as the Wayback Machine kept them.

Usage: python3 scripts/fetch_factbooks.py   (needs pdftotext; one request a second, kept in local/years/)
  -> data/records/factbook.json    every table of the kinds in factbook.py, as printed, with what its printed totals say of it
  -> data/records/enrolment_1960.json
"""

import re
import subprocess

import factbook
from yearly import CACHE, get, record

WEB = "https://web.archive.org/web/{}id_/http://oia.ucalgary.ca/{}"
EDITIONS = {
    "1997-98": ("20030516121140", "Facts/FactBook98.pdf"), "1998-99": ("20130108040941", "system/files/1998-1999FB.pdf"),
    **{f"{y}-{(y + 1) % 100:02}": (ts, f"system/files/{y}-{y + 1}FB.pdf") for y, ts in {
        1999: "20130108040957", 2000: "20130108041011", 2001: "20130108041023", 2002: "20130108021408", 2003: "20130108041044",
        2004: "20130108041058", 2005: "20130108021431", 2006: "20130108021456", 2007: "20130108041110", 2008: "20130108041124"}.items()},
    "2009-10": ("20110331224746", "system/files/2009-2010FB.pdf"), "2010-11": ("20120713221421", "system/files/2010_2011FB_2012-04-16.pdf"),
    "2011-12": ("20130108041154", "system/files/2011_2012FB_2012-12-13.pdf"), "2012-13": ("20130602181101", "system/files/2012-2013FB_2013-04-24.pdf"),
}
ENROLMENT = "https://web.archive.org/web/2005id_/http://www.oia.ucalgary.ca/Enrolment_files/FTE_Enrolment.pdf"
FIELDS = ["year", "fullTimeUndergraduate", "fullTimeGraduate", "fullTime", "fallPartTimeUndergraduate", "fallPartTimeUndergraduateFte",
          "fallPartTimeGraduate", "fallPartTimeGraduateFte", "fallPartTime", "fallPartTimeFte", "springSummerUndergraduate",
          "springSummerUndergraduateFte", "springSummerGraduate", "springSummerGraduateFte", "springSummer", "springSummerFte",
          "partTime", "partTimeFte", "fteWithoutSpringSummer", "fteWithSpringSummer", "fteWithoutAccountingScience"]


def text(url, name):
    txt = CACHE / f"{name}.txt"
    if not txt.exists():
        get(url, f"{name}.pdf")
        subprocess.run(["pdftotext", "-layout", CACHE / f"{name}.pdf", txt], check=True)
    return txt.read_text(errors="replace")


def enrolment(page):
    """The 1960 to 2003 table, 2003 as revised. Only full rows: before 1996 the last column is blank."""
    out = {}
    for line in page.split("\n"):
        label = re.match(r"\s*((?:19|20)\d\d)\s{2,}", line)
        if not label:
            continue
        got = [factbook.number(c) for c in re.split(r"\s{2,}", line[label.end():].strip()) if factbook.CELL.fullmatch(c)]
        if len(got) in (len(FIELDS) - 2, len(FIELDS) - 1):
            out[int(label[1])] = dict(zip(FIELDS, [int(label[1]), *got]))
    for y, r in out.items():
        assert r["fullTimeUndergraduate"] + r["fullTimeGraduate"] == r["fullTime"], y
    return list(out.values())


def main():
    tables = []
    for edition, (ts, path) in EDITIONS.items():
        page = text(WEB.format(ts, path), f"factbook_{edition}")
        for kind in factbook.KINDS:
            if t := factbook.read(kind, edition, page):
                t["totals"], t["off"] = factbook.check(t)
                tables.append(t)
    for kind in factbook.KINDS:
        mine = [t for t in tables if t["kind"] == kind]
        print(f"{kind}: {sum(not t['off'] and t['totals'] > 0 for t in mine)} of {len(mine)} tables add up")
    record("factbook", {"source": "University of Calgary Fact Books, Office of Institutional Analysis, from the Wayback Machine", "read": "2026-12-21",
                        "editions": {e: WEB.format(*v) for e, v in EDITIONS.items()}, "tables": tables})
    rows = enrolment(text(ENROLMENT, "enrolment_1960"))
    record("enrolment_1960", {"source": ENROLMENT, "read": "2026-12-21", "rows": rows})
    print(f"enrolment: {len(rows)} years, {rows[0]['year']} to {rows[-1]['year']}")


if __name__ == "__main__":
    main()
