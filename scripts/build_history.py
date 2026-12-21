#!/usr/bin/env python3
"""When each building went up, its cost, size, name and what stood there -> data/findings/history.json.

Usage: python3 scripts/build_history.py   (after scripts/fetch_built_history.py)

From data/records/built_history.json as printed, with what data/records/history_manual.json took from the pages' text by hand and from
the university's list of green buildings. Where data/building_info.json (the Facilities pages) says otherwise, both are shown.
"""

import json

from campus_places import DATA, record, split
from findings import write

LEED = "https://live-ucalgary.ucalgary.ca/sustainability/our-sustainable-campus/buildings/ucalgary-leed-buildings"
LABELS = [("cost", "Cost to build", "Cost"), ("floor-area", "Floor area", "Size"), ("architect", "Architect", "Design"), ("materials", "Built of", "Materials")]
WRONG = {"education-classroom-block": "Materials"}  # the page prints the architect there


def built(facts):
    start, end = facts.get("Construction start"), facts.get("Construction end")
    return f"{start} to {end}" if start and end else end


def from_page(page, manual):
    """Findings of the building or buildings one page is about."""
    facts, source, out = page["facts"], [f"bh-{page['slug']}"], []
    together = {"note": "One page for several buildings, so this is for all of them."} if len(page["codes"]) > 1 else {}
    if when := built(facts):
        out.append({"key": "built", "label": "Built", "value": when, "mark": "fact", "sources": source} | together)
    for key, label, field in LABELS:
        if facts.get(field) and WRONG.get(page["slug"]) != field:
            odd = manual["areaNotes"].get(page["slug"]) if key == "floor-area" else None
            out.append({"key": key, "label": label, "value": facts[field], "mark": "fact", "sources": source} | ({"note": odd} if odd else together))
    return out


def other_word(code, info, fields):
    """What the Facilities page says of the same thing, where it differs."""
    b, out = info[code], []
    if "completion" in fields:
        out.append({"key": "built-facilities", "label": "Finished, says Facilities", "value": "; ".join(b["completion"]["dates"]), "mark": "fact", "sources": ["facilities"], "note": "The two sources disagree."})
    if "architect" in fields:
        out.append({"key": "architect-facilities", "label": "Architect, says Facilities", "value": "; ".join(b["architect"]), "mark": "fact", "sources": ["facilities"], "note": "The two sources disagree."})
    return out


def build(history, manual, info):
    """{code or campus: findings}"""
    out = {}
    for page in history["pages"]:
        for code in page["codes"] or []:
            out[code] = from_page(page, manual)
        for told in manual["told"].get(page["slug"], []):
            finding = {k: v for k, v in told.items() if k != "places"} | {"mark": "fact", "sources": [f"bh-{page['slug']}"]}
            for place in told["places"]:
                out.setdefault(place, []).append(finding)
    for code, fields in manual["differs"].items():
        out[code] += other_word(code, info, fields)
    for row in manual["leed"]:
        for code in row["codes"]:
            out.setdefault(code, []).append({"key": "leed", "label": "Green building rating", "value": f"LEED {row['level']}", "mark": "fact", "sources": ["leed"]} | ({"note": row["note"]} if "note" in row else {}))
    return out


def main():
    history, manual = record("built_history"), record("history_manual")
    info = json.loads((DATA / "building_info.json").read_text())
    findings = build(history, manual, info["buildings"])
    used = {s for fs in findings.values() for f in fs for s in f["sources"]}
    sources = {f"bh-{p['slug']}": {"name": "University of Calgary Archives, Built History (Internet Archive copy)", "url": p["url"], "licence": None, "read": history["read"], "made": "2019, copied 2020"}
               for p in history["pages"]} | {
        "facilities": {"name": "University of Calgary Facilities, building pages", "url": "https://www.ucalgary.ca/facilities/buildings-grounds/buildings", "licence": None, "read": info["fetched"], "made": None},
        "leed": {"name": "University of Calgary, Green Buildings", "url": LEED, "licence": None, "read": history["read"], "made": None}}
    places, spots = split(findings)
    write("history", "History", {k: v for k, v in sources.items() if k in used}, {}, places, spots)


if __name__ == "__main__":
    main()
