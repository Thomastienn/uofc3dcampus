#!/usr/bin/env python3
"""data/facilities.json + data/hours.json -> data/building_info.json, the facts the viewer's building panel and search
show, keyed by our building id. Small enough to ship whole; facilities.json (1.2 MB with the map's outlines) is not.

Usage: python3 scripts/build_building_info.py

Per building, every value as printed by its source, each key only where the source gives it:
  address, number, inside, url   the Facilities page's (a page covering several ids gives each the same facts)
  completion                     {"label": "Completion Date" | "Start/Completion Date", "dates": [...]}
  architect                      the "Architect: ..." lines of Lead Consultants, without that prefix
  contractor                     Main Contractor(s)
  guessed                        true where the page was matched to our id by name alone (matchedBy "name")
  hours                          the Campus Security list's rows for it: place, door, regular, weekend, holiday (the
                                 third column, whose heading changes with each issue), all as printed; changed:
                                 scripts/changed.py's note
Descriptions and photos are not copied: the site's terms keep those to personal use (data/ref, gitignored).

An hours row's place code is our id, or one of PLACES below; a row matching neither is printed and left out.
"""
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"

# the hours list's codes that are not our ids, read off its place names
PLACES = {
    "Bio": ["BI"],  # Biological Science
    "CCC": ["CC"],  # Child Care Centre
    "CH": ["CHC", "CHD", "CHE", "CHF", "CHG"],  # Craigie Hall Blocks C-G
    "EN": ["ENA", "ENB", "ENC", "END", "ENE", "ENF", "ENG"],  # Engineering Blocks A-G
    "KN": ["KNA", "KNB"],  # Kinesiology A & B
    "MSC/MH": ["MSC", "MH"],  # MacEwan Student Centre & Mac Hall
    "PFB": ["PF"],  # Professional Faculties
    "CSB/VLC": ["CSB"],  # Spy Hill: the Clinical Skills Building; we have no VLC
}
HOURS_CREDIT = {"what": "Building hours", "source": "University of Calgary Campus Security, UofC Building Hours"}


def place_ids(place, ids):
    """Our building ids for an hours row's place ("CH - Craigie Hall Blocks C-G", "MT- MacKimmie Tower"); [] if unknown."""
    code = re.split(r"\s*-\s", place, maxsplit=1)[0].strip()
    return PLACES.get(code) or ([code] if code in ids else [])


def facts(page):
    """One Facilities page's facts for the browser, as printed; empty ones left out."""
    c = page.get("construction") or {}
    label = next((k for k in ("Completion Date", "Start/Completion Date") if c.get(k)), None)
    out = {
        "address": page.get("address"),
        "number": page.get("number"),
        "completion": label and {"label": label, "dates": c[label]},
        "architect": [x.split(":", 1)[1].strip() for x in c.get("Lead Consultants", []) if x.startswith("Architect:")],
        "contractor": c.get("Main Contractor") or c.get("Main Contractors"),
        "inside": page.get("inside"),
        "url": page["url"],
        "guessed": page.get("matchedBy") == "name",
    }
    return {k: v for k, v in out.items() if v}


def hours_by_building(rows, ids):
    """-> ({building id: its hours rows}, the rows no id was found for)."""
    out, unmapped = {}, []
    for r in rows:
        row = {k: r[k] for k in ("place", "door", "regular", "weekend")}
        holiday = next((v for k, v in r.items() if k not in row and k not in ("site", "changed")), None)
        if holiday:
            row["holiday"] = holiday
        if "changed" in r:
            row["changed"] = r["changed"]
        bs = place_ids(r["place"], ids)
        if not bs:
            unmapped.append(r)
        for b in bs:
            out.setdefault(b, []).append(row)
    return out, unmapped


def updated(printed):
    """"Updated December 2026", out of the list's printed heading."""
    m = re.search(r"Updated \w+ \d{4}", printed)
    return m and m.group(0)


def build(facilities, hours, ids):
    """-> (building_info.json's content, the hours rows no id was found for)."""
    buildings = {}
    for p in facilities["pages"]:
        for b in p["b"]:
            buildings[b] = facts(p)
    by_building, unmapped = hours_by_building(hours["rows"], ids)
    for b, rows in by_building.items():
        buildings.setdefault(b, {})["hours"] = rows
    return {
        "formatVersion": 1,
        "fetched": facilities["fetched"],
        "credits": [c for c in facilities["credits"] if "Facilities" in c["source"]] + [{**HOURS_CREDIT, "url": hours["source"]}],
        "hoursUpdated": updated(hours["note"]),
        "hoursFetched": hours["fetched"],
        "buildings": dict(sorted(buildings.items())),
    }, unmapped


if __name__ == "__main__":
    read = lambda name: json.loads((DATA / name).read_text())  # noqa: E731
    ids = {b["id"] for b in read("campus.json")["buildings"]}
    out, unmapped = build(read("facilities.json"), read("hours.json"), ids)
    (DATA / "building_info.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    for r in unmapped:
        print("no building for hours row:", r["place"], "|", r["door"])
    bs = out["buildings"].values()
    print(f"{len(out['buildings'])} buildings: {sum('url' in b for b in bs)} with a page, {sum('hours' in b for b in bs)} with hours")
