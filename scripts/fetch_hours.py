#!/usr/bin/env python3
"""Campus Security's building hours list -> data/hours.json, every row as printed.

Usage: python3 scripts/fetch_hours.py

One row per building, or per door where the list gives a door its own hours (the door's plan number in brackets,
e.g. "PF-2101Y-B only"). Nothing is read into the text here: routes do not use the clock yet, and data/access.json
holds the one thing they do use (buildings secured all day). The PDF drops the "Th" letter pair: "M- 0530" is Mon-Thu.
"""
import datetime
import json
import urllib.request
from pathlib import Path

import pymupdf

URL = "https://www.ucalgary.ca/risk/sites/default/files/teams/8/UofC-Building-Hours.pdf"
OUT = Path(__file__).resolve().parent.parent / "data" / "hours.json"


def rows(doc):
    """{site, place, door, regular, weekend, <third column's own heading>} per table row; a heading row names the site."""
    site, head = None, None
    for page in doc:
        for t in page.find_tables().tables:
            for r in t.extract():
                r = [c.strip() for c in r if c is not None][-4:]
                if r[1].startswith("Regular"):
                    site, head = r[0], r[3]
                    continue
                place, _, door = r[0].partition("\n")
                yield {"site": site, "place": place, "door": door.strip("()") or None, "regular": r[1], "weekend": r[2], head: r[3]}


if __name__ == "__main__":
    data = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})).read()
    doc = pymupdf.open(stream=data, filetype="pdf")
    out = list(rows(doc))
    assert len(out) > 40 and all(r["site"] and r["regular"] for r in out), "the list's layout changed"
    OUT.write_text(json.dumps({"source": URL, "fetched": datetime.date.today().isoformat(), "note": "University of Calgary Campus Security, UofC Building Hours. " + doc[0].get_text().split("\n")[0].strip()
                               + ". Rows as printed (typos and dropped letters included).", "rows": out}, indent=1) + "\n")
    print(f"{len(out)} rows, {sum(bool(r['door']) for r in out)} with a door of their own")
