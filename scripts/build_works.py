#!/usr/bin/env python3
"""What the City's permits say of each building's works -> data/findings/works.json, from data/records/city_permits.json and works_manual.json.

Usage: python3 scripts/build_works.py   (after scripts/fetch_city_permits.py)

A permit the City does not tie to one building is counted on the campus, under the name of its group. Tents and one-day events are
counted there too, apart. Permits about safety systems count, but nothing says what they were for.
"""

import collections
import re

from campus_places import dollars, record, room_labels, split
from findings import write

LICENCE = "Open Government Licence - City of Calgary"
FIRST = 1999
LATEST = 4
DROPPED = {"File Closed", "Expired", "Cancelled", "Application Received"}  # never built, as far as the City says
SOURCES = {"building": "Building permits", "tenancy": "Tenancy change permits", "electrical": "Electrical permits",
           "plumbing": "Plumbing permits", "gas": "Gas permits", "heating": "Heating and ventilation permits"}
ROOM_KINDS = {"RESTAURANT": "food", "FOOD": "food", "CAFE": "food", "RETAIL": "shop or service", "STORE": "shop or service", "OFFICE": "office",
              "HEALTH": "health service", "INSTRUCTION": "teaching", "LEARNING": "teaching", "SCHOOL": "teaching"}
SERIES_NOTE = "The City's list starts in 1999."
CHART_FROM = 5  # permits; with fewer, a chart is an empty line with a dot or two


def year(p):
    return int(p["applieddate"][:4])


def cost(p):
    return float(p.get("estprojectcost") or 0)


def words(p, manual):
    """What a permit was for, in plain words; None when it is about safety systems, or was dropped before the work was done."""
    if p["kind"] == "systems" or p["statuscurrent"] in DROPPED:
        return None
    if own := manual["words"].get(p["permitnum"]):
        return own
    text = (p.get("description") or "").lower()
    if p["workclass"] in ("New", "Addition", "Repair", "Demolition"):
        return {"New": "New structure", "Addition": "Addition", "Repair": "Repairs", "Demolition": "Interior taken out"}[p["workclass"]]
    if "trailer" in text:
        return "Trailer"
    if "washroom" in text:
        return "Washrooms renovated"
    return "Outside work" if re.search(r"\bext(erior)?\b", text) and "int" not in text else "Interior work"


def per_year(permits, value):
    """A year with no permit is 0; one whose permits say nothing of `value` is left out."""
    total = collections.Counter()
    for p in permits:
        total[year(p)] += value(p)
    return [[y, round(total[y])] for y in range(FIRST, max(total) + 1) if y not in total or total[y]]


def counted(permits, label="Building permits since 1999", key="permits"):
    n, last, dropped = len(permits), max(map(year, permits)), sum(p["statuscurrent"] in DROPPED for p in permits)
    note = SERIES_NOTE + (f" {dropped} of them never led to works, as far as the City says." if dropped else "")
    out = [{"key": key, "label": label, "value": n, "unit": "permit" if n == 1 else "permits", "mark": "signal", "sources": ["building"],
            "asOf": f"{FIRST} to {last}", "method": "by-address", "note": note,
            **({"series": [{"label": "Permits a year", "unit": "", "points": per_year(permits, lambda p: 1)}]} if n >= CHART_FROM else {})}]
    if total := sum(map(cost, permits)):
        out.append({"key": f"{key}-cost", "label": label.replace("Building permits", "Cost of the works"), "value": round(total), "unit": "$", "mark": "signal",
                    "sources": ["building"], "asOf": f"{FIRST} to {last}", "method": "by-address",
                    "note": "Estimates given with each application, in that year's dollars. The final cost can be much higher.",
                    **({"series": [{"label": "Estimated cost a year", "unit": "$", "points": per_year(permits, cost)}]} if n >= CHART_FROM else {})})
    return out


def building(permits, manual):
    """Findings of one building from its own permits, oldest first."""
    out = counted(permits)
    told = [(p, w) for p in permits if (w := words(p, manual))]
    if told:
        latest = list(dict.fromkeys(f"{w} ({year(p)})" for p, w in reversed(told)))[:LATEST]
        out.append({"key": "latest-works", "label": "Latest works", "value": "; ".join(latest), "mark": "fact", "sources": ["building"],
                    "asOf": told[-1][0]["applieddate"][:10], "note": "The year is when the permit was asked for."})
        p, w = max(told, key=lambda t: cost(t[0]))
        if cost(p) >= 1e6:
            out.append({"key": "biggest-works", "label": "Biggest works since 1999", "value": f"{w}, {dollars(cost(p))}", "mark": "fact", "sources": ["building"],
                        "asOf": str(year(p)), "note": "The cost is the estimate on the permit."})
    return out


