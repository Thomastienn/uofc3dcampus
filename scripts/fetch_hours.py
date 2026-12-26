#!/usr/bin/env python3
"""Campus Security's building hours list -> data/hours.json, every row as printed.

Usage: python3 scripts/fetch_hours.py

One row per building, or per door where the list gives a door its own hours (the door's plan number in brackets,
e.g. "PF-2101Y-B only"). Nothing is read into the text here: routes do not use the clock yet, and data/access.json
holds the one thing they do use (buildings secured all day). The PDF drops the "Th" letter pair: "M- 0530" is Mon-Thu.

A row whose regular or weekend hours differ from the last fetch's gets "changed" (scripts/changed.py) and is printed: check
those against the PDF, then run scripts/build_building_info.py.
"""
import datetime
import json
import re
import urllib.request
from pathlib import Path

import pymupdf

import changed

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


def read():
    """The list as it is now -> (its rows, its printed heading: "Updated December 2026")."""
    with urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
        doc = pymupdf.open(stream=r.read(), filetype="pdf")
    out = list(rows(doc))
    assert len(out) > 40 and all(r["site"] and r["regular"] for r in out), "the list's layout changed"
    return out, doc[0].get_text().split("\n")[0].strip()


def week(row):
    return {"regular": row["regular"], "weekend": row["weekend"]}


def told(hours):
    """The times, days and "Secured" of a row's hours: a typo mended in the small print ("event exception") is no new hours."""
    return [re.findall(r"\d+|[A-Z]\w*", h) for h in hours.values()]


def note_changes(new, old, today):
    return changed.note(new, old, lambda r: (r["place"], r["door"]), week, today, same=told)


if __name__ == "__main__":
    out, heading = read()
    today = datetime.date.today().isoformat()
    for r in note_changes(out, json.loads(OUT.read_text())["rows"], today):
        print(f"changed: {r['place']} {r['door'] or ''}\n  was {r['changed']['was']}\n  now {week(r)}")
    OUT.write_text(json.dumps({"source": URL, "fetched": today, "note": "University of Calgary Campus Security, UofC Building Hours. " + heading
                               + ". Rows as printed (typos and dropped letters included). changed: ours, the day a fetch saw new hours and the ones before.", "rows": out}, indent=1) + "\n")
    print(f"{len(out)} rows, {sum(bool(r['door']) for r in out)} with a door of their own")
