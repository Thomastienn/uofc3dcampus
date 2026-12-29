#!/usr/bin/env python3
"""Offices, service desks, labs and shops by room -> data/findings/units.json and labs.json, from the hand-read list
data/records/units_manual.json, with what their pages say now (data/page_facts.json, scripts/fetch_page_facts.py).

Usage: python3 scripts/build_units.py
"""
import json
import re
from collections import defaultdict

import findings
import page_facts
import plan_rooms
from page_claims import unit_claims

MANUAL = findings.DATA / "records" / "units_manual.json"


def told(entry, facts):
    """The entry with the rooms and hours its page has now."""
    new = {(field, words): v for field, words, c in unit_claims(entry) if (v := page_facts.now(facts, entry["url"], c))}
    if not new:
        return entry
    out = {**entry, "rooms": [new.get(("rooms", r), r) for r in entry["rooms"]]}
    if "hours" in entry:
        out["hours"] = new.get(("hours", entry["hours"]), entry["hours"])
    if "instruments" in entry:
        out["instruments"] = {new.get(("rooms", r), r): i for r, i in entry["instruments"].items()}
    return out


def said_once(pairs):
    """[(who, what)] -> one text: what they share is said once, else each who names its own."""
    by = defaultdict(list)
    for who, what in pairs:
        by[re.sub(r"[ .,]|:00|: |:$|and", "", re.sub(r"\bto\b", "-", what.lower()))].append((who, what))
    if len(by) == 1:
        return pairs[0][1]
    return "; ".join(f"{', '.join(w for w, _ in same)}: {same[0][1]}" for same in by.values())


def short(name):
    return re.sub(r", (?:department|school|main|dean's administrative) office$|, office$", "", name, flags=re.I)


def places(entries, plans, key, label):
    """{place: findings}: each building with all it holds, and each room our plan has. One value a key, so a shared room lists
    its units in one line."""
    rooms, codes = defaultdict(list), defaultdict(list)
    for e in entries:
        codes[e["building"]].append(e)
        for r in e["rooms"]:
            if plan := plan_rooms.on_plan(r, plans[e["building"]]):
                rooms[f"{e['building']} {plan}"].append((e, r))
    ids = {e["url"]: source_id(e["url"]) for e in entries}

    def finding(k, text, value, used, note=None):
        f = {"key": k, "label": text, "value": value, "mark": "fact", "sources": sorted({ids[e["url"]] for e in used})}
        return {**f, "note": note} if note else f

    out = {}
    for code, es in codes.items():
        where = lambda e: ", ".join(e["rooms"]) or e["place"]  # noqa: E731
        lost = sorted({r for e in es for r in e["rooms"] if not plan_rooms.on_plan(r, plans[code])})
        out[code] = [finding(key, label, "; ".join(f"{e['name']} ({where(e)})" for e in sorted(es, key=where)), es,
                             f"Not on our plan: {', '.join(lost)}." if lost else None)]
    for place, held in rooms.items():
        es = [e for e, _ in held]
        out[place] = [finding(key, label, "; ".join(e["name"] for e in es), es)]
        if timed := [e for e in es if e.get("hours")]:
            out[place].append(finding(f"{key}-hours", "Open on weekdays", said_once([(short(e["name"]), e["hours"]) for e in timed]), timed))
        if tools := [(e, i) for e, r in held for i in e.get("instruments", {}).get(r, [])]:
            out[place].append(finding("instruments", "Instruments", "; ".join(i for _, i in tools), [e for e, _ in tools]))
    return out


def source_id(url):
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"https://(www\.)?|\.ucalgary\.ca", "", url.lower())).strip("-")


def main():
    doc, facts, plans = json.loads(MANUAL.read_text()), page_facts.load(), plan_rooms.plans()
    for topic, title, key, label in (("units", "Offices and desks", "units", "Offices and desks here"),
                                     ("labs", "Labs and shops", "labs", "Labs and shops here")):
        es = [told(e, facts) for e in doc[topic]]
        sources = {source_id(e["url"]): {"name": f"University of Calgary, {e['url'].split('/')[2]}: {e['name']}", "url": e["url"], "licence": None,
                                         **page_facts.seen(facts, e["url"], doc["read"]), "made": None} for e in reversed(es)}
        findings.write(topic, title, dict(sorted(sources.items())), {}, places(es, plans, key, label))
        rooms = {(e["building"], r) for e in es for r in e["rooms"]}
        off = sorted(f"{b} {r}" for b, r in rooms if not plan_rooms.on_plan(r, plans[b]))
        print(f"{topic}: {len(es)} entries, {len(rooms)} rooms, not on our plan: {', '.join(off)}")


if __name__ == "__main__":
    main()