def last_trade(trades):
    done = [t for t in trades if t["completed"]]
    if not done:
        return []
    last = max(done, key=lambda t: t["completed"])
    return [{"key": "last-trade-work", "label": "Last wiring, plumbing, gas or heating job", "value": last["completed"], "mark": "fact", "sources": [last["trade"]],
             "asOf": last["completed"], "note": "The day the City closed the permit. Its lists start in 2018 or 2019."}]


def room_of(permit, labels):
    """"MSC 180" for a permit with a unit number our plans know in its building; units of the student centre are partly in MacEwan Hall."""
    unit = re.match(r"#(\S+) ", permit["originaladdress"])
    if not unit or len(permit["codes"]) != 1:
        return None
    own = permit["codes"][0]
    for code in [own, *{"MSC": ["MH"], "MH": ["MSC"]}.get(own, [])]:
        if unit[1] in labels(code):
            return f"{code} {unit[1]}"
    return None


def rooms(permits, tenancy, manual, labels):
    """{room: findings}: works that name the room, then the uses the City approved there."""
    works, uses = collections.defaultdict(list), collections.defaultdict(list)
    for p in permits:
        named = manual["rooms"].get(p["permitnum"]) or [room_of(p, labels)]
        for r in named:
            if r and p["kind"] == "work" and p["statuscurrent"] not in DROPPED and r.split(" ", 1)[1] in labels(r.split(" ", 1)[0]):
                works[r].append(p)
    for t in tenancy:
        if t["statuscurrent"] == "Approved" and (r := room_of(t, labels)):
            use = next((v for k, v in ROOM_KINDS.items() if k in t["proposeduse"]), None)
            if use:
                uses[r].append((use, t["applieddate"][:4]))
    out = {}
    for r in {*works, *uses}:
        out[r] = []
        if works[r]:
            years = sorted({year(p) for p in works[r]})
            out[r].append({"key": "room-works", "label": "Building works in this room", "value": ", ".join(map(str, years)), "mark": "fact",
                           "sources": ["building"], "asOf": str(years[-1]), "note": "Years a permit for works here was asked for."})
        if uses[r]:
            out[r].append({"key": "room-use", "label": "Uses the City approved", "value": ", ".join(f"{u} ({y})" for u, y in uses[r]), "mark": "fact",
                           "sources": ["tenancy"], "asOf": uses[r][-1][1], "note": "What was asked for in that year, which may not be there now."})
    return out


def slug(name):
    return re.sub(r"[^a-z]+", "-", name.lower()).strip("-")


def build(doc, manual, labels):
    """{place: findings}. Every building permit is counted once: on its one building, in a campus group, or as an event."""
    own, groups, events = collections.defaultdict(list), collections.defaultdict(list), []
    for p in doc["building"]:
        if p["kind"] == "event":
            events.append(p)
        elif len(p["codes"]) == 1:
            own[p["codes"][0]].append(p)
        else:
            groups[p["group"]].append(p)
    trades = collections.defaultdict(list)
    for t in doc["trades"]:
        if len(t["codes"]) == 1:
            trades[t["codes"][0]].append(t)
    out = {code: (building(own[code], manual) if code in own else []) + last_trade(trades[code]) for code in {*own, *trades}}
    out["campus"] = counted(doc["building"], "Building permits since 1999, all of campus")
    if events:
        out["campus"] += counted(events, "Permits for tents and one-day events", "permits-events")[:1]
    for name, ps in sorted(groups.items(), key=lambda g: -len(g[1])):
        label = "Building permits that name no building" if name == "The whole campus" else f"Building permits for {name}, block not given" if len(ps[0]["codes"]) > 1 else f"Building permits for {name}"
        count, *money = counted(ps, label, f"permits-{slug(name)}")
        out["campus"].append(count | ({"note": f"Estimated at {dollars(money[0]['value'])} in all. {count['note']}"} | ({"series": count["series"] + money[0]["series"]} if "series" in count else {}) if money else {}))
    out |= rooms(doc["building"], doc["tenancy"], manual, labels)
    return {k: v for k, v in out.items() if v}


def main():
    doc, manual, cache = record("city_permits"), record("works_manual"), {}
    labels = lambda code: cache.setdefault(code, room_labels(code))  # noqa: E731
    sources = {k: {"name": f"City of Calgary, {v.lower()}", "url": doc["sets"][k]["url"], "licence": LICENCE, "read": doc["read"], "made": None} for k, v in SOURCES.items()}
    methods = {"by-address": {
        "formula": "Permits are tied to a building by the address or door they were filed under, or by a building their text names. One that fits several blocks is counted for the campus only.",
        "check": manual["check"],
        "wrongIf": "A permit was filed under a neighbour's address and its text does not say so."}}
    places, spots = split(build(doc, manual, labels))
    write("works", "Building works", sources, methods, places, spots)


if __name__ == "__main__":
    main()
