#!/usr/bin/env python3
"""Offices, service desks, labs and shops by room -> data/findings/units.json and labs.json, from the hand-read list
data/records/units_manual.json.

Usage: python3 scripts/build_units.py [--check <cache folder outside the repo>]

--check reads every page again (one at a time, 2 s apart, kept in the cache folder) and names each room, instrument and set of
hours that is no longer printed there: correct the list by hand from what it prints, then run it again.
"""
import html
import json
import re
import sys
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

import findings
import plan_rooms

MANUAL = findings.DATA / "records" / "units_manual.json"
AGENT = {"User-Agent": "Mozilla/5.0 (compatible; campus-map-research)"}


def bare(text):
    return re.sub(r"[^a-z0-9]", "", text.lower())


def page_text(body):
    body = re.sub(r"(?s)<(script|style|select).*?</\1>", "", body)
    return html.unescape(re.sub(r"<[^>]+>", " ", body))


def gone(entry, text):
    """What the entry says that its page no longer prints."""
    page = bare(text)
    said = [r for r in entry["rooms"] if not re.search(rf"(?<!\d){re.escape(r)}(?!\d)", text, re.I)]
    if entry.get("hours") and "seen" not in entry and bare(entry["hours"]) not in page:
        said.append(entry["hours"])
    parts = [p for ps in entry.get("instruments", {}).values() for i in ps for p in re.split(r" \(|\)", i) if p]
    return said + [p for p in parts if bare(p) not in page]


def check(entries, cache):
    cache.mkdir(parents=True, exist_ok=True)
    bad = 0
    for e in entries:
        path = cache / (re.sub(r"[^A-Za-z0-9.]+", "_", e["url"].split("://")[1])[:150] + ".html")
        if not path.exists():
            time.sleep(2)
            # An error here ends the run on purpose: a refused site is not asked again.
            path.write_bytes(urllib.request.urlopen(urllib.request.Request(e["url"], headers=AGENT), timeout=40).read())
        for what in gone(e, page_text(path.read_text(errors="replace"))):
            bad += 1
            print(f"{e['building']} {e['name']}: not on the page: {what}")
    print(f"checked {len(entries)} entries, {bad} to look at")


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


def main(cache=None):
    doc = json.loads(MANUAL.read_text())
    if cache:
        check(doc["units"] + doc["labs"], cache)
    plans = plan_rooms.plans()
    for topic, title, key, label in (("units", "Offices and desks", "units", "Offices and desks here"),
                                     ("labs", "Labs and shops", "labs", "Labs and shops here")):
        es = doc[topic]
        sources = {source_id(e["url"]): {"name": f"University of Calgary, {e['url'].split('/')[2]}: {e['name']}", "url": e["url"], "licence": None,
                                         "read": doc["read"], "made": None} for e in reversed(es)}
        findings.write(topic, title, dict(sorted(sources.items())), {}, places(es, plans, key, label))
        rooms = {(e["building"], r) for e in es for r in e["rooms"]}
        off = sorted(f"{b} {r}" for b, r in rooms if not plan_rooms.on_plan(r, plans[b]))
        print(f"{topic}: {len(es)} entries, {len(rooms)} rooms, not on our plan: {', '.join(off)}")


if __name__ == "__main__":
    main(Path(sys.argv[2]) if sys.argv[1:2] == ["--check"] else None)
